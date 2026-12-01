export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return escapeHtml(value);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function statusBadge(status) {
  const map = {
    Active: 'badge-success',
    Enrolled: 'badge-success',
    Completed: 'badge-info',
    Graduated: 'badge-info',
    'On Leave': 'badge-warning',
    Waitlisted: 'badge-warning',
    Suspended: 'badge-danger',
    Dropped: 'badge-danger',
    CREATE: 'badge-success',
    UPDATE: 'badge-info',
    DELETE: 'badge-danger',
  };
  const cls = map[status] || 'badge-neutral';
  return `<span class="badge ${cls}">${escapeHtml(status)}</span>`;
}

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 4200);
}

export function updateSortHeaders(tableId, sortBy, sortDir) {
  const table = document.getElementById(tableId);
  if (!table) return;
  table.querySelectorAll('th.sortable').forEach((th) => {
    th.classList.remove('sort-asc', 'sort-desc');
    if (th.dataset.sort === sortBy) {
      th.classList.add(sortDir === 'ASC' ? 'sort-asc' : 'sort-desc');
    }
  });
}

export function renderPagination(containerId, meta, onPageChange) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!meta || meta.total === 0) {
    container.innerHTML = '<span>Showing 0 records</span>';
    return;
  }

  const start = (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  container.innerHTML = `
    <span>Showing <strong>${start}–${end}</strong> of <strong>${meta.total}</strong> records</span>
    <div class="pagination-controls">
      <button class="btn btn-secondary btn-sm" data-page="${meta.page - 1}" ${meta.page <= 1 ? 'disabled' : ''}>← Prev</button>
      <span class="mono">Page ${meta.page} / ${meta.totalPages}</span>
      <button class="btn btn-secondary btn-sm" data-page="${meta.page + 1}" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next →</button>
    </div>
  `;

  container.querySelectorAll('button[data-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextPage = Number(btn.dataset.page);
      if (nextPage >= 1 && nextPage <= meta.totalPages) {
        onPageChange(nextPage);
      }
    });
  });
}

export function openConfirmModal({ title, message, confirmLabel = 'Delete' }) {
  const modal = document.getElementById('confirm-modal');
  const titleEl = document.getElementById('confirm-modal-title');
  const msgEl = document.getElementById('confirm-modal-message');
  const okBtn = document.getElementById('confirm-modal-ok');
  const cancelBtn = document.getElementById('confirm-modal-cancel');
  const closeBtn = document.getElementById('confirm-modal-close');

  titleEl.textContent = title;
  msgEl.textContent = message;
  okBtn.textContent = confirmLabel;
  modal.classList.remove('hidden');

  return new Promise((resolve) => {
    const cleanup = (result) => {
      modal.classList.add('hidden');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      closeBtn.removeEventListener('click', onCancel);
      resolve(result);
    };
    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);

    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
    closeBtn.addEventListener('click', onCancel);
  });
}
