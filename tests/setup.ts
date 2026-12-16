import '@testing-library/jest-dom/vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

if (typeof window !== 'undefined' && !window.MathStudioDiagrams) {
  const code = fs.readFileSync(
    path.resolve(process.cwd(), 'studio/ui/diagrams/diagrams.js'),
    'utf8',
  );
  const sandbox: { MathStudioDiagrams?: unknown } = {};
  vm.runInNewContext(code, sandbox);
  window.MathStudioDiagrams = sandbox.MathStudioDiagrams as Window['MathStudioDiagrams'];
}
