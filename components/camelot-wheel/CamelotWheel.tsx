'use client';

import { useState, useMemo, useCallback, useRef } from 'react';
import type { CamelotKey } from '@/lib/camelot/types';
import { TransitionType } from '@/lib/camelot/types';
import { getCompatibleKeys, getTransition } from '@/lib/camelot/graph';
import {
  ALL_CAMELOT_KEYS,
  camelotToStandard,
  parseCamelot,
} from '@/lib/camelot/utils';

const INNER_RADIUS = 80;
const OUTER_RADIUS_START = 85;
const OUTER_RADIUS_END = 140;
const INNER_RADIUS_START = 30;
const CENTER_X = 160;
const CENTER_Y = 160;
const VIEWBOX_SIZE = 320;
const GAP_ANGLE = 1.5;

const TRANSITION_COLORS: Record<
  TransitionType,
  { fill: string; label: string }
> = {
  [TransitionType.SAME_KEY]: {
    fill: 'var(--color-camelot-same)',
    label: 'Same key',
  },
  [TransitionType.ADJACENT_PLUS_1]: {
    fill: 'var(--color-camelot-adjacent)',
    label: 'Adjacent +1',
  },
  [TransitionType.ADJACENT_MINUS_1]: {
    fill: 'var(--color-camelot-adjacent)',
    label: 'Adjacent -1',
  },
  [TransitionType.RELATIVE_MAJOR_MINOR]: {
    fill: 'var(--color-camelot-relative)',
    label: 'Relative',
  },
  [TransitionType.DIAGONAL_DOMINANT]: {
    fill: 'var(--color-camelot-diagonal)',
    label: 'Diagonal',
  },
  [TransitionType.ENERGY_BOOST_2]: {
    fill: 'var(--color-camelot-energy)',
    label: 'Energy +2',
  },
  [TransitionType.PARALLEL_KEY]: {
    fill: 'var(--color-camelot-parallel)',
    label: 'Parallel',
  },
  [TransitionType.SEMITONE_UP]: {
    fill: 'var(--color-camelot-semitone)',
    label: 'Semitone up',
  },
  [TransitionType.EXPERIMENTAL]: {
    fill: 'var(--color-camelot-experimental)',
    label: 'Experimental',
  },
};

function polarToCartesian(
  cx: number,
  cy: number,
  r: number,
  angleDeg: number,
): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerStart.x} ${innerStart.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerEnd.x} ${innerEnd.y}`,
    'Z',
  ].join(' ');
}

function getSegmentAngles(index: number): { start: number; end: number } {
  const segmentSize = 360 / 12;
  const halfGap = GAP_ANGLE / 2;
  return {
    start: index * segmentSize + halfGap,
    end: (index + 1) * segmentSize - halfGap,
  };
}

function getLabelPosition(
  index: number,
  innerR: number,
  outerR: number,
): { x: number; y: number } {
  const { start, end } = getSegmentAngles(index);
  const midAngle = (start + end) / 2;
  const midR = (innerR + outerR) / 2;
  return polarToCartesian(CENTER_X, CENTER_Y, midR, midAngle);
}

interface CamelotWheelProps {
  onKeySelect?: (key: CamelotKey | null) => void;
  selectedKey?: CamelotKey | null;
  className?: string;
}

export function CamelotWheel({
  onKeySelect,
  selectedKey: controlledSelected,
  className,
}: CamelotWheelProps) {
  const [internalSelected, setInternalSelected] = useState<CamelotKey | null>(
    null,
  );
  const [hoveredKey, setHoveredKey] = useState<CamelotKey | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const svgRef = useRef<SVGSVGElement>(null);

  const selectedKey = controlledSelected ?? internalSelected;

  const handleSelect = useCallback(
    (key: CamelotKey) => {
      const newValue = key === selectedKey ? null : key;
      setInternalSelected(newValue);
      onKeySelect?.(newValue);
    },
    [selectedKey, onKeySelect],
  );

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    setTooltipPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  }, []);

  const highlightMap = useMemo(() => {
    if (!selectedKey) return new Map<CamelotKey, TransitionType>();
    const map = new Map<CamelotKey, TransitionType>();
    const edges = getCompatibleKeys(selectedKey);
    for (const edge of edges) {
      if (edge.type !== TransitionType.SAME_KEY) {
        map.set(edge.to, edge.type);
      }
    }
    return map;
  }, [selectedKey]);

  const tooltipText = useMemo(() => {
    if (!hoveredKey) return null;
    if (!selectedKey) {
      return `${hoveredKey} — ${camelotToStandard(hoveredKey)}`;
    }
    if (hoveredKey === selectedKey) {
      return `${hoveredKey} — ${camelotToStandard(hoveredKey)} (selected)`;
    }
    const transition = getTransition(selectedKey, hoveredKey);
    if (!transition) return null;
    const color = TRANSITION_COLORS[transition.type];
    return `${selectedKey} → ${hoveredKey}: ${color.label} (weight ${transition.weight})`;
  }, [hoveredKey, selectedKey]);

  const renderSegment = useCallback(
    (key: CamelotKey, isOuter: boolean) => {
      const { number } = parseCamelot(key);
      const index = number - 1;
      const { start, end } = getSegmentAngles(index);

      const innerR = isOuter ? OUTER_RADIUS_START : INNER_RADIUS_START;
      const outerR = isOuter ? OUTER_RADIUS_END : INNER_RADIUS;

      const path = describeArc(CENTER_X, CENTER_Y, innerR, outerR, start, end);
      const labelPos = getLabelPosition(index, innerR, outerR);

      const isSelected = key === selectedKey;
      const transitionType = highlightMap.get(key);
      const isHighlighted = !!transitionType;

      let fillColor: string;
      let opacity = 1;
      let strokeColor = 'var(--color-border)';
      let strokeWidth = 0.5;

      if (isSelected) {
        fillColor = 'var(--color-camelot-same)';
        strokeColor = 'var(--color-foreground)';
        strokeWidth = 2;
      } else if (isHighlighted && selectedKey) {
        fillColor = TRANSITION_COLORS[transitionType].fill;
        strokeWidth = 1;
      } else if (selectedKey) {
        fillColor = 'var(--color-muted)';
        opacity = 0.3;
      } else {
        fillColor = isOuter
          ? 'var(--color-camelot-outer)'
          : 'var(--color-camelot-inner)';
      }

      return (
        <g
          key={key}
          className="cursor-pointer"
          onClick={() => handleSelect(key)}
          onMouseEnter={() => setHoveredKey(key)}
          onMouseLeave={() => setHoveredKey(null)}
          role="button"
          aria-label={`${key} - ${camelotToStandard(key)}`}
        >
          <path
            d={path}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
          />
          <text
            x={labelPos.x}
            y={labelPos.y}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-foreground pointer-events-none select-none"
            fontSize={isOuter ? 10 : 8}
            fontWeight={isSelected ? 700 : 500}
          >
            {key}
          </text>
        </g>
      );
    },
    [selectedKey, highlightMap, handleSelect],
  );

  const innerKeys = ALL_CAMELOT_KEYS.filter((k) => k.endsWith('A'));
  const outerKeys = ALL_CAMELOT_KEYS.filter((k) => k.endsWith('B'));

  return (
    <div className={className}>
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
          className="h-auto w-full max-w-[500px]"
          role="img"
          aria-label="Camelot wheel showing musical key compatibility"
          onMouseMove={handleMouseMove}
        >
          {outerKeys.map((key) => renderSegment(key, true))}
          {innerKeys.map((key) => renderSegment(key, false))}
        </svg>

        {hoveredKey && tooltipText && (
          <div
            className="bg-foreground text-background pointer-events-none absolute z-50 rounded-md px-3 py-1.5 text-xs whitespace-nowrap"
            style={{
              left: tooltipPos.x,
              top: tooltipPos.y - 36,
              transform: 'translateX(-50%)',
            }}
          >
            {tooltipText}
          </div>
        )}
      </div>

      {selectedKey && (
        <div className="text-muted-foreground mt-3 text-center text-sm">
          Selected:{' '}
          <span className="text-foreground font-semibold">{selectedKey}</span>
          {' — '}
          {camelotToStandard(selectedKey)}
        </div>
      )}

      {selectedKey && <Legend />}
    </div>
  );
}

function Legend() {
  const items = [
    { color: 'var(--color-camelot-adjacent)', label: 'Adjacent' },
    { color: 'var(--color-camelot-relative)', label: 'Relative' },
    { color: 'var(--color-camelot-diagonal)', label: 'Diagonal' },
    { color: 'var(--color-camelot-energy)', label: 'Energy +2' },
    { color: 'var(--color-camelot-parallel)', label: 'Parallel' },
    { color: 'var(--color-camelot-semitone)', label: 'Semitone' },
  ];

  return (
    <div className="text-muted-foreground mt-3 flex flex-wrap justify-center gap-3 text-xs">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-1">
          <div
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: item.color }}
          />
          {item.label}
        </div>
      ))}
    </div>
  );
}
