# MCHOSE MagDock SignalRGB plugin

This setup controls the magnetic RGB charging dock included with the MCHOSE A7 V3 Ultra+. It uses two SignalRGB plugins because the dock and wireless receiver are separate USB devices: one plugin reads the receiver's charge state, and the dock plugin controls the dock LEDs.

## Install

Copy both plugin files into `%USERPROFILE%\Documents\WhirlwindFX\Plugins`, then restart SignalRGB:

- `MCHOSE_MagDock.js` — controls the dock LEDs and handles the charge-state override.
- `MCHOSE_A7V3_ChargeStatus.js` — reads charge state from the A7 V3 Ultra+ wireless receiver.

Enable both devices in SignalRGB. Keep the mouse connected to its 2.4 GHz receiver while charging it on the MagDock. During charging, the dock plugin stops sampling the active layout's color and sets the dock's built-in blinking red effect. At full charge, it uses blinking green. When the receiver reports no charge state or stops sending updates, the dock follows the current SignalRGB layout again.

The plugins exchange status over localhost UDP port `47631`; the dock ignores status packets after five seconds without an update.

## Hardware and protocol

The dock is USB VID `3837`, PID `1012`; the A7 V3 Ultra+ receiver is VID `3837`, PID `1018`. The dock uses its firmware's `shining` effect (effect 2), so the color blinks on the device without being refreshed from the screen-color layout. The receiver plugin polls command `0x0900` and reads connection, charge-state, and battery fields from its response.

The MagDock lighting command and effects are described in the [OpenMouse MCHOSE protocol notes](https://github.com/OpenMouse-Project/mouse-protocol/blob/main/docs/mchose-protocol.md#the-magdock--a-second-device-a-second-protocol). The A7 V3 status framing and fields are documented in the [A7 V3 protocol section](https://github.com/OpenMouse-Project/mouse-protocol/blob/main/docs/mchose-protocol.md#the-a7-v3-generation). SignalRGB's [advanced communication docs](https://docs.signalrgb.com/developer/plugins/advanced-communication/) describe HID reads/writes and UDP sockets.

## Hardware check

This setup still needs an on-device check for HID timing, receiver endpoint selection, and the dock blink effect. The A7 V3 charge-state value `1` is confirmed on hardware as charging; value `2` is treated as fully charged, with battery 100% as a fallback.

