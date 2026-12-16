import type { DiagramSpec, PublicChoice } from './types.ts';

export interface Rational {
  numerator: number;
  denominator: number;
}

export interface GeneratedVariant {
  activityId: string;
  revision: number;
  question: string;
  figure: DiagramSpec;
  choices: PublicChoice[];
  correctChoiceId: string;
  hint: string;
  feedbackByChoiceId: Record<string, string>;
  explanation: string;
}

export function gcd(a: number, b: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) {
    throw new RangeError('gcd arguments must be integers');
  }
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0 ? 1 : x;
}

export function simplifyFraction(numerator: number, denominator: number): Rational {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) {
    throw new RangeError('Fraction terms must be integers');
  }
  if (denominator === 0) {
    throw new RangeError('Denominator cannot be zero');
  }
  const sign = denominator < 0 ? -1 : 1;
  const n = numerator * sign;
  const d = denominator * sign;
  const divisor = gcd(n, d);
  return {
    numerator: n === 0 ? 0 : n / divisor,
    denominator: d / divisor,
  };
}

export function fractionsEqual(a: Rational, b: Rational): boolean {
  const ra = simplifyFraction(a.numerator, a.denominator);
  const rb = simplifyFraction(b.numerator, b.denominator);
  return ra.numerator === rb.numerator && ra.denominator === rb.denominator;
}

export function parseFractionLabel(label: string): Rational {
  const match = /^\s*(-?\d+)\s*\/\s*(-?\d+)\s*$/.exec(label);
  if (!match) {
    throw new RangeError(`Invalid fraction label: ${label}`);
  }
  const numerator = Number(match[1]);
  const denominator = Number(match[2]);
  return simplifyFraction(numerator, denominator);
}

export function formatFraction(numerator: number, denominator: number): string {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || denominator === 0) {
    throw new RangeError('Invalid fraction parameters');
  }
  return `${numerator}/${denominator}`;
}

function assertIntInRange(value: unknown, min: number, max: number, name: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be an integer in [${min}, ${max}]`);
  }
}

export function validateDiagramSpec(spec: DiagramSpec, allowedNames: readonly string[]): void {
  if (!spec || typeof spec.id !== 'string' || !allowedNames.includes(spec.id)) {
    throw new RangeError(`Unsupported figure: ${String(spec?.id)}`);
  }
  const o = spec.options ?? {};
  switch (spec.id) {
    case 'counting': {
      assertIntInRange(o.left ?? 4, 1, 6, 'left');
      assertIntInRange(o.right ?? 3, 1, 6, 'right');
      break;
    }
    case 'arithmetic': {
      assertIntInRange(o.rows ?? 3, 1, 5, 'rows');
      assertIntInRange(o.columns ?? 5, 1, 10, 'columns');
      break;
    }
    case 'fractions': {
      const total = o.total ?? 4;
      const filled = o.filled ?? 3;
      assertIntInRange(total, 2, 16, 'total');
      assertIntInRange(filled, 0, total, 'filled');
      break;
    }
    case 'decimals': {
      const total = o.total ?? 10;
      const filled = o.filled ?? 6;
      assertIntInRange(total, 2, 16, 'total');
      assertIntInRange(filled, 0, total, 'filled');
      break;
    }
    case 'geometry':
    case 'trigonometry': {
      assertIntInRange(o.factor ?? 1, 1, 9, 'factor');
      break;
    }
    case 'algebra': {
      const boxes = o.boxes ?? 2;
      assertIntInRange(boxes, 1, 4, 'boxes');
      const units = o.units ?? 1;
      assertIntInRange(units, 0, 8 - boxes, 'units');
      const other = o.other ?? 7;
      assertIntInRange(other, units + 1, 8, 'other');
      break;
    }
    case 'integers': {
      const center = o.center ?? 0;
      assertIntInRange(center, -4, 4, 'center');
      const point = o.point ?? -3;
      assertIntInRange(point, center - 5, center + 5, 'point');
      break;
    }
    case 'probability': {
      const parts = o.parts ?? 8;
      assertIntInRange(parts, 2, 12, 'parts');
      const yellow = o.yellow ?? 3;
      assertIntInRange(yellow, 1, parts - 1, 'yellow');
      break;
    }
    case 'statistics': {
      const values = o.values ?? [3, 5, 8, 4];
      if (!Array.isArray(values) || values.length !== 4) {
        throw new RangeError('values must have four entries');
      }
      for (const v of values) {
        assertIntInRange(v, 1, 99, 'value');
      }
      break;
    }
    case 'functions': {
      assertIntInRange(o.slope ?? 2, -2, 2, 'slope');
      assertIntInRange(o.intercept ?? 1, -1, 1, 'intercept');
      break;
    }
    case 'calculus': {
      assertIntInRange(o.contact ?? 1, -1, 1, 'contact');
      break;
    }
  }
}

export function generateFractionVariant(params: {
  filled: number;
  total: number;
  /** Legacy callers may supply a step. The activity ID alone determines the answer order. */
  variantIndex?: number;
}): GeneratedVariant {
  const { filled, total } = params;
  assertIntInRange(total, 2, 16, 'total');
  assertIntInRange(filled, 1, total - 1, 'filled');

  const correctRational = simplifyFraction(filled, total);
  const correctLabel = formatFraction(filled, total);

  const candidates: Array<{ rational: Rational; label: string; reason: string }> = [];

  const complement = total - filled;
  candidates.push({
    rational: simplifyFraction(complement, total),
    label: formatFraction(complement, total),
    reason: `You counted the unshaded pieces. Keep ${total} on the bottom and recount the yellow pieces.`,
  });

  if (filled !== 1) {
    candidates.push({
      rational: simplifyFraction(1, total),
      label: formatFraction(1, total),
      reason: `1/${total} names one piece. How many yellow pieces are there?`,
    });
  }

  for (let delta = 1; delta <= total; delta += 1) {
    for (const candidateNum of [filled - delta, filled + delta]) {
      if (candidateNum >= 1 && candidateNum < total) {
        candidates.push({
          rational: simplifyFraction(candidateNum, total),
          label: formatFraction(candidateNum, total),
          reason: `That choice would show ${candidateNum} yellow ${candidateNum === 1 ? 'piece' : 'pieces'}. Check where the yellow stops.`,
        });
      }
    }
  }

  // Fallback candidate fractions with different denominators if total is very small (e.g. total === 2)
  for (const denom of [2, 3, 4, 5, 6, 8]) {
    for (let num = 1; num < denom; num += 1) {
      candidates.push({
        rational: simplifyFraction(num, denom),
        label: formatFraction(num, denom),
        reason: `The bottom number tells how many equal pieces make a whole. Count the pieces again.`,
      });
    }
  }

  const distractors: Array<{ rational: Rational; label: string; reason: string }> = [];
  for (const c of candidates) {
    if (fractionsEqual(c.rational, correctRational)) continue;
    if (distractors.some((d) => d.label === c.label || fractionsEqual(d.rational, c.rational))) {
      continue;
    }
    distractors.push(c);
    if (distractors.length === 2) break;
  }

  if (distractors.length < 2) {
    throw new Error(`Unable to build 3 distinct fraction choices for ${filled}/${total}`);
  }

  const slot = (2 * (filled + total)) % 3;
  const ordered = [distractors[0], distractors[1]];
  ordered.splice(slot, 0, {
    rational: correctRational,
    label: correctLabel,
    reason: `The bar has ${total} equal pieces. The yellow part covers ${filled} of them, or ${correctLabel}.`,
  });

  const ids = ['a', 'b', 'c'];
  const choices: PublicChoice[] = ordered.map((entry, idx) => ({
    id: ids[idx],
    label: entry.label,
  }));
  const correctChoiceId = ids[slot];
  const feedbackByChoiceId: Record<string, string> = {};
  ordered.forEach((entry, idx) => {
    feedbackByChoiceId[ids[idx]] = entry.reason;
  });

  return {
    activityId: `fractions.equal-parts.v.${filled}-${total}`,
    revision: 1,
    question: 'Which fraction is shaded?',
    figure: { id: 'fractions', options: { filled, total } },
    choices,
    correctChoiceId,
    hint: 'Count all the equal parts for the bottom number. Count the yellow parts for the top.',
    feedbackByChoiceId,
    explanation: `The bar has ${total} equal pieces. The yellow part covers ${filled} of them, or ${correctLabel}.`,
  };
}

export function generateDecimalVariant(params: {
  filled: number;
  /** Legacy callers may supply a step. The activity ID alone determines the answer order. */
  variantIndex?: number;
}): GeneratedVariant {
  const { filled } = params;
  const total = 10;
  assertIntInRange(filled, 1, 9, 'filled');

  const correctLabel = `0.${filled}`;
  const complement = total - filled;
  const altDecimal = complement === filled ? 4 : complement;

  const candidates = [
    {
      label: `0.${altDecimal}`,
      reason:
        complement !== filled
          ? `That counts the empty spaces. Write the number of yellow pieces in the tenths place.`
          : 'Compare the two halves of the bar. How many of the ten pieces are in one half?',
    },
    {
      label: `${filled}.0`,
      reason: 'A digit before the decimal point counts whole bars. Is even one whole bar filled?',
    },
  ];

  const uniqueLabels = new Set([correctLabel, candidates[0].label, candidates[1].label]);
  if (uniqueLabels.size !== 3) {
    throw new Error(`Duplicate decimal choices generated for ${filled}/10`);
  }

  const slot = (2 * filled) % 3;
  const ordered = [candidates[0], candidates[1]];
  ordered.splice(slot, 0, {
    label: correctLabel,
    reason: `The yellow part is ${filled}/10. In decimal form that is ${correctLabel}.`,
  });

  const ids = ['a', 'b', 'c'];
  const choices: PublicChoice[] = ordered.map((entry, idx) => ({
    id: ids[idx],
    label: entry.label,
  }));
  const feedbackByChoiceId: Record<string, string> = {};
  ordered.forEach((entry, idx) => {
    feedbackByChoiceId[ids[idx]] = entry.reason;
  });

  return {
    activityId: `decimals.tenths.v.${filled}-10`,
    revision: 1,
    question: 'Which decimal is shaded?',
    figure: { id: 'decimals', options: { filled, total } },
    choices,
    correctChoiceId: ids[slot],
    hint: 'One yellow piece is one tenth, or 0.1. Count the yellow pieces.',
    feedbackByChoiceId,
    explanation: `Each piece is 0.1 of the bar, so ${filled} × 0.1 = ${correctLabel}.`,
  };
}
