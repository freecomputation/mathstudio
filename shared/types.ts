export type LessonStage = 'introduce' | 'explore' | 'practice' | 'review';

export type RoomId = 'classroom' | 'workshop' | 'arcade' | 'observatory';

export type DiagramName =
  | 'counting'
  | 'arithmetic'
  | 'fractions'
  | 'decimals'
  | 'geometry'
  | 'algebra'
  | 'integers'
  | 'probability'
  | 'statistics'
  | 'functions'
  | 'calculus'
  | 'trigonometry';

export interface DiagramSpec {
  id: DiagramName;
  options: Record<string, number | number[]>;
}

export interface PublicChoice {
  id: string;
  label: string;
}

export interface WorkedExample {
  figure: DiagramSpec;
  explanation: string;
}

export interface PracticeActivity {
  activityId: string;
  revision: number;
  question: string;
  figure: DiagramSpec;
  choices: PublicChoice[];
  hint: string;
  isVariant?: boolean;
}

export interface LessonReview {
  summary: string;
  nextLessonId?: string;
  nextLessonTitle?: string;
}

export interface LessonPayload {
  schemaVersion: 1;
  lessonId: string;
  revision: number;
  lessonTitle: string;
  room: RoomId;
  icon: string;
  groupId: string;
  prizeId: string;
  prerequisites: string[];
  hasGuidedBoard: boolean;
  guidedKind?: 'fifths' | 'tenths';
  introduction: string;
  workedExample: WorkedExample;
  practice: PracticeActivity;
  review: LessonReview;
}

export interface CatalogEntry {
  lessonId: string;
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
  activityIds: string[];
  hasGuidedBoard: boolean;
}

export interface PrizeDefinition {
  prizeId: string;
  index: number;
  name: string;
  requiredActivityIds: string[];
  requiredLessonIds: string[];
  description: string;
}

export interface CatalogResponse {
  lessons: CatalogEntry[];
  prizes: PrizeDefinition[];
}

export interface GuidedBarState {
  split: boolean;
  total: number;
  selectedIndices: number[];
  checked: boolean;
}

export interface ConfirmedAttempt {
  attemptId: string;
  activityId: string;
  revision: number;
  choiceId: string;
  outcome: 'correct' | 'incorrect';
  feedback: string;
  explanation?: string;
  recordedAt: string;
}

export interface LessonSavedState {
  lessonId: string;
  revision: number;
  stage: LessonStage;
  variantStep?: number;
  guidedBar?: GuidedBarState;
  lastConfirmedAttempt?: ConfirmedAttempt;
  updatedAt: string;
}

export interface LearnerProgress {
  profileId: string;
  revision: number;
  activeLessonId: string | null;
  lessons: Record<string, LessonSavedState>;
  completedActivityIds: string[];
  earnedPrizeIds: string[];
  updatedAt: string;
}

export interface ProgressStatePatch {
  lessonId: string;
  revision: number;
  stage: LessonStage;
  variantStep?: number;
  guidedBar?: GuidedBarState;
  active?: boolean;
}

export interface AttemptSubmission {
  attemptId: string;
  activityId: string;
  revision: number;
  choiceId: string;
}

export interface AttemptResult {
  attemptId: string;
  activityId: string;
  revision: number;
  choiceId: string;
  outcome: 'correct' | 'incorrect';
  feedback: string;
  explanation: string;
  completedActivityIds: string[];
  earnedPrizeIds: string[];
  newPrizeIds: string[];
  progress: LearnerProgress;
}
