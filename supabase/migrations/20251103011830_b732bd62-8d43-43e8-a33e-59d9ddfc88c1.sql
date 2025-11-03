-- Create settings table for website configuration
CREATE TABLE public.settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  website_name TEXT NOT NULL DEFAULT 'Klinik Sehat Harmoni',
  website_description TEXT DEFAULT 'Klinik terapi holistik profesional',
  logo_url TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  operating_hours JSONB DEFAULT '{"senin":"08:00-17:00","selasa":"08:00-17:00","rabu":"08:00-17:00","kamis":"08:00-17:00","jumat":"08:00-17:00","sabtu":"08:00-14:00","minggu":"Tutup"}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- Anyone can view settings
CREATE POLICY "Anyone can view settings"
  ON public.settings FOR SELECT
  USING (true);

-- Only admins can update settings
CREATE POLICY "Admins can update settings"
  ON public.settings FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Only admins can insert settings
CREATE POLICY "Admins can insert settings"
  ON public.settings FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Trigger for settings updated_at
CREATE TRIGGER update_settings_updated_at
  BEFORE UPDATE ON public.settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default settings
INSERT INTO public.settings (website_name, website_description, address, phone, email) 
VALUES (
  'Klinik Sehat Harmoni',
  'Klinik terapi holistik profesional dengan layanan akupresur, bekam, hipnoterapi, konsultasi, dan training',
  'Jl. Contoh No. 123, Jakarta',
  '021-12345678',
  'info@kliniksehatharmoni.com'
);

-- Create view for user management (combines profiles and roles)
CREATE OR REPLACE VIEW public.users_with_roles AS
SELECT 
  p.id,
  p.full_name,
  p.phone,
  p.created_at,
  COALESCE(
    (SELECT json_agg(role) FROM public.user_roles WHERE user_id = p.id),
    '[]'::json
  ) as roles
FROM public.profiles p;

-- RLS for the view (only admins can view)
ALTER VIEW public.users_with_roles SET (security_invoker = true);