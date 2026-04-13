export type CamelotNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type CamelotLetter = 'A' | 'B';
export type CamelotKey =
  | '1A'
  | '2A'
  | '3A'
  | '4A'
  | '5A'
  | '6A'
  | '7A'
  | '8A'
  | '9A'
  | '10A'
  | '11A'
  | '12A'
  | '1B'
  | '2B'
  | '3B'
  | '4B'
  | '5B'
  | '6B'
  | '7B'
  | '8B'
  | '9B'
  | '10B'
  | '11B'
  | '12B';

export enum TransitionType {
  SAME_KEY = 'SAME_KEY',
  ADJACENT_PLUS_1 = 'ADJACENT_PLUS_1',
  ADJACENT_MINUS_1 = 'ADJACENT_MINUS_1',
  RELATIVE_MAJOR_MINOR = 'RELATIVE_MAJOR_MINOR',
  DIAGONAL_DOMINANT = 'DIAGONAL_DOMINANT',
  ENERGY_BOOST_2 = 'ENERGY_BOOST_2',
  PARALLEL_KEY = 'PARALLEL_KEY',
  SEMITONE_UP = 'SEMITONE_UP',
  EXPERIMENTAL = 'EXPERIMENTAL',
}

export interface CamelotEdge {
  from: CamelotKey;
  to: CamelotKey;
  type: TransitionType;
  weight: number;
}

export interface TransitionInfo {
  from: CamelotKey;
  to: CamelotKey;
  type: TransitionType;
  weight: number;
  description: string;
}
