// Audio analysis worker using Essentia.js WebAssembly
// Dynamic imports used intentionally — top-level imports break bundling with Next.js workers.

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface AnalysisRequest {
  fileId: string;
  audioData: Float32Array;
  sampleRate: number;
}

export interface AnalysisResult {
  fileId: string;
  bpm?: number;
  keyStandard?: string;
  keyCamelot?: string;
  confidence?: number;
  error?: string;
}

let essentia: any = null;

async function initEssentia() {
  if (essentia) return;
  const { EssentiaWASM } = await import(
    // @ts-expect-error — no types for essentia.js dist files
    'essentia.js/dist/essentia-wasm.es.js'
  );
  const { default: Essentia } = await import(
    // @ts-expect-error — no types for essentia.js dist files
    'essentia.js/dist/essentia.js-core.es.js'
  );
  essentia = new Essentia(EssentiaWASM);
}

self.onmessage = async (e: MessageEvent<AnalysisRequest>) => {
  const { fileId, audioData, sampleRate } = e.data;
  let signal: any = null;

  try {
    await initEssentia();
    signal = essentia.arrayToVector(audioData);

    // PercivalBpmEstimator params (verified from source, line 2352):
    // (signal, frameSize, frameSizeOSS, hopSize, hopSizeOSS, maxBPM, minBPM, sampleRate)
    const bpmResult = essentia.PercivalBpmEstimator(
      signal,
      1024,
      2048,
      128,
      128,
      210,
      50,
      sampleRate,
    );

    // KeyExtractor params (verified from source, line 1635):
    // (audio, averageDetuningCorrection, frameSize, hopSize, hpcpSize,
    //  maxFrequency, maximumSpectralPeaks, minFrequency, pcpThreshold,
    //  profileType, sampleRate, spectralPeaksThreshold, tuningFrequency,
    //  weightType, windowType)
    const keyResult = essentia.KeyExtractor(
      signal,
      true,
      4096,
      4096,
      12,
      3500,
      60,
      25,
      0.2,
      'edma',
      sampleRate,
      0.0001,
      440,
      'cosine',
      'hann',
    );

    const keyStandard = `${keyResult.key} ${keyResult.scale}`;

    // Convert to Camelot notation
    // Import inline to avoid bundling lib code in worker at top level
    const { standardToCamelot } = await import('../lib/camelot/utils');
    let keyCamelot: string | undefined;
    try {
      keyCamelot = standardToCamelot(keyStandard);
    } catch {
      // Key not recognized — leave as undefined
    }

    const result: AnalysisResult = {
      fileId,
      bpm: Math.round(bpmResult.bpm * 10) / 10,
      keyStandard,
      keyCamelot,
      confidence: keyResult.strength,
    };

    self.postMessage(result);
  } catch (err) {
    const result: AnalysisResult = {
      fileId,
      error: err instanceof Error ? err.message : 'Analysis failed',
    };
    self.postMessage(result);
  } finally {
    // Free WASM-allocated VectorFloat to prevent memory leak
    if (signal) {
      try {
        signal.delete();
      } catch {
        // Already deleted or not a VectorFloat
      }
    }
  }
};
