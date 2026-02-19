
import { SamplePack, Slice, Project } from '../types';
import { audioEngine } from './AudioEngine';

const DEFAULT_SLICES: Slice[] = [
  { id: 's1', startMs: 0, endMs: 200, label: 'Kick' },
  { id: 's2', startMs: 200, endMs: 400, label: 'Hat' },
  { id: 's3', startMs: 400, endMs: 600, label: 'Snare' },
  { id: 's4', startMs: 600, endMs: 800, label: 'Perc' },
];

// Using reliable raw audio content from Tone.js and other open repos
export const SAMPLE_PACKS: SamplePack[] = [
  {
    id: 'pack-amen-01',
    name: 'Classic Break',
    genre: 'DnB',
    description: 'The most famous drum loop in history. Essential for Jungle and DnB.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1485686531765-ba63b0782941?w=800&q=80',
    // Reliable Amen Break URL
    wavUrl: 'https://raw.githubusercontent.com/Tonejs/audio/master/drum-samples/loops/amen.mp3',
    bpm: 170,
    slices: [...DEFAULT_SLICES]
  },
  {
    id: 'pack-house-01',
    name: 'House Grooves',
    genre: 'EDM',
    description: 'Four-on-the-floor rhythms with dusty hi-hats and deep kicks.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1574169208507-84376144848b?w=800&q=80',
    wavUrl: 'https://raw.githubusercontent.com/Tonejs/audio/master/drum-samples/loops/house.mp3',
    bpm: 124,
    slices: [...DEFAULT_SLICES]
  },
  {
    id: 'pack-industrial-01',
    name: 'Industrial Grit',
    genre: 'Phonk',
    description: 'Distorted, metallic textures for hard-hitting tracks.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=800&q=80',
    wavUrl: 'https://raw.githubusercontent.com/Tonejs/audio/master/drum-samples/loops/industrial.mp3',
    bpm: 140,
    slices: [...DEFAULT_SLICES]
  },
  {
    id: 'pack-hiphop-01',
    name: 'Boom Bap Kit',
    genre: 'HipHop',
    description: 'Swing heavy rhythms with that classic MPC feel.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1493225255756-d9584f8606e9?w=800&q=80',
    wavUrl: 'https://raw.githubusercontent.com/Tonejs/audio/master/drum-samples/loops/breakbeat.mp3',
    bpm: 90,
    slices: [...DEFAULT_SLICES]
  }
];

export const getPacksByGenre = (genre: string) => {
  if (genre === 'All') return SAMPLE_PACKS;
  return SAMPLE_PACKS.filter(p => p.genre === genre);
};

export const downloadPackAndCreateProject = async (
  pack: SamplePack, 
  onStatusChange: (status: string) => void
): Promise<Project> => {
  onStatusChange('Connecting...');
  
  try {
    const response = await fetch(pack.wavUrl);
    if (!response.ok) throw new Error('Network response was not ok');
    
    onStatusChange('Downloading...');
    const arrayBuffer = await response.arrayBuffer();

    onStatusChange('Analyzing...');
    const audioBuffer = await audioEngine.getContext().decodeAudioData(arrayBuffer.slice(0));
    
    // Auto-slice using engine to get real initial slices instead of mock
    const detectedSlices = audioEngine.detectSlices(audioBuffer, 0.1);

    onStatusChange('Creating Project...');
    const blob = new Blob([arrayBuffer], { type: 'audio/wav' });
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        const newProject: Project = {
            id: `pack-${pack.id}-${Date.now()}`,
            name: `${pack.name} Flip`,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            wavDataUrl: base64,
            bpm: pack.bpm,
            style: pack.genre,
            slices: detectedSlices,
            padMappings: new Array(16).fill(null).map((_, i) => (
              detectedSlices[i] 
                ? { sliceId: detectedSlices[i].id, pitch: 0, speed: 1.0, reverse: false, volume: 1.0 } 
                : null
            )),
            sequence: Array.from({ length: 16 }, () => new Array(16).fill(false)),
            fx: { 
              delay: pack.genre === 'EDM' ? 0.4 : 0.1, 
              reverb: pack.genre === 'DnB' ? 0.2 : 0.1,
              lowPass: 1.0 
            }
        };
        resolve(newProject);
      };
      reader.onerror = () => reject(new Error('Failed to process audio data'));
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    console.error("Pack download failed", e);
    throw e;
  }
};
