
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleGenAI, Modality } from "@google/genai";
import { audioEngine } from '../services/AudioEngine';
import { Project, Slice } from '../types';

interface Props {
  onProjectCreated: (p: Project) => void;
}

type SourceMode = 'mic' | 'ai' | 'file';

const RecordingScreen: React.FC<Props> = ({ onProjectCreated }) => {
  const [mode, setMode] = useState<SourceMode>('mic');
  
  // Mic State
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  
  // AI State
  const [aiPrompt, setAiPrompt] = useState('');
  
  // Shared State
  const [processing, setProcessing] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isRecording) {
      const interval = setInterval(() => setSeconds(s => s + 1), 1000);
      return () => clearInterval(interval);
    }
  }, [isRecording]);

  // --- Mic Logic ---
  const startRecording = async () => {
    try {
      await audioEngine.startRecording();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const ctx = audioEngine.getContext();
      const analyzer = ctx.createAnalyser();
      analyzer.fftSize = 256;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyzer);
      analyzerRef.current = analyzer;
      
      setIsRecording(true);
      draw();
    } catch (err) {
      console.error(err);
      alert("Mic permission denied");
    }
  };

  const stopRecording = async () => {
    setIsRecording(false);
    setProcessing(true);
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());

    const { blob, buffer } = await audioEngine.stopRecording();
    processAudioAndFinish(buffer, blob, `Mic Flip ${new Date().toLocaleTimeString()}`);
  };

  const draw = () => {
    if (!canvasRef.current || !analyzerRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;
    const analyzer = analyzerRef.current;
    const bufferLength = analyzer.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const render = () => {
      animationRef.current = requestAnimationFrame(render);
      analyzer.getByteFrequencyData(dataArray);
      
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      const barWidth = (canvas.width / bufferLength) * 2.5;
      let x = 0;
      
      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height;
        ctx.fillStyle = `rgb(59, 130, 246)`;
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        x += barWidth + 1;
      }
    };
    render();
  };

  // --- File Import Logic ---
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcessing(true);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const audioBuffer = await audioEngine.getContext().decodeAudioData(arrayBuffer.slice(0));
      processAudioAndFinish(audioBuffer, new Blob([file], { type: file.type }), file.name.replace(/\.[^/.]+$/, ""));
    } catch (err) {
      console.error(err);
      alert("Failed to load audio file.");
      setProcessing(false);
    }
  };

  // --- AI Logic ---
  const generateAiAudio = async () => {
    if (!aiPrompt.trim()) return;
    setProcessing(true);
    
    try {
      const apiKey = localStorage.getItem('soundflip_ai_key') || process.env.API_KEY;
      if (!apiKey) {
        throw new Error("Missing API Key. Please add your Gemini API Key in Profile.");
      }

      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: aiPrompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) throw new Error("No audio generated");

      const arrayBuffer = audioEngine.base64ToArrayBuffer(base64Audio);
      // Need to copy arrayBuffer because decodeAudioData detaches it
      const audioBuffer = await audioEngine.getContext().decodeAudioData(arrayBuffer.slice(0));
      const blob = new Blob([arrayBuffer], { type: 'audio/wav' });

      processAudioAndFinish(audioBuffer, blob, `AI: ${aiPrompt.substring(0, 15)}...`);

    } catch (e: any) {
      console.error(e);
      alert(e.message || "AI Generation failed");
      setProcessing(false);
    }
  };

  // --- Shared Processing ---
  const processAudioAndFinish = (audioBuffer: AudioBuffer, blob: Blob, name: string) => {
    const slices = audioEngine.detectSlices(audioBuffer);
    
    // Convert to DataURL for storage
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      
      const newProject: Project = {
        id: `proj-${Date.now()}`,
        name: name,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        wavDataUrl: base64,
        bpm: 120,
        style: localStorage.getItem('soundflip_style') || 'Trap',
        slices: slices,
        padMappings: new Array(16).fill(null).map((_, i) => (
          slices[i] ? { sliceId: slices[i].id, pitch: 0, speed: 1.0, reverse: false, volume: 1.0 } : null
        )),
        sequence: Array.from({ length: 16 }, () => new Array(16).fill(false)),
        fx: { delay: 0, reverb: 0, lowPass: 1.0 }
      };
      
      onProjectCreated(newProject);
      navigate('/slice-editor');
    };
    reader.readAsDataURL(blob);
  };

  if (processing) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-black">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-xl font-bold">Processing Sound...</h2>
        <p className="text-zinc-500 mt-2">Analyzing transients & slicing</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-black">
      <div className="p-6 flex items-center justify-between">
        <button onClick={() => navigate('/home')} className="text-zinc-400">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
        
        {/* Mode Switcher */}
        <div className="flex bg-zinc-900 rounded-lg p-1">
          {(['mic', 'ai', 'file'] as SourceMode[]).map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-4 py-1.5 rounded-md text-xs font-bold uppercase transition-all ${mode === m ? 'bg-zinc-800 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              {m === 'mic' ? 'Record' : m === 'ai' ? 'AI Gen' : 'Import'}
            </button>
          ))}
        </div>
        
        <div className="w-8" /> 
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6">
        
        {/* --- MIC MODE --- */}
        {mode === 'mic' && (
          <>
            <canvas ref={canvasRef} width={300} height={150} className="w-full rounded-2xl mb-12" />
            <span className="font-mono text-xl mb-4 text-zinc-400">{Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, '0')}</span>
            
            <button 
              onClick={isRecording ? stopRecording : startRecording}
              className={`w-24 h-24 rounded-full flex items-center justify-center transition-all shadow-2xl ${isRecording ? 'bg-red-500 animate-pulse scale-110 shadow-red-900/50' : 'bg-blue-600 shadow-blue-900/50 hover:scale-105'}`}
            >
              {isRecording ? <div className="w-8 h-8 bg-white rounded-sm" /> : <div className="w-10 h-10 bg-white rounded-full" />}
            </button>
            <p className="text-zinc-500 mt-8 text-sm">Tap to record external sounds</p>
          </>
        )}

        {/* --- AI MODE --- */}
        {mode === 'ai' && (
          <div className="w-full max-w-sm flex flex-col gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-tr from-purple-500 to-blue-500 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg shadow-purple-500/20">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <h3 className="font-bold text-xl">Describe a Sound</h3>
              <p className="text-zinc-500 text-sm mt-2">Generate vocal beats, spoken phrases, or rhythmic textures.</p>
            </div>

            <div className="space-y-3">
              <textarea
                value={aiPrompt}
                onChange={e => setAiPrompt(e.target.value)}
                placeholder="Ex: Beatbox a fast drum and bass rhythm with heavy kicks"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500 h-32 resize-none"
              />
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                {["Beatbox heavy trap beat", "Say 'DJ Drop' with echo", "Robotic countdown 3 2 1"].map(p => (
                   <button key={p} onClick={() => setAiPrompt(p)} className="bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-lg text-[10px] text-zinc-400 whitespace-nowrap hover:text-white transition-colors">
                     {p}
                   </button>
                ))}
              </div>
            </div>

            <button 
              onClick={generateAiAudio}
              disabled={!aiPrompt.trim()}
              className="w-full bg-white text-black font-bold py-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
              Generate Audio
            </button>
          </div>
        )}

        {/* --- FILE MODE --- */}
        {mode === 'file' && (
          <div className="w-full max-w-sm text-center">
             <div 
               onClick={() => fileInputRef.current?.click()}
               className="border-2 border-dashed border-zinc-800 rounded-3xl h-64 flex flex-col items-center justify-center cursor-pointer hover:border-zinc-600 hover:bg-zinc-900/50 transition-all group"
             >
                <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                   <svg className="w-8 h-8 text-zinc-500 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                </div>
                <h3 className="font-bold text-zinc-300">Tap to Upload</h3>
                <p className="text-zinc-600 text-sm mt-1">Supports WAV, MP3, AAC</p>
             </div>
             <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="audio/*" 
              className="hidden" 
            />
          </div>
        )}

      </div>
    </div>
  );
};

export default RecordingScreen;
