/**
 * micCapture.ts — Browser microphone capture at 16kHz PCM for Gemini Live API.
 * Uses Web Audio ScriptProcessor + silent gain node (prevents speaker feedback).
 */
import { computeRmsLevel, downsampleTo16k, float32ToInt16Base64 } from './pcmAudio';

export interface MicCaptureCallbacks {
  shouldTransmit: () => boolean;
  onPcmChunk: (base64Pcm16k: string) => void;
  onAudioLevel: (level: number) => void;
}

export interface MicCaptureController {
  stop: () => void;
}

export const startMicCapture = async (
  callbacks: MicCaptureCallbacks
): Promise<MicCaptureController> => {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
    },
  });

  const audioCtx = new AudioContext();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const source = audioCtx.createMediaStreamSource(stream);
  const processor = audioCtx.createScriptProcessor(4096, 1, 1);
  const silentGain = audioCtx.createGain();
  silentGain.gain.value = 0;

  processor.onaudioprocess = (event) => {
    const channelData = event.inputBuffer.getChannelData(0);
    if (!callbacks.shouldTransmit()) {
      callbacks.onAudioLevel(0);
      return;
    }
    const level = computeRmsLevel(channelData);
    callbacks.onAudioLevel(level);
    const downsampled = downsampleTo16k(channelData, audioCtx.sampleRate);
    const base64 = float32ToInt16Base64(downsampled);
    callbacks.onPcmChunk(base64);
  };

  source.connect(processor);
  processor.connect(silentGain);
  silentGain.connect(audioCtx.destination);

  return {
    stop: () => {
      try {
        processor.disconnect();
        source.disconnect();
        silentGain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      stream.getTracks().forEach((t) => t.stop());
      if (audioCtx.state !== 'closed') {
        void audioCtx.close();
      }
      callbacks.onAudioLevel(0);
    },
  };
};
