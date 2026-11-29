CREATE OR REPLACE FUNCTION public.proteger_cupos()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Los 32 cupos son fijos: no se pueden crear ni eliminar filas';
  END IF;

  IF NEW.numero_cupo IS DISTINCT FROM OLD.numero_cupo THEN
    RAISE EXCEPTION 'El número de cupo no se puede modificar';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.proteger_cupos() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS proteger_numero_cupo ON public.estudiantes;
CREATE TRIGGER proteger_numero_cupo
BEFORE UPDATE OF numero_cupo ON public.estudiantes
FOR EACH ROW
EXECUTE FUNCTION public.proteger_cupos();

DROP TRIGGER IF EXISTS proteger_filas_cupos ON public.estudiantes;
CREATE TRIGGER proteger_filas_cupos
BEFORE INSERT OR DELETE ON public.estudiantes
FOR EACH ROW
EXECUTE FUNCTION public.proteger_cupos();

CREATE OR REPLACE FUNCTION public.registrar_persona(p_numero_cupo integer, p_nombre text, p_documento text, p_telefono text)
RETURNS text
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  UPDATE public.estudiantes
  SET
    nombre = p_nombre,
    documento = p_documento,
    telefono = p_telefono,
    estado_pago = 'Pendiente',
    estado_cupo = 'ocupado'
  WHERE numero_cupo = p_numero_cupo
    AND estado_cupo = 'reservado';

  IF NOT FOUND THEN
    RETURN 'El cupo no esta reservado';
  END IF;

  RETURN 'Persona registrada correctamente';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.registrar_persona(integer, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_persona(integer, text, text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.reservar_cupo(p_numero integer)
RETURNS text
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  UPDATE public.estudiantes
  SET estado_cupo = 'reservado'
  WHERE numero_cupo = p_numero
    AND estado_cupo = 'disponible';

  IF NOT FOUND THEN
    RETURN 'Cupo no disponible';
  END IF;

  RETURN 'Cupo reservado correctamente';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reservar_cupo(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reservar_cupo(integer) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Activos quitan pagos" ON public.pagos;
CREATE POLICY "Admin quita pagos"
ON public.pagos
FOR DELETE
TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));