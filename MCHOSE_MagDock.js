// SignalRGB plugin for the MCHOSE MagDock bundled with the A7 V3 Ultra+.
// Hardware protocol: VID 0x3837, PID 0x1012, HID usage page 0xFF00/usage 0x0001.

let lastColor = null;

export function Name() { return "MCHOSE A7 V3 Ultra+ Magnetic Charging Dock"; }
export function Publisher() { return "Community"; }
export function VendorId() { return 0x3837; }
export function ProductId() { return 0x1012; }
export function Type() { return "hid"; }

// The dock exposes one globally controlled RGB zone. Its own firmware handles
// the physical LED strip, so the SignalRGB representation is one sample point.
export function Size() { return [3, 3]; }
export function LedNames() { return ["Charging Dock RGB"]; }
export function LedPositions() { return [[1, 1]]; }

export function Validate(endpoint) {
    return endpoint.usage_page === 0xFF00 && endpoint.usage === 0x0001;
}

function sendStaticColor(color) {
    // MagDock frame is 63 bytes, sent over unnumbered HID output report 0.
    // SignalRGB's HID write expects the leading zero report-ID byte here.
    // Command 39 takes the complete lighting setting block; effect 0 is static.
    const frame = [
        0x00,                   // HID report ID / zero prefix
        0xAA, 39, 0, 0, 0, 10, // magic, command, request, sequence, frames, param length
        1, 0, 6, 2, 4, 0,      // enabled, static, effect count, speed, brightness, music sync
        color[0], color[1], color[2],
        0                       // direction
    ];

    while (frame.length < 64) frame.push(0);
    device.write(frame, 64);
}

export function Initialize() {
    lastColor = null;
}

export function Render() {
    const color = device.color(1, 1);
    if (!color || color.length < 3) return;

    if (lastColor && color[0] === lastColor[0] && color[1] === lastColor[1] && color[2] === lastColor[2]) {
        return;
    }

    sendStaticColor(color);
    lastColor = [color[0], color[1], color[2]];
}

export function Shutdown() {
    // Leave the last color active. The dock has no documented software/hardware
    // ownership switch and restores its own setting after SignalRGB disconnects.
}
