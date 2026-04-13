'use client';

import { useEffect, useState, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Track } from '@/lib/db/schema';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { ALL_CAMELOT_KEYS } from '@/lib/camelot/utils';
import type { CamelotKey } from '@/lib/camelot/types';

type SortField = 'title' | 'artist' | 'bpm' | 'created_at';
type SortDir = 'asc' | 'desc';

const CAMELOT_KEY_COLORS: Record<string, string> = {
  '1': 'bg-rose-500/20 text-rose-300',
  '2': 'bg-orange-500/20 text-orange-300',
  '3': 'bg-amber-500/20 text-amber-300',
  '4': 'bg-yellow-500/20 text-yellow-300',
  '5': 'bg-lime-500/20 text-lime-300',
  '6': 'bg-green-500/20 text-green-300',
  '7': 'bg-emerald-500/20 text-emerald-300',
  '8': 'bg-teal-500/20 text-teal-300',
  '9': 'bg-cyan-500/20 text-cyan-300',
  '10': 'bg-sky-500/20 text-sky-300',
  '11': 'bg-blue-500/20 text-blue-300',
  '12': 'bg-violet-500/20 text-violet-300',
};

function getCamelotColor(key: string | null): string {
  if (!key) return 'bg-muted text-muted-foreground';
  const num = key.replace(/[AB]/, '');
  return CAMELOT_KEY_COLORS[num] || 'bg-muted text-muted-foreground';
}

export default function LibraryPage() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedKeys, setSelectedKeys] = useState<Set<CamelotKey>>(new Set());
  const [bpmRange, setBpmRange] = useState<[number, number]>([60, 200]);
  const [showPending, setShowPending] = useState(true);
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [selectedTrack, setSelectedTrack] = useState<Track | null>(null);

  useEffect(() => {
    async function loadTracks() {
      const supabase = createClient();
      const { data } = await supabase
        .from('tracks')
        .select('*')
        .order('created_at', { ascending: false });
      setTracks((data as Track[]) || []);
      setLoading(false);
    }
    loadTracks();
  }, []);

  const filteredTracks = useMemo(() => {
    let result = tracks;

    // Search filter
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.artist && t.artist.toLowerCase().includes(q)),
      );
    }

    // Camelot key filter
    if (selectedKeys.size > 0) {
      result = result.filter(
        (t) => t.keyCamelot && selectedKeys.has(t.keyCamelot as CamelotKey),
      );
    }

    // BPM range filter
    result = result.filter((t) => {
      if (!t.bpm) return showPending;
      return t.bpm >= bpmRange[0] && t.bpm <= bpmRange[1];
    });

    // Status filter
    if (!showPending) {
      result = result.filter(
        (t) => t.analysisStatus === 'done' || t.analysisStatus === 'failed',
      );
    }

    // Sort
    result = [...result].sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      switch (sortField) {
        case 'title':
          return dir * a.title.localeCompare(b.title);
        case 'artist':
          return dir * (a.artist || '').localeCompare(b.artist || '');
        case 'bpm':
          return dir * ((a.bpm || 0) - (b.bpm || 0));
        case 'created_at':
          return (
            dir *
            (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
          );
        default:
          return 0;
      }
    });

    return result;
  }, [tracks, search, selectedKeys, bpmRange, showPending, sortField, sortDir]);

  function toggleKey(key: CamelotKey) {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'bpm' ? 'asc' : 'desc');
    }
  }

  async function deleteTrack(id: string) {
    await fetch(`/api/tracks/${id}`, { method: 'DELETE' });
    setTracks((prev) => prev.filter((t) => t.id !== id));
    setSelectedTrack(null);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <p className="text-muted-foreground">Loading tracks...</p>
      </div>
    );
  }

  if (tracks.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">No tracks yet</h1>
        <p className="text-muted-foreground mt-2">
          Upload some tracks to get started with your library.
        </p>
        <a href="/library/upload">
          <Button className="mt-4">Upload Tracks</Button>
        </a>
      </div>
    );
  }

  const aKeys = ALL_CAMELOT_KEYS.filter((k) => k.endsWith('A'));
  const bKeys = ALL_CAMELOT_KEYS.filter((k) => k.endsWith('B'));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Track Library</h1>
        <a href="/library/upload">
          <Button size="sm">Upload</Button>
        </a>
      </div>

      {/* Filters */}
      <div className="mt-6 space-y-4">
        <Input
          placeholder="Search title or artist..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />

        {/* Camelot key selector */}
        <div className="space-y-2">
          <p className="text-muted-foreground text-xs font-medium">
            Filter by key ({selectedKeys.size} selected)
            {selectedKeys.size > 0 && (
              <button
                onClick={() => setSelectedKeys(new Set())}
                className="ml-2 underline"
              >
                clear
              </button>
            )}
          </p>
          <div className="flex flex-wrap gap-1">
            <span className="text-muted-foreground mr-1 self-center text-xs">
              B:
            </span>
            {bKeys.map((k) => (
              <button
                key={k}
                onClick={() => toggleKey(k)}
                className={`rounded px-1.5 py-0.5 text-xs font-medium transition-colors ${
                  selectedKeys.has(k)
                    ? getCamelotColor(k)
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            <span className="text-muted-foreground mr-1 self-center text-xs">
              A:
            </span>
            {aKeys.map((k) => (
              <button
                key={k}
                onClick={() => toggleKey(k)}
                className={`rounded px-1.5 py-0.5 text-xs font-medium transition-colors ${
                  selectedKeys.has(k)
                    ? getCamelotColor(k)
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        {/* BPM range */}
        <div className="flex items-center gap-4">
          <span className="text-muted-foreground text-xs">BPM:</span>
          <input
            type="range"
            min={60}
            max={200}
            value={bpmRange[0]}
            onChange={(e) =>
              setBpmRange([parseInt(e.target.value), bpmRange[1]])
            }
            className="w-24"
          />
          <span className="text-xs tabular-nums">
            {bpmRange[0]}–{bpmRange[1]}
          </span>
          <input
            type="range"
            min={60}
            max={200}
            value={bpmRange[1]}
            onChange={(e) =>
              setBpmRange([bpmRange[0], parseInt(e.target.value)])
            }
            className="w-24"
          />
          <label className="text-muted-foreground ml-4 flex items-center gap-1.5 text-xs">
            <input
              type="checkbox"
              checked={showPending}
              onChange={(e) => setShowPending(e.target.checked)}
            />
            Show pending/failed
          </label>
        </div>
      </div>

      {/* Track table */}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-muted-foreground border-b text-left text-xs">
              <SortHeader
                field="title"
                current={sortField}
                dir={sortDir}
                onClick={toggleSort}
              >
                Title
              </SortHeader>
              <SortHeader
                field="artist"
                current={sortField}
                dir={sortDir}
                onClick={toggleSort}
              >
                Artist
              </SortHeader>
              <SortHeader
                field="bpm"
                current={sortField}
                dir={sortDir}
                onClick={toggleSort}
              >
                BPM
              </SortHeader>
              <th className="px-3 py-2">Key</th>
              <th className="px-3 py-2">Status</th>
              <SortHeader
                field="created_at"
                current={sortField}
                dir={sortDir}
                onClick={toggleSort}
              >
                Added
              </SortHeader>
            </tr>
          </thead>
          <tbody>
            {filteredTracks.map((track) => (
              <tr
                key={track.id}
                className="border-border/50 hover:bg-muted/50 cursor-pointer border-b"
                onClick={() => setSelectedTrack(track)}
              >
                <td className="max-w-[200px] truncate px-3 py-2.5 font-medium">
                  {track.title}
                </td>
                <td className="text-muted-foreground max-w-[150px] truncate px-3 py-2.5">
                  {track.artist || '—'}
                </td>
                <td className="px-3 py-2.5 tabular-nums">
                  {track.bpm ? Math.round(track.bpm) : '—'}
                </td>
                <td className="px-3 py-2.5">
                  {track.keyCamelot ? (
                    <span
                      className={`rounded px-1.5 py-0.5 text-xs font-medium ${getCamelotColor(track.keyCamelot)}`}
                    >
                      {track.keyCamelot}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <StatusDot status={track.analysisStatus} />
                </td>
                <td className="text-muted-foreground px-3 py-2.5">
                  {new Date(track.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredTracks.length === 0 && (
          <p className="text-muted-foreground py-8 text-center text-sm">
            No tracks match your filters.
          </p>
        )}
      </div>

      <p className="text-muted-foreground mt-2 text-xs">
        {filteredTracks.length} of {tracks.length} tracks
      </p>

      {/* Detail drawer */}
      <Sheet
        open={!!selectedTrack}
        onOpenChange={(open) => !open && setSelectedTrack(null)}
      >
        <SheetContent>
          {selectedTrack && (
            <>
              <SheetHeader>
                <SheetTitle>{selectedTrack.title}</SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-3 text-sm">
                <Detail label="Artist" value={selectedTrack.artist} />
                <Detail label="Album" value={selectedTrack.album} />
                <Detail
                  label="BPM"
                  value={
                    selectedTrack.bpm
                      ? `${selectedTrack.bpm} (half: ${selectedTrack.bpmHalf}, double: ${selectedTrack.bpmDouble})`
                      : null
                  }
                />
                <Detail label="Camelot Key" value={selectedTrack.keyCamelot} />
                <Detail
                  label="Standard Key"
                  value={selectedTrack.keyStandard}
                />
                <Detail
                  label="Confidence"
                  value={
                    selectedTrack.analysisConfidence != null
                      ? `${(selectedTrack.analysisConfidence * 100).toFixed(1)}%`
                      : null
                  }
                />
                <Detail
                  label="Duration"
                  value={
                    selectedTrack.durationMs
                      ? formatDuration(selectedTrack.durationMs)
                      : null
                  }
                />
                <Detail
                  label="File Size"
                  value={
                    selectedTrack.fileSizeBytes
                      ? formatBytes(selectedTrack.fileSizeBytes)
                      : null
                  }
                />
                <Detail label="Format" value={selectedTrack.mimeType} />
                <Detail label="Status" value={selectedTrack.analysisStatus} />
                <Detail
                  label="Added"
                  value={new Date(selectedTrack.createdAt).toLocaleString()}
                />
              </div>
              <div className="mt-6">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => deleteTrack(selectedTrack.id)}
                >
                  Delete Track
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function SortHeader({
  field,
  current,
  dir,
  onClick,
  children,
}: {
  field: SortField;
  current: SortField;
  dir: SortDir;
  onClick: (f: SortField) => void;
  children: React.ReactNode;
}) {
  return (
    <th
      className="hover:text-foreground cursor-pointer px-3 py-2 select-none"
      onClick={() => onClick(field)}
    >
      {children}
      {current === field && (
        <span className="ml-1">{dir === 'asc' ? '↑' : '↓'}</span>
      )}
    </th>
  );
}

function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: 'bg-yellow-500',
    analyzing: 'bg-blue-500 animate-pulse',
    done: 'bg-green-500',
    failed: 'bg-red-500',
  };
  return (
    <span className="flex items-center gap-1.5">
      <span
        className={`inline-block h-2 w-2 rounded-full ${colors[status] || 'bg-muted'}`}
      />
      <span className="text-muted-foreground text-xs">{status}</span>
    </span>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{value || '—'}</span>
    </div>
  );
}

function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
