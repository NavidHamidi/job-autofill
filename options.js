/* Job Autofill — options */
(() => {
  const api = globalThis.browser || globalThis.chrome;
  const $ = (id) => document.getElementById(id);

  const FIELDS = [
    'firstName', 'lastName', 'email', 'phone', 'address', 'city', 'postalCode', 'country',
    'workAuthorization', 'sponsorship', 'linkedin', 'github', 'website', 'salary',
    'availability', 'languages', 'coverLetter'
  ];

  let cvs = [];

  function status(el, message) {
    el.textContent = message || '';
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunk = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function readFileBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(arrayBufferToBase64(reader.result));
      reader.onerror = () => reject(reader.error || new Error('Lecture du fichier impossible'));
      reader.readAsArrayBuffer(file);
    });
  }

  function renderCvs() {
    const list = $('cv-list');
    list.replaceChildren();
    if (!cvs.length) {
      const li = document.createElement('li');
      li.textContent = 'Aucun CV enregistré.';
      li.className = 'muted';
      list.appendChild(li);
      return;
    }
    for (const cv of cvs) {
      const li = document.createElement('li');
      const left = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = cv.label || cv.name || 'CV';
      const details = document.createElement('div');
      details.className = 'muted';
      const size = cv.data ? Math.round((cv.data.length * 3) / 4 / 1024) : 0;
      details.textContent = `${cv.name || ''}${size ? ` — ~${size} Ko` : ''}`;
      left.appendChild(title);
      left.appendChild(details);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'danger';
      remove.textContent = 'Retirer';
      remove.addEventListener('click', () => removeCv(cv.id));
      li.appendChild(left);
      li.appendChild(remove);
      list.appendChild(li);
    }
  }

  async function persistCvs() {
    await api.storage.local.set({ cvs });
  }

  async function load() {
    const data = await api.storage.local.get(['profile', 'cvs']);
    const profile = data.profile || {};
    for (const field of FIELDS) {
      $(field).value = profile[field] || '';
    }
    cvs = Array.isArray(data.cvs) ? data.cvs : [];
    renderCvs();
    status($('import-status'), cvs.length
      ? `${cvs.length} CV enregistré(s), profil local.`
      : 'Profil local. Importe un JSON si tu en as un.');
  }

  async function save() {
    const profile = {};
    for (const field of FIELDS) {
      profile[field] = $(field).value.trim();
    }
    await api.storage.local.set({ profile });
    status($('status'), 'Profil enregistré dans ce navigateur.');
  }

  async function addCv() {
    const input = $('cv-file');
    const file = input.files && input.files[0];
    if (!file) {
      status($('cv-status'), 'Choisis un fichier PDF ou DOC.');
      return;
    }
    status($('cv-status'), 'Lecture du CV…');
    try {
      const data = await readFileBase64(file);
      const label = $('cv-label').value.trim() || file.name;
      cvs.push({
        id: `cv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label,
        name: file.name,
        type: file.type || 'application/pdf',
        data
      });
      await persistCvs();
      renderCvs();
      input.value = '';
      $('cv-label').value = '';
      status($('cv-status'), `CV ajouté : ${label}`);
    } catch (e) {
      status($('cv-status'), `Erreur : ${e.message || e}`);
    }
  }

  async function removeCv(id) {
    cvs = cvs.filter((cv) => cv.id !== id);
    await persistCvs();
    renderCvs();
    status($('cv-status'), 'CV retiré.');
  }

  async function importProfile() {
    const file = $('import-file').files && $('import-file').files[0];
    if (!file) {
      status($('import-status'), 'Choisis un fichier JSON.');
      return;
    }
    try {
      const text = await file.text();
      const obj = JSON.parse(text);
      if (!obj || typeof obj !== 'object' || !obj.profile || typeof obj.profile !== 'object') {
        throw new Error('Format attendu : { "profile": {…}, "cvs": [...] }');
      }
      const importedCvs = Array.isArray(obj.cvs)
        ? obj.cvs.filter((cv) => cv && cv.id && cv.data)
        : [];
      await api.storage.local.set({ profile: obj.profile, cvs: importedCvs });
      await load();
      status($('import-status'), `Importé : ${obj.profile.firstName || ''} ${obj.profile.lastName || ''} — ${importedCvs.length} CV.`);
    } catch (e) {
      status($('import-status'), `Erreur d’import : ${e.message || e}`);
    }
  }

  async function exportProfile() {
    const data = await api.storage.local.get(['profile', 'cvs']);
    const payload = {
      profile: data.profile || {},
      cvs: Array.isArray(data.cvs) ? data.cvs : []
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'job-autofill-profile.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status($('import-status'), 'Profil exporté (contient les CV : à garder privé).');
  }

  async function clearProfile() {
    if (!confirm('Effacer le profil et les CV stockés dans ce navigateur ?')) return;
    await api.storage.local.remove(['profile', 'cvs']);
    await load();
    status($('import-status'), 'Profil et CV effacés.');
  }

  $('save').addEventListener('click', save);
  $('cv-add').addEventListener('click', addCv);
  $('import-btn').addEventListener('click', importProfile);
  $('export-btn').addEventListener('click', exportProfile);
  $('clear-btn').addEventListener('click', clearProfile);

  load().catch((e) => {
    status($('import-status'), `Erreur : ${e.message || e}`);
  });
})();
