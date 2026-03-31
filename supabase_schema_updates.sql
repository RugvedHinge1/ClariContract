-- CRITICAL SCHEMA UPDATES
-- Run this in Supabase SQL Editor to add missing fields

-- =============================================================================
-- 1. UPDATE ENUMS
-- =============================================================================

-- Add 'critical' to risk_level enum
ALTER TYPE public.risk_level ADD VALUE IF NOT EXISTS 'critical';

-- Add 'completed' to contract_status enum (if using PostgreSQL 12+)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumlabel = 'completed' 
    AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'contract_status')
  ) THEN
    ALTER TYPE public.contract_status ADD VALUE 'completed';
  END IF;
END $$;

-- =============================================================================
-- 2. ADD MISSING COLUMNS TO CLAUSES TABLE
-- =============================================================================

-- Add clause_number (for ordering)
ALTER TABLE public.clauses 
ADD COLUMN IF NOT EXISTS clause_number integer;

-- Add ML confidence scores (for transparency)
ALTER TABLE public.clauses 
ADD COLUMN IF NOT EXISTS clause_type_confidence numeric(5,4);

ALTER TABLE public.clauses 
ADD COLUMN IF NOT EXISTS risk_confidence numeric(5,4);

-- Add clause_type field (useful for filtering)
ALTER TABLE public.clauses 
ADD COLUMN IF NOT EXISTS clause_type text;

-- =============================================================================
-- 3. ADD MISSING COLUMN TO NOTIFICATIONS TABLE
-- =============================================================================

-- Add metadata for storing extra info like contract_id
ALTER TABLE public.notifications 
ADD COLUMN IF NOT EXISTS metadata jsonb;

-- Rename 'body' to 'message' for consistency (optional - if not done yet)
-- If 'body' already has data, copy it first:
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'notifications' 
    AND column_name = 'body'
  ) THEN
    -- Add message column
    ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS message text;
    
    -- Copy existing data
    UPDATE public.notifications SET message = body WHERE message IS NULL;
    
    -- Note: You can drop 'body' column later if you want
    -- ALTER TABLE public.notifications DROP COLUMN body;
  END IF;
END $$;

-- =============================================================================
-- 4. CREATE INDEXES FOR PERFORMANCE
-- =============================================================================

-- Index on contract_id for faster clause lookups
CREATE INDEX IF NOT EXISTS idx_clauses_contract_id 
ON public.clauses(contract_id);

-- Index on user_id for faster contract lookups
CREATE INDEX IF NOT EXISTS idx_contracts_user_id 
ON public.contracts(user_id);

-- Index on contract status for filtering
CREATE INDEX IF NOT EXISTS idx_contracts_status 
ON public.contracts(status);

-- Index on notification user_id and is_read
CREATE INDEX IF NOT EXISTS idx_notifications_user_read 
ON public.notifications(user_id, is_read);

-- Index on clause risk_level for filtering
CREATE INDEX IF NOT EXISTS idx_clauses_risk_level 
ON public.clauses(risk_level);

-- =============================================================================
-- 5. ADD HELPFUL COMMENTS
-- =============================================================================

COMMENT ON COLUMN public.clauses.clause_type_confidence IS 
'ML model confidence score (0-1) for clause type classification';

COMMENT ON COLUMN public.clauses.risk_confidence IS 
'ML model confidence score (0-1) for risk level assessment';

COMMENT ON COLUMN public.clauses.clause_number IS 
'Sequential number of clause within contract (for ordering)';

COMMENT ON COLUMN public.notifications.metadata IS 
'JSON object storing additional context (e.g., contract_id, analysis results)';

-- =============================================================================
-- VERIFICATION QUERIES
-- =============================================================================

-- Run these to verify updates:

-- Check all enum values
SELECT enumlabel 
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'risk_level')
ORDER BY enumsortorder;

-- Check clauses table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'clauses'
ORDER BY ordinal_position;

-- Check indexes
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename IN ('clauses', 'contracts', 'notifications')
ORDER BY tablename, indexname;

