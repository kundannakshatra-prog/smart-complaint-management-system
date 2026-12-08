document.addEventListener('DOMContentLoaded', () => {
  const {
    escapeHTML,
    formatDate,
    getStatusBadgeHTML,
    getCategoryBadgeHTML,
    apiRequest,
  } = window.AppUtils;

  // Stat counters
  const statTotal = document.getElementById('stat-total');
  const statPending = document.getElementById('stat-pending');
  const statInProgress = document.getElementById('stat-in-progress');
  const statResolved = document.getElementById('stat-resolved');

  // Filter & toolbar controls
  const searchInput = document.getElementById('search-input');
  const categoryFilter = document.getElementById('category-filter');
  const statusFilter = document.getElementById('status-filter');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');
  const refreshBtn = document.getElementById('admin-refresh-btn');

  // Table & state containers
  const adminAlert = document.getElementById('admin-alert');
  const adminLoading = document.getElementById('admin-loading');
  const adminEmpty = document.getElementById('admin-empty');
  const tableWrapper = document.getElementById('admin-table-wrapper');
  const tableBody = document.getElementById('admin-table-body');

  // Modal elements
  const detailsModal = document.getElementById('details-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalComplaintId = document.getElementById('modal-complaint-id');
  const modalTitle = document.getElementById('modal-title');
  const modalBadges = document.getElementById('modal-badges');
  const modalDescription = document.getElementById('modal-description');
  const modalTimestamps = document.getElementById('modal-timestamps');

  let currentComplaints = [];
  let searchDebounceTimer = null;

  function showAdminAlert(type, message) {
    adminAlert.className = `alert alert-${type}`;
    adminAlert.textContent = message;
    adminAlert.classList.remove('hidden');
  }

  function hideAdminAlert() {
    adminAlert.classList.add('hidden');
    adminAlert.textContent = '';
  }

  function updateCounters(counts) {
    statTotal.textContent = counts.total ?? 0;
    statPending.textContent = counts.pending ?? 0;
    statInProgress.textContent = counts.inProgress ?? 0;
    statResolved.textContent = counts.resolved ?? 0;
  }

  function buildStatusOptions(currentStatus) {
    const statuses = ['Pending', 'In Progress', 'Resolved'];
    return statuses
      .map(
        (status) =>
          `<option value="${status}" ${status === currentStatus ? 'selected' : ''}>${status}</option>`
      )
      .join('');
  }

  function renderTable(complaints) {
    if (complaints.length === 0) {
      tableWrapper.classList.add('hidden');
      adminEmpty.classList.remove('hidden');
      tableBody.innerHTML = '';
      return;
    }

    adminEmpty.classList.add('hidden');
    tableBody.innerHTML = complaints
      .map(
        (c) => `
          <tr data-complaint-id="${escapeHTML(c.complaintId)}">
            <td>
              <span class="complaint-id-pill">${escapeHTML(c.complaintId)}</span>
            </td>
            <td>
              <p class="table-title">${escapeHTML(c.title)}</p>
              <p class="table-desc">${escapeHTML(c.description)}</p>
            </td>
            <td>${getCategoryBadgeHTML(c.category)}</td>
            <td class="status-badge-cell">${getStatusBadgeHTML(c.status)}</td>
            <td>
              <div>${escapeHTML(formatDate(c.createdAt))}</div>
              <div style="font-size: 0.76rem; color: var(--text-secondary);">
                Updated: ${escapeHTML(formatDate(c.updatedAt))}
              </div>
            </td>
            <td>
              <div class="status-control">
                <select
                  class="status-select"
                  aria-label="Update status for ${escapeHTML(c.complaintId)}"
                  data-id="${escapeHTML(c.complaintId)}"
                  data-previous="${escapeHTML(c.status)}"
                >
                  ${buildStatusOptions(c.status)}
                </select>
              </div>
            </td>
            <td>
              <button
                type="button"
                class="btn btn-secondary btn-sm view-details-btn"
                data-id="${escapeHTML(c.complaintId)}"
              >
                View
              </button>
            </td>
          </tr>
        `
      )
      .join('');

    tableWrapper.classList.remove('hidden');
  }

  /**
   * Fetches complaints & dashboard counters from MongoDB using active filters.
   */
  async function loadDashboard({ keepAlert = false } = {}) {
    if (!keepAlert) {
      hideAdminAlert();
    }

    adminLoading.classList.remove('hidden');
    adminEmpty.classList.add('hidden');
    tableWrapper.classList.add('hidden');
    refreshBtn.disabled = true;

    try {
      const params = new URLSearchParams();
      const search = searchInput.value.trim();
      const category = categoryFilter.value;
      const status = statusFilter.value;

      if (search) params.set('search', search);
      if (category && category !== 'All') params.set('category', category);
      if (status && status !== 'All') params.set('status', status);

      const query = params.toString();
      const result = await apiRequest(query ? `?${query}` : '');

      currentComplaints = Array.isArray(result.data) ? result.data : [];
      if (result.counts) {
        updateCounters(result.counts);
      }

      renderTable(currentComplaints);
    } catch (err) {
      showAdminAlert('error', err.message);
    } finally {
      adminLoading.classList.add('hidden');
      refreshBtn.disabled = false;
    }
  }

  /**
   * Updates complaint status via PATCH /api/complaints/:id/status and reloads counters/table.
   */
  async function handleStatusChange(selectEl) {
    const complaintId = selectEl.dataset.id;
    const previousStatus = selectEl.dataset.previous;
    const newStatus = selectEl.value;

    if (newStatus === previousStatus) return;

    selectEl.disabled = true;
    hideAdminAlert();

    try {
      const result = await apiRequest(`/${encodeURIComponent(complaintId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });

      showAdminAlert('success', result.message || `Updated ${complaintId} to ${newStatus}.`);
      await loadDashboard({ keepAlert: true });
    } catch (err) {
      selectEl.value = previousStatus;
      showAdminAlert('error', err.message);
    } finally {
      selectEl.disabled = false;
    }
  }

  function openDetailsModal(complaintId) {
    const complaint = currentComplaints.find((c) => c.complaintId === complaintId);
    if (!complaint) return;

    modalComplaintId.textContent = complaint.complaintId;
    modalTitle.textContent = complaint.title;
    modalBadges.innerHTML = `
      ${getCategoryBadgeHTML(complaint.category)}
      ${getStatusBadgeHTML(complaint.status)}
    `;
    modalDescription.textContent = complaint.description;
    modalTimestamps.innerHTML = `
      <span>Created: ${escapeHTML(formatDate(complaint.createdAt))}</span>
      <span>Last Updated: ${escapeHTML(formatDate(complaint.updatedAt))}</span>
    `;

    detailsModal.classList.remove('hidden');
  }

  function closeDetailsModal() {
    detailsModal.classList.add('hidden');
  }

  // Event listeners
  searchInput.addEventListener('input', () => {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      loadDashboard();
    }, 280);
  });

  categoryFilter.addEventListener('change', () => loadDashboard());
  statusFilter.addEventListener('change', () => loadDashboard());

  resetFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    categoryFilter.value = 'All';
    statusFilter.value = 'All';
    loadDashboard();
  });

  refreshBtn.addEventListener('click', () => loadDashboard());

  tableBody.addEventListener('change', (event) => {
    const selectEl = event.target.closest('.status-select');
    if (selectEl) {
      handleStatusChange(selectEl);
    }
  });

  tableBody.addEventListener('click', (event) => {
    const detailsBtn = event.target.closest('.view-details-btn');
    if (detailsBtn) {
      openDetailsModal(detailsBtn.dataset.id);
    }
  });

  modalCloseBtn.addEventListener('click', closeDetailsModal);
  detailsModal.addEventListener('click', (event) => {
    if (event.target === detailsModal) {
      closeDetailsModal();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !detailsModal.classList.contains('hidden')) {
      closeDetailsModal();
    }
  });

  // Initial load
  loadDashboard();
});
