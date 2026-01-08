import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton, RetroInput } from '../components/RetroUI';
import Layout from '../components/Layout';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Preset backgrounds
const PRESET_BACKGROUNDS = [
  { name: 'None', url: '', color: '' },
  { name: 'Retro Grid', url: 'https://i.imgur.com/3KxQCvK.png', color: '#000' },
  { name: 'Starfield', url: 'https://i.imgur.com/YqKQYqN.gif', color: '#000' },
  { name: 'Matrix', url: 'https://i.imgur.com/OjQKvNy.gif', color: '#000' },
  { name: 'Vaporwave', url: 'https://i.imgur.com/8QXZQ1c.gif', color: '#ff71ce' },
  { name: 'Windows 95', url: '', color: '#008080' },
  { name: 'Dark Mode', url: '', color: '#1a1a2e' },
  { name: 'Purple Haze', url: '', color: '#4a0e4e' },
];

const Settings = () => {
  const { token } = useAuth();
  const [backgroundUrl, setBackgroundUrl] = useState('');
  const [backgroundColor, setBackgroundColor] = useState('');
  const [backgroundStyle, setBackgroundStyle] = useState('cover');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBackground();
  }, []);

  const fetchBackground = async () => {
    try {
      const response = await fetch(`${API}/profile/background`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        // Handle both response formats
        if (data.background) {
          setBackgroundUrl(data.background.url || '');
          setBackgroundColor(data.background.color || '');
          setBackgroundStyle(data.background.style || 'cover');
        } else {
          setBackgroundUrl(data.background_url || '');
          setBackgroundColor(data.background_color || '');
          setBackgroundStyle(data.background_style || 'cover');
        }
      }
    } catch (error) {
      console.error('Error fetching background:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveBackground = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const response = await fetch(`${API}/profile/background`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          background_url: backgroundUrl,
          background_color: backgroundColor,
          background_style: backgroundStyle
        })
      });
      if (response.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (error) {
      console.error('Error saving background:', error);
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (preset) => {
    setBackgroundUrl(preset.url);
    setBackgroundColor(preset.color);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <WindowCard title="LOADING.EXE">
            <div className="font-vt text-xl text-center p-8">
              Loading settings...
              <div className="animate-blink inline-block ml-2">▌</div>
            </div>
          </WindowCard>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6" data-testid="settings-page">
        {/* Header */}
        <WindowCard title="SETTINGS.EXE" variant="yellow">
          <p className="font-vt text-lg text-black">
            Customize your profile! 🎨
          </p>
        </WindowCard>

        {/* Background Preview */}
        <WindowCard title="BACKGROUND PREVIEW" variant="teal">
          <div 
            className="w-full h-48 border-4 border-win-border-dark relative overflow-hidden"
            style={{
              backgroundColor: backgroundColor || '#c0c0c0',
              backgroundImage: backgroundUrl ? `url(${backgroundUrl})` : 'none',
              backgroundSize: backgroundStyle,
              backgroundPosition: 'center',
              backgroundRepeat: backgroundStyle === 'tile' ? 'repeat' : 'no-repeat'
            }}
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-win-grey bg-opacity-90 p-4 border-2 border-win-border-dark">
                <span className="font-vt text-lg text-black">Preview Area</span>
              </div>
            </div>
          </div>
        </WindowCard>

        {/* Preset Backgrounds */}
        <WindowCard title="PRESET BACKGROUNDS" variant="default">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {PRESET_BACKGROUNDS.map((preset, index) => (
              <button
                key={index}
                onClick={() => applyPreset(preset)}
                className={`p-2 border-2 border-win-border-dark hover:border-retro-yellow transition-none ${
                  backgroundUrl === preset.url && backgroundColor === preset.color 
                    ? 'border-retro-yellow bg-retro-yellow' 
                    : 'bg-white'
                }`}
              >
                <div 
                  className="w-full h-16 border border-black mb-2"
                  style={{
                    backgroundColor: preset.color || '#c0c0c0',
                    backgroundImage: preset.url ? `url(${preset.url})` : 'none',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                />
                <span className="font-vt text-sm text-black">{preset.name}</span>
              </button>
            ))}
          </div>
        </WindowCard>

        {/* Custom Background */}
        <WindowCard title="CUSTOM BACKGROUND" variant="default">
          <div className="space-y-4">
            <div>
              <label className="font-vt text-lg text-black block mb-2">
                Image URL (optional):
              </label>
              <RetroInput
                type="url"
                value={backgroundUrl}
                onChange={(e) => setBackgroundUrl(e.target.value)}
                placeholder="https://example.com/image.jpg"
                className="w-full"
              />
            </div>
            
            <div>
              <label className="font-vt text-lg text-black block mb-2">
                Background Color:
              </label>
              <div className="flex gap-3 items-center">
                <input
                  type="color"
                  value={backgroundColor || '#c0c0c0'}
                  onChange={(e) => setBackgroundColor(e.target.value)}
                  className="w-12 h-12 border-2 border-win-border-dark cursor-pointer"
                />
                <RetroInput
                  type="text"
                  value={backgroundColor}
                  onChange={(e) => setBackgroundColor(e.target.value)}
                  placeholder="#000000"
                  className="w-32"
                />
              </div>
            </div>

            <div>
              <label className="font-vt text-lg text-black block mb-2">
                Background Style:
              </label>
              <div className="flex gap-2">
                {['cover', 'contain', 'tile'].map((style) => (
                  <RetroButton
                    key={style}
                    variant={backgroundStyle === style ? 'primary' : 'default'}
                    onClick={() => setBackgroundStyle(style)}
                    className="text-sm"
                  >
                    {style.toUpperCase()}
                  </RetroButton>
                ))}
              </div>
            </div>
          </div>
        </WindowCard>

        {/* Save Button */}
        <div className="flex gap-4 items-center">
          <RetroButton
            variant="primary"
            onClick={saveBackground}
            disabled={saving}
            className="text-xl px-8"
          >
            {saving ? 'SAVING...' : '💾 SAVE SETTINGS'}
          </RetroButton>
          {saved && (
            <span className="font-vt text-lg text-green-600">
              ✓ Settings saved!
            </span>
          )}
        </div>

        {/* Tips */}
        <WindowCard title="TIPS" variant="default">
          <div className="bg-retro-black text-retro-yellow p-4 font-vt text-lg">
            <p className="mb-2">💡 Use direct image URLs (ending in .jpg, .png, .gif)</p>
            <p className="mb-2">💡 GIF backgrounds work for animated effects!</p>
            <p>💡 Background color shows if image fails to load</p>
          </div>
        </WindowCard>
      </div>
    </Layout>
  );
};

export default Settings;
