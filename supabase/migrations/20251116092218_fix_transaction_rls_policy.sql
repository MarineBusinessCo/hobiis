-- Fix RLS policy for transactions table to allow authenticated users to create transactions

-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "Staff can create transactions" ON public.transactions;

-- Create a new policy that allows authenticated users to create transactions
CREATE POLICY "Authenticated users can create transactions"
  ON public.transactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- Also update the SELECT policy to allow authenticated users to view transactions
DROP POLICY IF EXISTS "Staff can view transactions" ON public.transactions;

CREATE POLICY "Authenticated users can view transactions"
  ON public.transactions FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);