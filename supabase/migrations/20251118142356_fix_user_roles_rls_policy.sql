-- Fix user_roles RLS policy to allow first admin creation and admin management

-- Drop existing policies
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can insert roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can update roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can delete roles" ON public.user_roles;

-- Create new policies with better logic
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Allow role assignment"
  ON public.user_roles FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Allow if user is admin
    public.has_role(auth.uid(), 'admin')
    -- OR allow first admin creation (if no admins exist yet)
    OR (
      role = 'admin'
      AND NOT EXISTS (
        SELECT 1 FROM public.user_roles WHERE role = 'admin'
      )
    )
  );

CREATE POLICY "Admins can update roles"
  ON public.user_roles FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete roles"
  ON public.user_roles FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));