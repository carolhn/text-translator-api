import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      'virtual:pwa-register/react': path.resolve(import.meta.dirname, './src/test/pwa-register.ts'),
    },
  },

  test: {
    environment: 'node',

    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],

    setupFiles: ['./src/test/setup.ts'],

    coverage: {
      provider: 'v8',

      reporter: ['text', 'html', 'json-summary', 'lcov'],

      reportsDirectory: './coverage',

      include: ['src/**/*.{ts,tsx}'],

      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/**/*.d.ts',
        'src/test/**',
        'src/components/ui/**',
        'src/types/**',
        'src/main.tsx',
        'src/lib/utils.ts',
      ],

      thresholds: {
        perFile: true,
        statements: 90,
        branches: 90,
        functions: 90,
        lines: 90,
      },
    },
  },
});
