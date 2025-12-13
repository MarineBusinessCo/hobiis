-- Add duration_unit column (menit/sesi)
ALTER TABLE public.services 
ADD COLUMN duration_unit text DEFAULT 'menit';

-- Add show_on_home column for homepage visibility
ALTER TABLE public.services 
ADD COLUMN show_on_home boolean DEFAULT true;