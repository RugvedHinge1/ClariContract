-- Supabase schema for ClariContract
-- This file is ADDITIVE and does not modify auth schema or existing tables.
-- Run it in the SQL editor of your Supabase project.

-- ENUMS ----------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'contract_status') THEN
    CREATE TYPE public.contract_status AS ENUM ('uploaded', 'processing', 'ready', 'failed');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'risk_level') THEN
    CREATE TYPE public.risk_level AS ENUM ('high', 'medium', 'low');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'recommendation_type') THEN
    CREATE TYPE public.recommendation_type AS ENUM ('not-recommended', 'review-carefully', 'generally-safe');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'explanation_detail_level') THEN
    CREATE TYPE public.explanation_detail_level AS ENUM ('simple', 'balanced', 'detailed', 'expert');
  END IF;
END $$;

-- TABLE: contracts -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  name text NOT NULL,
  type text,
  upload_date timestamptz NOT NULL DEFAULT now(),
  page_count integer,
  storage_path text,
  overall_risk_score integer,
  status contract_status NOT NULL DEFAULT 'uploaded'
);

-- TABLE: reports -------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts (id) ON DELETE CASCADE,
  summary_high_risk integer DEFAULT 0,
  summary_medium_risk integer DEFAULT 0,
  summary_low_risk integer DEFAULT 0,
  recommendation recommendation_type,
  raw_json jsonb
);

-- TABLE: clauses -------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.clauses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts (id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  risk_level risk_level NOT NULL,
  explanation text,
  why_risky text,
  suggested_rewrite text,
  page_number integer,
  is_negotiable boolean DEFAULT false
);

-- TABLE: analytics -----------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.analytics (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  total_contracts integer DEFAULT 0,
  high_risk_count integer DEFAULT 0,
  medium_risk_count integer DEFAULT 0,
  low_risk_count integer DEFAULT 0,
  last_analyzed_at timestamptz
);

-- TABLE: notifications -------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- TABLE: user_preferences ----------------------------------------------------

CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  explanation_detail_level explanation_detail_level NOT NULL DEFAULT 'balanced',
  auto_save_analyses boolean NOT NULL DEFAULT true,
  show_negotiation_suggestions boolean NOT NULL DEFAULT true,
  profile_type text
);

-- RLS POLICIES ---------------------------------------------------------------

ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clauses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- Each user can manage only their own contracts
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'contracts' AND policyname = 'contracts_select_own'
  ) THEN
    CREATE POLICY contracts_select_own
      ON public.contracts
      FOR SELECT
      USING (user_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'contracts' AND policyname = 'contracts_modify_own'
  ) THEN
    CREATE POLICY contracts_modify_own
      ON public.contracts
      FOR ALL
      USING (user_id = auth.uid())
      WITH CHECK (user_id = auth.uid());
  END IF;
END $$;

-- Reports / clauses are scoped via contract ownership
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'reports' AND policyname = 'reports_by_contract_owner'
  ) THEN
    CREATE POLICY reports_by_contract_owner
      ON public.reports
      FOR ALL
      USING (EXISTS (
        SELECT 1 FROM public.contracts c
        WHERE c.id = reports.contract_id AND c.user_id = auth.uid()
      ))
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.contracts c
        WHERE c.id = reports.contract_id AND c.user_id = auth.uid()
      ));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clauses' AND policyname = 'clauses_by_contract_owner'
  ) THEN
    CREATE POLICY clauses_by_contract_owner
      ON public.clauses
      FOR ALL
      USING (EXISTS (
        SELECT 1 FROM public.contracts c
        WHERE c.id = clauses.contract_id AND c.user_id = auth.uid()
      ))
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.contracts c
        WHERE c.id = clauses.contract_id AND c.user_id = auth.uid()
      ));
  END IF;
END $$;

-- Analytics: one row per user
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'analytics' AND policyname = 'analytics_own'
  ) THEN
    CREATE POLICY analytics_own
      ON public.analytics
      FOR ALL
      USING (user_id = auth.uid())
      WITH CHECK (user_id = auth.uid());
  END IF;
END $$;

-- Notifications: per user
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notifications' AND policyname = 'notifications_own'
  ) THEN
    CREATE POLICY notifications_own
      ON public.notifications
      FOR ALL
      USING (user_id = auth.uid())
      WITH CHECK (user_id = auth.uid());
  END IF;
END $$;

-- User preferences: per user
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_preferences' AND policyname = 'user_preferences_own'
  ) THEN
    CREATE POLICY user_preferences_own
      ON public.user_preferences
      FOR ALL
      USING (user_id = auth.uid())
      WITH CHECK (user_id = auth.uid());
  END IF;
END $$;

-- Optional: simple trigger to keep analytics.total_contracts in sync
-- You can extend this later for detailed risk counters.

CREATE OR REPLACE FUNCTION public.update_analytics_on_contract()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.analytics (user_id, total_contracts, last_analyzed_at)
    VALUES (NEW.user_id, 1, now())
    ON CONFLICT (user_id)
    DO UPDATE
      SET total_contracts = public.analytics.total_contracts + 1,
          last_analyzed_at = now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_update_analytics_on_contract ON public.contracts;

CREATE TRIGGER trg_update_analytics_on_contract
AFTER INSERT ON public.contracts
FOR EACH ROW
EXECUTE FUNCTION public.update_analytics_on_contract();


