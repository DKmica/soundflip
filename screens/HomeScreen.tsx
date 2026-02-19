
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Project, User } from '../types';
import { SAMPLE_PACKS } from '../services/PacksService';

interface Props {
  projects: Project[];
  onOpenProject: (p: Project) => void;
  user: User | null;
  isSyncing: boolean;
}

const HomeScreen: React.FC<Props> = ({ projects, onOpenProject, user, isSyncing }) => {
  const navigate = useNavigate();

  return (
    <div className="flex-1 flex flex-col bg-black p-6 overflow-y-auto pb-20 no-scrollbar">
      <div className="flex items-center justify-between mb-8 pt-4">
        <div>
          <h2 className="text-sm font-medium text-zinc-500">Welcome back</h2>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            {user ? user.name : 'Creator'}
            {isSyncing && <div className="w-3 h-3 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />}
          </h1>
        </div>
        <button 
          onClick={() => navigate('/profile')}
          className="w-10 h-10 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400 overflow-hidden"
        >
          {user ? (
            <img src={user.avatar} className="w-full h-full object-cover" alt="Avatar" />
          ) : (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
          )}
        </button>
      </div>

      {/* Main Action */}
      <button 
        onClick={() => navigate('/recording')}
        className="w-full bg-blue-600 rounded-3xl p-8 flex flex-col items-center justify-center gap-4 mb-8 relative overflow-hidden group shadow-lg shadow-blue-500/10"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent to-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-blue-600 shadow-xl">
          <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 7V9H7v2H9v2h2V11h2V9H11V7H9z" clipRule="evenodd" /></svg>
        </div>
        <span className="font-bold text-lg">Start New Flip</span>
      </button>

      {/* Featured Packs */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">New Sample Packs</h3>
          <button onClick={() => navigate('/packs')} className="text-xs text-blue-500 font-bold uppercase tracking-wider">View All</button>
        </div>
        <div className="flex gap-4 overflow-x-auto no-scrollbar">
          {SAMPLE_PACKS.slice(0, 3).map(pack => (
            <div 
              key={pack.id} 
              onClick={() => navigate('/packs')}
              className="min-w-[160px] bg-zinc-900 rounded-2xl p-3 border border-zinc-800 cursor-pointer active:scale-95 transition-transform"
            >
              <img src={pack.thumbnailUrl} className="w-full aspect-square rounded-xl object-cover mb-2" alt={pack.name} />
              <h5 className="font-bold text-sm truncate">{pack.name}</h5>
              <p className="text-[10px] text-zinc-500 uppercase font-bold">{pack.genre}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent section */}
      <h3 className="text-lg font-bold mb-4">Recent Flips</h3>
      {projects.length === 0 ? (
        <div className="bg-zinc-900/50 rounded-2xl p-8 border border-zinc-800 border-dashed text-center">
          <p className="text-zinc-500 text-sm">No flips yet. Tap the button above or use a pack to start.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {projects.slice(0, 5).map(p => (
            <button 
              key={p.id}
              onClick={() => { onOpenProject(p); navigate('/pad-performance'); }}
              className="flex items-center gap-4 bg-zinc-900 p-3 rounded-2xl border border-zinc-800 active:scale-95 transition-transform text-left"
            >
              <div className="w-12 h-12 bg-zinc-800 rounded-xl flex items-center justify-center text-zinc-500 overflow-hidden">
                <img src={`https://picsum.photos/seed/${p.id}/100/100`} className="w-full h-full object-cover opacity-50" alt="Art" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-sm truncate max-w-[150px]">{p.name}</h4>
                  {p.isSynced && (
                    <svg className="w-3 h-3 text-blue-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                  )}
                </div>
                <p className="text-[10px] text-zinc-500">{p.style} • {p.bpm} BPM</p>
              </div>
              <svg className="w-5 h-5 text-zinc-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default HomeScreen;
