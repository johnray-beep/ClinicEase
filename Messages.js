// ── messages.js — messages page ───────────────────────────────────────────────

// ── RENDER CONTACT LIST ───────────────────────────
function renderMessages() {
    const list = document.getElementById('msg-contacts-list'); if (!list) return;
    if (contacts.length === 0) {
        list.innerHTML = `<p style="padding:16px;color:var(--muted);font-size:13px;">No contacts available.</p>`;
        return;
    }
    list.innerHTML = contacts.map((c, i) => `
        <div class="msg-contact ${i === activeContact ? 'active' : ''}" onclick="selectContact(${i})">
            <div class="msg-contact-av ${c.color}">${c.initial}</div>
            <div style="flex:1;min-width:0;">
                <div class="msg-contact-name">${c.name}</div>
                <div class="msg-contact-last">${c.last}</div>
            </div>
        </div>`).join('');
}

// ── SEARCH / FILTER CONTACTS ──────────────────────
function filterContacts(value) {
    const fl      = value.toLowerCase();
    const list    = document.getElementById('msg-contacts-list'); if (!list) return;
    const filtered = contacts.filter(c => c.name.toLowerCase().includes(fl));
    list.innerHTML = filtered.map(c => {
        const ri = contacts.indexOf(c);
        return `<div class="msg-contact ${ri === activeContact ? 'active' : ''}" onclick="selectContact(${ri})">
            <div class="msg-contact-av ${c.color}">${c.initial}</div>
            <div style="flex:1;min-width:0;">
                <div class="msg-contact-name">${c.name}</div>
                <div class="msg-contact-last">${c.last}</div>
            </div>
        </div>`;
    }).join('') || `<p style="padding:10px;color:var(--muted)">No results found</p>`;
}

// ── SELECT CONTACT & OPEN CHAT ────────────────────
function selectContact(i) {
    activeContact = i;
    const contact = contacts[i]; if (!contact) return;
    const nh = document.getElementById('msg-chat-name');
    const ah = document.getElementById('msg-chat-av');
    if (nh) nh.textContent = contact.name;
    if (ah) { ah.textContent = contact.initial; ah.className = `msg-contact-av ${contact.color}`; }
    renderMessages();
    listenMessages();
}

// ── REALTIME CHAT LISTENER ────────────────────────
function listenMessages() {
    if (!window.db || !window.firebaseFns) { console.error('Firebase not ready.'); return; }
    const { collection, onSnapshot, query, orderBy, where } = window.firebaseFns;
    const contact = contacts[activeContact]; if (!contact) return;
    const chatID  = [currentAccountId, contact.id].sort().join('_');

    if (unsubscribeMessages) { unsubscribeMessages(); unsubscribeMessages = null; }

    const container = document.getElementById('msg-messages');
    container.innerHTML = `<p style="color:var(--muted);text-align:center;margin-top:40px;">Loading messages…</p>`;

    const q = query(
        collection(window.db, 'messages'),
        where('chatID', '==', chatID),
        orderBy('timestamp', 'asc')
    );

    unsubscribeMessages = onSnapshot(q, (snapshot) => {
        const container = document.getElementById('msg-messages'); if (!container) return;
        let html = '';
        snapshot.forEach(docSnap => {
            const m      = docSnap.data();
            const su     = typeof m.senderId === 'number' ? NUMERIC_ID_TO_USERNAME[m.senderId] : m.senderId;
            const isMine = su === currentAccountId;
            let tl = '';
            if      (m.timestamp?.toDate) tl = new Date(m.timestamp.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            else if (m.time?.toDate)      tl = new Date(m.time.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            html += `<div class="msg-bubble-wrap ${isMine ? 'me' : 'them'}">
                <div>
                    <div class="msg-bubble">${m.text}</div>
                    <div class="msg-time">${tl}</div>
                </div>
            </div>`;
        });
        container.innerHTML = html || `<p style="color:var(--muted);text-align:center;margin-top:40px;">No messages yet. Say hello! 👋</p>`;
        container.scrollTop = container.scrollHeight;
    }, (error) => {
        console.error('Snapshot error:', error);
        const container = document.getElementById('msg-messages');
        if (container) container.innerHTML = `<p style="color:var(--muted);text-align:center;margin-top:40px;">Error loading messages.</p>`;
    });
}

// ── SEND MESSAGE ──────────────────────────────────
async function sendMessage() {
    const input = document.getElementById('msg-input');
    const text  = input.value.trim();
    if (!text) return;
    if (!window.db || !window.firebaseFns) { alert('Firebase connection not ready'); return; }
    const { collection, addDoc, serverTimestamp } = window.firebaseFns;
    const contact = contacts[activeContact]; if (!contact) return;
    const chatID  = [currentAccountId, contact.id].sort().join('_');
    try {
        await addDoc(collection(window.db, 'messages'), {
            chatID,
            senderId:   currentAccountId,
            receiverId: contact.id,
            text,
            timestamp: serverTimestamp(),
        });
        input.value = '';
    } catch (error) {
        console.error('Error sending message:', error);
        alert('Failed to send message. Check your Firebase rules.');
    }
}

// Send on Enter key
document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && document.activeElement === document.getElementById('msg-input')) sendMessage();
});

// ── ATTACH PHOTO ──────────────────────────────────
function attachPhoto(inp) {
    if (!inp.files.length) return;
    if (inp.files[0].size > 2 * 1024 * 1024) { alert('Image exceeds the 2MB limit.'); return; }
    const container = document.getElementById('msg-messages'); if (!container) return;
    const wrap = document.createElement('div');
    wrap.className = 'msg-bubble-wrap me';
    wrap.innerHTML = `<div><div class="msg-bubble">📷 [Photo: ${inp.files[0].name}]</div></div>`;
    container.appendChild(wrap);
    container.scrollTop = container.scrollHeight;
}