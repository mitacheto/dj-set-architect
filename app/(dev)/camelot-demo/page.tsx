'use client';

import { useState } from 'react';
import type { CamelotKey } from '@/lib/camelot/types';
import { CamelotWheel } from '@/components/camelot-wheel';
import {
  getCompatibleKeys,
  getTransition,
  getBestPath,
} from '@/lib/camelot/graph';
import { camelotToStandard } from '@/lib/camelot/utils';

export default function CamelotDemoPage() {
  const [selectedKey, setSelectedKey] = useState<CamelotKey | null>(null);
  const [pathFrom, setPathFrom] = useState<CamelotKey>('1A');
  const [pathTo, setPathTo] = useState<CamelotKey>('7B');

  const path = getBestPath(pathFrom, pathTo);
  const compatibleKeys = selectedKey ? getCompatibleKeys(selectedKey) : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold">Camelot Wheel Demo</h1>
      <p className="text-muted-foreground mb-8 text-sm">
        Dev-only page for testing the Camelot wheel component in isolation.
      </p>

      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="mb-4 text-lg font-semibold">Interactive Wheel</h2>
          <CamelotWheel
            selectedKey={selectedKey}
            onKeySelect={setSelectedKey}
          />
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="mb-2 text-lg font-semibold">Compatible Keys</h2>
            {selectedKey ? (
              <div className="space-y-1 text-sm">
                {compatibleKeys
                  .filter((e) => e.type !== 'SAME_KEY')
                  .map((edge) => (
                    <div
                      key={`${edge.to}-${edge.type}`}
                      className="text-muted-foreground odd:bg-muted/50 flex justify-between rounded px-2 py-1"
                    >
                      <span>
                        {edge.to}{' '}
                        <span className="text-xs">
                          ({camelotToStandard(edge.to)})
                        </span>
                      </span>
                      <span className="text-xs">
                        {edge.type} w:{edge.weight}
                      </span>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">
                Click a key on the wheel to see compatible transitions.
              </p>
            )}
          </div>

          <div>
            <h2 className="mb-2 text-lg font-semibold">Pathfinding</h2>
            <div className="mb-3 flex gap-2 text-sm">
              <label className="flex items-center gap-1">
                From:
                <input
                  type="text"
                  value={pathFrom}
                  onChange={(e) =>
                    setPathFrom(e.target.value.toUpperCase() as CamelotKey)
                  }
                  className="bg-background w-16 rounded border px-2 py-1"
                />
              </label>
              <label className="flex items-center gap-1">
                To:
                <input
                  type="text"
                  value={pathTo}
                  onChange={(e) =>
                    setPathTo(e.target.value.toUpperCase() as CamelotKey)
                  }
                  className="bg-background w-16 rounded border px-2 py-1"
                />
              </label>
            </div>
            {path.length > 0 ? (
              <div className="space-y-1 text-sm">
                {path.map((step, i) => (
                  <div key={i} className="text-muted-foreground">
                    {step.from} → {step.to}{' '}
                    <span className="text-xs">
                      ({step.type}, w:{step.weight})
                    </span>
                  </div>
                ))}
                <div className="mt-2 font-medium">
                  Total weight: {path.reduce((s, p) => s + p.weight, 0)}
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">
                {pathFrom === pathTo
                  ? 'Same key — no path needed.'
                  : 'No path found.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
