/** Header keamanan untuk semua respons: halaman statis (lewat `_headers`) maupun Worker. */
export const SECURITY_HEADERS = {
  "content-security-policy": [
    "default-src 'self'",
    // Inline: skrip tema & data hidrasi. WASM: mesin fisika kartu dosen.
    "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://static.cloudflareinsights.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    // Gambar & video boleh ditempel pengelola dari URL mana pun lewat dashboard.
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https:",
    "connect-src 'self' data: blob: https: wss:",
    "worker-src 'self' blob:",
    "frame-src https://www.google.com https://maps.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join("; "),
  "strict-transport-security": "max-age=31536000",
  "x-content-type-options": "nosniff",
  "x-frame-options": "SAMEORIGIN",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};
