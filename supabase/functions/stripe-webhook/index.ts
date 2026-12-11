import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0'
import Stripe from 'https://esm.sh/stripe@14.14.0'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') as string, {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
})

const cryptoProvider = Stripe.createCryptoProvider()

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

async function resolveUserId(
  supabase: any,
  opts: {
    explicitUserId?: string | null
    subscriptionId?: string | null
    customerId?: string | null
    email?: string | null
  }
): Promise<string | null> {
  if (opts.explicitUserId) return opts.explicitUserId

  if (opts.subscriptionId) {
    const { data } = await supabase
      .from('users')
      .select('id')
      .eq('stripe_subscription_id', opts.subscriptionId)
      .maybeSingle()
    if (data?.id) return data.id
  }

  if (opts.customerId) {
    const { data } = await supabase
      .from('users')
      .select('id')
      .eq('stripe_customer_id', opts.customerId)
      .maybeSingle()
    if (data?.id) return data.id
  }

  let emailToSearch = opts.email?.trim().toLowerCase() || ''

  if (!emailToSearch && opts.customerId) {
    try {
      const customer = await stripe.customers.retrieve(opts.customerId)
      if (!('deleted' in customer && customer.deleted) && customer.email) {
        emailToSearch = customer.email.trim().toLowerCase()
      }
    } catch (err: any) {
      console.warn('[Stripe Webhook] Falha ao buscar customer no Stripe:', err.message)
    }
  }

  if (emailToSearch) {
    const { data } = await supabase
      .from('users')
      .select('id')
      .ilike('email', emailToSearch)
      .maybeSingle()
    if (data?.id) return data.id
  }

  return null
}

async function activateUserAccess(
  supabase: any,
  userId: string,
  customerId?: string | null,
  subscriptionId?: string | null
) {
  const updateData: Record<string, any> = {
    has_portfolio_access: true,
    subscription_status: 'active',
    subscription_canceled_at: null,
    subscription_cancel_reason: null,
  }
  if (customerId) updateData.stripe_customer_id = customerId
  if (subscriptionId) updateData.stripe_subscription_id = subscriptionId

  const { error } = await supabase.from('users').update(updateData).eq('id', userId)
  if (error) {
    console.error('[Stripe Webhook] Erro ao ativar usuário, tentando fallback:', error)
    await supabase.from('users').update({ has_portfolio_access: true }).eq('id', userId)
  }

  if (subscriptionId) {
    try {
      await stripe.subscriptions.update(subscriptionId, {
        metadata: { user_id: userId },
      })
    } catch (err: any) {
      console.warn('[Stripe Webhook] Falha ao atualizar metadata da assinatura:', err.message)
    }
  }
}

async function cancelUserAccess(
  supabase: any,
  userId: string,
  reason: string
) {
  const { error } = await supabase
    .from('users')
    .update({
      has_portfolio_access: false,
      subscription_status: 'cancelled',
      subscription_canceled_at: new Date().toISOString(),
      subscription_cancel_reason: reason,
    })
    .eq('id', userId)

  if (error) {
    console.error('[Stripe Webhook] Erro ao cancelar usuário, tentando fallback:', error)
    await supabase.from('users').update({ has_portfolio_access: false }).eq('id', userId)
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const signature = req.headers.get('stripe-signature')
    if (!signature) {
      return new Response('No signature', { status: 400 })
    }

    const body = await req.text()
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET') as string

    let event: Stripe.Event
    try {
      event = await stripe.webhooks.constructEventAsync(
        body,
        signature,
        webhookSecret,
        undefined,
        cryptoProvider
      )
    } catch (err: any) {
      console.error(`Webhook signature verification failed: ${err.message}`)
      return new Response(`Webhook Error: ${err.message}`, { status: 400 })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') as string
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') as string
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // 1. Checkout concluído
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session
      const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id || null
      const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id || null
      const email = session.customer_details?.email || session.customer_email || null

      const userId = await resolveUserId(supabase, {
        explicitUserId: session.client_reference_id,
        subscriptionId,
        customerId,
        email,
      })

      if (userId) {
        console.log(`[Stripe Webhook] checkout.session.completed → liberando acesso para ${userId}`)
        await activateUserAccess(supabase, userId, customerId, subscriptionId)
      } else {
        console.warn('[Stripe Webhook] checkout.session.completed sem usuário correspondente:', { email, customerId, subscriptionId })
      }
    }

    // 2. Assinatura criada ou atualizada (cobre ativações, renovações, inadimplência e cancelamento)
    if (event.type === 'customer.subscription.created' || event.type === 'customer.subscription.updated') {
      const subscription = event.data.object as Stripe.Subscription
      const customerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id || null

      const userId = await resolveUserId(supabase, {
        explicitUserId: subscription.metadata?.user_id,
        subscriptionId: subscription.id,
        customerId,
      })

      if (userId) {
        if (subscription.status === 'active' || subscription.status === 'trialing') {
          console.log(`[Stripe Webhook] ${event.type} (${subscription.status}) → ativando ${userId}`)
          await activateUserAccess(supabase, userId, customerId, subscription.id)
        } else if (subscription.status === 'canceled' || subscription.status === 'unpaid') {
          console.log(`[Stripe Webhook] ${event.type} (${subscription.status}) → cancelando ${userId}`)
          const reason =
            subscription.cancellation_details?.comment ||
            subscription.cancellation_details?.feedback ||
            `Status Stripe: ${subscription.status}`
          await cancelUserAccess(supabase, userId, reason)
        }
      } else {
        console.warn(`[Stripe Webhook] ${event.type} sem usuário correspondente:`, subscription.id)
      }
    }

    // 3. Fatura paga (garante reativação caso pagamento anterior tenha falhado)
    if (event.type === 'invoice.paid') {
      const invoice = event.data.object as Stripe.Invoice
      const customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id || null
      const subscriptionId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id || null

      if (subscriptionId) {
        const userId = await resolveUserId(supabase, {
          subscriptionId,
          customerId,
          email: invoice.customer_email,
        })
        if (userId) {
          console.log(`[Stripe Webhook] invoice.paid → mantendo acesso ativo para ${userId}`)
          await activateUserAccess(supabase, userId, customerId, subscriptionId)
        }
      }
    }

    // 4. Assinatura deletada
    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object as Stripe.Subscription
      const customerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id || null

      const userId = await resolveUserId(supabase, {
        explicitUserId: subscription.metadata?.user_id,
        subscriptionId: subscription.id,
        customerId,
      })

      if (userId) {
        console.log(`[Stripe Webhook] customer.subscription.deleted → bloqueando ${userId}`)
        await cancelUserAccess(
          supabase,
          userId,
          subscription.cancellation_details?.comment || 'Cancelamento processado pelo Stripe'
        )
      } else {
        console.warn('[Stripe Webhook] Assinatura deletada sem usuário correspondente:', subscription.id)
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (err: any) {
    console.error('[Stripe Webhook Error]', err)
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
