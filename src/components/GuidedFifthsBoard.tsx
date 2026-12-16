import { playCue } from '../lib/audio.ts';
import { useEffect, useRef, useState } from 'react';
import type { GuidedBarState } from '../../shared/types.ts';
import styles from './GuidedFifthsBoard.module.css';

export interface GuidedFifthsBoardProps {
  lessonId?: string;
  introduction?: string;
  value?: GuidedBarState;
  onChange?: (next: GuidedBarState) => void;
  onOpenPractice?: () => void;
}

const DEFAULT_STATE: GuidedBarState = {
  split: false,
  total: 5,
  selectedIndices: [],
  checked: false,
};

export function GuidedFifthsBoard({
  lessonId = 'fractions.equal-parts',
  introduction,
  value,
  onChange,
  onOpenPractice,
}: GuidedFifthsBoardProps) {
  const [internal, setInternal] = useState<GuidedBarState>(value ?? DEFAULT_STATE);
  const firstPartRef = useRef<HTMLButtonElement | null>(null);
  const splitBtnRef = useRef<HTMLButtonElement | null>(null);
  const practiceBtnRef = useRef<HTMLButtonElement | null>(null);
  const pendingFocusRef = useRef<'first-part' | 'split-btn' | 'practice-btn' | null>(null);

  const state = value ?? internal;
  const selectedSet = new Set(state.selectedIndices);
  const count = state.selectedIndices.length;

  useEffect(() => {
    if (value) {
      setInternal(value);
    }
  }, [value]);

  useEffect(() => {
    if (pendingFocusRef.current === 'first-part' && state.split) {
      firstPartRef.current?.focus();
      pendingFocusRef.current = null;
    } else if (pendingFocusRef.current === 'split-btn' && !state.split) {
      splitBtnRef.current?.focus();
      pendingFocusRef.current = null;
    } else if (pendingFocusRef.current === 'practice-btn' && state.checked) {
      practiceBtnRef.current?.focus();
      pendingFocusRef.current = null;
    }
  }, [state.split, state.checked]);

  const commit = (next: GuidedBarState) => {
    if (!value) {
      setInternal(next);
    }
    onChange?.(next);
  };

  const handleSplit = () => {
    playCue('split');
    pendingFocusRef.current = 'first-part';
    commit({
      split: true,
      total: 5,
      selectedIndices: [],
      checked: false,
    });
  };

  const handleTogglePart = (index: number) => {
    const nextSet = new Set(state.selectedIndices);
    playCue(nextSet.has(index) ? 'unmark' : 'mark', index);
    if (nextSet.has(index)) {
      nextSet.delete(index);
    } else {
      nextSet.add(index);
    }
    const nextIndices = Array.from(nextSet).sort((a, b) => a - b);
    commit({
      split: true,
      total: 5,
      selectedIndices: nextIndices,
      checked: false,
    });
  };

  const handleCheck = () => {
    if (!state.split || count !== 2) return;
    playCue('confirm');
    pendingFocusRef.current = 'practice-btn';
    commit({
      split: true,
      total: 5,
      selectedIndices: [...state.selectedIndices],
      checked: true,
    });
    document.dispatchEvent(
      new CustomEvent('mathstudio:guided', {
        detail: { lessonId, filled: 2, total: 5 },
      }),
    );
  };

  const handleReset = () => {
    playCue('erase');
    pendingFocusRef.current = 'split-btn';
    commit({
      split: false,
      total: 5,
      selectedIndices: [],
      checked: false,
    });
  };

  let promptText = 'This bar is one whole.';
  if (state.checked) {
    promptText = 'You made two fifths. Try the next picture.';
  } else if (state.split) {
    if (count === 2) {
      promptText = 'Two fifths! You chose 2 of 5 equal parts.';
    } else if (count > 2) {
      promptText = 'Unmark some parts to make two fifths.';
    } else {
      promptText = 'Mark any two parts of the bar.';
    }
  }

  return (
    <div className={styles.board} data-testid="guided-fifths-board">
      {!state.split && introduction ? (
        <p className={styles.introNote}>{introduction}</p>
      ) : null}

      <p className={styles.prompt} data-testid="guided-prompt">
        {promptText}
      </p>

      <div
        className={styles.bar}
        role="group"
        aria-label={state.split ? `${count} of 5 equal parts marked` : 'One whole'}
        data-testid="guided-bar"
      >
        {state.split
          ? Array.from({ length: 5 }, (_, index) => {
              const pressed = selectedSet.has(index);
              return (
                <button
                  key={index}
                  ref={index === 0 ? firstPartRef : undefined}
                  type="button"
                  className={styles.part}
                  aria-label={`Part ${index + 1} of 5`}
                  aria-pressed={pressed ? 'true' : 'false'}
                  onClick={() => handleTogglePart(index)}
                >
                  {pressed ? '✓' : ''}
                </button>
              );
            })
          : null}
      </div>

      <div className={styles.reading} role="status" aria-live="polite">
        {!state.split ? (
          <p className={styles.readingPrompt}>
            How can we share it equally among five friends?
          </p>
        ) : state.checked ? (
          <button
            ref={practiceBtnRef}
            type="button"
            className={`${styles.actionBtn} ${styles.practiceLinkBtn}`}
            onClick={() => onOpenPractice?.()}
          >
            Open the practice question →
          </button>
        ) : (
          <>
            <div className={styles.numbers} aria-label={`${count} over 5`}>
              <span className={styles.numerator}>{count}</span>
              <span>5</span>
            </div>
            <div className={styles.steps}>
              <span>Denominator · 5 equal parts</span>
              <span>Numerator · {count} marked</span>
            </div>
          </>
        )}
      </div>

      <nav className={styles.nav} aria-label="Guided bar controls">
        {!state.split ? (
          <button
            ref={splitBtnRef}
            type="button"
            className={`${styles.actionBtn} ${styles.primaryBtn}`}
            onClick={handleSplit}
          >
            Make 5 equal parts
          </button>
        ) : (
          <>
            <button
              type="button"
              className={`${styles.actionBtn} ${styles.primaryBtn}`}
              hidden={count !== 2 || state.checked}
              onClick={handleCheck}
            >
              Check my bar
            </button>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={handleReset}
            >
              Reset
            </button>
          </>
        )}
      </nav>
    </div>
  );
}
