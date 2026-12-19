import type { NextConfig } from 'next';

/**
 * Konfigurasi Build Multiplatform Lvara,Journal
 *
 * 1. Web / Server dengan SQLite (Default AI Studio / Node.js):
 *    `output: 'standalone'`
 *    API Routes `/api/trades/*` aktif dan menyimpan data ke `./data/lvara-journal.sqlite`.
 * 2. Capacitor (Android / iOS) & Tauri (Desktop Windows/macOS/Linux):
 *    Jalankan build statis dengan:
 *      STATIC_EXPORT=true npm run build
 *    Folder hasil `/out` siap disinkronkan ke Capacitor (`npx cap sync`)
 *    dan Tauri (`frontendDist: "../out"`). Pada mode statis, penyimpanan
 *    otomatis beralih ke cache offline `localStorage` (atau SQLite native via plugin Tauri/Capacitor).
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
  serverExternalPackages: ['node:sqlite'],
  images: {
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
  webpack: (config, { dev, isServer }) => {
    if (isServer) {
      const externals = Array.isArray(config.externals) ? config.externals : [];
      config.externals = [...externals, 'node:sqlite'];
    }
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
