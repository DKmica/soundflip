
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { SAMPLE_PACKS, downloadPackAndCreateProject } from '../services/PacksService';
import { SamplePack, Project } from '../types';

interface Props {
  onProjectCreated: (p: Project) => void;
}

const PacksScreen: React.FC<Props> = ({ onProjectCreated }) => {
  const [filter, setFilter] = useState('All');
  const [downloading, setDownloading] = useState<string | null>(null);
  const [statusText, setStatusText] = useState('');
  const [previewId, setPreviewId] = useState<string | null>(null);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const navigate = useNavigate();

  const genres = ['All', 'HipHop', 'EDM', 'Lofi', 'Phonk'];

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handlePreview = (pack: SamplePack) => {
    if (previewId === pack.id) {
      // Stop
      if (audioRef.current) audioRef.current.pause();
      setPreviewId(null);
    } else {
      // Play
      if (audioRef.current) audioRef.current.pause();
      const audio = new Audio(pack.wavUrl);
      audio.volume = 0.5;
      audio.onended = () => setPreviewId(null);
      audio.play().catch(e => alert("Could not play preview"));
      audioRef.current = audio;
      setPreviewId(pack.id);
    }
  };

  const handleUsePack = async (pack: SamplePack) => {
    // Stop preview if playing
    if (audioRef.current) {
      audioRef.current.pause();
      setPreviewId(null);
    }

    setDownloading(pack.id);
    setStatusText('Connecting...');
    
    try {
      const newProject = await downloadPackAndCreateProject(pack, setStatusText);
      onProjectCreated(newProject);
      setStatusText('Ready!');
      setTimeout(() => navigate('/pad-performance'), 300);
    } catch (err) {
      console.error('Pack Download Error:', err);
      alert(`Download Failed: ${err instanceof Error ? err.message : 'Unknown Error'}`);
      setDownloading(null);
      setStatusText('');
    }
  };

  const filteredPacks = filter === 'All' 
    ? SAMPLE_PACKS 
    : SAMPLE_PACKS.filter(p => p.genre === filter);

  return (
    <div className="flex-1 flex flex-col bg-black overflow-y-auto pb-24 no-scrollbar">
      <div className="p-6 pb-2">
        <h1 className="text-2xl font-bold">Sound Packs</h1>
        <p className="text-zinc-500 text-sm mt-1">Curated kits to kickstart your flips.</p>
        
        <div className="flex gap-2 overflow-x-auto no-scrollbar mt-6">
          {genres.map(g => (
            <button
              key={g}
              onClick={() => setFilter(g)}
              className={`px-5 py-2 rounded-full text-xs font-bold transition-all border whitespace-nowrap ${
                filter === g ? 'bg-blue-600 border-blue-600 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-500'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 gap-8">
        {filteredPacks.map(pack => (
          <div key={pack.id} className="bg-zinc-900/40 rounded-[32px] overflow-hidden border border-zinc-800/50 flex flex-col group transition-all hover:border-zinc-700">
            <div className="h-52 relative overflow-hidden">
              <img 
                src={pack.thumbnailUrl} 
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                alt={pack.name} 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 to-transparent" />
              <div className="absolute top-4 left-4 bg-blue-600/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-black tracking-tighter text-white uppercase">
                {pack.genre}
              </div>

              <button 
                onClick={(e) => { e.stopPropagation(); handlePreview(pack); }}
                className={`absolute bottom-4 right-4 w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-md transition-all shadow-xl ${previewId === pack.id ? 'bg-blue-500 text-white' : 'bg-white/10 hover:bg-white/20 text-white'}`}
              >
                 {previewId === pack.id ? (
                   <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                 ) : (
                   <svg className="w-6 h-6 ml-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                 )}
              </button>
            </div>
            
            <div className="p-6 flex-1 flex flex-col -mt-4 relative z-10">
              <div className="mb-4">
                <h3 className="font-bold text-xl text-white leading-tight">{pack.name}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-zinc-400">{pack.bpm} BPM</span>
                  <div className="w-1 h-1 rounded-full bg-zinc-700" />
                  <span className="text-xs text-blue-500 font-bold">{pack.slices.length} Curated Chops</span>
                </div>
              </div>
              
              <p className="text-sm text-zinc-400 mb-6 flex-1 line-clamp-2 leading-relaxed italic">
                "{pack.description}"
              </p>
              
              <button 
                disabled={downloading !== null}
                onClick={() => handleUsePack(pack)}
                className={`w-full py-4 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-3 shadow-xl ${
                  downloading === pack.id 
                    ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                    : 'bg-white text-black active:scale-95 hover:bg-zinc-200'
                }`}
              >
                {downloading === pack.id ? (
                  <>
                    <div className="w-4 h-4 border-2 border-zinc-600 border-t-blue-500 rounded-full animate-spin" />
                    <span>{statusText}</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Load this Pack
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
        {filteredPacks.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-zinc-600 font-medium">New packs arriving soon for {filter}.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PacksScreen;
