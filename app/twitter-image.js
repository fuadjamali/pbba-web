import { ImageResponse } from "next/og";
import { renderOgImage, OG_IMAGE_SIZE } from "@/lib/ogImage";

export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return renderOgImage(ImageResponse);
}
