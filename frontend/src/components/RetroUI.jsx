import React, { useCallback, useEffect } from 'react';

// Sound effect URL
const CLICK_SOUND_URL = 'https://customer-assets.emergentagent.com/job_gametime-hub-12/artifacts/pygop8qn_clicksoundeffect.mp3';

// Create a single audio instance for clicks
let clickAudio = null;
const getClickAudio = () => {
  if (!clickAudio) {
    clickAudio = new Audio(CLICK_SOUND_URL);
    clickAudio.volume = 0.3;
  }
  return clickAudio;
};

// Play click sound function
const playClickSound = () => {
  try {
    const audio = getClickAudio();
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } catch (e) {}
};

// Windows 95 style button - now with automatic click sound
export const RetroButton = ({ children, onClick, disabled, variant = 'default', className = '', noSound = false, ...props }) => {
  const baseClasses = "px-4 py-2 font-vt text-xl uppercase tracking-wider transition-none active:translate-y-px";
  
  const variants = {
    default: "bg-win-grey text-black border-t-2 border-l-2 border-win-border-light border-b-2 border-r-2 border-b-win-border-dark border-r-win-border-dark active:border-t-win-border-dark active:border-l-win-border-dark active:border-b-win-border-light active:border-r-win-border-light hover:bg-retro-yellow",
    primary: "bg-retro-yellow text-black border-t-2 border-l-2 border-yellow-300 border-b-2 border-r-2 border-b-yellow-700 border-r-yellow-700 active:border-t-yellow-700 active:border-l-yellow-700 active:border-b-yellow-300 active:border-r-yellow-300",
    danger: "bg-red-500 text-white border-t-2 border-l-2 border-red-300 border-b-2 border-r-2 border-b-red-700 border-r-red-700",
    steam: "bg-blue-900 text-white border-t-2 border-l-2 border-blue-700 border-b-2 border-r-2 border-b-blue-950 border-r-blue-950 hover:bg-blue-800",
    xbox: "bg-green-600 text-white border-t-2 border-l-2 border-green-400 border-b-2 border-r-2 border-b-green-800 border-r-green-800 hover:bg-green-500",
    discord: "bg-indigo-600 text-white border-t-2 border-l-2 border-indigo-400 border-b-2 border-r-2 border-b-indigo-800 border-r-indigo-800 hover:bg-indigo-500"
  };

  const handleClick = (e) => {
    if (!disabled && !noSound) {
      playClickSound();
    }
    if (onClick) {
      onClick(e);
    }
  };

  return (
    <button
      className={`${baseClasses} ${variants[variant]} ${className} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      onClick={handleClick}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
};

// Windows 95 style window card
export const WindowCard = ({ title, children, onClose, variant = 'default', className = '' }) => {
  const titleBarVariants = {
    default: "bg-gradient-to-r from-blue-800 to-blue-400 text-white",
    yellow: "bg-gradient-to-r from-retro-black to-retro-yellow text-black",
    teal: "bg-gradient-to-r from-win-teal to-teal-400 text-white",
    discord: "bg-gradient-to-r from-indigo-800 to-indigo-400 text-white"
  };

  return (
    <div className={`bg-win-grey shadow-retro border-t-2 border-l-2 border-win-border-light border-b-2 border-r-2 border-b-win-border-dark border-r-win-border-dark ${className}`}>
      <div className={`${titleBarVariants[variant]} px-2 py-1 font-pixel text-xs flex justify-between items-center`}>
        <span className="truncate">{title}</span>
        <div className="flex gap-1">
          <button 
            className="w-4 h-4 bg-win-grey border border-win-border-dark flex items-center justify-center text-black text-xs font-bold hover:bg-red-500 hover:text-white"
            aria-label="Minimize"
          >
            _
          </button>
          <button 
            className="w-4 h-4 bg-win-grey border border-win-border-dark flex items-center justify-center text-black text-xs font-bold hover:bg-red-500 hover:text-white"
            aria-label="Maximize"
          >
            □
          </button>
          {onClose && (
            <button 
              onClick={onClose}
              className="w-4 h-4 bg-win-grey border border-win-border-dark flex items-center justify-center text-black text-xs font-bold hover:bg-red-500 hover:text-white"
              aria-label="Close"
            >
              ×
            </button>
          )}
        </div>
      </div>
      <div className="p-4">
        {children}
      </div>
    </div>
  );
};

// Windows 95 style input
export const RetroInput = ({ className = '', ...props }) => {
  return (
    <input
      className={`bg-white p-2 font-courier border-t-2 border-l-2 border-win-border-dark border-b-2 border-r-2 border-b-win-border-light border-r-win-border-light focus:outline-none focus:bg-yellow-50 ${className}`}
      {...props}
    />
  );
};

// Progress bar with Win95 style
export const RetroProgress = ({ value, max = 100, showLabel = true, className = '' }) => {
  const percentage = Math.min((value / max) * 100, 100);
  
  return (
    <div className={`${className}`}>
      <div className="bg-win-grey p-1 border-t-2 border-l-2 border-win-border-dark border-b-2 border-r-2 border-b-win-border-light border-r-win-border-light">
        <div 
          className="h-4 bg-win-teal transition-none"
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <div className="text-center font-vt text-lg mt-1">{Math.round(percentage)}%</div>
      )}
    </div>
  );
};

// Taskbar at bottom
export const Taskbar = ({ children }) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-win-grey border-t-2 border-win-border-light px-2 py-1 flex items-center gap-2 z-50">
      {children}
    </div>
  );
};

// Start button
export const StartButton = ({ onClick }) => {
  return (
    <button 
      onClick={onClick}
      className="bg-win-grey px-4 py-1 font-pixel text-xs border-t-2 border-l-2 border-win-border-light border-b-2 border-r-2 border-b-win-border-dark border-r-win-border-dark active:border-t-win-border-dark active:border-l-win-border-dark active:border-b-win-border-light active:border-r-win-border-light flex items-center gap-2"
    >
      <span className="text-retro-yellow">▶</span>
      START
    </button>
  );
};

// Marquee banner
export const MarqueeBanner = ({ children }) => {
  return (
    <div className="bg-retro-yellow text-black font-pixel text-xs py-2 overflow-hidden whitespace-nowrap border-b-4 border-black">
      <div className="animate-marquee inline-block">
        {children}
      </div>
    </div>
  );
};

// Status indicator
export const StatusIndicator = ({ online }) => {
  return (
    <span className={`inline-block w-3 h-3 ${online ? 'bg-green-500' : 'bg-gray-500'} border border-black`} />
  );
};

// Retro divider
export const RetroDivider = () => {
  return (
    <div className="my-4 border-t-2 border-win-border-dark border-b-2 border-b-win-border-light h-0" />
  );
};
