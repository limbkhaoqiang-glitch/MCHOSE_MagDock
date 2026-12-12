const effect = 0; // Follow the SignalRGB canvas.

let lastColorKey = null;

export function Name() { return "MCHOSE MagDock"; }
export function Publisher() { return "Community"; }
export function VendorId() { return 0x3837; }
export function ProductId() { return 0x1012; }
export function Type() { return "Hid"; }

export function Size() { return [3, 3]; }
export function LedNames() { return ["Charging Dock RGB"]; }
export function LedPositions() { return [[1, 1]]; }

export function Validate(endpoint) {
    return endpoint.usage_page === 0xFF00 && endpoint.usage === 0x0001;
}

function sendDockColor(color) {
    // MagDock command 39 writes the complete lighting block.
    const frame = [
        0x00,
        0xAA, 39, 0, 0, 0, 10,
        1, effect, 6, 2, 4, 0,
        color[0], color[1], color[2],
        0
    ];

    while (frame.length < 64) frame.push(0);
    device.write(frame, 64);
}

export function Initialize() {
    lastColorKey = null;
    device.log("MCHOSE MagDock initialized; following SignalRGB canvas.");
}

export function Render() {
    const color = device.color(1, 1);
    if (!color || color.length < 3) return;

    const colorKey = `${color[0]}:${color[1]}:${color[2]}`;
    if (colorKey === lastColorKey) return;

    try {
        sendDockColor(color);
        lastColorKey = colorKey;
        device.log("Applying SignalRGB canvas color.");
    } catch (error) {
        device.log(`MagDock color write failed: ${error}`);
    }
}
