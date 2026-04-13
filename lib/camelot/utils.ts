import type { CamelotKey, CamelotLetter, CamelotNumber } from './types';

export function parseCamelot(key: string): {
  number: CamelotNumber;
  letter: CamelotLetter;
} {
  const match = key.match(/^(1[0-2]|[1-9])(A|B)$/);
  if (!match) {
    throw new Error(`Invalid Camelot key: "${key}"`);
  }
  return {
    number: parseInt(match[1], 10) as CamelotNumber,
    letter: match[2] as CamelotLetter,
  };
}

export function toCamelot(number: number, letter: CamelotLetter): CamelotKey {
  const wrapped = wrapNumber(number);
  return `${wrapped}${letter}` as CamelotKey;
}

/** Wrap a number to the 1–12 range (mod 12, 1-indexed). */
export function wrapNumber(n: number): CamelotNumber {
  return (((((n - 1) % 12) + 12) % 12) + 1) as CamelotNumber;
}

/**
 * Standard musical key name to Camelot key.
 * Accepts formats like "A minor", "C major", "Abm", "Db", "F#m", "G# minor".
 */
const STANDARD_TO_CAMELOT: Record<string, CamelotKey> = {
  // Minor keys (A side)
  'Ab minor': '1A',
  'Eb minor': '2A',
  'Bb minor': '3A',
  'F minor': '4A',
  'C minor': '5A',
  'G minor': '6A',
  'D minor': '7A',
  'A minor': '8A',
  'E minor': '9A',
  'B minor': '10A',
  'F# minor': '11A',
  'Db minor': '12A',
  // Major keys (B side)
  'B major': '1B',
  'F# major': '2B',
  'Db major': '3B',
  'Ab major': '4B',
  'Eb major': '5B',
  'Bb major': '6B',
  'F major': '7B',
  'C major': '8B',
  'G major': '9B',
  'D major': '10B',
  'A major': '11B',
  'E major': '12B',
};

// Also support enharmonic equivalents
const ENHARMONIC_MAP: Record<string, string> = {
  'G# minor': 'Ab minor',
  'D# minor': 'Eb minor',
  'A# minor': 'Bb minor',
  'C# minor': 'Db minor',
  'Gb major': 'F# major',
  'C# major': 'Db major',
  'G# major': 'Ab major',
  'D# major': 'Eb major',
  'A# major': 'Bb major',
  'Cb major': 'B major',
  'Fb major': 'E major',
};

// Short form aliases: "Am" → "A minor", "C" → "C major", "F#m" → "F# minor"
function normalizeKeyName(key: string): string {
  const trimmed = key.trim();

  // Already in "X major/minor" format
  if (trimmed.includes('major') || trimmed.includes('minor')) {
    return trimmed;
  }

  // Short form: ends with 'm' → minor, otherwise major
  if (trimmed.endsWith('m')) {
    const root = trimmed.slice(0, -1);
    return `${root} minor`;
  }

  return `${trimmed} major`;
}

export function standardToCamelot(key: string): CamelotKey {
  const normalized = normalizeKeyName(key);
  const direct = STANDARD_TO_CAMELOT[normalized];
  if (direct) return direct;

  const enharmonic = ENHARMONIC_MAP[normalized];
  if (enharmonic) {
    const result = STANDARD_TO_CAMELOT[enharmonic];
    if (result) return result;
  }

  throw new Error(`Unknown musical key: "${key}"`);
}

const CAMELOT_TO_STANDARD: Record<CamelotKey, string> = {
  '1A': 'Ab minor',
  '2A': 'Eb minor',
  '3A': 'Bb minor',
  '4A': 'F minor',
  '5A': 'C minor',
  '6A': 'G minor',
  '7A': 'D minor',
  '8A': 'A minor',
  '9A': 'E minor',
  '10A': 'B minor',
  '11A': 'F# minor',
  '12A': 'Db minor',
  '1B': 'B major',
  '2B': 'F# major',
  '3B': 'Db major',
  '4B': 'Ab major',
  '5B': 'Eb major',
  '6B': 'Bb major',
  '7B': 'F major',
  '8B': 'C major',
  '9B': 'G major',
  '10B': 'D major',
  '11B': 'A major',
  '12B': 'E major',
};

export function camelotToStandard(key: CamelotKey): string {
  return CAMELOT_TO_STANDARD[key];
}

export const ALL_CAMELOT_KEYS: CamelotKey[] = [
  '1A',
  '2A',
  '3A',
  '4A',
  '5A',
  '6A',
  '7A',
  '8A',
  '9A',
  '10A',
  '11A',
  '12A',
  '1B',
  '2B',
  '3B',
  '4B',
  '5B',
  '6B',
  '7B',
  '8B',
  '9B',
  '10B',
  '11B',
  '12B',
];
