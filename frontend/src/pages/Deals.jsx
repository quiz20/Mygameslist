import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton } from '../components/RetroUI';
import Layout from '../components/Layout';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Deals = () => {
  const { token, platform } = useAuth();
  const [steamDeals, setSteamDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('steam');

  useEffect(() => {
    fetchDeals();
  }, []);

  const fetchDeals = async () => {
    try {
      const response = await fetch(`${API}/deals/steam`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setSteamDeals(data.deals || []);
      }
    } catch (error) {
      console.error('Error fetching deals:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    if (typeof price === 'number') {
      return `$${price.toFixed(2)}`;
    }
    return price || 'N/A';
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <WindowCard title="LOADING.EXE">
            <div className="font-vt text-xl text-center p-8">
              Finding the best deals...
              <div className="animate-blink inline-block ml-2">▌</div>
            </div>
          </WindowCard>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6" data-testid="deals-page">
        {/* Header */}
        <WindowCard title="DEALS.EXE" variant="yellow">
          <p className="font-vt text-lg text-black">
            Hot deals on Steam and Xbox! Save money on games! 💰
          </p>
        </WindowCard>

        {/* Tab Navigation */}
        <div className="flex gap-2">
          <RetroButton
            variant={activeTab === 'steam' ? 'steam' : 'default'}
            onClick={() => setActiveTab('steam')}
          >
            🎮 STEAM DEALS
          </RetroButton>
          <RetroButton
            variant={activeTab === 'xbox' ? 'xbox' : 'default'}
            onClick={() => setActiveTab('xbox')}
          >
            🎮 XBOX DEALS
          </RetroButton>
        </div>

        {/* Steam Deals */}
        {activeTab === 'steam' && (
          <>
            {steamDeals.length > 0 ? (
              <WindowCard title={`STEAM DEALS (${steamDeals.length})`} variant="teal">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {steamDeals.map((deal, index) => (
                    <div 
                      key={`${deal.appid}-${index}`}
                      className="flex items-center gap-3 bg-white p-3 border border-win-border-dark hover:bg-retro-yellow transition-none"
                    >
                      <img 
                        src={deal.image} 
                        alt={deal.name}
                        className="w-24 h-12 object-cover border border-black"
                        onError={(e) => {
                          e.target.src = 'https://via.placeholder.com/460x215/C0C0C0/000000?text=No+Image';
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-vt text-lg text-black truncate">{deal.name}</div>
                        <div className="flex items-center gap-2">
                          <span className="bg-red-500 text-white text-xs px-2 py-1 font-pixel">
                            -{deal.discount}%
                          </span>
                          {deal.final_price && (
                            <span className="font-vt text-green-700">
                              {formatPrice(deal.final_price)}
                            </span>
                          )}
                          {deal.original_price && (
                            <span className="font-courier text-xs text-gray-500 line-through">
                              {formatPrice(deal.original_price)}
                            </span>
                          )}
                        </div>
                        {deal.source === 'wishlist' && (
                          <span className="text-xs bg-yellow-500 text-black px-1 font-vt">WISHLIST</span>
                        )}
                      </div>
                      <a 
                        href={`https://store.steampowered.com/app/${deal.appid}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <RetroButton className="text-xs">
                          BUY
                        </RetroButton>
                      </a>
                    </div>
                  ))}
                </div>
              </WindowCard>
            ) : (
              <WindowCard title="NO DEALS FOUND" variant="default">
                <div className="text-center p-8">
                  <div className="font-vt text-xl text-gray-600 mb-4">
                    No Steam deals found at the moment.
                  </div>
                  <a 
                    href="https://store.steampowered.com/specials"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <RetroButton variant="primary">
                      CHECK STEAM STORE
                    </RetroButton>
                  </a>
                </div>
              </WindowCard>
            )}
          </>
        )}

        {/* Xbox Deals */}
        {activeTab === 'xbox' && (
          <WindowCard title="XBOX DEALS" variant="default">
            <div className="text-center p-8">
              <div className="font-vt text-xl text-gray-600 mb-4">
                Xbox deals are not available via public API.
              </div>
              <div className="space-y-3">
                <a 
                  href="https://www.xbox.com/en-US/games/sales-and-specials"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <RetroButton variant="xbox" className="w-full max-w-xs">
                    XBOX SALES & SPECIALS
                  </RetroButton>
                </a>
                <br />
                <a 
                  href="https://www.xbox.com/en-US/xbox-game-pass/games"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <RetroButton variant="primary" className="w-full max-w-xs">
                    XBOX GAME PASS
                  </RetroButton>
                </a>
              </div>
            </div>
          </WindowCard>
        )}

        {/* Tips */}
        <WindowCard title="TIPS" variant="default">
          <div className="bg-retro-black text-retro-yellow p-4 font-vt text-lg">
            <p className="mb-2">💡 Wishlist items on sale are highlighted!</p>
            <p className="mb-2">💡 Check back during Steam sales for the best deals</p>
            <p>💡 Xbox Game Pass gives access to 100+ games for a monthly fee</p>
          </div>
        </WindowCard>
      </div>
    </Layout>
  );
};

export default Deals;
