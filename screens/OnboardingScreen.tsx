
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const pages = [
  {
    title: "Record anything. Make a beat.",
    desc: "Turn a sneeze, a clap, or a street musician into your next big drum kit.",
    image: "https://picsum.photos/seed/music1/400/400"
  },
  {
    title: "Automated Slicing",
    desc: "Our AI engine finds the hits and chops them perfectly into 16 pads instantly.",
    image: "https://picsum.photos/seed/music2/400/400"
  },
  {
    title: "Choose Your Style",
    desc: "Pick a default vibe for your flips. You can change this anytime.",
    image: "https://picsum.photos/seed/music3/400/400",
    isStyle: true
  }
];

const OnboardingScreen: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(0);
  const [selectedStyle, setSelectedStyle] = useState('Lofi');
  const navigate = useNavigate();

  const handleNext = () => {
    if (currentPage < pages.length - 1) {
      setCurrentPage(currentPage + 1);
    } else {
      localStorage.setItem('soundflip_onboarded', 'true');
      localStorage.setItem('soundflip_style', selectedStyle);
      navigate('/home');
    }
  };

  const page = pages[currentPage];

  return (
    <div className="flex-1 flex flex-col bg-zinc-950 p-6">
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <img 
          src={page.image} 
          className="w-64 h-64 rounded-3xl object-cover mb-12 shadow-2xl" 
          alt="Onboarding"
        />
        
        <h2 className="text-3xl font-bold mb-4">{page.title}</h2>
        <p className="text-zinc-400 mb-8 max-w-xs">{page.desc}</p>

        {page.isStyle && (
          <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
            {['Trap', 'Lofi', 'BoomBap', 'Phonk'].map(s => (
              <button
                key={s}
                onClick={() => setSelectedStyle(s)}
                className={`py-3 rounded-xl border-2 transition-all ${selectedStyle === s ? 'border-blue-500 bg-blue-500/10 text-blue-500' : 'border-zinc-800 text-zinc-500'}`}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pb-4">
        <div className="flex gap-1.5">
          {pages.map((_, i) => (
            <div 
              key={i} 
              className={`h-1.5 rounded-full transition-all ${i === currentPage ? 'w-6 bg-blue-500' : 'w-2 bg-zinc-800'}`}
            />
          ))}
        </div>
        
        <button 
          onClick={handleNext}
          className="bg-white text-black font-bold px-8 py-3 rounded-full hover:scale-105 active:scale-95 transition-transform"
        >
          {currentPage === pages.length - 1 ? 'Start Flippin' : 'Next'}
        </button>
      </div>
    </div>
  );
};

export default OnboardingScreen;
