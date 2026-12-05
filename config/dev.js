/*
 * Dev launcher: mock server + webpack dev server (+ Caddy HTTPS front)
 *
 *   node config/dev.js <Target> <Subtarget> [secure] [auth] [root=<subdir>]
 *                      [noflash] [nosd] [axes=<3..6>]  (see config/README.md)
 *   npm run dev-cnc-grblhal            -> http://localhost:8088
 *   npm run dev-cnc-grblhal secure     -> https://localhost:8443
 *   npm run dev-cnc-grblhal auth       -> mock with authentication (admin/admin)
 *   npm run dev-cnc-grblhal root=www   -> override the target webRoot
 *                                         (HostPath simulation, fixtures must
 *                                         exist under server/<T>/<S>/Flash/www)
 *   npm run dev-cnc-grblhal noflash    -> no flash FS, web files on the SD card
 *   npm run dev-cnc-grblhal nosd       -> no SD card (with noflash: nothing stored)
 *   npm run dev-cnc-grblhal axes=4     -> CNC targets: 3 to 6 axes (X Y Z A B C)
 *   npm run dev-cnc-grblhal axes=5 rotary=A -> grblHAL $376: only A rotary
 *                                         (all | none | letters, default A B C)
 *
 * secure mode needs Caddy (https://caddyserver.com, `winget install CaddyServer.Caddy`):
 *   https://localhost:8443 -> webpack dev server 8088 (dev bundle)
 *   https://localhost:8445 -> mock server 8080 (packaged Flash/index.html.br|.gz)
 *   wss://localhost:8444   -> mock WebSocket 8089
 * The mock then reports WebSocketPort 8444, so the plain http:// URLs do not
 * get a working WebSocket in this mode.
 */
const { spawn, spawnSync } = require("child_process")
const path = require("path")
const fs = require("fs")

const args = process.argv.slice(2)
const secure = args.includes("secure")
const auth = args.includes("auth")
const noflash = args.includes("noflash")
const nosd = args.includes("nosd")
const rootArg = args.find((a) => a.startsWith("root="))
const axesArg = args.find((a) => a.startsWith("axes="))
const rotaryArg = args.find((a) => a.startsWith("rotary="))
const [target = "Printer3D", subtarget = "Marlin"] = args.filter(
    (a) =>
        a !== "secure" &&
        a !== "auth" &&
        a !== "noflash" &&
        a !== "nosd" &&
        !a.startsWith("root=") &&
        !a.startsWith("axes=") &&
        !a.startsWith("rotary=")
)

const env = {
    ...process.env,
    TARGET_ENV: target,
    SUBTARGET_ENV: subtarget,
}
if (auth) env.AUTH = "1"
//noflash: ESP800 reports FlashFileSystem "none", /files returns 400 and
//the web resources are served from the SD card
if (noflash) env.NOFLASH = "1"
//nosd: ESP800 reports SDConnection "none" and /sdfiles returns 400
if (nosd) env.NOSD = "1"
//root=<subdir> overrides the target webRoot AND the HostPath reported by
//ESP800 - normalized here so targets can use it as-is
if (rootArg) {
    let w = rootArg.substring("root=".length)
    if (!w.startsWith("/")) w = "/" + w
    env.WEBROOT = w.replace(/\/+$/, "") || "/"
}
//axes=<3..6>: number of axes simulated by the CNC mocks (X Y Z A B C),
//read by config/targets/CNC/axes.js
if (axesArg) {
    const n = parseInt(axesArg.substring("axes=".length), 10)
    if (!(n >= 3 && n <= 6)) {
        console.error("axes= must be 3, 4, 5 or 6")
        process.exit(1)
    }
    if (target !== "CNC")
        console.log("axes= is only used by the CNC targets, ignored")
    else env.AXES = String(n)
}
//rotary=<all|none|letters>: which axes after Z are rotary, i.e. the
//grblHAL $376 answer of the mock (default: A B C rotary). grblHAL only
if (rotaryArg) {
    const v = rotaryArg.substring("rotary=".length).toUpperCase()
    if (!/^(ALL|NONE|[ABC]+)$/.test(v)) {
        console.error(
            "rotary= must be all, none or axis letters among A B C (e.g. rotary=AC)"
        )
        process.exit(1)
    }
    if (target !== "CNC" || subtarget !== "grblHAL")
        console.log("rotary= is only used by the CNC grblHAL target, ignored")
    else env.ROTARY = v
}

const commands = ['"npm run server"', '"npm run front"']
const names = ["server", "front"]

// Caddy location: CADDY env var, PATH, or the winget install folder (the
// PATH updated by winget is not seen by terminals of an already running VS Code)
function findCaddy() {
    const candidates = [process.env.CADDY, "caddy"]
    const wingetDir = path.join(
        process.env.LOCALAPPDATA || "",
        "Microsoft/WinGet/Packages"
    )
    if (process.env.LOCALAPPDATA && fs.existsSync(wingetDir)) {
        fs.readdirSync(wingetDir)
            .filter((d) => d.startsWith("CaddyServer.Caddy"))
            .forEach((d) =>
                candidates.push(path.join(wingetDir, d, "caddy.exe"))
            )
    }
    return candidates.find(
        (c) =>
            c && spawnSync(`"${c}"`, ["version"], { shell: true }).status === 0
    )
}

if (secure) {
    const caddy = findCaddy()
    if (!caddy) {
        console.error(
            "secure mode needs Caddy: winget install CaddyServer.Caddy (or set CADDY=<path to caddy.exe>)"
        )
        process.exit(1)
    }
    env.SECURE = "1"
    env.WS_PUBLIC_PORT = "8444"
    if (caddy !== "caddy") {
        // make the found caddy reachable as "caddy" for the child processes
        const key =
            Object.keys(env).find((k) => k.toUpperCase() === "PATH") || "PATH"
        env[key] = path.dirname(caddy) + path.delimiter + (env[key] || "")
    }
    commands.push('"caddy run --config config/Caddyfile --adapter caddyfile"')
    names.push("caddy")
    console.log(
        "Secure mode: https://localhost or https://localhost:8443 (dev) / https://localhost:8445 (packaged) / wss://localhost:8444"
    )
}

const options = [
    secure ? "secure" : null,
    rootArg ? `webRoot=${env.WEBROOT}` : null,
    env.AXES ? `${env.AXES} axes` : null,
    env.ROTARY ? `rotary axes: ${env.ROTARY.toLowerCase()}` : null,
    auth ? "auth (admin/admin)" : null,
    noflash ? "noflash (no flash FS, web files on SD)" : null,
    nosd ? "nosd (no SD card)" : null,
].filter(Boolean)
if (options.length) console.log("Options: " + options.join(", "))

const concurrently = path.join(__dirname, "../node_modules/.bin/concurrently")
const child = spawn(
    `"${concurrently}"`,
    ["--kill-others-on-fail", "--names", names.join(","), ...commands],
    { stdio: "inherit", shell: true, env, cwd: path.join(__dirname, "..") }
)
child.on("exit", (code) => process.exit(code ?? 0))
