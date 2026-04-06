// ── auth.js — login, logout, role selection, app init ────────────────────────

// ── ROLE SELECT (login screen) ────────────────────
function selectRole(el) {
    document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
    el.classList.add('active');
    currentRole = el.dataset.role;
}

// ── LOGIN ─────────────────────────────────────────
async function doLogin() {
    const u   = document.getElementById('login-user').value.trim();
    const p   = document.getElementById('login-pass').value.trim();
    const err = document.getElementById('login-error');
    const btn = document.querySelector('.btn-primary');

    if (!u || !p) { err.textContent = 'Please enter username and password.'; err.style.display = 'block'; return; }

    btn.textContent = 'Signing in…'; btn.disabled = true; err.style.display = 'none';

    try {
        await loadAccounts();
        const account = accounts.find(a => a.username === u && a.password === p);

        if (!account) {
            err.textContent = 'Invalid username or password.'; err.style.display = 'block';
            btn.textContent = 'Sign In'; btn.disabled = false; return;
        }
        if (account.status === 'Inactive') {
            err.textContent = 'Your account has been deactivated. Contact your administrator.';
            err.style.display = 'block'; btn.textContent = 'Sign In'; btn.disabled = false; return;
        }
        if (account.role.toLowerCase() !== currentRole) {
            err.textContent = `This account is registered as ${account.role}. Please select the correct role.`;
            err.style.display = 'block'; btn.textContent = 'Sign In'; btn.disabled = false; return;
        }

        currentRole      = account.role.toLowerCase();
        currentUser      = `${account.fname} ${account.lname}`;
        currentAccountId = account.docId;

        btn.textContent = 'Sign In'; btn.disabled = false;
        initApp();
    } catch (e) {
        console.error('Login error:', e);
        const msg = e.code === 'permission-denied'
            ? 'Database access denied. Contact your administrator.'
            : 'Connection error. Please try again.';
        err.textContent = msg;
        err.style.display = 'block';
        btn.textContent = 'Sign In'; btn.disabled = false;
    }
}

// ── LOGOUT ────────────────────────────────────────
function doLogout() {
    if (unsubscribeMessages)     { unsubscribeMessages();      unsubscribeMessages = null;      }
    if (unsubscribeNotifications){ unsubscribeNotifications(); unsubscribeNotifications = null; }
    if (unsubscribeAppointments) { unsubscribeAppointments();  unsubscribeAppointments = null;  }

    currentRole = 'admin'; currentUser = ''; currentAccountId = null;
    contacts = []; accounts = []; activeContact = 0;
    notifications = []; appointments = [];
    currentApptFilter = 'all';
    currentRoleFilter = 'all';

    document.getElementById('app').style.display          = 'none';
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('login-user').value           = '';
    document.getElementById('login-pass').value           = '';
    document.getElementById('login-error').style.display  = 'none';
}

// ── BUILD CONTACTS LIST ───────────────────────────
function buildContacts() {
    const roleFilter = {
        admin:   (a) => a.role.toLowerCase() === 'staff',
        staff:   (a) => ['admin', 'staff', 'patient'].includes(a.role.toLowerCase()),
        patient: (a) => a.role.toLowerCase() === 'staff',
    };
    const filter = roleFilter[currentRole] || (() => false);
    contacts = accounts
        .filter(a => a.docId !== currentAccountId && a.status === 'Active' && filter(a))
        .map((a, i) => ({
            id:      a.docId,
            name:    `${a.fname} ${a.lname}`,
            initial: `${a.fname[0]}${a.lname[0]}`,
            color:   avatarColors[i % avatarColors.length],
            last:    'Click to start chatting…',
        }));
}

// ── INIT APP (after login) ────────────────────────
async function initApp() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app').style.display          = 'block';

    const labels    = { admin: 'Admin Panel',   staff: 'Staff Portal',   patient: 'Patient Portal' };
    const roleNames = { admin: 'Administrator', staff: 'Clinical Staff', patient: 'Patient'        };

    document.getElementById('sidebar-role-label').textContent = labels[currentRole];
    document.getElementById('user-name-sb').textContent       = currentUser;
    document.getElementById('user-role-sb').textContent       = roleNames[currentRole];
    document.getElementById('user-avatar-sb').textContent     = currentUser.substring(0, 2).toUpperCase();

    document.getElementById('sidebar-nav').innerHTML = NAV[currentRole].map(n =>
        `<div class="nav-item${n.page === 'dashboard' ? ' active' : ''}" data-page="${n.page}" onclick="navigate('${n.page}')">
            <span class="icon">${n.icon}</span>${n.label}
         </div>`
    ).join('');

    if (currentRole === 'patient') {
        document.getElementById('add-patient-btn').style.display = 'none';
        document.getElementById('add-appt-btn').style.display    = 'inline-flex';
    } else {
        document.getElementById('add-patient-btn').style.display = 'inline-flex';
        document.getElementById('add-appt-btn').style.display    = 'inline-flex';
    }

    await loadPatientsFromFirestore();
    buildContacts();
    renderDashboard();
    renderAccounts();
    renderPatients();
    renderMessages();
    renderCalendar();
    renderAppointments();
    renderReports('monthly');
    navigate('dashboard');

    if (contacts.length > 0) selectContact(0);

    await seedDefaultNotifications();
    listenNotifications();

    await seedDefaultAppointments();
    listenAppointments();
}

// ── NAVIGATE ──────────────────────────────────────
const pageTitles = {
    dashboard:     'Dashboard',
    accounts:      'Manage Accounts',
    patients:      'Patient Records',
    messages:      'Messages',
    appointments:  'Appointments',
    notifications: 'Notifications',
    reports:       'Reports',
};

function navigate(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const pg = document.getElementById('page-' + page); if (pg) pg.classList.add('active');
    const nv = document.querySelector(`[data-page="${page}"]`); if (nv) nv.classList.add('active');
    document.getElementById('topbar-title').textContent = pageTitles[page] || page;
    if (window.innerWidth <= 768) document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); }

// ── MODAL HELPERS ─────────────────────────────────
function openModal(id) {
    if (id === 'modal-appt') {
        if (currentRole === 'patient') {
            document.getElementById('appt-patient').style.display = 'none';
            const input = document.getElementById('appt-patient-display');
            input.style.display = 'block'; input.value = currentUser;
        } else {
            document.getElementById('appt-patient').style.display = 'block';
            document.getElementById('appt-patient-display').style.display = 'none';
            populatePatientSelect();
        }
    }
    document.getElementById(id).classList.add('open');
}

function closeModal(id) { document.getElementById(id).classList.remove('open'); }

window.onclick = e => {
    if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('open');
};