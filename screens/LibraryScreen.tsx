
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Project } from '../types';

interface Props {
  projects: Project[];
  onOpenProject: (p: Project) => void;
  onDeleteProject: (id: string) => void;
}

const LibraryScreen: React.FC<Props> = ({ projects, onOpenProject, onDeleteProject }) => {
  const navigate = useNavigate();

  return (
    <div className="flex-1 flex flex-col bg-black p-6 overflow-y-auto pb-24 no-scrollbar">
      <h1 className="text-2xl font-bold mb-6 pt-4">Your Library</h1>

      {projects.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-20">
          <div className="w-20 h-20 bg-zinc-900 rounded-full flex items-center justify-center text-zinc-700 mb-4">
             <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20"><path d="M18 3a1 1 0 00-1.196-.98l-10 2A1 1 0 006 3v9.135A4.49 4.49 0 005 12c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7.067l9-1.8v6.868A4.49 4.49 0 0017 12c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V4a1 1 0 00-.2-.6l-.8-.4z" /></svg>
          </div>
          <p className="text-zinc-500">Your collection is empty.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {projects.map(p => (
            <div key={p.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
               <div 
                onClick={() => { onOpenProject(p); navigate('/pad-performance'); }}
                className="p-4 flex items-center gap-4 active:bg-zinc-800 transition-colors cursor-pointer"
               >
                  <div className="w-14 h-14 bg-zinc-800 rounded-xl flex items-center justify-center overflow-hidden">
                    <img src={`https://picsum.photos/seed/${p.id}/100/100`} className="w-full h-full object-cover" alt="Art" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold">{p.name}</h3>
                    <p className="text-xs text-zinc-500">{new Date(p.createdAt).toLocaleDateString()} • {p.style}</p>
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); onDeleteProject(p.id); }}
                    className="p-2 text-zinc-700 hover:text-red-500"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
               </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default LibraryScreen;
