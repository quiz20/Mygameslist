import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton, RetroInput, StatusIndicator } from '../components/RetroUI';
import Layout from '../components/Layout';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Friends = () => {
  const { token } = useAuth();
  const [friends, setFriends] = useState([]);
  const [filteredFriends, setFilteredFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchFriends();
  }, []);

  useEffect(() => {
    filterFriends();
  }, [friends, searchTerm, filter]);

  const fetchFriends = async () => {
    try {
      const response = await fetch(`${API}/friends`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setFriends(data.friends || []);
      }
    } catch (error) {
      console.error('Error fetching friends:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterFriends = () => {
    let filtered = [...friends];
    
    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(friend => 
        friend.personaname.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Filter by status
    if (filter === 'online') {
      filtered = filtered.filter(friend => friend.personastate > 0);
    } else if (filter === 'offline') {
      filtered = filtered.filter(friend => friend.personastate === 0);
    }
    
    setFilteredFriends(filtered);
  };

  const getStatusText = (state) => {
    switch (state) {
      case 0: return 'Offline';
      case 1: return 'Online';
      case 2: return 'Busy';
      case 3: return 'Away';
      case 4: return 'Snooze';
      case 5: return 'Looking to Trade';
      case 6: return 'Looking to Play';
      default: return 'Unknown';
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Unknown';
    return new Date(timestamp * 1000).toLocaleDateString();
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <WindowCard title="LOADING.EXE">
            <div className="font-vt text-xl text-center p-8">
              Loading friends list...
              <div className="animate-blink inline-block ml-2">▌</div>
            </div>
          </WindowCard>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6" data-testid="friends-page">
        {/* Header */}
        <WindowCard title="FRIENDS LIST.EXE" variant="yellow">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-8">
              <div className="text-center">
                <div className="font-pixel text-2xl text-retro-black">{friends.length}</div>
                <div className="font-vt text-lg text-gray-700">TOTAL FRIENDS</div>
              </div>
              <div className="text-center">
                <div className="font-pixel text-2xl text-green-600">
                  {friends.filter(f => f.personastate > 0).length}
                </div>
                <div className="font-vt text-lg text-gray-700">ONLINE</div>
              </div>
            </div>
            
            {/* Search and Filter */}
            <div className="flex gap-4 flex-wrap">
              <RetroInput
                type="text"
                placeholder="Search friends..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-48"
                data-testid="search-friends"
              />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="bg-white p-2 font-vt text-lg border-t-2 border-l-2 border-win-border-dark border-b-2 border-r-2 border-b-win-border-light border-r-win-border-light"
                data-testid="filter-select"
              >
                <option value="all">All Friends</option>
                <option value="online">Online Only</option>
                <option value="offline">Offline Only</option>
              </select>
            </div>
          </div>
        </WindowCard>

        {/* Friends Grid */}
        <WindowCard title={`SHOWING ${filteredFriends.length} FRIENDS`} variant="default">
          {filteredFriends.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFriends.map((friend) => (
                <div 
                  key={friend.steamid}
                  className="bg-white border-2 border-win-border-dark hover:border-retro-yellow transition-none p-4"
                >
                  <div className="flex items-start gap-4">
                    <img 
                      src={friend.avatarfull || friend.avatar} 
                      alt={friend.personaname}
                      className="w-16 h-16 border-2 border-black"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-vt text-xl text-black truncate">
                        {friend.personaname}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <StatusIndicator online={friend.personastate > 0} />
                        <span className="font-courier text-sm text-gray-700">
                          {getStatusText(friend.personastate)}
                        </span>
                      </div>
                      <div className="font-courier text-xs text-gray-500 mt-1">
                        Friends since: {formatDate(friend.friend_since)}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 mt-4">
                    <Link to={`/compare/${friend.steamid}`} className="flex-1">
                      <RetroButton className="w-full text-sm" variant="primary">
                        🔄 COMPARE
                      </RetroButton>
                    </Link>
                    <a 
                      href={friend.profileurl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex-1"
                    >
                      <RetroButton className="w-full text-sm">
                        👤 PROFILE
                      </RetroButton>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="font-vt text-xl text-gray-600 text-center p-8">
              {searchTerm ? 'No friends found matching your search' : 'No friends found'}
            </div>
          )}
        </WindowCard>
      </div>
    </Layout>
  );
};

export default Friends;
