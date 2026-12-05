# Real time commands variables

This list reflects realtime commands used by the WebUI (`realCommandsTable.js` per target, StatusCNC, OverridesCNC, SpindleCNC, preferences).

## grbl

-   0x18 (ctrl-x) : Soft-Reset : #SOFTRESET#
-   ? : Request a real-time report #STATUSREPORT#
-   ~ : Cycle start / resume #CYCLESTART#
-   ! : Feed hold #FEEDHOLD#
-   0x84 : Safety Door #SAFETYDOOR#
-   0x85 : Jog Cancel #JOGCANCEL#

Feed Overrides

-   0x90 : Set 100% of programmed rate. #FO100#
-   0x91 : Increase 10% #FO+10#
-   0x92 : Decrease 10% #FO-10#
-   0x93 : Increase 1% #FO+1#
-   0x94 : Decrease 1% #FO-1#

Rapid Overrides

-   0x95 : Set to 100% full rapid rate. #RO100#
-   0x96 : Set to 50% of rapid rate. #RO50#
-   0x97 : Set to 25% of rapid rate. #RO25#

Spindle Speed Overrides 10%->200%

-   0x99 : Set 100% of programmed spindle speed #SSO100#
-   0x9A : Increase 10% #SSO+10#
-   0x9B : Decrease 10% #SSO-10#
-   0x9C : Increase 1% #SSO+1#
-   0x9D : Decrease 1% #SSO-1#

Toggle commands

-   0x9E : Toggle Spindle Stop #T-SPINDLESTOP#
-   0xA0 : Toggle Flood Coolant #T-FLOODCOOLANT#
-   0xA1 : Toggle Mist Coolant #T-MISTCOOLANT#

```
[{name:"#SOFTRESET#", value:"\x18"},
{name:"#SAFETYDOOR#", value:"\x84"},
{name:"#JOGCANCEL#", value:"\x85"},
{name:"#FO100#", value:"\x90"},
{name:"#FO+10#", value:"\x91"},
{name:"#FO-10#", value:"\x92"},
{name:"#FO+1#", value:"\x93"},
{name:"#FO-1#", value:"\x94"},
{name:"#RO100#", value:"\x95"},
{name:"#RO50#", value:"\x96"},
{name:"#RO25#", value:"\x97"},
{name:"#SSO100#", value:"\x99"},
{name:"#SSO+10#", value:"\x9A"},
{name:"#SSO-10#", value:"\x9B"},
{name:"#SSO+1#", value:"\x9C"},
{name:"#SSO-1#", value:"\x9D"},
{name:"#T-SPINDLESTOP#", value:"\x9E"},
{name:"#T-FLOODCOOLANT#", value:"\xA0"},
{name:"#T-MISTCOOLANT#", value:"\xA1"}
]
```

## grblHAL

-   0x18 (ctrl-x) : Soft-Reset : #SOFTRESET#
-   0x80 : Instead of ? for requesting a real-time report #STATUSREPORT#
-   0x81 : Instead of ~ for requesting cycle start #CYCLESTART#
-   0x82 : Instead of ! for requesting feed hold "#FEEDHOLD#
-   0x83 : Request parser state report #PARSERREPORT#
-   0x84 : Safety Door #SAFETYDOOR#
-   0x85 : Jog Cancel #JOGCANCEL#
-   0x87 : Request a complete real-time report #COMPLETEREPORT#
-   0x88 : Toggle the virtual optional stop switch #T-STOPSWITCH#
-   0x8B : MPG enable toggle #MPG-ENABLE-TOGGLE#

Feed Overrides

-   0x90 : Set 100% of programmed rate. #FO100#
-   0x91 : Increase 10% #FO+10#
-   0x92 : Decrease 10% #FO-10#
-   0x93 : Increase 1% #FO+1#
-   0x94 : Decrease 1% #FO-1#

Rapid Overrides

-   0x95 : Set to 100% full rapid rate. #RO100#
-   0x96 : Set to 50% of rapid rate. #RO50#
-   0x97 : Set to 25% of rapid rate. #RO25#

Spindle Speed Overrides 10%->200%

-   0x99 : Set 100% of programmed spindle speed #SSO100#
-   0x9A : Increase 10% #SSO+10#
-   0x9B : Decrease 10% #SSO-10#
-   0x9C : Increase 1% #SSO+1#
-   0x9D : Decrease 1% #SSO-1#

Toggles and extras

-   0x9E : Toggle Spindle Stop #T-SPINDLESTOP#
-   0xA0 : Toggle Flood Coolant #T-FLOODCOOLANT#
-   0xA1 : Toggle Mist Coolant #T-MISTCOOLANT#
-   0xA2 : Request a PID report #PIDREPORT#
-   0xA3 : Acknowledge a tool change request #TOOLCHANGE#
-   0xA4 : Toggle the virtual optional probe connected switch #T-PROBE#

```
{ name: "#SOFTRESET#", value: "\x18" },
{ name: "#STATUSREPORT#", value: "\x80"},
{ name: "#CYCLESTART#", value: "\x81" },
{ name: "#FEEDHOLD#", value: "\x82" },
{ name: "#PARSERREPORT#", value: "\x83" },
{ name: "#SAFETYDOOR#", value: "\x84" },
{ name: "#JOGCANCEL#", value: "\x85" },
{ name: "#COMPLETEREPORT#", value: "\x87" },
{ name: "#T-STOPSWITCH#", value: "\x88" },
{ name: "#MPG-ENABLE-TOGGLE#", value: "\x8B" },
{ name: "#FO100#", value: "\x90" },
{ name: "#FO+10#", value: "\x91" },
{ name: "#FO-10#", value: "\x92" },
{ name: "#FO+1#", value: "\x93" },
{ name: "#FO-1#", value: "\x94" },
{ name: "#RO100#", value: "\x95" },
{ name: "#RO50#", value: "\x96" },
{ name: "#RO25#", value: "\x97" },
{ name: "#SSO100#", value: "\x99" },
{ name: "#SSO+10#", value: "\x9A" },
{ name: "#SSO-10#", value: "\x9B" },
{ name: "#SSO+1#", value: "\x9C" },
{ name: "#SSO-1#", value: "\x9D" },
{ name: "#T-SPINDLESTOP#", value: "\x9E" },
{ name: "#T-FLOODCOOLANT#", value: "\xA0" },
{ name: "#T-MISTCOOLANT#", value: "\xA1" },
{ name: "#PIDREPORT#", value: "\xA2" },
{ name: "#TOOLCHANGE#", value: "\xA3" },
{ name: "#T-PROBE#", value: "\xA4" },
];
```

## How the WebUI sends them

-   Send a real time command on its own, for example `#JOGCANCEL#` alone in the terminal or in a macro line. The WebUI replaces the variable with its byte and sends it through `/command?cmd=`. ESP3D sends it to the controller at once, without a line ending.
-   A byte from 0x80 is URL-encoded as UTF-8: `0x85` travels as `%C2%85`. ESP3D drops the `0xC2` and the controller receives the single byte `0x85`. ESP3D versions after 3.1.3 do this; 3.1.3 and older also forward the `0xC2` byte.
-   Inside a longer line (`G0 X10 #FEEDHOLD#`), the variable is part of that line: ESP3D does not handle it as a real time command.

### grblHAL MPG mode

When an MPG pendant has control (`MPG:1` in the status report), grblHAL turns off reception on the ESP3D port: every command sent by the WebUI is lost, real time commands included (feed hold, reset, overrides), and nothing is replayed after `MPG:0`. Only ESP3D commands (`[ESP...]`) still work, because ESP3D handles them itself. The WebUI shows an `MPG` badge in the status panel and an error toast for each lost command; the command is still sent. `0x8B` (#MPG-ENABLE-TOGGLE#) is only read on the MPG port, so the WebUI cannot switch MPG mode on or off.
