from fastapi import FastAPI, APIRouter, HTTPException, Query, Depends, Request
from fastapi.responses import RedirectResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import httpx
import hashlib
import hmac
from jose import jwt, JWTError
from urllib.parse import urlencode, parse_qs, urlparse

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Steam API config
STEAM_API_KEY = os.environ.get('STEAM_API_KEY', '')
JWT_SECRET = os.environ.get('JWT_SECRET', 'default-secret-key')
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# HTTP client for Steam API
http_client = httpx.AsyncClient(timeout=30.0)

# ==================== Models ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    steamid: str
    personaname: str
    avatar: str
    avatarfull: str
    profileurl: str
    created_at: str
    last_login: str

class Game(BaseModel):
    appid: int
    name: str
    playtime_forever: int
    playtime_2weeks: Optional[int] = 0
    img_icon_url: Optional[str] = ""
    img_logo_url: Optional[str] = ""

class Friend(BaseModel):
    steamid: str
    personaname: Optional[str] = ""
    avatar: Optional[str] = ""
    friend_since: Optional[int] = 0

class Achievement(BaseModel):
    apiname: str
    achieved: int
    unlocktime: int
    name: Optional[str] = ""
    description: Optional[str] = ""

class GameAchievements(BaseModel):
    appid: int
    gamename: str
    achievements: List[Achievement]
    total: int
    achieved_count: int

class CompareResult(BaseModel):
    shared_games: List[Game]
    user1_only: List[Game]
    user2_only: List[Game]
    total_shared: int

class TokenData(BaseModel):
    steamid: str

# ==================== Auth Helpers ====================

def create_jwt_token(steamid: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {
        "sub": steamid,
        "exp": expiration,
        "iat": datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_jwt_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload.get("sub")
    except JWTError:
        return None

async def get_current_user(request: Request) -> str:
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth_header.split(" ")[1]
    steamid = verify_jwt_token(token)
    if not steamid:
        raise HTTPException(status_code=401, detail="Invalid token")
    return steamid

# ==================== Steam API Helpers ====================

async def get_player_summaries(steamids: List[str]) -> List[dict]:
    """Fetch player summaries from Steam API"""
    if not steamids:
        return []
    ids_str = ",".join(steamids)
    url = f"https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key={STEAM_API_KEY}&steamids={ids_str}"
    try:
        response = await http_client.get(url)
        response.raise_for_status()
        data = response.json()
        return data.get("response", {}).get("players", [])
    except Exception as e:
        logger.error(f"Error fetching player summaries: {e}")
        return []

async def get_owned_games(steamid: str) -> List[dict]:
    """Fetch owned games from Steam API"""
    url = f"https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key={STEAM_API_KEY}&steamid={steamid}&include_appinfo=true&include_played_free_games=true"
    try:
        response = await http_client.get(url)
        response.raise_for_status()
        data = response.json()
        return data.get("response", {}).get("games", [])
    except Exception as e:
        logger.error(f"Error fetching owned games: {e}")
        return []

async def get_friend_list(steamid: str) -> List[dict]:
    """Fetch friend list from Steam API"""
    url = f"https://api.steampowered.com/ISteamUser/GetFriendList/v1/?key={STEAM_API_KEY}&steamid={steamid}&relationship=friend"
    try:
        response = await http_client.get(url)
        response.raise_for_status()
        data = response.json()
        return data.get("friendslist", {}).get("friends", [])
    except Exception as e:
        logger.error(f"Error fetching friend list: {e}")
        return []

async def get_player_achievements(steamid: str, appid: int) -> dict:
    """Fetch player achievements for a specific game"""
    url = f"https://api.steampowered.com/ISteamUserStats/GetPlayerAchievements/v1/?key={STEAM_API_KEY}&steamid={steamid}&appid={appid}"
    try:
        response = await http_client.get(url)
        response.raise_for_status()
        data = response.json()
        return data.get("playerstats", {})
    except Exception as e:
        logger.error(f"Error fetching achievements for app {appid}: {e}")
        return {}

async def get_game_schema(appid: int) -> dict:
    """Fetch game schema for achievement names"""
    url = f"https://api.steampowered.com/ISteamUserStats/GetSchemaForGame/v2/?key={STEAM_API_KEY}&appid={appid}"
    try:
        response = await http_client.get(url)
        response.raise_for_status()
        data = response.json()
        return data.get("game", {})
    except Exception as e:
        logger.error(f"Error fetching game schema for app {appid}: {e}")
        return {}

async def get_recently_played(steamid: str) -> List[dict]:
    """Fetch recently played games"""
    url = f"https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/?key={STEAM_API_KEY}&steamid={steamid}&count=10"
    try:
        response = await http_client.get(url)
        response.raise_for_status()
        data = response.json()
        return data.get("response", {}).get("games", [])
    except Exception as e:
        logger.error(f"Error fetching recently played games: {e}")
        return []

# ==================== Auth Routes ====================

@api_router.get("/auth/login")
async def steam_login():
    """Redirect to Steam OpenID login"""
    params = {
        "openid.ns": "http://specs.openid.net/auth/2.0",
        "openid.mode": "checkid_setup",
        "openid.return_to": f"{FRONTEND_URL}/auth/callback",
        "openid.realm": FRONTEND_URL,
        "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
        "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select"
    }
    steam_url = f"https://steamcommunity.com/openid/login?{urlencode(params)}"
    return {"login_url": steam_url}

@api_router.get("/auth/validate")
async def validate_steam_login(request: Request):
    """Validate Steam OpenID response and create session"""
    params = dict(request.query_params)
    
    # Extract steamid from claimed_id
    claimed_id = params.get("openid.claimed_id", "")
    if not claimed_id or "steamcommunity.com/openid/id/" not in claimed_id:
        raise HTTPException(status_code=400, detail="Invalid Steam response")
    
    steamid = claimed_id.split("/")[-1]
    
    # Verify with Steam
    params["openid.mode"] = "check_authentication"
    verify_url = f"https://steamcommunity.com/openid/login?{urlencode(params)}"
    
    try:
        response = await http_client.get(verify_url)
        if "is_valid:true" not in response.text:
            raise HTTPException(status_code=401, detail="Steam authentication failed")
    except Exception as e:
        logger.error(f"Steam verification error: {e}")
        raise HTTPException(status_code=401, detail="Steam authentication failed")
    
    # Get player info
    players = await get_player_summaries([steamid])
    if not players:
        raise HTTPException(status_code=404, detail="Steam profile not found")
    
    player = players[0]
    now = datetime.now(timezone.utc).isoformat()
    
    # Store/update user in database
    user_doc = {
        "steamid": steamid,
        "personaname": player.get("personaname", ""),
        "avatar": player.get("avatar", ""),
        "avatarfull": player.get("avatarfull", ""),
        "profileurl": player.get("profileurl", ""),
        "last_login": now
    }
    
    await db.users.update_one(
        {"steamid": steamid},
        {"$set": user_doc, "$setOnInsert": {"created_at": now}},
        upsert=True
    )
    
    # Create JWT token
    token = create_jwt_token(steamid)
    
    return {
        "token": token,
        "user": user_doc
    }

@api_router.get("/auth/me")
async def get_current_user_info(steamid: str = Depends(get_current_user)):
    """Get current authenticated user info"""
    user = await db.users.find_one({"steamid": steamid}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# ==================== Games Routes ====================

@api_router.get("/games/library")
async def get_game_library(steamid: str = Depends(get_current_user)):
    """Get user's game library with hours played"""
    games = await get_owned_games(steamid)
    
    # Format games data
    formatted_games = []
    for game in games:
        formatted_games.append({
            "appid": game.get("appid"),
            "name": game.get("name", "Unknown Game"),
            "playtime_forever": game.get("playtime_forever", 0),
            "playtime_2weeks": game.get("playtime_2weeks", 0),
            "img_icon_url": f"https://media.steampowered.com/steamcommunity/public/images/apps/{game.get('appid')}/{game.get('img_icon_url')}.jpg" if game.get('img_icon_url') else "",
            "img_logo_url": f"https://steamcdn-a.akamaihd.net/steam/apps/{game.get('appid')}/header.jpg"
        })
    
    # Sort by playtime
    formatted_games.sort(key=lambda x: x["playtime_forever"], reverse=True)
    
    return {
        "games": formatted_games,
        "total_games": len(formatted_games),
        "total_playtime": sum(g["playtime_forever"] for g in formatted_games)
    }

@api_router.get("/games/recent")
async def get_recent_games(steamid: str = Depends(get_current_user)):
    """Get recently played games"""
    games = await get_recently_played(steamid)
    
    formatted_games = []
    for game in games:
        formatted_games.append({
            "appid": game.get("appid"),
            "name": game.get("name", "Unknown Game"),
            "playtime_forever": game.get("playtime_forever", 0),
            "playtime_2weeks": game.get("playtime_2weeks", 0),
            "img_icon_url": f"https://media.steampowered.com/steamcommunity/public/images/apps/{game.get('appid')}/{game.get('img_icon_url')}.jpg" if game.get('img_icon_url') else "",
            "img_logo_url": f"https://steamcdn-a.akamaihd.net/steam/apps/{game.get('appid')}/header.jpg"
        })
    
    return {"games": formatted_games}

@api_router.get("/games/profile/{target_steamid}")
async def get_profile_games(target_steamid: str, steamid: str = Depends(get_current_user)):
    """Get another user's game library (for comparison)"""
    games = await get_owned_games(target_steamid)
    
    formatted_games = []
    for game in games:
        formatted_games.append({
            "appid": game.get("appid"),
            "name": game.get("name", "Unknown Game"),
            "playtime_forever": game.get("playtime_forever", 0),
            "playtime_2weeks": game.get("playtime_2weeks", 0),
            "img_icon_url": f"https://media.steampowered.com/steamcommunity/public/images/apps/{game.get('appid')}/{game.get('img_icon_url')}.jpg" if game.get('img_icon_url') else "",
            "img_logo_url": f"https://steamcdn-a.akamaihd.net/steam/apps/{game.get('appid')}/header.jpg"
        })
    
    formatted_games.sort(key=lambda x: x["playtime_forever"], reverse=True)
    
    return {
        "games": formatted_games,
        "total_games": len(formatted_games),
        "total_playtime": sum(g["playtime_forever"] for g in formatted_games)
    }

@api_router.get("/games/compare/{target_steamid}")
async def compare_games(target_steamid: str, steamid: str = Depends(get_current_user)):
    """Compare games between current user and another Steam user"""
    # Get both users' games
    my_games = await get_owned_games(steamid)
    their_games = await get_owned_games(target_steamid)
    
    my_appids = {g["appid"] for g in my_games}
    their_appids = {g["appid"] for g in their_games}
    
    shared_appids = my_appids & their_appids
    my_only_appids = my_appids - their_appids
    their_only_appids = their_appids - my_appids
    
    # Format games
    def format_game(game):
        return {
            "appid": game.get("appid"),
            "name": game.get("name", "Unknown Game"),
            "playtime_forever": game.get("playtime_forever", 0),
            "img_logo_url": f"https://steamcdn-a.akamaihd.net/steam/apps/{game.get('appid')}/header.jpg"
        }
    
    shared_games = [format_game(g) for g in my_games if g["appid"] in shared_appids]
    my_only = [format_game(g) for g in my_games if g["appid"] in my_only_appids]
    their_only = [format_game(g) for g in their_games if g["appid"] in their_only_appids]
    
    # Get target user info
    target_info = await get_player_summaries([target_steamid])
    target_user = target_info[0] if target_info else {"personaname": "Unknown User"}
    
    return {
        "target_user": {
            "steamid": target_steamid,
            "personaname": target_user.get("personaname", "Unknown"),
            "avatar": target_user.get("avatarfull", "")
        },
        "shared_games": shared_games,
        "my_only": my_only,
        "their_only": their_only,
        "stats": {
            "shared_count": len(shared_games),
            "my_only_count": len(my_only),
            "their_only_count": len(their_only)
        }
    }

# ==================== Friends Routes ====================

@api_router.get("/friends")
async def get_friends(steamid: str = Depends(get_current_user)):
    """Get user's Steam friends list with profile info"""
    friends = await get_friend_list(steamid)
    
    if not friends:
        return {"friends": []}
    
    # Get friend summaries in batches
    friend_ids = [f["steamid"] for f in friends]
    friend_info = {}
    
    # Batch requests (max 100 per request)
    for i in range(0, len(friend_ids), 100):
        batch = friend_ids[i:i+100]
        summaries = await get_player_summaries(batch)
        for s in summaries:
            friend_info[s["steamid"]] = s
    
    # Combine friend data
    formatted_friends = []
    for friend in friends:
        fid = friend["steamid"]
        info = friend_info.get(fid, {})
        formatted_friends.append({
            "steamid": fid,
            "personaname": info.get("personaname", "Unknown"),
            "avatar": info.get("avatar", ""),
            "avatarfull": info.get("avatarfull", ""),
            "profileurl": info.get("profileurl", ""),
            "personastate": info.get("personastate", 0),
            "friend_since": friend.get("friend_since", 0)
        })
    
    # Sort by persona state (online first) then by name
    formatted_friends.sort(key=lambda x: (-x["personastate"], x["personaname"].lower()))
    
    return {"friends": formatted_friends}

# ==================== Achievements Routes ====================

@api_router.get("/achievements/{appid}")
async def get_game_achievements(appid: int, steamid: str = Depends(get_current_user)):
    """Get achievements for a specific game"""
    achievements_data = await get_player_achievements(steamid, appid)
    
    if not achievements_data.get("achievements"):
        return {
            "gamename": achievements_data.get("gameName", "Unknown Game"),
            "achievements": [],
            "total": 0,
            "achieved_count": 0
        }
    
    # Get achievement schema for names/descriptions
    schema = await get_game_schema(appid)
    schema_achievements = {}
    for ach in schema.get("availableGameStats", {}).get("achievements", []):
        schema_achievements[ach["name"]] = {
            "displayName": ach.get("displayName", ach["name"]),
            "description": ach.get("description", "")
        }
    
    achievements = []
    achieved_count = 0
    for ach in achievements_data.get("achievements", []):
        apiname = ach.get("apiname", "")
        schema_info = schema_achievements.get(apiname, {})
        if ach.get("achieved", 0) == 1:
            achieved_count += 1
        achievements.append({
            "apiname": apiname,
            "achieved": ach.get("achieved", 0),
            "unlocktime": ach.get("unlocktime", 0),
            "name": schema_info.get("displayName", apiname),
            "description": schema_info.get("description", "")
        })
    
    # Sort: achieved first, then by unlock time
    achievements.sort(key=lambda x: (-x["achieved"], -x["unlocktime"]))
    
    return {
        "gamename": achievements_data.get("gameName", "Unknown Game"),
        "achievements": achievements,
        "total": len(achievements),
        "achieved_count": achieved_count
    }

# ==================== Stats Routes ====================

@api_router.get("/stats/overview")
async def get_stats_overview(steamid: str = Depends(get_current_user)):
    """Get overview statistics for the user"""
    games = await get_owned_games(steamid)
    recent = await get_recently_played(steamid)
    friends = await get_friend_list(steamid)
    
    total_playtime = sum(g.get("playtime_forever", 0) for g in games)
    recent_playtime = sum(g.get("playtime_2weeks", 0) for g in recent)
    
    # Most played game
    most_played = None
    if games:
        sorted_games = sorted(games, key=lambda x: x.get("playtime_forever", 0), reverse=True)
        if sorted_games:
            mp = sorted_games[0]
            most_played = {
                "appid": mp.get("appid"),
                "name": mp.get("name", "Unknown"),
                "playtime_forever": mp.get("playtime_forever", 0),
                "img_logo_url": f"https://steamcdn-a.akamaihd.net/steam/apps/{mp.get('appid')}/header.jpg"
            }
    
    return {
        "total_games": len(games),
        "total_playtime_minutes": total_playtime,
        "total_playtime_hours": round(total_playtime / 60, 1),
        "recent_playtime_minutes": recent_playtime,
        "recent_playtime_hours": round(recent_playtime / 60, 1),
        "friends_count": len(friends),
        "most_played_game": most_played
    }

@api_router.get("/profile/{target_steamid}")
async def get_profile(target_steamid: str, steamid: str = Depends(get_current_user)):
    """Get another user's public profile"""
    profiles = await get_player_summaries([target_steamid])
    if not profiles:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    profile = profiles[0]
    return {
        "steamid": profile.get("steamid"),
        "personaname": profile.get("personaname"),
        "avatar": profile.get("avatar"),
        "avatarfull": profile.get("avatarfull"),
        "profileurl": profile.get("profileurl"),
        "personastate": profile.get("personastate", 0)
    }

# ==================== Legacy Routes ====================

@api_router.get("/")
async def root():
    return {"message": "My Games List API - 90s Edition"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
    await http_client.aclose()
