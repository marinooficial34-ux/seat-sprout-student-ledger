-- 1. Columnas nuevas (sin tocar datos existentes)
ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS nombre text,
  ADD COLUMN IF NOT EXISTS debe_cambiar_password boolean NOT NULL DEFAULT false;
ALTER TABLE public.roles_usuario ADD COLUMN IF NOT EXISTS principal boolean NOT NULL DEFAULT false;
ALTER TABLE public.estudiantes ADD COLUMN IF NOT EXISTS user_id uuid UNIQUE REFERENCES public.perfiles(id) ON DELETE SET NULL;

UPDATE public.roles_usuario r SET principal = true
FROM public.perfiles p
WHERE p.id = r.user_id AND r.role = 'admin' AND lower(p.email) = 'marinooficial34@gmail.com';

-- 2. Funciones de permisos
CREATE OR REPLACE FUNCTION public.es_usuario_activo(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.perfiles WHERE id = _user_id AND activo AND NOT debe_cambiar_password)
$$;

CREATE OR REPLACE FUNCTION public.es_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.roles_usuario r JOIN public.perfiles p ON p.id = r.user_id
    WHERE r.user_id = _user_id AND r.role = 'admin' AND p.activo AND NOT p.debe_cambiar_password)
$$;

CREATE OR REPLACE FUNCTION public.es_admin_principal(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.roles_usuario r JOIN public.perfiles p ON p.id = r.user_id
    WHERE r.user_id = _user_id AND r.role = 'admin' AND r.principal AND p.activo)
$$;

REVOKE EXECUTE ON FUNCTION public.es_admin(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.es_admin_principal(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.es_admin(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.es_admin_principal(uuid) TO authenticated, service_role;

-- 3. Máximo dos administradores
CREATE OR REPLACE FUNCTION public.limitar_administradores()
RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN
  IF NEW.role = 'admin' AND (SELECT count(*) FROM public.roles_usuario WHERE role = 'admin' AND id <> NEW.id) >= 2 THEN
    RAISE EXCEPTION 'Solo puede haber dos cuentas administrativas';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER limitar_administradores BEFORE INSERT OR UPDATE ON public.roles_usuario
  FOR EACH ROW EXECUTE FUNCTION public.limitar_administradores();

-- 4. Al liberar un cupo se quita el enlace con la cuenta
CREATE OR REPLACE FUNCTION public.desenlazar_cupo_libre()
RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN
  IF NEW.estado_cupo IS DISTINCT FROM 'ocupado' THEN NEW.user_id := NULL; END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER desenlazar_cupo_libre BEFORE UPDATE ON public.estudiantes
  FOR EACH ROW EXECUTE FUNCTION public.desenlazar_cupo_libre();

-- 5. Permisos de cupos, pagos, perfiles y fotos: solo administradores; el estudiante ve lo suyo
DROP POLICY "Activos actualizan cupos" ON public.estudiantes;
DROP POLICY "Activos ven cupos" ON public.estudiantes;
CREATE POLICY "Admin o titular ven cupos" ON public.estudiantes FOR SELECT TO authenticated
  USING ((SELECT public.es_admin((SELECT auth.uid()))) OR (user_id = (SELECT auth.uid()) AND (SELECT public.es_usuario_activo((SELECT auth.uid())))));
CREATE POLICY "Admin actualiza cupos" ON public.estudiantes FOR UPDATE TO authenticated
  USING ((SELECT public.es_admin((SELECT auth.uid())))) WITH CHECK ((SELECT public.es_admin((SELECT auth.uid()))));

DROP POLICY "Activos corrigen pagos" ON public.pagos;
DROP POLICY "Activos registran pagos" ON public.pagos;
DROP POLICY "Activos ven pagos" ON public.pagos;
DROP POLICY "Admin quita pagos" ON public.pagos;
CREATE POLICY "Admin ve pagos" ON public.pagos FOR SELECT TO authenticated USING ((SELECT public.es_admin((SELECT auth.uid()))));
CREATE POLICY "Admin registra pagos" ON public.pagos FOR INSERT TO authenticated WITH CHECK ((SELECT public.es_admin((SELECT auth.uid()))));
CREATE POLICY "Admin corrige pagos" ON public.pagos FOR UPDATE TO authenticated
  USING ((SELECT public.es_admin((SELECT auth.uid())))) WITH CHECK ((SELECT public.es_admin((SELECT auth.uid()))));
CREATE POLICY "Admin quita pagos" ON public.pagos FOR DELETE TO authenticated USING ((SELECT public.es_admin((SELECT auth.uid()))));

-- Las cuentas se administran solo desde el servidor
DROP POLICY "Admin actualiza perfiles" ON public.perfiles;

DROP POLICY "Activos quitan fotos estudiantes" ON storage.objects;
DROP POLICY "Activos actualizan fotos estudiantes" ON storage.objects;
DROP POLICY "Activos suben fotos estudiantes" ON storage.objects;
DROP POLICY "Activos ven fotos estudiantes" ON storage.objects;
CREATE POLICY "Admin o titular ven fotos estudiantes" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'fotos-estudiantes' AND ((SELECT public.es_admin((SELECT auth.uid())))
    OR EXISTS (SELECT 1 FROM public.estudiantes e WHERE e.user_id = (SELECT auth.uid()) AND e.foto_url = storage.objects.name)));
CREATE POLICY "Admin sube fotos estudiantes" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'fotos-estudiantes' AND (SELECT public.es_admin((SELECT auth.uid()))));
CREATE POLICY "Admin actualiza fotos estudiantes" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'fotos-estudiantes' AND (SELECT public.es_admin((SELECT auth.uid()))))
  WITH CHECK (bucket_id = 'fotos-estudiantes' AND (SELECT public.es_admin((SELECT auth.uid()))));
CREATE POLICY "Admin quita fotos estudiantes" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'fotos-estudiantes' AND (SELECT public.es_admin((SELECT auth.uid()))));

-- 6. Eventos
CREATE TABLE public.eventos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  fecha date NOT NULL,
  hora time,
  lugar text,
  descripcion text,
  publicado boolean NOT NULL DEFAULT false,
  archivado boolean NOT NULL DEFAULT false,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.eventos TO authenticated;
GRANT ALL ON public.eventos TO service_role;
ALTER TABLE public.eventos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ver eventos" ON public.eventos FOR SELECT TO authenticated
  USING ((SELECT public.es_admin((SELECT auth.uid()))) OR (publicado AND NOT archivado AND (SELECT public.es_usuario_activo((SELECT auth.uid())))));
CREATE POLICY "Admin crea eventos" ON public.eventos FOR INSERT TO authenticated WITH CHECK ((SELECT public.es_admin((SELECT auth.uid()))));
CREATE POLICY "Admin edita eventos" ON public.eventos FOR UPDATE TO authenticated
  USING ((SELECT public.es_admin((SELECT auth.uid())))) WITH CHECK ((SELECT public.es_admin((SELECT auth.uid()))));
CREATE TRIGGER eventos_updated_at BEFORE UPDATE ON public.eventos FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 7. Actividades (cronogramas, logística, rotaciones) y asignaciones
CREATE TABLE public.actividades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo text NOT NULL CHECK (tipo IN ('cronograma', 'logistica', 'rotacion')),
  titulo text NOT NULL,
  descripcion text,
  fecha date NOT NULL,
  hora_inicio time,
  hora_fin time,
  lugar text,
  evento_id uuid REFERENCES public.eventos(id) ON DELETE SET NULL,
  publicado boolean NOT NULL DEFAULT false,
  para_todos boolean NOT NULL DEFAULT true,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX actividades_evento_idx ON public.actividades (evento_id);
CREATE INDEX actividades_tipo_fecha_idx ON public.actividades (tipo, fecha);

CREATE TABLE public.actividad_asignaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actividad_id uuid NOT NULL REFERENCES public.actividades(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.perfiles(id) ON DELETE CASCADE,
  responsabilidad text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (actividad_id, user_id)
);
CREATE INDEX actividad_asignaciones_user_idx ON public.actividad_asignaciones (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.actividades TO authenticated;
GRANT ALL ON public.actividades TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.actividad_asignaciones TO authenticated;
GRANT ALL ON public.actividad_asignaciones TO service_role;
ALTER TABLE public.actividades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.actividad_asignaciones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ver asignaciones" ON public.actividad_asignaciones FOR SELECT TO authenticated
  USING ((SELECT public.es_admin((SELECT auth.uid()))) OR (user_id = (SELECT auth.uid()) AND (SELECT public.es_usuario_activo((SELECT auth.uid())))));
CREATE POLICY "Admin crea asignaciones" ON public.actividad_asignaciones FOR INSERT TO authenticated WITH CHECK ((SELECT public.es_admin((SELECT auth.uid()))));
CREATE POLICY "Admin edita asignaciones" ON public.actividad_asignaciones FOR UPDATE TO authenticated
  USING ((SELECT public.es_admin((SELECT auth.uid())))) WITH CHECK ((SELECT public.es_admin((SELECT auth.uid()))));
CREATE POLICY "Admin quita asignaciones" ON public.actividad_asignaciones FOR DELETE TO authenticated USING ((SELECT public.es_admin((SELECT auth.uid()))));

CREATE POLICY "Ver actividades" ON public.actividades FOR SELECT TO authenticated
  USING ((SELECT public.es_admin((SELECT auth.uid())))
    OR (publicado AND (SELECT public.es_usuario_activo((SELECT auth.uid())))
        AND (para_todos OR EXISTS (SELECT 1 FROM public.actividad_asignaciones a WHERE a.actividad_id = actividades.id AND a.user_id = (SELECT auth.uid())))));
CREATE POLICY "Admin crea actividades" ON public.actividades FOR INSERT TO authenticated WITH CHECK ((SELECT public.es_admin((SELECT auth.uid()))));
CREATE POLICY "Admin edita actividades" ON public.actividades FOR UPDATE TO authenticated
  USING ((SELECT public.es_admin((SELECT auth.uid())))) WITH CHECK ((SELECT public.es_admin((SELECT auth.uid()))));
CREATE POLICY "Admin quita actividades" ON public.actividades FOR DELETE TO authenticated USING ((SELECT public.es_admin((SELECT auth.uid()))));
CREATE TRIGGER actividades_updated_at BEFORE UPDATE ON public.actividades FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 8. Avisos
CREATE TABLE public.notificaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  mensaje text NOT NULL,
  user_id uuid REFERENCES public.perfiles(id) ON DELETE CASCADE,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notificaciones_user_idx ON public.notificaciones (user_id);
CREATE TABLE public.notificaciones_leidas (
  notificacion_id uuid NOT NULL REFERENCES public.notificaciones(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  leida_en timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (notificacion_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.notificaciones TO authenticated;
GRANT ALL ON public.notificaciones TO service_role;
GRANT SELECT, INSERT ON public.notificaciones_leidas TO authenticated;
GRANT ALL ON public.notificaciones_leidas TO service_role;
ALTER TABLE public.notificaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notificaciones_leidas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ver avisos propios o generales" ON public.notificaciones FOR SELECT TO authenticated
  USING ((SELECT public.es_admin((SELECT auth.uid())))
    OR ((SELECT public.es_usuario_activo((SELECT auth.uid()))) AND (user_id IS NULL OR user_id = (SELECT auth.uid()))));
CREATE POLICY "Admin publica avisos" ON public.notificaciones FOR INSERT TO authenticated WITH CHECK ((SELECT public.es_admin((SELECT auth.uid()))));
CREATE POLICY "Admin quita avisos" ON public.notificaciones FOR DELETE TO authenticated USING ((SELECT public.es_admin((SELECT auth.uid()))));
CREATE POLICY "Ver lecturas propias" ON public.notificaciones_leidas FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Marcar lecturas propias" ON public.notificaciones_leidas FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.es_usuario_activo((SELECT auth.uid()))));

-- 9. Solicitudes de cambio de hora o rotación
CREATE TABLE public.solicitudes_cambio (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actividad_id uuid NOT NULL REFERENCES public.actividades(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.perfiles(id) ON DELETE CASCADE,
  motivo text NOT NULL,
  fecha_propuesta date,
  hora_inicio_propuesta time,
  hora_fin_propuesta time,
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
  respuesta text,
  resuelto_por uuid,
  resuelto_en timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX solicitudes_actividad_idx ON public.solicitudes_cambio (actividad_id);
CREATE INDEX solicitudes_user_idx ON public.solicitudes_cambio (user_id);
GRANT SELECT, INSERT, UPDATE ON public.solicitudes_cambio TO authenticated;
GRANT ALL ON public.solicitudes_cambio TO service_role;
ALTER TABLE public.solicitudes_cambio ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ver solicitudes propias o admin" ON public.solicitudes_cambio FOR SELECT TO authenticated
  USING ((SELECT public.es_admin((SELECT auth.uid()))) OR user_id = (SELECT auth.uid()));
CREATE POLICY "Enviar solicitud propia" ON public.solicitudes_cambio FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.es_usuario_activo((SELECT auth.uid())))
    AND estado = 'pendiente' AND resuelto_por IS NULL AND resuelto_en IS NULL AND respuesta IS NULL
    AND EXISTS (SELECT 1 FROM public.actividades a WHERE a.id = actividad_id));
CREATE POLICY "Admin resuelve solicitudes" ON public.solicitudes_cambio FOR UPDATE TO authenticated
  USING ((SELECT public.es_admin((SELECT auth.uid())))) WITH CHECK ((SELECT public.es_admin((SELECT auth.uid()))));

CREATE OR REPLACE FUNCTION public.resolver_solicitud(p_id uuid, p_aprobar boolean, p_respuesta text)
RETURNS text LANGUAGE plpgsql SET search_path TO '' AS $$
DECLARE s public.solicitudes_cambio; titulo_act text;
BEGIN
  IF NOT public.es_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Solo un administrador puede resolver solicitudes';
  END IF;
  SELECT * INTO s FROM public.solicitudes_cambio WHERE id = p_id AND estado = 'pendiente' FOR UPDATE;
  IF NOT FOUND THEN RETURN 'La solicitud ya fue resuelta'; END IF;

  IF p_aprobar THEN
    UPDATE public.actividades SET
      fecha = coalesce(s.fecha_propuesta, fecha),
      hora_inicio = coalesce(s.hora_inicio_propuesta, hora_inicio),
      hora_fin = coalesce(s.hora_fin_propuesta, hora_fin)
    WHERE id = s.actividad_id;
  END IF;
  SELECT titulo INTO titulo_act FROM public.actividades WHERE id = s.actividad_id;

  UPDATE public.solicitudes_cambio SET
    estado = CASE WHEN p_aprobar THEN 'aprobada' ELSE 'rechazada' END,
    respuesta = nullif(trim(coalesce(p_respuesta, '')), ''),
    resuelto_por = auth.uid(), resuelto_en = now()
  WHERE id = p_id;

  INSERT INTO public.notificaciones (titulo, mensaje, user_id)
  VALUES (CASE WHEN p_aprobar THEN 'Solicitud aprobada' ELSE 'Solicitud rechazada' END,
          'Tu solicitud de cambio para «' || coalesce(titulo_act, 'la actividad') || '» fue '
            || CASE WHEN p_aprobar THEN 'aprobada.' ELSE 'rechazada.' END
            || coalesce(' ' || nullif(trim(coalesce(p_respuesta, '')), ''), ''),
          s.user_id);
  RETURN CASE WHEN p_aprobar THEN 'Solicitud aprobada' ELSE 'Solicitud rechazada' END;
END; $$;
REVOKE EXECUTE ON FUNCTION public.resolver_solicitud(uuid, boolean, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.resolver_solicitud(uuid, boolean, text) TO authenticated, service_role;

-- 10. Historial automático e inmutable
CREATE TABLE public.historial (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tabla text NOT NULL,
  accion text NOT NULL,
  registro_id uuid,
  user_id uuid,
  resumen text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX historial_fecha_idx ON public.historial (created_at DESC);
GRANT SELECT ON public.historial TO authenticated;
GRANT ALL ON public.historial TO service_role;
ALTER TABLE public.historial ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin ve historial" ON public.historial FOR SELECT TO authenticated USING ((SELECT public.es_admin((SELECT auth.uid()))));

CREATE OR REPLACE FUNCTION public.registrar_historial()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE j jsonb;
BEGIN
  IF TG_OP = 'DELETE' THEN j := to_jsonb(OLD); ELSE j := to_jsonb(NEW); END IF;
  INSERT INTO public.historial (tabla, accion, registro_id, user_id, resumen)
  VALUES (TG_TABLE_NAME, TG_OP, (j->>'id')::uuid, auth.uid(),
    left(coalesce(CASE WHEN j ? 'numero_cupo' THEN 'Cupo ' || (j->>'numero_cupo') || ': ' || coalesce(j->>'nombre', 'libre') END,
                  j->>'titulo', j->>'nombre', j->>'motivo', j->>'responsabilidad', ''), 200));
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.registrar_historial() FROM public, anon, authenticated;

CREATE TRIGGER historial_eventos AFTER INSERT OR UPDATE ON public.eventos FOR EACH ROW EXECUTE FUNCTION public.registrar_historial();
CREATE TRIGGER historial_actividades AFTER INSERT OR UPDATE OR DELETE ON public.actividades FOR EACH ROW EXECUTE FUNCTION public.registrar_historial();
CREATE TRIGGER historial_asignaciones AFTER INSERT OR UPDATE OR DELETE ON public.actividad_asignaciones FOR EACH ROW EXECUTE FUNCTION public.registrar_historial();
CREATE TRIGGER historial_solicitudes AFTER INSERT OR UPDATE ON public.solicitudes_cambio FOR EACH ROW EXECUTE FUNCTION public.registrar_historial();
CREATE TRIGGER historial_estudiantes AFTER UPDATE ON public.estudiantes FOR EACH ROW EXECUTE FUNCTION public.registrar_historial();

-- 11. Avisos en tiempo real
ALTER PUBLICATION supabase_realtime ADD TABLE public.notificaciones;