import { Jukebox } from './Jukebox.tsx';
import { StudyCard } from './StudyCard.tsx';
import { imageWebUrl } from '../lib/manifest.ts';
import { useEffect, useRef } from 'react';
import type { CatalogEntry, LearnerProgress, PrizeDefinition } from '../../shared/types.ts';
import { iconUrl } from '../lib/manifest.ts';

export type ActiveDialogState =
  | { kind: 'help' }
  | { kind: 'mixer' }
  | { kind: 'report' }
  | { kind: 'about' }
  | { kind: 'calculator' }
  | { kind: 'zoom'; title: string; svg: string; description: string }
  | { kind: 'readAlong'; title: string; text: string; notice?: boolean }
  | { kind: 'award'; prize: PrizeDefinition }
  | { kind: 'trophyEarned'; prize: PrizeDefinition; reason: string }
  | { kind: 'reset' }
  | { kind: 'finish'; completedCount: number; totalLessons: number; nextLesson?: CatalogEntry }
  | { kind: 'closeNotice'; storageAvailable: boolean }
  | null;

export interface StudioDialogProps {
  dialog: ActiveDialogState;
  lessons: CatalogEntry[];
  progress: LearnerProgress;
  fairStars: number;
  onClose: () => void;
  onOpenBook: () => void;
  onOpenCabinet: () => void;
  onOpenLesson: (lessonId: string) => void;
  onConfirmReset: () => void;
  onMixChange: (muted: boolean) => void;
}

function PrizeArt({ index }: { index: number }) {
  return (
    <span
      className="prize"
      style={{
        backgroundImage: 'url(' + imageWebUrl('prizes') + ')',
        ['--px' as string]: `${(index % 3) * 50}%`,
        ['--py' as string]: index >= 3 ? '100%' : '0%',
      }}
      aria-hidden="true"
    />
  );
}

export function StudioDialog({
  dialog,
  lessons,
  progress,
  fairStars,
  onClose,
  onOpenBook,
  onOpenCabinet,
  onOpenLesson,
  onConfirmReset,
  onMixChange,
}: StudioDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const calcMountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (dialog) {
      if (!el.open) {
        el.showModal();
      }
      if (dialog.kind === 'calculator' && calcMountRef.current && window.studioCalculator) {
        window.studioCalculator(calcMountRef.current);
      }
    } else if (el.open) {
      el.close();
    }
  }, [dialog]);

  let caption = '';
  let panelClass = 'raised';
  if (dialog) {
    switch (dialog.kind) {
      case 'mixer':
        caption = 'Chalk & Chimes';
        panelClass = 'raised jukebox';
        break;
      case 'report':
        caption = 'Report card';
        panelClass = 'raised report';
        break;
      case 'help':
        caption = 'How to play';
        break;
      case 'about':
        caption = 'About Math Studio';
        break;
      case 'calculator':
        caption = 'Calculator';
        panelClass = 'raised calculator';
        break;
      case 'zoom':
        caption = dialog.title;
        panelClass = 'raised zoom';
        break;
      case 'readAlong':
        caption = dialog.notice ? dialog.title : 'Read along';
        break;
      case 'award':
        caption = dialog.prize.name;
        break;
      case 'trophyEarned':
        caption = 'Trophy earned!'; panelClass = 'raised trophyEarned';
        break;
      case 'reset':
        caption = 'Reset progress?';
        break;
      case 'finish':
        caption =
          dialog.completedCount >= dialog.totalLessons ? 'All solved!' : 'End of the book';
        break;
      case 'closeNotice':
        caption = 'Math Studio';
        break;
    }
  }

  const completedSet = new Set(progress.completedActivityIds);

  return (
    <dialog
      ref={dialogRef}
      id="panel"
      className={panelClass}
      aria-labelledby="caption"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          const rect = dialogRef.current.getBoundingClientRect();
          if (
            e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom
          ) {
            onClose();
          }
        }
      }}
    >
      <div className="titlebar">
        <span id="caption">{caption}</span>
        <button
          type="button"
          className="raised"
          aria-label="Close dialog"
          data-action="dismiss"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div id="contents">
        {dialog?.kind === 'mixer' && <Jukebox onChange={onMixChange} onClose={onClose} />}
        {dialog?.kind === 'report' && <StudyCard fairStars={fairStars} lessons={lessons} progress={progress}
          onSelect={id=>{onClose();onOpenLesson(id)}} />}
        {dialog?.kind === 'calculator' ? <div ref={calcMountRef} /> : null}

        {dialog?.kind === 'zoom' ? (
          <>
            <div dangerouslySetInnerHTML={{ __html: dialog.svg }} />
            <p>{dialog.description}</p>
          </>
        ) : null}

        {dialog?.kind === 'readAlong' ? (
          <>
            <img className="icon" src={iconUrl(dialog.notice ? 'retry' : 'sound')} alt="" />
            <p>{dialog.text}</p>
            <div className="row">
              <button type="button" className="raised" onClick={onClose}>
                OK
              </button>
            </div>
          </>
        ) : null}

        {dialog?.kind === 'help' ? (
          <>
            <img className="icon" src={iconUrl('book')} alt="" />
            <p>
              Choose a lesson in the book or from the Lessons menu. Split the bar and try guided
              examples, then pick an answer with a click, tap, or keys 1, 2, or 3.
            </p>
            <p>
              Tap any picture to enlarge it. Use Hint or press H for a clue, Listen to hear the
              question, or Left and Right arrow keys to move between lessons.
            </p>
            <p>
              Open Sound → Jukebox to hear the seven themes or adjust the mix. Tools → Report card tracks your extra practice.
            </p>
            <p>
              Go to File → Puzzle Fair for three games. Use Hint for a clue and Check to earn a star.
              Finish the Daily Triple to collect a ticket. Press Esc to step back.
            </p>
            <p>
              Complete both required lessons to earn each trophy. Open a trophy in the cabinet to
              review its lessons.
            </p>
            <div className="row">
              <button
                type="button"
                className="raised"
                onClick={() => {
                  onClose();
                  onOpenBook();
                }}
              >
                Lessons
              </button>
              <button type="button" className="raised" onClick={onClose}>
                OK
              </button>
            </div>
          </>
        ) : null}

        {dialog?.kind === 'about' ? (
          <>
            <img className="icon" src={iconUrl('abacus')} alt="" />
            <p>Math Studio • Interactive Course</p>
            <p>Chalk &amp; Chimes · Seven original room themes and 31 sound effects.</p>
            <p>
              Explore four classrooms, earn six trophies and solve 36 puzzles at the fair.{' '}
              {'StudioOfflineAssets' in globalThis
                ? 'This copy keeps its own progress in this browser when storage is available.'
                : 'The local course service saves your place. Resume with the same browser and address.'}
            </p>
            <p>
              Studio Pixel and Caveat Bold. Caveat is licensed under the SIL Open Font License 1.1.
            </p>
            <div className="row">
              <button type="button" className="raised" onClick={onClose}>
                OK
              </button>
            </div>
          </>
        ) : null}

        {dialog?.kind === 'award' ? (
          <>
            <PrizeArt index={dialog.prize.index} />
            <p>
              {progress.earnedPrizeIds.includes(dialog.prize.prizeId)
                ? `Earned! ${dialog.prize.description}`
                : dialog.prize.description}
            </p>
            {dialog.prize.requiredLessonIds.map((reqLessonId) => {
              const lesson = lessons.find((l) => l.lessonId === reqLessonId);
              if (!lesson) return null;
              const isDone = lesson.activityIds.every((id) => completedSet.has(id));
              return (
                <button
                  key={lesson.lessonId}
                  type="button"
                  className="raised pair-link"
                  data-action={`lesson-${lesson.lessonId}`}
                  onClick={() => {
                    onClose();
                    onOpenLesson(lesson.lessonId);
                  }}
                >
                  <img className="icon" src={iconUrl(isDone ? 'check' : lesson.icon)} alt="" />
                  <span>
                    {lesson.title} ({isDone ? 'Completed — review' : 'Open lesson'})
                  </span>
                </button>
              );
            })}
            <div className="row">
              <button type="button" className="raised" onClick={onClose}>
                OK
              </button>
            </div>
          </>
        ) : null}

        {dialog?.kind === 'trophyEarned' ? (
          <>
            <PrizeArt index={dialog.prize.index} />
            <p>
              <strong>{dialog.prize.name}</strong> • {dialog.reason}
            </p>
            <p>{dialog.prize.description}</p>
            <div className="row">
              <button
                type="button"
                className="raised"
                data-action="cabinet"
                onClick={() => {
                  onClose();
                  onOpenCabinet();
                }}
              >
                Trophies
              </button>
              <button type="button" className="raised" data-action="dismiss" onClick={onClose}>
                Keep going
              </button>
            </div>
          </>
        ) : null}

        {dialog?.kind === 'reset' ? (
          <>
            <p>Clear this learner’s lesson progress, trophies, and all Puzzle Fair moves, stars and tickets?</p>
            <div className="row">
              <button type="button" className="raised" data-action="dismiss" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="raised"
                data-action="clear"
                onClick={() => {
                  onClose();
                  onConfirmReset();
                }}
              >
                Reset
              </button>
            </div>
          </>
        ) : null}

        {dialog?.kind === 'finish' ? (
          <>
            <img
              className="icon"
              src={iconUrl(dialog.completedCount >= dialog.totalLessons ? 'medal' : 'book')}
              alt=""
            />
            {dialog.completedCount >= dialog.totalLessons ? (
              <p>Every lesson is complete. All six trophies are yours!</p>
            ) : (
              <p>
                You solved {dialog.completedCount} of {dialog.totalLessons}.{' '}
                {dialog.nextLesson ? `Next up is ${dialog.nextLesson.title}.` : ''}
              </p>
            )}
            <div className="row">
              {dialog.nextLesson ? (
                <button
                  type="button"
                  className="raised"
                  onClick={() => {
                    onClose();
                    onOpenLesson(dialog.nextLesson!.lessonId);
                  }}
                >
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  className="raised"
                  onClick={() => {
                    onClose();
                    onOpenCabinet();
                  }}
                >
                  Trophies
                </button>
              )}
              <button
                type="button"
                className="raised"
                onClick={() => {
                  onClose();
                  onOpenBook();
                }}
              >
                Lessons
              </button>
            </div>
          </>
        ) : null}

        {dialog?.kind === 'closeNotice' ? (
          <>
            <p>
              {dialog.storageAvailable
                ? 'Your progress is saved for your next visit. You can close this tab whenever you like.'
                : 'Browser storage is unavailable. You can keep playing while this tab stays open.'}
            </p>
            <div className="row">
              <button type="button" className="raised" onClick={onClose}>
                OK
              </button>
            </div>
          </>
        ) : null}
      </div>
    </dialog>
  );
}
