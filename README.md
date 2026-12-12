# MCHOSE MagDock SignalRGB plugin

This plugin controls the magnetic RGB charging dock included with the MCHOSE A7 V3 Ultra+. It uses a companion receiver plugin to read mouse charging state and pass it to the dock plugin over localhost UDP.

## Install

Copy both plugin files into `%USERPROFILE%\Documents\WhirlwindFX\Plugins`, then restart SignalRGB:

- `MCHOSE_MagDock.js` — controls the dock LEDs.
- `MCHOSE_A7V3_ChargeStatus.js` — reads charge state from the A7 V3 Ultra+ wireless receiver.

Enable both devices in SignalRGB. Keep the mouse connected to its 2.4 GHz receiver while it is charging on the MagDock. When the receiver reports charging, the dock blinks red. When it reports charge state 2 or 100% battery, the dock blinks green. When status is unavailable, the dock returns to the normal SignalRGB canvas color.

The plugins exchange a short status packet over UDP on localhost port `47631`. The dock plugin stops trusting status packets after five seconds without an update.

## Hardware and protocol

The dock is USB VID `3837`, PID `1012`; the A7 V3 Ultra+ receiver is VID `3837`, PID `1018`. The dock plugin uses its firmware's `shining` effect (effect 2) to blink its selected color. The receiver plugin polls command `0x0900` and reads connection, charge-state, and battery fields from the response.

The MagDock lighting command and effects are described in the [OpenMouse MCHOSE protocol notes](https://github.com/OpenMouse-Project/mouse-protocol/blob/main/docs/mchose-protocol.md#the-magdock--a-second-device-a-second-protocol). The A7 V3 status framing and fields are documented in the [A7 V3 protocol section](https://github.com/OpenMouse-Project/mouse-protocol/blob/main/docs/mchose-protocol.md#the-a7-v3-generation). SignalRGB's [advanced communication docs](https://docs.signalrgb.com/developer/plugins/advanced-communication/) describe HID reads/writes and UDP sockets.

## Hardware check

This workspace does not have the dock, mouse, or SignalRGB device runtime attached. The HID request/response timing, receiver endpoint selection, and dock blink effect therefore still need an on-device check. The A7 V3 charge-state value `1` is confirmed on hardware as charging; value `2` is treated as fully charged, with battery 100% as a fallback.

