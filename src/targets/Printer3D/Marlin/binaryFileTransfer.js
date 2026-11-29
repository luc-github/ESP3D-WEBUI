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
        const payloadChecksum = fletcher(headerChecksumValue, payload)
        view.setUint16(8 + size, payloadChecksum, true)
    }
    return packet
}

const makeSyncPacket = () => makePacket(PROTOCOL_CONTROL, 1, 0)
const makeOpenPacket = (sync, filename, compression = false, dummy = false) => {
    const name = new TextEncoder().encode(filename)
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

const createMarlinBinaryTransfer = ({ ws, sendCommand, setPingPaused, onProgress, onSuccess, onFail, onCancel }) => {
    let cancelled = false
    let sync = 0
    let timeoutId = null
    let pendingResolve = null

    const cleanup = () => {
        if (timeoutId) clearTimeout(timeoutId)
        if (typeof setPingPaused === "function") setPingPaused(false)
        ws.removeEventListener("message", onMessage)
    }

    const abortAndClose = () => {
        try {
            sendBinary(makeAbortPacket(sync))
            sendBinary(makePacket(PROTOCOL_CONTROL, 2, sync + 1))
        } catch (_) {}
        if (typeof sendCommand === "function") sendCommand("M29")
    }

    const fail = (message) => {
        abortAndClose()
        cleanup()
        if (!cancelled) onFail(message)
    }

    const waitForText = (predicate, timeout = 10000) => new Promise((resolve, reject) => {
        let done = false
        timeoutId = setTimeout(() => {
            if (!done) {
                done = true
                pendingResolve = null
                reject(new Error("Marlin binary transfer timed out"))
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
        const text = typeof event.data === "string" ? event.data : ""
        if (pendingResolve) pendingResolve(text)
    }

    const sendBinary = (packet) => {
        if (cancelled) throw new Error("Transfer cancelled")
        if (!ws || ws.readyState !== WebSocket.OPEN) throw new Error("WebSocket is not connected")
        ws.send(packet.buffer)
    }

    const run = async (file, mountCommand) => {
        if (typeof setPingPaused === "function") setPingPaused(true)
        ws.addEventListener("message", onMessage)

        try {
            await sendCommand(mountCommand)
            await sendCommand("M28 B1")

            sendBinary(makeSyncPacket())
            await waitForText((text) => text.includes("ss"))

            sendBinary(makeOpenPacket(sync, file.name, false, false))
            const openResult = await waitForText((text) => text.includes("PFT:"), 15000)
            if (!openResult.includes("PFT:success")) throw new Error(openResult)

            sync++

            const chunkSize = 64
            for (let offset = 0; offset < file.size; offset += chunkSize) {
                if (cancelled) {
                    sendBinary(makeAbortPacket(sync))
                    throw new Error("Transfer cancelled")
                }
                const chunk = new Uint8Array(await file.slice(offset, offset + chunkSize).arrayBuffer())
                sendBinary(makeWritePacket(sync, chunk))
                sync++
                await waitForText((text) => text.includes(`ok${sync - 1}`) || text.includes("PFT:") || text.includes("Resend request"), 10000)
                onProgress(Math.floor(((offset + chunk.length) / file.size) * 100))
            }

            sendBinary(makeClosePacket(sync))
            sync++
            const closeResult = await waitForText((text) => text.includes("PFT:"), 15000)
            if (!closeResult.includes("PFT:success")) throw new Error(closeResult)

            sendBinary(makePacket(PROTOCOL_CONTROL, 2, sync))
            await sendCommand("M29")
            cleanup()
            onSuccess()
        } catch (error) {
            fail(error.message)
        }
    }

    const cancel = () => {
        cancelled = true
        abortAndClose()
        if (typeof onCancel === "function") onCancel()
        cleanup()
    }

    return { run, cancel }
}

export { createMarlinBinaryTransfer }
