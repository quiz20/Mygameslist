import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WindowCard } from '../components/RetroUI';

const AuthCallback = () => {
  const [searchParams] = useSearchParams();
  const { handleCallback } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState('Validating Steam login...');
  const [error, setError] = useState(null);

  useEffect(() => {
    const processCallback = async () => {
      setStatus('Connecting to Steam servers...');
      
      // Check if we have OpenID params
      const claimedId = searchParams.get('openid.claimed_id');
      if (!claimedId) {
        setError('Invalid Steam response. Please try again.');
        setTimeout(() => navigate('/'), 3000);
        return;
      }

      setStatus('Authenticating user...');
      const success = await handleCallback(searchParams.toString());
      
      if (success) {
        setStatus('Login successful! Redirecting...');
        setTimeout(() => navigate('/dashboard'), 1000);
      } else {
        setError('Authentication failed. Please try again.');
        setTimeout(() => navigate('/'), 3000);
      }
    };

    processCallback();
  }, [searchParams, handleCallback, navigate]);

  return (
    <div className="min-h-screen bg-retro-black flex items-center justify-center p-8">
      <WindowCard title="STEAM AUTH.EXE" variant="yellow">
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
                Redirecting to login page...
              </p>
            </>
          )}
        </div>
      </WindowCard>
    </div>
  );
};

export default AuthCallback;
