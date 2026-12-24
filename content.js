/* Job Autofill — content script
 * Remplit les champs reconnus d'un formulaire de candidature depuis le profil
 * stocké localement par l'extension. Ne soumet jamais le formulaire.
 */
(() => {
  if (globalThis.__jobAutofillLoaded) return;
  globalThis.__jobAutofillLoaded = true;

  const api = globalThis.browser || globalThis.chrome;

  const SITE_RULES = [
    {
      host: /(^|\.)greenhouse\.io$/,
      selectors: {
        '#first_name': 'firstName',
        '#last_name': 'lastName',
        '#email': 'email',
        '#phone': 'phone',
        '#country': 'country',
        '#location': 'city',
        '#resume': 'cv',
        'input[name="first_name"]': 'firstName',
        'input[name="last_name"]': 'lastName',
        'input[name="email"]': 'email',
        'input[name="phone"]': 'phone',
        'input[name="country"]': 'country',
        'input[name="location"]': 'city',
        'input[name="resume"]': 'cv',
        'input[type="file"]': 'cv'
      }
    },
    {
      host: /(^|\.)lever\.co$/,
      selectors: {
        'input[name="name"]': 'fullName',
        'input[name="email"]': 'email',
        'input[name="phone"]': 'phone',
        'input[name="resume"]': 'cv',
        'input[type="file"]': 'cv'
      }
    },
    {
      host: /(^|\.)ashbyhq\.com$/,
      selectors: {
        'input[name="name"]': 'fullName',
        'input[name="email"]': 'email',
        'input[name="phone"]': 'phone',
        'input[type="file"]': 'cv'
      }
    },
    {
      host: /(^|\.)jobleaver\.(com|io)$/,
      selectors: {}
    }
  ];

  function norm(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[_\-./]+/g, ' ')
      .replace(/[^a-z0-9 ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function fieldText(el) {
    const parts = [
      el.getAttribute('autocomplete'),
      el.getAttribute('name'),
      el.getAttribute('id'),
      el.getAttribute('placeholder'),
      el.getAttribute('aria-label'),
      el.getAttribute('title'),
      el.getAttribute('data-testid'),
      el.getAttribute('data-qa')
    ];
    if (el.labels) {
      for (const label of el.labels) parts.push(label.textContent);
    }
    const wrap = el.closest && el.closest('label');
    if (wrap) parts.push(wrap.textContent);
    const labelled = el.getAttribute && el.getAttribute('aria-labelledby');
    if (labelled) {
      for (const id of labelled.split(/\s+/)) {
        const node = document.getElementById(id);
        if (node) parts.push(node.textContent);
      }
    }
    return norm(parts.filter(Boolean).join(' '));
  }

  const RULES = [
    ['email', /\b(e ?mail|email|courriel|mail)\b/],
    ['phone', /\b(phone|telephone|tel|mobile|portable|cell|numero de telephone)\b/],
    ['linkedin', /\blinkedin\b/],
    ['github', /\bgithub\b/],
    ['website', /\b(website|portfolio|site web|site internet|web site|personal website|site perso)\b/],
    ['postalCode', /\b(postal code|zip code|code postal|postcode|zip)\b/],
    ['city', /\b(city|ville|commune|town)\b/],
    ['country', /\b(country|pays)\b/],
    ['address', /\b(address|adresse|street|rue|adresse postale)\b/],
    ['firstName', /\b(first name|given name|prenom|prenoms|fname|firstname)\b/],
    ['lastName', /\b(last name|family name|surname|nom de famille|lname|lastname)\b/],
    ['fullName', /\b(full name|nom complet|nom et prenom|name)\b/],
    ['salary', /\b(salary|salaire|remuneration|pretentions|pretentions salariales|expected salary)\b/],
    ['availability', /\b(availability|disponibilite|start date|date de debut|date de disponibilite)\b/],
    ['workAuthorization', /\b(work authorization|work authorisation|autorisation de travail|right to work|work permit|visa status)\b/],
    ['sponsorship', /\b(sponsor|sponsorship|parrainage)\b/],
    ['coverLetter', /\b(cover letter|lettre de motivation|motivation letter)\b/],
    ['languages', /\b(languages|langues|langue)\b/],
    ['lastName', /\bnom\b/]
  ];

  function matchKey(el) {
    const host = location.hostname || '';
    for (const rule of SITE_RULES) {
      if (!rule.host.test(host)) continue;
      for (const [selector, key] of Object.entries(rule.selectors)) {
        try {
          if (el.matches(selector)) return key;
        } catch (_) { /* sélecteur invalide */ }
      }
    }

    const auto = norm(el.getAttribute('autocomplete'));
    const autoMap = {
      'given name': 'firstName',
      'family name': 'lastName',
      'name': 'fullName',
      'email': 'email',
      'tel': 'phone',
      'tel national': 'phone',
      'street address': 'address',
      'address line 1': 'address',
      'address level 2': 'city',
      'postal code': 'postalCode',
      'country': 'country',
      'country name': 'country',
      'url': 'website'
    };
    if (autoMap[auto]) return autoMap[auto];

    const text = fieldText(el);
    if (!text) return null;
    const company = /\b(company|entreprise|societe|organization|organisation|employer)\b/.test(text);
    const password = /\b(password|mot de passe|username|user name|identifiant)\b/.test(text);
    for (const [key, regex] of RULES) {
      if (!regex.test(text)) continue;
      if (company && (key === 'firstName' || key === 'lastName' || key === 'fullName')) continue;
      if (password && key === 'fullName') continue;
      return key;
    }
    return null;
  }

  function setNativeValue(el, value) {
    const proto = el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(el, value);
    else el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    try { el.dispatchEvent(new FocusEvent('blur', { bubbles: false })); } catch (_) {}
  }

  function highlight(el) {
    try {
      el.style.outline = '2px solid #16a34a';
      el.style.outlineOffset = '2px';
      el.setAttribute('data-job-autofill', '1');
    } catch (_) {}
  }

  function valueFor(profile, key) {
    if (key === 'fullName') {
      return [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim();
    }
    return String(profile[key] || '').trim();
  }

  function fillField(el, value) {
    const tag = el.tagName;
    const type = (el.getAttribute('type') || '').toLowerCase();
    if (['file', 'hidden', 'submit', 'button', 'reset', 'password', 'checkbox', 'radio'].includes(type)) {
      return false;
    }
    if (el.disabled || el.readOnly) return false;
    if (el.offsetParent === null && el.getClientRects().length === 0) return false;

    if (tag === 'SELECT') {
      const target = norm(value);
      const option = [...el.options].find(
        (o) => norm(o.textContent) === target || norm(o.value) === target
      );
      if (!option) return false;
      el.value = option.value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      highlight(el);
      return true;
    }

    if (el.value && el.value.trim()) return false;
    setNativeValue(el, value);
    highlight(el);
    return true;
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function attachCv(cv) {
    if (!cv || !cv.data) return { attached: false, error: null };
    const inputs = [...document.querySelectorAll('input[type="file"]')].filter((i) => !i.disabled);
    if (!inputs.length) return { attached: false, error: null };

    let target = inputs.find((i) => /resume|cv|curriculum|vitae/.test(fieldText(i)));
    if (!target) target = inputs[0];
    if (target.files && target.files.length) return { attached: false, error: null };

    try {
      const bytes = base64ToBytes(cv.data);
      const file = new File([bytes], cv.name || 'cv.pdf', {
        type: cv.type || 'application/pdf'
      });
      const dt = new DataTransfer();
      dt.items.add(file);
      target.files = dt.files;
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.dispatchEvent(new Event('change', { bubbles: true }));
      highlight(target);
      return { attached: true, error: null };
    } catch (e) {
      return { attached: false, error: `CV: ${e.message || e}` };
    }
  }

  function fillForm(profile, cv) {
    let filled = 0;
    const errors = [];
    const elements = [...document.querySelectorAll('input, textarea, select')];
    for (const el of elements) {
      const type = (el.getAttribute('type') || '').toLowerCase();
      if (type === 'file') continue;
      const key = matchKey(el);
      if (!key || key === 'cv') continue;
      const value = valueFor(profile, key);
      if (!value) continue;
      try {
        if (fillField(el, value)) filled++;
      } catch (e) {
        errors.push(`${key}: ${e.message || e}`);
      }
    }
    const cvResult = attachCv(cv);
    if (cvResult.error) errors.push(cvResult.error);
    return { filled, cvAttached: cvResult.attached, errors };
  }

  api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || message.type !== 'JOB_AUTOFILL_FILL') return;
    (async () => {
      try {
        const { profile, cvs } = await api.storage.local.get(['profile', 'cvs']);
        if (!profile) {
          sendResponse({ ok: false, error: 'Profil non configuré' });
          return;
        }
        const cv = (cvs || []).find((c) => c.id === message.cvId) || (cvs || [])[0] || null;
        const result = fillForm(profile, cv);
        sendResponse({ ok: true, ...result });
      } catch (e) {
        sendResponse({ ok: false, error: String(e.message || e) });
      }
    })();
    return true;
  });
})();
