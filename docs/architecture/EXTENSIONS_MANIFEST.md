# Extensions: manifest and scan (implementation notes)

Notes for the **extension scan and manifest-based filtering** in the WebUI.

---

## Reference: API and samples

- **`extensions_samples/API.md`** — Section **"Extension manifest (auto-configuration)"**
  - Embedded block `<script type="application/json" id="esp3dext-manifest">...</script>`.
  - Fallback: `.json` file with the same name as the `.html`.
  - Fields: owner, version, name, target, supportedVersion, targetSystem, icon, refreshtime, etc. (required/optional).
  - Rules for `supportedVersion` (e.g. `3.*`, `3.2.*`) and `targetSystem` (marlin, 3d printer, cnc, sand table, etc.).

- **Sample manifests** in `extensions_samples/`: e.g. `esp3dext-capabilities.html`, `esp3dext-icons.html`, `esp3dext-modal.html`, etc.

---

## Overview

- **Where:** Settings → Interface → Extra content.
- **Behaviour:** Button **"Scan for extensions"** (S237) opens the modal **"Extensions"** (S96) that:
  1. Lists `<HostPath>extensions` on `HostTarget`, and on error `<HostPath>` (`ScanExtensions.js:166-229`). Kept: files whose name **starts** with `esp3dext-` and ends with `.html` or `.html.gz`, and directories whose name starts with `esp3dext-` (`ScanExtensions.js:29,48`).
  2. For each entry, fetches the **manifest**: embedded in the HTML first, same-name `.json` as fallback, for files and directories alike (`ScanExtensions.js:122-137`).
  3. Filters by **WebUI version** (`supportedVersion`, matched against `webUIVersion` in `src/targets/index.js`) and **target** (`targetSystem`).
  4. Shows a table with status: **Available** (S250) / **Installed** (S248) / **Unsupported** (S281) / **Rejected** (S249, the file or its manifest could not be read).
  5. User checks "Available" extensions and clicks **"Add selected"** (S254) to add them to Extra content.

---

## Manifest – required fields and filtering

See the full table in `extensions_samples/API.md` (Extension manifest section). Example: `esp3dext-capabilities.html`.

- **Required for scan to offer the extension:** `supportedVersion` and `targetSystem`, both non-empty (`Helpers/extensions.js:33-34`, `extraContentItem.js:127-132`). An empty `targetSystem` makes the extension incompatible; use `*` for any target.
- **Optional:** name (falls back to the file name, `ScanExtensions.js:55`), target, owner, version, github, description, icon (default `Package`), refreshtime. "Add selected" always creates a `panel` entry with refresh `0`, opened on start (`tabs/interface/index.js:388-397`): the manifest `target` and `refreshtime` are not used.
- **supportedVersion:** pattern such as `*`, `3.*`, `3.2.*`; segment-by-segment match against `webUIVersion` (`3.2.0`).
- **targetSystem:** string or array (comma-separated list); spaces are removed before matching. Accepted: `*`, category ids `3dprinter` / `cnc` / `sandtable` (written with or without spaces), target names `marlin` (also ESP3DLib / Marlin-embedded), `repetier`, `smoothieware`, `grbl` (CNC **and** sand table), `grblhal` (`src/targets/*/*/index.js`).

---

## Implementation (src/)

- **Helpers:** `parseEmbeddedManifest(htmlText)` in `src/components/Helpers` (or equivalent).
- **Scan UI:** `ScanExtensionsList` in `src/components/Controls/ScanExtensions.js` — list files, fetch manifests, filter, table with checkboxes, "Add selected".
- **ExtraContentItem:** for type `extension`, check manifest (`supportedVersion` + `targetSystem`) before displaying; otherwise an error toast: S282 `extension <name> not compatible (no valid manifest)` or S252 `extension <name> not compatible` (`extraContentItem.js:134,143,156`). A source starting with `http` is shown directly, without manifest check (`extraContentItem.js:224-229`).
- **Translations:** S96 (Extensions), S237 (Scan for extensions), S248 (Installed), S249 (Rejected), S250 (Available), S281 (Unsupported), S252 / S282 (not compatible toasts), S254 (Add selected), etc.
