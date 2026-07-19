// Presign → S3 PUT → finalize for blog cover images. Replaces the old
// base64-in-payload flow: uploads land in the media library (folder "blog")
// so they're reusable, and post payloads carry a URL instead of megabytes.
export async function uploadCoverImage(
  file: File,
  storeId: string,
): Promise<string> {
  const presignRes = await fetch("/api/uploads/media-presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      storeId,
      folder: "blog",
      files: [{ fileName: file.name, mimeType: file.type }],
    }),
  });
  if (!presignRes.ok) throw new Error(`presign ${presignRes.status}`);
  const presign = await presignRes.json();
  const upload = (presign.uploads ?? presign?.data?.uploads)?.[0];
  if (!upload?.uploadUrl) throw new Error("no upload url returned");

  const putRes = await fetch(upload.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!putRes.ok) throw new Error(`upload ${putRes.status}`);

  const finalRes = await fetch("/api/uploads/finalize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      storeId,
      key: upload.key,
      url: upload.url,
      fileName: file.name,
      mimeType: file.type,
      folder: "blog",
      tag: "blog-cover",
    }),
  });
  if (!finalRes.ok) throw new Error(`finalize ${finalRes.status}`);

  return upload.url as string;
}
