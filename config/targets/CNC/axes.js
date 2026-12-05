/*
 axes.js - number of axes simulated by the CNC test servers

 Dev option `axes=<3..6>` (env AXES): the mock then reports the axes
 X Y Z A B C, in that order, in the status reports, the offsets ($#),
 the probe results and, for grblHAL, `Axisletters` in [ESP800].
 Without the option each target keeps its default letters.
*/
const ALL_LETTERS = "XYZABC"

function axesLetters(defaultLetters) {
    const n = parseInt(process.env.AXES, 10)
    if (n >= 3 && n <= ALL_LETTERS.length)
        return ALL_LETTERS.substring(0, n).split("")
    return defaultLetters.split("")
}

//{ X: 0, Y: 0, ... } for the given letters
function zeroPosition(letters) {
    const pos = {}
    letters.forEach((l) => (pos[l] = 0))
    return pos
}

//"a,b,c" padded with 0.000 up to the number of axes (offsets, probe)
function padValues(values, letters) {
    const list = values.split(",")
    while (list.length < letters.length) list.push("0.000")
    return list.slice(0, letters.length).join(",")
}

//grblHAL $376 rotary axes bitfield (bit k = axis index 3+k), from the dev
//option `rotary=` (env ROTARY):
//  unset -> by the letter, A B C rotary (U V W linear)
//  all   -> every axis after Z rotary
//  none  -> no rotary axis
//  <letters> (e.g. AC) -> only those axes rotary, whatever the letter rule
function rotaryMask(letters) {
    const rotary = (process.env.ROTARY || "").toUpperCase()
    return letters.slice(3).reduce((mask, l, i) => {
        let isRotary
        if (rotary === "") isRotary = ["A", "B", "C"].includes(l)
        else if (rotary === "ALL") isRotary = true
        else if (rotary === "NONE") isRotary = false
        else isRotary = rotary.includes(l)
        return isRotary ? mask | (1 << i) : mask
    }, 0)
}

module.exports = { axesLetters, zeroPosition, padValues, rotaryMask }
