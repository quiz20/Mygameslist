import { useCallback, useEffect, useRef } from 'react';

// Sound effect URLs
const SOUNDS = {
  click: 'https://customer-assets.emergentagent.com/job_gametime-hub-12/artifacts/pygop8qn_clicksoundeffect.mp3',
  startup: 'https://customer-assets.emergentagent.com/job_gametime-hub-12/artifacts/01hcap1i_windows-95.mp3',
  alert: 'https://customer-assets.emergentagent.com/job_gametime-hub-12/artifacts/0qprveqn_interface-efecto.mp3',
};

// Create audio instances once
const audioCache = {};

const getAudio = (soundKey) => {
  if (!audioCache[soundKey] && SOUNDS[soundKey]) {
    audioCache[soundKey] = new Audio(SOUNDS[soundKey]);
    audioCache[soundKey].volume = 0.5;
  }
  return audioCache[soundKey];
};

// Preload all sounds
Object.keys(SOUNDS).forEach(key => getAudio(key));

export const useSoundEffects = () => {
  const hasPlayedStartup = useRef(false);

  const playSound = useCallback((soundKey) => {
    const audio = getAudio(soundKey);
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {
        // Ignore autoplay errors - user hasn't interacted yet
      });
    }
  }, []);

  const playClick = useCallback(() => {
    playSound('click');
  }, [playSound]);

  const playStartup = useCallback(() => {
    if (!hasPlayedStartup.current) {
      hasPlayedStartup.current = true;
      playSound('startup');
    }
  }, [playSound]);

  const playAlert = useCallback(() => {
    playSound('alert');
  }, [playSound]);

  return {
    playClick,
    playStartup,
    playAlert,
    playSound,
  };
};

// Hook to detect when user returns to tab
export const useTabFocus = (onFocus) => {
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        onFocus?.();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [onFocus]);
};

export default useSoundEffects;
