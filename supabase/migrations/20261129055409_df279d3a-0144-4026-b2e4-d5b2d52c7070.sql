CREATE TYPE public.app_role AS ENUM ('admin', 'usuario');

CREATE TABLE public.perfiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  activo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.perfiles TO authenticated;
GRANT ALL ON public.perfiles TO service_role;
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.roles_usuario (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.roles_usuario TO authenticated;
GRANT ALL ON public.roles_usuario TO service_role;
ALTER TABLE public.roles_usuario ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.roles_usuario WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.es_usuario_activo(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.perfiles WHERE id = _user_id AND activo)
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.es_usuario_activo(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.es_usuario_activo(uuid) TO authenticated, service_role;

CREATE POLICY "Ver perfil propio o admin" ON public.perfiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admin actualiza perfiles" ON public.perfiles FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
-- Only the activo flag may change
REVOKE UPDATE ON public.perfiles FROM authenticated;
GRANT UPDATE (activo) ON public.perfiles TO authenticated;

CREATE POLICY "Ver roles propios o admin" ON public.roles_usuario FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER perfiles_updated_at BEFORE UPDATE ON public.perfiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE es_admin boolean := lower(NEW.email) = 'marinooficial34@gmail.com';
BEGIN
  INSERT INTO public.perfiles (id, email, activo) VALUES (NEW.id, coalesce(NEW.email, ''), es_admin)
    ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.roles_usuario (user_id, role) VALUES (NEW.id, CASE WHEN es_admin THEN 'admin'::public.app_role ELSE 'usuario'::public.app_role END)
    ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Existing accounts
INSERT INTO public.perfiles (id, email, activo)
  SELECT id, coalesce(email, ''), lower(email) = 'marinooficial34@gmail.com' FROM auth.users
  ON CONFLICT (id) DO NOTHING;
INSERT INTO public.roles_usuario (user_id, role)
  SELECT id, CASE WHEN lower(email) = 'marinooficial34@gmail.com' THEN 'admin'::public.app_role ELSE 'usuario'::public.app_role END FROM auth.users
  ON CONFLICT DO NOTHING;

-- estudiantes: active users read and update; no insert/delete
GRANT SELECT, UPDATE ON public.estudiantes TO authenticated;
GRANT ALL ON public.estudiantes TO service_role;
CREATE POLICY "Activos ven cupos" ON public.estudiantes FOR SELECT TO authenticated
  USING ((SELECT public.es_usuario_activo((SELECT auth.uid()))));
CREATE POLICY "Activos actualizan cupos" ON public.estudiantes FOR UPDATE TO authenticated
  USING ((SELECT public.es_usuario_activo((SELECT auth.uid()))))
  WITH CHECK ((SELECT public.es_usuario_activo((SELECT auth.uid()))));

-- pagos
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pagos TO authenticated;
GRANT ALL ON public.pagos TO service_role;
CREATE INDEX IF NOT EXISTS pagos_estudiante_id_idx ON public.pagos (estudiante_id);
CREATE POLICY "Activos ven pagos" ON public.pagos FOR SELECT TO authenticated
  USING ((SELECT public.es_usuario_activo((SELECT auth.uid()))));
CREATE POLICY "Activos registran pagos" ON public.pagos FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.es_usuario_activo((SELECT auth.uid()))));
CREATE POLICY "Activos corrigen pagos" ON public.pagos FOR UPDATE TO authenticated
  USING ((SELECT public.es_usuario_activo((SELECT auth.uid()))))
  WITH CHECK ((SELECT public.es_usuario_activo((SELECT auth.uid()))));
CREATE POLICY "Activos quitan pagos" ON public.pagos FOR DELETE TO authenticated
  USING ((SELECT public.es_usuario_activo((SELECT auth.uid()))));