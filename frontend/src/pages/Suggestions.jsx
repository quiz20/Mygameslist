import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton } from '../components/RetroUI';
import Layout from '../components/Layout';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Suggestions = () => {
  const { token } = useAuth();
  const [unplayedGames, setUnplayedGames] = useState([]);
  const [similarPlayers, setSimilarPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('unplayed');

  useEffect(() => {
    fetchSuggestions();
  }, []);

  const fetchSuggestions = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [unplayedRes, playersRes] = await Promise.all([
        fetch(`${API}/suggestions/unplayed-games`, { headers }),
        fetch(`${API}/suggestions/similar-players`, { headers })
      ]);

      if (unplayedRes.ok) {
        const data = await unplayedRes.json();
        setUnplayedGames(data.games || []);
      }
      
      if (playersRes.ok) {
        const data = await playersRes.json();
        setSimilarPlayers(data.players || []);
      }
    } catch (error) {
      console.error('Error fetching suggestions:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPlaytime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    if (hours >= 1000) return `${(hours / 1000).toFixed(1)}k hrs`;
    return `${hours} hrs`;
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <WindowCard title="LOADING.EXE">
            <div className="font-vt text-xl text-center p-8">
              Analyzing your gaming habits...
              <div className="animate-blink inline-block ml-2">▌</div>
            </div>
          </WindowCard>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6" data-testid="suggestions-page">
        {/* Header */}
        <WindowCard title="SUGGESTIONS.EXE" variant="yellow">
          <p className="font-vt text-lg text-black">
            Personalized recommendations based on your gaming habits!
          </p>
        </WindowCard>

        {/* Tab Navigation */}
        <div className="flex gap-2">
          <RetroButton
            variant={activeTab === 'unplayed' ? 'primary' : 'default'}
            onClick={() => setActiveTab('unplayed')}
          >
            🎮 GAMES TO REVISIT
          </RetroButton>
          <RetroButton
            variant={activeTab === 'similar' ? 'primary' : 'default'}
            onClick={() => setActiveTab('similar')}
          >
            👥 SIMILAR PLAYERS
          </RetroButton>
        </div>

        {/* Unplayed Games Tab */}
        {activeTab === 'unplayed' && (
          <WindowCard title="GAMES YOU HAVEN'T PLAYED LATELY" variant="teal">
            {unplayedGames.length > 0 ? (
              <div className="space-y-3">
                {unplayedGames.map((game) => (
                  <div 
                    key={game.appid}
                    className="flex items-center gap-4 bg-white p-3 border border-win-border-dark hover:bg-retro-yellow transition-none"
                  >
                    <img 
                      src={game.img_logo_url} 
                      alt={game.name}
                      className="w-24 h-12 object-cover border border-black"
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/460x215/C0C0C0/000000?text=No+Image';
                      }}
                    />
                    <div className="flex-1">
                      <div className="font-vt text-xl text-black">{game.name}</div>
                      <div className="font-courier text-sm text-gray-700">
                        {formatPlaytime(game.playtime_forever)} played
                      </div>
                      {game.reason && (
                        <div className="font-vt text-sm text-green-700 mt-1">
                          💡 {game.reason}
                        </div>
                      )}
                    </div>
                    <Link to={`/achievements/${game.appid}`}>
                      <RetroButton className="text-sm">
                        VIEW
                      </RetroButton>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="font-vt text-xl text-gray-600 text-center p-8">
                No suggestions available. Play some games first!
              </div>
            )}
          </WindowCard>
        )}

        {/* Similar Players Tab */}
        {activeTab === 'similar' && (
          <WindowCard title="PLAYERS WITH SIMILAR TASTE" variant="default">
            {similarPlayers.length > 0 ? (
              <div className="space-y-3">
                {similarPlayers.map((player) => (
                  <div 
                    key={player.steamid}
                    className="flex items-center gap-4 bg-white p-3 border border-win-border-dark hover:bg-retro-yellow transition-none"
                  >
                    <img 
                      src={player.avatarfull || player.avatar} 
                      alt={player.personaname}
                      className="w-12 h-12 border-2 border-black"
                    />
                    <div className="flex-1">
                      <div className="font-vt text-xl text-black">{player.personaname}</div>
                      <div className="font-courier text-sm text-gray-700">
                        {player.matching_games} games in common
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="font-vt text-sm text-black">Similarity:</span>
                        <div className="w-24 h-3 bg-gray-300 border border-black">
                          <div 
                            className="h-full bg-green-500" 
                            style={{ width: `${Math.min(player.similarity_score, 100)}%` }}
                          />
                        </div>
                        <span className="font-courier text-xs">{player.similarity_score}%</span>
                      </div>
                    </div>
                    <Link to={`/compare/${player.steamid}`}>
                      <RetroButton className="text-sm">
                        COMPARE
                      </RetroButton>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="font-vt text-xl text-gray-600 text-center p-8">
                No similar players found. Add more friends to see matches!
              </div>
            )}
          </WindowCard>
        )}

        {/* Tips */}
        <WindowCard title="TIPS" variant="default">
          <div className="bg-retro-black text-retro-yellow p-4 font-vt text-lg">
            <p className="mb-2">💡 Games to Revisit: Games you own but haven't played recently</p>
            <p>💡 Similar Players: Friends with similar playtime in your favorite games</p>
          </div>
        </WindowCard>
      </div>
    </Layout>
  );
};

export default Suggestions;
