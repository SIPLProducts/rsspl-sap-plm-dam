CREATE TABLE public.um_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.um_roles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.um_roles TO authenticated;
GRANT ALL ON public.um_roles TO service_role;
ALTER TABLE public.um_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads um_roles" ON public.um_roles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins insert um_roles" ON public.um_roles FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update um_roles" ON public.um_roles FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete um_roles" ON public.um_roles FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER um_roles_updated BEFORE UPDATE ON public.um_roles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();