import { renderDiagramFromSpec } from '../lib/diagrams.ts';
import type { DiagramSpec } from '../../shared/types.ts';
import styles from './GuidedFifthsBoard.module.css';

export interface GuidedTenthsBoardProps {
  introduction: string;
  figure: DiagramSpec;
  explanation: string;
  onContinueToPractice: () => void;
}

export function GuidedTenthsBoard({
  introduction,
  figure,
  explanation,
  onContinueToPractice,
}: GuidedTenthsBoardProps) {
  const rendered = renderDiagramFromSpec(figure);

  return (
    <div className={styles.board} data-testid="guided-tenths-board">
      <p className={styles.introNote}>{introduction}</p>
      {rendered.ok ? (
        <div
          className="figure long"
          aria-label={rendered.description}
          dangerouslySetInnerHTML={{ __html: rendered.svg }}
        />
      ) : (
        <p className={styles.introNote}>{rendered.error}</p>
      )}
      <p className={styles.readingPrompt}>{explanation}</p>
      <nav className={styles.nav} aria-label="Tenths introduction controls">
        <button
          type="button"
          className={`${styles.actionBtn} ${styles.primaryBtn}`}
          onClick={onContinueToPractice}
        >
          Try the question →
        </button>
      </nav>
    </div>
  );
}
