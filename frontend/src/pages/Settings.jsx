import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { WindowCard, RetroButton, RetroInput } from '../components/RetroUI';
import Layout from '../components/Layout';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Simplified preset backgrounds (removed Retro Grid, Starfield, Matrix, Vaporwave)
const PRESET_PROFILE_BACKGROUNDS = [
  { name: 'None', url: '', color: '' },
  { name: 'Windows 95 Teal', url: '', color: '#008080' },
  { name: 'Dark Mode', url: '', color: '#1a1a2e' },
  { name: 'Purple Haze', url: '', color: '#4a0e4e' },
  { name: 'Midnight Blue', url: '', color: '#191970' },
  { name: 'Forest Green', url: '', color: '#228B22' },
  { name: 'Crimson', url: '', color: '#DC143C' },
  { name: 'Gold', url: '', color: '#FFD700' },
];

// Site background presets
const PRESET_SITE_BACKGROUNDS = [
  { name: 'Default Black', color: '#000000' },
  { name: 'Dark Grey', color: '#1a1a1a' },
  { name: 'Navy', color: '#0a0a2e' },
  { name: 'Dark Green', color: '#0a1a0a' },
  { name: 'Dark Purple', color: '#1a0a2e' },
  { name: 'Charcoal', color: '#36454F' },
];

const Settings = () => {
  const { token } = useAuth();
  // Profile background settings
  const [backgroundUrl, setBackgroundUrl] = useState('');
  const [backgroundColor, setBackgroundColor] = useState('');
  const [backgroundStyle, setBackgroundStyle] = useState('cover');
  // Site background settings
  const [siteBackgroundColor, setSiteBackgroundColor] = useState('#000000');
  
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('profile');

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
        setBackgroundUrl(data.background_url || '');
        setBackgroundColor(data.background_color || '');
        setBackgroundStyle(data.background_style || 'cover');
        setSiteBackgroundColor(data.site_background_color || '#000000');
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
          background_style: backgroundStyle,
          site_background_color: siteBackgroundColor
        })
      });
      if (response.ok) {
        setSaved(true);
        // Apply site background immediately
        document.documentElement.style.setProperty('--site-bg-color', siteBackgroundColor);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (error) {
      console.error('Error saving background:', error);
    } finally {
      setSaving(false);
    }
  };

  const applyProfilePreset = (preset) => {
    setBackgroundUrl(preset.url);
    setBackgroundColor(preset.color);
  };

  const applySitePreset = (preset) => {
    setSiteBackgroundColor(preset.color);
  };

  if (loading) {
    return (
      <Layout siteBackground={siteBackgroundColor}>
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
    <Layout siteBackground={siteBackgroundColor}>
      <div className="space-y-6" data-testid="settings-page">
        {/* Header */}
        <WindowCard title="SETTINGS.EXE" variant="yellow">
          <p className="font-vt text-lg text-black">
            Customize your profile and site appearance! 🎨
          </p>
        </WindowCard>

        {/* Section Tabs */}
        <div className="flex gap-2">
          <RetroButton
            variant={activeSection === 'profile' ? 'primary' : 'default'}
            onClick={() => setActiveSection('profile')}
          >
            👤 PROFILE BACKGROUND
          </RetroButton>
          <RetroButton
            variant={activeSection === 'site' ? 'primary' : 'default'}
            onClick={() => setActiveSection('site')}
          >
            🖥️ SITE BACKGROUND
          </RetroButton>
        </div>

        {/* Profile Background Section */}
        {activeSection === 'profile' && (
          <>
            {/* Profile Background Preview */}
            <WindowCard title="PROFILE BACKGROUND PREVIEW" variant="teal">
              <div 
                className="w-full h-48 border-4 border-win-border-dark relative overflow-hidden"
                style={{
                  backgroundColor: backgroundColor || '#c0c0c0',
                  backgroundImage: backgroundUrl ? `url(${backgroundUrl})` : 'none',
                  backgroundSize: backgroundStyle === 'tile' ? 'auto' : backgroundStyle,
                  backgroundPosition: 'center',
                  backgroundRepeat: backgroundStyle === 'tile' ? 'repeat' : 'no-repeat'
                }}
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="bg-white bg-opacity-90 p-4 border-2 border-win-border-dark rounded">
                    <span className="font-vt text-lg text-black">Profile Card Preview</span>
                  </div>
                </div>
              </div>
            </WindowCard>

            {/* Preset Colors */}
            <WindowCard title="PRESET COLORS" variant="default">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {PRESET_PROFILE_BACKGROUNDS.map((preset, index) => (
                  <button
                    key={index}
                    onClick={() => applyProfilePreset(preset)}
                    className={`p-2 border-2 border-win-border-dark hover:border-retro-yellow transition-none ${
                      backgroundColor === preset.color && !backgroundUrl
                        ? 'border-retro-yellow bg-retro-yellow' 
                        : 'bg-white'
                    }`}
                  >
                    <div 
                      className="w-full h-12 border border-black mb-2"
                      style={{
                        backgroundColor: preset.color || '#c0c0c0'
                      }}
                    />
                    <span className="font-vt text-sm text-black">{preset.name}</span>
                  </button>
                ))}
              </div>
            </WindowCard>

            {/* Color Wheel */}
            <WindowCard title="🎨 CUSTOM COLOR PICKER" variant="default">
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row gap-6 items-start">
                  {/* Large Color Wheel */}
                  <div className="flex flex-col items-center">
                    <label className="font-vt text-lg text-black mb-2">Pick a Color:</label>
                    <input
                      type="color"
                      value={backgroundColor || '#c0c0c0'}
                      onChange={(e) => {
                        setBackgroundColor(e.target.value);
                        setBackgroundUrl(''); // Clear URL when picking color
                      }}
                      className="w-32 h-32 border-4 border-win-border-dark cursor-pointer"
                      style={{ padding: 0 }}
                    />
                  </div>
                  
                  {/* Color Code Input */}
                  <div className="flex-1">
                    <label className="font-vt text-lg text-black block mb-2">
                      Or enter hex code:
                    </label>
                    <RetroInput
                      type="text"
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      placeholder="#008080"
                      className="w-full max-w-xs"
                    />
                    <p className="font-courier text-sm text-gray-600 mt-2">
                      Current: {backgroundColor || 'None'}
                    </p>
                  </div>
                </div>

                {/* Image URL (optional) */}
                <div>
                  <label className="font-vt text-lg text-black block mb-2">
                    Custom Image URL (optional):
                  </label>
                  <RetroInput
                    type="url"
                    value={backgroundUrl}
                    onChange={(e) => setBackgroundUrl(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="w-full"
                  />
                </div>

                {backgroundUrl && (
                  <div>
                    <label className="font-vt text-lg text-black block mb-2">
                      Image Style:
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
                )}
              </div>
            </WindowCard>
          </>
        )}

        {/* Site Background Section */}
        {activeSection === 'site' && (
          <>
            {/* Site Background Preview */}
            <WindowCard title="SITE BACKGROUND PREVIEW" variant="teal">
              <div 
                className="w-full h-48 border-4 border-win-border-dark relative overflow-hidden"
                style={{ backgroundColor: siteBackgroundColor }}
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="bg-win-grey p-4 border-2 border-win-border-dark shadow-retro">
                    <span className="font-vt text-lg text-black">This is how the site background will look</span>
                  </div>
                </div>
              </div>
              <p className="font-vt text-sm text-gray-600 mt-2">
                This changes the dark area behind all the windows on the site.
              </p>
            </WindowCard>

            {/* Preset Site Colors */}
            <WindowCard title="PRESET SITE COLORS" variant="default">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {PRESET_SITE_BACKGROUNDS.map((preset, index) => (
                  <button
                    key={index}
                    onClick={() => applySitePreset(preset)}
                    className={`p-2 border-2 border-win-border-dark hover:border-retro-yellow transition-none ${
                      siteBackgroundColor === preset.color 
                        ? 'border-retro-yellow bg-retro-yellow' 
                        : 'bg-white'
                    }`}
                  >
                    <div 
                      className="w-full h-16 border border-black mb-2"
                      style={{ backgroundColor: preset.color }}
                    />
                    <span className="font-vt text-sm text-black">{preset.name}</span>
                  </button>
                ))}
              </div>
            </WindowCard>

            {/* Site Color Wheel */}
            <WindowCard title="🎨 CUSTOM SITE COLOR" variant="default">
              <div className="flex flex-col md:flex-row gap-6 items-start">
                {/* Large Color Wheel */}
                <div className="flex flex-col items-center">
                  <label className="font-vt text-lg text-black mb-2">Pick Site Color:</label>
                  <input
                    type="color"
                    value={siteBackgroundColor}
                    onChange={(e) => setSiteBackgroundColor(e.target.value)}
                    className="w-32 h-32 border-4 border-win-border-dark cursor-pointer"
                    style={{ padding: 0 }}
                  />
                </div>
                
                {/* Color Code Input */}
                <div className="flex-1">
                  <label className="font-vt text-lg text-black block mb-2">
                    Or enter hex code:
                  </label>
                  <RetroInput
                    type="text"
                    value={siteBackgroundColor}
                    onChange={(e) => setSiteBackgroundColor(e.target.value)}
                    placeholder="#000000"
                    className="w-full max-w-xs"
                  />
                  <p className="font-courier text-sm text-gray-600 mt-2">
                    Current: {siteBackgroundColor}
                  </p>
                </div>
              </div>
            </WindowCard>
          </>
        )}

        {/* Save Button */}
        <div className="flex gap-4 items-center">
          <RetroButton
            variant="primary"
            onClick={saveBackground}
            disabled={saving}
            className="text-xl px-8"
          >
            {saving ? 'SAVING...' : '💾 SAVE ALL SETTINGS'}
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
            <p className="mb-2">💡 Profile Background: Shows around your profile card on the dashboard</p>
            <p className="mb-2">💡 Site Background: Changes the dark area behind all windows</p>
            <p>💡 Use the color wheel or enter any hex color code!</p>
          </div>
        </WindowCard>
      </div>
    </Layout>
  );
};

export default Settings;
