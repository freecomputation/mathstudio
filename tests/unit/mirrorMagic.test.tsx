import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mirrorMagic as game } from '../../src/fair/MirrorMagic.tsx';

afterEach(cleanup);

describe('Mirror Magic', () => {
  it('accepts exactly the transformed lights and preserves them through undo', () => {
    // Expected outputs read from the two grids, in left-to-right, top-to-bottom order.
    const solutions = [
      ['.##', '..#', '...'],
      ['##.', '#..', '#..'],
      ['##..', '.##.', '..##', '..#.'],
      ['...#', '..#.', '###.', '#...'],
      ['...', '#.#', '##.'],
      ['...', '.##', '.#.'],
      ['..#.', '..#.', '####', '.##.'],
      ['..#.', '#.#.', '#..#', '.##.'],
      ['..#..', '#....', '.#.#.', '..###', '...##'],
      ['#.#.', '....', '##.#', '#..#'],
      ['.##..', '#.#..', '#.#.#', '#...#', '.###.'],
      ['##..#', '.#.#.', '..###', '.#.#.', '#....'],
    ];
    solutions.forEach((rows, level) => {
      const cells = [...rows.join('')];
      const answer = cells.flatMap((light, i) => light === '#' ? [i] : []);
      expect(game.valid(level, [])).toBe(true);
      expect(game.solved(level, [])).toBe(false);
      expect(game.solved(level, answer), game.describe(level).name).toBe(true);
      expect(game.solved(level, [...answer].reverse())).toBe(true);
      cells.forEach((_, i) => {
        const wrong = [...answer, i];
        expect(game.solved(level, wrong)).toBe(false);
        expect(game.solved(level, [...wrong, i])).toBe(true);
        expect(game.solved(level, wrong.slice(0, -1))).toBe(true);
      });
      expect(game.describe(level).task.length).toBeLessThanOrEqual(85);
      expect(game.explain(level, answer)).toMatch(/[A-E]\d moved to [A-E]\d/);
      expect(game.valid(level, [cells.length])).toBe(false);
    });
  });

  it('rejects invalid saves and gives a hint for the current mismatched square', () => {
    for (const bad of [-1, 1.5, 9, 100, NaN, Infinity]) {
      expect(game.valid(0, [bad])).toBe(false);
      expect(game.solved(0, [1, 2, 5, bad, bad])).toBe(false);
    }
    expect(game.valid(12, [])).toBe(false);
    expect(game.hint(0, [])).toContain('C1');
    expect(game.hint(0, [2])).toContain('B1 stays');
    expect(game.hint(0, [2, 0])).toContain('Switch off A1');
    expect(game.feedback(0, [1, 2])).toContain('row 2');
    expect(game.feedback(0, [1, 2, 5, 6])).toContain('Row 3');
  });

  it('supports arrow keys, reversible button presses and a locked completed board', () => {
    const onChange = vi.fn();
    const { rerender } = render(<game.Board level={0} moves={[1]} locked={false} onChange={onChange} />);
    const b1 = screen.getByRole('button', { name: 'B1' });
    expect(b1).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(b1);
    expect(onChange).toHaveBeenCalledWith([1, 1]);
    fireEvent.keyDown(b1, { key: 'ArrowDown' });
    expect(screen.getByRole('button', { name: 'B2' })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(screen.getByRole('button', { name: 'C2' })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(screen.getByRole('button', { name: 'C2' })).toHaveFocus();
    rerender(<game.Board level={0} moves={[1, 2, 5]} locked onChange={onChange} />);
    expect(b1).toBeDisabled();
    fireEvent.click(b1);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
