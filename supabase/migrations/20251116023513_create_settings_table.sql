-- Create settings table for clinic information
CREATE TABLE public.settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  website_name TEXT NOT NULL DEFAULT 'Klinik Sehat Harmoni',
  website_description TEXT DEFAULT 'Layanan kesehatan terpercaya untuk masyarakat',
  logo_url TEXT,
  address TEXT,
  phone TEXT,
  whatsapp TEXT,
  email TEXT,
  operating_hours JSONB DEFAULT '{
    "Senin - Jumat": "08.00 - 20.00",
    "Sabtu": "09.00 - 17.00",
    "Minggu": "Tutup"
  }'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- Only admins can manage settings
CREATE POLICY "Only admins can manage settings"
ON public.settings
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role = 'admin'
  )
);

-- Everyone can view settings
CREATE POLICY "Settings are viewable by everyone"
ON public.settings
FOR SELECT
USING (true);

-- Add trigger for timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_settings_updated_at
BEFORE UPDATE ON public.settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default settings
INSERT INTO public.settings (
  website_name,
  website_description,
  address,
  phone,
  whatsapp,
  email
) VALUES (
  'Klinik Sehat Harmoni',
  'Layanan kesehatan terpercaya untuk masyarakat',
  'Jl. Sehat Sejahtera No. 123, Jakarta Selatan, 12345, Indonesia',
  '+62 812-3456-7890',
  '+62 812-3456-7890',
  'info@sehatharmoni.id'
);