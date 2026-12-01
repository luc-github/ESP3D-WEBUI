/*
JogDistanceSelector.js - ESP3D WebUI component file

 Copyright (c) 2021 Luc LEBOSSE. All rights reserved.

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

import { h } from "preact"
import { useUiContextFn } from "../../contexts"

//Parse a jog distances preference
//format: mm;v1;v2;...;in;v1;v2;...
//entries without unit tag are mm
//fallback: {mm:[...], in:[...]} used when a unit list is empty
const parseJogDistances = (prefValue, fallback) => {
    const lists = { mm: [], in: [] }
    let current = "mm"
    String(prefValue || "")
        .split(";")
        .forEach((token) => {
            const value = token.trim()
            if (value == "mm" || value == "in") {
                current = value
            } else if (value.length > 0 && !isNaN(parseFloat(value))) {
                lists[current].push(parseFloat(value))
            }
        })
    if (lists.mm.length == 0) lists.mm = fallback.mm
    if (lists.in.length == 0) lists.in = fallback.in
    return lists
}

//suffix of the hidden next/previous buttons, targets of the keyboard shortcuts:
//btndistSel+/- for xy, btndistSelZ+/- for z, btndistSelA+/- for extra axes
const shortcutSuffix = { xy: "", z: "Z", abc: "A" }

//Jog distances selector for one group of axes ("xy", "z" or "abc")
//default: vertical radio list with a header
//compact: dropdown, for the horizontal extra axes row
const JogDistanceSelector = ({
    group,
    label,
    unit,
    distances,
    getCurrent,
    onSelect,
    tooltip,
    headerTooltip,
    onHeaderClick,
    compact,
}) => {
    const suffix = shortcutSuffix[group]
    const radioId = (distance) =>
        "move_" + group + "_" + String(distance).replace(".", "_")
    const selectId = "select_distance_" + group
    const step = (type) => {
        //read at click time: the panel does not re-render on selection
        let index = distances.indexOf(getCurrent())
        if (index == -1) index = 0
        if (type == "+") index = index <= 0 ? distances.length - 1 : index - 1
        else index = index >= distances.length - 1 ? 0 : index + 1
        const target = document.getElementById(
            compact ? selectId : radioId(distances[index])
        )
        if (!target) return
        if (compact) {
            target.value = distances[index]
            onSelect(distances[index])
        } else target.click()
    }
    const hiddenStepButtons = [
        <div
            class="d-none"
            id={"btndistSel" + suffix + "+"}
            onClick={() => step("+")}
        />,
        <div
            class="d-none"
            id={"btndistSel" + suffix + "-"}
            onClick={() => step("-")}
        />,
    ]
    if (compact)
        return (
            <div
                class="form-group m-2 text-primary tooltip"
                data-tooltip={tooltip}
            >
                {hiddenStepButtons}
                <select
                    id={selectId}
                    class="form-select"
                    value={getCurrent()}
                    onchange={(e) => {
                        useUiContextFn.haptic()
                        e.target.blur()
                        onSelect(parseFloat(e.target.value))
                    }}
                >
                    {distances.map((distance) => (
                        <option value={distance}>
                            {distance}
                            {unit}
                        </option>
                    ))}
                </select>
            </div>
        )
    return (
        <div class="m-1 p-2 jog-buttons-container">
            <div class="btn-group jog-distance-selector-container">
                <center
                    class={
                        "jog-distance-selector-header" +
                        (headerTooltip ? " tooltip tooltip-left" : "")
                    }
                    data-tooltip={headerTooltip}
                    onclick={onHeaderClick}
                >
                    {label}
                    <div class="text-tiny">{unit}</div>
                </center>
                {hiddenStepButtons}
                {distances.map((distance, index) => (
                    <div
                        class="flatbtn tooltip tooltip-left"
                        data-tooltip={tooltip}
                    >
                        <input
                            type="radio"
                            id={radioId(distance)}
                            name={"select_distance_" + group}
                            value={distance}
                            checked={getCurrent() == distance}
                            onclick={(e) => {
                                useUiContextFn.haptic()
                                e.target.blur()
                                onSelect(distance)
                            }}
                        />
                        <label
                            class={
                                index == distances.length - 1
                                    ? "last-button"
                                    : null
                            }
                            for={radioId(distance)}
                        >
                            {distance}
                        </label>
                    </div>
                ))}
            </div>
        </div>
    )
}

export { JogDistanceSelector, parseJogDistances }
