import { defineConfig } from 'vitest/config';
import { coverage } from '../../vitest.coverage';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // TableDO.ts is the only file that imports `cloudflare:workers`, which exists only in the Workers runtime. It stays
    // thin plumbing; its logic lives in table-do/dispatch.ts and alarms.ts, which are covered (architecture rule K2).
    coverage: coverage(['src/table-do/TableDO.ts']),
  },
});
