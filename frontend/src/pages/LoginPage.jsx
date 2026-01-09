import React, { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton, MarqueeBanner } from '../components/RetroUI';
import { useSoundEffects } from '../hooks/useSoundEffects';

const LoginPage = () => {
  const { login, loginXbox, loginDiscord } = useAuth();
  const { playClick, playStartup } = useSoundEffects();

  // Play Windows 95 startup sound when page loads
  useEffect(() => {
    // Small delay to ensure user has interacted with page
    const timer = setTimeout(() => {
      playStartup();
    }, 500);
    return () => clearTimeout(timer);
  }, [playStartup]);

  const handleSteamLogin = () => {
    playClick();
    login();
  };

  const handleXboxLogin = () => {
    playClick();
    loginXbox();
  };

  const handleDiscordLogin = () => {
    playClick();
    loginDiscord();
  };

  return (
    <div className="min-h-screen bg-retro-black flex flex-col">
      {/* Marquee */}
      <MarqueeBanner>
        ★★★ WELCOME TO MYGAMESLIST ★★★ THE ULTIMATE GAME LIBRARY TRACKER ★★★ STEAM + XBOX + DISCORD SUPPORT ★★★ COMPARE YOUR GAMES WITH FRIENDS ★★★ TRACK YOUR ACHIEVEMENTS ★★★
      </MarqueeBanner>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-lg">
          <WindowCard title="MYGAMESLIST.EXE" variant="yellow">
            <div className="text-center">
              {/* Logo/Title */}
              <h1 className="font-pixel text-xl md:text-2xl text-retro-black mb-4 md:mb-6">
                MYGAMESLIST
              </h1>

              {/* Custom Logo Image */}
              <div className="border-4 border-dashed border-retro-black p-4 md:p-6 mb-4 md:mb-6 bg-white">
                <img 
                  src="https://customer-assets.emergentagent.com/job_nineties-gamehub/artifacts/xf2y5ows_Seijo%20stuido%20dark%20them.png" 
                  alt="MyGamesList Logo" 
                  className="w-28 h-28 md:w-40 md:h-40 mx-auto mb-3 md:mb-4 object-contain"
                />
                <p className="font-courier text-xs md:text-sm text-gray-800">
                  Connect your Steam, Xbox, or Discord account to view your games,
                  track playtime, compare with friends, and more!
                </p>
              </div>

              {/* Features list - Hidden on very small screens */}
              <div className="hidden sm:block text-left mb-4 md:mb-6 bg-retro-black text-retro-yellow p-3 md:p-4 font-vt text-base md:text-lg">
                <div className="mb-1 md:mb-2">▶ View your complete game library</div>
                <div className="mb-1 md:mb-2">▶ Track hours played</div>
                <div className="mb-1 md:mb-2">▶ Compare games with friends</div>
                <div className="mb-1 md:mb-2">▶ Achievement tracking</div>
                <div className="mb-1 md:mb-2">▶ Find crossplay games</div>
                <div>▶ Steam + Xbox + Discord support</div>
              </div>

              {/* Login Buttons */}
              <div className="space-y-3">
                <RetroButton 
                  onClick={handleSteamLogin} 
                  variant="steam"
                  className="w-full text-lg md:text-xl py-2 md:py-3"
                  data-testid="steam-login-btn"
                >
                  🎮 LOGIN WITH STEAM
                </RetroButton>
                
                {/* Xbox Button with BETA tag */}
                <div className="relative">
                  <RetroButton 
                    onClick={handleXboxLogin} 
                    variant="xbox"
                    className="w-full text-lg md:text-xl py-2 md:py-3"
                    data-testid="xbox-login-btn"
                  >
                    🎮 LOGIN WITH XBOX
                  </RetroButton>
                  {/* BETA Tag */}
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs px-2 py-0.5 font-pixel transform rotate-12 border border-red-700 shadow-md">
                    BETA
                  </span>
                </div>

                <RetroButton 
                  onClick={handleDiscordLogin} 
                  variant="discord"
                  className="w-full text-lg md:text-xl py-2 md:py-3"
                  data-testid="discord-login-btn"
                >
                  💬 LOGIN WITH DISCORD
                </RetroButton>
              </div>

              {/* Footer */}
              <div className="mt-4 md:mt-6 font-vt text-xs md:text-sm text-gray-600">
                <p>Powered by Steam, Xbox & Discord APIs</p>
                <p className="animate-blink inline-block">▌</p>
              </div>
            </div>
          </WindowCard>

          {/* System Info Box */}
          <div className="mt-3 md:mt-4 bg-win-grey p-2 border-t-2 border-l-2 border-win-border-light border-b-2 border-r-2 border-b-win-border-dark border-r-win-border-dark">
            <div className="font-vt text-xs md:text-sm text-black">
              <span className="text-blue-800">C:\MYGAMESLIST&gt;</span> Ready to connect...
            </div>
          </div>
        </div>
      </div>

      {/* Scanlines overlay */}
      <div className="scanlines pointer-events-none fixed inset-0" />
    </div>
  );
};

export default LoginPage;
