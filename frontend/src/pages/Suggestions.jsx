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
  const [gamesToBuy, setGamesToBuy] = useState([]);
  const [gamesToBuyMessage, setGamesToBuyMessage] = useState('');
  const [loadingUnplayed, setLoadingUnplayed] = useState(true);
  const [loadingSimilar, setLoadingSimilar] = useState(true);
  const [loadingBuy, setLoadingBuy] = useState(true);
  const [activeTab, setActiveTab] = useState('unplayed');

  useEffect(() => {
    // Load each section independently for faster initial render
    fetchUnplayedGames();
    fetchSimilarPlayers();
    fetchGamesToBuy();
  }, []);

  const fetchUnplayedGames = async () => {
    try {
      const response = await fetch(`${API}/suggestions/unplayed-games`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setUnplayedGames(data.games || []);
      }
    } catch (error) {
      console.error('Error fetching unplayed games:', error);
    } finally {
      setLoadingUnplayed(false);
    }
  };

  const fetchSimilarPlayers = async () => {
    try {
      const response = await fetch(`${API}/suggestions/similar-players`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setSimilarPlayers(data.players || []);
      }
    } catch (error) {
      console.error('Error fetching similar players:', error);
    } finally {
      setLoadingSimilar(false);
    }
  };

  const fetchGamesToBuy = async () => {
    try {
      const response = await fetch(`${API}/suggestions/games-to-buy`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setGamesToBuy(data.games || []);
        setGamesToBuyMessage(data.message || '');
      }
    } catch (error) {
      console.error('Error fetching games to buy:', error);
    } finally {
      setLoadingBuy(false);
    }
  };

  const formatPlaytime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    if (hours >= 1000) return `${(hours / 1000).toFixed(1)}k hrs`;
    return `${hours} hrs`;
  };

  // Small loading indicator component
  const LoadingSpinner = () => (
    <div className="font-vt text-lg text-gray-600 text-center p-4">
      Loading...<span className="animate-blink">▌</span>
    </div>
  );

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
        <div className="flex gap-2 flex-wrap">
          <RetroButton
            variant={activeTab === 'unplayed' ? 'primary' : 'default'}
            onClick={() => setActiveTab('unplayed')}
          >
            🎮 GAMES TO REVISIT {loadingUnplayed && '...'}
          </RetroButton>
          <RetroButton
            variant={activeTab === 'similar' ? 'primary' : 'default'}
            onClick={() => setActiveTab('similar')}
          >
            👥 SIMILAR PLAYERS {loadingSimilar && '...'}
          </RetroButton>
          <RetroButton
            variant={activeTab === 'buy' ? 'primary' : 'default'}
            onClick={() => setActiveTab('buy')}
          >
            🛒 GAMES TO BUY {loadingBuy && '...'}
          </RetroButton>
        </div>

        {/* Unplayed Games Tab */}
        {activeTab === 'unplayed' && (
          <WindowCard title="GAMES YOU HAVEN'T PLAYED LATELY" variant="teal">
            {loadingUnplayed ? (
              <LoadingSpinner />
            ) : unplayedGames.length > 0 ? (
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
            {loadingSimilar ? (
              <LoadingSpinner />
            ) : similarPlayers.length > 0 ? (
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

        {/* Games to Buy Tab */}
        {activeTab === 'buy' && (
          <WindowCard title="🛒 MULTIPLAYER GAMES ON SALE YOUR FRIENDS HAVE" variant="teal">
            <p className="font-vt text-sm text-gray-600 mb-4">{gamesToBuyMessage}</p>
            {loadingBuy ? (
              <LoadingSpinner />
            ) : gamesToBuy.length > 0 ? (
              <div className="space-y-3">
                {gamesToBuy.map((game) => (
                  <div 
                    key={game.appid}
                    className="flex items-center gap-4 bg-green-50 p-3 border-2 border-green-500 hover:bg-green-100 transition-none"
                  >
                    <img 
                      src={game.image} 
                      alt={game.name}
                      className="w-32 h-16 object-cover border border-black"
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/460x215/C0C0C0/000000?text=No+Image';
                      }}
                    />
                    <div className="flex-1">
                      <div className="font-vt text-xl text-black flex items-center gap-2">
                        {game.name}
                        {game.is_multiplayer && (
                          <span className="text-xs bg-blue-500 text-white px-1 font-pixel">MULTIPLAYER</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        {game.is_free ? (
                          <span className="font-pixel text-lg text-green-600">FREE!</span>
                        ) : (
                          <>
                            <span className="bg-red-500 text-white text-xs px-2 py-1 font-pixel animate-pulse">
                              -{game.discount_percent}%
                            </span>
                            <span className="font-courier text-sm text-gray-500 line-through">
                              {game.original_price}
                            </span>
                            <span className="font-vt text-lg text-green-700">
                              {game.final_price}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="font-vt text-sm text-blue-700 mt-1">
                        👥 {game.friend_count} friend{game.friend_count > 1 ? 's' : ''} own this: {game.friends_who_own?.join(', ')}
                      </div>
                    </div>
                    <a href={game.store_url} target="_blank" rel="noopener noreferrer">
                      <RetroButton variant="primary" className="text-sm">
                        BUY NOW
                      </RetroButton>
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="font-vt text-xl text-gray-600 text-center p-8">
                No matching games found right now. Check back during Steam sales!
              </div>
            )}
          </WindowCard>
        )}

        {/* Tips */}
        <WindowCard title="TIPS" variant="default">
          <div className="bg-retro-black text-retro-yellow p-4 font-vt text-lg">
            <p className="mb-2">💡 Games to Revisit: Games you own but haven't played recently</p>
            <p className="mb-2">💡 Similar Players: Friends with similar playtime in your favorite games</p>
            <p>💡 Games to Buy: Multiplayer games your friends have that are on sale - perfect for co-op!</p>
          </div>
        </WindowCard>
      </div>
    </Layout>
  );
};

export default Suggestions;
