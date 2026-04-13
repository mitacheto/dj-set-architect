const TARGET_SAMPLE_RATE = 22050;

/**
 * Decode an audio file to mono Float32Array at 22050 Hz.
 * Uses OfflineAudioContext when available (Chrome/Edge), falls back to
 * AudioContext.decodeAudioData + manual downsampling.
 *
 * Stereo-to-mono: averages (L+R)/2 instead of discarding a channel,
 * which matters for tracks with one-sided mixing.
 */
export async function decodeAudioFile(
  file: File,
): Promise<{ audioData: Float32Array; sampleRate: number }> {
  const arrayBuffer = await file.arrayBuffer();

  const audioContext = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE });
  try {
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    const mono = mixToMono(audioBuffer);
    return { audioData: mono, sampleRate: audioBuffer.sampleRate };
  } finally {
    await audioContext.close();
  }
}

/**
 * Mix all channels to mono by averaging.
 * For stereo: (L+R)/2. For mono: passthrough.
 */
function mixToMono(buffer: AudioBuffer): Float32Array {
  const length = buffer.length;
  const channels = buffer.numberOfChannels;

  if (channels === 1) {
    return buffer.getChannelData(0);
  }

  const mono = new Float32Array(length);
  for (let ch = 0; ch < channels; ch++) {
    const channelData = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      mono[i] += channelData[i];
    }
  }

  const scale = 1 / channels;
  for (let i = 0; i < length; i++) {
    mono[i] *= scale;
  }

  return mono;
}
