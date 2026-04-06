// ── patients.js — patient records page ───────────────────────────────────────

// ── HELPERS ───────────────────────────────────────
function calcAge(dob) {
    const d = new Date(dob), n = new Date();
    let age = n.getFullYear() - d.getFullYear();
    if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) age--;
    return age;
}

// ── RENDER ────────────────────────────────────────
function renderPatients(f = '') {
    const fl   = f.toLowerCase();
    const rows = patients.filter(p => `${p.fname} ${p.lname} ${p.contact}`.toLowerCase().includes(fl));
    document.getElementById('patients-tbody').innerHTML = rows.map(p => `
        <tr>
            <td>
                <div style="display:flex;align-items:center;gap:10px;">
                    <div class="user-avatar" style="width:32px;height:32px;font-size:12px;">${p.fname[0]}${p.lname[0]}</div>
                    <strong>${p.fname} ${p.lname}</strong>
                </div>
            </td>
            <td>${calcAge(p.dob)}</td>
            <td>${p.gender}</td>
            <td>${p.contact}</td>
            <td>${p.lastVisit}</td>
            <td>
                <div style="display:flex;gap:6px;">
                    <button class="btn btn-outline btn-sm" onclick="viewPatient(${p.id})">View</button>
                    ${currentRole !== 'patient' ? `<button class="btn btn-teal btn-sm" onclick="editPatient(${p.id})">Edit</button>` : ''}
                    ${currentRole !== 'patient' ? `<button class="btn btn-red btn-sm" onclick="deletePatient(${p.id})">Delete</button>` : ''}
                </div>
            </td>
        </tr>`).join('')
        || '<tr><td colspan="6" style="text-align:center;color:var(--muted)">No patients found</td></tr>';
}

function filterPatients(v) { renderPatients(v); }

// ── ADD ───────────────────────────────────────────
async function addPatient() {
    const fn      = document.getElementById('pt-fname').value.trim();
    const ln      = document.getElementById('pt-lname').value.trim();
    const dob     = document.getElementById('pt-dob').value;
    const contact = document.getElementById('pt-contact').value.trim();

    if (!fn || !ln)              { alert('Please fill required fields.'); return; }
    if (!dob)                    { alert('Please enter date of birth.'); return; }
    if (contact.length !== 11)   { alert('Phone number must be exactly 11 digits.'); return; }

    const newPatient = {
        id:        Date.now(),
        fname:     fn,
        lname:     ln,
        dob,
        gender:    document.getElementById('pt-gender').value,
        contact,
        address:   document.getElementById('pt-address').value,
        history:   document.getElementById('pt-history').value,
        lastVisit: new Date().toISOString().split('T')[0],
    };

    const docId = await savePatientToFirestore(newPatient);
    if (docId) {
        newPatient.docId = docId;
        patients.push(newPatient);
        renderPatients();
        closeModal('modal-patient');
        ['pt-fname','pt-lname','pt-dob','pt-contact','pt-address','pt-history'].forEach(id => document.getElementById(id).value = '');
    }
}

// ── EDIT ─────────────────────────────────────────
function editPatient(id) {
    const p = patients.find(x => x.id === id); if (!p) return;
    document.getElementById('edit-pt-id').value      = p.id;
    document.getElementById('edit-pt-fname').value   = p.fname;
    document.getElementById('edit-pt-lname').value   = p.lname;
    document.getElementById('edit-pt-dob').value     = p.dob;
    document.getElementById('edit-pt-gender').value  = p.gender;
    document.getElementById('edit-pt-contact').value = p.contact;
    document.getElementById('edit-pt-address').value = p.address  || '';
    document.getElementById('edit-pt-history').value = p.history  || '';
    openModal('modal-edit-patient');
}

async function saveEditPatient() {
    const id      = Number(document.getElementById('edit-pt-id').value);
    const fn      = document.getElementById('edit-pt-fname').value.trim();
    const ln      = document.getElementById('edit-pt-lname').value.trim();
    const dob     = document.getElementById('edit-pt-dob').value;
    const contact = document.getElementById('edit-pt-contact').value.trim();

    if (!fn || !ln)            { alert('Please fill required fields.'); return; }
    if (!dob)                  { alert('Please enter date of birth.'); return; }
    if (contact.length !== 11) { alert('Phone number must be exactly 11 digits.'); return; }

    const idx = patients.findIndex(x => x.id === id); if (idx === -1) return;

    const updates = {
        fname:   fn,
        lname:   ln,
        dob,
        gender:  document.getElementById('edit-pt-gender').value,
        contact,
        address: document.getElementById('edit-pt-address').value,
        history: document.getElementById('edit-pt-history').value,
    };

    await updatePatientInFirestore(patients[idx].docId, updates);
    patients[idx] = { ...patients[idx], ...updates };
    renderPatients();
    closeModal('modal-edit-patient');
}

// ── DELETE ────────────────────────────────────────
function deletePatient(id) {
    if (!confirm('Delete patient record?')) return;
    patients = patients.filter(p => p.id !== id);
    renderPatients();
}

// ── VIEW DETAIL ───────────────────────────────────
function viewPatient(id) {
    const p = patients.find(x => x.id === id); if (!p) return;
    document.getElementById('pt-detail-name').textContent = `${p.fname} ${p.lname}`;
    document.getElementById('pt-detail-body').innerHTML = `
        <div class="detail-grid" style="margin-bottom:16px;">
            <div class="detail-item"><div class="dl">Full Name</div><div class="dv">${p.fname} ${p.lname}</div></div>
            <div class="detail-item"><div class="dl">Age</div><div class="dv">${calcAge(p.dob)} years old</div></div>
            <div class="detail-item"><div class="dl">Date of Birth</div><div class="dv">${p.dob}</div></div>
            <div class="detail-item"><div class="dl">Gender</div><div class="dv">${p.gender}</div></div>
            <div class="detail-item"><div class="dl">Contact</div><div class="dv">${p.contact}</div></div>
            <div class="detail-item"><div class="dl">Last Visit</div><div class="dv">${p.lastVisit}</div></div>
        </div>
        <div class="detail-item" style="margin-bottom:10px;">
            <div class="dl">Address</div><div class="dv">${p.address || '—'}</div>
        </div>
        <div class="detail-item">
            <div class="dl">Medical History / Notes</div>
            <div class="dv" style="margin-top:6px;background:var(--bg);padding:12px;border-radius:8px;font-size:13px;line-height:1.6;">${p.history || 'None recorded.'}</div>
        </div>`;
    openModal('modal-patient-detail');
}

// ── EXPORT ────────────────────────────────────────
function exportPatientsAsJSON() {
    const blob = new Blob([JSON.stringify(patients, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = `patients_${new Date().toISOString().split('T')[0]}.json`;
    link.click(); URL.revokeObjectURL(url);
}

function exportPatientsAsCSV() {
    const headers = ['ID','First Name','Last Name','DOB','Gender','Contact','Address','Medical History','Last Visit'];
    const rows    = patients.map(p => [p.id, p.fname, p.lname, p.dob, p.gender, p.contact, p.address, p.history, p.lastVisit]);
    let csv = headers.join(',') + '\n';
    rows.forEach(row => csv += row.map(cell => `"${cell}"`).join(',') + '\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = `patients_${new Date().toISOString().split('T')[0]}.csv`;
    link.click(); URL.revokeObjectURL(url);
}

// ── IMPORT ────────────────────────────────────────
function importPatientsFromFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const content = e.target.result;
            let importedData = [];
            if      (file.name.endsWith('.json')) importedData = JSON.parse(content);
            else if (file.name.endsWith('.csv'))  importedData = parseCSV(content);
            else { alert('Unsupported file format. Use JSON or CSV.'); return; }
            if (!Array.isArray(importedData)) { alert('Invalid format: expected array of patient records.'); return; }

            let addedCount = 0;
            for (const p of importedData) {
                const newPatient = {
                    id:        Date.now() + Math.random(),
                    fname:     p.fname     || p['First Name']      || '',
                    lname:     p.lname     || p['Last Name']       || '',
                    dob:       p.dob       || p['DOB']             || '2000-01-01',
                    gender:    p.gender    || p['Gender']          || 'Not specified',
                    contact:   p.contact   || p['Contact']         || '',
                    address:   p.address   || p['Address']         || '',
                    history:   p.history   || p['Medical History'] || '',
                    lastVisit: p.lastVisit || p['Last Visit']      || new Date().toISOString().split('T')[0],
                };
                const docId = await savePatientToFirestore(newPatient);
                if (docId) { newPatient.docId = docId; patients.push(newPatient); addedCount++; }
            }
            renderPatients();
            alert(`Successfully imported ${addedCount} patient(s).`);
        } catch (error) {
            console.error('Import error:', error);
            alert('Error importing file: ' + error.message);
        }
    };
    reader.readAsText(file);
}

function parseCSV(csv) {
    const lines   = csv.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
    const data    = [];
    for (let i = 1; i < lines.length; i++) {
        const obj  = {};
        const cols = lines[i].split(',');
        headers.forEach((h, j) => { obj[h] = cols[j]?.replace(/"/g, '').trim() || ''; });
        data.push(obj);
    }
    return data;
}

// ── FORM VALIDATION ───────────────────────────────
function validateDOB() {
    const dobInput  = document.getElementById('pt-dob');
    const errorMsg  = document.getElementById('dob-error');
    const dob       = new Date(dobInput.value);
    const today     = new Date();
    let age         = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age--;
    if (age > 120) { errorMsg.style.display = 'block'; dobInput.value = ''; }
    else           { errorMsg.style.display = 'none'; }
}

function formatPhoneNumber(input) {
    let value = input.value.replace(/\D/g, '');
    if (value.length > 11) value = value.slice(0, 11);
    input.value = value;
    // target only the error element inside the same form-group
    const group    = input.closest('.form-group');
    const errorMsg = group ? group.querySelector('.phone-error') : null;
    if (errorMsg) errorMsg.style.display = (value.length > 0 && value.length < 11) ? 'block' : 'none';
}

function importMedicalHistory(file) {
    if (!file) return;
    if (file.type === 'text/plain') {
        const reader = new FileReader();
        reader.onload = e => { document.getElementById('pt-history').value = e.target.result; };
        reader.readAsText(file);
    } else if (file.type === 'application/pdf') {
        alert('PDF support requires additional library. For now, please copy-paste PDF content or use .txt files.');
    } else {
        alert('Unsupported file type. Use .txt or .pdf files.');
    }
}