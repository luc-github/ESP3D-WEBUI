# preferences.json

There are 2 kind of preferences.json file:

- one that only save the values of the settings and which is stored in flash user space, the user one
- one that that define the parameters of each settings and which is part of the code, the application one

## User preferences.json

It is stored in flash user space, and it is used to store user preferences.
It is a json file but with specific format. 
```json
{
"custom": {
    "logo": "....",
    "help":"https://...",
    "information":"https://...",
},
 "settings": {
  "language": "default",
  "theme": "default",
  "autoload": true,
  "mobileview": false,
  "audio": false,
  "hapticfeedback": false,
  "audiofeedback": false,
  "showinformationpage": true,
  "showmachinesettings": true,
  "panelheight": "550",
  "panelminwidth": "340",
  "panelmaxwidth": "520",
  "enableautorepeat": false,
  "enableshortcuts": false,
  "autorepeatdelay": "500",
  "emergencystop": "M112",
  "fixedpanels": false,
  "panelsorder": [
   {
    "id": "Files",
    "name": "files"
   },
   {
    "id": "Terminal",
    "name": "terminal"
   },
   {
    "id": "Jog",
    "name": "jog",
    "value": "jog"
   },
   {
    "id": "Extruders",
    "name": "extruders"
   },
   {
    "id": "Temperatures",
    "name": "temperatures"
   },
   {
    "id": "Charts",
    "name": "charts"
   },
   {
    "id": "Status",
    "name": "status"
   },
   {
    "id": "Controls",
    "name": "controls"
   },
   {
    "id": "Notifications",
    "name": "notification"
   },
   {
    "id": "Macros",
    "name": "macros"
   },
   {
    "id": "Extracontents",
    "name": "extracontents"
   }
  ],
  "enablepolling": false,
  "pollingcmds": [
   {
    "id": "samplepolling",
    "name": "3s",
    "cmds": "M105",
    "refreshtime": "5000"
   }
  ],
  "showterminalpanel": true,
  "openterminalonstart": true,
  "verbose": true,
  "autoscroll": true,
  "showfilespanel": true,
  "openfilesonstart": true,
  "filesfilter": "g;G;gco;GCO;gcode;GCODE",
  "flashfs": true,
  "sort_flashfs_files": true,
  "tftfs": "none",
  "tftsd": false,
  "tftbttsdlistcmd": "M20 SD:#",
  "tftbttsdplaycmd": "M23 SD:#;M24",
  "tftbttsddeletecmd": "M30 SD:#",
  "tftmkssdlistcmd": "M998 1;M20 1:#",
  "tftmkssdplaycmd": "M998 1;M23 1:#;M24",
  "sort_tftsd_files": true,
  "tftusb": false,
  "tftbttusblistcmd": "M20 U:#",
  "tftmksusblistcmd": "M998 0;M23 0:#;M24",
  "tftbttusbplaycmd": "M23 U:#;M24",
  "tftbttusbdeletecmd": "M30 U:#",
  "tftmskusbplaycmd": "M998 0;M23 0:#;M24",
  "sort_tftusb_files": true,
  "sd": false,
  "sdlistcmd": "M21;M20",
  "sdplaycmd": "M21;M23 #;M24",
  "sddeletecmd": "M21;M30 #",
  "sort_sd_files": true,
  "sdext": false,
  "sdextlistcmd": "M21;M20",
  "sdextplaycmd": "M21;M23 #;M24",
  "sdextdeletecmd": "M21;M30 #",
  "sort_sdext_files": true,
  "default_filesystem": "FLASH",
  "showjogpanel": false,
  "openjogonstart": true,
  "swap_x_y": false,
  "invert_x": false,
  "invert_y": false,
  "invert_z": false,
  "xyfeedrate": "1000",
  "zfeedrate": "1000",
  "xpos": "100",
  "ypos": "100",
  "zpos": "100",
  "homecmd": "G28 $",
  "motoroff": "M84",
  "jogdistances": "100;10;1;0.1",
  "jogdistancesz": "10;1;0.1;0.01",
  "keymap": [
   {
    "id": "btn+X",
    "name": "btn+X",
    "key": "ArrowRight"
   },
   {
    "id": "btn-X",
    "name": "btn-X",
    "key": "ArrowLeft"
   },
   {
    "id": "btnHX",
    "name": "btnHX",
    "key": "X"
   },
   {
    "id": "btn+Y",
    "name": "btn+Y",
    "key": "ArrowUp"
   },
   {
    "id": "btn-Y",
    "name": "btn-Y",
    "key": "ArrowDown"
   },
   {
    "id": "btnHY",
    "name": "btnHY",
    "key": "Y"
   },
   {
    "id": "btn+Z",
    "name": "btn+Z",
    "key": "PageUp"
   },
   {
    "id": "btn-Z",
    "name": "btn-Z",
    "key": "PageDown"
   },
   {
    "id": "btnHZ",
    "name": "btnHZ",
    "key": "Z"
   },
   {
    "id": "btnHXYZ",
    "name": "btnHXYZ",
    "key": "Home"
   },
   {
    "id": "btnMoveXY",
    "name": "btnMoveXY",
    "key": "P"
   },
   {
    "id": "btnMoveZ",
    "name": "btnMoveZ",
    "key": "End"
   },
   {
    "id": "btnMotorOff",
    "name": "btnMotorOff",
    "key": "M"
   },
   {
    "id": "btndistSel+",
    "name": "btndistSel+",
    "key": "+"
   },
   {
    "id": "btndistSel-",
    "name": "btndistSel-",
    "key": "-"
   },
   {
    "id": "btndistSelZ+",
    "name": "btndistSelZ+",
    "key": "Alt++"
   },
   {
    "id": "btndistSelZ-",
    "name": "btndistSelZ-",
    "key": "Alt+-"
   },
   {
    "id": "btnEStop",
    "name": "btnEStop",
    "key": "Delete"
   }
  ],
  "shownotificationspanel": false,
  "opennotificationsonstart": false,
  "notifautoscroll": true,
  "showmacrospanel": false,
  "openmacrosonstart": false,
  "macros": [],
  "showextracontents": true,
  "openextrapanelsonstart": true,
  "extracontents": [
   {
    "id": "3jmbcy72o",
    "name": "click2go",
    "icon": "Move",
    "target": "panel",
    "source": "click2go.html",
    "type": "extension",
    "refreshtime": "0"
   },
   {
    "id": "2dlh96qn2",
    "name": "Image",
    "icon": "Meh",
    "target": "panel",
    "source": "luc.png",
    "type": "image",
    "refreshtime": "0"
   },
   {
    "id": "y1ci9xeca",
    "name": "gcodeViewer",
    "icon": "Box",
    "target": "panel",
    "source": "gcodeViewer.html",
    "type": "extension",
    "refreshtime": "0"
   }
  ],
  "showstatuspanel": false,
  "openstatusonstart": true,
  "sdpausecmd": "M25",
  "sdresumecmd": "M24",
  "sdstopcmd": "M524",
  "tftsdpausecmd": "M25",
  "tftsdresumecmd": "M24",
  "tftsdstopcmd": "M524",
  "tftusbpausecmd": "M25",
  "tftusbresumecmd": "M24",
  "tftusbstopcmd": "M524",
  "showtemperaturespanel": false,
  "opentemperaturesonstart": true,
  "showextruderctrls": true,
  "extrudermax": "280",
  "extruderpreheat": "190;220;230",
  "heatextruder": "M104 S$ T#",
  "showbedctrls": true,
  "bedmax": "140",
  "bedpreheat": "50;90;110",
  "heatbed": "M140 S$",
  "showchamberctrls": true,
  "chambermax": "140",
  "chamberpreheat": "50;90;110",
  "heatchamber": "M141 S$",
  "showprobectrls": true,
  "showredundantctrls": true,
  "showboardctrls": true,
  "showchartspanel": false,
  "openchartsonstart": true,
  "showextruderchart": true,
  "showredundantchart": true,
  "showbedchart": true,
  "showchamberchart": true,
  "showprobechart": true,
  "showboardchart": true,
  "showsensorchart": true,
  "showextruderspanel": false,
  "openextrudersonstart": true,
  "efeedrate": "400",
  "extruderdistance": "5;10;100",
  "ismixedextruder": false,
  "enumber": "1",
  "ecolors": "blue;red;green;#FF00FF;cyan;black",
  "showextracontrolspanel": false,
  "openextracontrolsonstart": true,
  "showfanctrls": true,
  "fanpresets": "0;20;50;75;100",
  "fancmd": "M106 S$ P#",
  "showspeedctrls": true,
  "speedpresets": "20;50;75;100;125;150;175;200;250;300",
  "speedcmd": "M220 S$",
  "showflowratectrls": true,
  "flowratepresets": "20;50;75;100;125;150;175;200;250;300",
  "flowratecmd": "M221 S$ T#",
  "showsensorctrls": true
 },
 "extensions": {
  "gcodeViewer": {
   "showTravels": false,
   "invertXY": false,
   "invertFrontBack": false,
   "enableSmartZoom": false,
   "invertWheelDirection": false,
   "controlRendering": true
  }
 }
}
```

### The custom section

The custom section is used to define the custom logo, help and information links.
The logo is a svg file. where the height and the color and the background color are replaced by the following variables to be replaced in the svg file:

- {height}
- {color}
- {bgcolor}

The help and information links are urls displayed in the about page.


```json
{
    "custom": {
        "logo": "....",
        "help":"https://...",
        "information":"https://...",
    },
    ...
```

### The settings section

This section is used to define the settings of the web UI.
only settingsd id and values are stored and used.

```json 
{
"settings": {
  "language": "default",
  "theme": "default",
  "autoload": true,
  "mobileview": false,
  "audio": false,
  "hapticfeedback": false,
  "audiofeedback": false,
  "showinformationpage": true,
  "showmachinesettings": true,
  "enableautorepeat": false,
  "enableshortcuts": false,
  "autorepeatdelay": "500",
  "emergencystop": "M112",
  "fixedpanels": false,
  "panelsorder": [
   {
    "id": "Files",
    "name": "files"
   },
   {
    "id": "Terminal",
    "name": "terminal"
...
}
```

### The extensions section

This section is used to store the settings used by the extensions.

```json
{
    "extensions": {
        "gcodeViewer": {
            "showTravels": false,
            "invertXY": false,
            "invertFrontBack": false,
            "enableSmartZoom": false,
            "invertWheelDirection": false,
            "controlRendering": true
        }
    }
...
```

## Application preferences.json

Storted in webUI code it is used to know how to display and handle each setting.
The settings definition depend of the target firmware( Marlin, Grbl, etc...) and system group (CNC, 3DPrinter, etc...).

So the json is splited  in several part that are merged at compile time.

The json has same number of sections as the WebUI has panels.

```
{
    "settings": {
        "status": [
            {
                "id": "showstatuspanel",
                "type": "boolean",
                "label": "S63",
                "value": true
            },
            {
                "id": "openstatusonstart",
                "type": "boolean",
                "label": "S93",
                "value": true
            }
        ],
        "temperatures": [
            {
                "id": "showtemperaturespanel",
                "type": "boolean",
                "label": "S63",
                "value": true
            },
            {
                "id": "opentemperaturesonstart",
                "type": "boolean",
                "label": "S93",
                "value": true
            },
            {
                "id": "showextruderctrls",
                "type": "boolean",
                "label": "P82",
                "value": true
            },
            {
                "id": "extrudercontrolsgroup",
                "type": "group",
                "label": "",
                "depend": [{ "id": "showextruderctrls", "value": true }],
                "value": [
                    {
                        "id": "extrudermax",
                        "type": "number",
                        "label": "P48",
                        "value": "280",
                        "append": "P72"
                    },
                    {
                        "id": "extruderpreheat",
                        "separator": ";",
                        "min": "0",
                        "type": "text",
                        "label": "P104",
                        "value": "190;220;230",
                        "append": "P72",
                        "help": "S97"
                    },
                    {
                        "id": "heatextruder",
                        "type": "text",
                        "label": "P106",
                        "value": "M104 S$ T#",
                        "help": "P94"
                    }
                ]
            },
            {
                "id": "showbedctrls",
                "type": "boolean",
                "label": "P83",
                "value": true
            },
            {
                "id": "bedcontrolsgroup",
                "type": "group",
                "label": "",
                "depend": [{ "id": "showbedctrls", "value": true }],
                "value": [
                    {
                        "id": "bedmax",
                        "type": "number",
                        "label": "P48",
                        "value": "140",
                        "append": "P72",
                        "min": "1"
                    },
                    {
                        "id": "bedpreheat",
                        "separator": ";",
                        "min": "0",
                        "type": "text",
                        "label": "P104",
                        "value": "50;90;110",
                        "append": "P72",
                        "help": "S97"
                    },
                    {
                        "id": "heatbed",
                        "type": "text",
                        "label": "P106",
                        "value": "M140 S$",
                        "help": "P94"
                    }
                ]
            },
            {
                "id": "showchamberctrls",
                "type": "boolean",
                "label": "P84",
                "value": true
            },
            {
                "id": "chambercontrolsgroup",
                "type": "group",
                "label": "",
                "depend": [{ "id": "showchamberctrls", "value": true }],
                "value": [
                    {
                        "id": "chambermax",
                        "type": "number",
                        "label": "P48",
                        "value": "140",
                        "append": "P72"
                    },
                    {
                        "id": "chamberpreheat",
                        "separator": ";",
                        "min": "0",
                        "type": "text",
                        "label": "P104",
                        "append": "P72",
                        "value": "50;90;110",
                        "help": "S97"
                    },
                    {
                        "id": "heatchamber",
                        "type": "text",
                        "label": "P106",
                        "value": "M141 S$",
                        "help": "P94"
                    }
                ]
            },
            {
                "id": "showprobectrls",
                "type": "boolean",
                "label": "P85",
                "value": true
            },
            {
                "id": "showredundantctrls",
                "type": "boolean",
                "label": "P86",
                "value": true
            },
            {
                "id": "showboardctrls",
                "type": "boolean",
                "label": "P87",
                "value": true
            }
        ],
        "charts": [
            {
                "id": "showchartspanel",
                "type": "boolean",
                "label": "S63",
                "value": true
            },
            {
                "id": "openchartsonstart",
                "type": "boolean",
                "label": "S93",
                "value": true
            },
            {
                "id": "showextruderchart",
                "type": "boolean",
                "label": "P82",
                "value": true
            },
            {
                "id": "showredundantchart",
                "type": "boolean",
                "label": "P86",
                "value": true
            },
            {
                "id": "showbedchart",
                "type": "boolean",
                "label": "P83",
                "value": true
            },
            {
                "id": "showchamberchart",
                "type": "boolean",
                "label": "P84",
                "value": true
            },
            {
                "id": "showprobechart",
                "type": "boolean",
                "label": "P85",
                "value": true
            },
            {
                "id": "showboardchart",
                "type": "boolean",
                "label": "P87",
                "value": true
            },
            {
                "id": "showsensorchart",
                "type": "boolean",
                "label": "P88",
                "value": true,
                "depend": [{ "id": "showsensorctrls", "value": true }]
            }
        ],
 ...
```
### Format of each setting
Each setting is composed of id, type, label, value
Where id must be unique in whole json file, value is the default value, label can be the text or the reference of translated id.
the type can be one of the following, each one can have also extra entries described as below:

1. "pickup":
It is used in interface tab to select language or theme
   - "id" (mandatory)
   - "type" (mandatory)
   - "label" (mandatory)
   - "value" (mandatory) a string with the selected value  

2. "boolean":
It is used to select a boolean value like for a checkbox or a switch
   - "id" (mandatory)
   - "type" (mandatory)
   - "label" (mandatory)   
   - "value" (mandatory) a boolean value
   - "help" (optionnal) a string with a help text in tooltip
   - "depend" (optionnal) to show or hide a field based on the value of another field

3. "group":
It is used to group fields together, it may contain any type of fields but not another group
   - "id" (mandatory)
   - "type" (mandatory)
   - "label" (optional)
   - "value" (mandatory) an array of fields
   - "depend" (optionnal) to show or hide a field based on the value of another field

4. "number":
It is used to select a number value float or integer
   - "id" (mandatory)
   - "type" (mandatory)
   - "label" (mandatory)
   - "min" (optional) a string with the minimum value
   - "max" (optional) a string with the maximum value
   - "help" (optionnal) a string with a help text in tooltip
   - "step" (optionnal) a string with the step value for the input, can be a float
   - "placeholder" (optionnal) a string with a placeholder text
   - "append" (optionnal) a string to append to the value input like a unit
   - "value" (mandatory) a number value
   - "depend" (optionnal)  to show or hide a field based on the value of another field

5. "text":
It is used to select a text value
   - "id" (mandatory)
   - "type" (mandatory)
   - "label" (mandatory)
   - "value" (mandatory) a string with the selected value
   - "help" (optionnal) a string with a help text in tooltip
   - "placeholder" (optionnal) a string with a placeholder text
   - "depend" (optionnal) to show or hide a field based on the value of another field
   - "min" (optionnal) minimum length of the text, or minimum value of each entry for a list (see "separator")
   - "max" (optionnal) maximum length of the text, or maximum value of each entry for a list (see "separator")
   - "regexpattern" (optionnal) a string with a regex to validate the text, ignored for a list
   - "append" (optionnal) a string to append to the value input like a unit
   - "separator" (optionnal) marks the text as a list of values separated by this string, usually `;`
   - "min_count" (optionnal) for a list, minimum number of entries, default is 1, use 0 to allow an empty list
   - "max_count" (optionnal) for a list, maximum number of entries, default is no limit

   For a list:
   - empty entries are invalid (`100;;10` or a trailing `;`)
   - when "min" or "max" is set, each entry must be a number within the range
   - the tooltip shows the expected number of entries, e.g. `use ; to separate (4 entries)`

   Example, 4 jog distances in mm:
   ```json
   {
       "id": "jogdistances",
       "type": "text",
       "label": "P125",
       "value": "100;10;1;0.1",
       "separator": ";",
       "min_count": 4,
       "max_count": 4,
       "min": "0.001",
       "append": "P16",
       "help": "S97"
   }
   ```

6. "list":
It is used in interface tab to select a value from a list (macros, extracontent, panels order, shorkeys)
   - "id" (mandatory)
   - "depend" (optionnal) to show or hide a field based on the value of another field
   - "fixed" (optionnal) 
   - "sorted" (optionnal)
   - "type" (mandatory)
   - "label" (mandatory)
   - "value" (mandatory)
   - "nodelete" (optionnal)
   - "editable" (optionnal)

7. "select":
This one is used to select a value from a drop list
   - "id" (mandatory)
   - "type" (mandatory)     
   - "label" (optional)
   - "value" (mandatory) a string with the selected value
   - "options" (mandatory) an array of objects with the options
   - "help" (optionnal) a string with a help text in tooltip
   - "depend" (optionnal) to show or hide a field based on the value of another field

8. "button":
It shows a button that runs an action of the interface tab (e.g. the extensions scan)
   - "id" (mandatory)
   - "type" (mandatory)
   - "text" (mandatory) the button text or the reference of translated id
   - "action" (mandatory) the action name, e.g. `scanExtensions`
   - "icon" (optionnal) a Feather icon name
   - "depend" (optionnal) to show or hide a field based on the value of another field

   Example (`src/targets/preferences.json`):
   ```json
   {
       "id": "scanextensions",
       "type": "button",
       "text": "S237",
       "action": "scanExtensions",
       "icon": "Search",
       "depend": [{ "id": "showextracontents", "value": true }]
   }
   ```

### The depend parameter

The depend parameter is used to show or hide a field based on the value of another field or another setting
you can refer to an id that is present in current json or some extra id available in [ESP800] response in that case use connection_id, and test against the value or against the not value like :
like :
```json 
"depend": [{ "id": "showextruderctrls", "value": true }],
```
or 

```json
 "depend": [{ "connection_id": "Screen", "value": "=='none'" }]
 ```

 ```json
 "depend": [{"id": "tftfs", "notvalue": "none"}]
 ```

 You can combine different depend conditions:
 
 1 - And
 If in same section it means all the conditions must be true (AND)

 ```

  "depend": [
                { "connection_id": "Screen", "value": "=='none'" },
                { "connection_id": "FWTargetID", "value": "!='30'" },
                { "id": "showfilespanel", "value": true }
            ]
```

2 - Or
If only one condition must be true use `orGroups`
```
"depend": [
            {
                "orGroups": [
                    [{
                        "id": "sd",
                        "value": true
                    }],
                    [{
                        "id": "flashfs",
                        "value": true
                    }],
                    [{ "id": "sdext", "value": true }]
                ]
            }
        ]
```

3 - Or & And Combination
If you need to combine 2 or more conditions it is also possible

```json
"depend": [
    {
        "id": "showfilespanel",
        "value": true
    },
    {
        "orGroups": [
            [{
                "id": "sd",
                "value": true
            }],
            [{
                "id": "flashfs",
                "value": true
            }],
            [{ "id": "sdext", "value": true }],
            [{"id": "tftfs", "notvalue": "none"},{ "id": "tftsd", "value": true }],
            [{"id": "tftfs", "notvalue": "none"},{ "id": "tftusb", "value": true }]
        ]
    }
],
```

### Jog distances

The jog step distances of the Jog panels are set by text lists (see "separator"):

| Target | Setting | Default | Rules |
|---|---|---|---|
| 3D printer | `jogdistances` (X and Y) | `100;10;1;0.1` | exactly 4 values in mm, they are the 4 rings of the jog SVG |
| 3D printer | `jogdistancesz` (Z) | `10;1;0.1;0.01` | exactly 4 values in mm, they are the 4 levels of the Z bar |
| CNC | `jogdistances` (X and Y) | `mm;100;50;10;1;0.1;in;1;0.5;0.1;0.01;0.001` | `mm` and `in` tags start the list used for each work unit, values without tag are mm |
| CNC | `jogdistancesz` (Z) | `mm;10;1;0.1;0.01;in;0.5;0.1;0.01;0.001` | same format |
| CNC | `jogdistancesabc` (A, B, C) | `90;45;10;1;0.1` | degrees for rotary axes, not converted by G20 |
| Sand table | `jogdistances`, `jogdistancesz`, `jogdistancesabc` | same as CNC | same as CNC (`SandTable/GRBL/preferences.json:96-121`) |

If a saved 3D printer list has not exactly 4 different values, the default list is used.

Keyboard shortcuts select the next or previous distance:
- `btndistSel+` / `btndistSel-` for X and Y
- `btndistSelZ+` / `btndistSelZ-` for Z
- `btndistSelA+` / `btndistSelA-` for the extra axes (CNC)

### Command variables

Commands sent from panels, macros and the terminal can contain variables, written `#name#`, replaced by their current value when the command is sent.
The terminal panel menu entry `Commands variables` lists all variables with their current value, a click on a name inserts it in the command line.
In the panels, the tooltip of a field label shows the variable it sets.

CNC variables:

| Variable | Value |
|---|---|
| `#pos_x#`, `#pos_y#`, `#pos_z#`... | machine position of each axis |
| `#pos_wx#`, `#pos_wy#`, `#pos_wz#`... | work position of each axis |
| `#prb_x#`, `#prb_y#`, `#prb_z#`... | last probe result of each axis |
| `#laser_max#` | laser panel maximum power |
| `#selected_axis#` | probe panel axis |
| `#probe_type#` | probe panel type: G38.2, G38.3, G38.4 or G38.5 |
| `#probe_max#` | probe panel maximum distance |
| `#probe_retract#` | probe panel retract distance, always positive |
| `#probe_retract_dir#` | retract distance signed to move away from the probed surface: positive for G38.2/G38.3, negative for G38.4/G38.5 |
| `#probe_feedrate#` | probe panel feed rate |
| `#probe_thickness#` | probe panel touch plate thickness |
| `#SOFTRESET#`, `#FEEDHOLD#`, `#FO+10#`... | real time commands, not printable |

The probe panel variables are set when the probe panel is displayed and each time a field changes.

The default probe post command (`probepostcommand`) sets the work origin then retracts:
```
G10 L20 P0 #selected_axis##probe_thickness#;G91;G0 #selected_axis##probe_retract_dir#;G90
```
