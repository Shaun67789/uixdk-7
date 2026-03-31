import instaloader
import os

def generate_session():
    print("=== Instagram Session Generator ===")
    print("This script will log you into Instagram locally and save the session file.")
    print("It handles 2FA and simple checkpoints automatically.")
    
    username = input("Enter your Instagram Username: ").strip()
    
    L = instaloader.Instaloader()
    
    try:
        # interactive_login will securely prompt for your password in the terminal
        # If 2FA is enabled, it will automatically ask for the 6-digit code.
        L.interactive_login(username)
        
        # Save the verified session securely to the project folder
        session_file = "session-insta"
        L.save_session_to_file(session_file)
        
        # We also create the .username file our backend uses to know who is logged in
        with open(session_file + ".username", "w") as f:
            f.write(username)
            
        print("\n✅ SUCCESS! Session saved to 'session-insta'.")
        print("You can now start your server and the app will automatically be logged in.")
        print("NOTE: If you are deploying to Render, make sure to commit 'session-insta' and 'session-insta.username' to git!")
        
    except instaloader.exceptions.TwoFactorAuthRequiredException:
        print("\n❌ 2FA failed or was cancelled.")
    except Exception as e:
        print(f"\n❌ Login Failed: {e}")
        print("If you hit a hard checkpoint, log into Instagram on your phone/browser on the same WiFi, click 'This was me', and try this script again.")

if __name__ == "__main__":
    generate_session()
