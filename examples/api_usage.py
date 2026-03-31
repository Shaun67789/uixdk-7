import requests
import json

# Configuration
BASE_URL = "http://localhost:8000"  # Change to your Render URL after deployment

def test_profile_fetch(username):
    print(f"\n--- Fetching Profile: @{username} ---")
    response = requests.get(f"{BASE_URL}/api/profile/{username}")
    if response.status_code == 200:
        data = response.json()
        print(json.dumps(data, indent=2))
    else:
        print(f"Error: {response.status_code} - {response.text}")

def test_media_download(post_url):
    print(f"\n--- Fetching Media: {post_url} ---")
    response = requests.get(f"{BASE_URL}/api/download", params={"url": post_url})
    if response.status_code == 200:
        data = response.json()
        print(f"Owner: @{data['data']['owner']}")
        print(f"Likes: {data['data']['likes']}")
        for item in data['data']['media']:
            print(f"URL: {item['url']}")
    else:
        print(f"Error: {response.status_code} - {response.text}")

if __name__ == "__main__":
    # Example usage (requires server to be running)
    # test_profile_fetch("instagram")
    # test_media_download("https://www.instagram.com/p/CXYZ1234567/")
    print("Example script loaded. Uncomment the function calls in __main__ to test live.")
