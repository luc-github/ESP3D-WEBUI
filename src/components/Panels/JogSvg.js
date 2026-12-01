/*
JogSvg.js - ESP3D WebUI component file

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
import { T } from "../Translations"

//Jog SVG geometry is generated from the jog distances lists:
//- XY: concentric rings, largest distance outside, smallest in the center
//- Z: bar segments, largest distance at the ends, smallest near the middle
//With 4 distances the shapes match the original hand drawn SVG.

//sort largest first, remove duplicates
//the jog preferences are validated to hold exactly 4 distances (SVG layout)
const svgLevels = (distances) => [...new Set(distances)].sort((a, b) => b - a)

//id-safe key of a distance (0.1 -> 0_1)
const distKey = (distance) => String(distance).replace(".", "_")

//gray from dark (outer, index 0) to light (inner, last index)
const levelFill = (index, count, from, to) => {
    const v = Math.round(
        count <= 1 ? to : from + ((to - from) * index) / (count - 1)
    )
    const hex = v.toString(16).padStart(2, "0")
    return "#" + hex + hex + hex
}

//label circle radius and font size for a distance text
//(labels only show on hover, one at a time, so they may overlap)
const labelSize = (text, maxRadius) => {
    const r = Math.min(maxRadius, 7 + 2.7 * text.length)
    const font = Math.min(15, (2.8 * r) / Math.max(text.length, 1.5))
    return { r: r.toFixed(1), font: font.toFixed(1) }
}

//XY rings: one quadrant sector (top), rotated for the other directions
//sector edges are the diagonals shifted by 5 units (gap between quadrants)
const ringGap = 7.07
const ringOuter = 112.5
const ringCore = 45
const ringPoint = (r) => {
    const x = (ringGap - Math.sqrt(2 * r * r - ringGap * ringGap)) / 2
    return [x.toFixed(2), (x - ringGap).toFixed(2), (-x).toFixed(2)]
}
const buildRings = (distances) => {
    const levels = svgLevels(distances)
    const count = levels.length
    const core = count > 1 ? ringCore : ringOuter
    const width = count > 1 ? (ringOuter - ringCore) / (count - 1) : 0
    return levels.map((distance, index) => {
        const key = distKey(distance)
        const fill = levelFill(index, count, 0xc0, 0xf0)
        const text = String(distance)
        let d
        let mid
        if (index == count - 1) {
            //center: arc closed on the quadrant corner
            const [xl, y, xr] = ringPoint(core)
            d = `M${xl} ${y} A${core},${core} 0 0,1 ${xr},${y} L0,${-ringGap} z`
            mid = core * 0.75
        } else {
            const rOut = ringOuter - index * width
            const rIn = rOut - width
            const [xo, yo, xro] = ringPoint(rOut)
            const [xi, yi, xri] = ringPoint(rIn)
            d = `M${xi} ${yi} L${xo},${yo} A${rOut},${rOut} 0 0,1 ${xro},${yo} L${xri},${yi} A${rIn},${rIn} 0 0,0 ${xi},${yi} z`
            mid = (rOut + rIn) / 2
        }
        //label on the top-right diagonal, in the middle of the ring
        const pos = (mid / Math.SQRT2).toFixed(1)
        const size = labelSize(text, Math.max(width / 2 + 4, 9.5))
        return {
            key,
            distance: text,
            fill,
            d,
            label: {
                id: "label_circle_" + key,
                cx: 120 + Number(pos),
                cy: 120 - Number(pos),
                r: size.r,
                font: size.font,
                text,
            },
        }
    })
}

const ringDirs = [
    { suffix: "V_top", rot: 0, axis: "V" },
    { suffix: "H_right", rot: 90, axis: "H" },
    { suffix: "V_bottom", rot: 180, axis: "V" },
    { suffix: "H_left", rot: 270, axis: "H" },
]

//Z bar: each half (top 0..112, bottom 128..240) is split in segments,
//outer segments slightly taller than inner ones
const zHalf = 112
const buildZBars = (distances) => {
    const levels = svgLevels(distances)
    const count = levels.length
    const weights = levels.map((_, i) => 1 + 0.1 * (count - 1 - i))
    const total = weights.reduce((a, b) => a + b, 0)
    let y = 0
    const top = []
    const bottom = []
    levels.forEach((distance, index) => {
        const h = (zHalf * weights[index]) / total
        const key = distKey(distance)
        const fill = levelFill(index, count, 0xd0, 0xf0)
        const text = String(distance)
        const size = labelSize(text, 14)
        const yb = 240 - y - h
        const outer = index == 0
        top.push({
            id: "Z_top_" + key,
            fill,
            dir: "top",
            dist: text,
            //outer segment has rounded corners
            path: outer
                ? `M5,0 h30 a5,5 0 0,1 5,5 v${(h - 5).toFixed(2)} h-40 v${(5 - h).toFixed(2)} a5,5 0 0,1 5,-5 z`
                : null,
            rect: [0, y.toFixed(2), 40, h.toFixed(2)],
            label: {
                id: "z" + key,
                cx: 20,
                cy: (y + h / 2).toFixed(2),
                r: size.r,
                font: size.font,
                text,
            },
        })
        bottom.push({
            id: "Z_bottom_" + key,
            fill,
            dir: "bottom",
            dist: text,
            path: outer
                ? `M0,${yb.toFixed(2)} h40 v${(h - 5).toFixed(2)} a5,5 0 0,1 -5,5 h-30 a5,5 0 0,1 -5,-5 z`
                : null,
            rect: [0, yb.toFixed(2), 40, h.toFixed(2)],
        })
        y += h
    })
    //DOM order: top bars, middle spacer, smallest top over it, then bottom bars
    const smallestTop = top.pop()
    return [
        ...top,
        { id: "ZSpace", fill: "#000000", rect: [0, 112, 40, 16], deco: true },
        smallestTop,
        ...bottom.reverse(),
    ]
}

const homeCorners = [
    {
        id: "HomeAll",
        axis: "",
        title: "P6",
        fill: "#f0f0f0",
        d: "M10 182.5 h-10 v57.5 h57.5 v-10 a 125,125 0 0,1 -47.5 -47.5 Z",
        use: [3, 217],
    },
    {
        id: "HomeX",
        axis: "X",
        title: "P7",
        fill: "Khaki",
        d: "M10 57.50 h-10 v-57.5 h57.5 v10 a 125,125 0 0,0 -47.5 47.5 Z",
        use: [3, 5],
        text: { x: 25, y: 20, label: "X" },
    },
    {
        id: "HomeY",
        axis: "Y",
        title: "P8",
        fill: "SteelBlue",
        d: "M230 57.50 h10 v-57.5 h-57.5 v10 a 125,125 0 0,1 47.5 47.5 z",
        use: [217, 5],
        text: { x: 202, y: 20, label: "Y" },
    },
    {
        id: "HomeZ",
        axis: "Z",
        title: "P9",
        fill: "DarkSeaGreen",
        d: "M230 182.5 h10 v57.5 h-57.5 v-10 a 125,125 0 0,0 47.5 -47.5 z",
        use: [217, 217],
        text: { x: 202, y: 232, label: "Z", id: "homeZlabel" },
    },
]

const JogSvg = ({
    axes,
    dirs,
    labels,
    labelPos,
    moveToTitleXY,
    moveToTitleZ,
    sendJogCommand,
    sendHomeCommand,
    sendMoveCommand,
    onMouseDown,
    onOut,
    onHoverJog,
    onOutJog,
    xyDistances,
    zDistances,
}) => {
    const axisFor = (a) => (a == "V" ? axes.V : axes.H)
    const rings = buildRings(xyDistances)
    const zBars = buildZBars(zDistances)
    return (
        <svg
            viewBox="0 -5 325 255"
            xmlns="http://www.w3.org/2000/svg"
            version="1.1"
        >
            <defs>
                <filter id="f1" x="-1" y="-1" width="300%" height="300%">
                    <feOffset
                        result="offOut"
                        in="SourceAlpha"
                        dx="3"
                        dy="3"
                    ></feOffset>
                    <feGaussianBlur
                        result="blurOut"
                        in="offOut"
                        stdDeviation="4"
                    ></feGaussianBlur>
                    <feBlend
                        in="SourceGraphic"
                        in2="blurOut"
                        mode="normal"
                    ></feBlend>
                </filter>
                <symbol id="HomeIcon" viewBox="0 0 20 18" pointer-events="none">
                    <desc>HomeIcon - house</desc>
                    <path
                        class="home"
                        d="M3,18 v-8 l7,-6 l7,6 v8 h-5 v-6 h-4 v6 z"
                        fill="black"
                    ></path>
                    <path
                        class="home"
                        d="M0,10 l10-8.5 l10,8.5"
                        stroke-width="1.5"
                        fill="none"
                    ></path>
                    <path class="home" d="M15,3 v2.8 l1,.8 v-3.6 z"></path>
                </symbol>
            </defs>
            {homeCorners.map((corner) => (
                <g
                    key={corner.id}
                    id={corner.id}
                    onmouseup={(e) => sendHomeCommand(corner.axis, corner.id)}
                    onmousedown={(e) => onMouseDown(corner.id)}
                    onmouseout={(e) => onOut(corner.id)}
                >
                    <title>{T(corner.title)}</title>
                    <path class="std" d={corner.d} fill={corner.fill}></path>
                    <use
                        x={corner.use[0]}
                        y={corner.use[1]}
                        width="20"
                        height="18"
                        xlinkHref="#HomeIcon"
                    ></use>
                    {corner.text && (
                        <text
                            x={corner.text.x}
                            y={corner.text.y}
                            class="home"
                            id={corner.text.id}
                        >
                            {corner.text.label}
                        </text>
                    )}
                </g>
            ))}
            {rings.map((ring) => (
                <g key={ring.key} id={"Jog" + ring.key} fill={ring.fill}>
                    {ringDirs.map((dir) => {
                        const bid = dir.suffix + "_" + ring.key
                        const labelId = "label_circle_" + ring.key
                        return (
                            <g
                                key={bid}
                                id={bid}
                                transform={
                                    "translate(120 120) rotate(" + dir.rot + ")"
                                }
                                onmouseup={(e) =>
                                    sendJogCommand(
                                        axisFor(dir.axis),
                                        bid,
                                        dirs[dir.suffix] + ring.distance
                                    )
                                }
                                onmouseover={(e) => onHoverJog(labelId)}
                                onmousedown={(e) => onMouseDown(bid)}
                                onmouseout={(e) => onOutJog(labelId, bid)}
                            >
                                <path class="std" d={ring.d}></path>
                            </g>
                        )
                    })}
                </g>
            ))}
            {rings.map(({ label }) => (
                <g key={label.id} id={label.id} style="opacity:0.2">
                    <circle
                        class="scl"
                        cx={label.cx}
                        cy={label.cy}
                        r={label.r}
                    ></circle>
                    <text
                        class="scl"
                        x={label.cx}
                        y={label.cy}
                        font-size={label.font}
                        text-anchor="middle"
                        dominant-baseline="central"
                    >
                        {label.text}
                    </text>
                </g>
            ))}
            <g id="Decoration" pointer-events="none" fill-opacity=".6">
                <path
                    class="std"
                    d="M120,20 l17,17 h-10 v11 h-14 v-11 h-10 z"
                    fill="SteelBlue"
                ></path>
                <path
                    class="std"
                    d="M120,220 l17,-17 h-10 v-11 h-14 v11 h-10 z"
                    fill="SteelBlue"
                ></path>
                <path
                    class="std"
                    d="M20,120 l17,17 v-10 h11 v-14 h-11 v-10 z"
                    fill="Khaki"
                ></path>
                <path
                    class="std"
                    d="M220,120 l-17,-17 v10 h-11 v14 h11 v10 z"
                    fill="Khaki"
                ></path>
                <text class="jog" x={labelPos.vTop} y="36">
                    {labels.vTop}
                </text>
                <text class="jog" x={labelPos.vBottom} y="212">
                    {labels.vBottom}
                </text>
                <text class="jog" x="27" y="124">
                    {labels.hLeft}
                </text>
                <text class="jog" x="196" y="124">
                    {labels.hRight}
                </text>
            </g>
            <g
                id="posxy"
                onmouseup={(e) => {
                    sendMoveCommand("posxy", "posxy")
                }}
                onmouseover={(e) => {
                    onHoverJog("posxy")
                }}
                onmousedown={(e) => onMouseDown("posxy")}
                onmouseout={(e) => {
                    onOut("posxy")
                }}
            >
                <title>{moveToTitleXY}</title>
                <circle class="std" cx="120.2" cy="120.3" r="15"></circle>
                <circle class="cross" cx="116" cy="120.3" r="4"></circle>
                <line
                    x1="116"
                    y1="125.3"
                    x2="116"
                    y2="129"
                    style="stroke:black;stroke-width:1"
                />
                <line
                    x1="116"
                    y1="115.3"
                    x2="116"
                    y2="111.6"
                    style="stroke:black;stroke-width:1"
                />
                <line
                    x1="121"
                    y1="120.3"
                    x2="124.7"
                    y2="120.3"
                    style="stroke:black;stroke-width:1"
                />
                <line
                    x1="111"
                    y1="120.3"
                    x2="107.3"
                    y2="120.3"
                    style="stroke:black;stroke-width:1"
                />
                <text class="posscl" x="125" y="118">
                    X
                </text>
                <text class="posscl" x="125" y="130">
                    Y
                </text>
            </g>
            <g id="JogBar" transform="translate(250,0)">
                {zBars.map((bar) => (
                    <g
                        key={bar.id}
                        id={bar.id}
                        fill={bar.fill}
                        style={bar.deco ? "pointer-events:none;" : undefined}
                        onmouseup={
                            bar.deco
                                ? undefined
                                : (e) =>
                                      sendJogCommand(
                                          axes.Z,
                                          bar.id,
                                          dirs["Z_" + bar.dir] + bar.dist
                                      )
                        }
                        onmouseover={
                            bar.deco
                                ? undefined
                                : (e) =>
                                      onHoverJog(bar.label ? bar.label.id : "")
                        }
                        onmousedown={
                            bar.deco ? undefined : (e) => onMouseDown(bar.id)
                        }
                        onmouseout={
                            bar.deco
                                ? undefined
                                : (e) =>
                                      onOutJog(
                                          bar.label ? bar.label.id : "",
                                          bar.id
                                      )
                        }
                    >
                        {bar.path ? (
                            <path class="std" d={bar.path}></path>
                        ) : (
                            <rect
                                class="std"
                                x={bar.rect[0]}
                                y={bar.rect[1]}
                                width={bar.rect[2]}
                                height={bar.rect[3]}
                            ></rect>
                        )}
                        {bar.label && (
                            <g id={bar.label.id} style="opacity:0.2">
                                <circle
                                    class="scl"
                                    cx={bar.label.cx}
                                    cy={bar.label.cy}
                                    r={bar.label.r}
                                ></circle>
                                <text
                                    class="scl"
                                    x={bar.label.cx}
                                    y={bar.label.cy}
                                    font-size={bar.label.font}
                                    text-anchor="middle"
                                    dominant-baseline="central"
                                >
                                    {bar.label.text}
                                </text>
                            </g>
                        )}
                    </g>
                ))}
                <g id="+Z" fill-opacity=".6" pointer-events="none">
                    <path
                        class="std"
                        d="M50,20 l17,17 h-10 v11 h-14 v-11 h-10 z"
                        fill="DarkSeaGreen"
                    ></path>
                    <text class="jog" x={labelPos.zTop} y="36" id="axisup">
                        {labels.zTop}
                    </text>
                </g>
                <g id="-Z" fill-opacity=".6" pointer-events="none">
                    <path
                        class="std"
                        d="M50,220 l-17,-17 h10 v-11 h14 v11 h10 z"
                        fill="DarkSeaGreen"
                    ></path>
                    <text
                        class="jog"
                        x={labelPos.zBottom}
                        y="210"
                        id="axisdown"
                    >
                        {labels.zBottom}
                    </text>
                </g>
                <g
                    id="posz"
                    onmouseup={(e) => {
                        sendMoveCommand("posz", "posz")
                    }}
                    onmouseover={(e) => {
                        onHoverJog("posz")
                    }}
                    onmousedown={(e) => onMouseDown("posz")}
                    onmouseout={(e) => {
                        onOut("posz")
                    }}
                >
                    <title>{moveToTitleZ}</title>
                    <rect
                        class="movez"
                        x="-1"
                        y="110"
                        width="42"
                        height="20"
                        rx="5"
                    />
                    <circle class="cross" cx="13" cy="120.3" r="4"></circle>
                    <line
                        x1="13"
                        y1="125.3"
                        x2="13"
                        y2="128.8"
                        style="stroke:black;stroke-width:1"
                    />
                    <line
                        x1="13"
                        y1="115.3"
                        x2="13"
                        y2="111.6"
                        style="stroke:black;stroke-width:1"
                    />
                    <line
                        x1="4"
                        y1="120.3"
                        x2="8.7"
                        y2="120.3"
                        style="stroke:black;stroke-width:1"
                    />
                    <line
                        x1="18"
                        y1="120.3"
                        x2="21.7"
                        y2="120.3"
                        style="stroke:black;stroke-width:1"
                    />
                    <text class="posscl" x="25" y="122">
                        Z
                    </text>
                </g>
            </g>
        </svg>
    )
}

export { JogSvg }
