import os
import re
import instaloader
from typing import Dict
from .db import init_db, save_session_data, load_session_data, get_active_username

class InstagramScraper:
    def __init__(self):
        init_db()  # Ensure database is ready
        self.L = instaloader.Instaloader(
            save_metadata=False,
            compress_json=False,
            download_comments=False,
            download_geotags=False,
            download_video_thumbnails=False
        )
        self.is_logged_in = False
        self.logged_in_username = None
        self.session_file = "session-insta.temp"

        # Try to reload saved session from Database
        uname = get_active_username()
        if uname:
            if load_session_data(uname, self.session_file):
                try:
                    self.L.load_session_from_file(uname, self.session_file)
                    self.is_logged_in = True
                    self.logged_in_username = uname
                except Exception:
                    pass

    def login(self, username: str, password: str) -> Dict:
        try:
            self.L.context._session.headers.update({
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36'
            })
            self.L.context.login(username, password)
            self.L.save_session_to_file(self.session_file)
            
            # Save session to SQLite Database
            save_session_data(username, self.session_file)
            
            self.is_logged_in = True
            self.logged_in_username = username
            return {"status": "success", "message": f"Successfully logged in as @{username}"}
        except instaloader.exceptions.BadCredentialsException:
            return {"status": "error", "message": "Incorrect password. Please try again."}
        except instaloader.exceptions.TwoFactorAuthRequiredException:
            self.logged_in_username = username
            return {
                "status": "requires_otp",
                "message": "2FA required. Enter the code from your Authenticator app or SMS.",
                "username": username
            }
        except instaloader.exceptions.ConnectionException as e:
            if "checkpoint" in str(e).lower():
                self.logged_in_username = username
                return {
                    "status": "requires_otp",
                    "message": "Security Checkpoint! Instagram sent a code to your email/SMS. Enter it below.",
                    "username": username
                }
            return {"status": "error", "message": str(e)}
        except Exception as e:
            if "checkpoint" in str(e).lower():
                self.logged_in_username = username
                return {
                    "status": "requires_otp",
                    "message": "Security Checkpoint! Instagram sent a code to your email/SMS. Enter it below.",
                    "username": username
                }
            return {"status": "error", "message": str(e)}

    def submit_otp(self, username: str, code: str) -> Dict:
        try:
            self.L.context.two_factor_login(code)
            self.L.save_session_to_file(self.session_file)
            
            # Save session to SQLite Database
            save_session_data(username, self.session_file)
            
            self.is_logged_in = True
            self.logged_in_username = username
            return {"status": "success", "message": "OTP verified! Successfully logged in."}
        except Exception as e:
            return {"status": "error", "message": f"OTP failed: {str(e)}"}

    def check_auth(self) -> Dict:
        return {
            "logged_in": self.is_logged_in,
            "username": self.logged_in_username
        }

    def get_profile_info(self, username: str) -> Dict:
        try:
            profile = instaloader.Profile.from_username(self.L.context, username)

            # Fetch recent posts (up to 6)
            recent_posts = []
            try:
                for post in profile.get_posts():
                    recent_posts.append({
                        "shortcode": post.shortcode,
                        "url": post.url,
                        "is_video": post.is_video,
                        "likes": post.likes,
                        "comments": post.comments,
                        "caption": (post.caption[:100] + "...") if post.caption and len(post.caption) > 100 else post.caption,
                        "date": str(post.date_utc),
                        "post_url": f"https://www.instagram.com/p/{post.shortcode}/"
                    })
                    if len(recent_posts) >= 6:
                        break
            except Exception:
                pass

            # Fetch tagged posts count (approximate)
            tagged_count = 0
            try:
                for _ in profile.get_tagged_posts():
                    tagged_count += 1
                    if tagged_count >= 50:
                        break
            except Exception:
                pass

            return {
                "status": "success",
                "data": {
                    "username": profile.username,
                    "full_name": profile.full_name,
                    "biography": profile.biography,
                    "followers": profile.followers,
                    "followees": profile.followees,
                    "profile_pic_url": profile.profile_pic_url,
                    "profile_pic_url_hd": profile.profile_pic_url_hd if hasattr(profile, 'profile_pic_url_hd') else profile.profile_pic_url,
                    "is_private": profile.is_private,
                    "is_verified": profile.is_verified,
                    "is_business_account": profile.is_business_account,
                    "business_category": profile.business_category_name if hasattr(profile, 'business_category_name') else None,
                    "mediacount": profile.mediacount,
                    "external_url": profile.external_url,
                    "instagram_url": f"https://www.instagram.com/{profile.username}/",
                    "userid": profile.userid,
                    "tagged_count": tagged_count,
                    "recent_posts": recent_posts
                }
            }
        except Exception as e:
            return {"status": "error", "message": str(e)}

    def get_user_stories(self, username: str) -> Dict:
        if not self.is_logged_in:
            return {"status": "error", "message": "You must be logged in to view stories."}
        try:
            profile = instaloader.Profile.from_username(self.L.context, username)
            user_id = profile.userid
            stories = []

            for story in self.L.get_stories():
                if story.owner_profile.userid == user_id:
                    for item in story.get_items():
                        stories.append({
                            "id": item.shortcode,
                            "is_video": item.is_video,
                            "url": item.video_url if item.is_video else item.url,
                            "date": str(item.date_utc),
                            "expiring_at": str(item.expiring_utc) if hasattr(item, 'expiring_utc') else None,
                            "video_duration": item.video_duration if item.is_video and hasattr(item, 'video_duration') else None
                        })

            if not stories:
                return {"status": "success", "message": "No active stories found for this user.", "data": []}

            return {"status": "success", "data": stories}
        except Exception as e:
            return {"status": "error", "message": str(e)}

    def get_post_media(self, url: str) -> Dict:
        try:
            match = re.search(r'(p|reel|tv)/([^/?#&]+)', url)
            if not match:
                return {"status": "error", "message": "Invalid Instagram URL. Use a post, reel, or IGTV link."}

            shortcode = match.group(2)
            post = instaloader.Post.from_shortcode(self.L.context, shortcode)

            media_items = []
            if post.typename == 'GraphSidecar':
                for node in post.get_sidecar_nodes():
                    media_items.append({
                        "is_video": node.is_video,
                        "url": node.video_url if node.is_video else node.display_url,
                        "video_duration": node.video_duration if node.is_video and hasattr(node, 'video_duration') else None
                    })
            else:
                media_items.append({
                    "is_video": post.is_video,
                    "url": post.video_url if post.is_video else post.url,
                    "video_duration": post.video_duration if post.is_video and hasattr(post, 'video_duration') else None,
                    "video_view_count": post.video_view_count if post.is_video and hasattr(post, 'video_view_count') else None
                })

            # Fetch top comments (up to 5)
            top_comments = []
            try:
                for comment in post.get_comments():
                    top_comments.append({
                        "username": comment.owner.username,
                        "text": comment.text,
                        "likes": comment.likes_count if hasattr(comment, 'likes_count') else 0
                    })
                    if len(top_comments) >= 5:
                        break
            except Exception:
                pass

            return {
                "status": "success",
                "data": {
                    "shortcode": shortcode,
                    "post_url": f"https://www.instagram.com/p/{shortcode}/",
                    "caption": post.caption,
                    "owner": post.owner_username,
                    "owner_id": post.owner_id,
                    "owner_profile_url": f"https://www.instagram.com/{post.owner_username}/",
                    "media_type": post.typename,
                    "media": media_items,
                    "likes": post.likes,
                    "comments": post.comments,
                    "date_posted": str(post.date_utc),
                    "location": str(post.location) if post.location else None,
                    "hashtags": list(post.caption_hashtags) if post.caption_hashtags else [],
                    "mentions": list(post.caption_mentions) if post.caption_mentions else [],
                    "top_comments": top_comments
                }
            }
        except Exception as e:
            return {"status": "error", "message": str(e)}

    def get_followers_list(self, username: str, limit: int = 20) -> Dict:
        if not self.is_logged_in:
            return {"status": "error", "message": "You must be logged in to view followers."}
        try:
            profile = instaloader.Profile.from_username(self.L.context, username)
            followers = []
            for follower in profile.get_followers():
                followers.append({
                    "username": follower.username,
                    "full_name": follower.full_name,
                    "is_verified": follower.is_verified,
                    "is_private": follower.is_private,
                    "profile_pic_url": follower.profile_pic_url,
                    "profile_url": f"https://www.instagram.com/{follower.username}/"
                })
                if len(followers) >= limit:
                    break
            return {"status": "success", "data": followers, "count": len(followers)}
        except Exception as e:
            return {"status": "error", "message": str(e)}

    def get_following_list(self, username: str, limit: int = 20) -> Dict:
        if not self.is_logged_in:
            return {"status": "error", "message": "You must be logged in to view following list."}
        try:
            profile = instaloader.Profile.from_username(self.L.context, username)
            following = []
            for followee in profile.get_followees():
                following.append({
                    "username": followee.username,
                    "full_name": followee.full_name,
                    "is_verified": followee.is_verified,
                    "is_private": followee.is_private,
                    "profile_pic_url": followee.profile_pic_url,
                    "profile_url": f"https://www.instagram.com/{followee.username}/"
                })
                if len(following) >= limit:
                    break
            return {"status": "success", "data": following, "count": len(following)}
        except Exception as e:
            return {"status": "error", "message": str(e)}

scraper = InstagramScraper()
