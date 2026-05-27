import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prisma usa módulos nativos de Node.js que deben excluirse del bundle
  serverExternalPackages: ["@prisma/client", "pg"],
};

export default nextConfig;
