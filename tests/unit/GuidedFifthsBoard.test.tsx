import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GuidedFifthsBoard } from '../../src/components/GuidedFifthsBoard.tsx';
import { LessonScene } from '../../src/components/LessonScene.tsx';
import type { LessonPayload } from '../../shared/types.ts';

afterEach(() => {
  cleanup();
});

const FRACTIONS_LESSON: LessonPayload = {
  schemaVersion: 1,
  lessonId: 'fractions.equal-parts',
  revision: 1,
  lessonTitle: 'Fun with Fractions',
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
    hint: 'Count the equal parts first. Now count just the yellow ones.',
  },
  review: {
    summary: 'In 3/4, the denominator 4 names all equal parts.',
    nextLessonId: 'decimals.tenths',
    nextLessonTitle: 'Tenths',
  },
};

function popcount(n: number): number {
  let count = 0;
  let x = n;
  while (x > 0) {
    count += x & 1;
    x >>= 1;
  }
  return count;
}

describe('GuidedFifthsBoard regression suite', () => {
  it('exercises all 32 subsets of five pieces and enables checking on exactly 10 subsets including first + last', () => {
    render(<GuidedFifthsBoard />);

    // Introduce state: blank bar, one whole
    expect(screen.getByTestId('guided-prompt')).toHaveTextContent('This bar is one whole.');
    expect(screen.getByRole('group', { name: 'One whole' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Make 5 equal parts' }));

    const partButtons = Array.from({ length: 5 }, (_, i) =>
      screen.getByRole('button', { name: `Part ${i + 1} of 5` }),
    );
    const checkButton = screen.getByText('Check my bar').closest('button')!;

    const checkEnabledMasks: number[] = [];

    for (let mask = 0; mask < 32; mask += 1) {
      // Sync button states to bitmask
      for (let i = 0; i < 5; i += 1) {
        const wantPressed = Boolean(mask & (1 << i));
        const isPressed = partButtons[i].getAttribute('aria-pressed') === 'true';
        if (wantPressed !== isPressed) {
          fireEvent.click(partButtons[i]);
        }
      }

      const expectedCount = popcount(mask);
      expect(screen.getByRole('group')).toHaveAttribute(
        'aria-label',
        `${expectedCount} of 5 equal parts marked`,
      );
      expect(screen.getByText(`Numerator · ${expectedCount} marked`)).toBeInTheDocument();
      expect(screen.getByText('Denominator · 5 equal parts')).toBeInTheDocument();

      const isCheckHidden = checkButton.hasAttribute('hidden');
      if (expectedCount === 2) {
        expect(isCheckHidden).toBe(false);
        expect(screen.getByRole('button', { name: 'Check my bar' })).toBe(checkButton);
        checkEnabledMasks.push(mask);
      } else {
        expect(isCheckHidden).toBe(true);
      }
    }

    expect(checkEnabledMasks).toHaveLength(10);
    // First (bit 0) and last (bit 4) together = 0b10001 = 17
    expect(checkEnabledMasks).toContain(0b10001);
  });

  it('hides Check my bar when marking a 3rd piece and restores it when removing one', () => {
    render(<GuidedFifthsBoard />);
    fireEvent.click(screen.getByRole('button', { name: 'Make 5 equal parts' }));

    const p1 = screen.getByRole('button', { name: 'Part 1 of 5' });
    const p3 = screen.getByRole('button', { name: 'Part 3 of 5' });
    const p5 = screen.getByRole('button', { name: 'Part 5 of 5' });
    const checkBtn = screen.getByText('Check my bar').closest('button')!;

    fireEvent.click(p1);
    fireEvent.click(p5);
    expect(checkBtn).not.toHaveAttribute('hidden');
    expect(screen.getByTestId('guided-prompt')).toHaveTextContent(
      'Two fifths! You chose 2 of 5 equal parts.',
    );

    // Mark a 3rd piece -> Check action hides
    fireEvent.click(p3);
    expect(checkBtn).toHaveAttribute('hidden');
    expect(screen.getByTestId('guided-prompt')).toHaveTextContent(
      'Unmark some parts to make two fifths.',
    );

    // Unmark the 3rd piece -> Check action is restored
    fireEvent.click(p3);
    expect(checkBtn).not.toHaveAttribute('hidden');
  });

  it('supports keyboard activation, dispatches mathstudio:guided, and resets only the example', () => {
    const events: CustomEvent[] = [];
    const listener = (e: Event) => events.push(e as CustomEvent);
    document.addEventListener('mathstudio:guided', listener);

    render(<GuidedFifthsBoard />);

    const makeBtn = screen.getByRole('button', { name: 'Make 5 equal parts' });
    makeBtn.focus();
    // Native button activation via click triggered by Enter/Space in browser
    fireEvent.click(makeBtn);
    expect(screen.getByRole('button', { name: 'Part 1 of 5' })).toHaveFocus();

    const p1 = screen.getByRole('button', { name: 'Part 1 of 5' });
    const p5 = screen.getByRole('button', { name: 'Part 5 of 5' });
    fireEvent.click(p1);
    fireEvent.click(p5);

    const checkBtn = screen.getByRole('button', { name: 'Check my bar' });
    fireEvent.click(checkBtn);

    expect(events).toHaveLength(1);
    expect(events[0].detail).toEqual({
      lessonId: 'fractions.equal-parts',
      filled: 2,
      total: 5,
    });

    // Reset resets only the example back to blank whole without reloading page
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('group', { name: 'One whole' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Make 5 equal parts' })).toHaveFocus();

    document.removeEventListener('mathstudio:guided', listener);
  });

  it('advances once to practice on mathstudio:guided, focuses question heading, ignores duplicates, allows return from practice, and cleans up listener on unmount', () => {
    const onStageChange = vi.fn();
    const onSelectChoice = vi.fn();

    const { rerender, unmount } = render(
      <LessonScene
        lesson={FRACTIONS_LESSON}
        savedState={{
          lessonId: 'fractions.equal-parts',
          revision: 1,
          stage: 'explore',
          guidedBar: { split: true, total: 5, selectedIndices: [0, 4], checked: false },
          updatedAt: new Date().toISOString(),
        }}
        activePractice={FRACTIONS_LESSON.practice}
        attemptState={{ status: 'idle', selectedChoiceId: null }}
        hintOpen={false}
        saveStatus="saved"
        saveError={null}
        isCompleted={false}
        earnedPrizeNames={[]}
        onStageChange={onStageChange}
        onSelectChoice={onSelectChoice}
        onRetryAttempt={vi.fn()}
        onRetrySaveState={vi.fn()}
        onRequestHint={vi.fn()}
        onZoomDiagram={vi.fn()}
        onReplayLesson={vi.fn()}
        onRequestVariant={vi.fn()}
        onOpenLesson={vi.fn()}
        onOpenCabinet={vi.fn()}
      />,
    );

    // Check bar triggers mathstudio:guided -> advances once to practice, never awards credit
    fireEvent.click(screen.getByRole('button', { name: 'Check my bar' }));

    // Duplicate mathstudio:guided event is ignored
    document.dispatchEvent(
      new CustomEvent('mathstudio:guided', {
        detail: { lessonId: 'fractions.equal-parts', filled: 2, total: 5 },
      }),
    );

    const practiceCalls = onStageChange.mock.calls.filter((call) => call[0] === 'practice');
    expect(practiceCalls).toHaveLength(1);
    expect(onSelectChoice).not.toHaveBeenCalled();

    // Render Practice stage after transition -> question heading receives focus
    rerender(
      <LessonScene
        lesson={FRACTIONS_LESSON}
        savedState={{
          lessonId: 'fractions.equal-parts',
          revision: 1,
          stage: 'practice',
          guidedBar: { split: true, total: 5, selectedIndices: [0, 4], checked: true },
          updatedAt: new Date().toISOString(),
        }}
        activePractice={FRACTIONS_LESSON.practice}
        attemptState={{ status: 'idle', selectedChoiceId: null }}
        hintOpen={false}
        saveStatus="saved"
        saveError={null}
        isCompleted={false}
        earnedPrizeNames={[]}
        onStageChange={onStageChange}
        onSelectChoice={onSelectChoice}
        onRetryAttempt={vi.fn()}
        onRetrySaveState={vi.fn()}
        onRequestHint={vi.fn()}
        onZoomDiagram={vi.fn()}
        onReplayLesson={vi.fn()}
        onRequestVariant={vi.fn()}
        onOpenLesson={vi.fn()}
        onOpenCabinet={vi.fn()}
      />,
    );

    expect(screen.getByTestId('practice-question-heading')).toHaveFocus();

    // Return from practice
    fireEvent.click(screen.getByRole('button', { name: 'Guided fifths bar' }));
    expect(onStageChange).toHaveBeenLastCalledWith('explore');

    // Unmounting removes listener cleanly
    onStageChange.mockClear();
    unmount();
    document.dispatchEvent(
      new CustomEvent('mathstudio:guided', {
        detail: { lessonId: 'fractions.equal-parts', filled: 2, total: 5 },
      }),
    );
    expect(onStageChange).not.toHaveBeenCalled();
  });
});
