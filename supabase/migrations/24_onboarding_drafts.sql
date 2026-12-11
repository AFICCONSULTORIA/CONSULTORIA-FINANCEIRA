-- Tabela para sincronização de rascunho do diagnóstico (onboarding) entre dispositivos
CREATE TABLE IF NOT EXISTS public.onboarding_drafts (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  step INT NOT NULL DEFAULT 1 CHECK (step BETWEEN 1 AND 5),
  form_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Ativar Row Level Security (RLS)
ALTER TABLE public.onboarding_drafts ENABLE ROW LEVEL SECURITY;

-- Cliente gerencia apenas o próprio rascunho
DROP POLICY IF EXISTS "Cliente gerencia proprio rascunho" ON public.onboarding_drafts;
CREATE POLICY "Cliente gerencia proprio rascunho"
  ON public.onboarding_drafts
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Consultor e admin podem visualizar rascunhos em andamento
DROP POLICY IF EXISTS "Consultor visualiza rascunhos" ON public.onboarding_drafts;
CREATE POLICY "Consultor visualiza rascunhos"
  ON public.onboarding_drafts
  FOR SELECT
  USING (
    (SELECT role FROM public.users WHERE id = auth.uid()) IN ('consultant', 'admin')
  );
