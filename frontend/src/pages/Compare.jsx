import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton, RetroInput } from '../components/RetroUI';
import Layout from '../components/Layout';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Compare = () => {
  const { token } = useAuth();
  const { steamid: paramSteamId } = useParams();
  const [targetSteamId, setTargetSteamId] = useState(paramSteamId || '');
  const [compareData, setCompareData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('shared');

  useEffect(() => {
    if (paramSteamId) {
      compareGames(paramSteamId);
    }
  }, [paramSteamId]);

  const compareGames = async (steamid) => {
    if (!steamid) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API}/games/compare/${steamid}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setCompareData(data);
      } else {
        const errData = await response.json();
        setError(errData.detail || 'Failed to compare games. Make sure the profile is public.');
      }
    } catch (error) {
      console.error('Error comparing games:', error);
      setError('Failed to compare games. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompare = () => {
    if (targetSteamId) {
      compareGames(targetSteamId);
    }
  };

  const formatPlaytime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    return `${hours}h`;
  };

  const GameCard = ({ game }) => (
    <div className="bg-white border border-win-border-dark hover:border-retro-yellow transition-none p-2">
      <img 
        src={game.img_logo_url} 
        alt={game.name}
        className="w-full h-20 object-cover border border-black mb-2"
        onError={(e) => {
          e.target.src = 'https://via.placeholder.com/460x215/C0C0C0/000000?text=No+Image';
        }}
      />
      <div className="font-vt text-sm text-black truncate" title={game.name}>
        {game.name}
      </div>
      <div className="font-courier text-xs text-gray-600">
        {formatPlaytime(game.playtime_forever)}
      </div>
    </div>
  );

  return (
    <Layout>
      <div className="space-y-6" data-testid="compare-page">
        {/* Search Header */}
        <WindowCard title="COMPARE GAMES.EXE" variant="yellow">
          <div className="space-y-4">
            <p className="font-vt text-lg text-black">
              Enter a Steam ID or Profile URL to compare your game library with another user.
            </p>
            
            <div className="flex gap-4 flex-wrap">
              <RetroInput
                type="text"
                placeholder="Enter Steam ID (e.g., 76561198...)"
                value={targetSteamId}
                onChange={(e) => setTargetSteamId(e.target.value)}
                className="flex-1 min-w-64"
                data-testid="steamid-input"
              />
              <RetroButton 
                onClick={handleCompare} 
                variant="primary"
                disabled={loading || !targetSteamId}
                data-testid="compare-btn"
              >
                {loading ? 'COMPARING...' : '🔄 COMPARE'}
              </RetroButton>
            </div>

            {error && (
              <div className="bg-red-100 border-2 border-red-500 p-3 font-vt text-lg text-red-700">
                ⚠️ {error}
              </div>
            )}
          </div>
        </WindowCard>

        {/* Loading State */}
        {loading && (
          <WindowCard title="ANALYZING.EXE">
            <div className="font-vt text-xl text-center p-8">
              Comparing game libraries...
              <div className="animate-blink inline-block ml-2">▌</div>
            </div>
          </WindowCard>
        )}

        {/* Results */}
        {compareData && !loading && (
          <>
            {/* Target User Info */}
            <WindowCard title="COMPARING WITH" variant="teal">
              <div className="flex items-center gap-4">
                <img 
                  src={compareData.target_user.avatar} 
                  alt={compareData.target_user.personaname}
                  className="w-16 h-16 border-2 border-black"
                />
                <div>
                  <h3 className="font-pixel text-lg text-black">
                    {compareData.target_user.personaname}
                  </h3>
                  <div className="font-courier text-sm text-gray-700">
                    Steam ID: {compareData.target_user.steamid}
                  </div>
                </div>
              </div>
            </WindowCard>

            {/* Stats Summary */}
            <WindowCard title="COMPARISON STATS" variant="default">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div 
                  className={`p-4 cursor-pointer ${activeTab === 'shared' ? 'bg-retro-yellow' : 'bg-green-100'}`}
                  onClick={() => setActiveTab('shared')}
                >
                  <div className="font-pixel text-2xl text-black">
                    {compareData.stats.shared_count}
                  </div>
                  <div className="font-vt text-lg text-gray-700">SHARED GAMES</div>
                </div>
                <div 
                  className={`p-4 cursor-pointer ${activeTab === 'my_only' ? 'bg-retro-yellow' : 'bg-blue-100'}`}
                  onClick={() => setActiveTab('my_only')}
                >
                  <div className="font-pixel text-2xl text-black">
                    {compareData.stats.my_only_count}
                  </div>
                  <div className="font-vt text-lg text-gray-700">ONLY YOU HAVE</div>
                </div>
                <div 
                  className={`p-4 cursor-pointer ${activeTab === 'their_only' ? 'bg-retro-yellow' : 'bg-purple-100'}`}
                  onClick={() => setActiveTab('their_only')}
                >
                  <div className="font-pixel text-2xl text-black">
                    {compareData.stats.their_only_count}
                  </div>
                  <div className="font-vt text-lg text-gray-700">ONLY THEY HAVE</div>
                </div>
              </div>
            </WindowCard>

            {/* Games List */}
            <WindowCard 
              title={
                activeTab === 'shared' ? 'SHARED GAMES' : 
                activeTab === 'my_only' ? 'GAMES ONLY YOU HAVE' : 
                'GAMES ONLY THEY HAVE'
              } 
              variant="default"
            >
              {(() => {
                const games = activeTab === 'shared' ? compareData.shared_games :
                             activeTab === 'my_only' ? compareData.my_only :
                             compareData.their_only;
                
                if (games.length === 0) {
                  return (
                    <div className="font-vt text-xl text-gray-600 text-center p-8">
                      No games in this category
                    </div>
                  );
                }
                
                return (
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                    {games.map((game) => (
                      <GameCard key={game.appid} game={game} />
                    ))}
                  </div>
                );
              })()}
            </WindowCard>
          </>
        )}

        {/* Empty State */}
        {!compareData && !loading && !error && (
          <WindowCard title="HOW TO USE" variant="default">
            <div className="font-vt text-lg text-black space-y-4 p-4">
              <p>1. Find the Steam ID of the user you want to compare with</p>
              <p>2. Enter their Steam ID in the input field above</p>
              <p>3. Click COMPARE to see shared games!</p>
              <div className="mt-4 bg-retro-black text-retro-yellow p-4">
                <p className="font-pixel text-sm mb-2">TIP:</p>
                <p>You can find Steam IDs from profile URLs like:</p>
                <p className="font-courier">steamcommunity.com/profiles/[STEAM_ID]</p>
              </div>
            </div>
          </WindowCard>
        )}
      </div>
    </Layout>
  );
};

export default Compare;
