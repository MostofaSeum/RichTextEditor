import { defineConfig } from 'vitest/config';

// Kept separate from vite.config.ts, which serves the manual playground in /test.
export default defineConfig({
    test: {
        environment: 'jsdom',
        include: ['tests/**/*.test.{ts,tsx}'],
        setupFiles: ['tests/setup/setupTests.ts'],
        restoreMocks: true,
        // The editor is one large component; re-renders are slow under coverage
        // instrumentation and on shared CI runners.
        testTimeout: 20000,
        coverage: {
            provider: 'v8',
            include: ['src/**/*.{ts,tsx}'],
            // Auto-generated string constant built from src/content.css.
            exclude: ['src/contentStyles.ts'],
            reporter: ['text', 'json-summary', 'lcov'],
            reportsDirectory: 'coverage',
            // Floor set just under the current numbers so coverage cannot silently drop.
            thresholds: { statements: 48, branches: 44, functions: 45, lines: 50 },
        },
    },
});
