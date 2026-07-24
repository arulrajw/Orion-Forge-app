document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('hackathon-form');
  const listContainer = document.getElementById('hackathon-list');
  const countPill = document.getElementById('tracker-count');
  const toggleFormBtn = document.getElementById('toggle-form-btn');
  const closeFormBtn = document.getElementById('close-form-btn');
  const formCard = document.getElementById('form-card');
  const searchInput = document.getElementById('search-input');
  const filterPhaseSelect = document.getElementById('filter-phase');

  let hackathons = JSON.parse(localStorage.getItem('orion_hackathons')) || [];
  let isFormOpen = false;

  function toggleMobileForm(show) {
    if (show === undefined) {
      isFormOpen = !isFormOpen;
    } else {
      isFormOpen = show;
    }

    if (isFormOpen) {
      formCard.classList.remove('is-collapsed');
      formCard.classList.add('is-open');
      toggleFormBtn.innerHTML = '<span class="toggle-icon">✕</span><span class="toggle-text">Close Form</span>';
      toggleFormBtn.classList.add('active');
      if (window.innerWidth <= 768) {
        setTimeout(() => {
          formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 50);
      }
    } else {
      formCard.classList.add('is-collapsed');
      formCard.classList.remove('is-open');
      toggleFormBtn.innerHTML = '<span class="toggle-icon">+</span><span class="toggle-text">Add Hackathon</span>';
      toggleFormBtn.classList.remove('active');
    }
  }

  if (toggleFormBtn) {
    toggleFormBtn.addEventListener('click', () => toggleMobileForm());
  }

  if (closeFormBtn) {
    closeFormBtn.addEventListener('click', () => toggleMobileForm(false));
  }

  if (searchInput) searchInput.addEventListener('input', renderHackathons);
  if (filterPhaseSelect) filterPhaseSelect.addEventListener('change', renderHackathons);

  // PWA Install & Modal Logic
  let deferredPrompt;
  const installAppBtn = document.getElementById('install-app-btn');
  const installModal = document.getElementById('install-modal');
  const closeInstallModalBtn = document.getElementById('close-install-modal');
  const dismissModalBtn = document.getElementById('dismiss-modal-btn');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installAppBtn) {
      installAppBtn.classList.add('prompt-ready');
    }
  });

  function openInstallModal() {
    if (installModal) {
      installModal.classList.add('is-active');
      installModal.setAttribute('aria-hidden', 'false');
    }
  }

  function closeInstallModal() {
    if (installModal) {
      installModal.classList.remove('is-active');
      installModal.setAttribute('aria-hidden', 'true');
    }
  }

  if (installAppBtn) {
    installAppBtn.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          deferredPrompt = null;
        }
      } else {
        openInstallModal();
      }
    });
  }

  if (closeInstallModalBtn) closeInstallModalBtn.addEventListener('click', closeInstallModal);
  if (dismissModalBtn) dismissModalBtn.addEventListener('click', closeInstallModal);

  if (installModal) {
    installModal.addEventListener('click', (e) => {
      if (e.target === installModal) closeInstallModal();
    });
  }

  renderHackathons();

  setInterval(updateTimers, 1000);

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const newHackathon = {
      id: Date.now().toString(),
      name: document.getElementById('hackathonName').value,
      platform: document.getElementById('platform').value || 'Unspecified',
      status: document.getElementById('status').value,
      phase: document.getElementById('phase').value || 'Ideation',
      deadline: document.getElementById('deadline').value,
      projectUrl: document.getElementById('projectUrl').value,
      notes: document.getElementById('notes').value
    };

    hackathons.push(newHackathon);
    saveAndRender();
    form.reset();

    if (window.innerWidth <= 768) {
      toggleMobileForm(false);
    }
  });

  function saveAndRender() {
    localStorage.setItem('orion_hackathons', JSON.stringify(hackathons));
    renderHackathons();
  }

  function renderHackathons() {
    const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const selectedPhase = filterPhaseSelect ? filterPhaseSelect.value : 'all';

    let filtered = hackathons.filter(h => {
      const matchesQuery = !query || 
        h.name.toLowerCase().includes(query) || 
        (h.platform && h.platform.toLowerCase().includes(query));
      
      const matchesPhase = selectedPhase === 'all' || (h.phase || 'Ideation') === selectedPhase;

      return matchesQuery && matchesPhase;
    });

    if (query || selectedPhase !== 'all') {
      countPill.textContent = `${filtered.length} of ${hackathons.length} ${hackathons.length === 1 ? 'Entry' : 'Entries'}`;
    } else {
      countPill.textContent = `${hackathons.length} ${hackathons.length === 1 ? 'Entry' : 'Entries'}`;
    }

    if (hackathons.length === 0) {
      listContainer.innerHTML = `
        <div class="empty-state">
          No hackathons added yet.<br/>Fill out the form to register your first event!
        </div>`;
      return;
    }

    if (filtered.length === 0) {
      listContainer.innerHTML = `
        <div class="empty-state">
          No hackathons match your search or phase filter.<br/>Try adjusting your search criteria!
        </div>`;
      return;
    }

    const now = Date.now();
    filtered.sort((a, b) => {
      const timeA = new Date(a.deadline).getTime();
      const timeB = new Date(b.deadline).getTime();
      const isExpiredA = !isNaN(timeA) && timeA <= now;
      const isExpiredB = !isNaN(timeB) && timeB <= now;

      if (isExpiredA !== isExpiredB) {
        return isExpiredA ? 1 : -1;
      }
      return (timeA || 0) - (timeB || 0);
    });

    const phaseIcons = {
      'Ideation': '💡',
      'Prototype / MVP Development': '🛠️',
      'Testing & Refinement': '🧪',
      'Final Submission Prep': '🚀',
      'Submitted / Under Review': '📋'
    };

    listContainer.innerHTML = filtered.map((h) => {
      const formattedStatusClass = h.status.replace(/\s+/g, '-');
      const phase = h.phase || 'Ideation';
      const formattedPhaseClass = phase.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const phaseIcon = phaseIcons[phase] || '📍';

      const deadlineTime = new Date(h.deadline).getTime();
      const isExpired = !isNaN(deadlineTime) && deadlineTime <= now;

      const formattedDate = !isNaN(deadlineTime) 
        ? new Date(h.deadline).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
        : h.deadline;

      return `
        <div class="hackathon-item ${isExpired ? 'is-expired' : ''}" data-id="${h.id}">
          <div class="item-header">
            <div class="item-title-group">
              <div class="item-title">${escapeHTML(h.name)}</div>
              <div class="item-platform">Platform: ${escapeHTML(h.platform)}</div>
            </div>
            <div class="badge-group">
              <span class="badge badge-${formattedStatusClass}">${escapeHTML(h.status)}</span>
              <span class="phase-chip phase-${formattedPhaseClass}">${phaseIcon} ${escapeHTML(phase)}</span>
            </div>
          </div>

          <div class="timer-container">
            <span class="timer-label">Deadline: ${formattedDate}</span>
            <span class="timer-value" id="timer-${h.id}">Calculating...</span>
          </div>

          ${h.notes ? `<div class="item-notes">${escapeHTML(h.notes)}</div>` : ''}

          <div class="item-footer">
            ${h.projectUrl ? `<a href="${escapeHTML(h.projectUrl)}" target="_blank" rel="noopener" class="link-btn">🔗 Project / Repo Link</a>` : '<span></span>'}
            <button onclick="deleteHackathon('${h.id}')" class="delete-btn">Remove</button>
          </div>
        </div>
      `;
    }).join('');

    updateTimers();
  }

  function updateTimers() {
    const now = Date.now();
    let needsReSort = false;

    hackathons.forEach((h) => {
      const timerElement = document.getElementById(`timer-${h.id}`);
      if (!timerElement) return;

      const cardElement = timerElement.closest('.hackathon-item');
      const target = new Date(h.deadline).getTime();
      const diff = target - now;

      if (diff <= 0) {
        timerElement.textContent = 'DEADLINE PASSED';
        timerElement.classList.add('expired');
        if (cardElement && !cardElement.classList.contains('is-expired')) {
          cardElement.classList.add('is-expired');
          needsReSort = true;
        }
      } else {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        let timeStr = '';
        if (days > 0) timeStr += `${days}d `;
        timeStr += `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;

        timerElement.textContent = timeStr;
        timerElement.classList.remove('expired');
        if (cardElement && cardElement.classList.contains('is-expired')) {
          cardElement.classList.remove('is-expired');
          needsReSort = true;
        }
      }
    });

    if (needsReSort) {
      renderHackathons();
    }
  }

  window.deleteHackathon = function(id) {
    if (confirm('Are you sure you want to remove this hackathon entry?')) {
      hackathons = hackathons.filter(h => h.id !== id);
      saveAndRender();
    }
  };

  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g,
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }
});
