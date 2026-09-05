import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export { cloudinary };

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5MB

export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
] as const;

export function attachmentTypeForMime(mime: string): "SCREENSHOT" | "DOCUMENT" {
  return mime === "application/pdf" ? "DOCUMENT" : "SCREENSHOT";
}
