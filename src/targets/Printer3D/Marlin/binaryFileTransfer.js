// Marlin BINARY_FILE_TRANSFER protocol (M28 B1).
// Uses Fletcher-16-style checksums exactly as the Marlin BinaryStream implementation.

const HEADER_TOKEN = 0xB5AD
const PROTOCOL_CONTROL = 0
const PROTOCOL_FILE_TRANSFER = 1
const FT_OPEN = 1
const FT_WRITE = 3
const FT_CLOSE = 2
const FT_ABORT = 4

const fletcher = (base, bytes) => {
    let sum = base
    for (let i = 0; i < bytes.length; i++) {
        const low = ((sum & 0xff) + bytes[i]) % 255
        sum = (((((sum >> 8) + low) % 255) & 0xffff) << 8) | low
    }
    return sum
}

const headerChecksum = (sync, meta, size) => {
    const bytes = [sync, meta, size & 0xff, (size >> 8) & 0xff]
    return fletcher(0, bytes)
}

const makePacket = (protocol, type, sync, payload = new Uint8Array()) => {
    sync &= 0xff
    const size = payload.length
    const meta = ((protocol & 0xf) << 4) | (type & 0xf)
    const headerChecksumValue = headerChecksum(sync, meta, size)
    const packet = new Uint8Array(8 + size + (size ? 2 : 0))
    const view = new DataView(packet.buffer)
    view.setUint16(0, HEADER_TOKEN, true)
    packet[2] = sync
    packet[3] = meta
    view.setUint16(4, size, true)
    view.setUint16(6, headerChecksumValue, true)

    if (size) {
        packet.set(payload, 8)
        let checksum = 0
        for (let i = 2; i < 8; i++) checksum = fletcher(checksum, [packet[i]])
        checksum = fletcher(checksum, payload)
        view.setUint16(8 + size, checksum, true)
    }
    return packet
}

const makeSyncPacket = () => makePacket(PROTOCOL_CONTROL, 1, 0)
const makeQueryPacket = (sync) => makePacket(PROTOCOL_FILE_TRANSFER, 0, sync)
const makeOpenPacket = (sync, filename, compression = false, dummy = false) => {
    const safeBase = sanitizeFilename(filename)
    const name = new TextEncoder().encode(safeBase || "upload.gcode")
    const payload = new Uint8Array(2 + name.length + 1)
    payload[0] = dummy ? 1 : 0
    payload[1] = compression ? 1 : 0
    payload.set(name, 2)
    payload[payload.length - 1] = 0
    return makePacket(PROTOCOL_FILE_TRANSFER, FT_OPEN, sync, payload)
}
const makeWritePacket = (sync, bytes) =>
    makePacket(PROTOCOL_FILE_TRANSFER, FT_WRITE, sync, bytes)
const makeClosePacket = (sync) =>
    makePacket(PROTOCOL_FILE_TRANSFER, FT_CLOSE, sync)
const makeAbortPacket = (sync) =>
    makePacket(PROTOCOL_FILE_TRANSFER, FT_ABORT, sync)

const makeEsp3dFrame = (op, payload = new Uint8Array()) => {
    const frame = new Uint8Array(4 + payload.length)
    frame[0] = op.charCodeAt(0)
    frame[1] = op.charCodeAt(1)
    frame[2] = payload.length & 0xff
    frame[3] = (payload.length >> 8) & 0xff
    frame.set(payload, 4)
    return frame
}

const createMarlinBinaryTransfer = ({ ws, sendCommand, setPingPaused, onProgress, onSuccess, onFail, onCancel }) => {
    let cancelled = false
    let sync = 0
    let timeoutId = null
    let pendingResolve = null
    let dataSocket = ws
    let fileOpened = false
    let abortSent = false
    let blockSize = 96
    let destinationName = ""
    let mountCommandValue = ""

    const cleanup = () => {
        if (timeoutId) clearTimeout(timeoutId)
        if (typeof setPingPaused === "function") setPingPaused(false)
        ws.removeEventListener("message", onMessage)
    }

    const closeRelay = () => {
        if (!dataSocket || dataSocket.readyState !== WebSocket.OPEN) return Promise.resolve()
        return new Promise((resolve) => {
            let settled = false
            const handler = (event) => {
                if (!(event.data instanceof ArrayBuffer)) return
                const bytes = new Uint8Array(event.data)
                if (bytes.length >= 5 && bytes[0] === 77 && bytes[1] === 69) {
                    settled = true
                    dataSocket.removeEventListener("message", handler)
                    resolve(bytes[4] === 79)
                }
            }
            dataSocket.addEventListener("message", handler)
            dataSocket.send(makeEsp3dFrame("ME").buffer)
            setTimeout(() => {
                if (!settled) {
                    dataSocket.removeEventListener("message", handler)
                    resolve(false)
                }
            }, 3000)
        })
    }

    const abortAndClose = async (mountCommand, destinationName) => {
        try {
            if (fileOpened && !abortSent) {
                abortSent = true
                sendBinary(makeClosePacket(sync), true)
                await waitForText("cancel close", (text) =>
                    text.includes("PFT:success") || text.includes("PFT:"), 10000)
                fileOpened = false
                sync = (sync + 1) & 0xff
            }
            sendBinary(makePacket(PROTOCOL_CONTROL, 2, sync), true)
            await closeRelay()
            if (destinationName) {
                await sendCommand(mountCommand)
                await sendCommand(`M30 ${destinationName}`)
            }
        } catch (_) {
            await closeRelay()
        }
    }

    const fail = (message) => {
        abortAndClose(mountCommandValue, destinationName).finally(() => {
            cleanup()
            if (!cancelled) onFail(message)
        })
    }

    const waitForText = (stage, predicate, timeout = 10000) => new Promise((resolve, reject) => {
        let done = false
        timeoutId = setTimeout(() => {
            if (!done) {
                done = true
                pendingResolve = null
                reject(new Error(`Marlin binary transfer timed out: ${stage}`))
            }
        }, timeout)
        pendingResolve = (text) => {
            if (!done && predicate(text)) {
                done = true
                pendingResolve = null
                if (timeoutId) clearTimeout(timeoutId)
                resolve(text)
            }
        }
    })

    const onMessage = (event) => {
        let text = ""
        if (typeof event.data === "string") {
            text = event.data
        } else if (event.data instanceof ArrayBuffer) {
            text = new TextDecoder("utf-8").decode(event.data)
        } else if (event.data instanceof Uint8Array) {
            text = new TextDecoder("utf-8").decode(event.data)
        }
        if (pendingResolve) pendingResolve(text)
    }

    const sendBinary = (packet, allowCancelled = false) => {
        if (cancelled && !allowCancelled) throw new Error("Transfer cancelled")
        if (!dataSocket || dataSocket.readyState !== WebSocket.OPEN) throw new Error("ESP3D data WebSocket is not connected")
        dataSocket.send(makeEsp3dFrame("MB", packet).buffer)
    }

    const waitForRelayAck = (packetOp = "MB") => new Promise((resolve, reject) => {
        const handler = (event) => {
            if (!(event.data instanceof ArrayBuffer)) return
            const bytes = new Uint8Array(event.data)
            if (bytes.length >= 5 && bytes[0] === packetOp.charCodeAt(0) && bytes[1] === packetOp.charCodeAt(1)) {
                dataSocket.removeEventListener("message", handler)
                bytes[4] === 79 ? resolve() : reject(new Error(`ESP3D ${packetOp} relay write failed`))
            }
        }
        dataSocket.addEventListener("message", handler)
        setTimeout(() => reject(new Error(`ESP3D ${packetOp} relay timeout`)), 5000)
    })

    const run = async (file, mountCommand, activity) => {
        if (activity && typeof activity.stopPolling === "function") activity.stopPolling()

        try {
            mountCommandValue = mountCommand
            destinationName = sanitizeFilename(file.name)

            dataSocket = ws
            if (typeof setPingPaused === "function") setPingPaused(true)
            ws.addEventListener("message", onMessage)

            await sendCommand(mountCommand)
            await new Promise((resolve) => setTimeout(resolve, 500))
            if (mountCommand === "M21 P2") {
                await sendCommand("M21 P2")
                await new Promise((resolve) => setTimeout(resolve, 500))
            }
            await sendCommand("M28 B1")
            await waitForText("binary mode",
                (text) => text.includes("Switching to Binary Protocol"),
                10000
            )

            dataSocket.send(makeEsp3dFrame("MS").buffer)
            await new Promise((resolve, reject) => {
                const ackHandler = (event) => {
                    if (!(event.data instanceof ArrayBuffer)) return
                    const bytes = new Uint8Array(event.data)
                    if (bytes.length >= 5 && bytes[0] === 77 && bytes[1] === 83) {
                        dataSocket.removeEventListener("message", ackHandler)
                        if (bytes[4] === 79) resolve()
                        else reject(new Error("ESP3D Marlin relay failed to start"))
                    }
                }
                dataSocket.addEventListener("message", ackHandler)
                setTimeout(() => reject(new Error("ESP3D Marlin relay start timed out")), 5000)
            })

            sendBinary(makeSyncPacket())
            const syncResult = await waitForText("sync", (text) => text.includes("ss"), 10000)
            const syncMatch = /ss(\d+),(\d+)/.exec(syncResult)
            if (syncMatch) {
                sync = parseInt(syncMatch[1], 10) & 0xff
                blockSize = Math.max(1, parseInt(syncMatch[2], 10))
            }

            sendBinary(makeQueryPacket(sync))
            await waitForText("query", (text) => text.includes("PFT:version:"), 10000)
            sync = (sync + 1) & 0xff

            sendBinary(makeOpenPacket(sync, file.name, false, false))
            const openResult = await waitForText("open", (text) => text.includes("PFT:"), 15000)
            if (!openResult.includes("PFT:success")) throw new Error(openResult)
            fileOpened = true

            sync = (sync + 1) & 0xff

            const windowSize = 8
            for (let offset = 0; offset < file.size; offset += blockSize * windowSize) {
                if (cancelled) throw new Error("Transfer cancelled")

                for (let windowIndex = 0; windowIndex < windowSize; windowIndex++) {
                    const packetOffset = offset + windowIndex * blockSize
                    if (packetOffset >= file.size) break
                    const chunk = new Uint8Array(await file.slice(packetOffset, packetOffset + blockSize).arrayBuffer())
                    sendBinary(makeWritePacket(sync, chunk))
                    sync = (sync + 1) & 0xff
                }

                const lastPacketSync = (sync - 1) & 0xff
                const writeResult = await waitForText("write ack", (text) =>
                    new RegExp(`(?:^|\\n)ok${lastPacketSync}(?:\\n|$)`).test(text) ||
                    text.includes("PFT:") || /Resend request \d+/.test(text) || /(?:^|\\n)rs\d+(?:\\n|$)/.test(text), 30000)

                const resendMatch = /(?:Resend request|(?:^|\\n)rs)(\d+)/.exec(writeResult)
                if (resendMatch) {
                    sync = parseInt(resendMatch[1], 10)
                    offset -= blockSize * windowSize
                    continue
                }

                onProgress(Math.floor((Math.min(offset + blockSize * windowSize, file.size) / file.size) * 100))
            }

            if (mountCommandValue === "M21 P2") {
                await sendCommand("M21 P2")
                await new Promise((resolve) => setTimeout(resolve, 300))
            }
            sendBinary(makeClosePacket(sync))
            const closeResult = await waitForText("close", (text) => text.includes("PFT:"), 15000)
            if (!closeResult.includes("PFT:success")) throw new Error(closeResult)
            fileOpened = false

            sync = (sync + 1) & 0xff
            sendBinary(makePacket(PROTOCOL_CONTROL, 2, sync))
            const relayClosed = await closeRelay()
            if (!relayClosed) throw new Error("ESP3D Marlin relay did not close cleanly")
            fileOpened = false
            cleanup()
            onSuccess()
        } catch (error) {
            fail(error.message)
        }
    }

    const cancel = () => {
        cancelled = true
        abortAndClose(mountCommandValue, destinationName).finally(() => {
            cleanup()
            if (typeof onCancel === "function") onCancel()
        })
    }

    return { run, cancel }
}

const sanitizeFilename = (filename) => {
    const clean = filename.replace(/[^A-Za-z0-9._-]/g, "_")
    const dot = clean.lastIndexOf(".")
    const base = dot > 0 ? clean.slice(0, dot) : clean
    const extension = dot > 0 ? clean.slice(dot) : ""
    return `${base.slice(0, 48 - extension.length).replace(/^_+|_+$/g, "")}${extension}` || "upload.gcode"
}

export { createMarlinBinaryTransfer }
