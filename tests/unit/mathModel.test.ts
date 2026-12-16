import { describe, expect, it } from 'vitest';
import {
  formatFraction,
  fractionsEqual,
  gcd,
  generateDecimalVariant,
  generateFractionVariant,
  parseFractionLabel,
  simplifyFraction,
  validateDiagramSpec,
} from '../../shared/mathModel.ts';
import type { DiagramSpec } from '../../shared/types.ts';

describe('mathModel exact rational arithmetic and validation', () => {
  it('computes gcd and reduces fractions accurately', () => {
    expect(gcd(12, 8)).toBe(4);
    expect(simplifyFraction(2, 4)).toEqual({ numerator: 1, denominator: 2 });
    expect(simplifyFraction(6, 9)).toEqual({ numerator: 2, denominator: 3 });
    expect(simplifyFraction(-3, -6)).toEqual({ numerator: 1, denominator: 2 });
    expect(simplifyFraction(3, -6)).toEqual({ numerator: -1, denominator: 2 });
  });

  it('rejects zero denominators and non-integer terms', () => {
    expect(() => simplifyFraction(3, 0)).toThrow(RangeError);
    expect(() => parseFractionLabel('3/0')).toThrow(RangeError);
    expect(() => formatFraction(1, 0)).toThrow(RangeError);
    expect(() =>
      fractionsEqual({ numerator: 1, denominator: 2 }, { numerator: 1, denominator: 0 }),
    ).toThrow(RangeError);
    expect(() => simplifyFraction(1.5, 2)).toThrow(RangeError);
  });

  it('reduces equivalent fractions before comparing', () => {
    expect(
      fractionsEqual({ numerator: 2, denominator: 4 }, { numerator: 1, denominator: 2 }),
    ).toBe(true);
    expect(
      fractionsEqual({ numerator: 6, denominator: 8 }, { numerator: 3, denominator: 4 }),
    ).toBe(true);
    expect(
      fractionsEqual({ numerator: 2, denominator: 5 }, { numerator: 3, denominator: 5 }),
    ).toBe(false);
  });

  it('validates diagram specs against MathStudioDiagrams bounds and allowlist', () => {
    const names = window.MathStudioDiagrams!.names;
    const validSpec: DiagramSpec = { id: 'fractions', options: { filled: 3, total: 4 } };
    expect(() => validateDiagramSpec(validSpec, names)).not.toThrow();

    expect(() =>
      validateDiagramSpec({ id: 'unknown' as DiagramSpec['id'], options: {} }, names),
    ).toThrow(RangeError);
    expect(() =>
      validateDiagramSpec({ id: 'fractions', options: { filled: 5, total: 4 } }, names),
    ).toThrow(RangeError);
    expect(() =>
      validateDiagramSpec({ id: 'fractions', options: { filled: 1, total: 1 } }, names),
    ).toThrow(RangeError);
    expect(() =>
      validateDiagramSpec({ id: 'fractions', options: { filled: -1, total: 4 } }, names),
    ).toThrow(RangeError);
  });

  it('generates valid fraction variants with no equivalent duplicate choices', () => {
    const api = window.MathStudioDiagrams!;
    for (let total = 2; total <= 12; total += 1) {
      for (let filled = 1; filled < total; filled += 1) {
        const variant = generateFractionVariant({ filled, total, variantIndex: filled + total });
        expect(variant.choices).toHaveLength(3);

        // No repeated labels and no equivalent fraction duplicates (e.g. 2/4 and 1/2)
        const labels = variant.choices.map((c) => c.label);
        expect(new Set(labels).size).toBe(3);

        const rationals = labels.map((l) => parseFractionLabel(l));
        expect(fractionsEqual(rationals[0], rationals[1])).toBe(false);
        expect(fractionsEqual(rationals[0], rationals[2])).toBe(false);
        expect(fractionsEqual(rationals[1], rationals[2])).toBe(false);

        const correctChoice = variant.choices.find((c) => c.id === variant.correctChoiceId);
        expect(correctChoice).toBeDefined();
        expect(
          fractionsEqual(parseFractionLabel(correctChoice!.label), {
            numerator: filled,
            denominator: total,
          }),
        ).toBe(true);

        // SVG & narration agree and never throw
        expect(() => validateDiagramSpec(variant.figure, api.names)).not.toThrow();
        const svg = api.draw(variant.figure.id, variant.figure.options);
        const description = api.describe(variant.figure.id, variant.figure.options);
        expect(svg).toContain('<svg');
        expect(description).toContain(`${total} equal parts`);
      }
    }
  });

  it('generates valid decimal variants with no duplicate choices including 0.5', () => {
    const api = window.MathStudioDiagrams!;
    for (let filled = 1; filled <= 9; filled += 1) {
      const variant = generateDecimalVariant({ filled, variantIndex: filled });
      expect(variant.choices).toHaveLength(3);
      const labels = variant.choices.map((c) => c.label);
      expect(new Set(labels).size).toBe(3);
      const correctChoice = variant.choices.find((c) => c.id === variant.correctChoiceId);
      expect(correctChoice?.label).toBe(`0.${filled}`);
      expect(() => validateDiagramSpec(variant.figure, api.names)).not.toThrow();
      expect(api.draw(variant.figure.id, variant.figure.options)).toContain('<svg');
    }
  });
});
