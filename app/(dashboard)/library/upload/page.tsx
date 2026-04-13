'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { decodeAudioFile } from '@/lib/audio/decode';
import { analyzeAudio } from '@/lib/audio/analyzer';
import { Button } from '@/components/ui/button';

const ACCEPTED_TYPES: Record<string, string[]> = {
  'audio/mpeg': ['.mp3'],
  'audio/mp4': ['.m4a', '.mp4'],
  'audio/wav': ['.wav'],
  'audio/flac': ['.flac'],
  'audio/aac': ['.aac'],
  'audio/ogg': ['.ogg'],
};

type FileStatus =
  | 'hashing'
  | 'duplicate'
  | 'uploading'
  | 'analyzing'
  | 'done'
  | 'failed';

interface UploadItem {
  file: File;
  id: string;
  status: FileStatus;
  title: string;
  artist: string;
  error?: string;
  trackId?: string;
  bpm?: number;
  keyCamelot?: string;
}

async function computeSHA256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function extractMetadata(
  file: File,
): Promise<{ title: string; artist: string; album: string }> {
  try {
    const mm = await import('music-metadata');
    const metadata = await mm.parseBlob(file);
    return {
      title: metadata.common.title || file.name.replace(/\.[^.]+$/, ''),
      artist: metadata.common.artist || '',
      album: metadata.common.album || '',
    };
  } catch {
    return {
      title: file.name.replace(/\.[^.]+$/, ''),
      artist: '',
      album: '',
    };
  }
}

export default function UploadPage() {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const router = useRouter();

  const updateItem = useCallback((id: string, updates: Partial<UploadItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    );
  }, []);

  async function processFile(item: UploadItem) {
    const supabase = createClient();

    try {
      // 1. Hash
      updateItem(item.id, { status: 'hashing' });
      const hash = await computeSHA256(item.file);

      // 2. Dedup check
      const checkRes = await fetch(
        `/api/tracks/check-hash?hash=${encodeURIComponent(hash)}`,
      );
      const checkData = await checkRes.json();
      if (checkData.exists) {
        updateItem(item.id, { status: 'duplicate', error: 'Already uploaded' });
        return;
      }

      // 3. Extract metadata
      const meta = await extractMetadata(item.file);
      updateItem(item.id, { title: meta.title, artist: meta.artist });

      // 4. Upload to storage
      updateItem(item.id, { status: 'uploading' });
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const filePath = `${user.id}/${hash}-${item.file.name}`;
      const { error: uploadError } = await supabase.storage
        .from('tracks')
        .upload(filePath, item.file, { contentType: item.file.type });

      if (uploadError) throw new Error(uploadError.message);

      // 5. Create track row
      const createRes = await fetch('/api/tracks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: meta.title,
          artist: meta.artist,
          album: meta.album,
          filePath,
          fileHash: hash,
          fileSizeBytes: item.file.size,
          mimeType: item.file.type,
        }),
      });

      if (!createRes.ok) throw new Error('Failed to create track record');
      const track = await createRes.json();
      updateItem(item.id, { trackId: track.id });

      // 6. Analyze
      updateItem(item.id, { status: 'analyzing' });
      const { audioData, sampleRate } = await decodeAudioFile(item.file);
      const result = await analyzeAudio(track.id, audioData, sampleRate);

      if (result.error) {
        // Mark as failed but keep the track
        await fetch(`/api/tracks/${track.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ analysisStatus: 'failed' }),
        });
        updateItem(item.id, { status: 'failed', error: result.error });
        return;
      }

      // 7. Update track with analysis results
      await fetch(`/api/tracks/${track.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bpm: result.bpm,
          keyCamelot: result.keyCamelot,
          keyStandard: result.keyStandard,
          analysisConfidence: result.confidence,
          analysisStatus: 'done',
        }),
      });

      updateItem(item.id, {
        status: 'done',
        bpm: result.bpm,
        keyCamelot: result.keyCamelot,
      });
    } catch (err) {
      updateItem(item.id, {
        status: 'failed',
        error: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  async function processAll(newItems: UploadItem[]) {
    setIsProcessing(true);
    // Process sequentially to avoid overwhelming the worker
    for (const item of newItems) {
      await processFile(item);
    }
    setIsProcessing(false);
  }

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const newItems: UploadItem[] = acceptedFiles.slice(0, 20).map((file) => ({
        file,
        id: crypto.randomUUID(),
        status: 'hashing' as const,
        title: file.name.replace(/\.[^.]+$/, ''),
        artist: '',
      }));
      setItems((prev) => [...prev, ...newItems]);
      processAll(newItems);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxFiles: 20,
    disabled: isProcessing,
  });

  async function retryItem(item: UploadItem) {
    updateItem(item.id, { status: 'hashing', error: undefined });
    await processFile(item);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold">Upload Tracks</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        Drag and drop audio files to upload and analyze.
      </p>

      <div
        {...getRootProps()}
        className={`mt-6 cursor-pointer rounded-lg border-2 border-dashed p-12 text-center transition-colors ${
          isDragActive
            ? 'border-primary bg-primary/5'
            : 'border-muted-foreground/25 hover:border-muted-foreground/50'
        } ${isProcessing ? 'pointer-events-none opacity-50' : ''}`}
      >
        <input {...getInputProps()} />
        {isDragActive ? (
          <p className="text-muted-foreground">Drop files here...</p>
        ) : (
          <div>
            <p className="text-muted-foreground">
              Drag & drop audio files here, or click to browse
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              MP3, WAV, FLAC, AAC, OGG, M4A — up to 50MB each, 20 at a time
            </p>
          </div>
        )}
      </div>

      {items.length > 0 && (
        <div className="mt-6 space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-lg border px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.title}</p>
                {item.artist && (
                  <p className="text-muted-foreground truncate text-xs">
                    {item.artist}
                  </p>
                )}
              </div>
              <div className="ml-4 flex items-center gap-3">
                {item.status === 'done' && (
                  <span className="text-muted-foreground text-xs">
                    {item.bpm && `${item.bpm} BPM`}
                    {item.bpm && item.keyCamelot && ' · '}
                    {item.keyCamelot}
                  </span>
                )}
                <StatusBadge status={item.status} error={item.error} />
                {item.status === 'failed' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => retryItem(item)}
                  >
                    Retry
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {items.length > 0 && !isProcessing && (
        <div className="mt-4 flex justify-end">
          <Button variant="outline" onClick={() => router.push('/library')}>
            Go to Library
          </Button>
        </div>
      )}
    </div>
  );
}

function StatusBadge({
  status,
  error,
}: {
  status: FileStatus;
  error?: string;
}) {
  const config: Record<FileStatus, { label: string; className: string }> = {
    hashing: {
      label: 'Checking...',
      className: 'bg-muted text-muted-foreground',
    },
    duplicate: {
      label: 'Duplicate',
      className: 'bg-muted text-muted-foreground',
    },
    uploading: { label: 'Uploading', className: 'bg-primary/10 text-primary' },
    analyzing: {
      label: 'Analyzing',
      className: 'bg-primary/10 text-primary',
    },
    done: { label: 'Done', className: 'bg-green-500/10 text-green-500' },
    failed: {
      label: 'Failed',
      className: 'bg-destructive/10 text-destructive',
    },
  };

  const c = config[status];
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${c.className}`}
      title={error}
    >
      {c.label}
    </span>
  );
}
