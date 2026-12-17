import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pieShop } from '../../src/fair/PieShop.tsx';

const wins = [
  [4, 4], [2, 4], [3, 6, 6], [2, 3, 6], [4, 4, 8], [2, 10, 10],
  [4, 6, 6], [4, 4, 4, 12], [4, 5, 10], [3, 4, 8], [4, 4, 8, 8, 5], [6, 6, 6, 6, 5, 10],
];
const { Board, valid, solved, hint, feedback, describe: describeOrder, explain } = pieShop;

afterEach(cleanup);

describe('Pie Shop', () => {
  it('accepts all twelve orders in either direction and supports every undo step', () => {
    wins.forEach((win, level) => {
      expect(describeOrder(level).name.length).toBeLessThanOrEqual(21);
      expect(describeOrder(level).task.length).toBeLessThanOrEqual(85);
      for (const direction of [win, [...win].reverse()]) {
        for (let i = 0; i <= win.length; i++) {
          const moves = direction.slice(0, i);
          expect(valid(level, moves)).toBe(true);
          expect(solved(level, moves)).toBe(i === win.length);
          expect(hint(level, moves).length).toBeLessThanOrEqual(100);
          expect(feedback(level, moves).length).toBeLessThanOrEqual(100);
        }
        expect(explain(level, direction)).toContain('=');
      }
    });
    expect(explain(0, [4, 4])).toContain('2/4 = 1/2');
    expect(explain(3, [3, 3, 6, 6])).toContain('6/6 = 1');
    expect(solved(3, [3, 3, 6, 6])).toBe(true);
  });

  it('never credits a correct amount with the wrong number of slices or missing flavors', () => {
    expect(solved(4, [2, 8])).toBe(false);
    expect(feedback(4, [2, 8])).toContain('exactly 3');
    expect(solved(8, [4, 10, 10, 10])).toBe(false);
    expect(feedback(8, [4, 10, 10, 10])).toContain('all three flavors');
    expect(feedback(0, [4, 4, 4])).toContain('1/4 too much');
    expect(hint(0, [4, 4, 4])).toContain('Undo once to get the exact order');
    expect(hint(0, [8, 4])).toContain('Undo 2 times. Then try 1/4');
    expect(hint(4, [2, 8])).toContain('Undo 2 times');
    expect(hint(0, [4])).toContain('1/4');
  });

  it('rejects invalid saved steps, unavailable slices and overfull plates', () => {
    for (const moves of [[0], [-1], [1.5], [7], [NaN], [8, 8], [4, 4, 4, 4], Array(9).fill(4)]) {
      expect(valid(0, moves)).toBe(false);
      expect(solved(0, moves)).toBe(false);
    }
    expect(valid(1, [2, 4, 4])).toBe(true);
    expect(valid(3, [3, 3, 2])).toBe(false);
    expect(valid(12, [])).toBe(false);
    expect(valid(-1, [4])).toBe(false);
  });

  it('serves by keyboard, shows stock, labels the amount and locks a solved order', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const view = render(<Board level={1} moves={[]} onChange={onChange} locked={false} />);
    const half = screen.getByRole('button', { name: 'Add 1/2 cherry slice, 1 left' });
    half.focus();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith([2]);
    view.rerender(<Board level={1} moves={[2]} onChange={onChange} locked={false} />);
    expect(half).toBeDisabled();
    expect(half).toHaveTextContent('Sold out');
    expect(screen.getByRole('status')).toHaveTextContent('On plate 1/2');
    await user.click(screen.getByRole('button', { name: /Add 1\/4/ }));
    expect(onChange).toHaveBeenLastCalledWith([2, 4]);
    view.rerender(<Board level={1} moves={[2, 4]} onChange={onChange} locked />);
    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
    expect(screen.getByRole('img')).toHaveAccessibleName(/1\/2, 1\/4/);
  });
});
