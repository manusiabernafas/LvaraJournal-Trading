import type { NextConfig } from 'next';

/**
 * Konfigurasi Build Multiplatform Lvara,Journal
 *
 * 1. Web / Server (Default AI Studio / Cloud Run):
 *    `output: 'standalone'`
 * 2. Capacitor (Android / iOS) & Tauri (Desktop Windows/macOS/Linux):
 *    Jalankan build statis dengan:
 *      STATIC_EXPORT=true npm run build
 *    Atau ubah langsung menjadi:
 *      output: 'export',
 *      images: { unoptimized: true },
 *    Folder hasil `/out` siap disinkronkan ke Capacitor (`npx cap sync`)
 *    dan Tauri (`frontendDist: "../out"`).
 */
const isStaticExport = process.env.STATIC_EXPORT === 'true';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  output: isStaticExport ? 'export' : 'standalone',
  images: {
    // Wajib unoptimized: true saat output: 'export' untuk Capacitor / Tauri
    unoptimized: isStaticExport,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
  transpilePackages: ['motion'],
  webpack: (config, { dev }) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
