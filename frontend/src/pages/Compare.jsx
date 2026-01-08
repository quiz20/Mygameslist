import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton, RetroInput } from '../components/RetroUI';
import Layout from '../components/Layout';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Compare = () => {
  const { token, platform } = useAuth();
  const { steamid: paramSteamId } = useParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [compareData, setCompareData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('shared');

  useEffect(() => {
    if (paramSteamId) {
      compareGames(paramSteamId);
    }
  }, [paramSteamId]);

  const searchUsers = async () => {
    if (!searchQuery.trim()) return;
    
    setSearching(true);
    setError(null);
    setSearchResults([]);
    
    try {
      const response = await fetch(`${API}/search/users?query=${encodeURIComponent(searchQuery)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setSearchResults(data.results || []);
        if (data.results?.length === 0) {
          setError('No users found. Try a different name or enter a Steam ID directly.');
        }
      } else {
        // If search fails, try direct comparison with the query as Steam ID
        setSearchResults([{
          steamid: searchQuery,
          personaname: `Steam ID: ${searchQuery}`,
          avatar: '',
          type: 'direct'
        }]);
      }
    } catch (error) {
      console.error('Error searching users:', error);
      // Fallback: treat query as Steam ID
      setSearchResults([{
        steamid: searchQuery,
        personaname: `Steam ID: ${searchQuery}`,
        avatar: '',
        type: 'direct'
      }]);
    } finally {
      setSearching(false);
    }
  };

  const compareGames = async (targetId) => {
    if (!targetId) return;
    
    setLoading(true);
    setError(null);
    setSearchResults([]);
    
    try {
      const response = await fetch(`${API}/games/compare/${targetId}`, {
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

  const handleSearch = (e) => {
    e.preventDefault();
    searchUsers();
  };

  const handleSelectUser = (user) => {
    compareGames(user.steamid || user.xuid);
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
              Search for a friend by username, Steam ID, Friend Code, or Xbox Gamertag.
            </p>
            
            <form onSubmit={handleSearch} className="flex gap-4 flex-wrap">
              <RetroInput
                type="text"
                placeholder="Username, Steam ID, Friend Code, or Gamertag..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 min-w-64"
                data-testid="search-input"
              />
              <RetroButton 
                type="submit"
                variant="primary"
                disabled={searching || !searchQuery.trim()}
                data-testid="search-btn"
              >
                {searching ? 'SEARCHING...' : '🔍 SEARCH'}
              </RetroButton>
            </form>

            {/* Search Results */}
            {searchResults.length > 0 && !compareData && (
              <div className="bg-white border-2 border-win-border-dark p-4">
                <div className="font-vt text-lg text-black mb-2">Search Results ({searchResults.length}):</div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {searchResults.map((user, idx) => (
                    <div 
                      key={user.steamid || user.xuid || idx}
                      className="flex items-center gap-4 p-2 border border-win-border-dark hover:bg-retro-yellow cursor-pointer"
                      onClick={() => handleSelectUser(user)}
                    >
                      {user.avatar ? (
                        <img 
                          src={user.avatar} 
                          alt={user.personaname}
                          className="w-10 h-10 border border-black"
                        />
                      ) : (
                        <div className="w-10 h-10 border border-black bg-gray-300 flex items-center justify-center">
                          <span className="text-gray-600">?</span>
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="font-vt text-lg text-black flex items-center gap-2">
                          {user.personaname}
                          {user.is_friend && <span className="text-xs bg-green-500 text-white px-1">FRIEND</span>}
                          {user.matched_by === 'friend_code' && <span className="text-xs bg-blue-500 text-white px-1">FRIEND CODE</span>}
                        </div>
                        {user.type !== 'direct' && (
                          <div className="font-courier text-xs text-gray-600 flex items-center gap-2">
                            <span className={`px-1 ${user.platform === 'xbox' ? 'bg-green-600' : user.platform === 'discord' ? 'bg-indigo-600' : 'bg-blue-600'} text-white`}>
                              {user.platform?.toUpperCase()}
                            </span>
                            {user.steamid || user.xuid}
                          </div>
                        )}
                      </div>
                      <RetroButton className="text-sm">
                        COMPARE
                      </RetroButton>
                    </div>
                  ))}
                </div>
              </div>
            )}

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
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {compareData.target_user.avatar && (
                    <img 
                      src={compareData.target_user.avatar} 
                      alt={compareData.target_user.personaname}
                      className="w-16 h-16 border-2 border-black"
                    />
                  )}
                  <div>
                    <h3 className="font-pixel text-lg text-black">
                      {compareData.target_user.personaname}
                    </h3>
                    <div className="font-courier text-sm text-gray-700">
                      ID: {compareData.target_user.steamid}
                    </div>
                  </div>
                </div>
                <RetroButton onClick={() => {
                  setCompareData(null);
                  setSearchQuery('');
                }}>
                  ← NEW SEARCH
                </RetroButton>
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
        {!compareData && !loading && !error && searchResults.length === 0 && (
          <WindowCard title="HOW TO USE" variant="default">
            <div className="font-vt text-lg text-black space-y-4 p-4">
              <p>1. Enter a username, Steam ID, Friend Code, or Gamertag above</p>
              <p>2. Click SEARCH to find players</p>
              <p>3. Select a player from the results to compare games!</p>
              <div className="mt-4 bg-retro-black text-retro-yellow p-4">
                <p className="font-pixel text-sm mb-2">SEARCH OPTIONS:</p>
                <p>• <span className="text-white">Username/Gamertag:</span> Search by display name</p>
                <p>• <span className="text-white">Steam ID:</span> 17-digit number (e.g., 76561198370002473)</p>
                <p>• <span className="text-white">Friend Code:</span> Steam friend code (e.g., ABCD-EFGH)</p>
                <p>• <span className="text-white">Partial Match:</span> Find friends with partial names</p>
              </div>
            </div>
          </WindowCard>
        )}
      </div>
    </Layout>
  );
};

export default Compare;
