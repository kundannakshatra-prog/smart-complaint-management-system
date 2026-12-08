/**
 * Shared frontend utilities for User View and Admin View.
 * Works whether served directly by Express (http://localhost:5000)
 * or opened via another local port (e.g. VS Code Live Server).
 */
window.AppUtils = (() => {
  const isExpressOrigin =
    window.location.protocol.startsWith('http') &&
    (window.location.port === '5000' || window.location.port === '');

  const API_BASE = isExpressOrigin
    ? '/api/complaints'
    : 'http://localhost:5000/api/complaints';

  /**
   * Escapes HTML special characters to prevent XSS when inserting user text.
   */
  function escapeHTML(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Formats an ISO date string into a clean readable local date & time.
   */
  function formatDate(isoDate) {
    if (!isoDate) return '—';
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  /**
   * Returns HTML for a styled complaint status badge.
   */
  function getStatusBadgeHTML(status) {
    const map = {
      Pending: 'badge-pending',
      'In Progress': 'badge-in-progress',
      Resolved: 'badge-resolved',
    };
    const badgeClass = map[status] || 'badge-pending';
    return `<span class="badge ${badgeClass}"><span class="badge-dot"></span>${escapeHTML(status)}</span>`;
  }

  /**
   * Returns HTML for a category badge.
   */
  function getCategoryBadgeHTML(category) {
    return `<span class="badge badge-category">${escapeHTML(category)}</span>`;
  }

  /**
   * Performs a JSON fetch request and throws a descriptive Error if it fails.
   */
  async function apiRequest(path = '', options = {}) {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const errorMessage =
        (payload && payload.message) ||
        `Request failed with status ${response.status}.`;
      throw new Error(errorMessage);
    }

    return payload;
  }

  /**
   * Copies text to clipboard and optionally updates a button label temporarily.
   */
  async function copyText(text, buttonEl) {
    try {
      await navigator.clipboard.writeText(text);
      if (buttonEl) {
        const original = buttonEl.textContent;
        buttonEl.textContent = 'Copied!';
        setTimeout(() => {
          buttonEl.textContent = original;
        }, 1600);
      }
    } catch {
      // Fallback ignored if clipboard permission is restricted
    }
  }

  return {
    API_BASE,
    escapeHTML,
    formatDate,
    getStatusBadgeHTML,
    getCategoryBadgeHTML,
    apiRequest,
    copyText,
  };
})();
