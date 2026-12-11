-- ==============================================================================
-- Migration 25: Stripe Subscription Sync & Complete Admin Listing
-- Garante colunas Stripe/assinatura em public.users e atualiza admin_get_all_users()
-- para retornar status completo de assinatura e IDs Stripe.
-- ==============================================================================

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS has_portfolio_access BOOLEAN DEFAULT false;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'inactive';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subscription_canceled_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subscription_cancel_reason TEXT DEFAULT NULL;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;

-- Índices para lookup rápido no webhook e sincronização do Stripe
CREATE INDEX IF NOT EXISTS idx_users_stripe_customer_id ON public.users (stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_users_stripe_subscription_id ON public.users (stripe_subscription_id);

-- Consistência retroativa: quem tem has_portfolio_access = true fica com subscription_status = 'active'
UPDATE public.users
SET subscription_status = 'active'
WHERE has_portfolio_access = true
  AND (subscription_status IS NULL OR subscription_status = 'inactive');

-- Recria admin_get_all_users() com DROP prévio (evita erro de mudança de tipo de retorno)
DROP FUNCTION IF EXISTS public.admin_get_all_users();

CREATE OR REPLACE FUNCTION public.admin_get_all_users()
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  email TEXT,
  role TEXT,
  phone TEXT,
  must_change_password BOOLEAN,
  has_portfolio_access BOOLEAN,
  subscription_status TEXT,
  subscription_canceled_at TIMESTAMPTZ,
  subscription_cancel_reason TEXT,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF COALESCE((SELECT public.get_user_role()), '') != 'admin' THEN
    RAISE EXCEPTION 'Acesso negado: apenas administradores podem acessar a listagem global.';
  END IF;

  RETURN QUERY
  SELECT
    u.id,
    u.full_name,
    COALESCE(u.email, a.email) AS email,
    u.role,
    u.phone,
    COALESCE(u.must_change_password, false) AS must_change_password,
    COALESCE(u.has_portfolio_access, false) AS has_portfolio_access,
    COALESCE(u.subscription_status, CASE WHEN u.has_portfolio_access = true THEN 'active' ELSE 'inactive' END) AS subscription_status,
    u.subscription_canceled_at,
    u.subscription_cancel_reason,
    u.stripe_customer_id,
    u.stripe_subscription_id,
    u.created_at
  FROM public.users u
  LEFT JOIN auth.users a ON u.id = a.id
  ORDER BY u.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_all_users() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_all_users() TO authenticated;
