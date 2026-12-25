import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf-parse (PDF text extraction for chatbot knowledge-base ingestion) breaks
  // when webpack bundles it into the server chunk — its CJS/ESM interop trips
  // over a broken Object.defineProperty call under Next's bundling. Loading it
  // as a native, unbundled Node require avoids that entirely.
  serverExternalPackages: ['pdf-parse'],
  poweredByHeader: false,
  async headers() {
    const shared = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      // SAMEORIGIN, not DENY: the admin preview shows pages in an iframe.
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    ];
    return [
      {
        source: '/:path*',
        headers: [
          ...shared,
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'" },
        ],
      },
      // Uploaded files must never run script, not even an SVG opened directly.
      {
        source: '/uploads/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "script-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'" },
        ],
      },
    ];
  },
  images: {
    // Local images (/images/, /uploads/) are optimized by default.
    // Add remote hostnames here only when you serve images from an external CDN.
    localPatterns: [
      { pathname: '/uploads/**' },
      { pathname: '/images/**' },
      { pathname: '/**' }, // Permite cualquier imagen en la raíz de /public
    ],
    remotePatterns: [],
  },
};

export default nextConfig;