import {
  generateDecimalVariant,
  generateFractionVariant,
  type GeneratedVariant,
} from '../shared/mathModel.ts';
import type {
  CatalogEntry,
  CatalogResponse,
  LessonPayload,
  PrizeDefinition,
  RoomId,
} from '../shared/types.ts';

interface ServerLessonDefinition {
  lessonId: string;
  revision: number;
  slug: string;
  menuLabel?: string;
  title: string;
  bookPage: 0 | 1;
  order: number;
  room: RoomId;
  icon: string;
  groupId: string;
  prizeId: string;
  prerequisites: string[];
  hasGuidedBoard: boolean;
  guidedKind?: 'fifths' | 'tenths';
  introduction: string;
  workedExample: LessonPayload['workedExample'];
  practice: GeneratedVariant;
  reviewSummary: string;
  nextLessonId?: string;
}

export const PRIZES: PrizeDefinition[] = [
  {
    prizeId: 'abacus',
    index: 0,
    name: 'Counting Frame',
    requiredActivityIds: ['counting.apples.q1', 'arithmetic.arrays.q1'],
    requiredLessonIds: ['counting.apples', 'arithmetic.arrays'],
    description: 'Complete both Counting Apples and Star Arrays to earn the Counting Frame.',
  },
  {
    prizeId: 'pie',
    index: 1,
    name: 'Cherry Pie',
    requiredActivityIds: ['fractions.equal-parts.q1', 'decimals.tenths.q1'],
    requiredLessonIds: ['fractions.equal-parts', 'decimals.tenths'],
    description: 'Complete both Fun with Fractions and Tenths to earn the Cherry Pie.',
  },
  {
    prizeId: 'solids',
    index: 2,
    name: 'Solid Shapes',
    requiredActivityIds: ['geometry.right-triangles.q1', 'trigonometry.sine-ratio.q1'],
    requiredLessonIds: ['geometry.right-triangles', 'trigonometry.sine-ratio'],
    description: 'Complete both Right Triangles and The Sine Ratio to earn Solid Shapes.',
  },
  {
    prizeId: 'scale',
    index: 3,
    name: 'Golden Scale',
    requiredActivityIds: ['integers.number-line.q1', 'algebra.balance.q1'],
    requiredLessonIds: ['integers.number-line', 'algebra.balance'],
    description: 'Complete both The Number Line and Balance the Scale to earn the Golden Scale.',
  },
  {
    prizeId: 'dice',
    index: 4,
    name: 'Lucky Dice',
    requiredActivityIds: ['statistics.bar-graphs.q1', 'probability.spinner.q1'],
    requiredLessonIds: ['statistics.bar-graphs', 'probability.spinner'],
    description: 'Complete both Reading Graphs and Spin the Wheel to earn the Lucky Dice.',
  },
  {
    prizeId: 'telescope',
    index: 5,
    name: 'Stargazer',
    requiredActivityIds: ['functions.slope.q1', 'calculus.tangent.q1'],
    requiredLessonIds: ['functions.slope', 'calculus.tangent'],
    description: 'Complete both Slope of a Line and The Tangent to earn the Stargazer.',
  },
];

export const LESSONS: ServerLessonDefinition[] = [
  {
    lessonId: 'counting.apples',
    revision: 1,
    slug: 'counting',
    menuLabel: 'Counting',
    title: 'Counting Apples',
    bookPage: 0,
    order: 1,
    room: 'classroom',
    icon: 'abacus',
    groupId: 'numbers',
    prizeId: 'abacus',
    prerequisites: [],
    hasGuidedBoard: false,
    introduction: 'Count the first group once. Then say the next number for each apple in the second group.',
    workedExample: {
      figure: { id: 'counting', options: { left: 3, right: 2 } },
      explanation: 'Start with 3. Point to the next two apples as you say “4, 5.” That makes 5 apples.',
    },
    practice: {
      activityId: 'counting.apples.q1',
      revision: 1,
      question: 'How many apples are there?',
      figure: { id: 'counting', options: { left: 4, right: 3 } },
      choices: [
        { id: 'a', label: '6' },
        { id: 'b', label: '7' },
        { id: 'c', label: '8' },
      ],
      correctChoiceId: 'b',
      hint: 'Start at four. Count one more for each apple on the right.',
      feedbackByChoiceId: {
        a: 'One apple is still waiting. Did you finish the group on the right?',
        b: 'Four apples and three more make seven.',
        c: '8 counts one extra apple. There are 4 on the left and 3 on the right.',
      },
      explanation: 'Four apples and three more make seven.',
    },
    reviewSummary: 'When you count on, start with the group you already know and count each new apple once.',
    nextLessonId: 'arithmetic.arrays',
  },
  {
    lessonId: 'arithmetic.arrays',
    revision: 1,
    slug: 'arithmetic',
    title: 'Star Arrays',
    bookPage: 0,
    order: 2,
    room: 'classroom',
    icon: 'star',
    groupId: 'numbers',
    prizeId: 'abacus',
    prerequisites: ['counting.apples'],
    hasGuidedBoard: false,
    introduction: 'In a rectangular array, each row holds the same number of stars. Add that number once per row.',
    workedExample: {
      figure: { id: 'arithmetic', options: { rows: 2, columns: 4 } },
      explanation: 'Each row has 4 stars. Count “4, 8” for two rows. We write 2 × 4 = 8.',
    },
    practice: {
      activityId: 'arithmetic.arrays.q1',
      revision: 1,
      question: 'How many stars in all?',
      figure: { id: 'arithmetic', options: { rows: 3, columns: 5 } },
      choices: [
        { id: 'a', label: '15' },
        { id: 'b', label: '12' },
        { id: 'c', label: '8' },
      ],
      correctChoiceId: 'a',
      hint: 'Count the stars in one row. How many rows are the same size?',
      feedbackByChoiceId: {
        a: 'Three rows of five stars make 15.',
        b: '12 would be three rows of 4. Count all 5 stars across each row.',
        c: '8 adds 3 and 5 together instead of counting 3 groups of 5.',
      },
      explanation: 'Three rows of five stars make 15.',
    },
    reviewSummary: 'Multiply the number of rows by the number of stars in one row to count the whole array.',
    nextLessonId: 'fractions.equal-parts',
  },
  {
    lessonId: 'fractions.equal-parts',
    revision: 1,
    slug: 'fractions',
    menuLabel: 'Fractions',
    title: 'Fun with Fractions',
    bookPage: 0,
    order: 3,
    room: 'classroom',
    icon: 'pencil',
    groupId: 'parts',
    prizeId: 'pie',
    prerequisites: ['arithmetic.arrays'],
    hasGuidedBoard: true,
    guidedKind: 'fifths',
    introduction:
      'A fraction names equal parts of a whole. The bottom number counts all the parts. The top number counts the parts you choose.',
    workedExample: {
      figure: { id: 'fractions', options: { filled: 2, total: 5 } },
      explanation: 'This bar has 5 equal parts. Two of them are yellow, so the fraction is 2/5.',
    },
    practice: {
      activityId: 'fractions.equal-parts.q1',
      revision: 1,
      question: 'Which fraction is shaded?',
      figure: { id: 'fractions', options: { filled: 3, total: 4 } },
      choices: [
        { id: 'a', label: '1/4' },
        { id: 'b', label: '1/2' },
        { id: 'c', label: '3/4' },
      ],
      correctChoiceId: 'c',
      hint: 'Count the equal parts first. Now count just the yellow ones.',
      feedbackByChoiceId: {
        a: 'You found the unshaded part. Keep 4 on the bottom and count only the yellow parts.',
        b: 'Half a bar is one pair of pieces. Does the yellow stretch past that pair?',
        c: 'Three of the four parts are yellow. That gives 3/4.',
      },
      explanation: 'Three of the four equal parts are yellow, so the shaded fraction is 3/4.',
    },
    reviewSummary:
      'The denominator counts all the equal parts. The numerator counts the parts you chose.',
    nextLessonId: 'decimals.tenths',
  },
  {
    lessonId: 'decimals.tenths',
    revision: 1,
    slug: 'decimals',
    menuLabel: 'Decimals',
    title: 'Tenths',
    bookPage: 0,
    order: 4,
    room: 'classroom',
    icon: 'calculator',
    groupId: 'parts',
    prizeId: 'pie',
    prerequisites: ['fractions.equal-parts'],
    hasGuidedBoard: true,
    guidedKind: 'tenths',
    introduction:
      'Split a whole into ten equal pieces. Each piece is one tenth, written 1/10 or 0.1.',
    workedExample: {
      figure: { id: 'decimals', options: { filled: 4, total: 10 } },
      explanation: 'Four yellow pieces make 0.4 of the bar. The other six make 0.6. Together they make 1 whole.',
    },
    practice: {
      activityId: 'decimals.tenths.q1',
      revision: 1,
      question: 'Which decimal is shaded?',
      figure: { id: 'decimals', options: { filled: 6, total: 10 } },
      choices: [
        { id: 'a', label: '0.6' },
        { id: 'b', label: '0.4' },
        { id: 'c', label: '6.0' },
      ],
      correctChoiceId: 'a',
      hint: 'One yellow piece is one tenth, or 0.1. Count the yellow pieces.',
      feedbackByChoiceId: {
        a: 'Six tenths is 0.6.',
        b: 'That counts the empty spaces. Start at the left and count each yellow piece as 0.1.',
        c: '6.0 would take six whole bars. Which choice puts 6 in the tenths place?',
      },
      explanation: 'Six of the ten equal parts are yellow, which is 6/10 or 0.6.',
    },
    reviewSummary:
      'The first digit to the right of the decimal point counts tenths. Ten tenths make one whole.',
    nextLessonId: 'integers.number-line',
  },
  {
    lessonId: 'integers.number-line',
    revision: 1,
    slug: 'integers',
    menuLabel: 'Number Line',
    title: 'The Number Line',
    bookPage: 0,
    order: 5,
    room: 'workshop',
    icon: 'pencil',
    groupId: 'equations',
    prizeId: 'scale',
    prerequisites: ['decimals.tenths'],
    hasGuidedBoard: false,
    introduction: 'On this number line, each step left subtracts 1 and each step right adds 1.',
    workedExample: {
      figure: { id: 'integers', options: { center: 0, point: -2 } },
      explanation: 'Place a finger at 0. Count two jumps left, first to −1 and then to −2.',
    },
    practice: {
      activityId: 'integers.number-line.q1',
      revision: 1,
      question: 'Which number is marked?',
      figure: { id: 'integers', options: { center: 0, point: -3 } },
      choices: [
        { id: 'a', label: '−3' },
        { id: 'b', label: '3' },
        { id: 'c', label: '−2' },
      ],
      correctChoiceId: 'a',
      hint: 'Start at zero. Each step to the left subtracts one.',
      feedbackByChoiceId: {
        a: 'Three steps left of zero gives −3.',
        b: '+3 is three steps to the right of zero, not to the left.',
        c: '−2 is only two steps left of zero. Count one more step to the marker.',
      },
      explanation: 'Three steps left of zero gives −3.',
    },
    reviewSummary: 'Left of zero is negative. Right of zero is positive. Count the gaps between ticks.',
    nextLessonId: 'algebra.balance',
  },
  {
    lessonId: 'algebra.balance',
    revision: 1,
    slug: 'algebra',
    menuLabel: 'Algebra',
    title: 'Balance the Scale',
    bookPage: 0,
    order: 6,
    room: 'workshop',
    icon: 'abacus',
    groupId: 'equations',
    prizeId: 'scale',
    prerequisites: ['integers.number-line'],
    hasGuidedBoard: false,
    introduction: 'Each blue block weighs x units. Remove equal weights from both pans to keep them level.',
    workedExample: {
      figure: { id: 'algebra', options: { boxes: 2, units: 2, other: 6 } },
      explanation: 'Remove 2 yellow blocks from each side. Two blue blocks balance 4 units, so each weighs 2.',
    },
    practice: {
      activityId: 'algebra.balance.q1',
      revision: 1,
      question: 'What is the value of x?',
      figure: { id: 'algebra', options: { boxes: 2, units: 1, other: 7 } },
      choices: [
        { id: 'a', label: '4' },
        { id: 'b', label: '6' },
        { id: 'c', label: '3' },
      ],
      correctChoiceId: 'c',
      hint: 'Take one yellow block off each side. Split what remains into two equal groups.',
      feedbackByChoiceId: {
        a: 'If x were 4, then 2x + 1 would equal 9, which is heavier than 7.',
        b: '6 is the total left after subtracting 1, before dividing equally between the two x blocks.',
        c: 'Subtract 1 from 7, then divide 6 by 2 to get x = 3.',
      },
      explanation: '2x + 1 = 7 gives 2x = 6, so x = 3.',
    },
    reviewSummary: 'Remove matching units, then divide the remaining weight equally among the unknown blocks.',
    nextLessonId: 'geometry.right-triangles',
  },
  {
    lessonId: 'geometry.right-triangles',
    revision: 1,
    slug: 'geometry',
    menuLabel: 'Geometry',
    title: 'Right Triangles',
    bookPage: 1,
    order: 7,
    room: 'workshop',
    icon: 'graph',
    groupId: 'shapes',
    prizeId: 'solids',
    prerequisites: ['algebra.balance'],
    hasGuidedBoard: false,
    introduction: 'The hypotenuse faces the right angle. Its square equals the sum of the squares of the two legs.',
    workedExample: {
      figure: { id: 'geometry', options: { factor: 2 } },
      explanation: 'With legs 6 and 8, add 36 + 64 = 100. The length is 10 because 10 × 10 = 100.',
    },
    practice: {
      activityId: 'geometry.right-triangles.q1',
      revision: 1,
      question: 'How long is the missing side?',
      figure: { id: 'geometry', options: { factor: 1 } },
      choices: [
        { id: 'a', label: '7' },
        { id: 'b', label: '5' },
        { id: 'c', label: '6' },
      ],
      correctChoiceId: 'b',
      hint: 'Square the two shorter sides and add. Which length squared gives that sum?',
      feedbackByChoiceId: {
        a: '7 is 3 + 4, which adds the legs directly instead of squaring them first.',
        b: '3² + 4² = 25, so the missing side is 5.',
        c: '6² is 36, while 3² + 4² equals 25.',
      },
      explanation: '3² + 4² = 25, so the hypotenuse length is 5.',
    },
    reviewSummary: 'The Pythagorean relationship a² + b² = c² connects the sides of a right triangle.',
    nextLessonId: 'trigonometry.sine-ratio',
  },
  {
    lessonId: 'trigonometry.sine-ratio',
    revision: 1,
    slug: 'trigonometry',
    title: 'The Sine Ratio',
    bookPage: 1,
    order: 8,
    room: 'workshop',
    icon: 'map',
    groupId: 'shapes',
    prizeId: 'solids',
    prerequisites: ['geometry.right-triangles'],
    hasGuidedBoard: false,
    introduction: 'The side across from 30° is half the hypotenuse. Their ratio is the sine of 30°.',
    workedExample: {
      figure: { id: 'trigonometry', options: { factor: 2 } },
      explanation: 'The slanted side is 20. Multiply by 1/2 to get 10 for the vertical side.',
    },
    practice: {
      activityId: 'trigonometry.sine-ratio.q1',
      revision: 1,
      question: 'How long is the side opposite 30°?',
      figure: { id: 'trigonometry', options: { factor: 1 } },
      choices: [
        { id: 'a', label: '10' },
        { id: 'b', label: '3' },
        { id: 'c', label: '5' },
      ],
      correctChoiceId: 'c',
      hint: 'The sine of 30° is one half. Multiply that ratio by the hypotenuse.',
      feedbackByChoiceId: {
        a: '10 is the hypotenuse itself. The opposite side is half as long for a 30° angle.',
        b: 'Double your answer to check. Would two lengths of 3 reach the full hypotenuse?',
        c: 'Half of the hypotenuse, 10, is 5.',
      },
      explanation: 'sin(30°) = 1/2, so opposite = 10 × 1/2 = 5.',
    },
    reviewSummary: 'Similar right triangles keep side ratios fixed for a given angle.',
    nextLessonId: 'statistics.bar-graphs',
  },
  {
    lessonId: 'statistics.bar-graphs',
    revision: 1,
    slug: 'statistics',
    title: 'Reading Graphs',
    bookPage: 1,
    order: 9,
    room: 'arcade',
    icon: 'graph',
    groupId: 'chance',
    prizeId: 'dice',
    prerequisites: ['trigonometry.sine-ratio'],
    hasGuidedBoard: false,
    introduction: 'Read the numbers above the bars. The gap between their heights is the larger value minus the smaller.',
    workedExample: {
      figure: { id: 'statistics', options: { values: [2, 7, 6, 3] } },
      explanation: 'Bar B reaches 7 and D reaches 3. The gap is 7 − 3 = 4 units.',
    },
    practice: {
      activityId: 'statistics.bar-graphs.q1',
      revision: 1,
      question: 'How much taller is C than A?',
      figure: { id: 'statistics', options: { values: [3, 5, 8, 4] } },
      choices: [
        { id: 'a', label: '3' },
        { id: 'b', label: '8' },
        { id: 'c', label: '5' },
      ],
      correctChoiceId: 'c',
      hint: 'Read the numbers for bars C and A. Subtract the shorter height from the taller one.',
      feedbackByChoiceId: {
        a: '3 is the height of bar A alone. Subtract 3 from bar C’s height of 8.',
        b: '8 is the full height of bar C. Find the difference between 8 and 3.',
        c: 'C is 8 and A is 3. The difference is 5.',
      },
      explanation: '8 − 3 = 5, so bar C is 5 units taller than bar A.',
    },
    reviewSummary: 'Comparing two bars means finding the difference between their values.',
    nextLessonId: 'probability.spinner',
  },
  {
    lessonId: 'probability.spinner',
    revision: 1,
    slug: 'probability',
    menuLabel: 'Probability',
    title: 'Spin the Wheel',
    bookPage: 1,
    order: 10,
    room: 'arcade',
    icon: 'play',
    groupId: 'chance',
    prizeId: 'dice',
    prerequisites: ['statistics.bar-graphs'],
    hasGuidedBoard: false,
    introduction: 'Each slice on this fair spinner is equally likely. Count the yellow diamonds and divide by all the slices.',
    workedExample: {
      figure: { id: 'probability', options: { parts: 5, yellow: 2 } },
      explanation: 'Two of the five slices have diamonds. The chance of yellow on one spin is 2/5.',
    },
    practice: {
      activityId: 'probability.spinner.q1',
      revision: 1,
      question: 'What is the chance of yellow?',
      figure: { id: 'probability', options: { parts: 8, yellow: 3 } },
      choices: [
        { id: 'a', label: '5/8' },
        { id: 'b', label: '3/8' },
        { id: 'c', label: '1/3' },
      ],
      correctChoiceId: 'b',
      hint: 'Each slice is equally likely. Count the yellow slices marked with diamonds, then all slices.',
      feedbackByChoiceId: {
        a: 'That is the chance of blue. Count the yellow slices with diamonds.',
        b: 'Three of the eight equal slices are yellow.',
        c: '1/3 compares one slice to 3, instead of 3 yellow slices to all 8 equal slices.',
      },
      explanation: 'Three of the eight equal slices are yellow, so the probability is 3/8.',
    },
    reviewSummary: 'Equally likely outcomes turn chance questions into a ratio of favorable parts to total parts.',
    nextLessonId: 'functions.slope',
  },
  {
    lessonId: 'functions.slope',
    revision: 1,
    slug: 'functions',
    menuLabel: 'Functions',
    title: 'Slope of a Line',
    bookPage: 1,
    order: 11,
    room: 'observatory',
    icon: 'graph',
    groupId: 'change',
    prizeId: 'telescope',
    prerequisites: ['probability.spinner'],
    hasGuidedBoard: false,
    introduction: 'Read the two dots from left to right. Slope is the change in height divided by the change in x.',
    workedExample: {
      figure: { id: 'functions', options: { slope: 1, intercept: -1 } },
      explanation: 'From (0, −1) to (1, 0), move 1 right and 1 up. The slope is 1 ÷ 1 = 1.',
    },
    practice: {
      activityId: 'functions.slope.q1',
      revision: 1,
      question: 'What is the slope of the line?',
      figure: { id: 'functions', options: { slope: 2, intercept: 1 } },
      choices: [
        { id: 'a', label: '2' },
        { id: 'b', label: '1' },
        { id: 'c', label: '3' },
      ],
      correctChoiceId: 'a',
      hint: 'Move from (0, 1) to (1, 3). Divide the vertical change by the horizontal change.',
      feedbackByChoiceId: {
        a: 'The line rises 2 units for every unit across.',
        b: '1 is the y-intercept at (0, 1) and also the horizontal step, not the rise divided by run.',
        c: '3 is the y-value at x = 1. Subtract the starting height 1 from 3 to get the vertical rise of 2.',
      },
      explanation: '(3 − 1) / (1 − 0) = 2, so the slope is 2.',
    },
    reviewSummary: 'Rate of change on a straight line stays constant between any two points on the line.',
    nextLessonId: 'calculus.tangent',
  },
  {
    lessonId: 'calculus.tangent',
    revision: 1,
    slug: 'calculus',
    title: 'The Tangent',
    bookPage: 1,
    order: 12,
    room: 'observatory',
    icon: 'star',
    groupId: 'change',
    prizeId: 'telescope',
    prerequisites: ['functions.slope'],
    hasGuidedBoard: false,
    introduction: 'A tangent line matches the slope of a curve at a chosen point. For y = x², that slope is 2x.',
    workedExample: {
      figure: { id: 'calculus', options: { contact: -1 } },
      explanation: 'At x = −1, the slope is 2 × (−1) = −2. The yellow line drops 2 units for each unit right.',
    },
    practice: {
      activityId: 'calculus.tangent.q1',
      revision: 1,
      question: 'What is the slope of y = x² at x = 1?',
      figure: { id: 'calculus', options: { contact: 1 } },
      choices: [
        { id: 'a', label: '1' },
        { id: 'b', label: '2' },
        { id: 'c', label: '4' },
      ],
      correctChoiceId: 'b',
      hint: 'The derivative gives the slope. For y = x², the derivative is 2x. Try x = 1.',
      feedbackByChoiceId: {
        a: '1 is the y-coordinate at (1, 1), not the slope of the tangent line.',
        b: 'At x = 1, the derivative 2x equals 2.',
        c: '4 is the slope of y = x² at x = 2 (where 2x = 4), not at x = 1.',
      },
      explanation: 'For y = x², the derivative is 2x, which evaluates to 2 at x = 1.',
    },
    reviewSummary: 'Derivatives measure instantaneous slope at a point on a curve.',
  },
];

const LESSON_BY_ID = new Map(LESSONS.map((l) => [l.lessonId, l]));
const ACTIVITY_BY_ID = new Map(LESSONS.map((l) => [l.practice.activityId, l.practice]));

export function getCatalogResponse(): CatalogResponse {
  const lessons: CatalogEntry[] = [...LESSONS]
    .sort((a, b) => a.order - b.order)
    .map((l) => ({
      lessonId: l.lessonId,
      slug: l.slug,
      menuLabel: l.menuLabel,
      title: l.title,
      bookPage: l.bookPage,
      order: l.order,
      room: l.room,
      icon: l.icon,
      groupId: l.groupId,
      prizeId: l.prizeId,
      prerequisites: [...l.prerequisites],
      activityIds: [l.practice.activityId],
      hasGuidedBoard: l.hasGuidedBoard,
    }));

  return {
    lessons,
    prizes: PRIZES.map((p) => ({
      ...p,
      requiredActivityIds: [...p.requiredActivityIds],
      requiredLessonIds: [...p.requiredLessonIds],
    })),
  };
}

export function getPublicLesson(lessonId: string): LessonPayload | null {
  const def = LESSON_BY_ID.get(lessonId);
  if (!def) return null;
  const next = def.nextLessonId ? LESSON_BY_ID.get(def.nextLessonId) : undefined;
  return {
    schemaVersion: 1,
    lessonId: def.lessonId,
    revision: def.revision,
    lessonTitle: def.title,
    room: def.room,
    icon: def.icon,
    groupId: def.groupId,
    prizeId: def.prizeId,
    prerequisites: [...def.prerequisites],
    hasGuidedBoard: def.hasGuidedBoard,
    guidedKind: def.guidedKind,
    introduction: def.introduction,
    workedExample: def.workedExample,
    practice: {
      activityId: def.practice.activityId,
      revision: def.practice.revision,
      question: def.practice.question,
      figure: def.practice.figure,
      choices: def.practice.choices.map((c) => ({ ...c })),
      hint: def.practice.hint,
    },
    review: {
      summary: def.reviewSummary,
      nextLessonId: next?.lessonId,
      nextLessonTitle: next?.title,
    },
  };
}

export function resolveActivityRule(activityId: string, revision: number): GeneratedVariant | null {
  const staticRule = ACTIVITY_BY_ID.get(activityId);
  if (staticRule && staticRule.revision === revision) {
    return staticRule;
  }

  const fracMatch = /^fractions\.equal-parts\.v\.(\d+)-(\d+)$/.exec(activityId);
  if (fracMatch && revision === 1) {
    const filled = Number(fracMatch[1]);
    const total = Number(fracMatch[2]);
    if (total >= 2 && total <= 16 && filled >= 1 && filled < total) {
      return generateFractionVariant({ filled, total });
    }
  }

  const decMatch = /^decimals\.tenths\.v\.(\d+)-10$/.exec(activityId);
  if (decMatch && revision === 1) {
    const filled = Number(decMatch[1]);
    if (filled >= 1 && filled <= 9) {
      return generateDecimalVariant({ filled });
    }
  }

  return null;
}

// A step picks one card. Both the public problem and the grading key come from
// that same card, so the same activity ID always has the same answer order.
const practiceSets = new Map<string, GeneratedVariant[]>();

type Answer = number | string;
interface Problem {
  options: LessonPayload['practice']['figure']['options'];
  question?: string;
  answer: Answer;
  mistakes: [[Answer, string], [Answer, string]];
  explanation: string;
  hint: string;
}

const label = (n: Answer) => String(n).replace(/^-/, '−');

function register(lessonId: string, problems: Problem[]) {
  const lesson = LESSON_BY_ID.get(lessonId)!;
  // Keep the ordinal and order fixed for this revision, including across restarts.
  const cards = problems.map((problem, index): GeneratedVariant => {
    const activityId = `${lessonId}.v.${index + 1}`;
    const slot = (lesson.order + [0, 2, 1, 2, 0, 1][index]) % 3;
    const ordered = [...problem.mistakes];
    ordered.splice(slot, 0, [problem.answer, problem.explanation]);
    const ids = ['a', 'b', 'c'];
    return {
      activityId,
      revision: 1,
      question: problem.question ?? lesson.practice.question,
      figure: { id: lesson.practice.figure.id, options: problem.options },
      choices: ordered.map(([value], i) => ({ id: ids[i], label: label(value) })),
      correctChoiceId: ids[slot],
      hint: problem.hint,
      feedbackByChoiceId: Object.fromEntries(ordered.map(([, text], i) => [ids[i], text])),
      explanation: problem.explanation,
    };
  });
  practiceSets.set(lessonId, cards);
}

practiceSets.set('fractions.equal-parts',
  [[5, 8], [3, 6], [1, 5], [5, 12], [2, 3], [3, 7]].map(
    ([filled, total]) => generateFractionVariant({ filled, total }),
  ),
);
practiceSets.set('decimals.tenths',
  [3, 7, 5, 4, 2, 9].map((filled) => generateDecimalVariant({ filled })),
);

register('counting.apples', [[2, 2], [3, 3], [5, 3], [4, 5], [6, 4], [6, 6]].map(
  ([left, right]): Problem => ({
    options: { left, right },
    answer: left + right,
    mistakes: [
      [left + right - 1, 'Check the last apple in each group. Did you count both?'],
      [left + right + 1, 'Touch each apple once. Skip the plus sign in the middle.'],
    ],
    hint: `Start at ${left}. Say the next number for each of the ${right} apples on the right.`,
    explanation: `Count on from ${left} by ${right}. The total is ${left} + ${right} = ${left + right}.`,
  }),
));

register('arithmetic.arrays', [[2, 3], [3, 4], [4, 5], [3, 7], [4, 6], [5, 8]].map(
  ([rows, columns]): Problem => ({
    options: { rows, columns },
    answer: rows * columns,
    mistakes: [
      [rows + columns, 'Each row holds a whole group. Count one group for every row.'],
      [(rows - 1) * columns, 'That leaves out one row. Count the bottom row too.'],
    ],
    hint: `One row has ${columns} stars. Add ${columns} for each row you see.`,
    explanation: `Count by ${columns} for ${rows} rows. ${rows} × ${columns} = ${rows * columns} stars.`,
  }),
));

register('integers.number-line', [2, -1, 4, -4, 5, -5].map((point): Problem => {
  const direction = point > 0 ? 'right' : 'left';
  return {
    options: { center: 0, point },
    answer: point,
    mistakes: [
      [-point, `That mark is across zero. The hidden point is on the ${direction}.`],
      [point - Math.sign(point), 'Count every gap, including the last one leading to the dot.'],
    ],
    hint: `Start at 0 and count the gaps to the ${direction}. Each gap is one unit.`,
    explanation: `Moving ${Math.abs(point)} ${Math.abs(point) === 1 ? 'unit' : 'units'} ${direction} from 0 takes you to ${label(point)}.`,
  };
}));

register('algebra.balance', [[2, 1, 5], [3, 2, 8], [2, 4, 6], [2, 2, 8], [4, 3, 7], [3, 1, 7]].map(
  ([boxes, units, other]): Problem => {
    const remaining = other - units;
    const answer = remaining / boxes;
    return {
      options: { boxes, units, other },
      answer,
      mistakes: [
        [remaining, `That is the weight of all ${boxes} blue blocks together. How much does one weigh?`],
        [other, 'That is the weight of a full pan. First remove the matching yellow blocks.'],
      ],
      hint: `Remove ${units} from each pan. Divide what is left by ${boxes}.`,
      explanation: `Subtract ${units} from ${other} to get ${remaining}. Each blue block weighs ${remaining} ÷ ${boxes} = ${answer}.`,
    };
  },
));

register('geometry.right-triangles', [3, 4, 5, 6, 7, 8].map((factor): Problem => {
  const a = 3 * factor, b = 4 * factor, answer = 5 * factor;
  return {
    options: { factor },
    answer,
    mistakes: [
      [a + b, 'That follows the two legs around the corner. Square the legs before adding.'],
      [b, 'The side across from the right angle must be longer than either leg.'],
    ],
    hint: `Find ${a} × ${a} and ${b} × ${b}. What number squared equals their sum?`,
    explanation: `${a}² + ${b}² = ${a * a} + ${b * b} = ${answer * answer}. The missing length is ${answer}.`,
  };
}));

register('trigonometry.sine-ratio', [3, 4, 5, 6, 7, 8].map((factor): Problem => {
  const hypotenuse = 10 * factor;
  return {
    options: { factor },
    answer: hypotenuse / 2,
    mistakes: [
      [hypotenuse, 'You chose the longest side. Look across from the 30° angle.'],
      [hypotenuse / 5, 'The opposite side fits along the hypotenuse exactly twice. Check by doubling.'],
    ],
    hint: 'The side opposite 30° is half the length of the slanted side.',
    explanation: `Multiply the hypotenuse by the sine of 30°. Half of ${hypotenuse} is ${hypotenuse / 2}.`,
  };
}));

register('statistics.bar-graphs', [
  [2, 6, 5, 3], [4, 8, 2, 3], [7, 3, 6, 9], [8, 5, 2, 7], [3, 8, 9, 4], [6, 4, 5, 11],
].map((values, index): Problem => {
  const [tall, short] = [[1, 0], [1, 3], [3, 1], [0, 2], [2, 3], [3, 0]][index];
  const a = 'ABCD'[tall], b = 'ABCD'[short], high = values[tall], low = values[short];
  return {
    options: { values },
    question: `How much taller is ${a} than ${b}?`,
    answer: high - low,
    mistakes: [
      [high, `That is the full height of ${a}. Measure just the part above ${b}.`],
      [high + low, 'Adding gives the combined height. Find the gap between the tops instead.'],
    ],
    hint: `Read the numbers above ${a} and ${b}. Subtract the smaller value.`,
    explanation: `${a} reaches ${high} and ${b} reaches ${low}. The gap is ${high} − ${low} = ${high - low} units.`,
  };
}));

register('probability.spinner', [[1, 4], [2, 6], [3, 5], [4, 9], [6, 10], [5, 12]].map(
  ([yellow, parts]): Problem => ({
    options: { yellow, parts },
    answer: `${yellow}/${parts}`,
    mistakes: [
      [`${parts - yellow}/${parts}`, 'That counts the blue slices. Count the diamonds on yellow.'],
      [`${yellow}/${parts + 1}`, 'Count only the slices. The pointer does not add a possible outcome.'],
    ],
    hint: 'Use the number of diamonds above the fraction bar and the total number of slices below.',
    explanation: `The wheel has ${parts} equal slices. Yellow covers ${yellow} of them, so its chance is ${yellow}/${parts}.`,
  }),
));

register('functions.slope', [[1, 0], [-1, 1], [0, 1], [2, -1], [-2, 0], [-1, -1]].map(
  ([slope, intercept]): Problem => {
    const next = slope + intercept;
    const from = label(intercept);
    const to = label(next);
    return {
      options: { slope, intercept },
      answer: slope,
      mistakes: [
        [slope + 1, 'That rise is one unit too high. Count the vertical gaps between the dots.'],
        [slope - 1, 'That rise is one unit too low. Trace from the left dot to the right dot.'],
      ],
      hint: `Move one unit right. How does y change from ${from} to ${to}? A drop gives a negative slope.`,
      explanation: `Here x increases by 1. The slope is ${to} − (${from}) = ${label(slope)}.`,
    };
  },
));

// The renderer supports three contact points. Vary the task as well as the
// point to connect a derivative to direction and motion along the tangent.
register('calculus.tangent', [-1, 0, 1, -1, 0, 1].map((contact, index): Problem => {
  const x = label(contact), slope = 2 * contact;
  if (index === 2 || index === 3) {
    return {
      options: { contact },
      question: 'Moving right, what does the tangent do?',
      answer: slope > 0 ? 'Rise' : 'Fall',
      mistakes: [
        [slope > 0 ? 'Fall' : 'Rise', 'Follow the yellow line from left to right. Does it go up or down?'],
        ['Stay level', 'Only a horizontal line stays level. Check the yellow line against a grid row.'],
      ],
      hint: 'Look at the yellow tangent. Positive slopes rise as you move right.',
      explanation: `At x = ${x}, the slope is ${label(slope)}. The yellow line ${slope > 0 ? 'rises' : 'falls'} as you move right.`,
    };
  }
  const run = index > 3 ? 2 : 1;
  return {
    options: { contact },
    question: run === 1 ? `What is the slope of y = x² at x = ${x}?` : 'On the tangent, move 2 right. Change in y?',
    answer: slope * run,
    mistakes: [
      [slope === 0 ? 1 : -slope * run, 'Check the direction of the yellow line from left to right.'],
      [slope === 0 ? 2 : run === 1 ? contact : slope, run === 1 ? 'For this curve, double the x-coordinate to find the slope.' : 'Multiply the slope by the horizontal distance of 2.'],
    ],
    hint: run === 1 ? 'The slope of y = x² is 2x. Substitute the x-coordinate of the dot.' : 'Find the slope at the dot using 2x. Each step right changes y by that slope.',
    explanation: run === 1 ? `At x = ${x}, the slope is 2 × (${x}) = ${label(slope)}.` :
      `The tangent has slope ${label(slope)} at x = ${x}. Two steps right change y by ${label(slope)} × 2 = ${label(slope * 2)}.`,
  };
}));

for (const cards of practiceSets.values()) {
  for (const card of cards) ACTIVITY_BY_ID.set(card.activityId, card);
}

export function buildPracticeVariantById(lessonId: string, activityId: string): GeneratedVariant | null {
  if (!practiceSets.has(lessonId) || typeof activityId !== 'string' || !activityId.startsWith(`${lessonId}.v.`)) return null;
  return resolveActivityRule(activityId, 1);
}

export function buildPracticeVariant(
  lessonId: string,
  step: number,
  excludeActivityId?: string,
): GeneratedVariant | null {
  const cards = practiceSets.get(lessonId);
  if (!cards || !Number.isSafeInteger(step)) return null;
  const first = Math.max(0, step - 1) % cards.length;
  return cards[first].activityId === excludeActivityId ? cards[(first + 1) % cards.length] : cards[first];
}
