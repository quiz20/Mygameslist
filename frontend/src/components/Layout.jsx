import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { RetroButton, MarqueeBanner } from './RetroUI';
import DonationSection from './DonationSection';
import { useSoundEffects, useTabFocus } from '../hooks/useSoundEffects';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Layout = ({ children, siteBackground }) => {
  const { user, platform, logout, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showStartMenu, setShowStartMenu] = useState(false);
  const [siteBgColor, setSiteBgColor] = useState(siteBackground || '#000000');
  const { playClick, playAlert } = useSoundEffects();

  // Fetch site background on mount
  useEffect(() => {
    if (token && !siteBackground) {
      fetchSiteBackground();
    }
  }, [token]);

  // Update when prop changes
  useEffect(() => {
    if (siteBackground) {
      setSiteBgColor(siteBackground);
    }
  }, [siteBackground]);

  const fetchSiteBackground = async () => {
    try {
      const response = await fetch(`${API}/profile/background`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setSiteBgColor(data.site_background_color || '#000000');
      }
    } catch (error) {
      console.error('Error fetching site background:', error);
    }
  };

  // Play alert sound when user returns to tab
  useTabFocus(() => {
    playAlert();
  });

  const handleLogout = () => {
    playClick();
    logout();
    navigate('/');
  };

  const handleNavClick = () => {
    playClick();
  };

  const isActive = (path) => location.pathname === path;

  const getPlatformIcon = () => {
    return platform === 'xbox' ? '🟢' : '🔵';
  };

  return (
    <div className="min-h-screen flex flex-col pb-12" style={{ backgroundColor: siteBgColor }}>
      {/* Marquee Banner */}
      <MarqueeBanner>
        ★★★ MYGAMESLIST ★★★ LOGGED IN AS: {user?.personaname?.toUpperCase() || user?.gamertag?.toUpperCase()} ★★★ 
        COMPARE YOUR COLLECTION WITH FRIENDS ★★★ FIND CROSSPLAY GAMES ★★★
      </MarqueeBanner>

      {/* Navigation Bar */}
      <nav className="bg-win-grey border-b-2 border-win-border-dark px-2 md:px-4 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo */}
          <Link to="/dashboard" className="flex items-center gap-1 md:gap-2 flex-shrink-0">
            <span className="font-pixel text-xs md:text-sm text-retro-black">MGL</span>
            <span className="text-base md:text-lg">{getPlatformIcon()}</span>
          </Link>

          {/* Nav Links - Scrollable on mobile */}
          <div className="flex items-center gap-1 md:gap-2 overflow-x-auto scrollbar-hide px-2">
            <Link to="/dashboard" onClick={handleNavClick}>
              <RetroButton 
                className={`text-xs md:text-sm whitespace-nowrap ${isActive('/dashboard') ? 'bg-retro-yellow' : ''}`}
                data-testid="nav-dashboard"
              >
                📊 <span className="hidden sm:inline">DASHBOARD</span>
              </RetroButton>
            </Link>
            <Link to="/library" onClick={handleNavClick}>
              <RetroButton 
                className={`text-xs md:text-sm whitespace-nowrap ${isActive('/library') ? 'bg-retro-yellow' : ''}`}
                data-testid="nav-library"
              >
                📁 <span className="hidden sm:inline">LIBRARY</span>
              </RetroButton>
            </Link>
            <Link to="/friends" onClick={handleNavClick}>
              <RetroButton 
                className={`text-xs md:text-sm whitespace-nowrap ${isActive('/friends') ? 'bg-retro-yellow' : ''}`}
                data-testid="nav-friends"
              >
                👥 <span className="hidden sm:inline">FRIENDS</span>
              </RetroButton>
            </Link>
            <Link to="/compare" onClick={handleNavClick}>
              <RetroButton 
                className={`text-xs md:text-sm whitespace-nowrap ${isActive('/compare') ? 'bg-retro-yellow' : ''}`}
                data-testid="nav-compare"
              >
                🔄 <span className="hidden sm:inline">COMPARE</span>
              </RetroButton>
            </Link>
            <Link to="/crossplay" onClick={handleNavClick}>
              <RetroButton 
                className={`text-xs md:text-sm whitespace-nowrap ${isActive('/crossplay') ? 'bg-retro-yellow' : ''}`}
                data-testid="nav-crossplay"
              >
                🌐 <span className="hidden sm:inline">CROSSPLAY</span>
              </RetroButton>
            </Link>
            <Link to="/suggestions" onClick={handleNavClick}>
              <RetroButton 
                className={`text-xs md:text-sm whitespace-nowrap ${isActive('/suggestions') ? 'bg-retro-yellow' : ''}`}
                data-testid="nav-suggestions"
              >
                💡 <span className="hidden sm:inline">SUGGEST</span>
              </RetroButton>
            </Link>
            <Link to="/deals" onClick={handleNavClick}>
              <RetroButton 
                className={`text-xs md:text-sm whitespace-nowrap ${isActive('/deals') ? 'bg-retro-yellow' : ''}`}
                data-testid="nav-deals"
              >
                💰 <span className="hidden sm:inline">DEALS</span>
              </RetroButton>
            </Link>
          </div>

          {/* User Info - Hidden on mobile, show in Start menu instead */}
          <div className="hidden md:flex items-center gap-3">
            <img 
              src={user?.avatar || user?.avatarfull || 'https://via.placeholder.com/32'} 
              alt={user?.personaname || user?.gamertag}
              className="w-8 h-8 border-2 border-black"
            />
            <span className="font-vt text-lg text-black hidden md:block">
              {user?.personaname || user?.gamertag}
            </span>
            <RetroButton 
              onClick={handleLogout} 
              className="text-sm"
              data-testid="logout-btn"
            >
              LOGOUT
            </RetroButton>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
        {children}
        
        {/* Donation Section at bottom */}
        <div className="mt-8">
          <DonationSection />
        </div>
      </main>

      {/* Taskbar */}
      <div className="fixed bottom-0 left-0 right-0 bg-win-grey border-t-2 border-win-border-light px-2 py-1 flex items-center justify-between z-50">
        {/* Start Button */}
        <div className="relative">
          <button 
            onClick={() => { playClick(); setShowStartMenu(!showStartMenu); }}
            className="bg-win-grey px-4 py-1 font-pixel text-xs border-t-2 border-l-2 border-win-border-light border-b-2 border-r-2 border-b-win-border-dark border-r-win-border-dark active:border-t-win-border-dark active:border-l-win-border-dark active:border-b-win-border-light active:border-r-win-border-light flex items-center gap-2"
            data-testid="start-btn"
          >
            <span className="text-retro-yellow">▶</span>
            START
          </button>

          {/* Start Menu */}
          {showStartMenu && (
            <div className="absolute bottom-full left-0 mb-1 bg-win-grey border-t-2 border-l-2 border-win-border-light border-b-2 border-r-2 border-b-win-border-dark border-r-win-border-dark w-48 shadow-retro">
              <div className="bg-gradient-to-r from-blue-800 to-blue-400 px-2 py-4 text-white font-pixel text-xs writing-mode-vertical transform -rotate-180" style={{ writingMode: 'vertical-lr' }}>
                MYGAMESLIST
              </div>
              <div className="p-1">
                <Link 
                  to="/dashboard" 
                  onClick={() => { playClick(); setShowStartMenu(false); }}
                  className="block px-4 py-2 font-vt text-lg hover:bg-blue-800 hover:text-white"
                >
                  📊 Dashboard
                </Link>
                <Link 
                  to="/library" 
                  onClick={() => { playClick(); setShowStartMenu(false); }}
                  className="block px-4 py-2 font-vt text-lg hover:bg-blue-800 hover:text-white"
                >
                  📁 My Library
                </Link>
                <Link 
                  to="/friends" 
                  onClick={() => { playClick(); setShowStartMenu(false); }}
                  className="block px-4 py-2 font-vt text-lg hover:bg-blue-800 hover:text-white"
                >
                  👥 Friends
                </Link>
                <Link 
                  to="/compare" 
                  onClick={() => { playClick(); setShowStartMenu(false); }}
                  className="block px-4 py-2 font-vt text-lg hover:bg-blue-800 hover:text-white"
                >
                  🔄 Compare Games
                </Link>
                <Link 
                  to="/crossplay" 
                  onClick={() => { playClick(); setShowStartMenu(false); }}
                  className="block px-4 py-2 font-vt text-lg hover:bg-blue-800 hover:text-white"
                >
                  🌐 Crossplay Games
                </Link>
                <Link 
                  to="/suggestions" 
                  onClick={() => { playClick(); setShowStartMenu(false); }}
                  className="block px-4 py-2 font-vt text-lg hover:bg-blue-800 hover:text-white"
                >
                  💡 Suggestions
                </Link>
                <Link 
                  to="/wishlist" 
                  onClick={() => { playClick(); setShowStartMenu(false); }}
                  className="block px-4 py-2 font-vt text-lg hover:bg-blue-800 hover:text-white"
                >
                  🎁 Wishlist
                </Link>
                <Link 
                  to="/deals" 
                  onClick={() => { playClick(); setShowStartMenu(false); }}
                  className="block px-4 py-2 font-vt text-lg hover:bg-blue-800 hover:text-white"
                >
                  💰 Deals
                </Link>
                <div className="border-t border-win-border-dark my-1" />
                <Link 
                  to="/settings" 
                  onClick={() => { playClick(); setShowStartMenu(false); }}
                  className="block px-4 py-2 font-vt text-lg hover:bg-blue-800 hover:text-white"
                >
                  ⚙️ Settings
                </Link>
                <button 
                  onClick={() => { playClick(); setShowStartMenu(false); handleLogout(); }}
                  className="block w-full text-left px-4 py-2 font-vt text-lg hover:bg-blue-800 hover:text-white"
                >
                  🚪 Logout
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick Launch */}
        <div className="flex items-center gap-1">
          <Link to="/dashboard" onClick={handleNavClick} className="p-1 hover:bg-win-border-dark">
            <span className="text-lg">📊</span>
          </Link>
          <Link to="/library" onClick={handleNavClick} className="p-1 hover:bg-win-border-dark">
            <span className="text-lg">📁</span>
          </Link>
          <Link to="/crossplay" onClick={handleNavClick} className="p-1 hover:bg-win-border-dark">
            <span className="text-lg">🌐</span>
          </Link>
        </div>

        {/* System Tray */}
        <div className="flex items-center gap-2 bg-win-grey border-t-2 border-l-2 border-win-border-dark border-b-2 border-r-2 border-b-win-border-light border-r-win-border-light px-2 py-1">
          <a 
            href="https://app.emergent.sh/?utm_source=emergent-badge" 
            target="_blank" 
            rel="noopener noreferrer"
            className="font-vt text-xs text-gray-600 hover:text-black flex items-center gap-1"
            title="Made with Emergent"
          >
            ⚡
          </a>
          <span className="font-vt text-sm text-black">
            {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      {/* Scanlines overlay */}
      <div className="scanlines pointer-events-none fixed inset-0" />
    </div>
  );
};

export default Layout;
