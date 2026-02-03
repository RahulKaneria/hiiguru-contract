-- Create contracts table
CREATE TABLE public.contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_company TEXT,
  customer_address TEXT,
  guru_name TEXT NOT NULL,
  guru_company TEXT,
  contract_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'partially_paid', 'fully_paid', 'approved')),
  payment_structure TEXT NOT NULL CHECK (payment_structure IN ('full', 'per-stage', 'custom-split')),
  custom_split_ratio TEXT,
  include_vat BOOLEAN NOT NULL DEFAULT false,
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_edited TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create contract stages table
CREATE TABLE public.contract_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  timeframe TEXT,
  comments TEXT,
  cost DECIMAL(10,2) NOT NULL,
  order_index INTEGER NOT NULL,
  payment_enabled BOOLEAN NOT NULL DEFAULT true,
  is_paid BOOLEAN NOT NULL DEFAULT false,
  stripe_payment_link_id TEXT,
  paid_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create contract signatures table
CREATE TABLE public.contract_signatures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE UNIQUE,
  client_signature_url TEXT,
  client_signed_at TIMESTAMP WITH TIME ZONE,
  guru_signature_url TEXT,
  guru_signed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create payment transactions table for tracking Stripe payments
CREATE TABLE public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  stage_id UUID REFERENCES public.contract_stages(id) ON DELETE SET NULL,
  stripe_checkout_session_id TEXT UNIQUE,
  stripe_payment_intent_id TEXT,
  amount DECIMAL(10,2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Allow public read access for now (will be refined later with auth)
CREATE POLICY "Allow public read access to contracts"
  ON public.contracts FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert to contracts"
  ON public.contracts FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update to contracts"
  ON public.contracts FOR UPDATE
  USING (true);

CREATE POLICY "Allow public read access to contract_stages"
  ON public.contract_stages FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert to contract_stages"
  ON public.contract_stages FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update to contract_stages"
  ON public.contract_stages FOR UPDATE
  USING (true);

CREATE POLICY "Allow public delete to contract_stages"
  ON public.contract_stages FOR DELETE
  USING (true);

CREATE POLICY "Allow public read access to contract_signatures"
  ON public.contract_signatures FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert to contract_signatures"
  ON public.contract_signatures FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update to contract_signatures"
  ON public.contract_signatures FOR UPDATE
  USING (true);

CREATE POLICY "Allow public read access to payment_transactions"
  ON public.payment_transactions FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert to payment_transactions"
  ON public.payment_transactions FOR INSERT
  WITH CHECK (true);

-- Create indexes for better query performance
CREATE INDEX idx_contracts_reference_number ON public.contracts(reference_number);
CREATE INDEX idx_contracts_status ON public.contracts(status);
CREATE INDEX idx_contract_stages_contract_id ON public.contract_stages(contract_id);
CREATE INDEX idx_payment_transactions_contract_id ON public.payment_transactions(contract_id);
CREATE INDEX idx_payment_transactions_stripe_session ON public.payment_transactions(stripe_checkout_session_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_contracts_updated_at
  BEFORE UPDATE ON public.contracts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_contract_stages_updated_at
  BEFORE UPDATE ON public.contract_stages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_contract_signatures_updated_at
  BEFORE UPDATE ON public.contract_signatures
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_payment_transactions_updated_at
  BEFORE UPDATE ON public.payment_transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();