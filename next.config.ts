import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Turbopack is the default bundler in Next.js 16
  turbopack: {
    resolveAlias: {
      // Essentia.js WASM module references Node.js builtins (fs, path)
      // via Emscripten runtime. These are unreachable in browser but
      // Turbopack needs them stubbed.
      fs: { browser: './lib/stubs/empty.js' },
      path: { browser: './lib/stubs/empty.js' },
    },
  },
};

export default nextConfig;
