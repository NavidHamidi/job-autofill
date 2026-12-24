# Job Autofill — ATS

Extension de navigateur (Chrome/Edge/Firefox) pour préremplir les formulaires de
candidature des sites d'emploi et ATS : Greenhouse, Lever, Ashby,
SmartRecruiters, Workday, Jobvite, Recruitee, Breezy, Teamtailor, Jobleaver et
tout autre site via l'onglet actif.

Le profil et les CV restent **stockés localement dans le navigateur**. Aucune
donnée n'est envoyée à un serveur, aucune télémétrie, aucun compte.

## Fonctionnalités

- Profil : prénom, nom, email, téléphone, adresse, ville, code postal, pays,
  autorisation de travail, parrainage, LinkedIn, GitHub, site, prétentions
  salariales, disponibilité, langues, lettre de motivation.
- Plusieurs CV (PDF/DOC/DOCX), choisis dans le popup avant de remplir.
- Remplissage des champs texte, textarea et `<select>` à partir des attributs
  `autocomplete`, `name`, `id`, `label`, `aria-label`, `placeholder`, etc.
- Compatible avec les champs React : utilisation du setter natif de `value`
  puis événements `input` / `change`.
- Gestion des iframes (`all_frames: true`) et de l'injection sur un site non
  listé après clic sur l'extension (`activeTab` + `scripting`).
- Tentative de jointure automatique du CV via `DataTransfer` sur les
  `input[type=file]`. Si le widget du site refuse, le reste du formulaire est
  rempli et le CV peut être joint manuellement.
- Aucune soumission automatique : l'utilisateur relit et clique sur le bouton
  d'envoi du site.

## Installation

### Chrome / Edge

1. Ouvre `chrome://extensions` (ou `edge://extensions`).
2. Active **Mode développeur**.
3. **Charger l'extension non empaquetée** → sélectionne le dossier du dépôt.
4. Épingle l'icône **Job Autofill**.

### Firefox

1. Ouvre `about:debugging#/runtime/this-firefox`.
2. **Charger un module temporaire** → sélectionne `manifest.json`.
3. Pour une installation permanente, passe par `about:addons` ou une version
   signée ; en développement, le module temporaire est suffisant.
4. Ouvre le popup et clique sur **Autoriser les sites ATS** : en Manifest V3,
   Firefox considère les `host_permissions` comme optionnelles et demande une
   autorisation explicite. Accepte la demande, puis recharge la page de
   candidature. Chrome/Edge accordent ces permissions dès l'installation.

Le manifest déclare aussi `data_collection_permissions: ["none"]` pour Firefox :
l'extension ne collecte ni ne transmet aucune donnée.

## Utilisation

1. Ouvre les **options** de l'extension (clic droit sur l'icône → Options, ou
   bouton « Options / profil » du popup).
2. Renseigne le profil et clique sur **Enregistrer le profil**.
3. Ajoute un ou plusieurs CV dans la section **CV à joindre**.
4. Sur une page de candidature, clique sur l'icône de l'extension, choisis le
   CV, puis **Remplir cette page**.
5. Relis les champs, réponds aux questions custom et joins le CV manuellement
   si nécessaire, puis soumets le formulaire sur le site.

### Importer un profil local

Le format d'import/export est :

```json
{
  "profile": { "firstName": "…", "lastName": "…", "email": "…" },
  "cvs": [
    {
      "id": "cv-general",
      "label": "CV général",
      "name": "cv.pdf",
      "type": "application/pdf",
      "data": "<base64>"
    }
  ]
}
```

Un fichier `profile.example.json` est fourni avec des valeurs factices. Pour
un usage personnel, tu peux garder un fichier `.local/profile.local.json` et
des copies de CV dans `.local/cv/` : **tout `.local/` est ignoré par Git**, donc
ces données ne partent pas dans le dépôt public.

## Sites et adaptateurs

Adaptateurs intégrés :

- `*.greenhouse.io`
- `*.lever.co`
- `*.ashbyhq.com`
- `*.smartrecruiters.com`
- `*.workday.com`, `*.myworkdayjobs.com`
- `*.jobvite.com`, `*.recruitee.com`, `*.breezy.hr`, `*.teamtailor.com`
- `*.jobleaver.com`, `*.jobleaver.io`

Sur les autres sites http(s), le popup injecte `content.js` dans l'onglet actif
après ton clic (permission `activeTab`). Le remplissage repose alors sur le
matcher générique.

## Limites connues

- Les composants custom (dropdowns React/Ashby, dates, questions conditionnelles)
  ne sont pas toujours reconnus par le matcher générique : les adaptateurs
  par site sont là pour ça.
- Workday et certains formulaires multi-pages demandent des adaptations
  spécifiques ; la V1 remplit les champs standards.
- L'upload de fichier dépend du widget : le `DataTransfer` fonctionne sur les
  `input[type=file]` standards ; sinon le CV reste à joindre à la main.
- La structure DOM des ATS change : il faut tester et maintenir les
  adaptateurs.
- Pas de soumission automatique, pas de contournement de CAPTCHA.

## Confidentialité et permissions

- `storage` / `unlimitedStorage` : profil et CV locaux.
- `activeTab` + `scripting` : injection du script sur l'onglet actif après
  clic sur l'extension.
- `webNavigation` : lister les iframes de l'onglet pour remplir les formulaires
  embarqués.
- `host_permissions` : uniquement les domaines ATS listés.
- Firefox MV3 : ces `host_permissions` sont optionnelles et demandées via le
  bouton **Autoriser les sites ATS** du popup (`permissions.request`). Chrome
  et Edge les accordent à l'installation.
- Aucun code distant, aucune requête réseau de l'extension, aucun analytics.
  Firefox : `browser_specific_settings.gecko.data_collection_permissions`
  déclaré à `none`.

⚠️ Le fichier d'export JSON contient le profil et les CV (base64) : garde-le
privé. Les CV ne doivent jamais être commités dans Git ; `.gitignore` exclut
`.local/`, `*.pdf`, `*.doc`, `*.docx` et `*.local.json`.

## Développement

Aucun build. Fichiers :

| Fichier | Rôle |
|---|---|
| `manifest.json` | Manifest V3, permissions, content scripts |
| `content.js` | Matcher, remplissage React-safe, CV, message `JOB_AUTOFILL_FILL` |
| `popup.html` / `popup.js` | Choix du CV, bouton Remplir, injection à la demande |
| `options.html` / `options.js` | Profil, CV, import/export |
| `profile.example.json` | Exemple sans données personnelles |
| `icons/` | Logo de l'extension : PNG 16/32/48/128 + générateur PowerShell |

Après modification : recharger l'extension dans `chrome://extensions` ou
`about:debugging`, puis recharger la page de candidature.

## Licence

MIT — voir `LICENSE`.
