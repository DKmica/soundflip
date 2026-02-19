
import { Slice } from '../types';

export class AudioEngine {
  private ctx: AudioContext;
  private recorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private currentBuffer: AudioBuffer | null = null;

  // FX Nodes
  private inputNode: GainNode;
  private masterGain: GainNode;
  private lowPassNode: BiquadFilterNode;
  private delayNode: DelayNode;
  private delayFeedback: GainNode;
  private delayWet: GainNode;
  private reverbNode: ConvolverNode;
  private reverbWet: GainNode;

  constructor() {
    this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();

    // --- Audio Graph Setup ---
    
    // Master Output
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);

    // Master Filter (LowPass) - effectively the main bus
    this.lowPassNode = this.ctx.createBiquadFilter();
    this.lowPassNode.type = 'lowpass';
    this.lowPassNode.frequency.value = 20000;
    this.lowPassNode.Q.value = 1.0;
    this.lowPassNode.connect(this.masterGain);

    // Input Bus (Slices connect here by default)
    this.inputNode = this.ctx.createGain();
    this.inputNode.connect(this.lowPassNode);

    // Delay Send
    this.delayNode = this.ctx.createDelay(2.0);
    this.delayNode.delayTime.value = 0.375; // Default ~1/4 note at 120bpm approx
    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.value = 0.3; // 30% feedback
    this.delayWet = this.ctx.createGain();
    this.delayWet.gain.value = 0; // Controlled via UI

    this.inputNode.connect(this.delayNode);
    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayNode.connect(this.delayWet);
    this.delayWet.connect(this.lowPassNode); // Wet signal joins before filter

    // Reverb Send
    this.reverbNode = this.ctx.createConvolver();
    this.reverbWet = this.ctx.createGain();
    this.reverbWet.gain.value = 0; // Controlled via UI

    this.reverbNode.buffer = this.createImpulseResponse();
    this.inputNode.connect(this.reverbNode);
    this.reverbNode.connect(this.reverbWet);
    this.reverbWet.connect(this.lowPassNode);
  }

  // Generate a simple synthetic reverb impulse
  private createImpulseResponse() {
    const rate = this.ctx.sampleRate;
    const length = rate * 2.0; // 2 seconds tail
    const decay = 2.0;
    const impulse = this.ctx.createBuffer(2, length, rate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);
    for (let i = 0; i < length; i++) {
        // Simple noise decay
        const n = length - i;
        const envelope = Math.pow(1 - i / length, decay);
        left[i] = (Math.random() * 2 - 1) * envelope;
        right[i] = (Math.random() * 2 - 1) * envelope;
    }
    return impulse;
  }

  // Update Global FX Parameters
  setFx(fx: { delay: number, reverb: number, lowPass: number }) {
    const now = this.ctx.currentTime;
    
    // Delay Wet Amount (0.0 - 0.8)
    this.delayWet.gain.setTargetAtTime(fx.delay * 0.8, now, 0.05);
    
    // Reverb Wet Amount (0.0 - 1.0)
    this.reverbWet.gain.setTargetAtTime(fx.reverb, now, 0.05);

    // Low Pass Frequency (Logarithmic mapping)
    // Map 0.0-1.0 range to approx 100Hz-22000Hz
    const minFreq = 100;
    const maxFreq = 22000;
    // When lowPass is 1.0 (open), freq is max. When 0.0, freq is min.
    const frequency = minFreq * Math.pow(maxFreq / minFreq, fx.lowPass);
    this.lowPassNode.frequency.setTargetAtTime(frequency, now, 0.05);
  }

  async startRecording(): Promise<void> {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.recorder = new MediaRecorder(stream);
    this.audioChunks = [];
    
    this.recorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.audioChunks.push(e.data);
    };

    this.recorder.start();
  }

  async stopRecording(): Promise<{ blob: Blob; buffer: AudioBuffer }> {
    return new Promise((resolve) => {
      if (!this.recorder) return;
      
      this.recorder.onstop = async () => {
        const blob = new Blob(this.audioChunks, { type: 'audio/wav' });
        const arrayBuffer = await blob.arrayBuffer();
        const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
        this.currentBuffer = audioBuffer;
        resolve({ blob, buffer: audioBuffer });
      };
      
      this.recorder.stop();
      this.recorder.stream.getTracks().forEach(t => t.stop());
    });
  }

  detectSlices(buffer: AudioBuffer, threshold = 0.1, minGapMs = 150): Slice[] {
    const data = buffer.getChannelData(0);
    const sampleRate = buffer.sampleRate;
    const slices: Slice[] = [];
    
    const windowSize = Math.floor(sampleRate * 0.01); // 10ms window
    let lastSliceSample = -Infinity;

    for (let i = 0; i < data.length; i += windowSize) {
      let maxVal = 0;
      for (let j = 0; j < windowSize && (i + j) < data.length; j++) {
        maxVal = Math.max(maxVal, Math.abs(data[i + j]));
      }

      if (maxVal > threshold) {
        const currentMs = (i / sampleRate) * 1000;
        if (currentMs - (lastSliceSample / sampleRate * 1000) > minGapMs) {
          slices.push({
            id: `slice-${slices.length}-${Date.now()}`,
            startMs: currentMs,
            endMs: buffer.duration * 1000, // Temporarily set to end
            label: `Chop ${slices.length + 1}`,
            fadeInMs: 0,
            fadeOutMs: 0,
            gain: 1.0
          });
          
          if (slices.length > 1) {
            slices[slices.length - 2].endMs = currentMs;
          }
          lastSliceSample = i;
        }
      }
      if (slices.length >= 32) break; // Cap at 32 slices
    }

    // Ensure at least one slice if detection fails
    if (slices.length === 0) {
       slices.push({
        id: `slice-0-${Date.now()}`,
        startMs: 0,
        endMs: buffer.duration * 1000,
        label: 'Full Sample',
        fadeInMs: 0,
        fadeOutMs: 0,
        gain: 1.0
       });
    }

    return slices;
  }

  // Calculate normalization gain
  getNormalizationGain(buffer: AudioBuffer, startMs: number, endMs: number): number {
    const data = buffer.getChannelData(0);
    const startSample = Math.floor((startMs / 1000) * buffer.sampleRate);
    const endSample = Math.floor((endMs / 1000) * buffer.sampleRate);
    let maxVal = 0;
    
    for (let i = startSample; i < endSample; i++) {
      if (i >= data.length) break;
      maxVal = Math.max(maxVal, Math.abs(data[i]));
    }
    
    if (maxVal === 0) return 1.0;
    return 0.95 / maxVal; // Target -0.5dB peak
  }

  // Play a specific slice with config
  playSlice(buffer: AudioBuffer, slice: Slice, config: any = {}, destination: AudioNode | null = null) {
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    
    // Pitch/Rate
    const rate = config.speed || 1.0;
    const pitchFactor = Math.pow(2, (config.pitch || 0) / 12);
    source.playbackRate.value = rate * pitchFactor;

    // Gain and Fades
    const gainNode = this.ctx.createGain();
    const now = this.ctx.currentTime;
    
    // Combine config volume with slice gain
    const baseVolume = (config.volume ?? 1.0) * (slice.gain ?? 1.0);
    
    const start = slice.startMs / 1000;
    const duration = (slice.endMs - slice.startMs) / 1000;
    const playbackDuration = duration / source.playbackRate.value;

    // Apply Fade In
    if (slice.fadeInMs && slice.fadeInMs > 0) {
      const fadeInSec = slice.fadeInMs / 1000;
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(baseVolume, now + fadeInSec);
    } else {
      gainNode.gain.setValueAtTime(baseVolume, now);
    }

    // Apply Fade Out
    if (slice.fadeOutMs && slice.fadeOutMs > 0) {
      const fadeOutSec = slice.fadeOutMs / 1000;
      gainNode.gain.setValueAtTime(baseVolume, now + playbackDuration - fadeOutSec);
      gainNode.gain.linearRampToValueAtTime(0, now + playbackDuration);
    }

    source.connect(gainNode);
    // Connect to provided destination (for dry previews) or default to Main Input Bus (with FX)
    gainNode.connect(destination || this.inputNode);

    source.start(0, start, playbackDuration);
    return source;
  }

  base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }

  getContext() { return this.ctx; }
}

export const audioEngine = new AudioEngine();
