-- Adiciona as colunas risk_profile e updated_at na tabela financial_profiles caso deseje alinhar ao schema
ALTER TABLE public.financial_profiles ADD COLUMN IF NOT EXISTS risk_profile TEXT DEFAULT 'moderado';
ALTER TABLE public.financial_profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now());
