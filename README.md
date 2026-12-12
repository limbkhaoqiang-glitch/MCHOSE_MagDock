# MCHOSE MagDock SignalRGB plugin

This plugin targets the magnetic RGB charging dock included with the MCHOSE A7 V3 Ultra+. The dock is a separate USB device from the mouse.

## Install

1. Copy `MCHOSE_MagDock.js` into `%USERPROFILE%\Documents\WhirlwindFX\Plugins`.
2. Restart SignalRGB.
3. Connect the dock by USB and enable its device entry in SignalRGB.

## What it does

The dock is identified as USB VID `3837`, PID `1012`. It receives one global color value and its controller drives the whole light strip. The plugin samples a single point on the SignalRGB canvas and sends that color using the dock's static mode. Built-in breathing, cycling, and music modes are not mapped to SignalRGB effects.

The protocol is documented by the [OpenMouse MCHOSE protocol notes](https://github.com/OpenMouse-Project/mouse-protocol/blob/main/docs/mchose-protocol.md#the-magdock--a-second-device-a-second-protocol), based on the MCHOSE M HUB web driver and checked against a real MagDock. SignalRGB plugin structure and HID writes follow the [SignalRGB plugin documentation](https://docs.signalrgb.com/developer/plugins/).

## Hardware check

This workspace does not have the dock attached, so the plugin has not been exercised against the physical device or SignalRGB's HID endpoint selection. If SignalRGB does not list it, check that Windows Device Manager reports `VID_3837&PID_1012` for the dock. A different PID or usage page means the plugin identity/filter needs adjusting for that hardware revision.
