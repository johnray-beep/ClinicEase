// ── reports.js — reports page ─────────────────────────────────────────────────

// ── LOAD REPORT DATA FROM FIRESTORE ──────────────
async function loadReportData(period) {
    const { collection, getDocs } = window.firebaseFns;
    try {
        const snapshot = await getDocs(collection(window.db, 'appointments'));
        const appts = snapshot.docs.map(d => ({ docId: d.id, ...d.data() }));

        if (period === 'monthly') return aggregateMonthly(appts);
        if (period === 'weekly')  return aggregateWeekly(appts);
        return [];
    } catch (e) {
        console.error('Error loading report data:', e);
        return [];
    }
}

// ── AGGREGATE BY MONTH ────────────────────────────
function aggregateMonthly(appts) {
    const monthLabels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const counts = {};
    appts.forEach(a => {
        if (!a.date) return;
        const d = new Date(a.date);
        if (isNaN(d)) return;
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        counts[key] = (counts[key] || 0) + 1;
    });
    const result = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
        const d   = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        result.push({ l: monthLabels[d.getMonth()], v: counts[key] || 0 });
    }
    return result;
}

// ── AGGREGATE BY WEEK ─────────────────────────────
function aggregateWeekly(appts) {
    const counts = {};
    appts.forEach(a => {
        if (!a.date) return;
        const d = new Date(a.date);
        if (isNaN(d)) return;
        const startOfYear = new Date(d.getFullYear(), 0, 1);
        const weekNum = Math.ceil(((d - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
        const key = `${d.getFullYear()}-W${weekNum}`;
        counts[key] = (counts[key] || 0) + 1;
    });
    const result = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i * 7);
        const startOfYear = new Date(d.getFullYear(), 0, 1);
        const weekNum = Math.ceil(((d - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
        const key = `${d.getFullYear()}-W${weekNum}`;
        result.push({ l: `Wk ${weekNum}`, v: counts[key] || 0 });
    }
    return result;
}

// ── APPOINTMENT STATUS BREAKDOWN ──────────────────
async function loadStatusBreakdown() {
    const { collection, getDocs } = window.firebaseFns;
    try {
        const snapshot = await getDocs(collection(window.db, 'appointments'));
        const appts = snapshot.docs.map(d => d.data());
        const counts = { Confirmed: 0, Pending: 0, Denied: 0, Rescheduled: 0 };
        appts.forEach(a => { if (counts[a.status] !== undefined) counts[a.status]++; });
        return counts;
    } catch (e) { console.error('Error loading status breakdown:', e); return {}; }
}

// ── GENDER BREAKDOWN ──────────────────────────────
function loadGenderBreakdown() {
    const counts = { Female: 0, Male: 0, Other: 0 };
    patients.forEach(p => {
        const g = p.gender || 'Other';
        counts[g] = (counts[g] || 0) + 1;
    });
    return counts;
}

// ── TOP PATIENTS BY APPOINTMENTS ──────────────────
async function loadTopPatients() {
    const { collection, getDocs } = window.firebaseFns;
    try {
        const snapshot = await getDocs(collection(window.db, 'appointments'));
        const appts = snapshot.docs.map(d => d.data());
        const counts = {};
        appts.forEach(a => { if (a.patient) counts[a.patient] = (counts[a.patient] || 0) + 1; });
        return Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([name, visits]) => ({ name, visits }));
    } catch (e) { console.error('Error loading top patients:', e); return []; }
}

// ── RENDER ────────────────────────────────────────
async function renderReports(period) {
    document.getElementById('report-chart').innerHTML   = '<p style="color:var(--muted);font-size:13px;padding:12px 0;">Loading chart…</p>';
    document.getElementById('report-summary').innerHTML = '<p style="color:var(--muted);font-size:13px;padding:12px 0;">Loading summary…</p>';
    document.getElementById('report-analytics').innerHTML = '<p style="color:var(--muted);font-size:13px;padding:12px 0;">Loading analytics…</p>';

    const [data, statusBreakdown, topPatients] = await Promise.all([
        loadReportData(period),
        loadStatusBreakdown(),
        loadTopPatients(),
    ]);
    const genderBreakdown = loadGenderBreakdown();

    // ── Visits chart ──
    if (!data.length) {
        document.getElementById('report-chart').innerHTML = '<p style="color:var(--muted);font-size:13px;">No data available.</p>';
    } else {
        const max = Math.max(...data.map(d => d.v), 1);
        document.getElementById('report-chart').innerHTML = data.map(d => `
            <div class="chart-bar-col">
                <div class="chart-bar-val">${d.v}</div>
                <div class="chart-bar" style="height:${Math.round((d.v / max) * 110) + 10}px;"></div>
                <div class="chart-bar-lbl">${d.l}</div>
            </div>`).join('');
    }

    // ── Summary cards ──
    const total = data.reduce((s, d) => s + d.v, 0);
    const avg   = data.length ? Math.round(total / data.length) : 0;
    const peak  = data.length ? data.reduce((a, b) => a.v > b.v ? a : b) : { l: '—', v: 0 };
    const label = period === 'monthly' ? 'Month' : 'Week';

    document.getElementById('report-summary').innerHTML = `
        <div style="display:flex;flex-direction:column;gap:14px;">
            ${[
                ['Total Visits',         total,                   '📊'],
                [`Average per ${label}`, avg,                     '📈'],
                [`Peak ${label}`,        `${peak.l} (${peak.v})`, '🏆'],
                ['Total Patients',       patients.length,         '🗂️'],
            ].map(([l, v, e]) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:14px;background:var(--bg);border-radius:10px;">
                <div>
                    <div style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:3px">${l}</div>
                    <div style="font-size:22px;font-weight:700">${v}</div>
                </div>
                <span style="font-size:28px">${e}</span>
            </div>`).join('')}
        </div>`;

    // ── Analytics panel ──
    const statusColors = { Confirmed: '#d1fae5', Pending: '#fef3c7', Denied: '#fee2e2', Rescheduled: '#dbeafe' };
    const statusText   = { Confirmed: '#065f46', Pending: '#92400e', Denied: '#991b1b', Rescheduled: '#1e40af' };
    const genderColors = { Female: '#ede9fe', Male: '#dbeafe', Other: '#fef3c7' };
    const genderText   = { Female: '#5b21b6', Male: '#1e40af', Other: '#92400e' };
    const totalAppts   = Object.values(statusBreakdown).reduce((a, b) => a + b, 0) || 1;
    const totalPts     = Object.values(genderBreakdown).reduce((a, b) => a + b, 0) || 1;

    document.getElementById('report-analytics').innerHTML = `
        <div style="display:flex;flex-direction:column;gap:24px;">

            <!-- Appointment Status Breakdown -->
            <div>
                <div style="font-size:13px;font-weight:600;color:var(--navy);margin-bottom:12px;">Appointment Status Breakdown</div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                    ${Object.entries(statusBreakdown).map(([status, count]) => {
                        const pct = Math.round((count / totalAppts) * 100);
                        return `
                        <div>
                            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                                <span style="display:inline-flex;align-items:center;gap:6px;">
                                    <span style="background:${statusColors[status]};color:${statusText[status]};padding:2px 8px;border-radius:99px;font-size:11px;font-weight:600;">${status}</span>
                                </span>
                                <span style="font-weight:600;color:var(--navy);">${count} <span style="color:var(--muted);font-weight:400;">(${pct}%)</span></span>
                            </div>
                            <div style="background:var(--border);border-radius:99px;height:6px;overflow:hidden;">
                                <div style="background:${statusText[status]};width:${pct}%;height:100%;border-radius:99px;transition:width .4s ease;"></div>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            </div>

            <!-- Patient Gender Distribution -->
            <div>
                <div style="font-size:13px;font-weight:600;color:var(--navy);margin-bottom:12px;">Patient Gender Distribution</div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    ${Object.entries(genderBreakdown).map(([gender, count]) => `
                    <div style="flex:1;min-width:80px;background:${genderColors[gender] || '#f1f5f9'};border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:20px;margin-bottom:4px;">${gender === 'Female' ? '👩' : gender === 'Male' ? '👨' : '🧑'}</div>
                        <div style="font-size:20px;font-weight:700;color:${genderText[gender] || 'var(--navy)'};">${count}</div>
                        <div style="font-size:11px;color:var(--muted);margin-top:2px;">${gender}</div>
                        <div style="font-size:10px;color:var(--muted);">${Math.round((count / totalPts) * 100)}%</div>
                    </div>`).join('')}
                </div>
            </div>

            <!-- Top Patients by Appointments -->
            <div>
                <div style="font-size:13px;font-weight:600;color:var(--navy);margin-bottom:12px;">Top Patients by Visits</div>
                ${topPatients.length ? `
                <div style="display:flex;flex-direction:column;gap:8px;">
                    ${topPatients.map((p, i) => `
                    <div style="display:flex;align-items:center;gap:12px;padding:10px;background:var(--bg);border-radius:8px;">
                        <div style="width:24px;height:24px;border-radius:50%;background:var(--teal);color:white;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0;">${i + 1}</div>
                        <div style="flex:1;font-size:13px;font-weight:500;color:var(--navy);">${p.name}</div>
                        <div style="font-size:12px;color:var(--muted);">${p.visits} visit${p.visits !== 1 ? 's' : ''}</div>
                    </div>`).join('')}
                </div>` : '<p style="color:var(--muted);font-size:13px;">No appointment data yet.</p>'}
            </div>

            <!-- Clinic Activity Summary -->
            <div>
                <div style="font-size:13px;font-weight:600;color:var(--navy);margin-bottom:12px;">Clinic Activity Summary</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                    ${[
                        ['Total Appointments', totalAppts, '📅', '#dbeafe', '#1e40af'],
                        ['Confirmed',          statusBreakdown.Confirmed   || 0, '✅', '#d1fae5', '#065f46'],
                        ['Pending Approval',   statusBreakdown.Pending     || 0, '🕐', '#fef3c7', '#92400e'],
                        ['Denied / Cancelled', statusBreakdown.Denied      || 0, '❌', '#fee2e2', '#991b1b'],
                    ].map(([label, val, icon, bg, color]) => `
                    <div style="background:${bg};border-radius:10px;padding:14px;">
                        <div style="font-size:18px;margin-bottom:6px;">${icon}</div>
                        <div style="font-size:20px;font-weight:700;color:${color};">${val}</div>
                        <div style="font-size:11px;color:var(--muted);margin-top:2px;">${label}</div>
                    </div>`).join('')}
                </div>
            </div>

        </div>`;
}

// ── EXPORT REPORT AS CSV ──────────────────────────
async function exportReportAsCSV() {
    const period = document.getElementById('report-period-select')?.value || 'monthly';
    const data   = await loadReportData(period);
    const status = await loadStatusBreakdown();
    const gender = loadGenderBreakdown();

    let csv = 'Period,Visits\n';
    data.forEach(d => csv += `"${d.l}",${d.v}\n`);
    csv += '\nAppointment Status,Count\n';
    Object.entries(status).forEach(([k, v]) => csv += `"${k}",${v}\n`);
    csv += '\nGender,Count\n';
    Object.entries(gender).forEach(([k, v]) => csv += `"${k}",${v}\n`);

    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `clinicease_report_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}