/* ============================================
   ShipAdmin — Frontend Logic
   Connects to backend at /api/data/*
   ============================================ */

const API = '/api/data';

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

// ── Build Shipment Table ────────────────────────
function buildShipmentTable(shipments, containerId) {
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

  shipments.forEach(s => {
    const senderName = s.sender?.name || '—';
    const receiverName = s.receiver?.name || '—';
    html += `<tr>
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
//  API CALLS
// ============================================

// 1) Load All Shipments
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
      document.getElementById('total-count').textContent = `${shipments.length} shipment${shipments.length !== 1 ? 's' : ''}`;
      showToast(`Loaded ${shipments.length} shipments`, 'success');
    } else {
      showToast(data.response || 'Failed to load shipments', 'error');
      document.getElementById('total-count').textContent = '0 shipments';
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
      // The backend returns tracking[1] which is a single tracking entry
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

// ── Keyboard shortcut: Enter to submit ──────────
document.getElementById('input-awb').addEventListener('keydown', e => {
  if (e.key === 'Enter') searchByAwb();
});
document.getElementById('input-track-view-id').addEventListener('keydown', e => {
  if (e.key === 'Enter') viewTracking();
});
