CREATE POLICY "Activos ven fotos estudiantes"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'fotos-estudiantes'
  AND (SELECT public.es_usuario_activo((SELECT auth.uid())))
);

CREATE POLICY "Activos suben fotos estudiantes"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'fotos-estudiantes'
  AND (SELECT public.es_usuario_activo((SELECT auth.uid())))
);

CREATE POLICY "Activos actualizan fotos estudiantes"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'fotos-estudiantes'
  AND (SELECT public.es_usuario_activo((SELECT auth.uid())))
)
WITH CHECK (
  bucket_id = 'fotos-estudiantes'
  AND (SELECT public.es_usuario_activo((SELECT auth.uid())))
);

CREATE POLICY "Activos quitan fotos estudiantes"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'fotos-estudiantes'
  AND (SELECT public.es_usuario_activo((SELECT auth.uid())))
);