// ── firebase-helpers.js — Firestore seeding, loaders, listeners ──────────────

// ── STARTUP HOOK ──────────────────────────────────
window.addEventListener('load', () => {
    if (!window.db || !window.firebaseFns) {
        console.error('Firebase not initialized.');
        return;
    }
    seedDefaultAccounts();
    migrateOldMessages();
});

// ── ACCOUNTS ──────────────────────────────────────
async function seedDefaultAccounts() {
    const { collection, getDocs, setDoc, doc } = window.firebaseFns;
    try {
        const snapshot = await getDocs(collection(window.db, 'accounts'));
        if (snapshot.empty) {
            for (const acc of DEFAULT_ACCOUNTS)
                await setDoc(doc(window.db, 'accounts', acc.username), acc);
            console.log('Default accounts seeded.');
        }
    } catch (e) { console.error('Error seeding accounts:', e); }
}

async function loadAccounts() {
    const { collection, getDocs } = window.firebaseFns;
    const snapshot = await getDocs(collection(window.db, 'accounts'));
    accounts = snapshot.docs.map(d => ({ docId: d.id, ...d.data() }));
}

// ── PATIENTS ──────────────────────────────────────
async function savePatientToFirestore(patient) {
    const { collection, addDoc, serverTimestamp } = window.firebaseFns;
    try {
        const docRef = await addDoc(collection(window.db, 'patients'), {
            ...patient,
            timestamp: serverTimestamp(),
        });
        return docRef.id;
    } catch (e) { console.error('Error saving patient:', e); return null; }
}

async function loadPatientsFromFirestore() {
    const { collection, getDocs } = window.firebaseFns;
    try {
        const snapshot = await getDocs(collection(window.db, 'patients'));
        patients = snapshot.docs.map(d => ({ docId: d.id, ...d.data() }));
        renderPatients();
    } catch (e) { console.error('Error loading patients:', e); }
}

async function updatePatientInFirestore(docId, updates) {
    const { doc, updateDoc } = window.firebaseFns;
    try {
        await updateDoc(doc(window.db, 'patients', docId), updates);
    } catch (e) { console.error('Error updating patient:', e); }
}

// ── APPOINTMENTS ──────────────────────────────────
async function seedDefaultAppointments() {
    const { collection, getDocs, addDoc, serverTimestamp } = window.firebaseFns;
    try {
        const snapshot = await getDocs(collection(window.db, 'appointments'));
        if (!snapshot.empty) return;
        const defaults = [
            { patient: 'Carl Yu', date: '2026-04-01', time: '09:00', notes: 'Follow-up checkup',      status: 'Confirmed',   patientAccountId: 'carl_patient' },
            { patient: 'Carl Yu', date: '2026-04-01', time: '10:30', notes: 'Respiratory evaluation', status: 'Pending',     patientAccountId: 'carl_patient' },
            { patient: 'Carl Yu', date: '2026-04-03', time: '14:00', notes: 'General consultation',   status: 'Confirmed',   patientAccountId: 'carl_patient' },
            { patient: 'Carl Yu', date: '2026-04-05', time: '08:30', notes: 'Blood sugar monitoring', status: 'Rescheduled', patientAccountId: 'carl_patient' },
            { patient: 'Carl Yu', date: '2026-03-10', time: '10:00', notes: 'Initial consultation',   status: 'Confirmed',   patientAccountId: 'carl_patient' },
            { patient: 'Carl Yu', date: '2026-03-20', time: '09:30', notes: 'Asthma follow-up',       status: 'Denied',      patientAccountId: 'carl_patient' },
        ];
        for (const appt of defaults) {
            await addDoc(collection(window.db, 'appointments'), { ...appt, timestamp: serverTimestamp() });
            await new Promise(r => setTimeout(r, 80));
        }
        console.log('Default appointments seeded.');
    } catch (e) { console.error('Error seeding appointments:', e); }
}

function listenAppointments() {
    const { collection, query, orderBy, onSnapshot } = window.firebaseFns;
    if (unsubscribeAppointments) { unsubscribeAppointments(); unsubscribeAppointments = null; }
    const q = query(collection(window.db, 'appointments'), orderBy('timestamp', 'desc'));
    unsubscribeAppointments = onSnapshot(q, (snapshot) => {
        appointments = snapshot.docs.map(d => ({ docId: d.id, ...d.data() }));
        renderAppointments();
        renderCalendar();
        renderDashboard();
    }, err => console.error('Appointments listener error:', err));
}

// ── NOTIFICATIONS ─────────────────────────────────
async function saveNotification(data) {
    const { collection, addDoc, serverTimestamp } = window.firebaseFns;
    try {
        return await addDoc(collection(window.db, 'notifications'), {
            icon:        data.icon        || '🔔',
            color:       data.color       || '#e5e7eb',
            title:       data.title       || '',
            body:        data.body        || '',
            target:      data.target      || 'admin-staff',
            page:        data.page        || 'dashboard',
            patientName: data.patientName || null,
            read:        false,
            timestamp:   serverTimestamp(),
        });
    } catch (e) { console.error('Error saving notification:', e); return null; }
}

async function seedDefaultNotifications() {
    const { collection, getDocs } = window.firebaseFns;
    try {
        const snapshot = await getDocs(collection(window.db, 'notifications'));
        if (!snapshot.empty) return;
        const defaults = [
            { icon: '📅', color: '#d1fae5', title: 'Appointment Reminder',    body: 'Maria Santos has an appointment today at 9:00 AM.',          target: 'admin-staff', page: 'appointments' },
            { icon: '🔄', color: '#fef3c7', title: 'Appointment Rescheduled', body: 'Pedro Garcia rescheduled to April 5, 2026 at 8:30 AM.',       target: 'admin-staff', page: 'appointments' },
            { icon: '👤', color: '#dbeafe', title: 'New Patient Registered',  body: 'Ana Cruz has been added to the system.',                      target: 'admin-staff', page: 'patients'      },
            { icon: '✅', color: '#d1fae5', title: 'Appointment Confirmed',   body: 'Jose Reyes confirmed his appointment for today at 10:30 AM.', target: 'admin-staff', page: 'appointments' },
            { icon: '📋', color: '#ede9fe', title: 'Report Ready',            body: 'Monthly report for March 2026 is now available.',             target: 'admin-staff', page: 'reports'       },
        ];
        for (let i = defaults.length - 1; i >= 0; i--) {
            await saveNotification(defaults[i]);
            await new Promise(r => setTimeout(r, 100));
        }
        console.log('Default notifications seeded.');
    } catch (e) { console.error('Error seeding notifications:', e); }
}

function listenNotifications() {
    const { collection, query, orderBy, onSnapshot } = window.firebaseFns;
    if (unsubscribeNotifications) { unsubscribeNotifications(); unsubscribeNotifications = null; }
    const q = query(collection(window.db, 'notifications'), orderBy('timestamp', 'desc'));
    unsubscribeNotifications = onSnapshot(q, (snapshot) => {
        notifications = snapshot.docs.map(d => ({ docId: d.id, ...d.data(), time: formatTimeAgo(d.data().timestamp) }));
        renderNotifications();
        renderDashboard();
        updateNotifDot();
    }, err => console.error('Notifications listener error:', err));
}

async function markNotificationRead(docId) {
    const { doc, updateDoc } = window.firebaseFns;
    try { await updateDoc(doc(window.db, 'notifications', docId), { read: true }); }
    catch (e) { console.error('Error marking notification read:', e); }
}

async function markAllNotificationsRead() {
    const { doc, updateDoc } = window.firebaseFns;
    const unread = notifications.filter(n => !n.read && isVisibleNotif(n));
    try { await Promise.all(unread.map(n => updateDoc(doc(window.db, 'notifications', n.docId), { read: true }))); }
    catch (e) { console.error('Error marking all notifications read:', e); }
}

// ── MESSAGES MIGRATION ────────────────────────────
async function migrateOldMessages() {
    const { collection, getDocs, doc, updateDoc, serverTimestamp } = window.firebaseFns;
    try {
        const snapshot = await getDocs(collection(window.db, 'messages'));
        let migratedCount = 0;
        for (const docSnap of snapshot.docs) {
            const m = docSnap.data();
            if (m.chatID) continue;
            const su = NUMERIC_ID_TO_USERNAME[m.senderId];
            const ru = NUMERIC_ID_TO_USERNAME[m.receiverId];
            if (!su || !ru) { console.warn('Could not migrate message:', docSnap.id, m); continue; }
            const chatID = [su, ru].sort().join('_');
            const update = { chatID };
            if (!m.timestamp && m.time) update.timestamp = m.time;
            else if (!m.timestamp)      update.timestamp = serverTimestamp();
            await updateDoc(doc(window.db, 'messages', docSnap.id), update);
            migratedCount++;
        }
        if (migratedCount > 0) console.log(`✅ Migrated ${migratedCount} old messages.`);
    } catch (e) { console.error('Migration error:', e); }
}

// ── HELPERS ───────────────────────────────────────
function formatTimeAgo(timestamp) {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const diff = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diff < 60)     return 'Just now';
    if (diff < 3600)   return `${Math.floor(diff / 60)} minute${Math.floor(diff / 60) > 1 ? 's' : ''} ago`;
    if (diff < 86400)  return `${Math.floor(diff / 3600)} hour${Math.floor(diff / 3600) > 1 ? 's' : ''} ago`;
    if (diff < 172800) return 'Yesterday';
    if (diff < 604800) return `${Math.floor(diff / 86400)} days ago`;
    return date.toLocaleDateString();
}

function isVisibleNotif(n) {
    if (!n.target) return true;
    if (currentRole === 'admin' || currentRole === 'staff') return n.target === 'admin-staff';
    if (currentRole === 'patient') return n.target === 'patient' && n.patientName === currentUser;
    return false;
}