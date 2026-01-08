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
OPENXBL_API_KEY = os.environ.get('OPENXBL_API_KEY', '')
JWT_SECRET = os.environ.get('JWT_SECRET', 'default-secret-key')
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Discord OAuth config
DISCORD_CLIENT_ID = os.environ.get('DISCORD_CLIENT_ID', '')
DISCORD_CLIENT_SECRET = os.environ.get('DISCORD_CLIENT_SECRET', '')
DISCORD_REDIRECT_URI = os.environ.get('DISCORD_REDIRECT_URI', '')
DISCORD_API_URL = "https://discord.com/api/v10"
DISCORD_OAUTH_SCOPES = "identify guilds"

# Share link domain
SHARE_DOMAIN = os.environ.get('SHARE_DOMAIN', FRONTEND_URL)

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
    steamid: Optional[str] = None
    xuid: Optional[str] = None
    platform: str = "steam"
    personaname: str
    gamertag: Optional[str] = None
    avatar: str
    avatarfull: str
    profileurl: str
    gamerscore: Optional[int] = 0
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

def create_jwt_token(user_id: str, platform: str = "steam") -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {
        "sub": user_id,
        "platform": platform,
        "exp": expiration,
        "iat": datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_jwt_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return {"user_id": payload.get("sub"), "platform": payload.get("platform", "steam")}
    except JWTError:
        return None

async def get_current_user(request: Request) -> dict:
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth_header.split(" ")[1]
    token_data = verify_jwt_token(token)
    if not token_data:
        raise HTTPException(status_code=401, detail="Invalid token")
    return token_data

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

# ==================== Xbox API Helpers ====================

async def xbox_get_account(api_key: str) -> dict:
    """Get Xbox account info"""
    url = "https://xbl.io/api/v2/account"
    headers = {"x-authorization": api_key, "Accept": "application/json"}
    try:
        response = await http_client.get(url, headers=headers)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logger.error(f"Error fetching Xbox account: {e}")
        return {}

async def xbox_get_friends(api_key: str) -> List[dict]:
    """Get Xbox friends list"""
    url = "https://xbl.io/api/v2/friends"
    headers = {"x-authorization": api_key, "Accept": "application/json"}
    try:
        response = await http_client.get(url, headers=headers)
        response.raise_for_status()
        data = response.json()
        return data.get("people", [])
    except Exception as e:
        logger.error(f"Error fetching Xbox friends: {e}")
        return []

async def xbox_get_title_history(api_key: str, xuid: str = None) -> List[dict]:
    """Get Xbox title/game history"""
    url = "https://xbl.io/api/v2/player/titleHistory"
    if xuid:
        url = f"https://xbl.io/api/v2/player/titleHistory/{xuid}"
    headers = {"x-authorization": api_key, "Accept": "application/json"}
    try:
        response = await http_client.get(url, headers=headers)
        response.raise_for_status()
        data = response.json()
        return data.get("titles", [])
    except Exception as e:
        logger.error(f"Error fetching Xbox title history: {e}")
        return []

async def xbox_get_achievements(api_key: str) -> List[dict]:
    """Get Xbox achievements"""
    url = "https://xbl.io/api/v2/achievements"
    headers = {"x-authorization": api_key, "Accept": "application/json"}
    try:
        response = await http_client.get(url, headers=headers)
        response.raise_for_status()
        data = response.json()
        return data.get("titles", [])
    except Exception as e:
        logger.error(f"Error fetching Xbox achievements: {e}")
        return []

async def xbox_search_player(api_key: str, gamertag: str) -> dict:
    """Search for Xbox player by gamertag"""
    url = f"https://xbl.io/api/v2/search/{gamertag}"
    headers = {"x-authorization": api_key, "Accept": "application/json"}
    try:
        response = await http_client.get(url, headers=headers)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logger.error(f"Error searching Xbox player: {e}")
        return {}

# ==================== Discord API Helpers ====================

async def discord_exchange_code(code: str) -> dict:
    """Exchange authorization code for access token"""
    url = f"{DISCORD_API_URL}/oauth2/token"
    data = {
        "client_id": DISCORD_CLIENT_ID,
        "client_secret": DISCORD_CLIENT_SECRET,
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": DISCORD_REDIRECT_URI,
    }
    headers = {"Content-Type": "application/x-www-form-urlencoded"}
    try:
        response = await http_client.post(url, data=data, headers=headers)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logger.error(f"Error exchanging Discord code: {e}")
        return {}

async def discord_get_user(access_token: str) -> dict:
    """Get Discord user info"""
    url = f"{DISCORD_API_URL}/users/@me"
    headers = {"Authorization": f"Bearer {access_token}"}
    try:
        response = await http_client.get(url, headers=headers)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logger.error(f"Error getting Discord user: {e}")
        return {}

async def discord_get_guilds(access_token: str) -> List[dict]:
    """Get Discord user's guilds/servers"""
    url = f"{DISCORD_API_URL}/users/@me/guilds"
    headers = {"Authorization": f"Bearer {access_token}"}
    try:
        response = await http_client.get(url, headers=headers)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logger.error(f"Error getting Discord guilds: {e}")
        return []

async def discord_refresh_token(refresh_token: str) -> dict:
    """Refresh Discord access token"""
    url = f"{DISCORD_API_URL}/oauth2/token"
    data = {
        "client_id": DISCORD_CLIENT_ID,
        "client_secret": DISCORD_CLIENT_SECRET,
        "grant_type": "refresh_token",
        "refresh_token": refresh_token,
    }
    headers = {"Content-Type": "application/x-www-form-urlencoded"}
    try:
        response = await http_client.post(url, data=data, headers=headers)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logger.error(f"Error refreshing Discord token: {e}")
        return {}

# ==================== Steam Auth Routes ====================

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
        "platform": "steam",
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
    token = create_jwt_token(steamid, "steam")
    
    return {
        "token": token,
        "user": user_doc
    }

# ==================== Xbox Auth Routes ====================

@api_router.get("/auth/xbox/login")
async def xbox_login():
    """Auto-login with Xbox using configured API key"""
    if not OPENXBL_API_KEY:
        return {"error": "Xbox integration not configured. Please add OPENXBL_API_KEY to backend .env file."}
    
    # With OpenXBL, the API key IS the authentication - auto-validate and login
    account_data = await xbox_get_account(OPENXBL_API_KEY)
    
    if not account_data or "profileUsers" not in account_data:
        return {"error": "Failed to authenticate with Xbox. Please check your OpenXBL API key."}
    
    profile = account_data["profileUsers"][0]
    xuid = profile.get("id")
    settings = {s["id"]: s.get("value", "") for s in profile.get("settings", [])}
    
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "xuid": xuid,
        "platform": "xbox",
        "personaname": settings.get("Gamertag", "Xbox User"),
        "gamertag": settings.get("Gamertag", ""),
        "avatar": settings.get("GameDisplayPicRaw", ""),
        "avatarfull": settings.get("GameDisplayPicRaw", ""),
        "profileurl": f"https://account.xbox.com/profile?gamertag={settings.get('Gamertag', '')}",
        "gamerscore": int(settings.get("Gamerscore", 0)) if settings.get("Gamerscore", "").isdigit() else 0,
        "xbox_api_key": OPENXBL_API_KEY,
        "last_login": now
    }
    
    await db.users.update_one(
        {"xuid": xuid},
        {"$set": user_doc, "$setOnInsert": {"created_at": now}},
        upsert=True
    )
    
    token = create_jwt_token(xuid, "xbox")
    
    return {
        "token": token,
        "user": {k: v for k, v in user_doc.items() if k != "xbox_api_key"},
        "auto_login": True
    }

@api_router.post("/auth/xbox/validate")
async def validate_xbox_key(request: Request):
    """Validate Xbox API key and create session"""
    body = await request.json()
    api_key = body.get("api_key", OPENXBL_API_KEY)
    
    if not api_key:
        raise HTTPException(status_code=400, detail="No API key provided")
    
    # Verify key by fetching account info
    account_data = await xbox_get_account(api_key)
    
    if not account_data or "profileUsers" not in account_data:
        raise HTTPException(status_code=401, detail="Invalid Xbox API key")
    
    profile = account_data["profileUsers"][0]
    xuid = profile.get("id")
    settings = {s["id"]: s.get("value", "") for s in profile.get("settings", [])}
    
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "xuid": xuid,
        "platform": "xbox",
        "personaname": settings.get("Gamertag", "Xbox User"),
        "gamertag": settings.get("Gamertag", ""),
        "avatar": settings.get("GameDisplayPicRaw", ""),
        "avatarfull": settings.get("GameDisplayPicRaw", ""),
        "profileurl": f"https://account.xbox.com/profile?gamertag={settings.get('Gamertag', '')}",
        "gamerscore": int(settings.get("Gamerscore", 0)),
        "xbox_api_key": api_key,  # Store for future API calls
        "last_login": now
    }
    
    await db.users.update_one(
        {"xuid": xuid},
        {"$set": user_doc, "$setOnInsert": {"created_at": now}},
        upsert=True
    )
    
    token = create_jwt_token(xuid, "xbox")
    
    return {
        "token": token,
        "user": {k: v for k, v in user_doc.items() if k != "xbox_api_key"}
    }

# ==================== Discord Auth Routes ====================

@api_router.get("/auth/discord/login")
async def discord_login():
    """Redirect to Discord OAuth login"""
    if not DISCORD_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Discord integration not configured")
    
    params = {
        "client_id": DISCORD_CLIENT_ID,
        "redirect_uri": DISCORD_REDIRECT_URI,
        "response_type": "code",
        "scope": DISCORD_OAUTH_SCOPES,
    }
    discord_url = f"https://discord.com/api/oauth2/authorize?{urlencode(params)}"
    return {"login_url": discord_url}

@api_router.get("/auth/discord/callback")
async def discord_callback(code: str = Query(...)):
    """Handle Discord OAuth callback"""
    if not code:
        raise HTTPException(status_code=400, detail="No authorization code provided")
    
    # Exchange code for tokens
    token_data = await discord_exchange_code(code)
    if not token_data or "access_token" not in token_data:
        raise HTTPException(status_code=401, detail="Failed to authenticate with Discord")
    
    access_token = token_data["access_token"]
    refresh_token = token_data.get("refresh_token", "")
    
    # Get user info
    discord_user = await discord_get_user(access_token)
    if not discord_user or "id" not in discord_user:
        raise HTTPException(status_code=401, detail="Failed to get Discord user info")
    
    # Get user's guilds
    guilds = await discord_get_guilds(access_token)
    
    discord_id = discord_user["id"]
    now = datetime.now(timezone.utc).isoformat()
    
    # Build avatar URL
    avatar_hash = discord_user.get("avatar")
    if avatar_hash:
        avatar_url = f"https://cdn.discordapp.com/avatars/{discord_id}/{avatar_hash}.png?size=256"
    else:
        # Default Discord avatar
        discriminator = discord_user.get("discriminator", "0")
        default_avatar_num = int(discriminator) % 5 if discriminator != "0" else int(discord_id) >> 22 % 6
        avatar_url = f"https://cdn.discordapp.com/embed/avatars/{default_avatar_num}.png"
    
    # Store Discord user in database
    discord_user_doc = {
        "discord_id": discord_id,
        "platform": "discord",
        "personaname": discord_user.get("username", "Discord User"),
        "username": discord_user.get("username", "Discord User"),
        "discriminator": discord_user.get("discriminator", "0"),
        "global_name": discord_user.get("global_name"),
        "avatar": avatar_url,
        "avatarfull": avatar_url,
        "discord_access_token": access_token,
        "discord_refresh_token": refresh_token,
        "discord_guilds": [{"id": g["id"], "name": g["name"], "icon": g.get("icon")} for g in guilds[:10]],
        "last_discord_sync": now,
        "last_login": now
    }
    
    await db.users.update_one(
        {"discord_id": discord_id},
        {"$set": discord_user_doc, "$setOnInsert": {"created_at": now}},
        upsert=True
    )
    
    # Create JWT token for Discord user
    jwt_token = create_jwt_token(discord_id, "discord")
    
    # Redirect back to frontend with token
    redirect_url = f"{FRONTEND_URL}/auth/callback?token={jwt_token}&platform=discord"
    return RedirectResponse(url=redirect_url)

@api_router.post("/auth/discord/link")
async def link_discord(request: Request, token_data: dict = Depends(get_current_user)):
    """Link Discord account to existing Steam/Xbox account"""
    body = await request.json()
    code = body.get("code")
    
    if not code:
        raise HTTPException(status_code=400, detail="No authorization code provided")
    
    # Exchange code for tokens
    discord_token_data = await discord_exchange_code(code)
    if not discord_token_data or "access_token" not in discord_token_data:
        raise HTTPException(status_code=401, detail="Failed to authenticate with Discord")
    
    access_token = discord_token_data["access_token"]
    refresh_token = discord_token_data.get("refresh_token", "")
    
    # Get Discord user info
    discord_user = await discord_get_user(access_token)
    if not discord_user or "id" not in discord_user:
        raise HTTPException(status_code=401, detail="Failed to get Discord user info")
    
    guilds = await discord_get_guilds(access_token)
    
    discord_id = discord_user["id"]
    now = datetime.now(timezone.utc).isoformat()
    
    # Build avatar URL
    avatar_hash = discord_user.get("avatar")
    if avatar_hash:
        avatar_url = f"https://cdn.discordapp.com/avatars/{discord_id}/{avatar_hash}.png?size=256"
    else:
        default_avatar_num = int(discord_user.get("discriminator", "0")) % 5
        avatar_url = f"https://cdn.discordapp.com/embed/avatars/{default_avatar_num}.png"
    
    discord_doc = {
        "discord_id": discord_id,
        "discord_username": discord_user.get("username", "Discord User"),
        "discord_discriminator": discord_user.get("discriminator", "0"),
        "discord_global_name": discord_user.get("global_name"),
        "discord_avatar": avatar_url,
        "discord_access_token": access_token,
        "discord_refresh_token": refresh_token,
        "discord_guilds": [{"id": g["id"], "name": g["name"], "icon": g.get("icon")} for g in guilds[:10]],
        "last_discord_sync": now
    }
    
    # Update existing user with Discord info
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform == "xbox":
        await db.users.update_one({"xuid": user_id}, {"$set": discord_doc})
    else:
        await db.users.update_one({"steamid": user_id}, {"$set": discord_doc})
    
    return {"success": True, "discord_user": {
        "id": discord_id,
        "username": discord_user.get("username"),
        "avatar": avatar_url
    }}

@api_router.get("/auth/discord/status")
async def get_discord_status(token_data: dict = Depends(get_current_user)):
    """Get user's Discord connection status"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform == "xbox":
        user = await db.users.find_one({"xuid": user_id}, {"_id": 0})
    elif platform == "discord":
        user = await db.users.find_one({"discord_id": user_id}, {"_id": 0})
    else:
        user = await db.users.find_one({"steamid": user_id}, {"_id": 0})
    
    if not user:
        return {"connected": False}
    
    discord_id = user.get("discord_id")
    if not discord_id:
        return {"connected": False}
    
    return {
        "connected": True,
        "discord_id": discord_id,
        "discord_username": user.get("discord_username") or user.get("username"),
        "discord_avatar": user.get("discord_avatar") or user.get("avatar"),
        "discord_guilds": user.get("discord_guilds") or user.get("guilds", [])
    }

@api_router.post("/auth/discord/unlink")
async def unlink_discord(token_data: dict = Depends(get_current_user)):
    """Unlink Discord account from user"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    unset_fields = {
        "discord_id": "",
        "discord_username": "",
        "discord_discriminator": "",
        "discord_global_name": "",
        "discord_avatar": "",
        "discord_access_token": "",
        "discord_refresh_token": "",
        "discord_guilds": "",
        "last_discord_sync": ""
    }
    
    if platform == "xbox":
        await db.users.update_one({"xuid": user_id}, {"$unset": unset_fields})
    else:
        await db.users.update_one({"steamid": user_id}, {"$unset": unset_fields})
    
    return {"success": True}

@api_router.get("/auth/me")
async def get_current_user_info(token_data: dict = Depends(get_current_user)):
    """Get current authenticated user info"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform == "xbox":
        user = await db.users.find_one({"xuid": user_id}, {"_id": 0, "xbox_api_key": 0})
    else:
        user = await db.users.find_one({"steamid": user_id}, {"_id": 0})
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# ==================== Games Routes ====================

@api_router.get("/games/library")
async def get_game_library(token_data: dict = Depends(get_current_user)):
    """Get user's game library with hours played"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform == "xbox":
        # Get Xbox games
        user = await db.users.find_one({"xuid": user_id})
        if not user or not user.get("xbox_api_key"):
            raise HTTPException(status_code=401, detail="Xbox authentication required")
        
        titles = await xbox_get_title_history(user["xbox_api_key"])
        formatted_games = []
        for title in titles:
            formatted_games.append({
                "appid": title.get("titleId"),
                "name": title.get("name", "Unknown Game"),
                "playtime_forever": title.get("minutesPlayed", 0),
                "playtime_2weeks": 0,
                "img_icon_url": title.get("displayImage", ""),
                "img_logo_url": title.get("displayImage", ""),
                "platform": "xbox"
            })
        
        formatted_games.sort(key=lambda x: x["playtime_forever"], reverse=True)
        
        return {
            "games": formatted_games,
            "total_games": len(formatted_games),
            "total_playtime": sum(g["playtime_forever"] for g in formatted_games),
            "platform": "xbox"
        }
    else:
        # Get Steam games
        games = await get_owned_games(user_id)
        
        formatted_games = []
        for game in games:
            formatted_games.append({
                "appid": game.get("appid"),
                "name": game.get("name", "Unknown Game"),
                "playtime_forever": game.get("playtime_forever", 0),
                "playtime_2weeks": game.get("playtime_2weeks", 0),
                "img_icon_url": f"https://media.steampowered.com/steamcommunity/public/images/apps/{game.get('appid')}/{game.get('img_icon_url')}.jpg" if game.get('img_icon_url') else "",
                "img_logo_url": f"https://steamcdn-a.akamaihd.net/steam/apps/{game.get('appid')}/header.jpg",
                "platform": "steam"
            })
        
        formatted_games.sort(key=lambda x: x["playtime_forever"], reverse=True)
        
        return {
            "games": formatted_games,
            "total_games": len(formatted_games),
            "total_playtime": sum(g["playtime_forever"] for g in formatted_games),
            "platform": "steam"
        }

@api_router.get("/games/recent")
async def get_recent_games(token_data: dict = Depends(get_current_user)):
    """Get recently played games"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform == "xbox":
        user = await db.users.find_one({"xuid": user_id})
        if not user or not user.get("xbox_api_key"):
            return {"games": []}
        
        titles = await xbox_get_title_history(user["xbox_api_key"])
        # Get most recent titles (first 10)
        formatted_games = []
        for title in titles[:10]:
            formatted_games.append({
                "appid": title.get("titleId"),
                "name": title.get("name", "Unknown Game"),
                "playtime_forever": title.get("minutesPlayed", 0),
                "playtime_2weeks": 0,
                "img_icon_url": title.get("displayImage", ""),
                "img_logo_url": title.get("displayImage", ""),
                "platform": "xbox"
            })
        return {"games": formatted_games}
    else:
        games = await get_recently_played(user_id)
        
        formatted_games = []
        for game in games:
            formatted_games.append({
                "appid": game.get("appid"),
                "name": game.get("name", "Unknown Game"),
                "playtime_forever": game.get("playtime_forever", 0),
                "playtime_2weeks": game.get("playtime_2weeks", 0),
                "img_icon_url": f"https://media.steampowered.com/steamcommunity/public/images/apps/{game.get('appid')}/{game.get('img_icon_url')}.jpg" if game.get('img_icon_url') else "",
                "img_logo_url": f"https://steamcdn-a.akamaihd.net/steam/apps/{game.get('appid')}/header.jpg",
                "platform": "steam"
            })
        
        return {"games": formatted_games}

@api_router.get("/games/profile/{target_steamid}")
async def get_profile_games(target_steamid: str, token_data: dict = Depends(get_current_user)):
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
async def compare_games(target_steamid: str, token_data: dict = Depends(get_current_user)):
    """Compare games between current user and another Steam user"""
    user_id = token_data["user_id"]
    
    # Get both users' games
    my_games = await get_owned_games(user_id)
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
async def get_friends(token_data: dict = Depends(get_current_user)):
    """Get user's friends list with profile info"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform == "xbox":
        user = await db.users.find_one({"xuid": user_id})
        if not user or not user.get("xbox_api_key"):
            return {"friends": []}
        
        friends = await xbox_get_friends(user["xbox_api_key"])
        formatted_friends = []
        for friend in friends:
            formatted_friends.append({
                "steamid": friend.get("xuid", ""),
                "xuid": friend.get("xuid", ""),
                "personaname": friend.get("gamertag", "Unknown"),
                "avatar": friend.get("displayPicRaw", ""),
                "avatarfull": friend.get("displayPicRaw", ""),
                "profileurl": f"https://account.xbox.com/profile?gamertag={friend.get('gamertag', '')}",
                "personastate": 1 if friend.get("presenceState") == "Online" else 0,
                "friend_since": 0,
                "platform": "xbox"
            })
        return {"friends": formatted_friends}
    else:
        friends = await get_friend_list(user_id)
        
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
                "friend_since": friend.get("friend_since", 0),
                "platform": "steam"
            })
        
        # Sort by persona state (online first) then by name
        formatted_friends.sort(key=lambda x: (-x["personastate"], x["personaname"].lower()))
        
        return {"friends": formatted_friends}

# ==================== Achievements Routes ====================

@api_router.get("/achievements/{appid}")
async def get_game_achievements(appid: int, token_data: dict = Depends(get_current_user)):
    """Get achievements for a specific game"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform == "xbox":
        user = await db.users.find_one({"xuid": user_id})
        if not user or not user.get("xbox_api_key"):
            return {"gamename": "Unknown Game", "achievements": [], "total": 0, "achieved_count": 0}
        
        # Xbox achievements would need different endpoint
        return {"gamename": "Xbox Game", "achievements": [], "total": 0, "achieved_count": 0, "note": "Xbox achievements coming soon"}
    
    achievements_data = await get_player_achievements(user_id, appid)
    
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
async def get_stats_overview(token_data: dict = Depends(get_current_user)):
    """Get overview statistics for the user"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform == "xbox":
        user = await db.users.find_one({"xuid": user_id})
        if not user or not user.get("xbox_api_key"):
            return {
                "total_games": 0,
                "total_playtime_minutes": 0,
                "total_playtime_hours": 0,
                "recent_playtime_minutes": 0,
                "recent_playtime_hours": 0,
                "friends_count": 0,
                "gamerscore": user.get("gamerscore", 0) if user else 0,
                "most_played_game": None,
                "platform": "xbox"
            }
        
        titles = await xbox_get_title_history(user["xbox_api_key"])
        friends = await xbox_get_friends(user["xbox_api_key"])
        
        total_playtime = sum(t.get("minutesPlayed", 0) for t in titles)
        
        most_played = None
        if titles:
            sorted_titles = sorted(titles, key=lambda x: x.get("minutesPlayed", 0), reverse=True)
            if sorted_titles:
                mp = sorted_titles[0]
                most_played = {
                    "appid": mp.get("titleId"),
                    "name": mp.get("name", "Unknown"),
                    "playtime_forever": mp.get("minutesPlayed", 0),
                    "img_logo_url": mp.get("displayImage", "")
                }
        
        return {
            "total_games": len(titles),
            "total_playtime_minutes": total_playtime,
            "total_playtime_hours": round(total_playtime / 60, 1),
            "recent_playtime_minutes": 0,
            "recent_playtime_hours": 0,
            "friends_count": len(friends),
            "gamerscore": user.get("gamerscore", 0),
            "most_played_game": most_played,
            "platform": "xbox"
        }
    else:
        games = await get_owned_games(user_id)
        recent = await get_recently_played(user_id)
        friends = await get_friend_list(user_id)
        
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
            "most_played_game": most_played,
            "platform": "steam"
        }

# ==================== Custom Background Routes ====================

@api_router.post("/profile/background")
async def set_profile_background(request: Request, token_data: dict = Depends(get_current_user)):
    """Set custom profile and site background"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    body = await request.json()
    background_url = body.get("background_url", "")
    background_color = body.get("background_color", "")
    background_style = body.get("background_style", "cover")  # cover, contain, tile
    site_background_color = body.get("site_background_color", "#000000")
    
    background_doc = {
        "profile_background_url": background_url,
        "profile_background_color": background_color,
        "profile_background_style": background_style,
        "site_background_color": site_background_color
    }
    
    if platform == "xbox":
        await db.users.update_one({"xuid": user_id}, {"$set": background_doc})
    elif platform == "discord":
        await db.users.update_one({"discord_id": user_id}, {"$set": background_doc})
    else:
        await db.users.update_one({"steamid": user_id}, {"$set": background_doc})
    
    return {"success": True, "background": background_doc}

@api_router.get("/profile/background")
async def get_profile_background(token_data: dict = Depends(get_current_user)):
    """Get user's profile and site background settings"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform == "xbox":
        user = await db.users.find_one({"xuid": user_id}, {"_id": 0})
    elif platform == "discord":
        user = await db.users.find_one({"discord_id": user_id}, {"_id": 0})
    else:
        user = await db.users.find_one({"steamid": user_id}, {"_id": 0})
    
    if not user:
        return {"background": None}
    
    return {
        "background_url": user.get("profile_background_url", ""),
        "background_color": user.get("profile_background_color", ""),
        "background_style": user.get("profile_background_style", "cover"),
        "site_background_color": user.get("site_background_color", "#000000")
    }

@api_router.get("/profile/{target_steamid}")
async def get_profile(target_steamid: str, token_data: dict = Depends(get_current_user)):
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

# ==================== Search Routes ====================

async def resolve_steam_friend_code(friend_code: str) -> Optional[str]:
    """Convert Steam Friend Code to Steam ID"""
    # Steam friend codes are base-32 encoded and usually 8-10 chars
    # They map to the lower 32 bits of the 64-bit Steam ID
    try:
        # Remove any dashes or spaces
        code = friend_code.replace("-", "").replace(" ", "").upper()
        if len(code) >= 6 and len(code) <= 10:
            # Steam friend code alphabet
            alphabet = "BCDFGHJKMNPQRTVW"
            value = 0
            for char in code:
                if char in alphabet:
                    value = value * 16 + alphabet.index(char)
            # Convert to Steam64 ID
            if value > 0:
                steam64 = value + 76561197960265728
                return str(steam64)
    except Exception as e:
        logger.error(f"Error resolving friend code: {e}")
    return None

@api_router.get("/search/users")
async def search_users(query: str, token_data: dict = Depends(get_current_user)):
    """Search for users by username/gamertag, Steam ID, or Friend Code"""
    results = []
    query = query.strip()
    
    # Check if query looks like a Steam ID (all digits, 17 chars)
    if query.isdigit() and len(query) == 17:
        # Direct Steam ID lookup
        profiles = await get_player_summaries([query])
        if profiles:
            p = profiles[0]
            results.append({
                "steamid": p.get("steamid"),
                "personaname": p.get("personaname"),
                "avatar": p.get("avatar"),
                "avatarfull": p.get("avatarfull"),
                "platform": "steam"
            })
    # Check if it looks like a Steam Friend Code (6-10 alphanumeric chars, often with dashes)
    elif len(query.replace("-", "").replace(" ", "")) >= 6 and len(query.replace("-", "").replace(" ", "")) <= 12:
        code_clean = query.replace("-", "").replace(" ", "").upper()
        # Check if it's all valid friend code characters
        valid_chars = set("BCDFGHJKMNPQRTVW0123456789")
        if all(c in valid_chars for c in code_clean):
            steamid = await resolve_steam_friend_code(query)
            if steamid:
                profiles = await get_player_summaries([steamid])
                if profiles:
                    p = profiles[0]
                    results.append({
                        "steamid": p.get("steamid"),
                        "personaname": p.get("personaname"),
                        "avatar": p.get("avatar"),
                        "avatarfull": p.get("avatarfull"),
                        "platform": "steam",
                        "matched_by": "friend_code"
                    })
    
    # If no results yet, do wider search
    if not results:
        # Search Steam vanity URL (exact match)
        try:
            url = f"https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/?key={STEAM_API_KEY}&vanityurl={query}"
            response = await http_client.get(url)
            if response.status_code == 200:
                data = response.json()
                if data.get("response", {}).get("success") == 1:
                    steamid = data["response"]["steamid"]
                    profiles = await get_player_summaries([steamid])
                    if profiles:
                        p = profiles[0]
                        results.append({
                            "steamid": p.get("steamid"),
                            "personaname": p.get("personaname"),
                            "avatar": p.get("avatar"),
                            "avatarfull": p.get("avatarfull"),
                            "platform": "steam"
                        })
        except Exception as e:
            logger.error(f"Error searching Steam vanity URL: {e}")
        
        # Also search Xbox if we have API key
        if OPENXBL_API_KEY:
            try:
                xbox_results = await xbox_search_player(OPENXBL_API_KEY, query)
                if xbox_results and "profileUsers" in xbox_results:
                    for p in xbox_results["profileUsers"]:
                        settings = {s["id"]: s.get("value", "") for s in p.get("settings", [])}
                        results.append({
                            "steamid": p.get("id"),  # Using steamid field for compatibility
                            "xuid": p.get("id"),
                            "personaname": settings.get("Gamertag", "Xbox User"),
                            "avatar": settings.get("GameDisplayPicRaw", ""),
                            "avatarfull": settings.get("GameDisplayPicRaw", ""),
                            "platform": "xbox"
                        })
            except Exception as e:
                logger.error(f"Error searching Xbox: {e}")
        
        # Search in our database for users we've seen before (wider partial match)
        try:
            # Use more flexible regex for partial matching
            db_users = await db.users.find({
                "$or": [
                    {"personaname": {"$regex": f".*{query}.*", "$options": "i"}},
                    {"gamertag": {"$regex": f".*{query}.*", "$options": "i"}},
                    {"steamid": {"$regex": f".*{query}.*", "$options": "i"}},
                    {"discord_username": {"$regex": f".*{query}.*", "$options": "i"}}
                ]
            }, {"_id": 0, "xbox_api_key": 0, "discord_access_token": 0, "discord_refresh_token": 0}).limit(20).to_list(20)
            
            for user in db_users:
                # Don't add duplicates
                existing_ids = {r.get("steamid") or r.get("xuid") for r in results}
                user_id = user.get("steamid") or user.get("xuid")
                if user_id and user_id not in existing_ids:
                    results.append({
                        "steamid": user.get("steamid"),
                        "xuid": user.get("xuid"),
                        "personaname": user.get("personaname") or user.get("gamertag"),
                        "avatar": user.get("avatar"),
                        "avatarfull": user.get("avatarfull"),
                        "platform": user.get("platform", "steam"),
                        "discord_username": user.get("discord_username")
                    })
        except Exception as e:
            logger.error(f"Error searching database: {e}")
    
    # Also get current user's friends for partial name matching
    if not results and len(query) >= 3:
        try:
            user_id = token_data["user_id"]
            platform = token_data["platform"]
            
            if platform == "steam":
                friends = await get_friend_list(user_id)
                if friends:
                    friend_ids = [f["steamid"] for f in friends]
                    # Get friend profiles in batches
                    for i in range(0, len(friend_ids), 100):
                        batch = friend_ids[i:i+100]
                        summaries = await get_player_summaries(batch)
                        for p in summaries:
                            # Check if query matches friend's name (case insensitive, partial)
                            if query.lower() in p.get("personaname", "").lower():
                                existing_ids = {r.get("steamid") for r in results}
                                if p.get("steamid") not in existing_ids:
                                    results.append({
                                        "steamid": p.get("steamid"),
                                        "personaname": p.get("personaname"),
                                        "avatar": p.get("avatar"),
                                        "avatarfull": p.get("avatarfull"),
                                        "platform": "steam",
                                        "is_friend": True
                                    })
        except Exception as e:
            logger.error(f"Error searching friends: {e}")
    
    return {"results": results}

# ==================== Legacy Routes ====================

@api_router.get("/")
async def root():
    return {"message": "MyGamesList API - 90s Edition"}

# ==================== Shareable Profile Routes ====================

@api_router.get("/profile/share/{share_code}")
async def get_shared_profile(share_code: str):
    """Get a shared profile by share code (no auth required)"""
    # Find user by share code
    user = await db.users.find_one({"share_code": share_code}, {"_id": 0, "xbox_api_key": 0, "discord_access_token": 0, "discord_refresh_token": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    platform = user.get("platform", "steam")
    user_id = user.get("steamid") or user.get("xuid")
    
    # Get games for this user
    if platform == "xbox" and user.get("xbox_api_key"):
        titles = await xbox_get_title_history(user["xbox_api_key"])
        games = [{"appid": t.get("titleId"), "name": t.get("name"), "playtime_forever": t.get("minutesPlayed", 0), "img_logo_url": t.get("displayImage", "")} for t in titles[:20]]
    elif platform == "steam" and user_id:
        raw_games = await get_owned_games(user_id)
        games = sorted(raw_games, key=lambda x: x.get("playtime_forever", 0), reverse=True)[:20]
        games = [{"appid": g.get("appid"), "name": g.get("name"), "playtime_forever": g.get("playtime_forever", 0), "img_logo_url": f"https://steamcdn-a.akamaihd.net/steam/apps/{g.get('appid')}/header.jpg"} for g in games]
    else:
        games = []
    
    return {
        "user": {
            "personaname": user.get("personaname") or user.get("gamertag"),
            "avatar": user.get("avatarfull") or user.get("avatar"),
            "platform": platform,
            "discord_username": user.get("discord_username")
        },
        "games": games,
        "total_games": len(games)
    }

@api_router.post("/profile/generate-share-link")
async def generate_share_link(token_data: dict = Depends(get_current_user)):
    """Generate a shareable link for the user's profile"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    # Generate a unique share code
    share_code = str(uuid.uuid4())[:8]
    
    if platform == "xbox":
        await db.users.update_one({"xuid": user_id}, {"$set": {"share_code": share_code}})
    elif platform == "discord":
        await db.users.update_one({"discord_id": user_id}, {"$set": {"share_code": share_code}})
    else:
        await db.users.update_one({"steamid": user_id}, {"$set": {"share_code": share_code}})
    
    # Use SHARE_DOMAIN for the full URL
    full_share_url = f"{SHARE_DOMAIN}/share/{share_code}"
    return {"share_code": share_code, "share_url": f"/share/{share_code}", "full_url": full_share_url}

# ==================== Suggestions Routes ====================

@api_router.get("/suggestions/unplayed-games")
async def get_unplayed_games_suggestions(token_data: dict = Depends(get_current_user)):
    """Get games the user hasn't played in a while"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform == "xbox":
        user = await db.users.find_one({"xuid": user_id})
        if not user or not user.get("xbox_api_key"):
            return {"games": [], "message": "No Xbox data available"}
        
        titles = await xbox_get_title_history(user["xbox_api_key"])
        # Sort by playtime (lowest first) but with some playtime
        games_with_playtime = [t for t in titles if t.get("minutesPlayed", 0) > 60]
        sorted_games = sorted(games_with_playtime, key=lambda x: x.get("minutesPlayed", 0))[:10]
        
        return {
            "games": [{"appid": g.get("titleId"), "name": g.get("name"), "playtime_forever": g.get("minutesPlayed", 0), "img_logo_url": g.get("displayImage", ""), "reason": "You've barely played this!"} for g in sorted_games],
            "type": "unplayed"
        }
    else:
        games = await get_owned_games(user_id)
        recent = await get_recently_played(user_id)
        recent_ids = {g.get("appid") for g in recent}
        
        # Find games with decent playtime but not played recently
        unplayed_recently = [g for g in games if g.get("appid") not in recent_ids and g.get("playtime_forever", 0) > 60]
        sorted_games = sorted(unplayed_recently, key=lambda x: x.get("playtime_forever", 0), reverse=True)[:10]
        
        return {
            "games": [{"appid": g.get("appid"), "name": g.get("name", "Unknown"), "playtime_forever": g.get("playtime_forever", 0), "img_logo_url": f"https://steamcdn-a.akamaihd.net/steam/apps/{g.get('appid')}/header.jpg", "reason": "You haven't played this recently!"} for g in sorted_games],
            "type": "unplayed"
        }

@api_router.get("/suggestions/similar-players")
async def get_similar_players(token_data: dict = Depends(get_current_user)):
    """Find players with similar playtime in games"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform != "steam":
        return {"players": [], "message": "Similar players feature only available for Steam"}
    
    # Get user's top games
    games = await get_owned_games(user_id)
    top_games = sorted(games, key=lambda x: x.get("playtime_forever", 0), reverse=True)[:5]
    
    if not top_games:
        return {"players": [], "message": "No games to compare"}
    
    # Get friends
    friends = await get_friend_list(user_id)
    if not friends:
        return {"players": [], "message": "No friends to compare"}
    
    similar_players = []
    
    # Check a sample of friends
    for friend in friends[:20]:
        friend_games = await get_owned_games(friend["steamid"])
        friend_game_map = {g.get("appid"): g.get("playtime_forever", 0) for g in friend_games}
        
        matching_games = 0
        total_diff = 0
        
        for game in top_games:
            if game["appid"] in friend_game_map:
                matching_games += 1
                my_time = game.get("playtime_forever", 0)
                their_time = friend_game_map[game["appid"]]
                # Calculate similarity (within 50% playtime is similar)
                if my_time > 0 and their_time > 0:
                    diff_percent = abs(my_time - their_time) / max(my_time, their_time)
                    if diff_percent < 0.5:
                        total_diff += (1 - diff_percent)
        
        if matching_games >= 2:
            similarity_score = (matching_games / len(top_games)) * 100 * (total_diff / matching_games if matching_games > 0 else 0)
            similar_players.append({
                "steamid": friend["steamid"],
                "matching_games": matching_games,
                "similarity_score": round(similarity_score, 1)
            })
    
    # Sort by similarity
    similar_players.sort(key=lambda x: x["similarity_score"], reverse=True)
    
    # Get player info for top matches
    result = []
    for player in similar_players[:5]:
        profiles = await get_player_summaries([player["steamid"]])
        if profiles:
            p = profiles[0]
            result.append({
                "steamid": player["steamid"],
                "personaname": p.get("personaname"),
                "avatar": p.get("avatar"),
                "avatarfull": p.get("avatarfull"),
                "matching_games": player["matching_games"],
                "similarity_score": player["similarity_score"]
            })
    
    return {"players": result}

# ==================== Wishlist Routes ====================

@api_router.get("/wishlist")
async def get_wishlist(token_data: dict = Depends(get_current_user)):
    """Get user's Steam wishlist"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform == "xbox":
        # Xbox doesn't have a public wishlist API
        return {"wishlist": [], "message": "Xbox wishlist not available via API", "platform": "xbox"}
    
    # Steam wishlist API
    try:
        url = f"https://store.steampowered.com/wishlist/profiles/{user_id}/wishlistdata/?p=0"
        response = await http_client.get(url)
        
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, dict) and data:
                wishlist_items = []
                for appid, item in list(data.items())[:20]:  # Limit to 20 items
                    if isinstance(item, dict):
                        # Check if on sale
                        subs = item.get("subs", [])
                        discount = 0
                        price = "N/A"
                        for sub in subs:
                            if sub.get("discount_pct", 0) > discount:
                                discount = sub.get("discount_pct", 0)
                                price = sub.get("price", "N/A")
                        
                        wishlist_items.append({
                            "appid": appid,
                            "name": item.get("name", "Unknown"),
                            "capsule": f"https://steamcdn-a.akamaihd.net/steam/apps/{appid}/header.jpg",
                            "review_score": item.get("review_score", 0),
                            "release_date": item.get("release_string", "TBA"),
                            "priority": item.get("priority", 0),
                            "discount": discount,
                            "price": price,
                            "on_sale": discount > 0
                        })
                
                # Sort by priority
                wishlist_items.sort(key=lambda x: x.get("priority", 999))
                return {"wishlist": wishlist_items, "platform": "steam"}
        
        return {"wishlist": [], "message": "Wishlist may be private", "platform": "steam"}
    except Exception as e:
        logger.error(f"Error fetching wishlist: {e}")
        return {"wishlist": [], "error": str(e), "platform": "steam"}

# ==================== Games on Sale Routes ====================

@api_router.get("/deals/steam")
async def get_steam_deals(token_data: dict = Depends(get_current_user)):
    """Get Steam games on sale from user's wishlist and popular deals"""
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    deals = []
    
    # First, check user's wishlist for deals
    if platform == "steam":
        try:
            wishlist_response = await get_wishlist(token_data)
            if wishlist_response.get("wishlist"):
                for item in wishlist_response["wishlist"]:
                    if item.get("on_sale"):
                        deals.append({
                            "appid": item["appid"],
                            "name": item["name"],
                            "image": item["capsule"],
                            "discount": item["discount"],
                            "price": item["price"],
                            "source": "wishlist",
                            "platform": "steam"
                        })
        except Exception as e:
            logger.error(f"Error fetching wishlist deals: {e}")
    
    # Get featured deals from Steam
    try:
        url = "https://store.steampowered.com/api/featuredcategories"
        response = await http_client.get(url)
        if response.status_code == 200:
            data = response.json()
            
            # Get specials
            specials = data.get("specials", {}).get("items", [])
            for item in specials[:10]:
                if item.get("discount_percent", 0) > 0:
                    # Check if not already in deals
                    existing_ids = {d["appid"] for d in deals}
                    if str(item.get("id")) not in existing_ids:
                        deals.append({
                            "appid": str(item.get("id")),
                            "name": item.get("name", "Unknown"),
                            "image": item.get("header_image", ""),
                            "discount": item.get("discount_percent", 0),
                            "original_price": item.get("original_price", 0) / 100,
                            "final_price": item.get("final_price", 0) / 100,
                            "source": "featured",
                            "platform": "steam"
                        })
    except Exception as e:
        logger.error(f"Error fetching Steam deals: {e}")
    
    return {"deals": deals[:20], "platform": "steam"}

@api_router.get("/deals/xbox")
async def get_xbox_deals(token_data: dict = Depends(get_current_user)):
    """Get Xbox Game Pass and deals info"""
    # Xbox doesn't have a public deals API, but we can provide Game Pass info
    return {
        "deals": [],
        "message": "Xbox deals API not publicly available. Check Xbox.com for current deals.",
        "game_pass_url": "https://www.xbox.com/en-US/xbox-game-pass/games",
        "platform": "xbox"
    }

# ==================== Games to Buy Suggestions ====================

@api_router.get("/suggestions/games-to-buy")
async def get_games_to_buy(token_data: dict = Depends(get_current_user)):
    """
    Get games that friends have, user doesn't have, that are on sale and multiplayer.
    Perfect for finding new games to play with friends! (Optimized for speed)
    """
    user_id = token_data["user_id"]
    platform = token_data["platform"]
    
    if platform != "steam":
        return {"games": [], "message": "This feature is only available for Steam users"}
    
    try:
        # Get user's owned games
        user_games = await get_owned_games(user_id)
        user_game_ids = {g.get("appid") for g in user_games}
        
        # Get user's friends
        friends = await get_friend_list(user_id)
        if not friends:
            return {"games": [], "message": "No friends found to compare games with"}
        
        # Get friend names upfront (batch call for first 5 friends only for speed)
        friend_ids = [f["steamid"] for f in friends[:5]]
        friend_profiles = await get_player_summaries(friend_ids)
        friend_name_map = {p.get("steamid"): p.get("personaname", "Friend") for p in friend_profiles}
        
        # Collect games that friends have but user doesn't
        friend_games_count = {}  # appid -> count of friends who own it
        
        # Only check first 5 friends for speed
        for friend in friends[:5]:
            try:
                friend_games = await get_owned_games(friend["steamid"])
                friend_name = friend_name_map.get(friend["steamid"], "Friend")
                
                for game in friend_games:
                    appid = game.get("appid")
                    if appid and appid not in user_game_ids:
                        if appid not in friend_games_count:
                            friend_games_count[appid] = {
                                "count": 0,
                                "name": game.get("name", "Unknown"),
                                "friends": []
                            }
                        friend_games_count[appid]["count"] += 1
                        if friend_name not in friend_games_count[appid]["friends"]:
                            friend_games_count[appid]["friends"].append(friend_name)
            except Exception as e:
                logger.error(f"Error getting friend games: {e}")
                continue
        
        # Sort by number of friends who own the game (get top 10 only)
        popular_with_friends = sorted(
            friend_games_count.items(),
            key=lambda x: x[1]["count"],
            reverse=True
        )[:10]
        
        # Check which of these are on sale and/or multiplayer (limit to 5 API calls for speed)
        suggestions = []
        api_calls = 0
        
        for appid, data in popular_with_friends:
            if api_calls >= 5 or len(suggestions) >= 3:  # Stop after 5 API calls or 3 results
                break
                
            try:
                api_calls += 1
                # Get game details from Steam store API
                store_url = f"https://store.steampowered.com/api/appdetails?appids={appid}"
                response = await http_client.get(store_url, timeout=5.0)  # 5 second timeout
                
                if response.status_code == 200:
                    store_data = response.json()
                    game_info = store_data.get(str(appid), {}).get("data", {})
                    
                    if not game_info:
                        continue
                    
                    # Check if multiplayer
                    categories = game_info.get("categories", [])
                    is_multiplayer = any(
                        c.get("id") in [1, 9, 27, 36, 38]  # Multi-Player, Co-op, Cross-Platform Multiplayer, Online Co-op, Online PvP
                        for c in categories
                    )
                    
                    # Get price info
                    price_overview = game_info.get("price_overview", {})
                    is_on_sale = price_overview.get("discount_percent", 0) > 0
                    is_free = game_info.get("is_free", False)
                    
                    # Only include if multiplayer AND (on sale OR free)
                    if is_multiplayer and (is_on_sale or is_free):
                        suggestions.append({
                            "appid": appid,
                            "name": game_info.get("name", data["name"]),
                            "image": game_info.get("header_image", f"https://steamcdn-a.akamaihd.net/steam/apps/{appid}/header.jpg"),
                            "is_multiplayer": is_multiplayer,
                            "is_on_sale": is_on_sale,
                            "is_free": is_free,
                            "discount_percent": price_overview.get("discount_percent", 0),
                            "original_price": price_overview.get("initial_formatted", ""),
                            "final_price": price_overview.get("final_formatted", "Free" if is_free else "N/A"),
                            "friends_who_own": data["friends"][:3],  # First 3 friends
                            "friend_count": data["count"],
                            "store_url": f"https://store.steampowered.com/app/{appid}"
                        })
                        
                        # Limit to 10 suggestions
                        if len(suggestions) >= 10:
                            break
                            
            except Exception as e:
                logger.error(f"Error checking game {appid}: {e}")
                continue
        
        return {
            "games": suggestions,
            "message": "Games your friends have that are multiplayer and on sale!" if suggestions else "No matching games found right now. Check back during sales!"
        }
        
    except Exception as e:
        logger.error(f"Error in games to buy: {e}")
        return {"games": [], "error": str(e)}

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
