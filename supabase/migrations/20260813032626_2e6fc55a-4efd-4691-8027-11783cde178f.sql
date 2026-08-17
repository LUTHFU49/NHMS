DROP POLICY IF EXISTS "property_images_public_read" ON storage.objects;

CREATE POLICY "property_images_owner_read" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'property-images'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.is_admin(auth.uid())
  )
);