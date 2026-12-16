import { validateDiagramSpec } from '../../shared/mathModel.ts';
import type { DiagramSpec } from '../../shared/types.ts';

export interface MathStudioDiagramsApi {
  names: readonly string[];
  describe: (name: string, options?: Record<string, number | number[]>) => string;
  draw: (name: string, options?: Record<string, number | number[]>) => string;
}

declare global {
  interface Window {
    MathStudioDiagrams?: MathStudioDiagramsApi;
    studioCalculator?: (container: HTMLElement) => HTMLElement;
  }
}

export type RenderedDiagramResult =
  | { ok: true; svg: string; description: string }
  | { ok: false; error: string };

export function renderDiagramFromSpec(spec: DiagramSpec): RenderedDiagramResult {
  const api = typeof window !== 'undefined' ? window.MathStudioDiagrams : undefined;
  if (!api) {
    return { ok: false, error: 'Diagram renderer is still loading or unavailable.' };
  }
  try {
    if (!api.names.includes(spec.id)) {
      throw new RangeError(`Unsupported figure: ${spec.id}`);
    }
    validateDiagramSpec(spec, api.names);
    const svg = api.draw(spec.id, spec.options);
    const description = api.describe(spec.id, spec.options);
    return { ok: true, svg, description };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid diagram parameters.',
    };
  }
}
