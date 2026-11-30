// Shared Marlin M115 capability state for file-transfer controls.
const printerCapabilities = []

const setPrinterCapability = (name, value) => {
    const index = printerCapabilities.findIndex((item) => item.name === name)
    if (index >= 0) printerCapabilities[index].value = value
    else printerCapabilities.push({ name, value })
}

const getPrinterCapability = (name) => {
    const item = printerCapabilities.find((entry) => entry.name === name)
    return item ? item.value : undefined
}

const hasBinaryFileTransfer = () => getPrinterCapability("BINARY_FILE_TRANSFER") === "1"

export {
    setPrinterCapability,
    getPrinterCapability,
    hasBinaryFileTransfer,
}
