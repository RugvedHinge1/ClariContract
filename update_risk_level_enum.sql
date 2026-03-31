-- Update risk_level enum to include 'critical'
-- Run this in Supabase SQL Editor

-- First, check if we need to alter the enum
DO $$
BEGIN
  -- Check if 'critical' already exists in the enum
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_enum 
    WHERE enumlabel = 'critical' 
    AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'risk_level')
  ) THEN
    -- Add 'critical' to the enum (must be done before the enum is used)
    ALTER TYPE public.risk_level ADD VALUE IF NOT EXISTS 'critical';
    RAISE NOTICE 'Added ''critical'' to risk_level enum';
  ELSE
    RAISE NOTICE '''critical'' already exists in risk_level enum';
  END IF;
END $$;

-- Verify the enum now has all 4 values
SELECT enumlabel, enumsortorder 
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'risk_level')
ORDER BY enumsortorder;

