import { describe, expect, it } from 'vitest';
import type { CamelotKey } from './types';
import { TransitionType } from './types';
import { getBestPath, getCompatibleKeys, getTransition } from './graph';
import { ALL_CAMELOT_KEYS } from './utils';

describe('getCompatibleKeys', () => {
  it('returns edges for all 24 keys', () => {
    for (const key of ALL_CAMELOT_KEYS) {
      const edges = getCompatibleKeys(key);
      expect(edges.length).toBeGreaterThan(0);
      // Every key should have: same, +1, -1, relative, diagonal, energy_boost_2, parallel, semitone
      expect(edges).toHaveLength(8);
    }
  });

  it('returns correct neighbors for 8A (A minor)', () => {
    const edges = getCompatibleKeys('8A');
    const targets = edges.map((e) => ({ to: e.to, type: e.type }));

    expect(targets).toContainEqual({
      to: '8A',
      type: TransitionType.SAME_KEY,
    });
    expect(targets).toContainEqual({
      to: '9A',
      type: TransitionType.ADJACENT_PLUS_1,
    });
    expect(targets).toContainEqual({
      to: '7A',
      type: TransitionType.ADJACENT_MINUS_1,
    });
    expect(targets).toContainEqual({
      to: '8B',
      type: TransitionType.RELATIVE_MAJOR_MINOR,
    });
    // 8A → (8-1)B = 7B (diagonal dominant for A keys)
    expect(targets).toContainEqual({
      to: '7B',
      type: TransitionType.DIAGONAL_DOMINANT,
    });
    expect(targets).toContainEqual({
      to: '10A',
      type: TransitionType.ENERGY_BOOST_2,
    });
    // 8A → (8+3)B = 11B (parallel: A minor → A major)
    expect(targets).toContainEqual({
      to: '11B',
      type: TransitionType.PARALLEL_KEY,
    });
    // 8A → (8+7)A = 3A (semitone up)
    expect(targets).toContainEqual({
      to: '3A',
      type: TransitionType.SEMITONE_UP,
    });
  });

  it('returns correct neighbors for 4B (Ab major)', () => {
    const edges = getCompatibleKeys('4B');
    const targets = edges.map((e) => ({ to: e.to, type: e.type }));

    expect(targets).toContainEqual({
      to: '4B',
      type: TransitionType.SAME_KEY,
    });
    expect(targets).toContainEqual({
      to: '5B',
      type: TransitionType.ADJACENT_PLUS_1,
    });
    expect(targets).toContainEqual({
      to: '3B',
      type: TransitionType.ADJACENT_MINUS_1,
    });
    expect(targets).toContainEqual({
      to: '4A',
      type: TransitionType.RELATIVE_MAJOR_MINOR,
    });
    // 4B → (4+1)A = 5A (diagonal dominant for B keys)
    expect(targets).toContainEqual({
      to: '5A',
      type: TransitionType.DIAGONAL_DOMINANT,
    });
    expect(targets).toContainEqual({
      to: '6B',
      type: TransitionType.ENERGY_BOOST_2,
    });
    // 4B → (4-3)A = 1A (parallel: Ab major → Ab minor)
    expect(targets).toContainEqual({
      to: '1A',
      type: TransitionType.PARALLEL_KEY,
    });
    // 4B → (4+7)B = 11B (semitone up)
    expect(targets).toContainEqual({
      to: '11B',
      type: TransitionType.SEMITONE_UP,
    });
  });
});

describe('asymmetric diagonal transitions', () => {
  it('nB → (n+1)A is a valid diagonal dominant', () => {
    // Test several B → A+1 transitions
    const cases: [CamelotKey, CamelotKey][] = [
      ['1B', '2A'],
      ['4B', '5A'],
      ['11B', '12A'],
      ['12B', '1A'], // wraparound
    ];

    for (const [from, to] of cases) {
      const transition = getTransition(from, to);
      expect(transition).not.toBeNull();
      expect(transition!.type).toBe(TransitionType.DIAGONAL_DOMINANT);
      expect(transition!.weight).toBe(2);
    }
  });

  it('nA → (n-1)B is a valid diagonal dominant', () => {
    // Test several A → B-1 transitions
    const cases: [CamelotKey, CamelotKey][] = [
      ['2A', '1B'],
      ['5A', '4B'],
      ['12A', '11B'],
      ['1A', '12B'], // wraparound
    ];

    for (const [from, to] of cases) {
      const transition = getTransition(from, to);
      expect(transition).not.toBeNull();
      expect(transition!.type).toBe(TransitionType.DIAGONAL_DOMINANT);
      expect(transition!.weight).toBe(2);
    }
  });

  it('nB → (n-1)A is NOT a diagonal dominant (should be experimental)', () => {
    // These should NOT be in the graph as diagonal dominant
    const cases: [CamelotKey, CamelotKey][] = [
      ['2B', '1A'],
      ['5B', '4A'],
      ['12B', '11A'],
    ];

    for (const [from, to] of cases) {
      const transition = getTransition(from, to);
      expect(transition).not.toBeNull();
      expect(transition!.type).toBe(TransitionType.EXPERIMENTAL);
    }
  });

  it('nA → (n+1)B is NOT a diagonal dominant (should be experimental)', () => {
    // These should NOT be in the graph as diagonal dominant
    const cases: [CamelotKey, CamelotKey][] = [
      ['1A', '2B'],
      ['4A', '5B'],
      ['11A', '12B'],
    ];

    for (const [from, to] of cases) {
      const transition = getTransition(from, to);
      expect(transition).not.toBeNull();
      expect(transition!.type).toBe(TransitionType.EXPERIMENTAL);
    }
  });
});

describe('wraparound', () => {
  it('12A + 1 = 1A', () => {
    const transition = getTransition('12A', '1A');
    expect(transition).not.toBeNull();
    expect(transition!.type).toBe(TransitionType.ADJACENT_PLUS_1);
  });

  it('1A - 1 = 12A', () => {
    const transition = getTransition('1A', '12A');
    expect(transition).not.toBeNull();
    expect(transition!.type).toBe(TransitionType.ADJACENT_MINUS_1);
  });

  it('12B + 1 = 1B', () => {
    const transition = getTransition('12B', '1B');
    expect(transition).not.toBeNull();
    expect(transition!.type).toBe(TransitionType.ADJACENT_PLUS_1);
  });

  it('1B - 1 = 12B', () => {
    const transition = getTransition('1B', '12B');
    expect(transition).not.toBeNull();
    expect(transition!.type).toBe(TransitionType.ADJACENT_MINUS_1);
  });

  it('11A + 2 = 1A (energy boost wraparound)', () => {
    const transition = getTransition('11A', '1A');
    // 11A +1 = 12A (adjacent), but 11A +2 = 1A (energy boost)
    // Actually, 11A → 1A could match energy boost (+2)
    // Let's verify: edges from 11A include +2 → 1A
    const edges = getCompatibleKeys('11A');
    const energyBoost = edges.find(
      (e) => e.type === TransitionType.ENERGY_BOOST_2,
    );
    expect(energyBoost).toBeDefined();
    expect(energyBoost!.to).toBe('1A');
  });

  it('12B diagonal dominant wraps: 12B → 1A', () => {
    const transition = getTransition('12B', '1A');
    expect(transition).not.toBeNull();
    expect(transition!.type).toBe(TransitionType.DIAGONAL_DOMINANT);
  });

  it('1A diagonal dominant wraps: 1A → 12B', () => {
    const transition = getTransition('1A', '12B');
    expect(transition).not.toBeNull();
    expect(transition!.type).toBe(TransitionType.DIAGONAL_DOMINANT);
  });
});

describe('getTransition', () => {
  it('returns transition info for known transitions', () => {
    const transition = getTransition('8A', '9A');
    expect(transition).not.toBeNull();
    expect(transition!.type).toBe(TransitionType.ADJACENT_PLUS_1);
    expect(transition!.weight).toBe(1);
    expect(transition!.description).toBeTruthy();
  });

  it('returns EXPERIMENTAL for non-graph transitions', () => {
    const transition = getTransition('1A', '6B');
    expect(transition).not.toBeNull();
    expect(transition!.type).toBe(TransitionType.EXPERIMENTAL);
    expect(transition!.weight).toBe(8);
  });

  it('all transition weights match the specification', () => {
    const expectedWeights: Record<TransitionType, number> = {
      [TransitionType.SAME_KEY]: 0,
      [TransitionType.ADJACENT_PLUS_1]: 1,
      [TransitionType.ADJACENT_MINUS_1]: 1,
      [TransitionType.RELATIVE_MAJOR_MINOR]: 1,
      [TransitionType.DIAGONAL_DOMINANT]: 2,
      [TransitionType.ENERGY_BOOST_2]: 3,
      [TransitionType.PARALLEL_KEY]: 5,
      [TransitionType.SEMITONE_UP]: 5,
      [TransitionType.EXPERIMENTAL]: 8,
    };

    for (const key of ALL_CAMELOT_KEYS) {
      const edges = getCompatibleKeys(key);
      for (const edge of edges) {
        expect(edge.weight).toBe(expectedWeights[edge.type]);
      }
    }
  });
});

describe('parallel key transitions', () => {
  it('8A (Am) → 11B (A major) is parallel key', () => {
    const transition = getTransition('8A', '11B');
    expect(transition).not.toBeNull();
    expect(transition!.type).toBe(TransitionType.PARALLEL_KEY);
  });

  it('11B (A major) → 8A (Am) is parallel key', () => {
    const transition = getTransition('11B', '8A');
    expect(transition).not.toBeNull();
    expect(transition!.type).toBe(TransitionType.PARALLEL_KEY);
  });

  it('1A (Abm) → 4B (Ab major) is parallel key', () => {
    const transition = getTransition('1A', '4B');
    expect(transition).not.toBeNull();
    expect(transition!.type).toBe(TransitionType.PARALLEL_KEY);
  });

  it('4B (Ab major) → 1A (Abm) is parallel key', () => {
    const transition = getTransition('4B', '1A');
    expect(transition).not.toBeNull();
    expect(transition!.type).toBe(TransitionType.PARALLEL_KEY);
  });
});

describe('getBestPath', () => {
  it('returns empty array for same key', () => {
    expect(getBestPath('8A', '8A')).toEqual([]);
  });

  it('returns single hop for adjacent keys', () => {
    const path = getBestPath('8A', '9A');
    expect(path).toHaveLength(1);
    expect(path[0].from).toBe('8A');
    expect(path[0].to).toBe('9A');
    expect(path[0].type).toBe(TransitionType.ADJACENT_PLUS_1);
  });

  it('finds multi-hop path', () => {
    // 1A → 2A → 2B is a sensible path (cost 1+1=2)
    const path = getBestPath('1A', '2B');
    expect(path.length).toBeGreaterThanOrEqual(1);

    // Verify path is contiguous
    for (let i = 1; i < path.length; i++) {
      expect(path[i].from).toBe(path[i - 1].to);
    }

    // Verify endpoints
    expect(path[0].from).toBe('1A');
    expect(path[path.length - 1].to).toBe('2B');
  });

  it('path has monotonically valid transitions', () => {
    const path = getBestPath('1A', '7B');

    for (const step of path) {
      // Each step must be a known transition
      const transition = getTransition(step.from, step.to);
      expect(transition).not.toBeNull();
      expect(step.type).toBe(transition!.type);
    }
  });

  it('total weight matches sum of edge weights', () => {
    const path = getBestPath('1A', '7B');
    const totalWeight = path.reduce((sum, step) => sum + step.weight, 0);

    // Verify by summing individual edge weights
    let expectedTotal = 0;
    for (const step of path) {
      const transition = getTransition(step.from, step.to);
      expectedTotal += transition!.weight;
    }

    expect(totalWeight).toBe(expectedTotal);
  });

  it('finds optimal path for the user example: 1A → 1B via intermediate hops', () => {
    const path = getBestPath('1A', '1B');

    // The optimal path should be low cost
    const totalWeight = path.reduce((sum, step) => sum + step.weight, 0);
    // 1A → 1B relative is weight 1 (direct hop)
    expect(totalWeight).toBe(1);
    expect(path).toHaveLength(1);
  });

  it('produces contiguous paths for all key pairs', () => {
    // Spot check several paths
    const pairs: [CamelotKey, CamelotKey][] = [
      ['1A', '6B'],
      ['12B', '3A'],
      ['5A', '10B'],
    ];

    for (const [from, to] of pairs) {
      const path = getBestPath(from, to);
      expect(path.length).toBeGreaterThan(0);

      // Check contiguity
      expect(path[0].from).toBe(from);
      expect(path[path.length - 1].to).toBe(to);
      for (let i = 1; i < path.length; i++) {
        expect(path[i].from).toBe(path[i - 1].to);
      }
    }
  });
});

describe('adjacency list snapshot', () => {
  it('matches the expected full adjacency structure', () => {
    const snapshot: Record<
      string,
      { to: string; type: string; weight: number }[]
    > = {};

    for (const key of ALL_CAMELOT_KEYS) {
      const edges = getCompatibleKeys(key);
      snapshot[key] = edges.map((e) => ({
        to: e.to,
        type: e.type,
        weight: e.weight,
      }));
    }

    expect(snapshot).toMatchSnapshot();
  });
});
