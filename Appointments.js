// ── appointments.js — appointments page ──────────────────────────────────────

// ── CALENDAR ──────────────────────────────────────
let calDate = new Date(2026, 3, 1);

function renderCalendar() {
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    document.getElementById('cal-month-label').textContent = `${months[calDate.getMonth()]} ${calDate.getFullYear()}`;

    const days  = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const first = new Date(calDate.getFullYear(), calDate.getMonth(), 1);
    const last  = new Date(calDate.getFullYear(), calDate.getMonth() + 1, 0);
    const today = new Date();

    const relevantAppts = currentRole === 'patient'
        ? appointments.filter(a => a.patientAccountId === currentAccountId)
        : appointments;
    const apptDates = new Set(relevantAppts.map(a => a.date));

    let h = days.map(d => `<div class="cal-day-label">${d}</div>`).join('');
    for (let i = 0; i < first.getDay(); i++) h += `<div class="cal-day other-month"></div>`;
    for (let d = 1; d <= last.getDate(); d++) {
        const ds = `${calDate.getFullYear()}-${String(calDate.getMonth()+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        const iT = today.getDate() === d && today.getMonth() === calDate.getMonth() && today.getFullYear() === calDate.getFullYear();
        h += `<div class="cal-day ${iT ? 'today' : ''}">${d}${apptDates.has(ds) ? '<div class="cal-appt-dot"></div>' : ''}</div>`;
    }
    document.getElementById('cal-grid').innerHTML = h;
}

function calNav(dir) {
    calDate = new Date(calDate.getFullYear(), calDate.getMonth() + dir, 1);
    renderCalendar();
}

// ── STATUS FILTER TABS ────────────────────────────
function filterAppts(status) {
    currentApptFilter = status;
    document.querySelectorAll('.appt-tab').forEach(btn =>
        btn.classList.toggle('active', btn.dataset.status === status)
    );
    renderAppointments();
}

// ── RENDER APPOINTMENT LIST ───────────────────────
function renderAppointments() {
    const badgeClass = s =>
        s === 'Confirmed'   ? 'badge-green' :
        s === 'Pending'     ? 'badge-amber' :
        s === 'Denied'      ? 'badge-red'   : 'badge-blue';

    let rows = currentRole === 'patient'
        ? appointments.filter(a => a.patientAccountId === currentAccountId)
        : [...appointments];

    if (currentApptFilter !== 'all') rows = rows.filter(a => a.status === currentApptFilter);

    document.getElementById('appts-tbody').innerHTML = rows.length
        ? rows.map(a => `
            <tr>
                <td><strong>${a.patient}</strong></td>
                <td>${a.date}</td>
                <td>${a.time}</td>
                <td style="max-width:140px;font-size:12px;color:var(--muted)">${a.notes || '—'}</td>
                <td><span class="badge ${badgeClass(a.status)}">${a.status}</span></td>
                <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        ${currentRole !== 'patient' ? `
                            ${a.status === 'Pending' ? `
                                <button class="btn btn-teal btn-sm" onclick="confirmAppt('${a.docId}')">Confirm</button>
                                <button class="btn btn-red btn-sm"  onclick="denyAppt('${a.docId}')">Deny</button>
                            ` : ''}
                            <button class="btn btn-outline btn-sm" onclick="openReschedule('${a.docId}')">Reschedule</button>
                            <button class="btn btn-red btn-sm"     onclick="deleteAppt('${a.docId}')">Cancel</button>
                        ` : `
                            <span style="color:var(--muted);font-size:12px;">
                                ${a.status === 'Pending'     ? '⏳ Waiting for approval' :
                                  a.status === 'Confirmed'   ? '✅ Approved'             :
                                  a.status === 'Denied'      ? '❌ Denied'               : '🔄 Rescheduled'}
                            </span>
                        `}
                    </div>
                </td>
            </tr>`).join('')
        : `<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:24px;">
               No ${currentApptFilter === 'all' ? '' : currentApptFilter.toLowerCase()} appointments found.
           </td></tr>`;
}

// ── ADD APPOINTMENT ───────────────────────────────
function populatePatientSelect() {
    const patientAccounts = accounts.filter(a => a.role.toLowerCase() === 'patient' && a.status === 'Active');
    document.getElementById('appt-patient').innerHTML = patientAccounts.length
        ? patientAccounts.map(a =>
            `<option value="${a.fname} ${a.lname}" data-id="${a.docId}">${a.fname} ${a.lname}</option>`
          ).join('')
        : '<option disabled>No active patients found</option>';
}

async function addAppointment() {
    let patient, patientAccountId;

    if (currentRole === 'patient') {
        patient          = currentUser;
        patientAccountId = currentAccountId;
    } else {
        const select         = document.getElementById('appt-patient');
        const selectedOption = select.options[select.selectedIndex];
        patient              = selectedOption.value;
        patientAccountId     = selectedOption.dataset.id;
    }

    const date  = document.getElementById('appt-date').value;
    const time  = document.getElementById('appt-time').value;
    const notes = document.getElementById('appt-notes').value;

    if (!patient || !date || !time) { alert('Please fill all fields.'); return; }

    const { collection, addDoc, serverTimestamp } = window.firebaseFns;
    try {
        await addDoc(collection(window.db, 'appointments'), {
            patient, date, time, notes,
            status:           'Pending',
            patientAccountId,
            timestamp:        serverTimestamp(),
        });
        await saveNotification({ icon: '📅', color: '#fef3c7', title: 'New Appointment Request',  body: `${patient} requested an appointment on ${date} at ${time}.`,  target: 'admin-staff', page: 'appointments' });
        await saveNotification({ icon: '📌', color: '#d1fae5', title: 'Appointment Request Sent', body: `Your request for ${date} at ${time} is pending approval.`,     target: 'patient', patientName: patient, page: 'appointments' });
        closeModal('modal-appt');
        ['appt-date','appt-time','appt-notes'].forEach(id => document.getElementById(id).value = '');
        alert('Appointment request submitted!');
    } catch (e) { console.error('Error adding appointment:', e); alert('Failed to submit appointment.'); }
}

// ── DELETE ────────────────────────────────────────
async function deleteAppt(docId) {
    if (!confirm('Cancel this appointment?')) return;
    const { doc, deleteDoc } = window.firebaseFns;
    try { await deleteDoc(doc(window.db, 'appointments', docId)); }
    catch (e) { console.error('Error cancelling appointment:', e); alert('Failed to cancel appointment.'); }
}

// ── RESCHEDULE ────────────────────────────────────
function openReschedule(docId) {
    const a = appointments.find(x => x.docId === docId); if (!a) return;
    document.getElementById('reschedule-docid').value = docId;
    document.getElementById('reschedule-date').value  = a.date;
    document.getElementById('reschedule-time').value  = a.time;
    openModal('modal-reschedule');
}

async function saveReschedule() {
    const docId = document.getElementById('reschedule-docid').value;
    const nd    = document.getElementById('reschedule-date').value;
    const nt    = document.getElementById('reschedule-time').value;
    if (!nd || !nt) { alert('Please fill in both date and time.'); return; }
    const { doc, updateDoc } = window.firebaseFns;
    try {
        await updateDoc(doc(window.db, 'appointments', docId), { date: nd, time: nt, status: 'Rescheduled' });
        const a = appointments.find(x => x.docId === docId);
        if (a) await saveNotification({ icon: '🔄', color: '#fef3c7', title: 'Appointment Rescheduled', body: `Your appointment has been rescheduled to ${nd} at ${nt}.`, target: 'patient', patientName: a.patient, page: 'appointments' });
        closeModal('modal-reschedule');
    } catch (e) { console.error('Error rescheduling:', e); alert('Failed to reschedule appointment.'); }
}

// ── CONFIRM / DENY ────────────────────────────────
async function confirmAppt(docId) {
    const a = appointments.find(x => x.docId === docId); if (!a) return;
    const { doc, updateDoc } = window.firebaseFns;
    try {
        await updateDoc(doc(window.db, 'appointments', docId), { status: 'Confirmed' });
        await saveNotification({ icon: '✅', color: '#d1fae5', title: 'Appointment Confirmed', body: `Your appointment on ${a.date} at ${a.time} has been confirmed.`, target: 'patient', patientName: a.patient, page: 'appointments' });
    } catch (e) { console.error('Error confirming:', e); alert('Failed to confirm appointment.'); }
}

async function denyAppt(docId) {
    const a = appointments.find(x => x.docId === docId); if (!a) return;
    const { doc, updateDoc } = window.firebaseFns;
    try {
        await updateDoc(doc(window.db, 'appointments', docId), { status: 'Denied' });
        await saveNotification({ icon: '❌', color: '#fee2e2', title: 'Appointment Denied', body: `Your appointment on ${a.date} at ${a.time} was denied.`, target: 'patient', patientName: a.patient, page: 'appointments' });
    } catch (e) { console.error('Error denying:', e); alert('Failed to deny appointment.'); }
}