import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['src/test/**/*.test.js'],
    exclude: ['src/test/setup.js', 'node_modules/**'],
  },
});
