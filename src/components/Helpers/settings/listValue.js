/*
 listValue.js - ESP3D WebUI settings helper file

 Copyright (c) 2026 Luc LEBOSSE. All rights reserved.

 This code is free software; you can redistribute it and/or
 modify it under the terms of the GNU General Public
 License as published by the Free Software Foundation; either
 version 3 of the License, or (at your option) any later version.

 This code is distributed in the hope that it will be useful,
 but WITHOUT ANY WARRANTY; without even the implied warranty of
 MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU
 General Public License for more details.

 You should have received a copy of the GNU General Public
 License along with This code; if not, see <https://www.gnu.org/licenses/>.
*/

//Text preferences holding a list of values, e.g. "100;10;1;0.1"
//declared in preferences.json with:
//  "separator": ";"   marks the text field as a list (required)
//  "min_count": n     minimum number of entries (default 1, 0 = may be empty)
//  "max_count": n     maximum number of entries (default: no limit)
//  "min" / "max"      range of each entry (entries must then be numbers)
//Empty entries ("100;;10" or a trailing separator) are invalid.

import { T } from "../../Translations"

const countLimits = (fieldData) => {
    const min =
        fieldData.min_count === undefined ? 1 : parseInt(fieldData.min_count)
    const max =
        fieldData.max_count === undefined ? null : parseInt(fieldData.max_count)
    return { min, max }
}

//true if the list value respects separator, count and range rules
const isValidListValue = (fieldData, valueStr) => {
    const { min, max } = countLimits(fieldData)
    const text = valueStr.trim()
    const entries =
        text.length == 0
            ? []
            : text.split(fieldData.separator).map((entry) => entry.trim())
    if (entries.some((entry) => entry.length == 0)) return false
    if (entries.length < min) return false
    if (max !== null && entries.length > max) return false
    const hasMin = fieldData.min !== undefined && fieldData.min !== ""
    const hasMax = fieldData.max !== undefined && fieldData.max !== ""
    if (hasMin || hasMax) {
        return entries.every((entry) => {
            const v = Number(entry)
            if (isNaN(v)) return false
            if (hasMin && v < parseFloat(fieldData.min)) return false
            if (hasMax && v > parseFloat(fieldData.max)) return false
            return true
        })
    }
    return true
}

//tooltip hint about the expected number of entries, "" when not useful
//(default "at least 1" and "0 or more" give no hint)
const listCountHint = (fieldData) => {
    const { min, max } = countLimits(fieldData)
    if (max !== null) {
        if (min == max) return T("S274").replace("$", max)
        if (min <= 1) return T("S276").replace("$", max)
        return T("S275").replace("$1", min).replace("$2", max)
    }
    if (min > 1) return T("S277").replace("$", min)
    return ""
}

export { isValidListValue, listCountHint }
