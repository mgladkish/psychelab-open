import {
  renderSocialPreviewImage,
  socialPreviewSize,
} from "@/components/social-preview-image";
import {
  getSocialPreviewCopy,
  normalizeSocialPreviewLocale,
} from "@/domain/presentation/social-preview";

export const size = socialPreviewSize;
export const contentType = "image/png";

export function generateImageMetadata({
  params,
}: Readonly<{ params: { locale: string } }>) {
  const locale = normalizeSocialPreviewLocale(params.locale);
  return [
    {
      id: "psychelab-open",
      alt: getSocialPreviewCopy(locale).alt,
      size,
      contentType,
    },
  ];
}

export default async function OpenGraphImage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  return renderSocialPreviewImage(normalizeSocialPreviewLocale(locale));
}
