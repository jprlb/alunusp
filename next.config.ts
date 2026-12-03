import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O Chromium do robô do Jupiter precisa ir junto, sem ser empacotado pelo Next.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  outputFileTracingIncludes: {
    "/api/entrar": ["./node_modules/@sparticuz/chromium/bin/**"],
  },
};

export default nextConfig;
