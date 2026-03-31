# Instagram Session ID Guide

If the automated `generate_session.py` script fails due to a "Hard Checkpoint", follow these steps to manually get your session ID.

### 1. Browser Method (Chrome/Edge)
1. Log in to [Instagram.com](https://www.instagram.com).
2. Press `F12` to open **Developer Tools**.
3. Go to the **Application** tab.
4. On the left, click **Cookies** -> `https://www.instagram.com`.
5. Find the row named `sessionid`.
6. Copy the **Value** (e.g., `5483...%3A...`).

### 2. Implementation in this Tool
When you use the login form in the web UI, you can paste this `sessionid` directly into the **Password** field. The backend is configured to recognize it and bypass the standard password login.

### 3. Safety Note
**NEVER share your sessionid.** Anyone with this code can access your account without a password or 2FA.
