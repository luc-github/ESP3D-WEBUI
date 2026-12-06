# Creating Extensions

An extension is a single HTML file that runs inside the ESP3D WebUI as an iframe. It gets the WebUI's CSS/theme automatically and communicates with the WebUI via `postMessage`.

---

## File format and naming

### Flat file (simple extension)

```
esp3dext-<name>.html          plain HTML
esp3dext-<name>.html.gz       gzip-compressed (same content, smaller on flash)
```

The file must start with `esp3dext-`. Upload it to the `extensions/` subdirectory of the device filesystem, or to the root as a fallback.

### Subdirectory (extension with assets)

When an extension needs additional files (images, CSS, scripts), use a subdirectory:

```
extensions/
  esp3dext-<name>/
    esp3dext-<name>.html        main HTML file (same name as the directory + .html)
    esp3dext-<name>.json        sidecar manifest (optional — see below)
    assets/                     any extra files referenced by the HTML
```

The directory must start with `esp3dext-`. The WebUI scans for both flat files and directories; the main HTML inside the directory must share the exact same base name as the directory.

---

## Manifest

The manifest declares compatibility and metadata. It can be provided in two ways.

### Embedded manifest (recommended for flat files)

Embed the manifest directly in the HTML as a `<script>` block — no extra file needed:

```html
<script type="application/json" id="esp3dext-manifest">
{
  "name": "My Extension",
  "supportedVersion": "3.*",
  "targetSystem": "*"
}
</script>
```

### External sidecar manifest (optional fallback, flat files and subdirectories alike)

Place a JSON file alongside the HTML with the same base name:

| Layout | HTML file | Manifest file |
|---|---|---|
| Flat | `esp3dext-myplugin.html` | `esp3dext-myplugin.json` |
| Flat compressed | `esp3dext-myplugin.html.gz` | `esp3dext-myplugin.json` |
| Subdirectory | `esp3dext-myplugin/esp3dext-myplugin.html` | `esp3dext-myplugin/esp3dext-myplugin.json` |

When loading an extension, the WebUI first looks for an embedded manifest inside the HTML. If none is found, it fetches the sidecar JSON from the same location. If neither is present the extension is rejected.

The sidecar JSON contains only the manifest object — no wrapper:

```json
{
  "name": "My Extension",
  "owner": "MyName",
  "version": "1.0.0",
  "icon": "Tool",
  "target": "panel",
  "supportedVersion": "3.*",
  "targetSystem": "*"
}
```

---

## Minimal skeleton

```html
<script type="application/json" id="esp3dext-manifest">
{
  "name": "My Extension",
  "owner": "MyName",
  "version": "1.0.0",
  "github": "https://github.com/...",
  "description": "What this extension does.",
  "icon": "Tool",
  "target": "panel",
  "refreshtime": "0",
  "supportedVersion": "3.*",
  "targetSystem": "*"
}
</script>

<script type="text/javascript">
  function sendMessage(msg) {
    window.parent.postMessage(msg, '*');
  }

  function processMessage(eventMsg) {
    // handle eventMsg.data
  }

  window.onload = () => {
    window.addEventListener("message", processMessage, false);
  };
</script>

<div class="container">
  <!-- Your HTML here. WebUI CSS classes (btn, form-input, etc.) are available. -->
</div>
```

The WebUI injects its CSS and active theme into the iframe automatically — no stylesheet link needed.

A working example using a sidecar manifest and subdirectory layout is available in `docs/api/examples/esp3dext-helloworld/`.

---

## Manifest fields

The manifest is a `<script type="application/json" id="esp3dext-manifest">` block at the top of the file.

| Field | Required | Description |
|---|---|---|
| `name` | no | Display name shown in the extensions list (default: the file name without `esp3dext-` and `.html`) |
| `target` | no | Informational, see below |
| `supportedVersion` | yes, non-empty | WebUI version pattern, e.g. `3.*`, `3.2.*` |
| `targetSystem` | yes, non-empty | Target filter — see table below (empty = incompatible) |
| `owner` | no | Author name |
| `version` | no | Extension version (semver) |
| `github` | no | Repository or homepage URL |
| `description` | no | Short description |
| `icon` | no | Feather icon name (e.g. `Tool`, `Terminal`, `Camera`) — see icon list below; default `Package` |
| `refreshtime` | no | Informational: not used for extensions |

### `target` and `refreshtime`

**Add selected** always creates the entry as a `panel`, refresh `0`, opened on start (`tabs/interface/index.js:388-397`); the manifest `target` and `refreshtime` are not read. The user can then change the output in **Extra content**: `panel` (collapsible panel in the main area) or `page` (full-page tab). Refresh only applies to the `camera` and `image` types, not to extensions.

### `supportedVersion` patterns

| Pattern | Matches |
|---|---|
| `*` | Any version |
| `3.*` | Any 3.x version |
| `3.2.*` | Any 3.2.x version |

The pattern is matched segment by segment against `webUIVersion` in `src/targets/index.js` (`3.2.0` on branch 3.X); a missing pattern segment counts as `*`. Use `3.*` unless the extension needs a given minor version.

### `targetSystem` values

| Value | Target |
|---|---|
| `*` | All targets |
| `3d printer` | All 3D printer firmwares |
| `cnc` | All CNC firmwares |
| `sand table` | Sand table |
| `marlin` | Marlin, also ESP3DLib (Marlin-embedded) |
| `repetier` | Repetier |
| `smoothieware` | Smoothieware |
| `grbl` | GRBL, on CNC **and** on the sand table |
| `grblhal` | grblHAL specifically |

Multiple values: `"3d printer, cnc"` (or an array). Spaces are removed before matching, so `3dprinter` and `3d printer` are the same.

### Available icons

Common icons (from Feather Icons):

`Activity` `AlertCircle` `Anchor` `Aperture` `Award` `BarChart` `Bell` `BellOff` `Bluetooth` `Bookmark` `Box` `Camera` `Cast` `Clipboard` `Clock` `Cpu` `Crosshair` `Database` `Delete` `Download` `Droplet` `Edit` `Eye` `EyeOff` `File` `Filter` `Flag` `Globe` `Grid` `HardDrive` `Hash` `Heart` `HelpCircle` `Home` `Image` `Info` `Layers` `LifeBuoy` `List` `Loader` `Lock` `LogIn` `LogOut` `Mail` `MapPin` `Menu` `MessageSquare` `MinusCircle` `Monitor` `Moon` `Move` `PauseCircle` `Percent` `PlayCircle` `PlusCircle` `Power` `Printer` `Radio` `RefreshCw` `Repeat` `RotateCcw` `Save` `Scissors` `Send` `Server` `Settings` `Share` `Slash` `Sliders` `Smile` `Star` `StopCircle` `Sun` `Tag` `Target` `Terminal` `Thermometer` `Tool` `Trash2` `Upload` `Video` `VideoOff` `Volume` `VolumeX` `Wifi` `WifiOff` `Wind` `XCircle` `Zap` `ZapOff`

Additional icons for 3D printers and CNC: `Fan` `FeedRate` `FlowRate` `Extruder`

---

## Communication

All communication goes through `postMessage`. Every message sent **to** the WebUI follows this base structure:

```js
{
  type: '<message type>',   // mandatory — defines the action
  target: 'webui',          // mandatory — always 'webui'
  id: '<my-id>',            // optional  — used to match responses back to this extension
  noDispatch: true,         // optional  — suppress the WebUI's reply if you don't need it
  // ... type-specific fields
}
```

Messages received **from** the WebUI follow this structure:

```js
{
  type: '<message type>',
  id: '<id you sent>',
  content: {
    response: <result>,
    initiator: { /* original message */ }
  }
}
```

Every message from the WebUI is `{ type, content, id }` (`Helpers/html.js:18-25`). Answers are posted to **every** extension iframe, not only to the sender: filter incoming messages by `eventMsg.data.id` to only process replies meant for your extension.

The WebUI accepts a message only from an iframe of class `extensionContainer` (the extension frames) and with `target: 'webui'`; unknown types are ignored (`areas/extensionBridge.js:55-67,609-618`).

---

## Messages received from the WebUI (no request needed)

The WebUI automatically sends these messages to your extension:

### Connection and visibility notification

Sent when the iframe loads, and again whenever the extension is shown or hidden.

```js
{
  type: 'notification',
  content: {
    isConnected: true,   // whether the device is connected
    isVisible: true      // whether this panel is currently visible
  },
  id: '<your extension id>'
}
```

Use `isVisible` to pause/resume expensive work (polling, animations) when the panel is hidden. On load `isConnected` is always `true`. When the WebSocket connects or disconnects, every extension also gets `{ type: 'notification', content: { isConnected: true|false }, id: 'all' }` (`contexts/WsContext.js:164,170`).

### Firmware output

Every line from the firmware is also posted to the extensions: `{ type: 'stream' | 'core' | ..., content: <line> }`, without `id` (for example `targets/CNC/grblHAL/TargetContext.js:540`). Use it for terminal-like extensions.

---

## Sending commands to the device

### GCode / ESP command

```js
sendMessage({ type: 'cmd', target: 'webui', id: 'myext', content: '[ESP111]' })
```

Response:
```js
// success
{ type: 'cmd', id: 'myext', content: { status: 'success', response: '192.168.1.111', initiator: {...} } }
// error
{ type: 'cmd', id: 'myext', content: { status: 'error', error: 'Cannot connect', initiator: {...} } }
```

---

## HTTP requests through the WebUI

### Query (GET)

```js
sendMessage({
  type: 'query', target: 'webui', id: 'myext',
  url: 'files',
  args: { action: 'list', path: '/' }
})
// → GET /files?action=list&path=/
```

### Upload (POST)

```js
sendMessage({
  type: 'upload', target: 'webui', id: 'myext',
  url: 'files',
  content: [...],      // file as array
  size: 512,
  path: '/',
  filename: 'file.txt'
})
```

The WebUI sends a multipart POST to `url` (with `args` as query parameters) and these form fields, in this order (`areas/extensionBridge.js`):

| Field | Value |
|---|---|
| `path` | `path` |
| `<full name>S` | `size` (the firmware checks free space and the final size with it) |
| `myfiles` | the file, with `<full name>` as its multipart file name |

`<full name>` is built by the WebUI as the Files panel does (`components/Panels/filesTransfer.js`): `path`, then `/` if `path` does not end with `/`, then `filename`. An empty or missing `path` means the root. Examples: `path: '/extensions/'` or `path: '/extensions'` with `filename: 'file.txt'` give `/extensions/file.txt`; `path: '/'` or `path: ''` give `/file.txt`.

Where ESP3D 3.x writes the file (read in the ESP3D code, `upload-files.cpp` / `upload-SD-files.cpp`; **not tested**):

-   The file is written at the multipart file name, that is `<full name>`, so in the `path` directory. ESP3D itself uses the `path` field only with `createPath=true`, which this upload does not send: the directory must already exist.
-   Give only the file name in `filename`, not a path: `filename: '/extensions/file.txt'` with `path: '/'` would give `//extensions/file.txt`.
-   `<full name>S` is exactly the multipart file name, so the size check is done.

This behaviour (WebUI change of 2026-12-06) is **not tested** on a device yet.

Progress messages arrive with `content.status === 'progress'` and `content.progress`: a percentage from 0 to 100 with one decimal, computed by the browser from the bytes of the request body sent (`adapters/httpAdapter.js`), not from what the firmware has written.

### Download

```js
sendMessage({ type: 'download', target: 'webui', id: 'myext', url: 'preferences.json' })
// response.content.response is a blob — read with FileReader
```

---

## UI helpers

### Toast notification

```js
sendMessage({ type: 'toast', target: 'webui', content: { text: 'Done!', type: 'success' } })
sendMessage({ type: 'toast', target: 'webui', content: { text: 'Failed', type: 'error' } })
sendMessage({ type: 'toast', target: 'webui', content: { text: 'Info', type: 'default' } })
```

No response. `type` is used as a CSS modifier; a string `text` goes through the translation, so a translation key (e.g. `S153`) is shown translated.

### Sound notification

```js
sendMessage({ type: 'sound', target: 'webui', content: 'beep' })
sendMessage({ type: 'sound', target: 'webui', content: 'error' })
// Custom sequence: f = frequency (Hz), d = duration (ms)
sendMessage({ type: 'sound', target: 'webui', content: 'seq', seq: [{ f: 1046, d: 200 }, { f: 1318, d: 100 }] })
```

### Modal dialog

Only two styles are special: `input` (one text field) and `fields` (multiple fields). Any other value (e.g. `default`) shows a message with up to two buttons; `question` only changes the default icon (`HelpCircle`). `text` is rendered as HTML (after translation).

Other options: `icon` (Feather icon name), `value` (default text of the `input` field), `values` (values for the `fields` list), `bt1Id` / `bt2Id` (id of the validation button in `fields`), `validation: 'bt1' | 'bt2'` (for `input` and `fields`: the button that returns the typed data and keeps the modal open while a field has an error).

**Simple message:**
```js
sendMessage({
  type: 'modal', target: 'webui', id: 'modalpanel',
  content: {
    style: 'default', id: 'my_modal',
    title: 'Info', text: 'Operation complete.',
    bt1Txt: 'OK', response1: 'ok'
  }
})
```

**Question (two buttons):**
```js
sendMessage({
  type: 'modal', target: 'webui', id: 'modalpanel',
  content: {
    style: 'question', id: 'confirm_modal',
    title: 'Delete?', text: 'This cannot be undone.',
    bt1Txt: 'Delete', response1: 'delete',
    bt2Txt: 'Cancel', response2: 'cancel',
    hideclose: true
  }
})
// Response: eventMsg.data.content.response === 'delete' or 'cancel'
```

**Input (single text field):**
```js
sendMessage({
  type: 'modal', target: 'webui', id: 'modalpanel',
  content: {
    style: 'input', id: 'input_modal',
    title: 'New name', text: 'Enter a name:',
    value: '',
    validation: 'bt1',
    bt1Txt: 'OK', response1: 'ok',
    bt2Txt: 'Cancel', response2: 'cancel'
  }
})
// Response: eventMsg.data.content.response === 'ok', eventMsg.data.content.inputData = typed value
// (inputData is '' when the clicked button is not the validation one)
```

**Fields (multiple inputs):**
```js
sendMessage({
  type: 'modal', target: 'webui', id: 'modalpanel',
  content: {
    style: 'fields', id: 'fields_modal',
    title: 'Settings',
    validation: 'bt1',
    bt1Txt: 'Save', response1: 'save',
    bt2Txt: 'Cancel', response2: 'cancel',
    fields: [
      { id: 'speed',   type: 'number', label: 'Speed',  value: 100, min: '0', max: '200', append: 'mm/s' },
      { id: 'enabled', type: 'boolean', label: 'Enabled', value: true },
      { id: 'mode',    type: 'select',  label: 'Mode', value: 'fast', options: ['fast', 'slow', 'auto'] },
      { id: 'name',    type: 'text',    label: 'Name',  value: '', placeholder: 'My name' },
      { id: 'dims', type: 'group', label: 'Dimensions', value: [
          { id: 'w', type: 'number', label: 'Width',  value: 0 },
          { id: 'h', type: 'number', label: 'Height', value: 0 }
      ]}
    ]
  }
})
// Response: eventMsg.data.content.response === 'save', eventMsg.data.content.inputData = { speed: 150, enabled: false, ... }
// (inputData is '' when the clicked button is not the validation one)
```

Field types supported in modal: `text`, `number`, `boolean`, `select`, `group`.

---

## WebUI information

### Capabilities

Read connection info, features, settings, or data from another extension:

```js
sendMessage({ type: 'capabilities', target: 'webui', id: 'connection' })
sendMessage({ type: 'capabilities', target: 'webui', id: 'features' })
sendMessage({ type: 'capabilities', target: 'webui', id: 'interface' })
sendMessage({ type: 'capabilities', target: 'webui', id: 'settings' })
sendMessage({ type: 'capabilities', target: 'webui', id: 'extensions', name: 'my-other-ext' })
```

Response: `eventMsg.data.content.response` is an **object** (a copy of the WebUI data), no `JSON.parse()` needed. Exception: `extensions` with a `name` that has no saved data answers the string `"{}"`. `extensions` needs the `name` field.

The `connection` object holds the ESP800 fields plus fields added by the WebUI, not sent by the firmware: `HostTarget`, `HostUploadPath`, `HostDownloadPath` (`hooks/useSettings.js:234-240`) and `wsID` (`contexts/WsContext.js:85`).

### Translation

```js
// Single key
sendMessage({ type: 'translate', target: 'webui', id: 'transpanel', content: 'S153' })
// All translations
sendMessage({ type: 'translate', target: 'webui', id: 'transpanel', all: 'true' })
```

### Icon

```js
sendMessage({ type: 'icon', target: 'webui', id: 'Activity' })
// Response: eventMsg.data.content.response = '<svg ...>...</svg>'
```

---

## Persistent settings

Save and restore extension settings across sessions via `preferences.json`:

```js
// Save
sendMessage({
  type: 'extensionsData', target: 'webui', id: 'myextension',
  content: JSON.stringify({ speed: 150, mode: 'auto' })
})

// Read back — use capabilities
sendMessage({ type: 'capabilities', target: 'webui', id: 'extensions', name: 'myextension' })
```

Save answer: `{ type: 'extensionsData', content: { response: { status: 'success' | 'error' }, initiator }, id }`. The whole `preferences.json` is uploaded again to `HostTarget`, at `HostUploadPath`, with `createPath`.

---

## Communication between extensions

Send a message to other extensions. `targetid` is the `id` the message is delivered with; as for every message, all extensions receive it and each one filters on `id`:

```js
sendMessage({ type: 'dispatch', target: 'webui', id: 'myext', targetid: 'panel', content: 'hello' })
```

Received as `{ type: 'dispatch', content: { response: <content>, initiator: <sent message> }, id: <targetid> }`. No answer is sent to the sender.

Receiving extension:
```js
function processMessage(eventMsg) {
  if (eventMsg.data.type === 'dispatch' && eventMsg.data.id === 'panel') {
    console.log('from', eventMsg.data.content.initiator.id, ':', eventMsg.data.content.response)
  }
}
```

---

## Installing an extension

**Flat file layout:**
1. Upload `esp3dext-<name>.html` (and optionally `esp3dext-<name>.json`) to the `extensions/` directory on the device filesystem (root as fallback).

**Subdirectory layout:**
1. Create the directory `esp3dext-<name>/` on the device filesystem (inside `extensions/` or at root).
2. Upload `esp3dext-<name>.html` and, if used, `esp3dext-<name>.json` into that directory.
3. Upload any additional asset files into the same directory.

**Then in the WebUI:**

4. Go to **Settings → Interface → Extra content**.
5. Click **Scan for extensions** — the WebUI scans `<HostPath>extensions` (then `<HostPath>`) for `esp3dext-*` files and directories and shows their status: Available, Installed, Unsupported or Rejected (file or manifest unreadable).
6. Check the extensions you want and click **Add selected**.
7. Save settings.

---

## Practical example — query the file list

```html
<script type="application/json" id="esp3dext-manifest">
{
  "name": "File Browser",
  "owner": "Me",
  "version": "1.0.0",
  "icon": "HardDrive",
  "supportedVersion": "3.*",
  "targetSystem": "*"
}
</script>

<script type="text/javascript">
  function sendMessage(msg) { window.parent.postMessage(msg, '*'); }

  function listFiles() {
    sendMessage({ type: 'query', target: 'webui', id: 'filebrowser', url: 'files', args: { action: 'list', path: '/' } });
  }

  function processMessage(eventMsg) {
    const d = eventMsg.data;
    if (d.type === 'query' && d.id === 'filebrowser') {
      if (d.content.status === 'success') {
        const files = JSON.parse(d.content.response).files;
        document.getElementById('output').innerHTML = files.map(f => `<p>${f.name} (${f.size})</p>`).join('');
      } else {
        sendMessage({ type: 'toast', target: 'webui', content: { text: String(d.content.error), type: 'error' } });
      }
    }
    if (d.type === 'notification') {
      if (d.content.isVisible) listFiles(); // refresh when panel becomes visible
    }
  }

  window.onload = () => { window.addEventListener('message', processMessage, false); };
</script>

<div class="container">
  <button class="btn m-1" onclick="listFiles()">Refresh</button>
  <div id="output"></div>
</div>
```

---

## Using WebUI CSS components in an extension

The WebUI injects its full CSS (including the active theme) into every extension iframe. This means all Spectre CSS components — buttons, inputs, dropdowns, menus — are available without any extra stylesheet.

### Example: WebUI-style dropdown instead of native `<select>`

A native `<select>` works but looks like a system widget. Using `.dropdown` + `.menu` from Spectre CSS matches the WebUI look exactly and responds to the active theme.

```html
<script type="application/json" id="esp3dext-manifest">
{
  "name": "Capabilities",
  "icon": "Activity",
  "target": "panel",
  "supportedVersion": "3.*",
  "targetSystem": "*"
}
</script>

<script type="text/javascript">
  var currentId = 'connection';

  function sendMessage(msg) { window.parent.postMessage(msg, '*'); }

  function selectOption(value) {
    currentId = value;
    document.getElementById('selected_label').textContent = value;
    document.getElementById('dropdown_toggle').blur(); // close the menu
    document.getElementById('extensionNameInput').classList.toggle('d-none', value !== 'extensions');
  }

  function getCapabilities() {
    const name = document.getElementById('extension_name').value;
    sendMessage({ type: 'capabilities', target: 'webui', id: currentId, name });
  }

  function processMessage(eventMsg) {
    if (eventMsg.data.type === 'capabilities') {
      document.getElementById('output').textContent =
        JSON.stringify(eventMsg.data.content.response, null, 2);
    }
  }

  window.onload = () => { window.addEventListener('message', processMessage, false); };
</script>

<div class="container">
  <div class="form-group">
    <div class="dropdown">
      <a id="dropdown_toggle" class="btn dropdown-toggle" tabindex="0">
        <span id="selected_label">connection</span>
        <i class="icon icon-caret"></i>
      </a>
      <ul class="menu">
        <li class="menu-item"><a href="#" onclick="selectOption('connection'); return false;">connection</a></li>
        <li class="menu-item"><a href="#" onclick="selectOption('features');   return false;">features</a></li>
        <li class="menu-item"><a href="#" onclick="selectOption('interface');  return false;">interface</a></li>
        <li class="menu-item"><a href="#" onclick="selectOption('settings');   return false;">settings</a></li>
        <li class="menu-item"><a href="#" onclick="selectOption('extensions'); return false;">extensions</a></li>
      </ul>
    </div>
  </div>

  <div class="form-group d-none" id="extensionNameInput">
    <label class="form-label">Extension Name:</label>
    <input class="form-input" id="extension_name" type="text" value="my-ext">
  </div>

  <button class="btn m-1" onclick="getCapabilities()">Get Capabilities</button>
  <pre class="container m-2" id="output"></pre>
</div>
```

Key points:
- `tabindex="0"` on the toggle makes it focusable — Spectre CSS shows the menu on `:focus-within`
- `dropdown_toggle.blur()` on selection closes the menu without JS state management
- `d-none` / `classList.toggle` use the same Spectre utility class as the rest of the WebUI
- No stylesheet link needed — CSS is already injected by the WebUI
