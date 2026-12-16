import { useEffect, useRef, useState } from 'react';
import type {
  DiagramSpec,
  GuidedBarState,
  LessonPayload,
  LessonSavedState,
  LessonStage,
  PracticeActivity,
} from '../../shared/types.ts';
import { renderDiagramFromSpec } from '../lib/diagrams.ts';
import { iconUrl } from '../lib/manifest.ts';
import { GuidedFifthsBoard } from './GuidedFifthsBoard.tsx';
import { GuidedTenthsBoard } from './GuidedTenthsBoard.tsx';
import '../styles/lesson.css';

// These tips describe the visible example, whose numbers can differ from practice.
const exampleHints: Record<DiagramSpec['id'], string> = {
  counting: 'Count the apples on the left. Keep counting across the plus sign.',
  arithmetic: 'Count one row, then count how many times that row repeats.',
  fractions: 'Count every part first, then count the shaded parts.',
  decimals: 'Each little rectangle is one tenth. Every yellow rectangle adds 0.1.',
  geometry: 'Find the right angle. The longest side lies across from it.',
  trigonometry: 'Find the side across from the marked angle, then the longest side.',
  integers: 'Trace the marks from zero. Moving left makes the number smaller.',
  algebra: 'Look for blocks that you could take off both pans at the same time.',
  statistics: 'Imagine sliding the shorter bar over the taller one. How much would stick out?',
  probability: 'Count the slices with diamonds. Compare that count with all the slices.',
  functions: 'Follow the dots from left to right. Count the horizontal and vertical steps separately.',
  calculus: 'Trace the straight line through the marked point. Does it go up or down as you move right?',
};

export interface AttemptUiState {
  status: 'idle' | 'submitting' | 'confirmed' | 'error';
  selectedChoiceId: string | null;
  outcome?: 'correct' | 'incorrect';
  feedback?: string;
  explanation?: string;
  errorMessage?: string;
}

export interface LessonSceneProps {
  lesson: LessonPayload;
  savedState?: LessonSavedState;
  activePractice: PracticeActivity;
  attemptState: AttemptUiState;
  hintOpen: boolean;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  saveError: string | null;
  isCompleted: boolean;
  earnedPrizeNames: string[];
  onStageChange: (stage: LessonStage, guidedBar?: GuidedBarState) => void;
  onSelectChoice: (choiceId: string) => void;
  onRetryAttempt: () => void;
  onRetrySaveState: () => void;
  onRequestHint: () => void;
  onZoomDiagram: (title: string, spec: DiagramSpec) => void;
  onReplayLesson: () => void;
  onRequestVariant: () => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenCabinet: () => void;
}

export function LessonScene({
  lesson,
  savedState,
  activePractice,
  attemptState,
  hintOpen,
  saveStatus,
  saveError,
  isCompleted,
  onStageChange,
  onSelectChoice,
  onRetryAttempt,
  onRetrySaveState,
  onRequestHint,
  onZoomDiagram,
  onReplayLesson,
  onRequestVariant,
  onOpenLesson,
  onOpenCabinet,
}: LessonSceneProps) {
  const stage: LessonStage = savedState?.stage ?? 'introduce';
  const step = stage === 'review' ? 2 : stage === 'practice' ? 1 : 0;
  const solved = attemptState.status === 'confirmed' && attemptState.outcome === 'correct';
  const solution = solved
    ? activePractice.choices.find((choice) => choice.id === attemptState.selectedChoiceId)
    : undefined;
  const guidedTransitionedRef = useRef(false);
  const focusQuestionNextRef = useRef(false);
  const questionHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const [diagramReloadKey, setDiagramReloadKey] = useState(0);

  // Reset transition lock whenever leaving Practice back to Introduce/Explore or switching lessons
  useEffect(() => {
    guidedTransitionedRef.current = stage === 'practice' || stage === 'review';
  }, [lesson.lessonId, stage]);

  // Listen for `mathstudio:guided` on document, advance once to Practice, focus question heading, and clean up on unmount.
  useEffect(() => {
    if (lesson.lessonId !== 'fractions.equal-parts' || stage !== 'explore') return;
    const handleGuided = (event: Event) => {
      const custom = event as CustomEvent<{ lessonId?: string; filled?: number; total?: number }>;
      if (custom.detail?.lessonId !== lesson.lessonId ||
          custom.detail.filled !== 2 || custom.detail.total !== 5) return;
      if (guidedTransitionedRef.current) return;
      guidedTransitionedRef.current = true;
      focusQuestionNextRef.current = true;
      onStageChange('practice');
    };
    document.addEventListener('mathstudio:guided', handleGuided);
    return () => {
      document.removeEventListener('mathstudio:guided', handleGuided);
    };
  }, [lesson.lessonId, onStageChange, stage]);

  // Move focus to the question when starting practice or requesting another problem.
  useEffect(() => {
    if (stage === 'practice' && focusQuestionNextRef.current) {
      focusQuestionNextRef.current = false;
      questionHeadingRef.current?.focus();
    }
  }, [stage, activePractice.activityId]);

  let profClass = 'prof';
  if (hintOpen) {
    profClass = 'prof guide';
  } else if (stage === 'review' || attemptState.outcome === 'correct') {
    profClass = 'prof win';
  } else if (stage === 'practice' && attemptState.outcome === 'incorrect') {
    profClass = 'prof think';
  }

  const practiceDiagram =
    stage === 'practice' ? renderDiagramFromSpec(activePractice.figure) : null;
  const introDiagram =
    step === 0 && !lesson.hasGuidedBoard
      ? renderDiagramFromSpec(lesson.workedExample.figure)
      : null;

  const isLongFigure = (id: string) =>
    ['counting', 'fractions', 'decimals', 'integers'].includes(id);

  let feedbackBanner:
    | { variant: 'success' | 'encourage' | 'error' | ''; icon: string; text: string; showRetryAttempt?: boolean; showRetryState?: boolean }
    | null = null;

  if (attemptState.status === 'error') {
    feedbackBanner = {
      variant: 'error',
      icon: 'retry',
      text: 'Could not save. Your answer stays selected.',
      showRetryAttempt: true,
    };
  } else if (saveStatus === 'error') {
    feedbackBanner = {
      variant: 'error',
      icon: 'retry',
      text: 'Could not save your progress.',
      showRetryState: true,
    };
  } else if (hintOpen) {
    feedbackBanner = {
      variant: '',
      icon: 'hint',
      text:
        stage === 'practice' ? activePractice.hint
          : stage === 'review' ? lesson.review.summary
          : lesson.guidedKind === 'fifths'
            ? 'Split the whole into 5 equal parts, then select any 2 parts to make 2/5.'
            : exampleHints[lesson.workedExample.figure.id],
    };
  } else if (stage === 'practice' && attemptState.status === 'confirmed' && attemptState.feedback) {
    feedbackBanner = {
      variant: attemptState.outcome === 'correct' ? 'success' : 'encourage',
      icon: attemptState.outcome === 'correct' ? 'check' : 'retry',
      text: attemptState.feedback,
    };
  }

  const returnToGuided = () => {
    guidedTransitionedRef.current = false;
    onStageChange(savedState?.guidedBar?.split ? 'explore' : 'introduce');
  };

  return (
    <>
      <div className={profClass} aria-hidden="true" />
      <div className="lessonStrip">
        <ol aria-label="Lesson steps">
          {['Learn', 'Practice', 'Review'].map((name, index) => (
            <li key={name} aria-current={index === step ? 'step' : undefined} className={index < step ? 'passed' : ''}>
              <span className="stepMarker" aria-hidden="true" />
              <span className="stepName">{name}</span>
            </li>
          ))}
        </ol>
        {saveStatus !== 'idle' && (
          <div className={`saveStatus ${saveStatus === 'error' ? 'error' : ''}`} data-testid="save-status" role="status">
            <img className="icon" src={iconUrl(saveStatus === 'error' ? 'retry' : 'save')} alt="" />
            {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? 'Saved' : 'Not saved'}
          </div>
        )}
      </div>
      <section className="board" data-step={stage} aria-label={lesson.lessonTitle}>
        <h1>{lesson.lessonTitle}</h1>

        {(stage === 'introduce' || stage === 'explore') &&
        lesson.guidedKind === 'fifths' ? (
          <GuidedFifthsBoard
            lessonId={lesson.lessonId}
            introduction={lesson.introduction}
            value={savedState?.guidedBar}
            onChange={(nextBar) => {
              onStageChange(nextBar.split ? 'explore' : 'introduce', nextBar);
            }}
            onOpenPractice={() => {
              focusQuestionNextRef.current = true;
              onStageChange('practice');
            }}
          />
        ) : (stage === 'introduce' || stage === 'explore') &&
          lesson.guidedKind === 'tenths' ? (
          <GuidedTenthsBoard
            introduction={lesson.introduction}
            figure={lesson.workedExample.figure}
            explanation={lesson.workedExample.explanation}
            onContinueToPractice={() => {
              focusQuestionNextRef.current = true;
              onStageChange('practice');
            }}
          />
        ) : stage === 'introduce' || stage === 'explore' ? (
          <div className="introBox" data-testid="lesson-introduce">
            <p className="prose">{lesson.introduction}</p>
            {introDiagram?.ok ? (
              <button
                type="button"
                className={`figure ${isLongFigure(lesson.workedExample.figure.id) ? 'long' : ''}`}
                data-action="zoom"
                aria-label={`${introDiagram.description} Enlarge figure`}
                onClick={() => onZoomDiagram(lesson.lessonTitle, lesson.workedExample.figure)}
                dangerouslySetInnerHTML={{ __html: introDiagram.svg }}
              />
            ) : introDiagram ? (
              <div className="figureError" role="alert">
                {introDiagram.error}
              </div>
            ) : null}
            <p className="prose">{lesson.workedExample.explanation}</p>
            <div className="boardActions">
              <button
                type="button"
                className="chunk boardMiniBtn"
                data-action="start-practice"
                onClick={() => {
                  focusQuestionNextRef.current = true;
                  onStageChange('practice');
                }}
              >
                Try the question →
              </button>
            </div>
          </div>
        ) : null}

        {stage === 'practice' ? (
          <>
            <h2
              ref={questionHeadingRef}
              tabIndex={-1}
              className={`question ${activePractice.question.length > 30 ? 'small' : ''}`}
              data-testid="practice-question-heading"
            >
              {activePractice.question}
            </h2>

            {practiceDiagram?.ok ? (
              <button
                key={diagramReloadKey}
                type="button"
                className={`figure ${isLongFigure(activePractice.figure.id) ? 'long' : ''}`}
                data-action="zoom"
                aria-label={`${practiceDiagram.description} Enlarge figure`}
                onClick={() => onZoomDiagram(lesson.lessonTitle, activePractice.figure)}
                dangerouslySetInnerHTML={{ __html: practiceDiagram.svg }}
              />
            ) : (
              <div className="figureError" role="alert">
                <p>Could not display figure: {practiceDiagram?.error}</p>
                <button
                  type="button"
                  className="raised boardMiniBtn"
                  onClick={() => setDiagramReloadKey((k) => k + 1)}
                >
                  Retry diagram
                </button>
              </div>
            )}

            <div
              className="answers"
              data-long-labels={activePractice.choices.some(({ label }) => label.length > 5) || undefined}
              role="group"
              aria-label="Answer choices"
            >
              {activePractice.choices.map((choice, idx) => {
                const isSelected = attemptState.selectedChoiceId === choice.id;
                let cls = 'chunk';
                if (isSelected) {
                  cls += ' chosen';
                  if (attemptState.status === 'confirmed') {
                    cls += attemptState.outcome === 'correct' ? ' correct' : ' wrong';
                  }
                }
                return (
                  <button
                    key={choice.id}
                    type="button"
                    className={cls}
                    data-action={`answer-${idx}`}
                    data-choice-id={choice.id}
                    aria-pressed={isSelected ? 'true' : 'false'}
                    aria-keyshortcuts={String(idx + 1)}
                    disabled={attemptState.status === 'submitting'}
                    onClick={() => onSelectChoice(choice.id)}
                  >
                    {choice.label}
                  </button>
                );
              })}
            </div>

            <div className="boardActions">
              <button
                type="button"
                className="raised boardMiniBtn"
                data-action="return-to-example"
                aria-label={lesson.guidedKind === 'fifths' ? 'Guided fifths bar' : undefined}
                onClick={returnToGuided}
              >
                {lesson.guidedKind === 'fifths' ? 'Fifths bar' : 'Example'}
              </button>
              <button
                type="button"
                className="raised boardMiniBtn"
                data-action="board-hint"
                aria-pressed={hintOpen}
                onClick={onRequestHint}
              >
                Hint
              </button>
              {solved ? (
                <button
                  type="button"
                  className="chunk boardMiniBtn"
                  data-action="open-review"
                  onClick={() => onStageChange('review')}
                >
                  Review →
                </button>
              ) : null}
            </div>
          </>
        ) : null}

        {stage === 'review' ? (
          <div className="reviewBox" data-testid="lesson-review">
            <div className="reviewResult">
              <img className="icon" src={iconUrl(solution || isCompleted ? 'check' : 'book')} alt="" />
              {solution ? (
                <><span>{activePractice.question}</span><strong>{solution.label}</strong></>
              ) : isCompleted ? 'Lesson complete' : 'Review'}
            </div>
            <p className="prose">
              {solved && attemptState.explanation ? attemptState.explanation : lesson.review.summary}
            </p>
            <div className="boardActions">
              <button
                type="button"
                className="raised boardMiniBtn"
                data-action="replay-lesson"
                onClick={onReplayLesson}
              >
                Replay lesson
              </button>
              <button
                type="button"
                className="raised boardMiniBtn"
                data-action="try-variant"
                onClick={() => {
                  focusQuestionNextRef.current = true;
                  onRequestVariant();
                }}
              >
                Try another problem
              </button>
              {lesson.review.nextLessonId ? (
                <button
                  type="button"
                  className="chunk boardMiniBtn"
                  data-action="next-lesson-link"
                  onClick={() => onOpenLesson(lesson.review.nextLessonId!)}
                >
                  {lesson.review.nextLessonTitle} →
                </button>
              ) : (
                <button
                  type="button"
                  className="chunk boardMiniBtn"
                  data-action="review-cabinet"
                  onClick={onOpenCabinet}
                >
                  View trophy case →
                </button>
              )}
            </div>
          </div>
        ) : null}
      </section>

      {feedbackBanner && (
        <div className="feedbackRow lessonResponse">
          <div className={`feedback ${feedbackBanner.variant}`} role="status">
            <img className="icon" src={iconUrl(feedbackBanner.icon)} alt="" />
            <span className="feedbackText" title={feedbackBanner.variant === 'error' ? attemptState.errorMessage ?? saveError ?? undefined : undefined}>
              {feedbackBanner.text}
            </span>
            {feedbackBanner.showRetryAttempt ? (
              <button
                type="button"
                className="raised retryBtn"
                data-action="retry-attempt"
                onClick={onRetryAttempt}
              >
                Retry save
              </button>
            ) : null}
            {feedbackBanner.showRetryState ? (
              <button
                type="button"
                className="raised retryBtn"
                data-action="retry-state"
                onClick={onRetrySaveState}
              >
                Retry save
              </button>
            ) : null}
          </div>
        </div>
      )}
    </>
  );
}
