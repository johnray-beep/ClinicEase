// ── notifications.js — notifications page ────────────────────────────────────

// ── RENDER ────────────────────────────────────────
function renderNotifications() {
    const visibleNotifs = notifications.filter(n => isVisibleNotif(n));
    document.getElementById('notif-list').innerHTML = visibleNotifs.length
        ? visibleNotifs.map(n => `
            <div class="notif-item ${n.read ? '' : 'notif-unread'}"
                 onclick="markRead('${n.docId}')"
                 style="cursor:pointer;"
                 title="Click to view ${n.page || 'dashboard'}">
                <div class="notif-icon-wrap" style="background:${n.color || '#eee'}">${n.icon}</div>
                <div style="flex:1;">
                    <div class="notif-title">${n.title}</div>
                    <div class="notif-body">${n.body}</div>
                    <div class="notif-time">
                        ${n.time}
                        ${n.page ? `· <span style="color:var(--teal);font-size:11px;">View ${n.page}</span>` : ''}
                    </div>
                </div>
            </div>`).join('')
        : '<p style="color:var(--muted);font-size:14px;padding:12px 0;">No notifications.</p>';
}

// ── MARK READ ─────────────────────────────────────
async function markRead(docId) {
    const n = notifications.find(x => x.docId === docId); if (!n) return;
    if (!n.read) await markNotificationRead(docId);
    if (n.page)  navigate(n.page);
}

async function markAllRead() { await markAllNotificationsRead(); }

// ── NOTIFICATION DOT (topbar bell) ───────────────
function updateNotifDot() {
    const hasUnread = notifications.some(n => !n.read && isVisibleNotif(n));
    document.getElementById('notif-dot').style.display = hasUnread ? 'block' : 'none';
}