import sqlite3
import os

DB_FILE = "insta_sessions.db"

def init_db():
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS sessions
                 (username TEXT PRIMARY KEY, session_data BLOB)''')
    # We also keep track of the currently active user
    c.execute('''CREATE TABLE IF NOT EXISTS active_user
                 (id INTEGER PRIMARY KEY CHECK (id = 1), username TEXT)''')
    conn.commit()
    conn.close()

def save_session_data(username: str, file_path: str):
    if not os.path.exists(file_path):
        return
    with open(file_path, 'rb') as f:
        data = f.read()
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute("REPLACE INTO sessions (username, session_data) VALUES (?, ?)", (username, data))
    c.execute("REPLACE INTO active_user (id, username) VALUES (1, ?)", (username,))
    conn.commit()
    conn.close()

def load_session_data(username: str, file_path: str) -> bool:
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute("SELECT session_data FROM sessions WHERE username=?", (username,))
    row = c.fetchone()
    conn.close()
    if row:
        with open(file_path, 'wb') as f:
            f.write(row[0])
        return True
    return False

def get_active_username():
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute("SELECT username FROM active_user WHERE id=1")
    row = c.fetchone()
    conn.close()
    return row[0] if row else None
