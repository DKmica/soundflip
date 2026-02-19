
import React, { useState, useEffect } from 'react';
import { User } from '../types';

interface Props {
  user: User | null;
  onLogin: (email: string) => void;
  onLogout: () => void;
  isSyncing: boolean;
}

const ProfileScreen: React.FC<Props> = ({ user, onLogin, onLogout, isSyncing }) => {
  const [email, setEmail] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    const savedKey = localStorage.getItem('soundflip_ai_key');
    if (savedKey) setApiKey(savedKey);
  }, []);

  const handleSaveKey = () => {
    localStorage.setItem('soundflip_ai_key', apiKey);
    alert("API Key saved!");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) onLogin(email);
  };

  if (!user) {
    return (
      <div className="flex-1 flex flex-col bg-black p-6 items-center justify-center">
        <div className="w-full max-w-sm text-center">
          <div className="w-20 h-20 bg-zinc-900 rounded-3xl mx-auto mb-6 flex items-center justify-center border border-zinc-800">
             <svg className="w-10 h-10 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>
          </div>
          <h2 className="text-2xl font-bold mb-2">Sync Your Flips</h2>
          <p className="text-zinc-500 mb-8 text-sm">Sign in to backup your projects to the cloud and access them on any device.</p>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <input 
              type="email" 
              placeholder="Enter your email" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors"
              required
            />
            <button 
              type="submit" 
              disabled={isSyncing}
              className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-500 transition-colors disabled:opacity-50"
            >
              {isSyncing ? 'Signing In...' : 'Continue with Email'}
            </button>
          </form>
          <p className="mt-8 text-xs text-zinc-600">By continuing you agree to our Terms & Privacy Policy.</p>
          
          <div className="mt-8 pt-8 border-t border-zinc-900">
             <h3 className="text-sm font-bold text-zinc-400 mb-4">AI Configuration</h3>
             <div className="flex gap-2">
                <input 
                  type={showKey ? "text" : "password"}
                  placeholder="Gemini API Key"
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
                />
                <button onClick={handleSaveKey} className="bg-zinc-800 text-white px-4 rounded-xl text-sm font-bold">Save</button>
             </div>
             <p className="text-[10px] text-zinc-600 mt-2 text-left">Required for AI Slicing & Voice Generation.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-black p-6 overflow-y-auto no-scrollbar">
      <div className="flex flex-col items-center py-8">
        <div className="w-24 h-24 rounded-full bg-zinc-900 border-4 border-zinc-800 flex items-center justify-center mb-4 relative overflow-hidden">
          <img src={user.avatar} className="w-full h-full object-cover" alt={user.name} />
          <div className="absolute bottom-0 right-0 w-8 h-8 bg-green-500 rounded-full border-4 border-black flex items-center justify-center">
             <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
          </div>
        </div>
        <h2 className="text-xl font-bold">{user.name}</h2>
        <p className="text-zinc-500 text-sm">{user.email}</p>
        
        {isSyncing ? (
          <div className="mt-2 text-xs text-blue-500 font-bold flex items-center gap-1">
             <div className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
             Syncing...
          </div>
        ) : (
          <div className="mt-2 text-xs text-zinc-600 font-bold flex items-center gap-1">
             <div className="w-2 h-2 rounded-full bg-green-500" />
             Cloud Active
          </div>
        )}
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl p-6 mb-8 relative overflow-hidden">
        <div className="relative z-10">
          <h3 className="font-bold text-lg mb-1">SoundFlip Pro</h3>
          <p className="text-sm text-white/80 mb-4">Unlimited samples, Cloud backup & 4K video exports.</p>
          <button className="bg-white text-blue-600 font-bold px-6 py-2 rounded-full text-sm shadow-xl active:scale-95 transition-transform">Upgrade Now</button>
        </div>
        <svg className="absolute top-0 right-0 w-32 h-32 text-white/10 -mr-8 -mt-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z" clipRule="evenodd" /></svg>
      </div>

      <div className="space-y-4 mb-8">
        <h3 className="text-sm font-bold text-zinc-500 uppercase tracking-wider pl-1">Settings</h3>
        
        <div className="bg-zinc-900/50 p-4 rounded-2xl space-y-4">
             <div>
                 <label className="text-xs text-zinc-400 font-bold block mb-2">Gemini API Key</label>
                 <div className="flex gap-2">
                    <input 
                      type={showKey ? "text" : "password"}
                      value={apiKey}
                      onChange={e => setApiKey(e.target.value)}
                      placeholder="Paste key here..."
                      className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                    />
                    <button onClick={() => setShowKey(!showKey)} className="text-zinc-500 p-2">
                        {showKey ? 
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg> :
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        }
                    </button>
                 </div>
             </div>
             <button onClick={handleSaveKey} className="w-full bg-zinc-800 text-white font-bold py-2 rounded-lg text-sm hover:bg-zinc-700">Update Key</button>
        </div>

        <button className="w-full text-left bg-zinc-900/50 p-4 rounded-2xl flex justify-between items-center text-zinc-300 hover:bg-zinc-900 transition-colors">
          <span>Storage & Data</span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>

      <button 
        onClick={onLogout}
        className="w-full py-4 text-red-500 font-bold text-sm bg-red-500/10 rounded-2xl border border-red-500/20 active:scale-95 transition-all"
      >
        Sign Out
      </button>

      <div className="mt-auto text-center py-4">
        <p className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold">SoundFlip v0.1.0-alpha</p>
      </div>
    </div>
  );
};

export default ProfileScreen;
