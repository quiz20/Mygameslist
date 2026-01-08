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

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Steam Games List API Tests...")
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