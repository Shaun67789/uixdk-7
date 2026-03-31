document.addEventListener('DOMContentLoaded', () => {

    // --- DOM References ---
    const authStatusIndicator = document.getElementById('authStatusIndicator');
    const authSection         = document.getElementById('authSection');
    const toolsSection        = document.getElementById('toolsSection');
    const loginForm           = document.getElementById('loginForm');
    const loginBtn            = document.getElementById('loginBtn');
    const loginLoader         = document.getElementById('loginLoader');
    const loginMsg            = document.getElementById('loginMsg');
    const otpContainer        = document.getElementById('otp-container');
    const otpNoticeText       = document.getElementById('otp-notice-text');

    // State
    let awaitingOtp    = false;
    let pendingUsername = '';

    // --- Boot: check auth ---
    checkAuthStatus();

    async function checkAuthStatus() {
        try {
            const res  = await fetch('/api/auth/status');
            const data = await res.json();
            if (data.logged_in) setOnlineStatus(data.username);
            else                setOfflineStatus();
        } catch {
            setOfflineStatus();
        }
    }

    function setOnlineStatus(username) {
        const label = username ? `@${username}` : 'Authenticated';
        authStatusIndicator.innerHTML = `<span class="dot online"></span> ${label}`;
        authSection.classList.add('hidden');
        toolsSection.classList.remove('hidden');
    }

    function setOfflineStatus() {
        authStatusIndicator.innerHTML = '<span class="dot offline"></span> Not Logged In';
        authSection.classList.remove('hidden');
        toolsSection.classList.add('hidden');
    }

    // =========================================================
    // LOGIN FORM
    // =========================================================
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const username = document.getElementById('ig_username').value.trim();
        const password = document.getElementById('ig_password').value;
        const otpCode  = document.getElementById('ig_otp').value.trim();

        if (!username || (!awaitingOtp && !password)) {
            showMsg(loginMsg, '⚠️ Please fill in all fields.', 'warning');
            return;
        }

        setLoginLoading(true);
        loginMsg.className = 'msg-box hidden';

        try {
            if (awaitingOtp) {
                // ---- Submit OTP ----
                if (!otpCode) {
                    showMsg(loginMsg, '⚠️ Please enter the 6-digit code.', 'warning');
                    setLoginLoading(false);
                    return;
                }
                const res  = await fetch('/api/login/otp', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: pendingUsername, code: otpCode })
                });
                const data = await res.json();

                if (data.status === 'success') {
                    showMsg(loginMsg, '✅ ' + data.message, 'success');
                    resetLoginState();
                    setTimeout(() => setOnlineStatus(pendingUsername), 1200);
                } else {
                    showMsg(loginMsg, '❌ ' + (data.detail || data.message || 'OTP failed.'), 'error');
                }

            } else {
                // ---- Initial login ----
                const res  = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                const data = await res.json();

                if (data.status === 'success') {
                    showMsg(loginMsg, '✅ ' + data.message, 'success');
                    setTimeout(() => setOnlineStatus(username), 1200);

                } else if (data.status === 'requires_otp') {
                    awaitingOtp     = true;
                    pendingUsername = username;
                    otpContainer.classList.remove('hidden');
                    if (otpNoticeText) otpNoticeText.textContent = data.message;
                    document.getElementById('ig_otp').value = '';
                    setTimeout(() => document.getElementById('ig_otp').focus(), 100);
                    showMsg(loginMsg, '🔐 ' + data.message, 'warning');
                    loginBtn.querySelector('.btn-text').textContent = 'Verify Code';

                } else {
                    showMsg(loginMsg, '❌ ' + (data.detail || data.message || 'Login failed.'), 'error');
                }
            }
        } catch (err) {
            console.error(err);
            showMsg(loginMsg, '❌ Network error — server may be down.', 'error');
        } finally {
            setLoginLoading(false);
        }
    });

    function setLoginLoading(on) {
        loginBtn.disabled = on;
        loginLoader.classList.toggle('hidden', !on);
    }

    function resetLoginState() {
        awaitingOtp     = false;
        pendingUsername = '';
        otpContainer.classList.add('hidden');
        document.getElementById('ig_otp').value = '';
        loginBtn.querySelector('.btn-text').textContent = 'Authenticate Securely';
    }

    // =========================================================
    // TABS
    // =========================================================
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
            btn.classList.add('active');
            document.getElementById(btn.getAttribute('data-target')).classList.remove('hidden');
        });
    });

    // =========================================================
    // PROFILE TAB
    // =========================================================
    document.getElementById('fetchProfileBtn').addEventListener('click', async () => {
        const username = document.getElementById('target_username').value.trim();
        if (!username) return;
        const container = document.getElementById('profileResult');
        showLoader(container);

        try {
            const res  = await fetch(`/api/profile/${username}`);
            const json = await res.json();
            if (!res.ok) { container.innerHTML = errorBox(json.detail || json.message); return; }

            const p = json.data;
            const verifiedBadge = p.is_verified ? '<span class="badge verified"><i class="fa-solid fa-circle-check"></i> Verified</span>' : '';
            const privateBadge  = p.is_private  ? '<span class="badge private"><i class="fa-solid fa-lock"></i> Private</span>'             : '<span class="badge public"><i class="fa-solid fa-globe"></i> Public</span>';
            const bizBadge      = p.is_business_account ? `<span class="badge biz"><i class="fa-solid fa-briefcase"></i> Business${p.business_category ? ': ' + p.business_category : ''}</span>` : '';

            // Recent posts grid
            let postsHtml = '';
            if (p.recent_posts && p.recent_posts.length > 0) {
                postsHtml = '<div class="section-title"><i class="fa-solid fa-images"></i> Recent Posts</div><div class="mini-grid">';
                p.recent_posts.forEach(post => {
                    const thumb = post.is_video
                        ? `<div class="mini-card video-card" onclick="window.open('${post.post_url}','_blank')"><i class="fa-solid fa-play"></i><div class="mini-meta"><span><i class="fa-solid fa-heart"></i> ${fmt(post.likes)}</span></div></div>`
                        : `<div class="mini-card" onclick="window.open('${post.post_url}','_blank')" style="background-image:url('${post.url}')"><div class="mini-meta"><span><i class="fa-solid fa-heart"></i> ${fmt(post.likes)}</span><span><i class="fa-solid fa-comment"></i> ${fmt(post.comments)}</span></div></div>`;
                    postsHtml += thumb;
                });
                postsHtml += '</div>';
            }

            container.innerHTML = `
                <div class="profile-card">
                    <div class="profile-left">
                        <img src="${p.profile_pic_url_hd || p.profile_pic_url}" alt="@${p.username}" class="profile-avatar">
                        <div class="profile-badges">${verifiedBadge}${privateBadge}${bizBadge}</div>
                        <a href="${p.instagram_url}" target="_blank" class="open-ig-btn"><i class="fa-brands fa-instagram"></i> Open on Instagram</a>
                    </div>
                    <div class="profile-right">
                        <div class="profile-name">${p.full_name || p.username}</div>
                        <div class="profile-handle">@${p.username}</div>
                        <div class="profile-stats-grid">
                            <div class="stat-box"><div class="stat-num">${fmt(p.mediacount)}</div><div class="stat-label">Posts</div></div>
                            <div class="stat-box"><div class="stat-num">${fmt(p.followers)}</div><div class="stat-label">Followers</div></div>
                            <div class="stat-box"><div class="stat-num">${fmt(p.followees)}</div><div class="stat-label">Following</div></div>
                            ${p.tagged_count > 0 ? `<div class="stat-box"><div class="stat-num">${fmt(p.tagged_count)}+</div><div class="stat-label">Tagged</div></div>` : ''}
                        </div>
                        ${p.biography ? `<div class="bio-box">${p.biography.replace(/\n/g, '<br>')}</div>` : ''}
                        ${p.external_url ? `<a href="${p.external_url}" target="_blank" class="ext-link"><i class="fa-solid fa-link"></i> ${p.external_url}</a>` : ''}
                        <div class="meta-row"><span class="meta-item"><i class="fa-solid fa-fingerprint"></i> User ID: <code>${p.userid}</code></span></div>
                    </div>
                </div>
                ${postsHtml}
            `;
        } catch {
            document.getElementById('profileResult').innerHTML = errorBox('Network error occurred.');
        }
    });

    // =========================================================
    // STORIES TAB
    // =========================================================
    document.getElementById('fetchStoriesBtn').addEventListener('click', async () => {
        const username  = document.getElementById('story_target_username').value.trim();
        const container = document.getElementById('storiesResult');
        if (!username) return;
        showLoader(container);

        try {
            const res  = await fetch(`/api/stories/${username}`);
            const json = await res.json();
            if (!res.ok) { container.innerHTML = errorBox(json.detail || json.message); return; }

            const stories = json.data;
            if (!stories.length) {
                container.innerHTML = `<div class="msg-box success">No active stories found for @${username}.</div>`;
                return;
            }
            let html = '<div class="stories-grid">';
            stories.forEach(s => {
                const mediaPart = s.is_video
                    ? `<video src="${s.url}" controls preload="metadata"></video>`
                    : `<img src="${s.url}" alt="Story" loading="lazy">`;
                html += `
                    <div class="media-card">
                        ${mediaPart}
                        <div class="media-overlay">
                            <a href="${s.url}" target="_blank" download class="dl-btn"><i class="fa-solid fa-cloud-arrow-down"></i> Download</a>
                            <span class="media-date">${new Date(s.date).toLocaleDateString()}</span>
                        </div>
                    </div>`;
            });
            html += '</div>';
            container.innerHTML = html;
        } catch {
            document.getElementById('storiesResult').innerHTML = errorBox('Network error.');
        }
    });

    // =========================================================
    // MEDIA TAB
    // =========================================================
    document.getElementById('fetchMediaBtn').addEventListener('click', async () => {
        const url       = document.getElementById('post_url').value.trim();
        const container = document.getElementById('mediaResult');
        if (!url) return;
        showLoader(container);

        try {
            const res  = await fetch(`/api/download?url=${encodeURIComponent(url)}`);
            const json = await res.json();
            if (!res.ok) { container.innerHTML = errorBox(json.detail || json.message); return; }

            const d = json.data;
            let mediaGrid = '<div class="stories-grid">';
            d.media.forEach(m => {
                const el = m.is_video
                    ? `<video src="${m.url}" controls></video>`
                    : `<img src="${m.url}" alt="Media" loading="lazy">`;
                mediaGrid += `
                    <div class="media-card">
                        ${el}
                        <div class="media-overlay">
                            <a href="${m.url}" target="_blank" download class="dl-btn"><i class="fa-solid fa-cloud-arrow-down"></i> Download</a>
                            ${m.video_duration ? `<span class="media-date"><i class="fa-solid fa-clock"></i> ${m.video_duration.toFixed(1)}s</span>` : ''}
                        </div>
                    </div>`;
            });
            mediaGrid += '</div>';

            // Hashtags & mentions
            const tagsHtml = d.hashtags.length ? '<div class="tags-row">' + d.hashtags.map(t => `<span class="tag">#${t}</span>`).join('') + '</div>' : '';
            const mentionsHtml = d.mentions.length ? '<div class="tags-row">' + d.mentions.map(m => `<span class="tag mention">@${m}</span>`).join('') + '</div>' : '';

            // Top comments
            let commentsHtml = '';
            if (d.top_comments && d.top_comments.length) {
                commentsHtml = '<div class="section-title"><i class="fa-solid fa-comments"></i> Top Comments</div><div class="comments-list">';
                d.top_comments.forEach(c => {
                    commentsHtml += `<div class="comment-item"><strong>@${c.username}</strong>: ${escHtml(c.text)} <span class="comment-likes"><i class="fa-solid fa-heart"></i> ${c.likes}</span></div>`;
                });
                commentsHtml += '</div>';
            }

            container.innerHTML = `
                <div class="post-meta">
                    <div class="post-owner">
                        <a href="${d.owner_profile_url}" target="_blank">@${d.owner}</a>
                        <span class="post-type-badge">${d.media_type}</span>
                    </div>
                    <div class="post-stats">
                        <span><i class="fa-solid fa-heart" style="color:#f91880"></i> ${fmt(d.likes)}</span>
                        <span><i class="fa-solid fa-comment"></i> ${fmt(d.comments)}</span>
                        <span><i class="fa-solid fa-calendar"></i> ${new Date(d.date_posted).toLocaleDateString()}</span>
                        ${d.location ? `<span><i class="fa-solid fa-location-dot"></i> ${d.location}</span>` : ''}
                    </div>
                    ${d.caption ? `<div class="bio-box">${escHtml(d.caption).replace(/\n/g,'<br>')}</div>` : ''}
                    ${tagsHtml}
                    ${mentionsHtml}
                </div>
                ${mediaGrid}
                ${commentsHtml}
            `;
        } catch {
            document.getElementById('mediaResult').innerHTML = errorBox('Network error.');
        }
    });

    // =========================================================
    // FOLLOWERS TAB
    // =========================================================
    document.getElementById('fetchFollowersBtn').addEventListener('click', async () => {
        const username  = document.getElementById('followers_username').value.trim();
        const limit     = document.getElementById('followers_limit').value;
        const container = document.getElementById('followersResult');
        if (!username) return;
        showLoader(container);

        try {
            const res  = await fetch(`/api/followers/${username}?limit=${limit}`);
            const json = await res.json();
            if (!res.ok) { container.innerHTML = errorBox(json.detail || json.message); return; }
            container.innerHTML = renderUserList(json.data, `Showing ${json.count} followers of @${username}`);
        } catch {
            document.getElementById('followersResult').innerHTML = errorBox('Network error.');
        }
    });

    // =========================================================
    // FOLLOWING TAB
    // =========================================================
    document.getElementById('fetchFollowingBtn').addEventListener('click', async () => {
        const username  = document.getElementById('following_username').value.trim();
        const limit     = document.getElementById('following_limit').value;
        const container = document.getElementById('followingResult');
        if (!username) return;
        showLoader(container);

        try {
            const res  = await fetch(`/api/following/${username}?limit=${limit}`);
            const json = await res.json();
            if (!res.ok) { container.innerHTML = errorBox(json.detail || json.message); return; }
            container.innerHTML = renderUserList(json.data, `Showing ${json.count} accounts @${username} follows`);
        } catch {
            document.getElementById('followingResult').innerHTML = errorBox('Network error.');
        }
    });

    // =========================================================
    // HELPERS
    // =========================================================
    function renderUserList(users, title) {
        if (!users.length) return `<div class="msg-box">No users found.</div>`;
        let html = `<div class="list-title">${title}</div><div class="user-list">`;
        users.forEach(u => {
            html += `
                <a href="${u.profile_url}" target="_blank" class="user-row">
                    <img src="${u.profile_pic_url}" alt="@${u.username}" class="user-avatar">
                    <div class="user-info">
                        <div class="user-name">${u.full_name || u.username}</div>
                        <div class="user-handle">@${u.username}</div>
                    </div>
                    <div class="user-badges">
                        ${u.is_verified ? '<span class="badge verified"><i class="fa-solid fa-circle-check"></i></span>' : ''}
                        ${u.is_private  ? '<span class="badge private"><i class="fa-solid fa-lock"></i></span>' : ''}
                    </div>
                    <i class="fa-solid fa-chevron-right user-arrow"></i>
                </a>`;
        });
        html += '</div>';
        return html;
    }

    function showMsg(el, text, type) {
        el.innerHTML  = text;
        el.className  = `msg-box ${type}`;
    }

    function showLoader(el) {
        el.innerHTML = `<div class="loader-centered"><i class="fa-solid fa-spinner fa-spin"></i> Loading...</div>`;
    }

    function errorBox(msg) {
        return `<div class="msg-box error"><i class="fa-solid fa-circle-xmark"></i> ${msg}</div>`;
    }

    function fmt(n) {
        if (!n && n !== 0) return '—';
        if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
        if (n >= 1_000)     return (n / 1_000).toFixed(1) + 'K';
        return n.toLocaleString();
    }

    function escHtml(str) {
        if (!str) return '';
        return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

});
