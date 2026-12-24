/* Job Autofill — popup */
(() => {
  const api = globalThis.browser || globalThis.chrome;
  const $ = (id) => document.getElementById(id);
  const stateEl = $('profile-state');
  const cvEl = $('cv');
  const fillBtn = $('fill');
  const permsBtn = $('perms');
  const statusEl = $('status');

  // En MV3 Firefox, les host_permissions sont optionnelles : il faut les
  // demander dans un geste utilisateur. Chrome les accorde à l'installation.
  const ATS_ORIGINS = [
    'https://*.greenhouse.io/*',
    'https://*.lever.co/*',
    'https://*.ashbyhq.com/*',
    'https://*.smartrecruiters.com/*',
    'https://*.workday.com/*',
    'https://*.myworkdayjobs.com/*',
    'https://*.jobvite.com/*',
    'https://*.recruitee.com/*',
    'https://*.breezy.hr/*',
    'https://*.teamtailor.com/*',
    'https://*.jobleaver.com/*',
    'https://*.jobleaver.io/*'
  ];

  async function updatePerms() {
    if (!api.permissions) return true;
    try {
      const ok = await api.permissions.contains({ origins: ATS_ORIGINS });
      permsBtn.disabled = ok;
      permsBtn.textContent = ok ? 'Sites ATS autorisés' : 'Autoriser les sites ATS';
      return ok;
    } catch (_) {
      return true;
    }
  }

  async function requestPermissions() {
    try {
      const ok = await api.permissions.request({ origins: ATS_ORIGINS });
      await updatePerms();
      statusEl.textContent = ok
        ? 'Sites ATS autorisés. Tu peux remplir cette page.'
        : 'Autorisation refusée.';
    } catch (e) {
      statusEl.textContent = `Permissions : ${e.message || e}`;
    }
  }

  async function init() {
    const { profile, cvs } = await api.storage.local.get(['profile', 'cvs']);
    if (!profile || !profile.firstName || !profile.email) {
      stateEl.textContent = 'Profil non configuré. Ouvre les options pour le renseigner.';
      stateEl.classList.add('warn');
      fillBtn.disabled = true;
    } else {
      stateEl.textContent = `Profil : ${profile.firstName} ${profile.lastName || ''}`.trim();
      fillBtn.disabled = false;
    }

    cvEl.replaceChildren();
    const list = Array.isArray(cvs) ? cvs : [];
    if (!list.length) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'Aucun CV (texte seulement)';
      cvEl.appendChild(opt);
    } else {
      for (const cv of list) {
        const opt = document.createElement('option');
        opt.value = cv.id || '';
        opt.textContent = cv.label || cv.name || 'CV';
        cvEl.appendChild(opt);
      }
    }
    await updatePerms();
  }

  async function sendToFrames(tabId, message, frames) {
    let total = 0;
    let cvAttached = false;
    const errors = [];
    let any = false;
    for (const frame of frames) {
      try {
        const res = await api.tabs.sendMessage(tabId, message, { frameId: frame.frameId });
        if (res && res.ok) {
          any = true;
          total += res.filled || 0;
          if (res.cvAttached) cvAttached = true;
          if (Array.isArray(res.errors)) errors.push(...res.errors);
        }
      } catch (_) {
        // pas de content script dans cette frame
      }
    }
    return { any, total, cvAttached, errors };
  }

  async function fill() {
    fillBtn.disabled = true;
    try {
      if (!(await updatePerms())) {
        statusEl.textContent = 'Clique sur « Autoriser les sites ATS » puis réessaie.';
        return;
      }
      statusEl.textContent = 'Recherche du formulaire…';
      const [tab] = await api.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.id || !/^https?:/i.test(tab.url || '')) {
        statusEl.textContent = 'Cette page n’est pas une page web http(s).';
        return;
      }

      let frames = [];
      try {
        frames = (await api.webNavigation.getAllFrames({ tabId: tab.id })) || [];
      } catch (_) {}
      if (!frames.length) frames = [{ frameId: 0 }];

      const message = { type: 'JOB_AUTOFILL_FILL', cvId: cvEl.value || '' };
      let result = await sendToFrames(tab.id, message, frames);

      if (!result.any) {
        // Site hors liste ATS : injecter le content script dans l'onglet actif.
        try {
          await api.scripting.executeScript({
            target: { tabId: tab.id, allFrames: true },
            files: ['content.js']
          });
        } catch (_) {}
        result = await sendToFrames(tab.id, message, frames);
      }

      if (!result.any) {
        statusEl.textContent = 'Aucun formulaire reconnu ici. Ouvre la page de candidature puis réessaie.';
      } else {
        const cvText = result.cvAttached ? 'CV joint' : 'CV non joint';
        const errText = result.errors.length ? `\n${result.errors.slice(0, 2).join(' ; ')}` : '';
        statusEl.textContent = `Rempli : ${result.total} champ(s), ${cvText}.${errText}`;
      }
    } catch (e) {
      statusEl.textContent = `Erreur : ${e.message || e}`;
    } finally {
      fillBtn.disabled = false;
    }
  }

  fillBtn.addEventListener('click', fill);
  permsBtn.addEventListener('click', requestPermissions);
  $('options').addEventListener('click', () => api.runtime.openOptionsPage());
  init().catch((e) => {
    stateEl.textContent = `Erreur : ${e.message || e}`;
  });
})();
