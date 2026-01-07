# MyGamesList - PRD

## Original Problem Statement
Build a website called "MyGamesList" that connects to Steam and Xbox and displays:
- Games owned by user
- Hours played per game
- Shared games comparison when viewing another user's profile
- 90's aesthetic with yellow/black colors and Windows 95 style
- Crossplay game toggle
- Donation section

## User Choices
- **Authentication**: Steam OpenID + Xbox via OpenXBL API
- **Design**: Retro pixelated look with yellow (#FFD700) and black (#050505) colors, Windows 95/98 style interface
- **Shared Games**: Compare with any public Steam profile OR friends from friends list
- **Features**: Achievement tracking, recent playtime statistics, game filtering/sorting, crossplay toggle
- **Nintendo**: Excluded (no public API)
- **Donation**: PayPal donation buttons at bottom of pages

## User Personas
1. **Casual Gamer**: Wants to see their game collection and track playtime
2. **Completionist**: Interested in achievement tracking across games
3. **Social Gamer**: Wants to compare game libraries with friends to find shared games to play together
4. **Cross-platform Gamer**: Wants to find games they can play with friends on different platforms

## Core Requirements
- Steam OpenID authentication (login via Steam account)
- Xbox authentication via OpenXBL API
- Display game library with hours played
- Friends list with online status
- Game comparison between users (shared games)
- Achievement tracking per game
- Recent playtime statistics
- Game filtering and sorting
- Crossplay game detection and toggle
- Donation section
- 90's Windows 95 aesthetic

## Tech Stack
- **Frontend**: React 19, TailwindCSS, React Router
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Authentication**: Steam OpenID 2.0, Xbox via OpenXBL, JWT sessions
- **External APIs**: Steam Web API, OpenXBL API

## What's Been Implemented (Jan 7, 2026)

### Backend (/app/backend/server.py)
- [x] Steam OpenID authentication flow
- [x] Xbox OpenXBL authentication flow
- [x] JWT token generation/validation with platform support
- [x] User management (MongoDB) for both platforms
- [x] Game library endpoint for Steam and Xbox
- [x] Recent games endpoint
- [x] Friends list endpoint for both platforms
- [x] Game comparison endpoint
- [x] Achievement endpoint
- [x] Stats overview endpoint with gamerscore for Xbox
- [x] Profile lookup endpoint

### Frontend
- [x] Login page with Steam + Xbox buttons
- [x] Auth callback handler
- [x] Dashboard with stats overview and platform badge
- [x] Game library page with search/sort
- [x] Friends list page
- [x] Game comparison page
- [x] Achievements page
- [x] **Crossplay Games page** with toggle filter
- [x] **Donation Section** component
- [x] Windows 95 style components
- [x] Taskbar with start menu
- [x] Marquee banner with "MYGAMESLIST" branding

### Design Implementation
- [x] Yellow/Black color scheme
- [x] Windows 95 beveled buttons
- [x] Window title bars with controls
- [x] Pixel fonts (Press Start 2P, VT323)
- [x] CRT scanlines effect
- [x] Platform badges (Steam blue, Xbox green)

## API Keys Configured
- Steam API Key: ✅ Configured
- OpenXBL API Key: ✅ Configured (Gamertag: Quizcraft8893)

## Prioritized Backlog

### P0 (Critical - Must Have)
- All P0 features implemented ✅

### P1 (High Priority)
- [ ] Xbox achievements display
- [ ] Cross-platform game comparison (Steam vs Xbox)
- [ ] Persistent game data caching

### P2 (Nice to Have)
- [ ] Game statistics charts/visualizations
- [ ] Export game library data
- [ ] More crossplay game database entries

## Next Tasks
1. Expand crossplay game database
2. Add Xbox achievements display
3. Cross-platform comparison feature
