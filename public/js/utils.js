// ── Toast Notifications ─────────────────────────────────────────────────────
function showToast(message, type = 'info', duration = 4000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]||'ℹ️'}</span><span>${message}</span><span class="toast-close" onclick="this.parentElement.remove()">✕</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.animation = 'slideOut 0.3s ease forwards'; setTimeout(() => toast.remove(), 300); }, duration);
}

// ── Form Error Helpers ────────────────────────────────────────────────────────
function showError(id) { const el = document.getElementById(id); if (el) el.classList.add('show'); }
function clearErrors(ids) { ids.forEach(id => { const el = document.getElementById(id); if (el) el.classList.remove('show'); }); }

// ── Button Loading State ──────────────────────────────────────────────────────
function setLoading(btn, loading, defaultText) {
  if (loading) {
    btn.disabled = true;
    btn.classList.add('btn-loading');
    btn.dataset.originalText = btn.innerHTML;
    btn.innerHTML = 'Please wait...';
  } else {
    btn.disabled = false;
    btn.classList.remove('btn-loading');
    btn.innerHTML = btn.dataset.originalText || defaultText;
  }
}

// ── Auth Helpers ──────────────────────────────────────────────────────────────
function getToken() { return localStorage.getItem('token'); }
function getUser()  { return JSON.parse(localStorage.getItem('user') || 'null'); }

function requireAuth(role) {
  const token = getToken();
  const user  = getUser();
  if (!token || !user) { 
    if (window.location.pathname.startsWith('/admin')) {
      window.location.href = '/admin-login';
    } else {
      window.location.href = '/login'; 
    }
    return false; 
  }
  if (role === 'admin' && user.role !== 'admin') { window.location.href = '/dashboard'; return false; }
  if (role === 'user'  && user.role === 'admin') { window.location.href = '/admin'; return false; }
  return true;
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login';
}

// ── Authenticated Fetch ────────────────────────────────────────────────────────
async function apiFetch(url, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) };
  if (options.body instanceof FormData) delete headers['Content-Type'];
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) { logout(); return null; }
  return res.json();
}

// ── Status Badge HTML ─────────────────────────────────────────────────────────
function statusBadge(status) {
  const map = {
    'Pending':     { cls: 'badge-pending',    icon: '🕐' },
    'In Progress': { cls: 'badge-inprogress', icon: '🔧' },
    'Resolved':    { cls: 'badge-resolved',   icon: '✅' },
    'Rejected':    { cls: 'badge-rejected',   icon: '❌' }
  };
  const s = map[status] || { cls: 'badge-pending', icon: '🕐' };
  return `<span class="badge ${s.cls}">${s.icon} ${status}</span>`;
}

// ── Format Date ───────────────────────────────────────────────────────────────
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function formatDateOnly(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ── Hamburger Menu ────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const ham = document.getElementById('hamburger');
  const nav = document.getElementById('navLinks');
  if (ham && nav) {
    ham.addEventListener('click', () => nav.classList.toggle('open'));
  }

  // Lightbox
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('lightbox-trigger')) {
      const lb = document.getElementById('lightbox');
      if (lb) {
        lb.querySelector('img').src = e.target.src;
        lb.classList.add('open');
      }
    }
    if (e.target.id === 'lightbox' || e.target.classList.contains('lightbox-close')) {
      const lb = document.getElementById('lightbox');
      if (lb) lb.classList.remove('open');
    }
  });
});
