document.addEventListener('DOMContentLoaded', () => {
  const {
    escapeHTML,
    formatDate,
    getStatusBadgeHTML,
    getCategoryBadgeHTML,
    apiRequest,
    copyText,
  } = window.AppUtils;

  // Form elements
  const complaintForm = document.getElementById('complaint-form');
  const titleInput = document.getElementById('title');
  const categorySelect = document.getElementById('category');
  const descriptionInput = document.getElementById('description');
  const titleCounter = document.getElementById('title-counter');
  const descCounter = document.getElementById('desc-counter');
  const submitBtn = document.getElementById('submit-btn');
  const submitAlert = document.getElementById('submit-alert');

  // Track elements
  const trackForm = document.getElementById('track-form');
  const trackInput = document.getElementById('track-id-input');
  const trackBtn = document.getElementById('track-btn');
  const trackClearBtn = document.getElementById('track-clear-btn');
  const trackAlert = document.getElementById('track-alert');
  const trackLoading = document.getElementById('track-loading');
  const trackResult = document.getElementById('track-result');

  // List elements
  const refreshBtn = document.getElementById('refresh-complaints-btn');
  const listAlert = document.getElementById('list-alert');
  const listLoading = document.getElementById('list-loading');
  const listEmpty = document.getElementById('list-empty');
  const complaintsList = document.getElementById('complaints-list');

  function showAlert(el, type, htmlContent) {
    el.className = `alert alert-${type}`;
    el.innerHTML = htmlContent;
    el.classList.remove('hidden');
  }

  function hideAlert(el) {
    el.classList.add('hidden');
    el.innerHTML = '';
  }

  function updateCharCounters() {
    titleCounter.textContent = `${titleInput.value.length} / 150`;
    descCounter.textContent = `${descriptionInput.value.length} / 2000`;
  }

  titleInput.addEventListener('input', updateCharCounters);
  descriptionInput.addEventListener('input', updateCharCounters);

  /**
   * Renders a complaint card inside the Submitted Complaints grid.
   */
  function createComplaintCardHTML(complaint) {
    return `
      <article class="complaint-card">
        <div class="complaint-card-top">
          <span class="complaint-id-pill">${escapeHTML(complaint.complaintId)}</span>
          ${getStatusBadgeHTML(complaint.status)}
        </div>
        <h3 class="complaint-card-title">${escapeHTML(complaint.title)}</h3>
        <p class="complaint-card-desc">${escapeHTML(complaint.description)}</p>
        <div class="complaint-card-meta">
          <span>${getCategoryBadgeHTML(complaint.category)}</span>
          <span>Submitted: ${escapeHTML(formatDate(complaint.createdAt))}</span>
        </div>
        <div class="complaint-card-meta" style="border-top: none; padding-top: 0;">
          <button
            type="button"
            class="btn btn-secondary btn-sm track-quick-btn"
            data-id="${escapeHTML(complaint.complaintId)}"
          >
            Track Status
          </button>
          <button
            type="button"
            class="btn btn-secondary btn-sm copy-quick-btn"
            data-id="${escapeHTML(complaint.complaintId)}"
          >
            Copy ID
          </button>
        </div>
      </article>
    `;
  }

  /**
   * Loads all submitted complaints from MongoDB via GET /api/complaints.
   */
  async function loadComplaints() {
    hideAlert(listAlert);
    listLoading.classList.remove('hidden');
    listEmpty.classList.add('hidden');
    complaintsList.classList.add('hidden');
    refreshBtn.disabled = true;

    try {
      const result = await apiRequest('');
      const complaints = Array.isArray(result.data) ? result.data : [];

      if (complaints.length === 0) {
        listEmpty.classList.remove('hidden');
      } else {
        complaintsList.innerHTML = complaints.map(createComplaintCardHTML).join('');
        complaintsList.classList.remove('hidden');
      }
    } catch (err) {
      showAlert(listAlert, 'error', escapeHTML(err.message));
    } finally {
      listLoading.classList.add('hidden');
      refreshBtn.disabled = false;
    }
  }

  /**
   * Tracks a single complaint by ID via GET /api/complaints/:id.
   */
  async function trackComplaintById(rawId) {
    const id = rawId.trim();
    if (!id) {
      showAlert(trackAlert, 'error', 'Please enter a valid Complaint ID.');
      trackResult.classList.add('hidden');
      return;
    }

    hideAlert(trackAlert);
    trackResult.classList.add('hidden');
    trackLoading.classList.remove('hidden');
    trackBtn.disabled = true;

    try {
      const result = await apiRequest(`/${encodeURIComponent(id)}`);
      const c = result.data;

      trackResult.innerHTML = `
        <div class="tracked-box">
          <div class="complaint-card-top" style="margin-bottom: 0.65rem;">
            <span class="complaint-id-pill">${escapeHTML(c.complaintId)}</span>
            ${getStatusBadgeHTML(c.status)}
          </div>
          <h3 class="complaint-card-title" style="margin-bottom: 0.45rem;">${escapeHTML(c.title)}</h3>
          <p class="complaint-card-desc" style="margin-bottom: 0.85rem;">${escapeHTML(c.description)}</p>
          <div class="complaint-card-meta">
            <span>Category: ${getCategoryBadgeHTML(c.category)}</span>
            <span>Created: ${escapeHTML(formatDate(c.createdAt))}</span>
            <span>Updated: ${escapeHTML(formatDate(c.updatedAt))}</span>
          </div>
        </div>
      `;
      trackResult.classList.remove('hidden');
      trackClearBtn.classList.remove('hidden');
    } catch (err) {
      showAlert(trackAlert, 'error', escapeHTML(err.message));
      trackClearBtn.classList.remove('hidden');
    } finally {
      trackLoading.classList.add('hidden');
      trackBtn.disabled = false;
    }
  }

  // Handle Complaint Submission
  complaintForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideAlert(submitAlert);

    const title = titleInput.value.trim();
    const category = categorySelect.value.trim();
    const description = descriptionInput.value.trim();

    if (title.length < 3) {
      showAlert(submitAlert, 'error', 'Complaint title must be at least 3 characters.');
      titleInput.focus();
      return;
    }

    if (!category) {
      showAlert(submitAlert, 'error', 'Please select a complaint category.');
      categorySelect.focus();
      return;
    }

    if (description.length < 10) {
      showAlert(submitAlert, 'error', 'Description must be at least 10 characters.');
      descriptionInput.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Submitting...';

    try {
      const result = await apiRequest('', {
        method: 'POST',
        body: JSON.stringify({ title, category, description }),
      });

      const created = result.data;

      showAlert(
        submitAlert,
        'success',
        `
          <div><strong>Complaint submitted!</strong> Your complaint is saved with status <strong>${escapeHTML(created.status)}</strong>.</div>
          <div class="id-highlight-row">
            <span>Your Tracking ID:</span>
            <span class="complaint-id-pill">${escapeHTML(created.complaintId)}</span>
            <button type="button" class="btn btn-secondary btn-sm" id="copy-created-id-btn">Copy ID</button>
          </div>
        `
      );

      const copyCreatedBtn = document.getElementById('copy-created-id-btn');
      if (copyCreatedBtn) {
        copyCreatedBtn.addEventListener('click', () => {
          copyText(created.complaintId, copyCreatedBtn);
        });
      }

      complaintForm.reset();
      updateCharCounters();
      await loadComplaints();
    } catch (err) {
      showAlert(submitAlert, 'error', escapeHTML(err.message));
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Complaint';
    }
  });

  // Handle Track Form Submit
  trackForm.addEventListener('submit', (event) => {
    event.preventDefault();
    trackComplaintById(trackInput.value);
  });

  trackClearBtn.addEventListener('click', () => {
    trackInput.value = '';
    hideAlert(trackAlert);
    trackResult.classList.add('hidden');
    trackResult.innerHTML = '';
    trackClearBtn.classList.add('hidden');
  });

  // Quick actions inside complaint cards
  complaintsList.addEventListener('click', (event) => {
    const trackQuickBtn = event.target.closest('.track-quick-btn');
    if (trackQuickBtn) {
      const id = trackQuickBtn.dataset.id;
      trackInput.value = id;
      trackComplaintById(id);
      trackInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const copyQuickBtn = event.target.closest('.copy-quick-btn');
    if (copyQuickBtn) {
      copyText(copyQuickBtn.dataset.id, copyQuickBtn);
    }
  });

  refreshBtn.addEventListener('click', loadComplaints);

  // Initial load from MongoDB
  updateCharCounters();
  loadComplaints();
});
