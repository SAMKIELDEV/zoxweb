import type { NextConfig } from "next";

// Security headers on every response. frame-ancestors / X-Frame-Options stop
// other sites framing the dashboard (clickjacking on Billing or Unlink).
// A full script CSP is not set yet: the Paystack and Bachs checkout overlays
// load their own scripts, frames and styles, and need testing with live keys.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
