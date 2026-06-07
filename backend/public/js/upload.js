document.addEventListener('DOMContentLoaded', async () => {
  if (!(await requireAuth())) return;
  bindNav();
  bindLogout();

  const fileInput = document.getElementById('datasetFile');
  const selectBtn = document.getElementById('selectFilesBtn');
  const uploadStatus = document.getElementById('uploadStatus');
  const recentList = document.getElementById('recentDatasets');
  const nameInput = document.getElementById('datasetName');
  const dropZone = document.getElementById('dropZone');

  selectBtn?.addEventListener('click', () => fileInput?.click());

  fileInput?.addEventListener('change', () => {
    if (fileInput.files?.[0]) uploadFile(fileInput.files[0]);
  });

  dropZone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('ring-2', 'ring-primary');
  });

  dropZone?.addEventListener('dragleave', () => {
    dropZone.classList.remove('ring-2', 'ring-primary');
  });

  dropZone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('ring-2', 'ring-primary');
    const file = e.dataTransfer?.files?.[0];
    if (file) uploadFile(file);
  });

  document.getElementById('newAnalysisBtn')?.addEventListener('click', () => {
    window.location.href = '/dashboard.html';
  });

  async function uploadFile(file) {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      uploadStatus.textContent = 'Only .csv files are supported.';
      return;
    }

    const datasetName = nameInput?.value.trim() || file.name.replace(/\.[^.]+$/, '');
    uploadStatus.textContent = 'Uploading and parsing dataset...';

    try {
      const result = await ArchitectAPI.uploadDataset(datasetName, file);
      uploadStatus.textContent = result.message || `Uploaded ${result.rowCount} rows.`;
      await loadRecent();
      const id = result.dataset_id;
      setTimeout(() => {
        window.location.href = `/summary.html?dataset=${id}`;
      }, 600);
    } catch (err) {
      uploadStatus.textContent = err.message;
      showToast(err.message, true);
    }
  }

  async function loadRecent() {
    try {
      const { data } = await ArchitectAPI.getDatasets();
      if (!recentList) return;

      if (!data?.length) {
        recentList.innerHTML = '<li class="text-sm text-on-surface-variant p-3">No datasets yet.</li>';
        return;
      }

      recentList.innerHTML = data
        .slice(0, 5)
        .map(
          (d) => `
      <li class="flex items-center justify-between p-3 bg-surface-container-low rounded-lg">
        <a class="flex items-center gap-3 flex-1" href="/dashboard.html?dataset=${d._id}">
          <span class="material-symbols-outlined text-primary/60">description</span>
          <span class="text-sm font-medium">${escapeHtml(d.dataset_name)}</span>
        </a>
        <span class="text-[10px] font-label opacity-40 uppercase">${d.file_size_mb ?? '—'} MB</span>
      </li>`
        )
        .join('');
    } catch (err) {
      if (recentList) recentList.innerHTML = `<li class="text-sm text-error p-3">${escapeHtml(err.message)}</li>`;
    }
  }

  await loadRecent();
});
