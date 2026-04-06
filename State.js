// ── state.js — shared state & constants ──────────────────────────────────────

// ── AUTH / SESSION ────────────────────────────────
let currentRole      = 'admin';
let currentUser      = '';
let currentAccountId = null;

// ── DATA COLLECTIONS ──────────────────────────────
let accounts      = [];
let appointments  = [];
let contacts      = [];
let notifications = [];

let patients = [
    { id: 1, fname: 'Maria',  lname: 'Santos', dob: '1990-03-12', gender: 'Female', contact: '09171234567', address: 'Quezon City, NCR', history: 'Hypertension, Metformin 500mg',  lastVisit: '2026-03-15' },
    { id: 2, fname: 'Jose',   lname: 'Reyes',  dob: '1985-07-22', gender: 'Male',   contact: '09289876543', address: 'Manila, NCR',       history: 'Asthma, Salbutamol inhaler',    lastVisit: '2026-03-20' },
    { id: 3, fname: 'Ana',    lname: 'Cruz',   dob: '2000-11-05', gender: 'Female', contact: '09351112233', address: 'Caloocan, NCR',     history: 'No known allergies',            lastVisit: '2026-02-28' },
    { id: 4, fname: 'Pedro',  lname: 'Garcia', dob: '1978-01-30', gender: 'Male',   contact: '09451234567', address: 'Pasig, NCR',        history: 'Diabetes Type 2',               lastVisit: '2026-03-10' },
];

// ── FIRESTORE LISTENERS ───────────────────────────
let unsubscribeMessages      = null;
let unsubscribeNotifications = null;
let unsubscribeAppointments  = null;

// ── FILTER STATE ──────────────────────────────────
let currentApptFilter = 'all';
let currentRoleFilter = 'all';
let activeContact     = 0;

// ── REPORT DATA ───────────────────────────────────
const reportData = {
    monthly: [{ l: 'Oct', v: 34 }, { l: 'Nov', v: 41 }, { l: 'Dec', v: 28 }, { l: 'Jan', v: 52 }, { l: 'Feb', v: 47 }, { l: 'Mar', v: 63 }],
    weekly:  [{ l: 'W1',  v: 12 }, { l: 'W2',  v: 18 }, { l: 'W3',  v: 15 }, { l: 'W4',  v: 22 }, { l: 'W5',  v: 17 }, { l: 'W6',  v: 26 }],
};

// ── CONSTANTS ─────────────────────────────────────
const avatarColors = ['av-teal', 'av-blue', 'av-purple'];

const NAV = {
    admin: [
        { icon: '🏠', label: 'Dashboard',       page: 'dashboard'     },
        { icon: '👥', label: 'Manage Accounts', page: 'accounts'      },
        { icon: '🗂️', label: 'Patient Records', page: 'patients'      },
        { icon: '💬', label: 'Messages',        page: 'messages'      },
        { icon: '📅', label: 'Appointments',    page: 'appointments'  },
        { icon: '🔔', label: 'Notifications',   page: 'notifications' },
        { icon: '📊', label: 'Reports',         page: 'reports'       },
    ],
    staff: [
        { icon: '🏠', label: 'Dashboard',       page: 'dashboard'     },
        { icon: '🗂️', label: 'Patient Records', page: 'patients'      },
        { icon: '💬', label: 'Messages',        page: 'messages'      },
        { icon: '📅', label: 'Appointments',    page: 'appointments'  },
        { icon: '🔔', label: 'Notifications',   page: 'notifications' },
        { icon: '📊', label: 'Reports',         page: 'reports'       },
    ],
    patient: [
        { icon: '🏠', label: 'Dashboard',       page: 'dashboard'     },
        { icon: '💬', label: 'Messages',        page: 'messages'      },
        { icon: '📅', label: 'My Appointments', page: 'appointments'  },
        { icon: '🔔', label: 'Notifications',   page: 'notifications' },
    ],
};

const NUMERIC_ID_TO_USERNAME = {
    1: 'jerome_admin',
    2: 'jamilla_staff',
    3: 'carl_patient',
    4: 'anton_staff',
};

const DEFAULT_ACCOUNTS = [
    { fname: 'Jerome',  lname: 'Armandico', username: 'jerome_admin',  password: 'admin123',   role: 'Admin',   status: 'Active'   },
    { fname: 'Jamilla', lname: 'Mejia',     username: 'jamilla_staff', password: 'staff123',   role: 'Staff',   status: 'Active'   },
    { fname: 'Carl',    lname: 'Yu',        username: 'carl_patient',  password: 'patient123', role: 'Patient', status: 'Active'   },
    { fname: 'Anton',   lname: 'Payumo',    username: 'anton_staff',   password: 'staff456',   role: 'Staff',   status: 'Inactive' },
];