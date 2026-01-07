import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton, RetroProgress } from '../components/RetroUI';
import Layout from '../components/Layout';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Achievements = () => {
  const { token } = useAuth();
  const { appid } = useParams();
  const [achievementsData, setAchievementsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showUnlocked, setShowUnlocked] = useState(true);

  useEffect(() => {
    if (appid) {
      fetchAchievements();
    }
  }, [appid]);

  const fetchAchievements = async () => {
    try {
      const response = await fetch(`${API}/achievements/${appid}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAchievementsData(data);
      } else {
        setError('Failed to load achievements. This game may not have achievements.');
      }
    } catch (error) {
      console.error('Error fetching achievements:', error);
      setError('Failed to load achievements.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Not unlocked';
    return new Date(timestamp * 1000).toLocaleDateString();
  };

  const filteredAchievements = achievementsData?.achievements?.filter(ach => 
    showUnlocked ? ach.achieved : !ach.achieved
  ) || [];

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <WindowCard title="LOADING.EXE">
            <div className="font-vt text-xl text-center p-8">
              Loading achievements...
              <div className="animate-blink inline-block ml-2">▌</div>
            </div>
          </WindowCard>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <WindowCard title="ERROR" variant="default">
          <div className="text-center p-8">
            <div className="font-vt text-xl text-red-600 mb-4">⚠️ {error}</div>
            <Link to="/library">
              <RetroButton>← BACK TO LIBRARY</RetroButton>
            </Link>
          </div>
        </WindowCard>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6" data-testid="achievements-page">
        {/* Header */}
        <WindowCard title={`ACHIEVEMENTS - ${achievementsData?.gamename || 'Unknown Game'}`} variant="yellow">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <img 
                src={`https://steamcdn-a.akamaihd.net/steam/apps/${appid}/header.jpg`}
                alt={achievementsData?.gamename}
                className="w-32 h-16 object-cover border-2 border-black"
              />
              <div>
                <h2 className="font-pixel text-lg text-black">{achievementsData?.gamename}</h2>
                <div className="font-vt text-xl text-gray-700">
                  {achievementsData?.achieved_count} / {achievementsData?.total} Achievements
                </div>
              </div>
            </div>
            
            <Link to="/library">
              <RetroButton>← BACK TO LIBRARY</RetroButton>
            </Link>
          </div>
          
          {/* Progress Bar */}
          <div className="mt-4">
            <RetroProgress 
              value={achievementsData?.achieved_count || 0} 
              max={achievementsData?.total || 1}
            />
          </div>
        </WindowCard>

        {/* Filter Toggle */}
        <WindowCard title="FILTER" variant="default">
          <div className="flex gap-4">
            <RetroButton 
              variant={showUnlocked ? 'primary' : 'default'}
              onClick={() => setShowUnlocked(true)}
            >
              🏆 UNLOCKED ({achievementsData?.achieved_count})
            </RetroButton>
            <RetroButton 
              variant={!showUnlocked ? 'primary' : 'default'}
              onClick={() => setShowUnlocked(false)}
            >
              🔒 LOCKED ({achievementsData?.total - achievementsData?.achieved_count})
            </RetroButton>
          </div>
        </WindowCard>

        {/* Achievements List */}
        <WindowCard 
          title={showUnlocked ? 'UNLOCKED ACHIEVEMENTS' : 'LOCKED ACHIEVEMENTS'} 
          variant="default"
        >
          {filteredAchievements.length > 0 ? (
            <div className="space-y-3">
              {filteredAchievements.map((achievement) => (
                <div 
                  key={achievement.apiname}
                  className={`flex items-start gap-4 p-3 border-2 ${
                    achievement.achieved 
                      ? 'bg-green-50 border-green-500' 
                      : 'bg-gray-100 border-gray-400'
                  }`}
                >
                  <div className={`w-12 h-12 flex items-center justify-center text-2xl ${
                    achievement.achieved ? 'bg-retro-yellow' : 'bg-gray-300'
                  } border-2 border-black`}>
                    {achievement.achieved ? '🏆' : '🔒'}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-vt text-xl text-black">
                      {achievement.name || achievement.apiname}
                    </h4>
                    {achievement.description && (
                      <p className="font-courier text-sm text-gray-700">
                        {achievement.description}
                      </p>
                    )}
                    {achievement.achieved && achievement.unlocktime > 0 && (
                      <p className="font-courier text-xs text-green-700 mt-1">
                        Unlocked: {formatDate(achievement.unlocktime)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="font-vt text-xl text-gray-600 text-center p-8">
              {showUnlocked 
                ? 'No achievements unlocked yet. Keep playing!' 
                : 'All achievements unlocked! Congratulations!'}
            </div>
          )}
        </WindowCard>
      </div>
    </Layout>
  );
};

export default Achievements;
