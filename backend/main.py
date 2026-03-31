from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
import os
import uvicorn
from contextlib import asynccontextmanager

try:
    from .instagram_scraper import scraper
except ImportError:
    from instagram_scraper import scraper

# --- Request Models ---
class LoginRequest(BaseModel):
    username: str
    password: str

class OTPRequest(BaseModel):
    username: str
    code: str

# --- App Lifespan ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    yield

app = FastAPI(
    title="InstaTool Premium API",
    description="Advanced Instagram profile info, stories, media, followers/following downloader.",
    version="2.0.0",
    lifespan=lifespan
)

# --- Auth Endpoints ---
@app.post("/api/login")
def login(request: LoginRequest):
    result = scraper.login(request.username, request.password)
    return result

@app.post("/api/login/otp")
def verify_otp(request: OTPRequest):
    result = scraper.submit_otp(request.username, request.code)
    if result["status"] == "error":
        raise HTTPException(status_code=400, detail=result["message"])
    return result

@app.get("/api/auth/status")
def auth_status():
    return scraper.check_auth()

# --- Profile Endpoints ---
@app.get("/api/profile/{username}")
def get_profile(username: str):
    result = scraper.get_profile_info(username)
    if result["status"] == "error":
        raise HTTPException(status_code=400, detail=result["message"])
    return result

@app.get("/api/followers/{username}")
def get_followers(username: str, limit: int = 20):
    result = scraper.get_followers_list(username, limit=limit)
    if result["status"] == "error":
        raise HTTPException(status_code=400, detail=result["message"])
    return result

@app.get("/api/following/{username}")
def get_following(username: str, limit: int = 20):
    result = scraper.get_following_list(username, limit=limit)
    if result["status"] == "error":
        raise HTTPException(status_code=400, detail=result["message"])
    return result

# --- Stories & Media Endpoints ---
@app.get("/api/stories/{username}")
def get_stories(username: str):
    result = scraper.get_user_stories(username)
    if result["status"] == "error":
        raise HTTPException(status_code=400, detail=result["message"])
    return result

@app.get("/api/download")
def download_media(url: str):
    result = scraper.get_post_media(url)
    if result["status"] == "error":
        raise HTTPException(status_code=400, detail=result["message"])
    return result

# --- Frontend Serving ---
current_dir = os.path.dirname(os.path.abspath(__file__))
frontend_dir = os.path.join(os.path.dirname(current_dir), "frontend")

app.mount("/static", StaticFiles(directory=frontend_dir), name="static")

@app.get("/", response_class=HTMLResponse)
def read_root():
    index_path = os.path.join(frontend_dir, "index.html")
    with open(index_path, "r", encoding="utf-8") as f:
        return f.read()

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
