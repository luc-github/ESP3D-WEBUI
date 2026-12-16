# Config: Webpack flow and test server

This document describes the **webpack build flow** and the **test server** used during development. It is intended for maintenance and onboarding.

---

## Flow diagrams (Mermaid)

### Webpack: dev vs prod

```mermaid
flowchart LR
  subgraph env["Environment"]
    TARGET_ENV
    SUBTARGET_ENV
  end

  subgraph dev["Development (webpack.dev.js)"]
    E1["src/index.js"]
    E1 --> Babel["babel-loader"]
    E1 --> Sass["sass → css → style"]
    Babel --> OutDev["dist/main.bundle.js"]
    Sass --> OutDev
    HtmlDev["HtmlWebpackPlugin"]
    HtmlDev --> IndexDev["index.html"]
    OutDev --> IndexDev
    DevServer["DevServer :8088"]
    IndexDev --> DevServer
    DevServer -->|"proxy"| Server["Test server :8080"]
  end

  subgraph prod["Production (webpack.prod.js)"]
    E2["src/index.js"]
    E2 --> BabelP["babel-loader"]
    E2 --> SassP["sass → css → MiniCssExtract"]
    E2 --> Shrink["shrink-preferences-loader"]
    BabelP --> BuildJS["build/main.[hash].js"]
    SassP --> BuildCSS["build/main.css"]
    HtmlP["HtmlWebpackPlugin"]
    Purge["PurgeCSSPlugin"]
    InlineJS["HtmlInlineScriptPlugin"]
    InlineCSS["HTMLInlineCSSWebpackPlugin"]
    Gzip["Compression → .gz (Zopfli) + .br (Brotli)"]
    BuildJS --> InlineJS
    BuildCSS --> InlineCSS
    InlineJS --> Gzip
    InlineCSS --> Gzip
    Gzip --> Dist["dist/TARGET/SUBTARGET/index.html.gz + index.html.br"]
  end

  env --> dev
  env --> prod
```

### Webpack production pipeline (simplified)

```mermaid
flowchart TD
  A["Entry: src/index.js"] --> B["Resolve TargetDir / SubTargetDir"]
  B --> C["Loaders: babel, sass, shrink-preferences"]
  C --> D["CleanWebpackPlugin"]
  D --> E["MiniCssExtractPlugin"]
  E --> F["HtmlWebpackPlugin"]
  F --> G["PurgeCSSPlugin"]
  G --> H["Inline JS + CSS into index.html"]
  H --> I["TerserPlugin + HtmlMinimizerPlugin"]
  I --> J["Compression → index.html.gz (Zopfli) + index.html.br (Brotli)"]
  J --> K["dist/<target>/<subtarget>/index.html.gz + index.html.br"]
```

### Test server and dev session

```mermaid
flowchart TB
  subgraph npm["npm run dev-printer-marlin"]
    Nodemon["nodemon config/server.js"]
    WebpackServe["webpack serve"]
  end

  subgraph server["Test server (port 8080)"]
    Express["Express"]
    Express --> Config["GET /config"]
    Express --> Command["GET /command?cmd=..."]
    Express --> Files["POST/GET /files"]
    Express --> SDFiles["POST/GET /sdfiles"]
    Express --> Login["POST /login"]
    Command --> Target["config/targets/Printer3D/Marlin/index.js"]
    Target --> SendWS["SendWS()"]
    SendWS --> WS["WebSocket server :8089"]
    Express --> Static["Static: server/Printer3D/Marlin/Flash|SD"]
  end

  subgraph devserver["Webpack DevServer (port 8088)"]
    UI["index.html + main.bundle.js"]
    Proxy["proxy all → localhost:8080"]
    UI --> Browser["Browser"]
    Browser --> Proxy
  end

  Nodemon --> server
  WebpackServe --> devserver
  Proxy --> Express
  Browser -->|"WebSocket"| WS
```

### Request flow (browser → firmware sim)

```mermaid
sequenceDiagram
  participant B as Browser
  participant D as DevServer :8088
  participant S as Test server :8080
  participant T as config/targets/.../index.js
  participant W as WebSocket :8089

  B->>D: GET /config
  D->>S: proxy
  S->>T: configURI(req, res)
  T-->>S: JSON
  S-->>B: config

  B->>D: GET /command?cmd=M105
  D->>S: proxy
  S->>T: commandsQuery(req, res, SendWS)
  T->>W: SendWS("ok T:21.5 /0 ...")
  W-->>B: WS message
  T-->>S: res.send("")
  S-->>B: 200
```

---

## 1. Webpack flow

### Environment and entry

- **Environment variables** (set by npm scripts or `cross-env`):
  - `TARGET_ENV`: machine family — `Printer3D`, `CNC`, `SandTable`
  - `SUBTARGET_ENV`: firmware — e.g. `Marlin`, `Marlin-embedded`, `Repetier`, `Smoothieware` (Printer3D); `GRBL`, `grblHAL` (CNC/SandTable)
- **Single entry**: `src/index.js` (same for dev and prod).
- **Resolve aliases** (both dev and prod):
  - `TargetDir` → `src/targets/<TARGET_ENV>` (e.g. `src/targets/Printer3D`)
  - `SubTargetDir` → `src/targets/<TARGET_ENV>/<SUBTARGET_ENV>` (e.g. `src/targets/Printer3D/Marlin`)

The app imports from `TargetDir` and `SubTargetDir`, so the bundle only includes the chosen target/subtarget code.

### Files involved

| File | Role |
|------|------|
| **webpack.dev.js** | Development build: dev server (port 8088), proxy to test server (8080), source maps, CSS extracted to `[name].css`, no minification. |
| **webpack.prod.js** | Production build: minify, PurgeCSS, inline JS/CSS into HTML, compress to `dist/<target>/<subtarget>/index.html.gz` (Zopfli gzip) and `index.html.br` (Brotli), optional bundle analyzer. |
| **shrink-preferences-loader.js** | Webpack loader applied only to `preferences.json` under `src/targets/`. Shortens keys (e.g. `id`→`i`) to reduce bundle size. The runtime expands them via `src/components/Helpers/preferencesKeys.js`. |

### Development build (webpack.dev.js)

1. **Entry**: `src/index.js`.
2. **Output**: `dist/[name].bundle.js` (no hash).
3. **DevServer**:
   - Port **8088** (UI).
   - **Proxy**: all requests forwarded to `http://localhost:8080` (test server).
   - **Static**: `config/server/public` (optional static assets; directory may not exist).
   - **historyApiFallback**: SPA routing (serve index.html on 404).
4. **Loaders**:
   - **babel-loader** (preact preset) for `.js`/`.jsx`.
   - **sass-loader** → **css-loader** → **style-loader** for `.scss` (source maps on).
5. **Plugins**: `MiniCssExtractPlugin`, `HtmlWebpackPlugin` (template `src/index.html`, inject scripts/styles).
6. **Mode**: `development` (no minification, no drop_console).

So: `npm run dev-printer-marlin` starts webpack-dev-server on 8088 and (via concurrently) the test server on 8080. The UI talks to the firmware simulator through the proxy.

### Production build (webpack.prod.js)

1. **Entry**: `src/index.js`.
2. **Output**: `build/[name].[fullhash].js` (then inlined; see below).
3. **Loaders**:
   - **sass** → **css** → **MiniCssExtractPlugin.loader** (no style-loader).
   - **babel-loader** (preact).
   - **shrink-preferences-loader** for `src/targets/**/preferences.json`.
4. **Plugins (order matters)**:
   - `CleanWebpackPlugin`: wipe `build/`.
   - `MiniCssExtractPlugin`: emit `[name].css`.
   - `HtmlWebpackPlugin`: one `index.html` with script/link tags.
   - `PurgeCSSPlugin`: scan `src/**/*.js`, `src/**/*.jsx`, `src/index.html`; safelist tooltip, modal, dropdown, toast, etc.
   - If **ANALYZE ≠ 1**: `HtmlInlineScriptPlugin` (inline all JS into `index.html`), `HTMLInlineCSSWebpackPlugin` (inline CSS), then two `Compression` passes: Zopfli gzip (`@gfx/zopfli`, 15 iterations) → `build/../dist/<target>/<subtarget>/index.html.gz`, and Brotli level 11 → `.../index.html.br`. The uncompressed HTML is kept in `build/` (`deleteOriginalAssets: false`).
   - If **ANALYZE=1**: `BundleAnalyzerPlugin` only (no inlining/gzip), so the treemap shows the real main chunk.
5. **Optimization**:
   - **TerserPlugin**: `drop_console: true`, `drop_debugger: true`.
   - **HtmlMinimizerPlugin**: minify HTML (collapse whitespace, minify CSS/JS).
6. **Mode**: `production`.

Result: **dist/Printer3D/Marlin/index.html.gz** and **index.html.br** (or other target/subtarget), the same page with inlined, minified JS and CSS in two compressions. No separate chunk files in deployment.

### Scripts (package.json)

- **Dev**: `dev-<system>-<firmware>` (e.g. `dev-printer-marlin`) → `node config/dev.js <Target> <Subtarget> [secure] [auth] [root=<subdir>] [noflash] [nosd] [axes=<3..6>] [rotary=<axes>]`, which runs `server` (nodemon `config/server.js`) and `front` (webpack serve with `webpack.dev.js`) under `concurrently`, plus Caddy in secure mode (see §2bis). `npm run dev` without arguments defaults to `Printer3D/Marlin`. npm forwards extra arguments directly (no `--` needed), and flags can be combined in any order, e.g. `npm run dev-cnc-grblhal secure auth root=www`:
  - `secure`: HTTPS front via Caddy (see §2bis).
  - `auth`: enable authentication — sets `AUTH=1` for the mock and the target (login `admin`/`admin`; see §2ter).
  - `root=<subdir>`: override the target web root (HostPath), e.g. `root=www` simulates a `HostPath=/www` system — sets `WEBROOT` for the mock; the fixtures directory is created if missing.
  - `noflash`: no flash file system, web files on the SD card.
  - `nosd`: no SD card (with `noflash`: nothing stored).
  - `axes=<3..6>`: CNC targets only, number of axes (X Y Z A B C).
  - `rotary=<all|none|letters>`: grblHAL only, rotary axes reported in `$376` (default A B C), e.g. `axes=5 rotary=A`.
- **Build**: `printer-marlin`, `cnc-grbl`, etc. → same env vars, `webpack --config config/webpack.prod.js`.
- **Analyze**: `ANALYZE=1` with the same env and prod config to get the bundle treemap (no inlining). For a scriptable alternative (CI, grepping), `webpack --config config/webpack.prod.js --json=build/stats.json` writes the full module statistics without starting the analyzer server.

### Other config scripts (not webpack)

- **buildtemplate.js** / **buildlangpack.js**: build language packs (merge base + target + subtarget translations, output to `languages/`). Used by npm scripts like `buildlangpack`.
- **checkpack.js**: compare a language pack to a reference template (key coverage).
- **pack.js**: minify + gzip a single HTML file (e.g. extension); `npm run package target=<path>`.

---

## 2. Test server (firmware simulator)

### Role

The **test server** (`config/server.js`) runs on **port 8080** and simulates the HTTP + WebSocket behaviour of an ESP3D-backed firmware so the WebUI can be developed without a real device.

### Architecture

- **Express** (port 8080): static files, upload, and API routes.
- **WebSocket server** (port **8089**): pushes “serial-like” messages (e.g. temperature, file list) to the client.
- **Target/subtarget**: chosen via `TARGET_ENV` and `SUBTARGET_ENV` (same as webpack). The server:
  - Serves files from **`server/<target>/<subtarget>/`** (e.g. `server/Printer3D/Marlin/`), with **Flash** and **SD** subdirs (created if missing).
  - Loads **`config/targets/<target>/<subtarget>/index.js`**, which exports:
    - `commandsQuery(req, res, SendWS)` — handles `/command` and drives WebSocket replies.
    - `configURI(req, res)` — handles `/config` (e.g. preferences/capabilities).
    - `getLastconnection`, `hasEnabledAuthentication` — auth/session (optional); `hasEnabledAuthentication` reflects the `AUTH=1` env var (see §2ter).
  - Implements **`/files`**, **`/sdfiles`** (list/upload/delete/create dir) against `server/<target>/<subtarget>/Flash` and `SD`.
  - Implements **`/login`** (if auth enabled), **`/updatefw`** (stub).

So: **one server process**, one **target/subtarget** per run; behaviour is switched by the loaded `config/targets/.../index.js`. For protocol and response format, see esp3d.io and the firmware docs; the test server behaviour is defined in `config/targets/<target>/<subtarget>/index.js` and `config/server.js`.

### What the target module does (e.g. Marlin)

- **commandsQuery**: parses `req.query.cmd` or URL, and:
  - Returns or sends via `SendWS()` canned responses for a set of commands (e.g. `M114`, `M20`, `M105`, `G28`, `SIM:...`, `PING`).
  - May maintain state (e.g. temperatures, positions) and reply with realistic strings (e.g. `ok T:21.5 /0 B:20 /0 ...`).
- **configURI**: returns JSON for `/config` (connection, features, etc.) so the UI can bootstrap.
- **loginURI** (if used): login handler for the target.

Each target (Marlin, Repetier, Smoothieware, GRBL, grblHAL) has its own **config/targets/…/index.js** with command set and response format adapted to that firmware.

### DevServer static

- **webpack.dev.js** sets `devServer.static.directory` to **`config/server/public`**. If that folder exists, dev server serves it at the root; otherwise it has no effect. The **main** backend is the proxy to port 8080 (and WS to 8089).

---

## 2bis. Secure (HTTPS) dev mode

`npm run dev-<system>-<firmware> secure` (e.g. `npm run dev-cnc-grblhal secure`) starts the same mock + dev server, plus **Caddy** as an HTTPS front (`config/Caddyfile`). This reproduces a WebUI served behind an HTTPS reverse proxy, like the firmware's own TLS setups.

### Prerequisite: Caddy

- Install Caddy: `winget install CaddyServer.Caddy`, or set the **`CADDY`** env var to the full path of `caddy.exe`. The launcher also probes the winget install folder (`%LOCALAPPDATA%\Microsoft\WinGet\Packages\CaddyServer.Caddy*`), which covers terminals started before the PATH update.
- On **first run**, Caddy creates its local CA and asks to install it in the Windows trust store (confirm the dialog). After that, Chrome/Edge show **no certificate warning** for `https://localhost`.

### Ports

| URL | Proxied to | Purpose |
|-----|-----------|---------|
| `https://localhost:8443` | webpack dev server **:8088** | Dev UI over HTTPS (entry point in secure mode) |
| `https://localhost` (443) | webpack dev server **:8088** | Same, default port — mimics a reverse proxy without explicit port; `http://localhost` redirects to https |
| `https://localhost:8445` | mock HTTP server **:8080** | Packaged files (`Flash/index.html.br` / `.gz`) over HTTPS |
| `wss://localhost:8444` | mock WebSocket **:8089** | Secure WebSocket |

In secure mode the launcher sets `SECURE=1` and **`WS_PUBLIC_PORT=8444`**, so the mock reports `WebSocketPort: 8444` in `/config` and the UI connects to `wss://localhost:8444` — exactly like a firmware reporting its own WS port. Consequently the plain `http://localhost:8088` URL has **no working WebSocket** in this mode; use `https://localhost:8443`.

The dev server also forces its HMR client socket to `wss://localhost:8443/ws` in secure mode — otherwise the browser derives an `https` page + plain port mix and loops on `ERR_SSL_PROTOCOL_ERROR`.

### What secure mode is for

- UI behaviour on an **https** page with a **wss** socket (mixed-content rules, `WsContext` port selection).
- **Brotli** serving: browsers only advertise `br` in `Accept-Encoding` over HTTPS, so the `.br` path of the mock (and of the firmware) is only exercised through Caddy — over plain HTTP you always get `.gz`.
- Firmware-reported `WebSocketPort` vs page port combinations (e.g. page on 443, WS on 8444).

---

## 2ter. What the mock can and cannot test

### Environment variables

| Variable | Effect |
|----------|--------|
| `TARGET_ENV` / `SUBTARGET_ENV` | Machine family / firmware — selects `config/targets/<target>/<subtarget>/index.js` and `server/<target>/<subtarget>/` (set by the `dev-*` scripts). |
| `MOCK_VERBOSE=1` | Logs every `/command` URL and every WebSocket message received. |
| `SECURE=1` | Set by the launcher in secure mode: dev server opens `https://localhost:8443` and fixes the HMR socket URL. |
| `WS_PUBLIC_PORT` | Port reported as `WebSocketPort` by the mock (8444 in secure mode, 8089 otherwise). |
| `CADDY` | Full path to `caddy.exe` if not in PATH. |
| `AUTH=1` | Enable authentication — set by the launcher `auth` flag. All targets honor it; ESP800 reports `Authentication: Enabled`. |
| `WEBROOT` | Override the target web root / HostPath (e.g. `/www`) — set by the launcher `root=` flag (normalized: leading slash added, trailing slash stripped); ESP800 reports it as `HostPath` and the fixtures directory is created if missing. |
| `PORT` | Override the mock HTTP port (default 8080). |

### Can be tested

- All HTTP routes: `/command`, `/config`, `/files`, `/sdfiles` (list / upload / delete / mkdir), `/login`, `/updatefw` (stub), static serving.
- WebSocket push (status reports, `SendWS` messages, `PING:` session keep-alive when auth is enabled).
- `.gz` / `.br` packaged serving (`.br` only over HTTPS, see §2bis).
- grblHAL-style web root: when a target exports `webRoot` (grblHAL: `"/www"`), the mock behaves like that firmware — the `/files` API and the default document are rooted at `Flash/www/`, while static URLs (`/www/…`) and uploads use the real filesystem path. Fixtures must mirror the firmware layout (web content under `server/<target>/<subtarget>/Flash/www/`). Full path-convention memo: [hostpath_files_api.md](hostpath_files_api.md).
- Authentication, enabled with the `auth` launcher flag (`AUTH=1`): login `admin`/`admin`; until login, `/command`, `/config`, `/files`, `/sdfiles` and `/updatefw` answer **401** and the WebSocket only accepts `PING` (answered with the full keep-alive window `PING:60000:60000`); logout returns to 401. When auth is disabled, any login is accepted. The startup log recaps the active options (target, auth, web root, ports).
- Extensions hosted under `Flash/ext/…`, 404 behaviour (e.g. missing `preferences.json`), upload flows.

### Cannot be tested (limits)

- **Not a real firmware**: only the commands implemented in `config/targets/<target>/<subtarget>/index.js` answer; anything else returns `error:unknown command` (HTTP 200). Responses are canned, not computed.
- **No real serial / streaming semantics**: the real ESP3D HTTP server is synchronous and accepts **one query at a time**; the mock (Express) accepts everything concurrently. Timing, latency and back-pressure issues do not show up here.
- **No real filesystem limits**: total sizes are hardcoded for the occupation display (SD = 4 GB, Flash = 1.31 MB); no quota, no SPIFFS/LittleFS failure modes.
- **No real TLS on the mock itself**: TLS is Caddy's; the mock only ever sees plain HTTP.
- **Simplified multi-client**: `currentID`/`activeID` is a simple counter, not the firmware's session logic.

For protocol details and per-target command coverage, see `config/targets/<target>/<subtarget>/index.js` (and its `commands.json` when present).

---

## 3. Test server: possible improvements

These ideas can make the simulator **smarter** and **more useful** for development and debugging.

### 3.1 Command coverage and discoverability *(partially implemented)*

- **Central list of supported commands**: Per-target list in JSON (e.g. `config/targets/Printer3D/Marlin/commands.json`) with `cmd`, `description`, and `exampleResponse`. Reduces duplication and documents what the UI can rely on. *(Done for Marlin; other targets can add a `commands.json` in the same way.)*
- **Fallback handler**: Unknown commands no longer fall through silently. If no target handler sends a response, the server responds with `error:unknown command\n` (HTTP 200) and, when `MOCK_VERBOSE=1`, logs the command. *(Implemented in `config/server.js`; each target’s `commandsQuery` no longer ends with a default `ok`.)*
- **Optional “verbose” mode**: Set env **`MOCK_VERBOSE=1`** to log every incoming `/command` URL and every WebSocket message received. Example: `MOCK_VERBOSE=1 npm run dev-printer-marlin`.

### 3.2 Stateful, consistent behaviour *(partially implemented for Marlin)*

- **Shared state**: In `config/targets/Printer3D/Marlin/index.js`, a `state.position` object (X, Y, Z, E) is updated by `G0`/`G1` and read by `M114`. Temperatures were already in a shared object and updated by `M104`/`M140`/`M141`; `M105` reads from it. So multiple panels and refreshes stay consistent for position and temperatures.
- **SD file list from disk**: The server passes a `context` object to `commandsQuery(req, res, SendWS, context)` with `getSDList(path)` and `getFlashList(path)` that read from `server/<target>/<subtarget>/SD` and `Flash`. The Marlin target uses `context.getSDList("/")` for `M20`, `M20 L`, and `M20 1:` when available, so the listed files match the real SD directory. Other targets can adopt the same pattern (optional 4th argument).
- **SD print job**: `M23 <file>` selects a file, `M24` starts or resumes, `M25` pauses, `M524` aborts. `M27` reports the progress of this job (`SD printing byte n/100000`, simulated over 10 minutes; `Not SD printing` without a job; `Done printing file` at the end), `M27 C` the selected file (`Current file: ...` or `(no file)`), `M31` the job print time.
- **Marlin-embedded (ESP3DLib) shares the Marlin mock**: `config/targets/Printer3D/Marlin-embedded/index.js` calls the Marlin `commandsQuery` with an optional 5th argument `overrides(url, res, SendWS, context)`, called after the authentication check; it answers only `ESP800` (ESP3DLib version, shared SD, socket protocol) and `ESP420`, everything else (G-code, SD job, ESP400…) comes from the Marlin mock and its `commands.json`.

### 3.2bis Mock strategy by target type

**Printer3D (Marlin, Repetier, etc.)**

- **Stateful (priority)**:
  - **Temperatures**: heating / cooling simulation (already in place: `updateTemperature`, targets M104/M140/M141, read by M105). Needed so the UI shows realistic curves.
  - **Position**: shared state updated by G0/G1, read by M114 (already in place for Marlin).
- **Other commands**: keep the existing canned answers (M20, M115, M503, ESP*, etc.); no need to make everything stateful.

**CNC (GRBL, grblHAL)**

- **More complex**: the **status** (poll `?` or equivalent) puts everything on one line: position (MPos, WCO), pins (Pn:), spindle (M3/M4/M5), coolant (M7/M8/M9), etc. The goal is a **shared state** (position, spindle on/off, coolant, pins) updated by the commands (G0/G1, M3/M4/M5, M7/M8/M9, etc.), from which the **status answer** is built at each poll, so the UI stays consistent.
- **ESP commands** (ESP800, ESP400, ESP401, ESP420, etc.): keep the current canned answers (JSON / text), as for Printer3D.

### 3.1bis Compressed file preference (.br / .gz)

- **Like the firmware**: for any GET under the Flash root (main app or **extensions**), the server picks the compressed variant of the file in `server/<target>/<subtarget>/Flash/`:
  1. **`.br`** when the browser advertises `br` in `Accept-Encoding` — which browsers only do **over HTTPS**, so in practice this path is exercised via the secure mode (§2bis);
  2. otherwise **`.gz`** when present (`Content-Encoding: gzip`);
  3. otherwise the uncompressed file (fallthrough to `express.static`).
- Examples: `toto.html` → `toto.html.br`/`toto.html.gz`, `/` → `index.html.br`/`index.html.gz`, extensions e.g. `/ext/MyExtension/index.html` → `Flash/ext/MyExtension/index.html.br|gz`. `Content-Type` is set from the real extension and `Vary: Accept-Encoding` is always sent.
- This lets you test with **final built files** (compressed) as in production, both for the main UI and for extensions.

### 3.3 Scenarios and presets

- **Presets** (e.g. “printing”, “idle”, “error”): small scripts or configs that set temperatures, position, and maybe a “job running” flag so the UI can be tested in different states without clicking through everything.
- **Optional “demo” mode**: auto-advance state (e.g. temperature ramping, position changes) on a timer to stress-test the UI.

### 3.4 Documentation and maintenance

- **README or section in this file** under `config/` that lists:
  - Ports (8080 HTTP, 8089 WS, 8088 dev UI; secure mode adds 8443/8444/8445 + 443, see §2bis). *(Done in §2 and §2bis.)*
  - How to add a new command in a target (which file, how to register and respond).
  - How to add a new target/subtarget (new dir under `config/targets/`, new entry in server’s loader).
- **One place** that lists all routes (e.g. `/command`, `/config`, `/files`, `/sdfiles`, `/login`, `/updatefw`) and whether they are target-specific or shared.

### 3.5 Alignment with real firmware

- **Periodic sync** with ESP3D/ESP3DLib: compare response formats (e.g. `/config` JSON, `M20`/`M114`/`M105` strings) and adjust mocks so the same UI code works on device and in dev.
- **Optional “record/replay”**: record a sequence of requests/responses from a real device and replay them in the test server for regression testing (advanced).

### 3.6 Ease of use

- **Single command** to start “UI + server” for a given target (already there via `dev-<system>-<firmware>`); document it and, if useful, add a default target when no env is set.
- **Health check**: e.g. `GET /ping` or `/health` returning 200 so scripts or IDE can wait for the server to be up before opening the browser.
- **CORS/WS**: if the UI is ever served from another origin, the server may need explicit CORS and WS origin checks (currently same-origin via proxy).

Implementing even a subset of these (e.g. fallback handler, verbose logging, and a short “supported commands” list per target) would already make the test server more predictable and easier to maintain.
