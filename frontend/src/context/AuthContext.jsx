import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('steam_token'));
  const [platform, setPlatform] = useState(localStorage.getItem('platform') || 'steam');
  const [loading, setLoading] = useState(true);
  const [discordStatus, setDiscordStatus] = useState(null);

  useEffect(() => {
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const response = await fetch(`${API}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        setPlatform(userData.platform || 'steam');
        // Fetch Discord status
        fetchDiscordStatus();
      } else {
        logout();
      }
    } catch (error) {
      console.error('Error fetching user:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const fetchDiscordStatus = async () => {
    try {
      const response = await fetch(`${API}/auth/discord/status`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setDiscordStatus(data);
      }
    } catch (error) {
      console.error('Error fetching Discord status:', error);
    }
  };

  const login = async () => {
    try {
      localStorage.setItem('platform', 'steam');
      const response = await fetch(`${API}/auth/login`);
      const data = await response.json();
      window.location.href = data.login_url;
    } catch (error) {
      console.error('Error initiating Steam login:', error);
    }
  };

  const loginXbox = async () => {
    try {
      localStorage.setItem('platform', 'xbox');
      const response = await fetch(`${API}/auth/xbox/login`);
      const data = await response.json();
      
      if (data.error) {
        alert(data.error);
        return;
      }
      
      // If auto_login is true, we got a token directly
      if (data.auto_login && data.token) {
        localStorage.setItem('steam_token', data.token);
        localStorage.setItem('platform', 'xbox');
        setToken(data.token);
        setUser(data.user);
        setPlatform('xbox');
        return;
      }
      
      // Fallback for OAuth flow if implemented
      if (data.login_url) {
        window.location.href = data.login_url;
      }
    } catch (error) {
      console.error('Error initiating Xbox login:', error);
      alert('Xbox login failed. Please try again.');
    }
  };

  const loginDiscord = async () => {
    try {
      localStorage.setItem('platform', 'discord');
      const response = await fetch(`${API}/auth/discord/login`);
      const data = await response.json();
      if (data.login_url) {
        window.location.href = data.login_url;
      }
    } catch (error) {
      console.error('Error initiating Discord login:', error);
    }
  };

  const linkDiscord = async () => {
    try {
      const response = await fetch(`${API}/auth/discord/login`);
      const data = await response.json();
      if (data.login_url) {
        // Store that we're linking, not logging in
        localStorage.setItem('discord_action', 'link');
        window.location.href = data.login_url;
      }
    } catch (error) {
      console.error('Error initiating Discord link:', error);
    }
  };

  const unlinkDiscord = async () => {
    try {
      const response = await fetch(`${API}/auth/discord/unlink`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        setDiscordStatus({ connected: false });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error unlinking Discord:', error);
      return false;
    }
  };

  const handleCallback = async (searchParams) => {
    try {
      // Check if this is a Discord callback with token
      const urlParams = new URLSearchParams(searchParams);
      const discordToken = urlParams.get('token');
      const callbackPlatform = urlParams.get('platform');
      
      if (callbackPlatform === 'discord' && discordToken) {
        localStorage.setItem('steam_token', discordToken);
        localStorage.setItem('platform', 'discord');
        setToken(discordToken);
        setPlatform('discord');
        await fetchUser();
        return true;
      }
      
      // Steam callback
      const response = await fetch(`${API}/auth/validate?${searchParams}`);
      
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('steam_token', data.token);
        localStorage.setItem('platform', 'steam');
        setToken(data.token);
        setUser(data.user);
        setPlatform('steam');
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error validating login:', error);
      return false;
    }
  };

  const handleXboxCallback = async (code) => {
    try {
      const response = await fetch(`${API}/auth/xbox/callback?code=${code}`);
      
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('steam_token', data.token);
        localStorage.setItem('platform', 'xbox');
        setToken(data.token);
        setUser(data.user);
        setPlatform('xbox');
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error validating Xbox login:', error);
      return false;
    }
  };

  const handleDiscordLink = async (code) => {
    try {
      const response = await fetch(`${API}/auth/discord/link`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ code })
      });
      
      if (response.ok) {
        await fetchDiscordStatus();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error linking Discord:', error);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('steam_token');
    localStorage.removeItem('platform');
    localStorage.removeItem('discord_action');
    setToken(null);
    setUser(null);
    setPlatform('steam');
    setDiscordStatus(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      platform,
      loading, 
      discordStatus,
      login, 
      loginXbox,
      loginDiscord,
      linkDiscord,
      unlinkDiscord,
      logout, 
      handleCallback,
      handleXboxCallback,
      handleDiscordLink,
      fetchDiscordStatus
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
