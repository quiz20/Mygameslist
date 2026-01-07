import React from 'react';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton, MarqueeBanner } from '../components/RetroUI';

const LoginPage = () => {
  const { login } = useAuth();

  return (
    <div className="min-h-screen bg-retro-black flex flex-col">
      {/* Marquee */}
      <MarqueeBanner>
        ★★★ WELCOME TO MY GAMES LIST ★★★ THE ULTIMATE STEAM LIBRARY TRACKER ★★★ COMPARE YOUR GAMES WITH FRIENDS ★★★ TRACK YOUR ACHIEVEMENTS ★★★ 90s STYLE BABY! ★★★
      </MarqueeBanner>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-lg">
          <WindowCard title="MY GAMES LIST.EXE" variant="yellow">
            <div className="text-center">
              {/* Logo/Title */}
              <h1 className="font-pixel text-2xl text-retro-black mb-2">
                MY GAMES LIST
              </h1>
              <p className="font-vt text-2xl text-gray-700 mb-6">
                ~ 90's EDITION ~
              </p>

              {/* Decorative pixel art border */}
              <div className="border-4 border-dashed border-retro-black p-6 mb-6 bg-white">
                <img 
                  src="https://images.pexels.com/photos/2728255/pexels-photo-2728255.jpeg" 
                  alt="Gaming" 
                  className="w-32 h-32 mx-auto mb-4 object-cover border-4 border-retro-black"
                  style={{ imageRendering: 'pixelated' }}
                />
                <p className="font-courier text-sm text-gray-800">
                  Connect your Steam account to view your games,
                  track playtime, compare with friends, and more!
                </p>
              </div>

              {/* Features list */}
              <div className="text-left mb-6 bg-retro-black text-retro-yellow p-4 font-vt text-lg">
                <div className="mb-2">▶ View your complete game library</div>
                <div className="mb-2">▶ Track hours played</div>
                <div className="mb-2">▶ Compare games with friends</div>
                <div className="mb-2">▶ Achievement tracking</div>
                <div>▶ Recent playtime stats</div>
              </div>

              {/* Login Button */}
              <RetroButton 
                onClick={login} 
                variant="primary"
                className="w-full text-xl py-3"
                data-testid="steam-login-btn"
              >
                🎮 LOGIN WITH STEAM
              </RetroButton>

              {/* Footer */}
              <div className="mt-6 font-vt text-sm text-gray-600">
                <p>Powered by Steam Web API</p>
                <p className="animate-blink inline-block">▌</p>
              </div>
            </div>
          </WindowCard>

          {/* System Info Box */}
          <div className="mt-4 bg-win-grey p-2 border-t-2 border-l-2 border-win-border-light border-b-2 border-r-2 border-b-win-border-dark border-r-win-border-dark">
            <div className="font-vt text-sm text-black">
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
