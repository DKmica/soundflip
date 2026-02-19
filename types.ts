
export interface Slice {
  id: string;
  startMs: number;
  endMs: number;
  label: string;
  fadeInMs?: number;
  fadeOutMs?: number;
  gain?: number;
}

export interface PadConfig {
  sliceId: string;
  pitch: number; // semitones -12 to 12
  speed: number; // 0.5 to 2.0
  reverse: boolean;
  volume: number; // 0 to 1
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  wavDataUrl: string; // Base64 or Blob URL
  bpm: number;
  style: string;
  slices: Slice[];
  padMappings: (PadConfig | null)[]; // 16 pads
  sequence: boolean[][]; // [step 0-15][pad 0-15]
  fx: {
    delay: number;
    reverb: number;
    lowPass: number;
  };
  isSynced?: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  tier: 'free' | 'pro';
}

export interface SamplePack {
  id: string;
  name: string;
  genre: string;
  description: string;
  thumbnailUrl: string;
  wavUrl: string;
  bpm: number;
  slices: Slice[];
}

export enum AppRoute {
  Splash = 'splash',
  Onboarding = 'onboarding',
  Home = 'home',
  Recording = 'recording',
  SliceEditor = 'slice-editor',
  PadPerformance = 'pad-performance',
  Library = 'library',
  Packs = 'packs',
  Profile = 'profile'
}
