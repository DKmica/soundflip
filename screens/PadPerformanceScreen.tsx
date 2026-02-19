
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Project, Slice, PadConfig } from '../types';
import { audioEngine } from '../services/AudioEngine';

interface Props {
  project: Project;
  onSave: (p: Project) => void;
}

const PadPerformanceScreen: React.FC<Props> = ({ project, onSave }) => {
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [showEditor, setShowEditor] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [bpm, setBpm] = useState(project.bpm);
  const [sequence, setSequence] = useState(project.sequence);
  const [fx, setFx] = useState(project.fx);
  
  const timerRef = useRef<number | null>(null);
  const navigate = useNavigate();

  // Load buffer
  useEffect(() => {
    const load = async () => {
      const res = await fetch(project.wavDataUrl);
      const arrayBuffer = await res.arrayBuffer();
      const buffer = await audioEngine.getContext().decodeAudioData(arrayBuffer);
      setAudioBuffer(buffer);
    };
    load();
  }, [project.wavDataUrl]);

  // Sync FX with Engine
  useEffect(() => {
    audioEngine.setFx(fx);
  }, [fx]);

  // Sequencer clock
  useEffect(() => {
    if (isPlaying) {
      const interval = (60 / bpm / 4) * 1000;
      timerRef.current = window.setInterval(() => {
        setCurrentStep(s => {
          const next = (s + 1) % 16;
          // Trigger pads for this step
          sequence[next].forEach((active, padIdx) => {
            if (active) triggerPad(padIdx);
          });
          return next;
        });
      }, interval);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setCurrentStep(0);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isPlaying, bpm, sequence]);

  const triggerPad = useCallback((index: number) => {
    if (!audioBuffer) return;
    const mapping = project.padMappings[index];
    const slice = project.slices.find(s => s.id === mapping?.sliceId);
    if (slice) {
      audioEngine.playSlice(audioBuffer, slice, mapping);
      setActivePad(index);
      setTimeout(() => setActivePad(null), 100);
    }
  }, [audioBuffer, project.padMappings, project.slices]);

  const toggleStep = (padIdx: number, stepIdx: number) => {
    const newSeq = [...sequence];
    newSeq[stepIdx] = [...newSeq[stepIdx]];
    newSeq[stepIdx][padIdx] = !newSeq[stepIdx][padIdx];
    setSequence(newSeq);
  };

  const handleSave = () => {
    onSave({
      ...project,
      bpm,
      sequence,
      fx,
      updatedAt: Date.now()
    });
  };

  const handleExport = () => {
    // Mock export
    alert("Loop exported to Library as WAV!");
  };

  return (
    <div className="flex-1 flex flex-col bg-black relative">
      {/* Header */}
      <div className="p-4 border-b border-zinc-900 flex items-center justify-between">
        <button onClick={() => { handleSave(); navigate('/home'); }} className="text-zinc-500">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </button>
        <div className="text-center">
          <h2 className="text-sm font-bold truncate max-w-[150px]">{project.name}</h2>
          <div className="flex items-center gap-2 text-[10px] text-zinc-500 justify-center">
            <span>{bpm} BPM</span>
            <div className="w-1 h-1 rounded-full bg-zinc-700" />
            <span>4/4</span>
          </div>
        </div>
        <button onClick={handleExport} className="text-blue-500">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
        </button>
      </div>

      {/* Grid Controls */}
      <div className="p-4 flex gap-4 overflow-x-auto no-scrollbar border-b border-zinc-900 bg-zinc-950">
        <div className="flex-shrink-0">
          <label className="text-[10px] text-zinc-600 font-bold block mb-1">DELAY</label>
          <input 
            type="range" min="0" max="1" step="0.01" 
            className="accent-blue-500 w-24 h-1" 
            value={fx.delay} 
            onChange={e => setFx({...fx, delay: parseFloat(e.target.value)})} 
          />
        </div>
        <div className="flex-shrink-0">
          <label className="text-[10px] text-zinc-600 font-bold block mb-1">REVERB</label>
          <input 
            type="range" min="0" max="1" step="0.01" 
            className="accent-purple-500 w-24 h-1" 
            value={fx.reverb} 
            onChange={e => setFx({...fx, reverb: parseFloat(e.target.value)})} 
          />
        </div>
        <div className="flex-shrink-0">
          <label className="text-[10px] text-zinc-600 font-bold block mb-1">CUTOFF</label>
          <input 
            type="range" min="0" max="1" step="0.01" 
            className="accent-green-500 w-24 h-1" 
            value={fx.lowPass} 
            onChange={e => setFx({...fx, lowPass: parseFloat(e.target.value)})} 
          />
        </div>
        <div className="flex-shrink-0 flex items-center h-full pt-4">
           <button 
            onClick={() => setIsPlaying(!isPlaying)}
            className={`px-4 py-1 rounded-full text-xs font-bold ${isPlaying ? 'bg-red-500' : 'bg-green-500'}`}
           >
            {isPlaying ? 'STOP' : 'PLAY'}
           </button>
        </div>
      </div>

      {/* 4x4 Pads */}
      <div className="p-4 flex-1 grid grid-cols-4 gap-2 content-start">
        {Array.from({ length: 16 }).map((_, i) => {
          const mapping = project.padMappings[i];
          const hasSlice = !!mapping;
          return (
            <button
              key={i}
              onMouseDown={() => triggerPad(i)}
              onContextMenu={(e) => { e.preventDefault(); setShowEditor(i); }}
              className={`aspect-square rounded-xl flex flex-col items-center justify-center transition-all border-2 relative
                ${hasSlice ? 'bg-zinc-800 border-zinc-700 text-white' : 'bg-zinc-950 border-zinc-900 text-zinc-800'}
                ${activePad === i ? 'bg-blue-600 border-blue-400 scale-95' : ''}
              `}
            >
              <span className="text-[10px] absolute top-1 left-1 opacity-50">{i + 1}</span>
              {hasSlice && (
                 <div className="w-full h-1/2 flex items-center justify-center">
                    <div className="flex gap-0.5 items-end h-4">
                        {[1,2,3].map(v => <div key={v} className="w-1 bg-white/20" style={{height: `${Math.random()*100}%`}} />)}
                    </div>
                 </div>
              )}
            </button>
          )
        })}
      </div>

      {/* Mini Sequencer Grid */}
      <div className="h-40 bg-zinc-950 border-t border-zinc-900 p-2 overflow-x-auto no-scrollbar">
        <div className="flex gap-1">
          {Array.from({length: 16}).map((_, stepIdx) => (
            <div key={stepIdx} className={`flex flex-col gap-1 min-w-[20px] ${currentStep === stepIdx ? 'bg-white/5' : ''}`}>
               {Array.from({length: 4}).map((_, pIdx) => (
                 <button 
                  key={pIdx}
                  onClick={() => toggleStep(pIdx, stepIdx)}
                  className={`w-6 h-6 rounded-sm ${sequence[stepIdx][pIdx] ? 'bg-blue-500 shadow-sm shadow-blue-500/50' : 'bg-zinc-800'}`}
                 />
               ))}
               <div className={`h-1 rounded-full ${currentStep === stepIdx ? 'bg-blue-500' : 'bg-transparent'}`} />
            </div>
          ))}
        </div>
      </div>

      {/* Pad Edit Modal */}
      {showEditor !== null && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-end">
          <div className="w-full bg-zinc-900 rounded-t-3xl p-6 border-t border-zinc-800">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold">Pad {showEditor + 1} Settings</h3>
              <button onClick={() => setShowEditor(null)} className="text-zinc-500">Close</button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="text-xs text-zinc-500 block mb-2">PITCH ({project.padMappings[showEditor]?.pitch} st)</label>
                <input type="range" min="-12" max="12" className="w-full accent-blue-500" value={project.padMappings[showEditor]?.pitch || 0} onChange={(e) => {
                  const newMappings = [...project.padMappings];
                  if(newMappings[showEditor]) newMappings[showEditor]!.pitch = parseInt(e.target.value);
                  onSave({...project, padMappings: newMappings});
                }} />
              </div>
              <div>
                <label className="text-xs text-zinc-500 block mb-2">SPEED ({project.padMappings[showEditor]?.speed}x)</label>
                <input type="range" min="0.5" max="2.0" step="0.1" className="w-full accent-blue-500" value={project.padMappings[showEditor]?.speed || 1.0} onChange={(e) => {
                   const newMappings = [...project.padMappings];
                   if(newMappings[showEditor]) newMappings[showEditor]!.speed = parseFloat(e.target.value);
                   onSave({...project, padMappings: newMappings});
                }} />
              </div>
              <div className="flex gap-4">
                 <button className="flex-1 bg-zinc-800 py-3 rounded-xl text-sm font-bold">REVERSE</button>
                 <button className="flex-1 bg-red-500/20 text-red-500 py-3 rounded-xl text-sm font-bold">CLEAR PAD</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PadPerformanceScreen;
