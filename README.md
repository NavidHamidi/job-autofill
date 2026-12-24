# Job Autofill — ATS

A browser extension (Chrome/Edge/Firefox) that pre-fills job application forms
on job boards and applicant tracking systems: Greenhouse, Lever, Ashby,
SmartRecruiters, Workday, Jobvite, Recruitee, Breezy, Teamtailor, Jobleaver and
any other site through the active tab.

Your profile and CVs stay **stored locally in the browser**. No data is sent to
a server, and there is no telemetry or account.

## Features

- Profile: first name, last name, email, phone, address, city, postal code,
  country, work authorization, sponsorship, LinkedIn, GitHub, website, salary
  expectations, availability, languages and cover letter.
- Multiple CVs (PDF/DOC/DOCX), selected in the popup before filling.
- Fills text inputs, textareas and `<select>` elements using `autocomplete`,
  `name`, `id`, `label`, `aria-label`, `placeholder` and similar attributes.
- React-compatible: uses the native `value` setter, then dispatches `input` and
  `change` events.
- Handles iframes (`all_frames: true`) and injects into unlisted sites after a
  click on the extension (`activeTab` + `scripting`).
- Tries to attach the CV automatically through `DataTransfer` on
  `input[type=file]`. If the site's widget refuses it, the rest of the form is
  still filled and the CV can be attached manually.
- Never submits automatically: you review the fields and click the site's
  submit button yourself.

## Installation

### Chrome / Edge

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the repository folder.
4. Pin the **Job Autofill** icon to the toolbar.

### Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and select `manifest.json`.
3. For a permanent installation, use `about:addons` or a signed build; for
   development, the temporary add-on is enough.
4. Open the popup and click **Allow ATS sites** (labeled « Autoriser les sites
   ATS »). In Manifest V3, Firefox treats `host_permissions` as optional and
   asks for an explicit grant. Accept the prompt, then reload the application
   page. Chrome and Edge grant these permissions at install time.

The manifest also declares `data_collection_permissions.required = ["none"]`
for Firefox: the extension collects and transmits no data.

## Usage

1. Open the extension **options** (right-click the icon → Options, or the
   **Options / profile** button in the popup).
2. Fill in the profile and click **Save profile**.
3. Add one or more CVs in the **CVs to attach** section.
4. On an application page, click the extension icon, choose the CV, then click
   **Fill this page**.
5. Review the fields, answer custom questions, attach the CV manually if
   needed, and submit the form on the site.

### Importing a local profile

The import/export format is:

```json
{
  "profile": { "firstName": "…", "lastName": "…", "email": "…" },
  "cvs": [
    {
      "id": "cv-general",
      "label": "General CV",
      "name": "cv.pdf",
      "type": "application/pdf",
      "data": "<base64>"
    }
  ]
}
```

A `profile.example.json` file with placeholder values is included. For personal
use, keep a `.local/profile.local.json` file and copies of your CVs in
`.local/cv/`: **the entire `.local/` directory is ignored by Git**, so this
data is never committed to the public repository.

## Sites and adapters

Built-in adapters:

- `*.greenhouse.io`
- `*.lever.co`
- `*.ashbyhq.com`
- `*.smartrecruiters.com`
- `*.workday.com`, `*.myworkdayjobs.com`
- `*.jobvite.com`, `*.recruitee.com`, `*.breezy.hr`, `*.teamtailor.com`
- `*.jobleaver.com`, `*.jobleaver.io`

On other http(s) sites, the popup injects `content.js` into the active tab
after you click the extension (`activeTab` permission). Filling then relies on
the generic matcher.

## Known limitations

- Custom components (React/Ashby dropdowns, date pickers, conditional
  questions) are not always recognized by the generic matcher; per-site
  adapters exist for that.
- Workday and some multi-page forms need specific adapters; v1 fills the
  standard fields.
- File upload depends on the widget: `DataTransfer` works on standard
  `input[type=file]` elements; otherwise the CV still has to be attached by
  hand.
- ATS DOM structures change: adapters need testing and maintenance.
- No automatic submission and no CAPTCHA bypass.

## Privacy and permissions

- `storage` / `unlimitedStorage`: local profile and CVs.
- `activeTab` + `scripting`: inject the content script into the active tab
  after a click on the extension.
- `webNavigation`: list the tab's iframes so embedded forms can be filled.
- `host_permissions`: only the listed ATS domains.
- Firefox MV3: these `host_permissions` are optional and requested through the
  **Allow ATS sites** button in the popup (`permissions.request`). Chrome and
  Edge grant them at install time.
- No remote code, no network requests from the extension, no analytics.
  Firefox: `browser_specific_settings.gecko.data_collection_permissions` is
  declared as `none`.

⚠️ The exported JSON file contains your profile and CVs (base64): keep it
private. Never commit CVs to Git; `.gitignore` excludes `.local/`, `*.pdf`,
`*.doc`, `*.docx` and `*.local.json`.

## Development

No build step. Files:

| File | Purpose |
|---|---|
| `manifest.json` | Manifest V3, permissions, content scripts |
| `content.js` | Field matcher, React-safe filling, CV attachment, `JOB_AUTOFILL_FILL` message |
| `popup.html` / `popup.js` | CV selection, Fill button, on-demand injection |
| `options.html` / `options.js` | Profile, CVs, import/export |
| `profile.example.json` | Example without personal data |
| `icons/` | Extension logo: PNG 16/32/48/128 + PowerShell generator |

After changing files, reload the extension in `chrome://extensions` or
`about:debugging`, then reload the application page.

## License

MIT — see `LICENSE`.
