ALTER TABLE public.solicitudes_cambio
  ALTER COLUMN actividad_id DROP NOT NULL,
  ADD COLUMN asunto text;

DROP POLICY "Enviar solicitud propia" ON public.solicitudes_cambio;
CREATE POLICY "Enviar solicitud propia" ON public.solicitudes_cambio
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (SELECT public.es_usuario_activo((SELECT auth.uid())))
    AND estado = 'pendiente'
    AND resuelto_por IS NULL
    AND resuelto_en IS NULL
    AND respuesta IS NULL
    AND (
      (actividad_id IS NOT NULL AND asunto IS NULL AND EXISTS (
        SELECT 1 FROM public.actividades a WHERE a.id = solicitudes_cambio.actividad_id
      ))
      OR
      (actividad_id IS NULL AND nullif(btrim(asunto), '') IS NOT NULL)
    )
  );

CREATE OR REPLACE FUNCTION public.resolver_solicitud(p_id uuid, p_aprobar boolean, p_respuesta text)
RETURNS text LANGUAGE plpgsql SET search_path TO '' AS $$
DECLARE s public.solicitudes_cambio; titulo_act text;
BEGIN
  IF NOT public.es_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Solo un administrador puede resolver solicitudes';
  END IF;
  SELECT * INTO s FROM public.solicitudes_cambio WHERE id = p_id AND estado = 'pendiente' FOR UPDATE;
  IF NOT FOUND THEN RETURN 'La solicitud ya fue resuelta'; END IF;

  IF p_aprobar AND s.actividad_id IS NOT NULL THEN
    UPDATE public.actividades SET
      fecha = coalesce(s.fecha_propuesta, fecha),
      hora_inicio = coalesce(s.hora_inicio_propuesta, hora_inicio),
      hora_fin = coalesce(s.hora_fin_propuesta, hora_fin)
    WHERE id = s.actividad_id;
  END IF;
  IF s.actividad_id IS NOT NULL THEN
    SELECT titulo INTO titulo_act FROM public.actividades WHERE id = s.actividad_id;
  END IF;

  UPDATE public.solicitudes_cambio SET
    estado = CASE WHEN p_aprobar THEN 'aprobada' ELSE 'rechazada' END,
    respuesta = nullif(trim(coalesce(p_respuesta, '')), ''),
    resuelto_por = auth.uid(), resuelto_en = now()
  WHERE id = p_id;

  INSERT INTO public.notificaciones (titulo, mensaje, user_id)
  VALUES (CASE WHEN p_aprobar THEN 'Solicitud aprobada' ELSE 'Solicitud rechazada' END,
          'Tu solicitud sobre «' || coalesce(titulo_act, s.asunto, 'trámite institucional') || '» fue '
            || CASE WHEN p_aprobar THEN 'aprobada.' ELSE 'rechazada.' END
            || coalesce(' ' || nullif(trim(coalesce(p_respuesta, '')), ''), ''),
          s.user_id);
  RETURN CASE WHEN p_aprobar THEN 'Solicitud aprobada' ELSE 'Solicitud rechazada' END;
END; $$;
REVOKE EXECUTE ON FUNCTION public.resolver_solicitud(uuid, boolean, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.resolver_solicitud(uuid, boolean, text) TO authenticated, service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notificaciones'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notificaciones;
  END IF;
END $$;