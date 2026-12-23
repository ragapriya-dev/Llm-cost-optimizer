-- Meterline LLM Cost Optimizer — Supabase PostgreSQL Schema & Security Policies
-- Apply this script in the Supabase SQL Editor before deploying the backend.

-- 1. Public shareable optimization reports (strictly PII-free snapshot)
CREATE TABLE IF NOT EXISTS public.reports (
    id TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    current_monthly_spend_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
    optimized_monthly_spend_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
    monthly_savings_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
    annual_savings_usd NUMERIC(14, 2) NOT NULL DEFAULT 0,
    savings_pct NUMERIC(6, 1) NOT NULL DEFAULT 0,
    public_snapshot JSONB NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_created_at ON public.reports (created_at DESC);

-- 2. Private lead capture records (NEVER exposed publicly)
CREATE TABLE IF NOT EXISTS public.leads (
    id TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    report_id TEXT NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    company_name TEXT,
    role TEXT,
    monthly_spend_band TEXT,
    email_status TEXT NOT NULL DEFAULT 'not_configured'
        CHECK (email_status IN ('sent', 'not_configured', 'failed'))
);

CREATE INDEX IF NOT EXISTS idx_leads_report_id ON public.leads (report_id);
CREATE INDEX IF NOT EXISTS idx_leads_email ON public.leads (email);

-- 3. Price-drop alert subscriptions (NEVER exposed publicly)
CREATE TABLE IF NOT EXISTS public.price_alerts (
    id TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    email TEXT NOT NULL,
    watched_providers TEXT[] NOT NULL DEFAULT '{}',
    current_monthly_spend_usd NUMERIC(14, 2)
);

CREATE INDEX IF NOT EXISTS idx_price_alerts_email ON public.price_alerts (email);

-- 4. Daily server-side LLM spend tracking (atomic concurrency-safe cap)
CREATE TABLE IF NOT EXISTS public.llm_daily_spend (
    day_utc TEXT PRIMARY KEY,
    spent_usd NUMERIC(12, 6) NOT NULL DEFAULT 0 CHECK (spent_usd >= 0),
    reserved_usd NUMERIC(12, 6) NOT NULL DEFAULT 0 CHECK (reserved_usd >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security on ALL tables.
-- Only the backend service_role key bypasses RLS; public/anon clients cannot read PII.
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.llm_daily_spend ENABLE ROW LEVEL SECURITY;

-- Explicitly deny anonymous/authenticated direct access to ALL tables.
-- All reads/writes go through the authenticated FastAPI backend using the service_role key.
DROP POLICY IF EXISTS "No public direct access on reports" ON public.reports;
CREATE POLICY "No public direct access on reports" ON public.reports FOR ALL USING (false);

DROP POLICY IF EXISTS "No public read on leads" ON public.leads;
CREATE POLICY "No public read on leads" ON public.leads FOR SELECT USING (false);

DROP POLICY IF EXISTS "No public read on price_alerts" ON public.price_alerts;
CREATE POLICY "No public read on price_alerts" ON public.price_alerts FOR SELECT USING (false);

DROP POLICY IF EXISTS "No public access on llm_daily_spend" ON public.llm_daily_spend;
CREATE POLICY "No public access on llm_daily_spend" ON public.llm_daily_spend FOR ALL USING (false);

-- 5. Atomic RPC: reserve budget before calling the LLM so concurrent requests cannot bypass the $5 cap.
CREATE OR REPLACE FUNCTION public.reserve_llm_spend(
    p_day TEXT,
    p_amount NUMERIC,
    p_cap NUMERIC
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_spent NUMERIC;
    v_reserved NUMERIC;
BEGIN
    IF p_amount <= 0 OR p_cap <= 0 THEN
        RETURN FALSE;
    END IF;

    -- Ensure the row for today exists before locking.
    INSERT INTO public.llm_daily_spend (day_utc, spent_usd, reserved_usd)
    VALUES (p_day, 0, 0)
    ON CONFLICT (day_utc) DO NOTHING;

    -- Row-level exclusive lock serializes concurrent reservations for the same day.
    SELECT spent_usd, reserved_usd
      INTO v_spent, v_reserved
      FROM public.llm_daily_spend
     WHERE day_utc = p_day
       FOR UPDATE;

    IF (v_spent + v_reserved + p_amount) > p_cap THEN
        RETURN FALSE;
    END IF;

    UPDATE public.llm_daily_spend
       SET reserved_usd = reserved_usd + p_amount,
           updated_at = NOW()
     WHERE day_utc = p_day;

    RETURN TRUE;
END;
$$;

-- 6. Atomic RPC: reconcile reservation into actual spend after LLM response (or 0 on timeout/failure).
CREATE OR REPLACE FUNCTION public.reconcile_llm_spend(
    p_day TEXT,
    p_reserved NUMERIC,
    p_actual NUMERIC
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    UPDATE public.llm_daily_spend
       SET reserved_usd = GREATEST(0, reserved_usd - GREATEST(0, p_reserved)),
           spent_usd = spent_usd + GREATEST(0, p_actual),
           updated_at = NOW()
     WHERE day_utc = p_day;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_llm_spend(TEXT, NUMERIC, NUMERIC) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reconcile_llm_spend(TEXT, NUMERIC, NUMERIC) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reserve_llm_spend(TEXT, NUMERIC, NUMERIC) TO service_role;
GRANT EXECUTE ON FUNCTION public.reconcile_llm_spend(TEXT, NUMERIC, NUMERIC) TO service_role;
