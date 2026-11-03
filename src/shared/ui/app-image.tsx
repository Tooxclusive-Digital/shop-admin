import Image, { type ImageProps } from "next/image";
import { canResizeImage } from "@/shared/config/image-hosts";

/**
 * next/image for a URL that comes from data rather than the code: an
 * upload, a product photo, or whatever a merchant pasted into a field.
 * Next resizes only the hosts in IMAGE_HOSTS and answers any other with a
 * broken image, so an unlisted URL is shown as it is instead.
 */
export function AppImage({ unoptimized, alt, ...props }: ImageProps) {
  const src = typeof props.src === "string" ? props.src : null;
  return (
    <Image
      {...props}
      alt={alt}
      unoptimized={unoptimized ?? (src !== null && !canResizeImage(src))}
    />
  );
}
