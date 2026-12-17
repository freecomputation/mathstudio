import type { ComponentType } from 'react';

export interface FairBoardProps {
  level: number;
  moves: number[];
  onChange: (moves: number[]) => void;
  locked: boolean;
}

/** Each entry in moves records one reversible step on the board. */
export interface FairGame {
  Board: ComponentType<FairBoardProps>;
  describe(level: number): { name: string; task: string };
  valid(level: number, moves: number[]): boolean;
  solved(level: number, moves: number[]): boolean;
  hint(level: number, moves: number[]): string;
  feedback(level: number, moves: number[]): string;
  explain(level: number, moves: number[]): string;
}
