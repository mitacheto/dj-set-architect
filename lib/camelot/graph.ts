import type { CamelotEdge, CamelotKey, TransitionInfo } from './types';
import { TransitionType } from './types';
import { ALL_CAMELOT_KEYS, parseCamelot, toCamelot, wrapNumber } from './utils';

const TRANSITION_DESCRIPTIONS: Record<TransitionType, string> = {
  [TransitionType.SAME_KEY]: 'Same key — perfect harmonic match',
  [TransitionType.ADJACENT_PLUS_1]: 'One step up on the Camelot wheel',
  [TransitionType.ADJACENT_MINUS_1]: 'One step down on the Camelot wheel',
  [TransitionType.RELATIVE_MAJOR_MINOR]:
    'Relative major/minor — same number, switch A↔B',
  [TransitionType.DIAGONAL_DOMINANT]: 'Diagonal dominant — subtle energy shift',
  [TransitionType.ENERGY_BOOST_2]: 'Energy boost — two steps up on the wheel',
  [TransitionType.PARALLEL_KEY]:
    'Parallel key — same root, switch major/minor',
  [TransitionType.SEMITONE_UP]:
    'Semitone up — dramatic key change (+1 semitone)',
  [TransitionType.EXPERIMENTAL]:
    'Experimental — high-risk transition, use with care',
};

const TRANSITION_WEIGHTS: Record<TransitionType, number> = {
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

function makeEdge(
  from: CamelotKey,
  to: CamelotKey,
  type: TransitionType,
): CamelotEdge {
  return { from, to, type, weight: TRANSITION_WEIGHTS[type] };
}

/**
 * Build the full adjacency list for the 24-node Camelot graph.
 *
 * Transition rules:
 * - SAME_KEY: nA→nA, nB→nB (weight 0)
 * - ADJACENT_PLUS_1: n→(n+1), same letter (weight 1)
 * - ADJACENT_MINUS_1: n→(n-1), same letter (weight 1)
 * - RELATIVE_MAJOR_MINOR: nA↔nB (weight 1)
 * - DIAGONAL_DOMINANT (asymmetric, weight 2):
 *     nB → (n+1)A  ✓   (e.g., 4B → 5A)
 *     nA → (n-1)B  ✓   (e.g., 5A → 4B)
 *     nB → (n-1)A  ✗   NOT valid
 *     nA → (n+1)B  ✗   NOT valid
 * - ENERGY_BOOST_2: n→(n+2), same letter (weight 3)
 * - PARALLEL_KEY: nA→(n+3)B, nB→(n-3)A (weight 5)
 *   +3 positions across rings = same root note, different mode (e.g., 8A/Am → 11B/A major).
 *   The +3 offset works because the wheel is ordered by fifths: relative major is +0 across
 *   rings (3 semitones), parallel major is +7 semitones from there, which is +3 fifths.
 * - SEMITONE_UP: n→(n+7), same letter (weight 5)
 *   +7 positions on the fifths-ordered wheel = 7×7 = 49 = 1 semitone (mod 12).
 */
function buildAdjacencyList(): Map<CamelotKey, CamelotEdge[]> {
  const graph = new Map<CamelotKey, CamelotEdge[]>();

  for (const key of ALL_CAMELOT_KEYS) {
    const { number: n, letter } = parseCamelot(key);
    const edges: CamelotEdge[] = [];

    // SAME_KEY (self-loop, weight 0)
    edges.push(makeEdge(key, key, TransitionType.SAME_KEY));

    // ADJACENT +1 and -1 (same letter)
    edges.push(
      makeEdge(key, toCamelot(n + 1, letter), TransitionType.ADJACENT_PLUS_1),
    );
    edges.push(
      makeEdge(key, toCamelot(n - 1, letter), TransitionType.ADJACENT_MINUS_1),
    );

    // RELATIVE MAJOR/MINOR (same number, switch letter)
    const otherLetter = letter === 'A' ? 'B' : 'A';
    edges.push(
      makeEdge(
        key,
        toCamelot(n, otherLetter),
        TransitionType.RELATIVE_MAJOR_MINOR,
      ),
    );

    // DIAGONAL DOMINANT (asymmetric!)
    // nB → (n+1)A is valid
    // nA → (n-1)B is valid
    if (letter === 'B') {
      edges.push(
        makeEdge(key, toCamelot(n + 1, 'A'), TransitionType.DIAGONAL_DOMINANT),
      );
    } else {
      // letter === 'A'
      edges.push(
        makeEdge(key, toCamelot(n - 1, 'B'), TransitionType.DIAGONAL_DOMINANT),
      );
    }

    // ENERGY BOOST +2 (same letter)
    edges.push(
      makeEdge(key, toCamelot(n + 2, letter), TransitionType.ENERGY_BOOST_2),
    );

    // PARALLEL KEY: same root note, different mode
    // nA → (n+3)B  (e.g., 8A/Am → 11B/A major)
    // nB → (n-3)A  (e.g., 11B/A major → 8A/Am)
    if (letter === 'A') {
      edges.push(
        makeEdge(key, toCamelot(n + 3, 'B'), TransitionType.PARALLEL_KEY),
      );
    } else {
      edges.push(
        makeEdge(key, toCamelot(n - 3, 'A'), TransitionType.PARALLEL_KEY),
      );
    }

    // SEMITONE UP: +7 positions on wheel, same letter
    edges.push(
      makeEdge(key, toCamelot(n + 7, letter), TransitionType.SEMITONE_UP),
    );

    graph.set(key, edges);
  }

  return graph;
}

/** The pre-built Camelot graph adjacency list. */
const CAMELOT_GRAPH = buildAdjacencyList();

/**
 * Get all compatible keys from a given Camelot key, with transition info.
 */
export function getCompatibleKeys(from: CamelotKey): CamelotEdge[] {
  return CAMELOT_GRAPH.get(from) ?? [];
}

/**
 * Get transition info between two specific keys.
 * Returns null if no direct transition exists (i.e., it would be EXPERIMENTAL).
 */
export function getTransition(
  from: CamelotKey,
  to: CamelotKey,
): TransitionInfo | null {
  const edges = CAMELOT_GRAPH.get(from);
  if (!edges) return null;

  const edge = edges.find((e) => e.to === to);
  if (!edge) {
    // Any key-to-key transition not in the graph is EXPERIMENTAL
    return {
      from,
      to,
      type: TransitionType.EXPERIMENTAL,
      weight: TRANSITION_WEIGHTS[TransitionType.EXPERIMENTAL],
      description: TRANSITION_DESCRIPTIONS[TransitionType.EXPERIMENTAL],
    };
  }

  return {
    ...edge,
    description: TRANSITION_DESCRIPTIONS[edge.type],
  };
}

/**
 * Find the best (lowest-weight) path between two keys using Dijkstra's algorithm.
 * Returns an array of TransitionInfo for each hop in the path.
 * Returns an empty array if from === to (no transitions needed).
 */
export function getBestPath(
  from: CamelotKey,
  to: CamelotKey,
): TransitionInfo[] {
  if (from === to) return [];

  const dist = new Map<CamelotKey, number>();
  const prev = new Map<CamelotKey, CamelotKey>();
  const visited = new Set<CamelotKey>();

  for (const key of ALL_CAMELOT_KEYS) {
    dist.set(key, Infinity);
  }
  dist.set(from, 0);

  while (true) {
    // Find unvisited node with smallest distance
    let current: CamelotKey | null = null;
    let currentDist = Infinity;

    for (const key of ALL_CAMELOT_KEYS) {
      if (!visited.has(key) && dist.get(key)! < currentDist) {
        current = key;
        currentDist = dist.get(key)!;
      }
    }

    if (current === null || current === to) break;

    visited.add(current);

    const edges = CAMELOT_GRAPH.get(current) ?? [];
    for (const edge of edges) {
      if (edge.type === TransitionType.SAME_KEY) continue; // Skip self-loops
      const newDist = currentDist + edge.weight;
      if (newDist < dist.get(edge.to)!) {
        dist.set(edge.to, newDist);
        prev.set(edge.to, current);
      }
    }
  }

  // Reconstruct path
  const path: TransitionInfo[] = [];
  let current: CamelotKey | undefined = to;

  while (current && prev.has(current)) {
    const previous: CamelotKey = prev.get(current)!;
    const transition = getTransition(previous, current)!;
    path.unshift(transition);
    current = previous;
  }

  return path;
}
