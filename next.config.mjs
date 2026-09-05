/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  experimental: {
    serverActions: {
      // Server Actions default to a 1MB request body limit. Our attachment
      // upload allows files up to 5MB (see MAX_ATTACHMENT_BYTES in
      // lib/cloudinary.ts) and re-encodes the file as a base64 data URI
      // before sending it to Cloudinary, which adds ~33% overhead on top
      // of the raw file size plus multipart/form-data framing. Without
      // raising this limit, any attachment over ~1MB was being rejected by
      // Next.js itself before uploadAttachment() ever ran - this was why
      // picture uploads appeared broken.
      bodySizeLimit: "8mb",
    },
    // pdfkit (Module 11's PDF export, lib/pdf-report.ts) pulls in fontkit
    // for font embedding, which pulls in `restructure` - a library that
    // uses a legacy decorator pattern requiring @swc/helpers'
    // `applyDecoratedDescriptor`. Turbopack's transform of that
    // pre-compiled code doesn't provide it correctly, which crashed
    // /reports/export/pdf with "applyDecoratedDescriptor is not a
    // function" the moment the route was compiled - not a config mistake,
    // a real bundler/library incompatibility. Listing these packages here
    // tells Next.js to leave them as plain Node `require()`s instead of
    // bundling/transforming them, which sidesteps the broken transform
    // entirely (this also applies to Webpack, not just Turbopack, so it's
    // safe to keep even without `next dev --turbo`).
    serverComponentsExternalPackages: ["pdfkit", "fontkit"],
  },
};

export default nextConfig;
