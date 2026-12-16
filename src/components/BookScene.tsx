import type { CSSProperties } from 'react';
import type { CatalogEntry, LearnerProgress } from '../../shared/types.ts';
import { iconUrl, manifest } from '../lib/manifest.ts';

export interface BookSceneProps {
  lessons: CatalogEntry[];
  progress: LearnerProgress;
  onSelectLesson: (lessonId: string) => void;
}

function pageStyle(pageIndex: 0 | 1): CSSProperties {
  const box = manifest.images.book.pages[pageIndex];
  const w = manifest.images.book.width;
  const h = manifest.images.book.height;
  return {
    ['--page-left' as string]: `${((box.x / w) * 100).toFixed(2)}%`,
    ['--page-top' as string]: `${((box.y / h) * 100).toFixed(2)}%`,
    ['--page-width' as string]: `${((box.width / w) * 100).toFixed(2)}%`,
    ['--page-height' as string]: `${((box.height / h) * 100).toFixed(2)}%`,
  };
}

export function BookScene({ lessons, progress, onSelectLesson }: BookSceneProps) {
  const completedSet = new Set(progress.completedActivityIds);
  const pages: Array<{ title: string; entries: CatalogEntry[]; right: boolean; style: CSSProperties }> = [
    {
      title: 'Foundations',
      entries: lessons.filter((l) => l.bookPage === 0),
      right: false,
      style: pageStyle(0),
    },
    {
      title: 'Explorations',
      entries: lessons.filter((l) => l.bookPage === 1),
      right: true,
      style: pageStyle(1),
    },
  ];

  return (
    <>
      {pages.map((page) => (
        <section
          key={page.title}
          className={`folio ${page.right ? 'right' : ''}`}
          style={page.style}
          aria-label={page.title}
        >
          <h1>{page.title}</h1>
          {page.entries.map((entry) => {
            const isCompleted = entry.activityIds.every((id) => completedSet.has(id));
            const saved = progress.lessons[entry.lessonId];
            const isInProgress = !isCompleted && Boolean(saved);
            return (
              <button
                key={entry.lessonId}
                type="button"
                data-action={`lesson-${entry.lessonId}`}
                data-lesson-id={entry.lessonId}
                aria-current={progress.activeLessonId===entry.lessonId?'step':undefined}
                onClick={() => onSelectLesson(entry.lessonId)}
              >
                <img className="icon" src={iconUrl(entry.icon)} alt="" />
                <span>{entry.title}</span>
                {isCompleted ? (
                  <span className="badge">
                    <img className="icon done" src={iconUrl('check')} alt="Completed" />
                  </span>
                ) : isInProgress ? (
                  <span className="badge"><img alt="Resume" className="icon" src={iconUrl('play')} /></span>
                ) : null}
              </button>
            );
          })}
        </section>
      ))}
    </>
  );
}
