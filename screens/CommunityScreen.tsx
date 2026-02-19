
import React from 'react';

const CommunityScreen: React.FC = () => {
  const posts = [
    { id: 1, user: '808_king', style: 'Trap', likes: '1.2k', title: 'Hard Summer Flip' },
    { id: 2, user: 'lofi_girl', style: 'Lofi', likes: '840', title: 'Morning Coffee' },
    { id: 3, user: 'techno_head', style: 'Phonk', likes: '2.1k', title: 'Cyber Drift' },
  ];

  return (
    <div className="flex-1 flex flex-col bg-black overflow-y-auto pb-24 no-scrollbar">
      <div className="p-6 pb-2">
        <h1 className="text-2xl font-bold">Community</h1>
        <div className="flex gap-4 border-b border-zinc-900 mt-4">
          <button className="pb-2 border-b-2 border-blue-500 text-sm font-bold">Trending</button>
          <button className="pb-2 text-sm text-zinc-500 font-bold">Recent</button>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {posts.map(post => (
          <div key={post.id} className="bg-zinc-900 rounded-3xl overflow-hidden border border-zinc-800">
            <div className="p-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-zinc-800" />
              <div className="flex-1">
                <h4 className="text-sm font-bold">@{post.user}</h4>
                <p className="text-[10px] text-zinc-500">{post.style}</p>
              </div>
              <button className="bg-blue-600 px-3 py-1 rounded-full text-[10px] font-bold">Follow</button>
            </div>
            
            <div className="aspect-square bg-zinc-800 relative group cursor-pointer">
              <img src={`https://picsum.photos/seed/post${post.id}/500/500`} className="w-full h-full object-cover" alt="Flip Art" />
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                <svg className="w-16 h-16 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
              </div>
            </div>

            <div className="p-4">
              <h3 className="font-bold mb-2">{post.title}</h3>
              <div className="flex items-center justify-between">
                <div className="flex gap-4">
                  <div className="flex items-center gap-1 text-zinc-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                    <span className="text-xs">{post.likes}</span>
                  </div>
                  <div className="flex items-center gap-1 text-zinc-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                    <span className="text-xs">42</span>
                  </div>
                </div>
                <button className="bg-zinc-800 p-2 rounded-xl text-xs font-bold flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
                  Remix
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CommunityScreen;
