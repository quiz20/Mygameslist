#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class SteamGameListAPITester:
    def __init__(self, base_url="https://gametime-hub-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.share_code = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details="", expected_status=None, actual_status=None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
            if expected_status and actual_status:
                print(f"   Expected status: {expected_status}, Got: {actual_status}")
        
        self.test_results.append({
            "test": name,
            "passed": success,
            "details": details,
            "expected_status": expected_status,
            "actual_status": actual_status
        })

    def test_api_root(self):
        """Test the root API endpoint"""
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                success = "MyGamesList API" in data.get("message", "")
                details = f"Response: {data}" if success else "Invalid response format"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("API Root Endpoint", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("API Root Endpoint", False, f"Exception: {str(e)}")
            return False

    def test_steam_login_url(self):
        """Test Steam login URL generation"""
        try:
            response = requests.get(f"{self.api_url}/auth/login", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                login_url = data.get("login_url", "")
                success = "steamcommunity.com/openid/login" in login_url
                details = f"Login URL generated: {login_url[:100]}..." if success else f"Invalid login URL: {login_url}"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Steam Login URL Generation", success, details, 200, response.status_code)
            return success, data.get("login_url", "") if success else ""
            
        except Exception as e:
            self.log_test("Steam Login URL Generation", False, f"Exception: {str(e)}")
            return False, ""

    def test_protected_endpoint_without_auth(self):
        """Test that protected endpoints require authentication"""
        endpoints_to_test = [
            "/auth/me",
            "/games/library", 
            "/games/recent",
            "/friends",
            "/stats/overview"
        ]
        
        all_protected = True
        for endpoint in endpoints_to_test:
            try:
                response = requests.get(f"{self.api_url}{endpoint}", timeout=10)
                success = response.status_code == 401
                
                if not success:
                    all_protected = False
                    details = f"Expected 401, got {response.status_code}"
                else:
                    details = "Correctly returns 401 Unauthorized"
                
                self.log_test(f"Protected Route {endpoint}", success, details, 401, response.status_code)
                
            except Exception as e:
                all_protected = False
                self.log_test(f"Protected Route {endpoint}", False, f"Exception: {str(e)}")
        
        return all_protected

    def test_steam_api_key_configured(self):
        """Test if Steam API key is properly configured"""
        try:
            # Try to make a simple Steam API call to validate the key
            steam_api_url = "https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/"
            params = {
                "key": "C8B8FC2CC2AEDF7B4FE78FDAC1A20B69",  # The provided Steam API key
                "steamids": "76561197960435530"  # Gabe Newell's Steam ID for testing
            }
            
            response = requests.get(steam_api_url, params=params, timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                players = data.get("response", {}).get("players", [])
                success = len(players) > 0
                details = f"Steam API key valid, got {len(players)} player(s)" if success else "Steam API key invalid or no data returned"
            else:
                details = f"Steam API returned HTTP {response.status_code}"
            
            self.log_test("Steam API Key Configuration", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Steam API Key Configuration", False, f"Exception: {str(e)}")
            return False

    def test_cors_headers(self):
        """Test CORS configuration"""
        try:
            response = requests.options(f"{self.api_url}/", timeout=10)
            success = response.status_code in [200, 204]
            
            cors_headers = {
                "Access-Control-Allow-Origin": response.headers.get("Access-Control-Allow-Origin"),
                "Access-Control-Allow-Methods": response.headers.get("Access-Control-Allow-Methods"),
                "Access-Control-Allow-Headers": response.headers.get("Access-Control-Allow-Headers")
            }
            
            details = f"CORS headers: {cors_headers}"
            self.log_test("CORS Configuration", success, details, "200 or 204", response.status_code)
            return success
            
        except Exception as e:
            self.log_test("CORS Configuration", False, f"Exception: {str(e)}")
            return False

    def test_xbox_login_endpoint(self):
        """Test Xbox login endpoint and get auth token"""
        try:
            response = requests.get(f"{self.api_url}/auth/xbox/login", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                # Check if we get a token (auto-login configured) or error message
                if "token" in data:
                    self.token = data["token"]
                    success = True
                    details = f"Xbox auto-login successful, token obtained"
                elif "error" in data:
                    success = "Xbox integration not configured" in data.get("error", "")
                    details = f"Xbox login response: {data}" if success else f"Unexpected response: {data}"
                else:
                    success = False
                    details = f"Unexpected response format: {data}"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Xbox Login Endpoint", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Xbox Login Endpoint", False, f"Exception: {str(e)}")
            return False

    def test_database_connection(self):
        """Test if backend can connect to database (indirect test via API)"""
        try:
            # The root endpoint should work if database connection is OK
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200
            
            details = "Database connection appears healthy" if success else "Database connection may have issues"
            self.log_test("Database Connection", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Database Connection", False, f"Exception: {str(e)}")
            return False

    def test_discord_auth_login(self):
        """Test Discord OAuth login URL generation"""
        try:
            response = requests.get(f"{self.api_url}/auth/discord/login", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                login_url = data.get("login_url", "")
                success = "discord.com/api/oauth2/authorize" in login_url
                details = f"Discord login URL generated: {login_url[:100]}..." if success else f"Invalid login URL: {login_url}"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Discord Auth Login URL", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Discord Auth Login URL", False, f"Exception: {str(e)}")
            return False

    def test_share_profile_generate(self):
        """Test share profile link generation (requires auth)"""
        if not self.token:
            self.log_test("Share Profile Generate", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.post(f"{self.api_url}/profile/generate-share-link", headers=headers, timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                share_code = data.get("share_code", "")
                share_url = data.get("share_url", "")
                success = len(share_code) > 0 and "/share/" in share_url
                details = f"Share link generated: {share_code}" if success else f"Invalid response: {data}"
                # Store share code for next test
                self.share_code = share_code
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Share Profile Generate", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Share Profile Generate", False, f"Exception: {str(e)}")
            return False

    def test_share_profile_access(self):
        """Test accessing shared profile (no auth required)"""
        if not hasattr(self, 'share_code') or not self.share_code:
            self.log_test("Share Profile Access", False, "No share code available from previous test")
            return False
            
        try:
            response = requests.get(f"{self.api_url}/profile/share/{self.share_code}", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                user = data.get("user", {})
                games = data.get("games", [])
                success = "personaname" in user and isinstance(games, list)
                details = f"Shared profile accessed: {user.get('personaname', 'Unknown')} with {len(games)} games"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Share Profile Access", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Share Profile Access", False, f"Exception: {str(e)}")
            return False

    def test_suggestions_unplayed_games(self):
        """Test unplayed games suggestions (requires auth)"""
        if not self.token:
            self.log_test("Suggestions Unplayed Games", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.get(f"{self.api_url}/suggestions/unplayed-games", headers=headers, timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                games = data.get("games", [])
                suggestion_type = data.get("type", "")
                success = isinstance(games, list) and suggestion_type == "unplayed"
                details = f"Unplayed games suggestions: {len(games)} games returned"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Suggestions Unplayed Games", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Suggestions Unplayed Games", False, f"Exception: {str(e)}")
            return False

    def test_suggestions_similar_players(self):
        """Test similar players suggestions (requires auth)"""
        if not self.token:
            self.log_test("Suggestions Similar Players", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.get(f"{self.api_url}/suggestions/similar-players", headers=headers, timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                players = data.get("players", [])
                success = isinstance(players, list)
                details = f"Similar players suggestions: {len(players)} players returned"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Suggestions Similar Players", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Suggestions Similar Players", False, f"Exception: {str(e)}")
            return False

    def test_search_users_by_name(self):
        """Test user search by partial name (requires auth)"""
        if not self.token:
            self.log_test("Search Users by Name", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.get(f"{self.api_url}/search/users?query=test", headers=headers, timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                results = data.get("results", [])
                success = isinstance(results, list)
                details = f"User search by name: {len(results)} results returned"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Search Users by Name", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Search Users by Name", False, f"Exception: {str(e)}")
            return False

    def test_search_users_by_steamid(self):
        """Test user search by Steam ID (requires auth)"""
        if not self.token:
            self.log_test("Search Users by Steam ID", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            # Using a known Steam ID for testing
            response = requests.get(f"{self.api_url}/search/users?query=76561198370002473", headers=headers, timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                results = data.get("results", [])
                success = isinstance(results, list)
                details = f"User search by Steam ID: {len(results)} results returned"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Search Users by Steam ID", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Search Users by Steam ID", False, f"Exception: {str(e)}")
            return False

    def test_wishlist_endpoint(self):
        """Test wishlist endpoint (requires auth)"""
        if not self.token:
            self.log_test("Wishlist Endpoint", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.get(f"{self.api_url}/wishlist", headers=headers, timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                wishlist = data.get("wishlist", [])
                platform = data.get("platform", "")
                success = isinstance(wishlist, list) and platform in ["steam", "xbox"]
                details = f"Wishlist endpoint: {len(wishlist)} items returned for {platform}"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Wishlist Endpoint", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Wishlist Endpoint", False, f"Exception: {str(e)}")
            return False

    def test_steam_deals_endpoint(self):
        """Test Steam deals endpoint (requires auth)"""
        if not self.token:
            self.log_test("Steam Deals Endpoint", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.get(f"{self.api_url}/deals/steam", headers=headers, timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                deals = data.get("deals", [])
                platform = data.get("platform", "")
                success = isinstance(deals, list) and platform == "steam"
                details = f"Steam deals endpoint: {len(deals)} deals returned"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Steam Deals Endpoint", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Steam Deals Endpoint", False, f"Exception: {str(e)}")
            return False

    def test_xbox_deals_endpoint(self):
        """Test Xbox deals endpoint (requires auth)"""
        if not self.token:
            self.log_test("Xbox Deals Endpoint", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.get(f"{self.api_url}/deals/xbox", headers=headers, timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                deals = data.get("deals", [])
                platform = data.get("platform", "")
                message = data.get("message", "")
                success = isinstance(deals, list) and platform == "xbox" and "Xbox deals" in message
                details = f"Xbox deals endpoint: {len(deals)} deals, message: {message[:50]}..."
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Xbox Deals Endpoint", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Xbox Deals Endpoint", False, f"Exception: {str(e)}")
            return False

    def test_profile_background_get(self):
        """Test get profile background endpoint (requires auth)"""
        if not self.token:
            self.log_test("Profile Background Get", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.get(f"{self.api_url}/profile/background", headers=headers, timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                # Should return background settings (may be empty initially)
                success = isinstance(data, dict)
                details = f"Profile background get: {data}"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Profile Background Get", success, details, 200, response.status_code)
            return success, data if success else {}
            
        except Exception as e:
            self.log_test("Profile Background Get", False, f"Exception: {str(e)}")
            return False, {}

    def test_profile_background_post(self):
        """Test set profile background endpoint (requires auth)"""
        if not self.token:
            self.log_test("Profile Background Post", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}", "Content-Type": "application/json"}
            background_data = {
                "background_url": "https://example.com/bg.jpg",
                "background_color": "#000000",
                "background_style": "cover"
            }
            response = requests.post(f"{self.api_url}/profile/background", 
                                   headers=headers, 
                                   json=background_data, 
                                   timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                success = data.get("success", False) == True
                details = f"Profile background post: {data}"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Profile Background Post", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Profile Background Post", False, f"Exception: {str(e)}")
            return False

    def test_profile_background_get_after_post(self):
        """Test get profile background after setting it (requires auth)"""
        if not self.token:
            self.log_test("Profile Background Get After Post", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.get(f"{self.api_url}/profile/background", headers=headers, timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                # Should return the background settings we just saved
                expected_url = "https://example.com/bg.jpg"
                expected_color = "#000000"
                expected_style = "cover"
                
                actual_url = data.get("background_url", "")
                actual_color = data.get("background_color", "")
                actual_style = data.get("background_style", "")
                
                success = (actual_url == expected_url and 
                          actual_color == expected_color and 
                          actual_style == expected_style)
                details = f"Background settings retrieved: url={actual_url}, color={actual_color}, style={actual_style}"
            else:
                details = f"HTTP {response.status_code}: {response.text[:200]}"
            
            self.log_test("Profile Background Get After Post", success, details, 200, response.status_code)
            return success
            
        except Exception as e:
            self.log_test("Profile Background Get After Post", False, f"Exception: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting MyGamesList API Tests...")
        print(f"Testing API at: {self.api_url}")
        print("=" * 60)
        
        # Test basic connectivity and configuration
        self.test_api_root()
        self.test_steam_login_url()
        self.test_xbox_login_endpoint()
        self.test_steam_api_key_configured()
        self.test_cors_headers()
        self.test_database_connection()
        
        # Test authentication and authorization
        self.test_protected_endpoint_without_auth()
        
        # Test new features (Discord, Share Profile, Suggestions, Search)
        print("\n🔍 Testing New Features...")
        self.test_discord_auth_login()
        
        # Only test authenticated endpoints if we have a token
        if self.token:
            print("🔐 Testing authenticated endpoints...")
            self.test_share_profile_generate()
            self.test_share_profile_access()
            self.test_suggestions_unplayed_games()
            self.test_suggestions_similar_players()
            self.test_search_users_by_name()
            self.test_search_users_by_steamid()
            
            # Test new MyGamesList API endpoints
            print("\n🎮 Testing MyGamesList API endpoints...")
            self.test_wishlist_endpoint()
            self.test_steam_deals_endpoint()
            self.test_xbox_deals_endpoint()
            
            # Test custom background endpoints
            print("\n🎨 Testing custom background endpoints...")
            self.test_profile_background_get()
            self.test_profile_background_post()
            self.test_profile_background_get_after_post()
        else:
            print("⚠️  No auth token available, skipping authenticated endpoint tests")
        
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return False

    def get_test_summary(self):
        """Get detailed test summary"""
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "failed_tests": self.tests_run - self.tests_passed,
            "success_rate": round((self.tests_passed / self.tests_run) * 100, 1) if self.tests_run > 0 else 0,
            "test_details": self.test_results
        }

def main():
    tester = SteamGameListAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    summary = tester.get_test_summary()
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(summary, f, indent=2)
    
    print(f"\n📄 Detailed results saved to: /app/backend_test_results.json")
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())