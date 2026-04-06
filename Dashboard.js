// ── dashboard.js — dashboard page ────────────────────────────────────────────

function renderDashboard() {
    const today         = new Date().toISOString().split('T')[0];
    const visibleUnread = notifications.filter(n => !n.read && isVisibleNotif(n)).length;

    const todayAppts = currentRole === 'patient'
        ? appointments.filter(a => a.date === today && a.patientAccountId === currentAccountId)
        : appointments.filter(a => a.date === today);

    const sc = {
        admin: [
            { icon: '👥', color: '#dbeafe', label: 'Total Accounts',       val: accounts.length       },
            { icon: '🗂️', color: '#d1fae5', label: 'Total Patients',       val: patients.length       },
            { icon: '📅', color: '#fef3c7', label: "Today's Appointments", val: todayAppts.length     },
            { icon: '🔔', color: '#ede9fe', label: 'Unread Notifications', val: visibleUnread         },
        ],
        staff: [
            { icon: '🗂️', color: '#d1fae5', label: 'Total Patients',       val: patients.length       },
            { icon: '📅', color: '#fef3c7', label: "Today's Appointments", val: todayAppts.length     },
            { icon: '🔔', color: '#ede9fe', label: 'Unread Notifications', val: visibleUnread         },
        ],
        patient: [
            { icon: '📅', color: '#fef3c7', label: 'My Appointments', val: appointments.filter(a => a.patientAccountId === currentAccountId).length },
            { icon: '🔔', color: '#ede9fe', label: 'Notifications',   val: notifications.filter(n => isVisibleNotif(n)).length                      },
        ],
    };

    document.getElementById('stats-grid').innerHTML = sc[currentRole].map(s => `
        <div class="stat-card">
            <div class="stat-icon" style="background:${s.color}">${s.icon}</div>
            <div><div class="stat-val">${s.val}</div><div class="stat-lbl">${s.label}</div></div>
        </div>`).join('');

    const badgeClass = s =>
        s === 'Confirmed' ? 'badge-green' :
        s === 'Pending'   ? 'badge-amber' :
        s === 'Denied'    ? 'badge-red'   : 'badge-blue';

    document.getElementById('dash-appts').innerHTML = todayAppts.length
        ? todayAppts.map(a => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border);">
                <div>
                    <div style="font-size:13.5px;font-weight:600">${a.patient}</div>
                    <div style="font-size:12px;color:var(--muted)">${a.time} · ${a.notes || '—'}</div>
                </div>
                <span class="badge ${badgeClass(a.status)}">${a.status}</span>
            </div>`).join('')
        : '<p style="color:var(--muted);font-size:14px">No appointments today.</p>';

    const dashNotifs = notifications.filter(n => isVisibleNotif(n)).slice(0, 3);
    document.getElementById('dash-notifs').innerHTML = dashNotifs.length
        ? dashNotifs.map(n => `
            <div class="notif-item ${n.read ? '' : 'notif-unread'}" onclick="markRead('${n.docId}')" style="cursor:pointer;">
                <div class="notif-icon-wrap" style="background:${n.color}">${n.icon}</div>
                <div>
                    <div class="notif-title">${n.title}</div>
                    <div class="notif-body">${n.body}</div>
                    <div class="notif-time">${n.time}</div>
                </div>
            </div>`).join('')
        : '<p style="color:var(--muted);font-size:14px">No notifications.</p>';
}