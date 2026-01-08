import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { WindowCard, RetroButton, MarqueeBanner } from '../components/RetroUI';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ShareProfile = () => {
  const { shareCode } = useParams();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchSharedProfile();
  }, [shareCode]);

  const fetchSharedProfile = async () => {
    try {
      const response = await fetch(`${API}/profile/share/${shareCode}`);
      if (response.ok) {
        const data = await response.json();
        setProfileData(data);
      } else {
        setError('Profile not found or link has expired');
      }
    } catch (err) {
      console.error('Error fetching shared profile:', err);
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const formatPlaytime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    if (hours >= 1000) return `${(hours / 1000).toFixed(1)}k hrs`;
    return `${hours} hrs`;
  };

  const getPlatformBadge = (platform) => {
    if (platform === 'xbox') {
      return <span className="bg-green-600 text-white text-xs px-2 py-1 font-vt">XBOX</span>;
    }
    if (platform === 'discord') {
      return <span className="bg-indigo-600 text-white text-xs px-2 py-1 font-vt">DISCORD</span>;
    }
    return <span className="bg-blue-600 text-white text-xs px-2 py-1 font-vt">STEAM</span>;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-retro-black flex flex-col">
        <MarqueeBanner>
          ★★★ MYGAMESLIST ★★★ SHARED PROFILE ★★★
        </MarqueeBanner>
        <div className="flex-1 flex items-center justify-center p-8">
          <WindowCard title="LOADING.EXE">
            <div className="font-vt text-xl text-center p-8">
              Loading shared profile...
              <div className="animate-blink inline-block ml-2">▌</div>
            </div>
          </WindowCard>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-retro-black flex flex-col">
        <MarqueeBanner>
          ★★★ MYGAMESLIST ★★★ SHARED PROFILE ★★★
        </MarqueeBanner>
        <div className="flex-1 flex items-center justify-center p-8">
          <WindowCard title="ERROR.EXE" variant="yellow">
            <div className="font-vt text-xl text-center p-8 text-red-600">
              ⚠️ {error}
            </div>
            <div className="text-center">
              <a href="/">
                <RetroButton variant="primary">
                  GO TO MYGAMESLIST
                </RetroButton>
              </a>
            </div>
          </WindowCard>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-retro-black flex flex-col">
      <MarqueeBanner>
        ★★★ MYGAMESLIST ★★★ VIEWING {profileData.user.personaname?.toUpperCase()}'S PROFILE ★★★
      </MarqueeBanner>

      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
        {/* Profile Card */}
        <WindowCard title="SHARED PROFILE" variant="yellow" className="mb-6">
          <div className="flex items-center gap-6">
            <img 
              src={profileData.user.avatar} 
              alt={profileData.user.personaname}
              className="w-24 h-24 border-4 border-retro-black"
            />
            <div>
              <h1 className="font-pixel text-xl text-retro-black mb-2">
                {profileData.user.personaname}
              </h1>
              <div className="flex items-center gap-2 mb-2">
                {getPlatformBadge(profileData.user.platform)}
                {profileData.user.discord_username && (
                  <span className="bg-indigo-600 text-white text-xs px-2 py-1 font-vt">
                    Discord: {profileData.user.discord_username}
                  </span>
                )}
              </div>
              <div className="font-vt text-lg text-gray-700">
                {profileData.total_games} games in library
              </div>
            </div>
          </div>
        </WindowCard>

        {/* Top Games */}
        <WindowCard title="TOP GAMES" variant="teal">
          {profileData.games.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {profileData.games.map((game, index) => (
                <div 
                  key={game.appid}
                  className="flex items-center gap-3 bg-white p-2 border border-win-border-dark"
                >
                  <span className="font-pixel text-lg text-gray-500 w-6">
                    #{index + 1}
                  </span>
                  <img 
                    src={game.img_logo_url} 
                    alt={game.name}
                    className="w-20 h-10 object-cover border border-black"
                    onError={(e) => {
                      e.target.src = 'https://via.placeholder.com/460x215/C0C0C0/000000?text=No+Image';
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-vt text-lg text-black truncate">{game.name}</div>
                    <div className="font-courier text-sm text-gray-600">
                      {formatPlaytime(game.playtime_forever)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="font-vt text-xl text-gray-600 text-center p-8">
              No games to display
            </div>
          )}
        </WindowCard>

        {/* CTA */}
        <div className="mt-6 text-center">
          <WindowCard title="JOIN MYGAMESLIST" variant="default">
            <p className="font-vt text-lg text-black mb-4">
              Want to share your own gaming profile? Create an account!
            </p>
            <a href="http://ninetiesgamehub.com">
              <RetroButton variant="primary" className="text-xl">
                🎮 GET STARTED
              </RetroButton>
            </a>
          </WindowCard>
        </div>
      </div>

      {/* Scanlines overlay */}
      <div className="scanlines pointer-events-none fixed inset-0" />
    </div>
  );
};

export default ShareProfile;
