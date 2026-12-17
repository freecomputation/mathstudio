import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { targetToss as game } from '../../src/fair/TargetToss.tsx';

afterEach(cleanup);

const paths = [
  [0, 4, 1],                // 3 + 5
  [1, 5, 0],                // 13 − 4
  [0, 5, 1, 4, 2],          // 6 − 3 + 5
  [1, 5, 0, 5, 2],          // 12 − 8 − 3
  [0, 6, 1],                // 5 × 8
  [1, 4, 0, 6, 2],          // (6 + 4) × 3
  [2, 6, 1, 5, 0],          // 5 × 9 − 2
  [1, 7, 0],                // 20 ÷ 4
  [2, 4, 1, 7, 0],          // (11 + 7) ÷ 3
  [2, 7, 0, 6, 3, 4, 1],    // 15 ÷ 3 × 4 + 8
  [0, 4, 2, 6, 3, 7, 1],    // (2 + 11) × 15 ÷ 5
  [3, 5, 1, 6, 2, 7, 0],    // (15 − 7) × 12 ÷ 3
];

describe('Target Toss', () => {
  paths.forEach((path, level) => {
    it(`round ${level + 1} restores every legal prefix and accepts the full score`, () => {
      expect(game.valid(level, [])).toBe(true);
      expect(game.describe(level).task.length).toBeLessThanOrEqual(85);
      for (let i = 0; i <= path.length; i++) {
        const moves = path.slice(0, i);
        expect(game.valid(level, moves)).toBe(true);
        expect(game.solved(level, moves)).toBe(i === path.length);
        expect(game.hint(level, moves)).not.toMatch(/Undo/);
        expect(game.feedback(level, moves).length).toBeLessThanOrEqual(100);
      }
      expect(game.valid(level, [...path, 4])).toBe(false);
      expect(game.explain(level, path)).toContain(' = ');
    });
  });

  it('accepts alternate orders and waits until every tile has been used', () => {
    expect(game.solved(2, [2, 4, 0, 5, 1])).toBe(true);
    expect(game.solved(10, [2, 4, 0, 6, 3, 7, 1])).toBe(true);
    expect(game.solved(2, [1, 4, 2])).toBe(false);
    expect(game.feedback(2, [1, 4, 2])).toContain('1 tile left');
  });

  it('rejects malformed or impossible histories', () => {
    expect(game.valid(-1, [])).toBe(false);
    expect(game.valid(12, [])).toBe(false);
    for (const moves of [[0, 1], [0, 4, 0], [0, 6], [0, 7], [0, 5], [4], [2], [NaN], [1.5], Array(1)]) {
      expect(game.valid(0, moves)).toBe(false);
    }
    expect(game.valid(9, [2, 7, 1])).toBe(false); // 15 ÷ 8
    expect(game.valid(9, [2, 7, 0])).toBe(true); // 15 ÷ 3
    expect(game.solved(0, [0, 4, 0])).toBe(false);
  });

  it('suggests a recoverable prefix for a wrong choice or missed total', () => {
    expect(game.hint(1, [1, 4])).toContain('Undo once');
    expect(game.hint(1, [1, 4, 0])).toContain('Undo 2 times');
    expect(game.feedback(1, [1, 4, 0])).toContain('8 above');
    expect(game.explain(5, paths[5])).toBe('6 + 4 = 10. 10 × 3 = 30.');
  });

  it('allows keyboard input and disables illegal throws, spent tiles and locked moves', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const Board = game.Board;
    const view = (moves: number[], locked = false) =>
      <Board level={9} moves={moves} locked={locked} onChange={onChange} />;
    const { rerender } = render(view([]));
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith([0]);
    rerender(view([2]));
    await user.click(screen.getByRole('button', { name: 'Divide' }));
    expect(onChange).toHaveBeenLastCalledWith([2, 7]);
    rerender(view([2, 7]));
    const buttons = within(screen.getByRole('group', { name: 'Number tiles' })).getAllByRole('button');
    expect(buttons.map(b => b.hasAttribute('disabled'))).toEqual([false, true, true, true]);
    await user.click(buttons[0]);
    expect(onChange).toHaveBeenLastCalledWith([2, 7, 0]);
    rerender(view([2, 7, 0], true));
    screen.getAllByRole('button').forEach(b => expect(b).toBeDisabled());
  });
});
