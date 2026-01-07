# My Games List - PRD

## Original Problem Statement
Build a website called "My Games List" that connects to Steam and displays:
- Games owned by user
- Hours played per game
- Shared games comparison when viewing another user's profile
- 90's aesthetic with yellow/black colors and Windows 95 style

## User Choices
- **Authentication**: Steam OpenID (users log in with Steam account directly)
- **Design**: Retro pixelated look with yellow (#FFD700) and black (#050505) colors, Windows 95/98 style interface
- **Shared Games**: Compare with any public Steam profile OR friends from friends list
- **Features**: Achievement tracking, recent playtime statistics, game filtering/sorting

## User Personas
1. **Casual Gamer**: Wants to see their game collection and track playtime
2. **Completionist**: Interested in achievement tracking across games
3. **Social Gamer**: Wants to compare game libraries with friends to find shared games to play together

## Core Requirements
- Steam OpenID authentication (login via Steam account)
- Display game library with hours played
- Friends list with online status
- Game comparison between users (shared games)
- Achievement tracking per game
- Recent playtime statistics
- Game filtering and sorting
- 90's Windows 95 aesthetic

## Tech Stack
- **Frontend**: React 19, TailwindCSS, React Router
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Authentication**: Steam OpenID 2.0 + JWT sessions
- **External API**: Steam Web API

## What's Been Implemented (Jan 7, 2026)

### Backend (/app/backend/server.py)
- [x] Steam OpenID authentication flow
- [x] JWT token generation/validation
- [x] User management (MongoDB)
- [x] Game library endpoint (`/api/games/library`)
- [x] Recent games endpoint (`/api/games/recent`)
- [x] Friends list endpoint (`/api/friends`)
- [x] Game comparison endpoint (`/api/games/compare/{steamid}`)
- [x] Achievement endpoint (`/api/achievements/{appid}`)
- [x] Stats overview endpoint (`/api/stats/overview`)
- [x] Profile lookup endpoint (`/api/profile/{steamid}`)

### Frontend
- [x] Login page with 90's aesthetic
- [x] Auth callback handler
- [x] Dashboard with stats overview
- [x] Game library page with search/sort
- [x] Friends list page
- [x] Game comparison page
- [x] Achievements page
- [x] Windows 95 style components (WindowCard, RetroButton, etc.)
- [x] Taskbar with start menu
- [x] Marquee banner
- [x] Scanlines overlay effect
- [x] Custom retro cursor

### Design Implementation
- [x] Yellow/Black color scheme
- [x] Windows 95 beveled buttons
- [x] Window title bars with controls
- [x] Pixel fonts (Press Start 2P, VT323)
- [x] CRT scanlines effect
- [x] Blinking cursor animation
- [x] Custom scrollbars

## Prioritized Backlog

### P0 (Critical - Must Have)
- All P0 features implemented ✅

### P1 (High Priority)
- [ ] Persistent game data caching (reduce API calls)
- [ ] Error handling improvements for rate-limited Steam API
- [ ] Profile visibility check before comparison

### P2 (Nice to Have)
- [ ] Game statistics charts/visualizations
- [ ] Achievement completion percentage tracking
- [ ] Game wishlist tracking
- [ ] Export game library data

## Next Tasks
1. Test the full Steam login flow end-to-end
2. Add rate limiting/caching for Steam API calls
3. Improve error messages for private profiles
4. Add sound effects for retro feel (optional)
