-- ==============================================================
-- SpendWise Supabase Database Schema & Row Level Security (RLS)
-- Run this script in the Supabase SQL Editor (Dashboard -> SQL Editor)
-- ==============================================================

-- 1. Create transactions table
CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    category TEXT NOT NULL,
    date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Index for speedy user-based & date queries
CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON public.transactions(user_id, date);

-- 2. Create budgets table
CREATE TABLE IF NOT EXISTS public.budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    month_key TEXT NOT NULL, -- format YYYY-MM
    amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT unique_user_month_budget UNIQUE (user_id, month_key)
);

-- Index for budget lookups
CREATE INDEX IF NOT EXISTS idx_budgets_user_month ON public.budgets(user_id, month_key);

-- 3. Enable Row Level Security (RLS) on both tables
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;

-- 4. Policies for transactions table
-- Users can only read their own transactions
CREATE POLICY "Users can view their own transactions" 
ON public.transactions 
FOR SELECT 
TO authenticated 
USING (auth.uid() = user_id);

-- Users can only insert transactions for themselves
CREATE POLICY "Users can insert their own transactions" 
ON public.transactions 
FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- Users can only update their own transactions
CREATE POLICY "Users can update their own transactions" 
ON public.transactions 
FOR UPDATE 
TO authenticated 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can only delete their own transactions
CREATE POLICY "Users can delete their own transactions" 
ON public.transactions 
FOR DELETE 
TO authenticated 
USING (auth.uid() = user_id);

-- 5. Policies for budgets table
-- Users can only read their own budgets
CREATE POLICY "Users can view their own budgets" 
ON public.budgets 
FOR SELECT 
TO authenticated 
USING (auth.uid() = user_id);

-- Users can only insert their own budgets
CREATE POLICY "Users can insert their own budgets" 
ON public.budgets 
FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- Users can only update their own budgets
CREATE POLICY "Users can update their own budgets" 
ON public.budgets 
FOR UPDATE 
TO authenticated 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can only delete their own budgets
CREATE POLICY "Users can delete their own budgets" 
ON public.budgets 
FOR DELETE 
TO authenticated 
USING (auth.uid() = user_id);
