/* ============================================
   ShipAdmin — Frontend Logic
   WebSocket real-time dashboard + User management
   ============================================ */

const API = '/api/data';
const USER_API = '/api/portalUser';

// ── Navigation ─────────────────────────────────
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    const target = item.dataset.section;

    // Update active nav
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    item.classList.add('active');

    // Show target section
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    const section = document.getElementById(`section-${target}`);
    if (section) {
      section.classList.add('active');
      // Re-trigger animation
      section.style.animation = 'none';
      section.offsetHeight; // force reflow
      section.style.animation = '';
    }

    // Close mobile sidebar
    document.getElementById('sidebar').classList.remove('open');
  });
});

// Mobile menu toggle
document.getElementById('menu-toggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

// Close sidebar on overlay click (mobile)
document.getElementById('main-content').addEventListener('click', () => {
  document.getElementById('sidebar').classList.remove('open');
});

// ── Toast ───────────────────────────────────────
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ── Helpers ─────────────────────────────────────
function statusTag(status) {
  if (!status) return '<span class="status-tag">—</span>';
  return `<span class="status-tag ${status}">${status.replace(/_/g, ' ')}</span>`;
}

function shortId(id) {
  if (!id) return '—';
  return id.length > 10 ? id.slice(0, 6) + '…' + id.slice(-4) : id;
}

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  }) + '  ' + date.toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit'
  });
}

function escapeHtml(str) {
  if (!str) return '—';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ── Animated Counter ─────────────────────────────
function animateCounter(elementId, targetValue) {
  const el = document.getElementById(elementId);
  if (!el) return;
  const current = parseInt(el.textContent) || 0;
  if (current === targetValue) return;

  const duration = 600;
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // Ease out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = Math.round(current + (targetValue - current) * eased);
    el.textContent = value;
    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }
  requestAnimationFrame(update);
}


// ============================================
//  WEBSOCKET — Real-Time Dashboard
// ============================================

let ws = null;
let wsRetryCount = 0;
const WS_MAX_RETRIES = 20;
const WS_BASE_DELAY = 1000;

function connectWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}`;

  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    console.log('WebSocket connected');
    wsRetryCount = 0;
    updateLiveIndicator(true);
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      if (data.type === 'dashboard_stats') {
        updateDashboard(data);
      }
    } catch (err) {
      console.error('WS message parse error:', err);
    }
  };

  ws.onclose = () => {
    console.log('WebSocket disconnected');
    updateLiveIndicator(false);
    retryWebSocket();
  };

  ws.onerror = (err) => {
    console.error('WebSocket error');
    ws.close();
  };
}

function retryWebSocket() {
  if (wsRetryCount >= WS_MAX_RETRIES) {
    console.log('Max WebSocket retries reached');
    return;
  }
  const delay = WS_BASE_DELAY * Math.pow(1.5, wsRetryCount);
  wsRetryCount++;
  console.log(`Retrying WebSocket in ${Math.round(delay)}ms (attempt ${wsRetryCount})`);
  setTimeout(connectWebSocket, delay);
}

function updateLiveIndicator(connected) {
  const indicator = document.getElementById('live-indicator');
  const text = indicator.querySelector('.live-text');
  if (connected) {
    indicator.classList.add('connected');
    indicator.classList.remove('disconnected');
    text.textContent = 'Live';
  } else {
    indicator.classList.remove('connected');
    indicator.classList.add('disconnected');
    text.textContent = 'Reconnecting…';
  }
}

function updateDashboard(data) {
  const { stats, recentShipments } = data;

  // Update stat cards with animation
  animateCounter('stat-total', stats.totalShipments);
  animateCounter('stat-booked', stats.booked);
  animateCounter('stat-transit', stats.inTransit);
  animateCounter('stat-delivered', stats.delivered);
  animateCounter('stat-pending', stats.paymentPending);
  animateCounter('stat-users', stats.totalUsers);

  // Update recent shipments table
  if (recentShipments && recentShipments.length > 0) {
    buildShipmentTable(recentShipments, 'all-shipments-table', true);
  }
}

// Connect on page load
connectWebSocket();


// ── Build Shipment Table ────────────────────────
function buildShipmentTable(shipments, containerId, isLive = false) {
  const container = document.getElementById(containerId);
  if (!shipments || shipments.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
        <p>No shipments found</p>
      </div>`;
    return;
  }

  let html = `<table>
    <thead>
      <tr>
        <th>ID</th>
        <th>AWB</th>
        <th>Courier</th>
        <th>Mode</th>
        <th>Sender</th>
        <th>Receiver</th>
        <th>Price</th>
        <th>Payment</th>
        <th>Status</th>
        <th>Created</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>`;

  shipments.forEach((s, i) => {
    const senderName = s.sender?.name || '—';
    const receiverName = s.receiver?.name || '—';
    const highlight = isLive && i === 0 ? ' class="row-highlight"' : '';
    html += `<tr${highlight}>
      <td title="${s._id}">${shortId(s._id)}</td>
      <td>${escapeHtml(s.awb)}</td>
      <td>${escapeHtml(s.courierPartner)}</td>
      <td>${escapeHtml(s.mode)}</td>
      <td>${escapeHtml(senderName)}</td>
      <td>${escapeHtml(receiverName)}</td>
      <td>₹${s.price ?? '—'}</td>
      <td>${statusTag(s.paymentStatus)}</td>
      <td>${statusTag(s.shipmentStatus)}</td>
      <td>${formatDate(s.createdAt)}</td>
      <td>
        <div class="table-actions">
          <button class="btn-icon" title="View tracking" onclick="quickViewTracking('${s._id}')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          </button>
          <button class="btn-icon" title="Copy ID" onclick="copyId('${s._id}')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          </button>
        </div>
      </td>
    </tr>`;
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

// ── Build Detail Card ────────────────────────
function buildDetailCard(s) {
  const sAddr = s.sender?.address || {};
  const rAddr = s.receiver?.address || {};
  return `
    <div class="detail-card">
      <h3>Shipment Details</h3>
      <div class="detail-grid">
        <div class="detail-item"><span class="detail-label">ID</span><span class="detail-value">${s._id}</span></div>
        <div class="detail-item"><span class="detail-label">AWB</span><span class="detail-value">${escapeHtml(s.awb)}</span></div>
        <div class="detail-item"><span class="detail-label">Courier Partner</span><span class="detail-value">${escapeHtml(s.courierPartner)}</span></div>
        <div class="detail-item"><span class="detail-label">Mode</span><span class="detail-value">${escapeHtml(s.mode)}</span></div>
        <div class="detail-item"><span class="detail-label">Price</span><span class="detail-value">₹${s.price ?? '—'}</span></div>
        <div class="detail-item"><span class="detail-label">ETA</span><span class="detail-value">${s.eta ?? '—'} days</span></div>
        <div class="detail-item"><span class="detail-label">Payment Status</span><span class="detail-value">${statusTag(s.paymentStatus)}</span></div>
        <div class="detail-item"><span class="detail-label">Shipment Status</span><span class="detail-value">${statusTag(s.shipmentStatus)}</span></div>
      </div>
      <hr class="detail-divider">
      <h3>Sender</h3>
      <div class="detail-grid">
        <div class="detail-item"><span class="detail-label">Name</span><span class="detail-value">${escapeHtml(s.sender?.name)}</span></div>
        <div class="detail-item"><span class="detail-label">Phone</span><span class="detail-value">${escapeHtml(s.sender?.phone)}</span></div>
        <div class="detail-item"><span class="detail-label">Address</span><span class="detail-value">${escapeHtml(sAddr.fullAddress)}, ${escapeHtml(sAddr.landmark)}</span></div>
        <div class="detail-item"><span class="detail-label">City / State / Pin</span><span class="detail-value">${escapeHtml(sAddr.city)}, ${escapeHtml(sAddr.state)} - ${escapeHtml(sAddr.pincode)}</span></div>
      </div>
      <hr class="detail-divider">
      <h3>Receiver</h3>
      <div class="detail-grid">
        <div class="detail-item"><span class="detail-label">Name</span><span class="detail-value">${escapeHtml(s.receiver?.name)}</span></div>
        <div class="detail-item"><span class="detail-label">Phone</span><span class="detail-value">${escapeHtml(s.receiver?.phone)}</span></div>
        <div class="detail-item"><span class="detail-label">Address</span><span class="detail-value">${escapeHtml(rAddr.fullAddress)}, ${escapeHtml(rAddr.landmark)}</span></div>
        <div class="detail-item"><span class="detail-label">City / State / Pin</span><span class="detail-value">${escapeHtml(rAddr.city)}, ${escapeHtml(rAddr.state)} - ${escapeHtml(rAddr.pincode)}</span></div>
      </div>
    </div>`;
}

// ── Copy ID helper ──────────────────────────────
function copyId(id) {
  navigator.clipboard.writeText(id).then(() => {
    showToast('Shipment ID copied!', 'success');
  }).catch(() => {
    showToast('Failed to copy', 'error');
  });
}

// ── Quick view tracking from table action ───────
function quickViewTracking(id) {
  // Switch to tracking section
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('nav-tracking').classList.add('active');
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById('section-tracking').classList.add('active');

  // Prefill & trigger
  document.getElementById('input-track-view-id').value = id;
  viewTracking();
}

// ============================================
//  SHIPMENT API CALLS
// ============================================

// 1) Load All Shipments (REST fallback)
async function loadAllShipments() {
  const btn = document.getElementById('btn-refresh-all');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Loading…';

  try {
    const res = await fetch(`${API}/allParcel`);
    const data = await res.json();
    if (res.ok) {
      const shipments = data.response;
      buildShipmentTable(shipments, 'all-shipments-table');
      showToast(`Loaded ${shipments.length} shipments`, 'success');
    } else {
      showToast(data.response || 'Failed to load shipments', 'error');
    }
  } catch (err) {
    showToast('Network error — is the server running?', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg> Refresh`;
  }
}

// 2) Search by AWB
async function searchByAwb() {
  const awb = document.getElementById('input-awb').value.trim();
  if (!awb) return showToast('Please enter an AWB number', 'error');

  const btn = document.getElementById('btn-search-awb');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>';

  try {
    const res = await fetch(`${API}/search/${encodeURIComponent(awb)}`);
    const data = await res.json();
    if (res.ok && data.response) {
      document.getElementById('search-result').innerHTML = buildDetailCard(data.response);
      showToast('Shipment found!', 'success');
    } else {
      document.getElementById('search-result').innerHTML = '';
      showToast(data.response || data['response  '] || 'Shipment not found', 'error');
    }
  } catch (err) {
    showToast('Network error', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Search';
  }
}

// 3) Filter by Status
async function filterByStatus(status) {
  // Update active chip
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  document.querySelector(`.chip[data-status="${status}"]`)?.classList.add('active');

  try {
    const res = await fetch(`${API}/status/${encodeURIComponent(status)}`);
    const data = await res.json();
    if (res.ok) {
      buildShipmentTable(data.response, 'filter-results');
      showToast(`Found ${data.response.length} ${status.replace(/_/g, ' ').toLowerCase()} shipments`, 'info');
    } else {
      document.getElementById('filter-results').innerHTML = `
        <div class="empty-state"><p>No shipments with status "${status.replace(/_/g, ' ')}"</p></div>`;
      showToast(data.response || 'No shipments found', 'error');
    }
  } catch (err) {
    showToast('Network error', 'error');
  }
}

// 4) Update Shipment Status
async function updateShipmentStatus() {
  const shipmentId = document.getElementById('input-shipment-id-status').value.trim();
  const newStatus = document.getElementById('select-new-status').value;

  if (!shipmentId) return showToast('Enter a Shipment ID', 'error');
  if (!newStatus) return showToast('Select a new status', 'error');

  const btn = document.getElementById('btn-update-status');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Updating…';

  try {
    const res = await fetch(`${API}/updateStatus/${encodeURIComponent(shipmentId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newStatus })
    });
    const data = await res.json();
    if (res.ok) {
      showToast('Status updated successfully!', 'success');
      document.getElementById('update-status-result').innerHTML = `
        <div class="detail-card">
          <h3>Updated</h3>
          <div class="detail-grid">
            <div class="detail-item"><span class="detail-label">Shipment ID</span><span class="detail-value">${shipmentId}</span></div>
            <div class="detail-item"><span class="detail-label">New Status</span><span class="detail-value">${statusTag(newStatus)}</span></div>
          </div>
        </div>`;
    } else {
      showToast(data.response || 'Update failed', 'error');
    }
  } catch (err) {
    showToast('Network error', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Update Status';
  }
}

// 5) View Tracking
async function viewTracking() {
  const shipmentId = document.getElementById('input-track-view-id').value.trim();
  if (!shipmentId) return showToast('Enter a Shipment ID', 'error');

  const btn = document.getElementById('btn-view-tracking');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>';

  try {
    const res = await fetch(`${API}/viewTracking/${encodeURIComponent(shipmentId)}`);
    const data = await res.json();
    if (res.ok && data.response) {
      const t = data.response;
      const resultEl = document.getElementById('tracking-view-result');

      if (typeof t === 'object' && t !== null) {
        resultEl.innerHTML = `
          <div class="detail-card">
            <h3>Tracking Entry</h3>
            <div class="timeline">
              <div class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-title">${escapeHtml(t.title || t.status)}</div>
                <div class="timeline-meta">${escapeHtml(t.location)} • ${formatDate(t.timestamp || t.time)}</div>
                <div class="timeline-desc">${escapeHtml(t.description)}</div>
              </div>
            </div>
          </div>`;
      } else {
        resultEl.innerHTML = `
          <div class="detail-card">
            <h3>Tracking Info</h3>
            <p style="color: var(--text-secondary)">${escapeHtml(String(t))}</p>
          </div>`;
      }
      showToast('Tracking loaded', 'success');
    } else {
      document.getElementById('tracking-view-result').innerHTML = '';
      showToast(data.response || 'No tracking data found', 'error');
    }
  } catch (err) {
    showToast('Network error', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'View';
  }
}

// 6) Update Tracking
async function updateTracking() {
  const shipmentId = document.getElementById('input-track-update-id').value.trim();
  const status = document.getElementById('input-track-status').value.trim();
  const title = document.getElementById('input-track-title').value.trim();
  const location = document.getElementById('input-track-location').value.trim();
  const description = document.getElementById('input-track-desc').value.trim();

  if (!shipmentId) return showToast('Enter a Shipment ID', 'error');
  if (!status || !title) return showToast('Status and Title are required', 'error');

  const btn = document.getElementById('btn-update-tracking');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Adding…';

  try {
    const res = await fetch(`${API}/updateTracking/${encodeURIComponent(shipmentId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, title, description, location })
    });
    const data = await res.json();
    if (res.ok) {
      showToast('Tracking entry added!', 'success');
      document.getElementById('tracking-update-result').innerHTML = `
        <div class="detail-card">
          <h3>Entry Added</h3>
          <div class="timeline">
            <div class="timeline-item">
              <div class="timeline-dot"></div>
              <div class="timeline-title">${escapeHtml(title)}</div>
              <div class="timeline-meta">${escapeHtml(location)} • Just now</div>
              <div class="timeline-desc">${escapeHtml(description)}</div>
            </div>
          </div>
        </div>`;
      // Clear form
      document.getElementById('input-track-status').value = '';
      document.getElementById('input-track-title').value = '';
      document.getElementById('input-track-location').value = '';
      document.getElementById('input-track-desc').value = '';
    } else {
      showToast(data.response || 'Failed to update tracking', 'error');
    }
  } catch (err) {
    showToast('Network error', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Add Tracking Entry';
  }
}


// ============================================
//  USER MANAGEMENT API CALLS
// ============================================

// Build Users Table
function buildUsersTable(users) {
  const container = document.getElementById('users-table');
  if (!users || users.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
        <p>No users found</p>
      </div>`;
    return;
  }

  document.getElementById('user-count').textContent = `${users.length} user${users.length !== 1 ? 's' : ''}`;

  let html = `<table>
    <thead>
      <tr>
        <th>Name</th>
        <th>Email</th>
        <th>Phone</th>
        <th>Status</th>
        <th>Blocked</th>
        <th>Joined</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>`;

  users.forEach(u => {
    const blockedBadge = u.isBlocked
      ? '<span class="user-badge blocked">Blocked</span>'
      : '<span class="user-badge active">Active</span>';
    const statusBadge = u.status === 'verified'
      ? '<span class="user-badge verified">Verified</span>'
      : '<span class="user-badge unverified">Unverified</span>';

    html += `<tr>
      <td>${escapeHtml(u.name)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td>${escapeHtml(String(u.phoneNumber))}</td>
      <td>${statusBadge}</td>
      <td>${blockedBadge}</td>
      <td>${formatDate(u.createdAt)}</td>
      <td>
        <div class="table-actions">
          ${u.isBlocked
            ? `<button class="btn-icon btn-icon-success" title="Unblock user" onclick="confirmUnblockUser('${u.phoneNumber}')">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 11V7a5 5 0 0 1 9.9-1"/><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/></svg>
              </button>`
            : `<button class="btn-icon btn-icon-warn" title="Block user" onclick="promptBlockUser('${u.phoneNumber}')">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              </button>`
          }
          <button class="btn-icon" title="View shipments" onclick="viewUserShipments('${u.phoneNumber}')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
          </button>
          <button class="btn-icon" title="View wallet" onclick="viewUserWallet('${u.phoneNumber}')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
          </button>
          <button class="btn-icon btn-icon-danger" title="Delete user" onclick="confirmDeleteUser('${u.phoneNumber}', '${escapeHtml(u.name)}')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </td>
    </tr>`;
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

// Load all users
async function loadAllUsers() {
  const btn = document.getElementById('btn-refresh-users');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Loading…';

  try {
    const res = await fetch(`${USER_API}/getAllPortalUsers`);
    const data = await res.json();
    if (res.ok && data.success) {
      buildUsersTable(data.users);
      showToast(`Loaded ${data.totalUsers} users`, 'success');
    } else {
      showToast(data.response || 'Failed to load users', 'error');
    }
  } catch (err) {
    showToast('Network error', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg> Load All Users`;
  }
}

// Search users
async function searchUsers() {
  const query = document.getElementById('input-user-search').value.trim();
  if (!query) return showToast('Please enter a search term', 'error');

  const btn = document.getElementById('btn-search-user');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>';

  try {
    const res = await fetch(`${USER_API}/searchPortalUser?query=${encodeURIComponent(query)}`);
    const data = await res.json();
    if (res.ok && data.response) {
      buildUsersTable(data.response);
      showToast(`Found ${data.response.length} user(s)`, 'success');
    } else {
      showToast(data.response || 'No users found', 'error');
    }
  } catch (err) {
    showToast('Network error', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Search';
  }
}

// View user shipments
async function viewUserShipments(phone) {
  const panel = document.getElementById('user-detail-panel');
  panel.innerHTML = '<div class="detail-card"><h3>Loading shipments…</h3><span class="spinner spinner-dark"></span></div>';

  try {
    const res = await fetch(`${USER_API}/userShipment/${encodeURIComponent(phone)}`);
    const data = await res.json();
    if (res.ok && data.response) {
      const shipments = data.response;
      if (shipments.length === 0) {
        panel.innerHTML = `
          <div class="detail-card">
            <h3>Shipments for ${phone}</h3>
            <p class="text-muted">No shipments found for this user.</p>
          </div>`;
        return;
      }

      let html = `<div class="detail-card">
        <div class="detail-card-header">
          <h3>Shipments for ${phone}</h3>
          <button class="btn-icon" title="Close" onclick="document.getElementById('user-detail-panel').innerHTML=''">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="user-shipments-scroll">`;

      shipments.forEach(s => {
        html += `
          <div class="mini-shipment-card">
            <div class="mini-shipment-row">
              <span class="detail-label">AWB</span>
              <span class="detail-value">${escapeHtml(s.awb)}</span>
            </div>
            <div class="mini-shipment-row">
              <span class="detail-label">Courier</span>
              <span class="detail-value">${escapeHtml(s.courierPartner)}</span>
            </div>
            <div class="mini-shipment-row">
              <span class="detail-label">Price</span>
              <span class="detail-value">₹${s.price ?? '—'}</span>
            </div>
            <div class="mini-shipment-row">
              <span class="detail-label">Status</span>
              <span class="detail-value">${statusTag(s.shipmentStatus)}</span>
            </div>
            <div class="mini-shipment-row">
              <span class="detail-label">Payment</span>
              <span class="detail-value">${statusTag(s.paymentStatus)}</span>
            </div>
            <div class="mini-shipment-row">
              <span class="detail-label">Date</span>
              <span class="detail-value">${formatDate(s.createdAt)}</span>
            </div>
          </div>`;
      });

      html += '</div></div>';
      panel.innerHTML = html;
      showToast(`Found ${shipments.length} shipment(s)`, 'success');
    } else {
      panel.innerHTML = '';
      showToast(data.response || 'No shipments found', 'error');
    }
  } catch (err) {
    panel.innerHTML = '';
    showToast('Network error', 'error');
  }
}

// View user wallet
async function viewUserWallet(phone) {
  const panel = document.getElementById('user-detail-panel');
  panel.innerHTML = '<div class="detail-card"><h3>Loading wallet…</h3><span class="spinner spinner-dark"></span></div>';

  try {
    const res = await fetch(`${USER_API}/userWallet/${encodeURIComponent(phone)}`);
    const data = await res.json();
    if (res.ok && data.wallet) {
      const w = data.wallet;
      panel.innerHTML = `
        <div class="detail-card">
          <div class="detail-card-header">
            <h3>Wallet — ${phone}</h3>
            <button class="btn-icon" title="Close" onclick="document.getElementById('user-detail-panel').innerHTML=''">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <div class="wallet-display">
            <div class="wallet-balance">
              <span class="wallet-currency">${escapeHtml(w.currency || 'INR')}</span>
              <span class="wallet-amount">${w.balance?.toLocaleString('en-IN') ?? '0'}</span>
            </div>
          </div>
          <div class="detail-grid" style="margin-top:16px;">
            <div class="detail-item"><span class="detail-label">Wallet ID</span><span class="detail-value">${w._id}</span></div>
            <div class="detail-item"><span class="detail-label">User ID</span><span class="detail-value">${w.userId}</span></div>
          </div>
        </div>`;
      showToast('Wallet loaded', 'success');
    } else {
      panel.innerHTML = `
        <div class="detail-card">
          <h3>Wallet — ${phone}</h3>
          <p class="text-muted">${data.response || 'Wallet not found'}</p>
        </div>`;
    }
  } catch (err) {
    panel.innerHTML = '';
    showToast('Network error', 'error');
  }
}


// ============================================
//  MODAL — Confirmation Dialogs
// ============================================

let modalCallback = null;

function openModal(title, body, showInput, onConfirm) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').textContent = body;
  const inputWrap = document.getElementById('modal-input-wrap');
  const input = document.getElementById('modal-input');
  inputWrap.style.display = showInput ? 'block' : 'none';
  input.value = '';
  document.getElementById('modal-overlay').classList.add('show');

  modalCallback = onConfirm;
  document.getElementById('modal-confirm').onclick = () => {
    const val = input.value.trim();
    closeModal();
    if (modalCallback) modalCallback(val);
  };
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('show');
  modalCallback = null;
}

// Close modal on overlay click
document.getElementById('modal-overlay').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeModal();
});

// Block user with reason
function promptBlockUser(phone) {
  openModal(
    'Block User',
    `Are you sure you want to block user ${phone}?`,
    true,
    async (reason) => {
      try {
        const res = await fetch(`${USER_API}/blockPortalUser/${encodeURIComponent(phone)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: reason || 'Blocked by admin' })
        });
        const data = await res.json();
        if (res.ok) {
          showToast(`User ${phone} blocked`, 'success');
          loadAllUsers();
        } else {
          showToast(data.response || 'Failed to block user', 'error');
        }
      } catch (err) {
        showToast('Network error', 'error');
      }
    }
  );
}

// Unblock user
function confirmUnblockUser(phone) {
  openModal(
    'Unblock User',
    `Are you sure you want to unblock user ${phone}?`,
    false,
    async () => {
      try {
        const res = await fetch(`${USER_API}/unBlockPortalUser/${encodeURIComponent(phone)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' }
        });
        const data = await res.json();
        if (res.ok) {
          showToast(`User ${phone} unblocked`, 'success');
          loadAllUsers();
        } else {
          showToast(data.response || 'Failed to unblock user', 'error');
        }
      } catch (err) {
        showToast('Network error', 'error');
      }
    }
  );
}

// Delete user
function confirmDeleteUser(phone, name) {
  openModal(
    'Delete User',
    `Are you sure you want to permanently delete user "${name}" (${phone})? This cannot be undone.`,
    false,
    async () => {
      try {
        const res = await fetch(`${USER_API}/deletePortalUser/${encodeURIComponent(phone)}`, {
          method: 'DELETE'
        });
        const data = await res.json();
        if (res.ok) {
          showToast(`User ${phone} deleted`, 'success');
          loadAllUsers();
        } else {
          showToast(data.response || 'Failed to delete user', 'error');
        }
      } catch (err) {
        showToast('Network error', 'error');
      }
    }
  );
}


// ── Keyboard shortcuts ──────────────────────────
document.getElementById('input-awb').addEventListener('keydown', e => {
  if (e.key === 'Enter') searchByAwb();
});
document.getElementById('input-track-view-id').addEventListener('keydown', e => {
  if (e.key === 'Enter') viewTracking();
});
document.getElementById('input-user-search').addEventListener('keydown', e => {
  if (e.key === 'Enter') searchUsers();
});
