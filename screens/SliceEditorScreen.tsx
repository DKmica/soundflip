
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Project, Slice } from '../types';
import { audioEngine } from '../services/AudioEngine';
import { aiService } from '../services/AiService';

interface Props {
  project: Project;
  onSave: (p: Project) => void;
}

const SliceEditorScreen: React.FC<Props> = ({ project, onSave }) => {
  const [slices, setSlices] = useState<Slice[]>(project.slices);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [sensitivity, setSensitivity] = useState(0.1);
  const [editingSliceId, setEditingSliceId] = useState<string | null>(null);
  const [wavDataUrl, setWavDataUrl] = useState<string>(project.wavDataUrl);
  const [isProcessingAi, setIsProcessingAi] = useState(false);
  const [generatedSequence, setGeneratedSequence] = useState<boolean[][] | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(wavDataUrl);
        const arrayBuffer = await res.arrayBuffer();
        const buffer = await audioEngine.getContext().decodeAudioData(arrayBuffer);
        setAudioBuffer(buffer);
      } catch (e) {
        console.error("Failed to load audio", e);
      }
    };
    load();
  }, []); // Only load on mount, subsequent updates handled via file input

  const handleRecalculate = () => {
    if (!audioBuffer) return;
    const newSlices = audioEngine.detectSlices(audioBuffer, sensitivity);
    setSlices(newSlices);
    setEditingSliceId(null);
  };

  const handleAiMagic = async () => {
    if (!audioBuffer || !wavDataUrl) return;
    setIsProcessingAi(true);
    try {
        const durationMs = audioBuffer.duration * 1000;
        const result = await aiService.analyzeAndSequence(wavDataUrl, durationMs);
        
        setSlices(result.slices);
        setGeneratedSequence(result.sequence);
        setEditingSliceId(null);
        alert(`AI identified ${result.slices.length} hits and created a sequence!`);
    } catch (e) {
        console.error(e);
        alert("AI processing failed. Check your connection/API key.");
    } finally {
        setIsProcessingAi(false);
    }
  };

  const handlePlaySlice = (slice: Slice) => {
    if (!audioBuffer) return;
    // Play Dry (Direct to destination) for editing accuracy
    audioEngine.playSlice(audioBuffer, slice, {}, audioEngine.getContext().destination);
  };

  const handleFinish = () => {
    // Smart merge: Preserve pad settings (pitch, etc) if we are just updating slice definitions
    // or re-slicing linearly.
    const newPadMappings = new Array(16).fill(null).map((_, i) => {
      const slice = slices[i];
      if (!slice) return null;

      const existing = project.padMappings[i];
      // If we have existing mapping and slice ID matches (manual update), keep config
      // But if AI replaced slices, we usually reset config unless ID persisted (unlikely with AI)
      if (existing && existing.sliceId === slice.id) {
        return existing;
      }
      
      return { 
        sliceId: slice.id, 
        pitch: 0, 
        speed: 1.0, 
        reverse: false, 
        volume: 1.0 
      };
    });

    const updatedProject = {
      ...project,
      wavDataUrl, // Update the audio source
      slices,
      padMappings: newPadMappings,
      // If AI generated a sequence, use it. Otherwise keep existing.
      sequence: generatedSequence || project.sequence,
      updatedAt: Date.now()
    };
    onSave(updatedProject);
    navigate('/pad-performance');
  };

  const updateSlice = (id: string, updates: Partial<Slice>) => {
    setSlices(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  // --- Manual Slicing Actions ---

  const handleDeleteSlice = (id: string) => {
    setSlices(prev => prev.filter(s => s.id !== id));
    if (editingSliceId === id) setEditingSliceId(null);
  };

  const handleSplitSlice = (id: string) => {
    const sliceIndex = slices.findIndex(s => s.id === id);
    if (sliceIndex === -1) return;
    
    const slice = slices[sliceIndex];
    const duration = slice.endMs - slice.startMs;
    if (duration < 50) return; // Too small to split

    const midPoint = slice.startMs + (duration / 2);

    const sliceA: Slice = {
      ...slice,
      endMs: midPoint,
      label: `${slice.label} A`
    };

    const sliceB: Slice = {
      ...slice,
      id: `slice-${Date.now()}-split`,
      startMs: midPoint,
      label: `${slice.label} B`
    };

    const newSlices = [...slices];
    newSlices.splice(sliceIndex, 1, sliceA, sliceB);
    setSlices(newSlices);
    setEditingSliceId(sliceA.id);
  };

  const handleAddSlice = () => {
    if (!audioBuffer) return;
    const durationMs = audioBuffer.duration * 1000;
    // Add to center of track if no specific logic
    const newSlice: Slice = {
       id: `slice-${Date.now()}-manual`,
       startMs: durationMs * 0.25,
       endMs: durationMs * 0.75,
       label: `Manual ${slices.length + 1}`,
       fadeInMs: 0, 
       fadeOutMs: 0, 
       gain: 1.0
    };
    setSlices(prev => [...prev, newSlice]);
    setEditingSliceId(newSlice.id);
  };

  const handleReplaceAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      // 1. Decode Audio to buffer
      const arrayBuffer = await file.arrayBuffer();
      const buffer = await audioEngine.getContext().decodeAudioData(arrayBuffer);
      setAudioBuffer(buffer);

      // 2. Read as DataURL for storage
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        setWavDataUrl(result);
        
        // 3. Auto-slice new audio (default algo)
        const newSlices = audioEngine.detectSlices(buffer, sensitivity);
        setSlices(newSlices);
        setEditingSliceId(null);
        setGeneratedSequence(null); // Reset sequence if audio changes manually
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error("Import failed", err);
      alert("Could not load audio file. Please ensure it is a valid audio format.");
    }
  };

  const editingSlice = slices.find(s => s.id === editingSliceId);

  return (
    <div className="flex-1 flex flex-col bg-zinc-950 overflow-hidden relative">
      <div className="p-6 border-b border-zinc-900 flex items-center justify-between">
        <h2 className="text-xl font-bold">Review Slices</h2>
        <div className="flex gap-2">
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleReplaceAudio} 
                className="hidden" 
                accept="audio/*" 
            />
            
            {/* AI Magic Button */}
            <button
              onClick={handleAiMagic}
              disabled={isProcessingAi}
              className={`flex items-center gap-2 px-3 py-2 rounded-full text-xs font-bold transition-all shadow-lg ${
                isProcessingAi 
                  ? 'bg-purple-900/50 text-purple-200 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:scale-105 shadow-purple-900/30'
              }`}
            >
              {isProcessingAi ? (
                <>
                  <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Thinking...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                  AI Magic
                </>
              )}
            </button>

            <button 
                onClick={() => fileInputRef.current?.click()} 
                className="bg-zinc-800 p-2 rounded-full text-zinc-400 hover:text-white"
                title="Replace Audio"
            >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            </button>
            <button 
                onClick={handleAddSlice} 
                className="bg-zinc-800 p-2 rounded-full text-zinc-400 hover:text-white"
                title="Add Slice"
            >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            </button>
            <button onClick={handleFinish} className="bg-blue-600 px-6 py-2 rounded-full text-sm font-bold shadow-lg shadow-blue-900/20">Save & Play</button>
        </div>
      </div>

      <div className="p-6 flex-1 overflow-y-auto no-scrollbar">
        <div className="mb-8 bg-zinc-900/50 p-4 rounded-2xl border border-zinc-800">
          <label className="text-xs text-zinc-500 uppercase tracking-widest font-bold mb-4 block flex justify-between">
            <span>Auto-Slice Sensitivity</span>
            <span className="text-blue-500">{sensitivity.toFixed(2)}</span>
          </label>
          <input 
            type="range" min="0.01" max="0.5" step="0.01" value={sensitivity} 
            onChange={e => setSensitivity(parseFloat(e.target.value))}
            onMouseUp={handleRecalculate}
            onTouchEnd={handleRecalculate}
            className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 pb-20">
          {slices.map((slice, i) => (
            <div key={slice.id} className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-[24px] flex items-center justify-between group active:bg-zinc-800 transition-colors">
              <div className="flex-1 cursor-pointer" onClick={() => setEditingSliceId(slice.id)}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs text-blue-500 font-black uppercase tracking-wider">{slice.label || `CHOP ${i + 1}`}</span>
                  {(slice.gain && slice.gain > 1.05) && <span className="text-[9px] bg-green-500/20 text-green-500 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">NORM</span>}
                </div>
                <div className="flex items-baseline gap-2">
                   <span className="text-sm text-white font-medium">{(slice.startMs / 1000).toFixed(2)}s</span>
                   <span className="text-xs text-zinc-600">to</span>
                   <span className="text-sm text-white font-medium">{(slice.endMs / 1000).toFixed(2)}s</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setEditingSliceId(slice.id)}
                  className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </button>
                <button 
                  onClick={() => handlePlaySlice(slice)}
                  className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-all shadow-lg shadow-blue-900/30"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Slice Editor Modal */}
      {editingSlice && audioBuffer && (
        <div className="absolute inset-0 bg-black/95 backdrop-blur-xl z-50 flex flex-col animate-in slide-in-from-bottom duration-300">
          {/* Editor Header */}
          <div className="p-6 border-b border-zinc-900 flex items-center justify-between bg-black/50">
            <button onClick={() => setEditingSliceId(null)} className="text-zinc-500 hover:text-white transition-colors">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <div className="text-center">
              <h3 className="font-bold text-lg">{editingSlice.label}</h3>
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Waveform Editor</p>
            </div>
            
            <div className="flex gap-2">
                <button 
                  onClick={() => handleSplitSlice(editingSlice.id)}
                  className="text-[10px] font-black tracking-widest bg-zinc-800 text-zinc-400 px-3 py-1.5 rounded-lg active:scale-95 hover:text-white"
                >
                  SPLIT
                </button>
                <button 
                  onClick={() => handleDeleteSlice(editingSlice.id)}
                  className="text-[10px] font-black tracking-widest bg-red-900/30 text-red-500 px-3 py-1.5 rounded-lg active:scale-95"
                >
                  DEL
                </button>
            </div>
          </div>

          <div className="flex-1 p-6 flex flex-col gap-6 overflow-y-auto no-scrollbar">
            {/* Waveform Preview */}
            <div className="h-64 bg-zinc-900 rounded-[32px] overflow-hidden relative shadow-inner shadow-black/50 border border-zinc-800">
              <WaveformView 
                buffer={audioBuffer} 
                startMs={editingSlice.startMs} 
                endMs={editingSlice.endMs} 
                fadeInMs={editingSlice.fadeInMs || 0}
                fadeOutMs={editingSlice.fadeOutMs || 0}
                gain={editingSlice.gain || 1.0}
              />
              {/* Center Line */}
              <div className="absolute top-1/2 left-0 right-0 h-px bg-white/10" />
            </div>

            <div className="space-y-8 px-2">
              {/* Trim Controls */}
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-zinc-900 pb-2">
                   <label className="text-xs text-white font-black tracking-widest uppercase flex items-center gap-2">
                     <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z" /></svg>
                     Trim Range
                   </label>
                   
                   <button 
                    onClick={() => {
                        const gain = audioEngine.getNormalizationGain(audioBuffer, editingSlice.startMs, editingSlice.endMs);
                        updateSlice(editingSlice.id, { gain });
                    }}
                    className="text-[10px] font-bold text-blue-500 uppercase"
                   >
                    Normalize
                   </button>
                </div>
                
                <div className="space-y-6">
                  <div className="relative pt-1">
                    <div className="flex justify-between text-[10px] mb-2 font-bold tracking-wider">
                      <span className="text-blue-400">START POINT</span>
                      <span className="text-zinc-500">{(editingSlice.startMs / 1000).toFixed(3)}s</span>
                    </div>
                    <input 
                      type="range" min="0" max={editingSlice.endMs - 50} step="10"
                      value={editingSlice.startMs}
                      onChange={e => updateSlice(editingSlice.id, { startMs: parseInt(e.target.value) })}
                      className="w-full h-2 bg-zinc-800 rounded-full appearance-none accent-blue-500 hover:accent-blue-400"
                    />
                  </div>
                  
                  <div className="relative pt-1">
                    <div className="flex justify-between text-[10px] mb-2 font-bold tracking-wider">
                      <span className="text-blue-400">END POINT</span>
                      <span className="text-zinc-500">{(editingSlice.endMs / 1000).toFixed(3)}s</span>
                    </div>
                    <input 
                      type="range" min={editingSlice.startMs + 50} max={audioBuffer.duration * 1000} step="10"
                      value={editingSlice.endMs}
                      onChange={e => updateSlice(editingSlice.id, { endMs: parseInt(e.target.value) })}
                      className="w-full h-2 bg-zinc-800 rounded-full appearance-none accent-blue-500 hover:accent-blue-400"
                    />
                  </div>
                  
                  {/* Fades */}
                   <div className="grid grid-cols-2 gap-4 pt-4 border-t border-zinc-900">
                    <div>
                      <label className="text-[10px] text-zinc-500 font-bold block mb-2">FADE IN ({editingSlice.fadeInMs || 0}ms)</label>
                      <input 
                        type="range" min="0" max="500" step="10"
                        value={editingSlice.fadeInMs || 0}
                        onChange={e => updateSlice(editingSlice.id, { fadeInMs: parseInt(e.target.value) })}
                        className="w-full h-1 bg-zinc-800 rounded-full appearance-none accent-purple-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-500 font-bold block mb-2">FADE OUT ({editingSlice.fadeOutMs || 0}ms)</label>
                      <input 
                        type="range" min="0" max="500" step="10"
                        value={editingSlice.fadeOutMs || 0}
                        onChange={e => updateSlice(editingSlice.id, { fadeOutMs: parseInt(e.target.value) })}
                        className="w-full h-1 bg-zinc-800 rounded-full appearance-none accent-purple-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface WaveformProps {
  buffer: AudioBuffer;
  startMs: number;
  endMs: number;
  fadeInMs: number;
  fadeOutMs: number;
  gain: number;
}

const WaveformView: React.FC<WaveformProps> = ({ buffer, startMs, endMs, fadeInMs, fadeOutMs, gain }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size for retina
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    
    ctx.fillStyle = '#18181b'; // zinc-950
    ctx.fillRect(0, 0, width, height);

    const data = buffer.getChannelData(0);
    const step = Math.ceil(data.length / width);
    const amp = height / 2;

    // Draw full waveform dimmed
    ctx.fillStyle = '#3f3f46'; // zinc-700
    for (let i = 0; i < width; i++) {
      let min = 1.0;
      let max = -1.0;
      for (let j = 0; j < step; j++) {
        const datum = data[(i * step) + j];
        if (datum < min) min = datum;
        if (datum > max) max = datum;
      }
      ctx.fillRect(i, (1 + min) * amp, 1, Math.max(1, (max - min) * amp));
    }

    // Highlight active slice region
    const durationMs = buffer.duration * 1000;
    const startX = (startMs / durationMs) * width;
    const endX = (endMs / durationMs) * width;
    
    ctx.fillStyle = 'rgba(59, 130, 246, 0.2)'; // blue-500
    ctx.fillRect(startX, 0, endX - startX, height);
    
    // Draw lines
    ctx.strokeStyle = '#60a5fa'; // blue-400
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(startX, height);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(endX, 0);
    ctx.lineTo(endX, height);
    ctx.stroke();
    
  }, [buffer, startMs, endMs, gain]);

  return <canvas ref={canvasRef} className="w-full h-full" />;
};

export default SliceEditorScreen;
