import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton, RetroInput } from '../components/RetroUI';
import Layout from '../components/Layout';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Known crossplay games database (can be expanded)
const CROSSPLAY_GAMES = {
  // Steam AppID -> Xbox Title mappings for crossplay games
  'fortnite': { steam: null, xbox: true, name: 'Fortnite', platforms: ['PC', 'Xbox', 'PlayStation', 'Switch', 'Mobile'] },
  'rocket_league': { steam: 252950, xbox: true, name: 'Rocket League', platforms: ['PC', 'Xbox', 'PlayStation', 'Switch'] },
  'minecraft': { steam: null, xbox: true, name: 'Minecraft', platforms: ['PC', 'Xbox', 'PlayStation', 'Switch', 'Mobile'] },
  'call_of_duty_warzone': { steam: 1962663, xbox: true, name: 'Call of Duty: Warzone', platforms: ['PC', 'Xbox', 'PlayStation'] },
  'apex_legends': { steam: 1172470, xbox: true, name: 'Apex Legends', platforms: ['PC', 'Xbox', 'PlayStation', 'Switch'] },
  'fall_guys': { steam: 1097150, xbox: true, name: 'Fall Guys', platforms: ['PC', 'Xbox', 'PlayStation', 'Switch'] },
  'among_us': { steam: 945360, xbox: true, name: 'Among Us', platforms: ['PC', 'Xbox', 'PlayStation', 'Switch', 'Mobile'] },
  'destiny_2': { steam: 1085660, xbox: true, name: 'Destiny 2', platforms: ['PC', 'Xbox', 'PlayStation'] },
  'overwatch_2': { steam: 2357570, xbox: true, name: 'Overwatch 2', platforms: ['PC', 'Xbox', 'PlayStation', 'Switch'] },
  'sea_of_thieves': { steam: 1172620, xbox: true, name: 'Sea of Thieves', platforms: ['PC', 'Xbox'] },
  'halo_infinite': { steam: 1240440, xbox: true, name: 'Halo Infinite', platforms: ['PC', 'Xbox'] },
  'back_4_blood': { steam: 924970, xbox: true, name: 'Back 4 Blood', platforms: ['PC', 'Xbox', 'PlayStation'] },
  'dead_by_daylight': { steam: 381210, xbox: true, name: 'Dead by Daylight', platforms: ['PC', 'Xbox', 'PlayStation', 'Switch'] },
  'dauntless': { steam: null, xbox: true, name: 'Dauntless', platforms: ['PC', 'Xbox', 'PlayStation', 'Switch'] },
  'smite': { steam: 386360, xbox: true, name: 'SMITE', platforms: ['PC', 'Xbox', 'PlayStation', 'Switch'] },
  'paladins': { steam: 444090, xbox: true, name: 'Paladins', platforms: ['PC', 'Xbox', 'PlayStation', 'Switch'] },
  'no_mans_sky': { steam: 275850, xbox: true, name: "No Man's Sky", platforms: ['PC', 'Xbox', 'PlayStation', 'Switch'] },
  'deep_rock_galactic': { steam: 548430, xbox: true, name: 'Deep Rock Galactic', platforms: ['PC', 'Xbox', 'PlayStation'] },
  'pubg': { steam: 578080, xbox: true, name: 'PUBG: BATTLEGROUNDS', platforms: ['PC', 'Xbox', 'PlayStation'] },
  'knockout_city': { steam: 1301210, xbox: true, name: 'Knockout City', platforms: ['PC', 'Xbox', 'PlayStation', 'Switch'] },
};

// Steam AppIDs that support crossplay
const CROSSPLAY_STEAM_IDS = new Set([
  252950, 1962663, 1172470, 1097150, 945360, 1085660, 2357570, 1172620, 
  1240440, 924970, 381210, 386360, 444090, 275850, 548430, 578080, 1301210
]);

const CrossplayPage = () => {
  const { token } = useAuth();
  const [games, setGames] = useState([]);
  const [crossplayGames, setCrossplayGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCrossplayOnly, setShowCrossplayOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchLibrary();
  }, []);

  useEffect(() => {
    filterCrossplayGames();
  }, [games, showCrossplayOnly, searchTerm]);

  const fetchLibrary = async () => {
    try {
      const response = await fetch(`${API}/games/library`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setGames(data.games || []);
      }
    } catch (error) {
      console.error('Error fetching library:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterCrossplayGames = () => {
    let filtered = [...games];

    // Mark games as crossplay
    filtered = filtered.map(game => ({
      ...game,
      isCrossplay: CROSSPLAY_STEAM_IDS.has(game.appid) || 
                   game.name?.toLowerCase().includes('crossplay') ||
                   checkGameNameMatch(game.name)
    }));

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(game => 
        game.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter crossplay only
    if (showCrossplayOnly) {
      filtered = filtered.filter(game => game.isCrossplay);
    }

    setCrossplayGames(filtered);
  };

  const checkGameNameMatch = (gameName) => {
    if (!gameName) return false;
    const lowerName = gameName.toLowerCase();
    return Object.values(CROSSPLAY_GAMES).some(game => 
      lowerName.includes(game.name.toLowerCase()) ||
      game.name.toLowerCase().includes(lowerName)
    );
  };

  const getCrossplayInfo = (game) => {
    const lowerName = game.name?.toLowerCase() || '';
    for (const [key, info] of Object.entries(CROSSPLAY_GAMES)) {
      if (info.steam === game.appid || 
          lowerName.includes(info.name.toLowerCase()) ||
          info.name.toLowerCase().includes(lowerName)) {
        return info;
      }
    }
    return null;
  };

  const formatPlaytime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    return `${hours}h`;
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <WindowCard title="LOADING.EXE">
            <div className="font-vt text-xl text-center p-8">
              Scanning for crossplay games...
              <div className="animate-blink inline-block ml-2">▌</div>
            </div>
          </WindowCard>
        </div>
      </Layout>
    );
  }

  const crossplayCount = games.filter(g => 
    CROSSPLAY_STEAM_IDS.has(g.appid) || checkGameNameMatch(g.name)
  ).length;

  return (
    <Layout>
      <div className="space-y-6" data-testid="crossplay-page">
        {/* Header */}
        <WindowCard title="CROSSPLAY GAMES.EXE" variant="yellow">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-8">
              <div className="text-center">
                <div className="font-pixel text-2xl text-retro-black">{crossplayCount}</div>
                <div className="font-vt text-lg text-gray-700">CROSSPLAY GAMES</div>
              </div>
              <div className="text-center">
                <div className="font-pixel text-2xl text-retro-black">{games.length}</div>
                <div className="font-vt text-lg text-gray-700">TOTAL GAMES</div>
              </div>
            </div>
            
            {/* Controls */}
            <div className="flex gap-4 flex-wrap items-center">
              <RetroInput
                type="text"
                placeholder="Search games..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-48"
                data-testid="search-crossplay"
              />
              
              {/* Crossplay Toggle */}
              <div className="flex items-center gap-2">
                <label className="font-vt text-lg text-black">CROSSPLAY ONLY:</label>
                <button
                  onClick={() => setShowCrossplayOnly(!showCrossplayOnly)}
                  className={`w-16 h-8 border-2 ${
                    showCrossplayOnly 
                      ? 'bg-retro-yellow border-yellow-600' 
                      : 'bg-win-grey border-win-border-dark'
                  } flex items-center transition-none`}
                  data-testid="crossplay-toggle"
                >
                  <div className={`w-6 h-6 bg-white border border-black transition-none ${
                    showCrossplayOnly ? 'ml-8' : 'ml-1'
                  }`} />
                </button>
              </div>
            </div>
          </div>
        </WindowCard>

        {/* Info Box */}
        <WindowCard title="WHAT IS CROSSPLAY?" variant="teal">
          <div className="font-vt text-lg text-black">
            <p className="mb-2">
              🌐 <strong>Crossplay</strong> games allow players on different platforms (PC, Xbox, PlayStation, Switch) to play together!
            </p>
            <p>
              Games marked with 🌐 support cross-platform multiplayer. Perfect for playing with friends on different systems.
            </p>
          </div>
        </WindowCard>

        {/* Games Grid */}
        <WindowCard title={`SHOWING ${crossplayGames.length} GAMES`} variant="default">
          {crossplayGames.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {crossplayGames.map((game) => {
                const crossplayInfo = getCrossplayInfo(game);
                const isCrossplay = game.isCrossplay;
                
                return (
                  <div 
                    key={game.appid}
                    className={`bg-white border-2 ${
                      isCrossplay ? 'border-green-500' : 'border-win-border-dark'
                    } hover:border-retro-yellow transition-none`}
                  >
                    {/* Game Image */}
                    <div className="relative">
                      <img 
                        src={game.img_logo_url} 
                        alt={game.name}
                        className="w-full h-32 object-cover"
                        onError={(e) => {
                          e.target.src = 'https://via.placeholder.com/460x215/C0C0C0/000000?text=No+Image';
                        }}
                      />
                      {isCrossplay && (
                        <div className="absolute top-2 right-2 bg-green-500 text-white font-vt text-sm px-2 py-1 flex items-center gap-1">
                          🌐 CROSSPLAY
                        </div>
                      )}
                    </div>
                    
                    {/* Game Info */}
                    <div className="p-3">
                      <h3 className="font-vt text-xl text-black truncate mb-2" title={game.name}>
                        {game.name}
                      </h3>
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-courier text-sm text-gray-700">
                          ⏱️ {formatPlaytime(game.playtime_forever)}
                        </div>
                      </div>
                      
                      {/* Crossplay Platforms */}
                      {crossplayInfo && (
                        <div className="mt-2 pt-2 border-t border-gray-300">
                          <div className="font-vt text-sm text-gray-600 mb-1">PLATFORMS:</div>
                          <div className="flex flex-wrap gap-1">
                            {crossplayInfo.platforms.map(platform => (
                              <span 
                                key={platform}
                                className="bg-retro-black text-retro-yellow text-xs px-2 py-1 font-vt"
                              >
                                {platform}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="font-vt text-xl text-gray-600 text-center p-8">
              {searchTerm || showCrossplayOnly 
                ? 'No games found matching your filters' 
                : 'No games in library'}
            </div>
          )}
        </WindowCard>

        {/* Known Crossplay Games Reference */}
        <WindowCard title="POPULAR CROSSPLAY GAMES" variant="default">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {Object.values(CROSSPLAY_GAMES).slice(0, 12).map((game, idx) => (
              <div 
                key={idx}
                className="bg-green-100 border border-green-500 p-2 text-center"
              >
                <div className="font-vt text-sm text-black truncate" title={game.name}>
                  {game.name}
                </div>
                <div className="font-courier text-xs text-gray-600">
                  {game.platforms.length} platforms
                </div>
              </div>
            ))}
          </div>
        </WindowCard>
      </div>
    </Layout>
  );
};

export default CrossplayPage;
