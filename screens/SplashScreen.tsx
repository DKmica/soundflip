
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const SplashScreen: React.FC = () => {
  const navigate = useNavigate();
  const [scale, setScale] = useState(0.8);
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    setScale(1);
    setOpacity(1);
    
    const timer = setTimeout(() => {
      const hasOnboarded = localStorage.getItem('soundflip_onboarded');
      navigate(hasOnboarded ? '/home' : '/onboarding');
    }, 2500);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-black">
      <div 
        style={{ transform: `scale(${scale})`, opacity, transition: 'all 1.2s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
        className="relative"
      >
        <div className="w-24 h-24 bg-blue-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-500/20">
          <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
          </svg>
        </div>
        
        {/* Animated bars */}
        <div className="flex items-center justify-center gap-1 mt-6 h-8">
          {[1,2,3,4,5].map(i => (
            <div 
              key={i}
              className="w-1.5 bg-blue-400 rounded-full animate-bounce"
              style={{ height: '60%', animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
      
      <div className="absolute bottom-16 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-white">SoundFlip</h1>
        <p className="text-zinc-500 text-sm mt-1">Record. Chop. Beat.</p>
      </div>
    </div>
  );
};

export default SplashScreen;
