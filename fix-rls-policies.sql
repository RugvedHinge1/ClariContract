                -- Fix RLS Policies to Allow Service Role
                -- Run this in Supabase SQL Editor

                -- Drop existing policies first
                DROP POLICY IF EXISTS contracts_select_own ON public.contracts;
                DROP POLICY IF EXISTS contracts_modify_own ON public.contracts;
                DROP POLICY IF EXISTS contracts_insert_own ON public.contracts;
                DROP POLICY IF EXISTS contracts_update_own ON public.contracts;
                DROP POLICY IF EXISTS contracts_delete_own ON public.contracts;

                -- Create new policies that work with service role
                -- Policy for SELECT
                CREATE POLICY contracts_select_own
                ON public.contracts
                FOR SELECT
                USING (
                    auth.uid() = user_id OR 
                    auth.jwt() ->> 'role' = 'service_role'
                );

                -- Policy for INSERT
                CREATE POLICY contracts_insert_own
                ON public.contracts
                FOR INSERT
                WITH CHECK (
                    auth.uid() = user_id OR 
                    auth.jwt() ->> 'role' = 'service_role'
                );

                -- Policy for UPDATE
                CREATE POLICY contracts_update_own
                ON public.contracts
                FOR UPDATE
                USING (
                    auth.uid() = user_id OR 
                    auth.jwt() ->> 'role' = 'service_role'
                )
                WITH CHECK (
                    auth.uid() = user_id OR 
                    auth.jwt() ->> 'role' = 'service_role'
                );

                -- Policy for DELETE
                CREATE POLICY contracts_delete_own
                ON public.contracts
                FOR DELETE
                USING (
                    auth.uid() = user_id OR 
                    auth.jwt() ->> 'role' = 'service_role'
                );

                -- Verify RLS is enabled
                ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

                -- Show current policies
                SELECT 
                schemaname,
                tablename,
                policyname,
                permissive,
                roles,
                cmd,
                qual,
                with_check
                FROM pg_policies
                WHERE tablename = 'contracts';

