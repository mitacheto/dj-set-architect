import type {
  AnalysisRequest,
  AnalysisResult,
} from '@/workers/audio-analysis.worker';

let worker: Worker | null = null;
const pending = new Map<
  string,
  { resolve: (r: AnalysisResult) => void; reject: (e: Error) => void }
>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(
      new URL('../../workers/audio-analysis.worker.ts', import.meta.url),
      { type: 'module' },
    );
    worker.onmessage = (e: MessageEvent<AnalysisResult>) => {
      const result = e.data;
      const p = pending.get(result.fileId);
      if (p) {
        pending.delete(result.fileId);
        p.resolve(result);
      }
    };
    worker.onerror = (e) => {
      // Reject all pending analyses on worker crash
      for (const [id, p] of pending) {
        p.reject(new Error(`Worker error: ${e.message}`));
        pending.delete(id);
      }
    };
  }
  return worker;
}

/**
 * Analyze a single audio file. Returns a promise that resolves when analysis is complete.
 * Files are processed sequentially by the worker (one at a time).
 */
export function analyzeAudio(
  fileId: string,
  audioData: Float32Array,
  sampleRate: number,
): Promise<AnalysisResult> {
  return new Promise((resolve, reject) => {
    pending.set(fileId, { resolve, reject });

    const w = getWorker();
    const message: AnalysisRequest = { fileId, audioData, sampleRate };

    // Transfer the ArrayBuffer (zero-copy) to the worker
    w.postMessage(message, [audioData.buffer]);
  });
}

export function terminateWorker() {
  if (worker) {
    worker.terminate();
    worker = null;
    for (const [, p] of pending) {
      p.reject(new Error('Worker terminated'));
    }
    pending.clear();
  }
}
