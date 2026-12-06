# Variables list

This list reflects variables used by the WebUI (`variablesTable.js` per target, ProbeCNC, LaserCNC, preferences).
Variables exist on the CNC (GRBL, grblHAL) and sand table targets only: the 3D printer targets have none (`src/targets/Printer3D/*/variablesTable.js`).

Commands sent from panels, macros and the terminal can contain variables, written `#name#`, replaced by their current value when the command is sent. The terminal panel menu entry `Commands variables` lists all variables with their current value; a click on a name inserts it in the command line.

-   From output:

    -   [PRB:0.000,0.000,0.000:0]  
        #prb_x#, #prb_y#, #prb_z#  
        grblHAL, according to the axis definition: #prb_a#, #prb_b#, #prb_c#, #prb_u#, #prb_v#, #prb_w#  
        The PRB values are read in the order of the reported axis letters (`[AXS:...]`).

    -   from ? report MPos:0.000,0.000,0.000,0.000,0.000,0.000  
        #pos_x#, #pos_y#, #pos_z#, #pos_a#, #pos_b#, #pos_c#,
        #pos_wx#, #pos_wy#, #pos_wz#, #pos_wa#, #pos_wb#, #pos_wc#  
        grblHAL, according to the axis definition: #pos_u#, #pos_v#, #pos_w#, #pos_wu#, #pos_wv#, #pos_ww#

Note: a `#name#` that is not a known variable is left unchanged in the command. On grblHAL, an axis missing from the status report gets the value `0`.

-   From UI

    -   Probe Panel (CNC)  
        Probe thickness: #probe_thickness#  
        Selected axis: #selected_axis#  
        Probe type (G38.2, G38.3, G38.4 or G38.5): #probe_type#  
        Maximum distance: #probe_max#  
        Retract distance, always positive: #probe_retract#  
        Retract distance signed to move away from the probed surface (positive for G38.2/G38.3, negative for G38.4/G38.5): #probe_retract_dir#  
        Feed rate: #probe_feedrate#  
        The sand table only has #selected_axis# and #probe_thickness#.

    -   Laser CNC Panel  
        Maximum value of laser: #laser_max#

-   Real time commands: `#SOFTRESET#`, `#FEEDHOLD#`, `#FO+10#`... (not printable, see [realtimecmd.md](realtimecmd.md)).

See also the "Command variables" section of [preferences.md](preferences.md).
