import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton, StatusIndicator } from '../components/RetroUI';
import Layout from '../components/Layout';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Platform badge component
const PlatformBadge = ({ platform }) => {
  if (platform === 'xbox') {
    return <span className="bg-green-600 text-white text-xs px-2 py-1 font-vt">XBOX</span>;
  }
  if (platform === 'discord') {
    return <span className="bg-indigo-600 text-white text-xs px-2 py-1 font-vt">DISCORD</span>;
  }
  return <span className="bg-blue-600 text-white text-xs px-2 py-1 font-vt">STEAM</span>;
};

// Connections section component
const ConnectionsCard = ({ discordStatus, onLink, onUnlink }) => {
  return (
    <WindowCard title="🔗 CONNECTIONS" variant="default">
      <div className="space-y-4">
        {/* Discord Connection */}
        <div className="border-2 border-indigo-300 p-3 bg-indigo-50">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">💬</span>
            <span className="font-vt text-lg text-indigo-800">Discord</span>
          </div>
          
          {discordStatus?.connected ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <img 
                src={discordStatus.discord_avatar} 
                alt={discordStatus.discord_username}
                className="w-14 h-14 rounded-full border-3 border-indigo-600 shadow-md"
              />
              <div className="flex-1">
                <div className="font-vt text-base md:text-lg text-black">{discordStatus.discord_username}</div>
                <div className="font-courier text-xs md:text-sm text-gray-600">
                  Connected • {discordStatus.discord_guilds?.length || 0} servers
                </div>
                {discordStatus.discord_guilds?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {discordStatus.discord_guilds.slice(0, 3).map(guild => (
                      <span key={guild.id} className="bg-indigo-200 text-indigo-800 text-xs px-1 py-0.5 font-vt">
                        {guild.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <RetroButton onClick={onUnlink} variant="danger" className="text-xs">
                UNLINK
              </RetroButton>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div className="w-14 h-14 rounded-full border-2 border-dashed border-indigo-400 flex items-center justify-center bg-white">
                <span className="text-2xl opacity-50">💬</span>
              </div>
              <div className="flex-1">
                <div className="font-vt text-sm text-gray-600">Not connected</div>
                <div className="font-courier text-xs text-gray-500">Link to show your Discord profile</div>
              </div>
              <RetroButton onClick={onLink} variant="discord" className="text-xs">
                LINK DISCORD
              </RetroButton>
            </div>
          )}
        </div>
      </div>
    </WindowCard>
  );
};

const Dashboard = () => {
  const { user, token, discordStatus, linkDiscord, unlinkDiscord } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentGames, setRecentGames] = useState([]);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shareLink, setShareLink] = useState(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [profileBackground, setProfileBackground] = useState(null);

  useEffect(() => {
    if (token) {
      fetchDashboardData();
      fetchProfileBackground();
    }
  }, [token]);

  // Debug: log the background state
  useEffect(() => {
    if (profileBackground) {
      console.log('Profile background state:', profileBackground);
    }
  }, [profileBackground]);

  const fetchProfileBackground = async () => {
    try {
      const response = await fetch(`${API}/profile/background`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        console.log('Background data:', data); // Debug log
        setProfileBackground({
          url: data.background_url || '',
          color: data.background_color || '',
          style: data.background_style || 'cover'
        });
      }
    } catch (error) {
      console.error('Error fetching profile background:', error);
    }
  };

  const fetchDashboardData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [statsRes, recentRes, friendsRes] = await Promise.all([
        fetch(`${API}/stats/overview`, { headers }),
        fetch(`${API}/games/recent`, { headers }),
        fetch(`${API}/friends`, { headers })
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (recentRes.ok) {
        const data = await recentRes.json();
        setRecentGames(data.games || []);
      }
      if (friendsRes.ok) {
        const data = await friendsRes.json();
        setFriends(data.friends?.slice(0, 8) || []);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPlaytime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    if (hours >= 1000) return `${(hours / 1000).toFixed(1)}k hrs`;
    return `${hours} hrs`;
  };

  const generateShareLink = async () => {
    setShareLoading(true);
    try {
      const response = await fetch(`${API}/profile/generate-share-link`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        // Use the full_url from backend which includes the custom domain
        const fullUrl = data.full_url || `${window.location.origin}${data.share_url}`;
        setShareLink(fullUrl);
        // Copy to clipboard
        navigator.clipboard.writeText(fullUrl);
      }
    } catch (error) {
      console.error('Error generating share link:', error);
    } finally {
      setShareLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <WindowCard title="LOADING.EXE">
            <div className="font-vt text-xl text-center p-8">
              Loading dashboard data...
              <div className="animate-blink inline-block ml-2">▌</div>
            </div>
          </WindowCard>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6" data-testid="dashboard">
        {/* User Profile Card */}
        <div className="md:col-span-4">
          <div 
            className="shadow-retro border-t-2 border-l-2 border-win-border-light border-b-2 border-r-2 border-b-win-border-dark border-r-win-border-dark overflow-hidden"
          >
            {/* Title Bar */}
            <div className="bg-gradient-to-r from-retro-black to-retro-yellow text-black px-2 py-1 font-pixel text-xs flex justify-between items-center">
              <span className="truncate">USER PROFILE</span>
              <div className="flex gap-1">
                <span className="w-4 h-4 bg-win-grey border border-win-border-dark flex items-center justify-center text-black text-xs font-bold">_</span>
                <span className="w-4 h-4 bg-win-grey border border-win-border-dark flex items-center justify-center text-black text-xs font-bold">□</span>
              </div>
            </div>
            {/* Background Container */}
            <div 
              className="p-4"
              style={{
                background: profileBackground?.color 
                  ? (profileBackground.url 
                    ? `url(${profileBackground.url}) center/${profileBackground.style || 'cover'} ${profileBackground.style === 'tile' ? 'repeat' : 'no-repeat'}, ${profileBackground.color}` 
                    : profileBackground.color)
                  : '#c0c0c0'
              }}
            >
              <div className="text-center p-4 rounded bg-white bg-opacity-90">
                <img 
                  src={user?.avatarfull || user?.avatar} 
                  alt={user?.personaname || user?.gamertag}
                  className="w-24 h-24 mx-auto border-4 border-retro-black mb-4"
                />
                <h2 className="font-pixel text-sm text-retro-black mb-2">
                  {user?.personaname || user?.gamertag}
                </h2>
                <div className="flex items-center justify-center gap-2 mb-2">
                  <StatusIndicator online={true} />
                  <span className="font-vt text-lg">Online</span>
                  <PlatformBadge platform={user?.platform} />
                </div>
                
                <div className="mt-4 text-left bg-retro-black text-retro-yellow p-3 font-vt text-lg">
                  {user?.platform === 'xbox' ? (
                    <>
                      <div>Gamertag: {user?.gamertag}</div>
                      <div>Gamerscore: {user?.gamerscore?.toLocaleString() || 0}</div>
                    </>
                  ) : (
                    <div>Steam ID: {user?.steamid}</div>
                  )}
                </div>
                
                {/* Share Profile Button */}
                <div className="mt-4">
                  <RetroButton 
                    onClick={generateShareLink}
                    disabled={shareLoading}
                    className="w-full text-sm"
                  >
                    {shareLoading ? 'GENERATING...' : '🔗 SHARE PROFILE'}
                  </RetroButton>
                  {shareLink && (
                    <div className="mt-2 p-2 bg-green-100 border border-green-500 text-green-800 font-courier text-xs break-all">
                      ✓ Link copied! {shareLink}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="md:col-span-8">
          <WindowCard title="STATS OVERVIEW" variant="teal">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-retro-black p-4 text-center">
                <div className="font-pixel text-2xl text-retro-yellow">
                  {stats?.total_games || 0}
                </div>
                <div className="font-vt text-lg text-white">GAMES</div>
              </div>
              <div className="bg-retro-black p-4 text-center">
                <div className="font-pixel text-2xl text-retro-yellow">
                  {formatPlaytime(stats?.total_playtime_minutes || 0)}
                </div>
                <div className="font-vt text-lg text-white">TOTAL TIME</div>
              </div>
              <div className="bg-retro-black p-4 text-center">
                <div className="font-pixel text-2xl text-retro-yellow">
                  {formatPlaytime(stats?.recent_playtime_minutes || 0)}
                </div>
                <div className="font-vt text-lg text-white">2 WEEKS</div>
              </div>
              <div className="bg-retro-black p-4 text-center">
                <div className="font-pixel text-2xl text-retro-yellow">
                  {stats?.friends_count || 0}
                </div>
                <div className="font-vt text-lg text-white">FRIENDS</div>
              </div>
            </div>

            {/* Most Played Game */}
            {stats?.most_played_game && (
              <div className="mt-4">
                <div className="font-vt text-lg text-black mb-2">MOST PLAYED:</div>
                <div className="flex items-center gap-4 bg-white p-2 border-2 border-win-border-dark">
                  <img 
                    src={stats.most_played_game.img_logo_url} 
                    alt={stats.most_played_game.name}
                    className="w-20 h-10 object-cover"
                  />
                  <div>
                    <div className="font-vt text-xl text-black">{stats.most_played_game.name}</div>
                    <div className="font-courier text-sm text-gray-700">
                      {formatPlaytime(stats.most_played_game.playtime_forever)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </WindowCard>
        </div>

        {/* Recently Played */}
        <div className="md:col-span-8">
          <WindowCard title="RECENTLY PLAYED" variant="default">
            {recentGames.length > 0 ? (
              <div className="space-y-2">
                {recentGames.slice(0, 5).map((game) => (
                  <div 
                    key={game.appid}
                    className="flex items-center gap-4 bg-white p-2 border border-win-border-dark hover:bg-retro-yellow transition-none"
                  >
                    <img 
                      src={game.img_logo_url} 
                      alt={game.name}
                      className="w-32 h-16 object-cover border border-black"
                    />
                    <div className="flex-1">
                      <div className="font-vt text-xl text-black">{game.name}</div>
                      <div className="font-courier text-sm text-gray-700">
                        {formatPlaytime(game.playtime_2weeks)} in last 2 weeks
                      </div>
                    </div>
                    <Link to={`/achievements/${game.appid}`}>
                      <RetroButton className="text-sm">
                        ACHIEVEMENTS
                      </RetroButton>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="font-vt text-xl text-gray-600 text-center p-8">
                No recent games played
              </div>
            )}
            
            <div className="mt-4">
              <Link to="/library">
                <RetroButton variant="primary" className="w-full" data-testid="view-library-btn">
                  VIEW FULL LIBRARY →
                </RetroButton>
              </Link>
            </div>
          </WindowCard>
        </div>

        {/* Friends List */}
        <div className="md:col-span-4">
          <WindowCard title="FRIENDS ONLINE" variant="default">
            {friends.length > 0 ? (
              <div className="space-y-2">
                {friends.map((friend) => (
                  <Link 
                    key={friend.steamid}
                    to={`/compare/${friend.steamid}`}
                    className="flex items-center gap-3 p-2 bg-white border border-win-border-dark hover:bg-retro-yellow transition-none"
                  >
                    <img 
                      src={friend.avatar} 
                      alt={friend.personaname}
                      className="w-8 h-8 border border-black"
                    />
                    <div className="flex-1 font-vt text-lg text-black truncate">
                      {friend.personaname}
                    </div>
                    <StatusIndicator online={friend.personastate > 0} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="font-vt text-lg text-gray-600 text-center p-4">
                No friends found
              </div>
            )}
            
            <div className="mt-4">
              <Link to="/friends">
                <RetroButton className="w-full" data-testid="view-friends-btn">
                  VIEW ALL FRIENDS
                </RetroButton>
              </Link>
            </div>
          </WindowCard>
        </div>

        {/* Quick Actions */}
        <div className="md:col-span-8">
          <WindowCard title="QUICK ACTIONS" variant="yellow">
            <div className="flex flex-wrap gap-4">
              <Link to="/library">
                <RetroButton variant="primary">
                  📁 MY LIBRARY
                </RetroButton>
              </Link>
              <Link to="/friends">
                <RetroButton>
                  👥 FRIENDS
                </RetroButton>
              </Link>
              <Link to="/compare">
                <RetroButton>
                  🔄 COMPARE GAMES
                </RetroButton>
              </Link>
              <Link to="/crossplay">
                <RetroButton className="bg-green-600 text-white hover:bg-green-500">
                  🌐 CROSSPLAY GAMES
                </RetroButton>
              </Link>
            </div>
          </WindowCard>
        </div>

        {/* Discord Connection */}
        <div className="md:col-span-4">
          <DiscordStatusCard 
            discordStatus={discordStatus}
            onLink={linkDiscord}
            onUnlink={unlinkDiscord}
          />
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
