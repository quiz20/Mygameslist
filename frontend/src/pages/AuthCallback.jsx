import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WindowCard } from '../components/RetroUI';

const AuthCallback = () => {
  const [searchParams] = useSearchParams();
  const { handleCallback, handleDiscordLink } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState('Processing login...');
  const [error, setError] = useState(null);

  useEffect(() => {
    const processCallback = async () => {
      // Check if this is a Discord callback
      const discordToken = searchParams.get('token');
      const platform = searchParams.get('platform');
      const code = searchParams.get('code');
      
      if (platform === 'discord' && discordToken) {
        setStatus('Discord authentication successful!');
        // Token is already in URL, handleCallback will process it
        const success = await handleCallback(searchParams.toString());
        if (success) {
          setStatus('Login successful! Redirecting...');
          setTimeout(() => navigate('/dashboard'), 1000);
        } else {
          setError('Discord authentication failed. Please try again.');
          setTimeout(() => navigate('/'), 3000);
        }
        return;
      }

      // Check if this is a Discord link action
      const discordAction = localStorage.getItem('discord_action');
      if (discordAction === 'link' && code) {
        setStatus('Linking Discord account...');
        localStorage.removeItem('discord_action');
        const success = await handleDiscordLink(code);
        if (success) {
          setStatus('Discord linked successfully! Redirecting...');
          setTimeout(() => navigate('/dashboard'), 1000);
        } else {
          setError('Failed to link Discord. Please try again.');
          setTimeout(() => navigate('/dashboard'), 3000);
        }
        return;
      }

      // Steam OpenID callback
      const claimedId = searchParams.get('openid.claimed_id');
      if (claimedId) {
        setStatus('Connecting to Steam servers...');
        const success = await handleCallback(searchParams.toString());
        
        if (success) {
          setStatus('Login successful! Redirecting...');
          setTimeout(() => navigate('/dashboard'), 1000);
        } else {
          setError('Steam authentication failed. Please try again.');
          setTimeout(() => navigate('/'), 3000);
        }
        return;
      }

      // No valid callback params
      setError('Invalid callback. Please try again.');
      setTimeout(() => navigate('/'), 3000);
    };

    processCallback();
  }, [searchParams, handleCallback, handleDiscordLink, navigate]);

  return (
    <div className="min-h-screen bg-retro-black flex items-center justify-center p-8">
      <WindowCard title="AUTH.EXE" variant="yellow">
        <div className="text-center p-8">
          <div className="font-pixel text-lg text-retro-black mb-6">
            {error ? 'ERROR' : 'AUTHENTICATING'}
          </div>
          
          {!error ? (
            <>
              {/* Loading animation */}
              <div className="mb-6">
                <div className="w-64 h-6 bg-white border-2 border-win-border-dark mx-auto overflow-hidden">
                  <div className="h-full bg-win-teal animate-pulse" style={{ width: '60%' }} />
                </div>
              </div>
              <p className="font-vt text-xl text-gray-700">{status}</p>
            </>
          ) : (
            <>
              <div className="mb-6 text-red-600 font-vt text-xl">
                ⚠️ {error}
              </div>
              <p className="font-vt text-lg text-gray-700">
                Redirecting...
              </p>
            </>
          )}
        </div>
      </WindowCard>
    </div>
  );
};

export default AuthCallback;
