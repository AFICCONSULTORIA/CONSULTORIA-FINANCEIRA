import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0'
import Stripe from 'https://esm.sh/stripe@14.14.0'

const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY') || ''
const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
})

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface UnmatchedStripeSub {
  subscription_id: string
  customer_id: string
  email: string | null
  customer_name: string | null
  status: string
}

const ACTIVE_STRIPE_STATUSES = new Set(['active', 'trialing'])

async function listAllStripeSubscriptions(status: 'active' | 'trialing' | 'past_due' | 'canceled') {
  const results: Stripe.Subscription[] = []
  let startingAfter: string | undefined = undefined

  // Limite de segurança de 10 páginas (até 1.000 assinaturas por status)
  for (let page = 0; page < 10; page += 1) {
    const res = await stripe.subscriptions.list({
      status,
      limit: 100,
      expand: ['data.customer'],
      ...(startingAfter ? { starting_after: startingAfter } : {}),
    })
    results.push(...res.data)
    if (!res.has_more || res.data.length === 0) break
    startingAfter = res.data[res.data.length - 1].id
  }

  return results
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    if (!stripeSecretKey) {
      return new Response(
        JSON.stringify({ error: 'STRIPE_SECRET_KEY não configurada nas Secrets do Supabase.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') as string
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') as string
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') as string

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Não autorizado: Token ausente.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const token = authHeader.replace('Bearer ', '')
    const supabaseUserClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    })

    const { data: { user: callerUser }, error: userError } = await supabaseUserClient.auth.getUser(token)
    if (userError || !callerUser) {
      return new Response(JSON.stringify({ error: 'Sessão inválida ou expirada.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

    const { data: callerProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', callerUser.id)
      .single()

    if (callerProfile?.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Acesso negado: apenas administradores podem sincronizar o Stripe.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // 1. Carregar usuários de public.users + emails de auth.users
    const { data: dbUsers, error: usersErr } = await supabaseAdmin
      .from('users')
      .select('id, email, full_name, role, has_portfolio_access, subscription_status, stripe_customer_id, stripe_subscription_id')

    if (usersErr) throw usersErr

    const byId = new Map<string, any>()
    const byEmail = new Map<string, any>()
    const byCustomerId = new Map<string, any>()
    const bySubId = new Map<string, any>()

    for (const u of dbUsers || []) {
      byId.set(u.id, u)
      if (u.email) byEmail.set(u.email.trim().toLowerCase(), u)
      if (u.stripe_customer_id) byCustomerId.set(u.stripe_customer_id, u)
      if (u.stripe_subscription_id) bySubId.set(u.stripe_subscription_id, u)
    }

    // Complementa mapa de e-mails com auth.users caso algum perfil tenha email nulo em public.users
    try {
      const { data: authList } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 })
      for (const au of authList?.users || []) {
        const emailNorm = au.email?.trim().toLowerCase()
        if (emailNorm && !byEmail.has(emailNorm) && byId.has(au.id)) {
          byEmail.set(emailNorm, byId.get(au.id))
        }
      }
    } catch (authErr: any) {
      console.warn('[sync-stripe] Falha ao complementar e-mails via auth.admin:', authErr.message)
    }

    // 2. Buscar assinaturas no Stripe
    const [activeSubs, trialingSubs, pastDueSubs, canceledSubs] = await Promise.all([
      listAllStripeSubscriptions('active'),
      listAllStripeSubscriptions('trialing'),
      listAllStripeSubscriptions('past_due'),
      listAllStripeSubscriptions('canceled'),
    ])

    const allSubs = [...activeSubs, ...trialingSubs, ...pastDueSubs, ...canceledSubs]

    // Prioriza sempre assinaturas ativas/trialing se o mesmo usuário tiver histórico cancelado anterior
    const matchedActiveUserIds = new Set<string>()
    const unmatchedActive: UnmatchedStripeSub[] = []
    let syncedActiveCount = 0
    let syncedCanceledCount = 0

    const resolveUser = (sub: Stripe.Subscription) => {
      const metaUserId = sub.metadata?.user_id
      if (metaUserId && byId.has(metaUserId)) return byId.get(metaUserId)
      if (bySubId.has(sub.id)) return bySubId.get(sub.id)

      const customerObj = typeof sub.customer === 'string' ? null : (sub.customer as Stripe.Customer)
      const customerId = typeof sub.customer === 'string' ? sub.customer : customerObj?.id
      if (customerId && byCustomerId.has(customerId)) return byCustomerId.get(customerId)

      const email = customerObj?.email?.trim().toLowerCase()
      if (email && byEmail.has(email)) return byEmail.get(email)

      return null
    }

    // Passo A: processar ativas e trialing primeiro
    for (const sub of [...activeSubs, ...trialingSubs]) {
      const customerObj = typeof sub.customer === 'string' ? null : (sub.customer as Stripe.Customer)
      const customerId = typeof sub.customer === 'string' ? sub.customer : customerObj?.id || ''
      const user = resolveUser(sub)

      if (!user) {
        unmatchedActive.push({
          subscription_id: sub.id,
          customer_id: customerId,
          email: customerObj?.email || null,
          customer_name: customerObj?.name || null,
          status: sub.status,
        })
        continue
      }

      matchedActiveUserIds.add(user.id)

      const updatePayload: Record<string, any> = {
        has_portfolio_access: true,
        subscription_status: 'active',
        subscription_canceled_at: null,
        subscription_cancel_reason: null,
        stripe_customer_id: customerId || user.stripe_customer_id || null,
        stripe_subscription_id: sub.id,
      }

      const { error: updErr } = await supabaseAdmin.from('users').update(updatePayload).eq('id', user.id)
      if (updErr) {
        console.warn('[sync-stripe] Fallback update para usuário:', user.id, updErr.message)
        await supabaseAdmin
          .from('users')
          .update({ has_portfolio_access: true, subscription_status: 'active' })
          .eq('id', user.id)
      }

      // Garante metadata user_id no Stripe para webhooks futuros
      if (!sub.metadata?.user_id) {
        try {
          await stripe.subscriptions.update(sub.id, { metadata: { user_id: user.id } })
        } catch (metaErr: any) {
          console.warn('[sync-stripe] Não foi possível gravar metadata no Stripe:', metaErr.message)
        }
      }

      syncedActiveCount += 1
    }

    // Passo B: processar canceladas (somente se o usuário NÃO tiver outra assinatura ativa)
    for (const sub of canceledSubs) {
      const customerObj = typeof sub.customer === 'string' ? null : (sub.customer as Stripe.Customer)
      const customerId = typeof sub.customer === 'string' ? sub.customer : customerObj?.id || ''
      const user = resolveUser(sub)

      if (!user || matchedActiveUserIds.has(user.id)) continue

      // Só marca como cancelada se ainda não estiver cancelada ou se estava vinculada a essa sub
      const canceledAtIso = sub.canceled_at
        ? new Date(sub.canceled_at * 1000).toISOString()
        : new Date().toISOString()

      const { error: updErr } = await supabaseAdmin
        .from('users')
        .update({
          has_portfolio_access: false,
          subscription_status: 'cancelled',
          subscription_canceled_at: user.subscription_canceled_at || canceledAtIso,
          subscription_cancel_reason:
            user.subscription_cancel_reason ||
            sub.cancellation_details?.comment ||
            sub.cancellation_details?.feedback ||
            'Cancelada no Stripe',
          stripe_customer_id: customerId || user.stripe_customer_id || null,
          stripe_subscription_id: sub.id,
        })
        .eq('id', user.id)

      if (!updErr) {
        syncedCanceledCount += 1
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        stripe_total_checked: allSubs.length,
        stripe_active_found: activeSubs.length + trialingSubs.length,
        stripe_past_due_found: pastDueSubs.length,
        stripe_canceled_found: canceledSubs.length,
        synced_active_users: syncedActiveCount,
        synced_canceled_users: syncedCanceledCount,
        unmatched_active: unmatchedActive,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  } catch (err: any) {
    console.error('[sync-stripe-subscriptions] Erro:', err)
    return new Response(JSON.stringify({ error: err.message || 'Erro ao sincronizar com o Stripe.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
