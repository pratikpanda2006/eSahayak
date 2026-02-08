
import React from 'react';

interface LogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
}

const Logo: React.FC<LogoProps> = ({ className = "", size = 40, showText = false }) => {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div 
        className="relative flex items-center justify-center overflow-visible" 
        style={{ width: size, height: size, minWidth: size }}
      >
        <style>
          {`
            @keyframes sparkle-rotate {
              0% { transform: rotate(0deg) scale(1); filter: drop-shadow(0 0 5px #10b981); }
              50% { transform: rotate(180deg) scale(1.1); filter: drop-shadow(0 0 15px #34d399); }
              100% { transform: rotate(360deg) scale(1); filter: drop-shadow(0 0 5px #10b981); }
            }
            .animate-sparkle { 
              animation: sparkle-rotate 8s linear infinite; 
            }
          `}
        </style>
        <svg viewBox="0 0 100 100" className="w-full h-full animate-sparkle">
          {/* Main Sparkle Shape */}
          <path 
            d="M50 0 L58 42 L100 50 L58 58 L50 100 L42 58 L0 50 L42 42 Z" 
            fill="url(#sparkle-gradient)" 
          />
          {/* Core Accent */}
          <circle cx="50" cy="50" r="8" fill="white" className="opacity-80" />
          
          <defs>
            <linearGradient id="sparkle-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style={{ stopColor: '#10b981', stopOpacity: 1 }} />
              <stop offset="100%" style={{ stopColor: '#059669', stopOpacity: 1 }} />
            </linearGradient>
          </defs>
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col">
          <span className="text-2xl font-black text-white tracking-tighter -mb-1">eSahayak</span>
          <span className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest italic opacity-80">Smart Kirana Partner</span>
        </div>
      )}
    </div>
  );
};

export default Logo;
