import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton, RetroInput } from '../components/RetroUI';
import Layout from '../components/Layout';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Library = () => {
  const { token } = useAuth();
  const [games, setGames] = useState([]);
  const [filteredGames, setFilteredGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('playtime');
  const [totalStats, setTotalStats] = useState({ games: 0, playtime: 0 });

  useEffect(() => {
    fetchLibrary();
  }, []);

  useEffect(() => {
    filterAndSortGames();
  }, [games, searchTerm, sortBy]);

  const fetchLibrary = async () => {
    try {
      const response = await fetch(`${API}/games/library`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setGames(data.games || []);
        setTotalStats({
          games: data.total_games || 0,
          playtime: data.total_playtime || 0
        });
      }
    } catch (error) {
      console.error('Error fetching library:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortGames = () => {
    let filtered = [...games];
    
    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(game => 
        game.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Sort
    switch (sortBy) {
      case 'playtime':
        filtered.sort((a, b) => b.playtime_forever - a.playtime_forever);
        break;
      case 'name':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'recent':
        filtered.sort((a, b) => (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0));
        break;
      default:
        break;
    }
    
    setFilteredGames(filtered);
  };

  const formatPlaytime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    return `${hours}h ${mins}m`;
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <WindowCard title="LOADING.EXE">
            <div className="font-vt text-xl text-center p-8">
              Loading game library...
              <div className="animate-blink inline-block ml-2">▌</div>
            </div>
          </WindowCard>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6" data-testid="library-page">
        {/* Header Stats */}
        <WindowCard title="MY GAMES LIST - LIBRARY.EXE" variant="yellow">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-8">
              <div className="text-center">
                <div className="font-pixel text-2xl text-retro-black">{totalStats.games}</div>
                <div className="font-vt text-lg text-gray-700">TOTAL GAMES</div>
              </div>
              <div className="text-center">
                <div className="font-pixel text-2xl text-retro-black">
                  {Math.floor(totalStats.playtime / 60)}h
                </div>
                <div className="font-vt text-lg text-gray-700">TOTAL PLAYTIME</div>
              </div>
            </div>
            
            {/* Search and Sort */}
            <div className="flex gap-4 flex-wrap">
              <RetroInput
                type="text"
                placeholder="Search games..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-48"
                data-testid="search-input"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-white p-2 font-vt text-lg border-t-2 border-l-2 border-win-border-dark border-b-2 border-r-2 border-b-win-border-light border-r-win-border-light"
                data-testid="sort-select"
              >
                <option value="playtime">Sort by Playtime</option>
                <option value="name">Sort by Name</option>
                <option value="recent">Sort by Recent</option>
              </select>
            </div>
          </div>
        </WindowCard>

        {/* Games Grid */}
        <WindowCard title={`SHOWING ${filteredGames.length} GAMES`} variant="default">
          {filteredGames.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredGames.map((game) => (
                <div 
                  key={game.appid}
                  className="bg-white border-2 border-win-border-dark hover:border-retro-yellow transition-none group"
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
                    {game.playtime_2weeks > 0 && (
                      <div className="absolute top-2 right-2 bg-retro-yellow text-black font-vt text-sm px-2 py-1">
                        {formatPlaytime(game.playtime_2weeks)} RECENT
                      </div>
                    )}
                  </div>
                  
                  {/* Game Info */}
                  <div className="p-3">
                    <h3 className="font-vt text-xl text-black truncate mb-2" title={game.name}>
                      {game.name}
                    </h3>
                    <div className="flex items-center justify-between">
                      <div className="font-courier text-sm text-gray-700">
                        ⏱️ {formatPlaytime(game.playtime_forever)}
                      </div>
                      <Link to={`/achievements/${game.appid}`}>
                        <RetroButton className="text-xs py-1 px-2">
                          🏆 ACHIEVEMENTS
                        </RetroButton>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="font-vt text-xl text-gray-600 text-center p-8">
              {searchTerm ? 'No games found matching your search' : 'No games in library'}
            </div>
          )}
        </WindowCard>
      </div>
    </Layout>
  );
};

export default Library;
