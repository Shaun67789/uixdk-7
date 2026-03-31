# InstaTool Premium - Render Deployment Guide

This guide will walk you through deploying your new Advanced Instagram Profiler & Media Downloader to [Render.com](https://render.com/) for free.

## 1. Preparing your Repository
1. Initialize a Git repository in this current folder (`insta-tool`).
2. Commit all your files.
3. Push the repository to a new, empty repository on GitHub.
   - *Ensure the repository is private if you plan to hardcode passwords (not recommended) or just to keep your personal tool hidden.*

## 2. Deploying on Render (The Easy Way)
Since this project includes a `render.yaml` file, deployment is automated through "Blueprints":

1. Go to your Render Dashboard (Log in via GitHub).
2. Click the **"New"** button in the top right, and select **"Blueprint"**.
3. Connect your GitHub account (if not already connected) and select your new `insta-tool` repository.
4. Render will automatically detect the settings in `render.yaml` (it will name the service `insta-tool-api`, install dependencies from `backend/requirements.txt`, and run `uvicorn`).
5. Click **"Apply"** or **"Deploy"**.

## 3. After Deployment

### Accessing Your Application
- Once Render finishes building and starting the service (this usually takes 2-5 minutes), it will provide you with an `onrender.com` URL.
- Go to that URL to see your new premium Web UI.
- Log in through the web interface with your Instagram credentials. The session will be saved to your Render disk so you won't have to log in on every single request.

### API Documentation
- Append `/docs` to your new Render URL (e.g., `https://insta-tool-api.onrender.com/docs`) to interactively explore and test all the automated API endpoints directly via Swagger UI.

### Note on Render Free Tier
- Render's free tier spins down the server after 15 minutes of inactivity. When you try to access it after a period of dormancy, it may take 30-60 seconds to "wake up". This is normal!
- **Session Reset:** Every time the Render server spins down and resets (or when you deploy an update), the local file system is wiped (ephemeral storage). This means the `session-insta` file will be deleted, and you will need to log in again via the Web UI to use features that require authentication, like downloading stories. If you want permanent sessions, upgrade Render to add a persistent "Disk".
