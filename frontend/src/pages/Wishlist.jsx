import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton } from '../components/RetroUI';
import Layout from '../components/Layout';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Wishlist = () => {
  const { token, platform } = useAuth();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchWishlist();
  }, []);

  const fetchWishlist = async () => {
    try {
      const response = await fetch(`${API}/wishlist`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setWishlist(data.wishlist || []);
        setMessage(data.message || '');
      }
    } catch (error) {
      console.error('Error fetching wishlist:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <WindowCard title="LOADING.EXE">
            <div className="font-vt text-xl text-center p-8">
              Loading wishlist...
              <div className="animate-blink inline-block ml-2">▌</div>
            </div>
          </WindowCard>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6" data-testid="wishlist-page">
        {/* Header */}
        <WindowCard title="WISHLIST.EXE" variant="yellow">
          <p className="font-vt text-lg text-black">
            Your Steam wishlist - see what's on sale! 🎁
          </p>
        </WindowCard>

        {message && (
          <WindowCard title="INFO" variant="default">
            <p className="font-vt text-lg text-gray-600">{message}</p>
          </WindowCard>
        )}

        {/* Wishlist Items */}
        {wishlist.length > 0 ? (
          <WindowCard title={`YOUR WISHLIST (${wishlist.length} items)`} variant="teal">
            <div className="space-y-3">
              {wishlist.map((game) => (
                <div 
                  key={game.appid}
                  className={`flex items-center gap-4 p-3 border border-win-border-dark ${game.on_sale ? 'bg-green-100' : 'bg-white'} hover:bg-retro-yellow transition-none`}
                >
                  <img 
                    src={game.capsule} 
                    alt={game.name}
                    className="w-32 h-16 object-cover border border-black"
                    onError={(e) => {
                      e.target.src = 'https://via.placeholder.com/460x215/C0C0C0/000000?text=No+Image';
                    }}
                  />
                  <div className="flex-1">
                    <div className="font-vt text-xl text-black flex items-center gap-2">
                      {game.name}
                      {game.on_sale && (
                        <span className="bg-red-500 text-white text-xs px-2 py-1 font-pixel animate-pulse">
                          -{game.discount}%
                        </span>
                      )}
                    </div>
                    <div className="font-courier text-sm text-gray-700">
                      Release: {game.release_date}
                    </div>
                    {game.price && game.price !== "N/A" && (
                      <div className="font-vt text-lg text-green-700">
                        {typeof game.price === 'number' ? `$${(game.price / 100).toFixed(2)}` : game.price}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="font-vt text-sm text-gray-500">
                      Priority: #{game.priority || '?'}
                    </div>
                    <a 
                      href={`https://store.steampowered.com/app/${game.appid}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <RetroButton className="text-sm mt-2">
                        VIEW STORE
                      </RetroButton>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </WindowCard>
        ) : (
          <WindowCard title="NO WISHLIST ITEMS" variant="default">
            <div className="text-center p-8">
              <div className="font-vt text-xl text-gray-600 mb-4">
                {platform === 'xbox' ? 
                  'Xbox wishlist is not available via API' : 
                  'No wishlist items found. Your wishlist may be private.'}
              </div>
              {platform === 'steam' && (
                <a 
                  href="https://store.steampowered.com/wishlist"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <RetroButton variant="primary">
                    GO TO STEAM WISHLIST
                  </RetroButton>
                </a>
              )}
            </div>
          </WindowCard>
        )}

        {/* Tips */}
        <WindowCard title="TIPS" variant="default">
          <div className="bg-retro-black text-retro-yellow p-4 font-vt text-lg">
            <p className="mb-2">💡 Make sure your Steam wishlist is public to see items here</p>
            <p>💡 Green highlighted items are currently on sale!</p>
          </div>
        </WindowCard>
      </div>
    </Layout>
  );
};

export default Wishlist;
