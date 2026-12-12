# MCHOSE MagDock SignalRGB plugin

This add-on controls the MCHOSE MagDock RGB light and follows the SignalRGB canvas.

## Install

In SignalRGB, add this repository as an add-on and select the `main` branch:

`https://github.com/limbkhaoqiang-glitch/MCHOSE_MagDock`

Keep the **MCHOSE MagDock** device enabled. The plugin reads the canvas color and sends it to the dock. The charge-status helper has been removed.

The dock uses MCHOSE HID command 39. See the [OpenMouse MCHOSE MagDock protocol notes](https://github.com/OpenMouse-Project/mouse-protocol/blob/main/docs/mchose-protocol.md#the-magdock--a-second-device-a-second-protocol).
