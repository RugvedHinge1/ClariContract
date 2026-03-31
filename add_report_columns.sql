-- Add new columns to reports table for ML-generated report data
-- Run this in Supabase SQL Editor

ALTER TABLE public.reports
ADD COLUMN IF NOT EXISTS summary_critical_risk integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS overview text,
ADD COLUMN IF NOT EXISTS markdown_report text,
ADD COLUMN IF NOT EXISTS key_risky_clauses jsonb DEFAULT '[]'::jsonb;

-- Add comment for documentation
COMMENT ON COLUMN public.reports.summary_critical_risk IS 'Number of clauses with critical risk level';
COMMENT ON COLUMN public.reports.overview IS 'ML-generated contract overview text';
COMMENT ON COLUMN public.reports.markdown_report IS 'Complete markdown-formatted report';
COMMENT ON COLUMN public.reports.key_risky_clauses IS 'Array of top risky clauses with previews';

