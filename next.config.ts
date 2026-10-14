import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    // Allow Server Actions behind the Apache reverse proxy (n8n.avonixai.com).
    // Without this, the forwarded-host/origin mismatch aborts every Server
    // Action (create/publish event, etc.) with an "Invalid Server Actions request" error.
    serverActions: {
      allowedOrigins: ["n8n.avonixai.com", "events.avonixai.com"],
    },
  },
};

export default nextConfig;
