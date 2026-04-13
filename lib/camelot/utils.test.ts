import { describe, expect, it } from 'vitest';
import type { CamelotKey } from './types';
import {
  ALL_CAMELOT_KEYS,
  camelotToStandard,
  parseCamelot,
  standardToCamelot,
  toCamelot,
  wrapNumber,
} from './utils';

describe('parseCamelot', () => {
  it('parses single-digit keys', () => {
    expect(parseCamelot('1A')).toEqual({ number: 1, letter: 'A' });
    expect(parseCamelot('9B')).toEqual({ number: 9, letter: 'B' });
  });

  it('parses double-digit keys', () => {
    expect(parseCamelot('10A')).toEqual({ number: 10, letter: 'A' });
    expect(parseCamelot('12B')).toEqual({ number: 12, letter: 'B' });
  });

  it('throws on invalid keys', () => {
    expect(() => parseCamelot('0A')).toThrow();
    expect(() => parseCamelot('13A')).toThrow();
    expect(() => parseCamelot('1C')).toThrow();
    expect(() => parseCamelot('AB')).toThrow();
    expect(() => parseCamelot('')).toThrow();
  });
});

describe('toCamelot', () => {
  it('creates keys from number and letter', () => {
    expect(toCamelot(1, 'A')).toBe('1A');
    expect(toCamelot(12, 'B')).toBe('12B');
  });

  it('wraps numbers outside 1-12 range', () => {
    expect(toCamelot(13, 'A')).toBe('1A');
    expect(toCamelot(0, 'A')).toBe('12A');
    expect(toCamelot(-1, 'B')).toBe('11B');
  });
});

describe('wrapNumber', () => {
  it('keeps 1-12 unchanged', () => {
    for (let i = 1; i <= 12; i++) {
      expect(wrapNumber(i)).toBe(i);
    }
  });

  it('wraps 13 → 1', () => {
    expect(wrapNumber(13)).toBe(1);
  });

  it('wraps 0 → 12', () => {
    expect(wrapNumber(0)).toBe(12);
  });

  it('wraps negative numbers', () => {
    expect(wrapNumber(-1)).toBe(11);
    expect(wrapNumber(-11)).toBe(1);
  });

  it('wraps large numbers', () => {
    expect(wrapNumber(24)).toBe(12);
    expect(wrapNumber(25)).toBe(1);
  });
});

describe('standardToCamelot', () => {
  it('converts standard minor keys', () => {
    expect(standardToCamelot('A minor')).toBe('8A');
    expect(standardToCamelot('C minor')).toBe('5A');
    expect(standardToCamelot('F# minor')).toBe('11A');
  });

  it('converts standard major keys', () => {
    expect(standardToCamelot('C major')).toBe('8B');
    expect(standardToCamelot('G major')).toBe('9B');
    expect(standardToCamelot('E major')).toBe('12B');
  });

  it('handles short form notation', () => {
    expect(standardToCamelot('Am')).toBe('8A');
    expect(standardToCamelot('C')).toBe('8B');
    expect(standardToCamelot('F#m')).toBe('11A');
    expect(standardToCamelot('Bb')).toBe('6B');
  });

  it('handles enharmonic equivalents', () => {
    expect(standardToCamelot('G# minor')).toBe('1A');
    expect(standardToCamelot('D# minor')).toBe('2A');
    expect(standardToCamelot('Gb major')).toBe('2B');
  });

  it('throws on unknown keys', () => {
    expect(() => standardToCamelot('X major')).toThrow();
    expect(() => standardToCamelot('H minor')).toThrow();
  });
});

describe('camelotToStandard', () => {
  it('converts all A keys to minor', () => {
    expect(camelotToStandard('8A')).toBe('A minor');
    expect(camelotToStandard('1A')).toBe('Ab minor');
  });

  it('converts all B keys to major', () => {
    expect(camelotToStandard('8B')).toBe('C major');
    expect(camelotToStandard('1B')).toBe('B major');
  });
});

describe('round-trip conversion', () => {
  it('standard → camelot → standard preserves all 24 keys', () => {
    for (const key of ALL_CAMELOT_KEYS) {
      const standard = camelotToStandard(key);
      const backToCamelot = standardToCamelot(standard);
      expect(backToCamelot).toBe(key);
    }
  });

  it('camelot → standard → camelot preserves all 24 keys', () => {
    const standardKeys = ALL_CAMELOT_KEYS.map((k) => camelotToStandard(k));
    for (let i = 0; i < standardKeys.length; i++) {
      const camelot = standardToCamelot(standardKeys[i]);
      expect(camelot).toBe(ALL_CAMELOT_KEYS[i]);
    }
  });
});

describe('ALL_CAMELOT_KEYS', () => {
  it('has exactly 24 keys', () => {
    expect(ALL_CAMELOT_KEYS).toHaveLength(24);
  });

  it('contains all expected keys', () => {
    const expected: CamelotKey[] = [];
    for (let n = 1; n <= 12; n++) {
      expected.push(`${n}A` as CamelotKey);
    }
    for (let n = 1; n <= 12; n++) {
      expected.push(`${n}B` as CamelotKey);
    }
    expect(ALL_CAMELOT_KEYS).toEqual(expected);
  });
});
