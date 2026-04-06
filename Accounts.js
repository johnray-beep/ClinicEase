// ── accounts.js — manage accounts page ───────────────────────────────────────

// ── ROLE FILTER PILLS ─────────────────────────────
function setRoleFilter(role, el) {
    currentRoleFilter = role;
    document.querySelectorAll('#role-filter-bar .appt-tab')
        .forEach(b => b.classList.remove('active'));
    el.classList.add('active');
    const searchVal = document.querySelector('#page-accounts .search-input')?.value || '';
    renderAccounts(searchVal);
}

// ── RENDER ────────────────────────────────────────
function renderAccounts(f = '') {
    const fl = f.toLowerCase();

    const matchText = a => `${a.fname} ${a.lname} ${a.username} ${a.role}`.toLowerCase().includes(fl);
    const matchRole = a => currentRoleFilter === 'all' || a.role.toLowerCase() === currentRoleFilter;

    const rows = accounts.filter(a => matchText(a) && matchRole(a));

    // Update live counts on each pill
    const counts = {
        all:     accounts.filter(matchText).length,
        admin:   accounts.filter(a => matchText(a) && a.role.toLowerCase() === 'admin').length,
        staff:   accounts.filter(a => matchText(a) && a.role.toLowerCase() === 'staff').length,
        patient: accounts.filter(a => matchText(a) && a.role.toLowerCase() === 'patient').length,
    };
    const pillLabels = { all: 'All', admin: '🛡️ Admin', staff: '👨‍⚕️ Staff', patient: '🧑 Patient' };
    Object.entries(counts).forEach(([role, count]) => {
        const btn = document.querySelector(`#role-filter-bar [data-role="${role}"]`);
        if (btn) btn.innerHTML = `${pillLabels[role]} <span class="role-count">${count}</span>`;
    });

    document.getElementById('accounts-tbody').innerHTML = rows.length
        ? rows.map(a => `
            <tr>
                <td><strong>${a.fname} ${a.lname}</strong></td>
                <td>${a.username}</td>
                <td><span class="badge ${a.role === 'Admin' ? 'badge-purple' : a.role === 'Staff' ? 'badge-blue' : 'badge-teal'}">${a.role}</span></td>
                <td><span class="badge ${a.status === 'Active' ? 'badge-green' : 'badge-red'}">${a.status}</span></td>
                <td style="display:flex;gap:6px;">
                    <button class="btn btn-outline btn-sm" onclick="editAccount('${a.docId}')">Edit</button>
                    <button class="btn btn-outline btn-sm" onclick="toggleStatus('${a.docId}')">${a.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                    <button class="btn btn-red btn-sm"     onclick="deleteAccount('${a.docId}')">Delete</button>
                </td>
            </tr>`).join('')
        : '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:20px 0;">No accounts found</td></tr>';
}

function filterAccounts(v) { renderAccounts(v); }

// ── ADD ───────────────────────────────────────────
async function addAccount() {
    const fn  = document.getElementById('acc-fname').value.trim();
    const ln  = document.getElementById('acc-lname').value.trim();
    const un  = document.getElementById('acc-username').value.trim();
    const pw  = document.getElementById('acc-pass').value.trim();
    const cpw = document.getElementById('acc-cpass').value.trim();

    if (!fn || !ln || !un || !pw) { alert('Please fill all required fields including password.'); return; }
    if (pw !== cpw)               { alert('Passwords do not match.'); return; }
    if (accounts.find(a => a.username === un)) { alert('Username already exists.'); return; }

    const { setDoc, doc } = window.firebaseFns;
    try {
        await setDoc(doc(window.db, 'accounts', un), {
            fname: fn, lname: ln, username: un, password: pw,
            role:   document.getElementById('acc-role').value,
            status: document.getElementById('acc-status').value,
        });
        await loadAccounts();
        renderAccounts(); buildContacts(); renderMessages();
        closeModal('modal-account');
        ['acc-fname','acc-lname','acc-username','acc-pass','acc-cpass'].forEach(id => document.getElementById(id).value = '');
        alert(`Account created!\nUsername: ${un}\nPassword: ${pw}`);
    } catch (e) { console.error('Error creating account:', e); alert('Failed to create account. Please try again.'); }
}

// ── EDIT ──────────────────────────────────────────
function editAccount(docId) {
    const a = accounts.find(a => a.docId === docId); if (!a) return;
    document.getElementById('edit-acc-docid').value        = docId;
    document.getElementById('edit-acc-fname').value        = a.fname;
    document.getElementById('edit-acc-lname').value        = a.lname;
    document.getElementById('edit-acc-username').value     = a.username;
    document.getElementById('edit-acc-current-pass').value = a.password;
    document.getElementById('edit-acc-new-pass').value     = '';
    document.getElementById('edit-acc-new-cpass').value    = '';
    document.getElementById('edit-acc-role').value         = a.role;
    document.getElementById('edit-acc-status').value       = a.status;
    openModal('modal-edit-account');
}

async function saveEditAccount() {
    const docId  = document.getElementById('edit-acc-docid').value;
    const fn     = document.getElementById('edit-acc-fname').value.trim();
    const ln     = document.getElementById('edit-acc-lname').value.trim();
    const un     = document.getElementById('edit-acc-username').value.trim();
    const newPw  = document.getElementById('edit-acc-new-pass').value.trim();
    const newCpw = document.getElementById('edit-acc-new-cpass').value.trim();

    if (!fn || !ln || !un) { alert('Please fill in First Name, Last Name, and Username.'); return; }
    if (newPw || newCpw) {
        if (newPw !== newCpw) { alert('New passwords do not match.'); return; }
        if (newPw.length < 6) { alert('Password must be at least 6 characters.'); return; }
    }
    if (accounts.find(a => a.username === un && a.docId !== docId)) { alert('Username already taken by another account.'); return; }

    const { doc, updateDoc } = window.firebaseFns;
    try {
        const updates = {
            fname: fn, lname: ln, username: un,
            role:   document.getElementById('edit-acc-role').value,
            status: document.getElementById('edit-acc-status').value,
        };
        if (newPw) updates.password = newPw;
        await updateDoc(doc(window.db, 'accounts', docId), updates);
        await loadAccounts();
        if (docId === currentAccountId) {
            currentUser = `${fn} ${ln}`;
            document.getElementById('user-name-sb').textContent   = currentUser;
            document.getElementById('user-avatar-sb').textContent = currentUser.substring(0, 2).toUpperCase();
        }
        renderAccounts(); buildContacts(); renderMessages();
        closeModal('modal-edit-account');
        alert('Account updated successfully!');
    } catch (e) { console.error('Error updating account:', e); alert('Failed to update account. Please try again.'); }
}

// ── DELETE ────────────────────────────────────────
async function deleteAccount(docId) {
    if (docId === currentAccountId) { alert('You cannot delete your own account while logged in.'); return; }
    if (!confirm('Delete this account?')) return;
    const { doc, deleteDoc } = window.firebaseFns;
    try {
        await deleteDoc(doc(window.db, 'accounts', docId));
        await loadAccounts(); renderAccounts(); buildContacts(); renderMessages();
    } catch (e) { console.error('Error deleting account:', e); alert('Failed to delete account.'); }
}

// ── TOGGLE STATUS ─────────────────────────────────
async function toggleStatus(docId) {
    if (docId === currentAccountId) { alert('You cannot deactivate your own account.'); return; }
    const a = accounts.find(a => a.docId === docId); if (!a) return;
    const { doc, updateDoc } = window.firebaseFns;
    try {
        await updateDoc(doc(window.db, 'accounts', docId), { status: a.status === 'Active' ? 'Inactive' : 'Active' });
        await loadAccounts(); renderAccounts(); buildContacts(); renderMessages();
    } catch (e) { console.error('Error updating status:', e); alert('Failed to update status.'); }
}

// ── PASSWORD VISIBILITY TOGGLE ────────────────────
function togglePasswordVisibility(fieldId) {
    const field      = document.getElementById(fieldId);
    const isPassword = field.type === 'password';
    field.type       = isPassword ? 'text' : 'password';
    event.target.textContent = isPassword ? '🙈' : '👁️';
}