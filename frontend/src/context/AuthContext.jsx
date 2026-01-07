import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('steam_token'));
  const [platform, setPlatform] = useState(localStorage.getItem('platform') || 'steam');
  const [loading, setLoading] = useState(true);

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
      if (data.login_url) {
        window.location.href = data.login_url;
      } else if (data.error) {
        alert(data.error);
      }
    } catch (error) {
      console.error('Error initiating Xbox login:', error);
      alert('Xbox login is not configured. Please add OpenXBL API key.');
    }
  };

  const handleCallback = async (searchParams) => {
    try {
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

  const logout = () => {
    localStorage.removeItem('steam_token');
    localStorage.removeItem('platform');
    setToken(null);
    setUser(null);
    setPlatform('steam');
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      platform,
      loading, 
      login, 
      loginXbox,
      logout, 
      handleCallback,
      handleXboxCallback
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
