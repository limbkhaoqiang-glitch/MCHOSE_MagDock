import { udp } from "@SignalRGB/udp";

const STATUS_PORT = 47631;
const BRIDGE_MAGIC = [0x4D, 0x43, 0x48, 0x53]; // "MCHS"
const STATUS_UNKNOWN = 0;
const STATUS_CHARGING = 1;
const STATUS_FULL = 2;
const STATUS_TIMEOUT_MS = 5000;

let statusSocket = null;
let mouseStatus = STATUS_UNKNOWN;
let lastStatusAt = 0;
let lastOutputKey = null;
let lastLoggedStatus = null;
let lastIgnoredPacket = null;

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

function sendDockColor(color, effect) {
    // MagDock command 39 writes the complete lighting block; effect 2 is shining.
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

function readMouseStatus(data) {
    if (!data || data.length < 5) {
        const diagnostic = `Ignored short charge packet (${data ? data.length : 0} bytes).`;
        if (diagnostic !== lastIgnoredPacket) {
            device.log(diagnostic);
            lastIgnoredPacket = diagnostic;
        }
        return;
    }
    if (data[0] !== BRIDGE_MAGIC[0] || data[1] !== BRIDGE_MAGIC[1] ||
        data[2] !== BRIDGE_MAGIC[2] || data[3] !== BRIDGE_MAGIC[3]) {
        const sample = Array.from(data).slice(0, 8).map(byte => byte.toString(16).padStart(2, "0")).join(" ");
        const diagnostic = `Ignored charge packet with unexpected header (${data.length} bytes): ${sample}.`;
        if (diagnostic !== lastIgnoredPacket) {
            device.log(diagnostic);
            lastIgnoredPacket = diagnostic;
        }
        return;
    }

    const status = data[4];
    if (status !== STATUS_UNKNOWN && status !== STATUS_CHARGING && status !== STATUS_FULL) {
        const diagnostic = `Ignored charge packet with unknown status ${status}.`;
        if (diagnostic !== lastIgnoredPacket) {
            device.log(diagnostic);
            lastIgnoredPacket = diagnostic;
        }
        return;
    }
    lastIgnoredPacket = null;
    mouseStatus = status;
    lastStatusAt = Date.now();
    if (status !== lastLoggedStatus) {
        const label = status === STATUS_CHARGING ? "charging" : status === STATUS_FULL ? "full" : "unknown / idle";
        device.log(`Charge bridge received status: ${label}.`);
        lastLoggedStatus = status;
    }
}

export function Initialize() {
    mouseStatus = STATUS_UNKNOWN;
    lastStatusAt = 0;
    lastOutputKey = null;
    lastLoggedStatus = null;
    lastIgnoredPacket = null;

    try {
        statusSocket = udp.createSocket();
        statusSocket.on("message", readMouseStatus);
        statusSocket.on("error", (error) => device.log(`Charge status bridge error: ${error}`));
        statusSocket.bind(STATUS_PORT);
        device.log(`MCHOSE MagDock initialized; listening on UDP ${STATUS_PORT}.`);
    } catch (error) {
        device.log(`Charge status listener initialization failed: ${error}`);
        statusSocket = null;
    }
}

export function Render() {
    const now = Date.now();
    const statusIsFresh = lastStatusAt > 0 && now - lastStatusAt < STATUS_TIMEOUT_MS;
    const status = statusIsFresh ? mouseStatus : STATUS_UNKNOWN;

    let color;
    let effect;
    if (status === STATUS_CHARGING) {
        color = [255, 0, 0];
        effect = 2;
    } else if (status === STATUS_FULL) {
        color = [0, 255, 0];
        effect = 2;
    } else {
        color = device.color(1, 1);
        effect = 0;
    }

    if (!color || color.length < 3) return;
    const outputKey = `${status}:${effect}:${color[0]}:${color[1]}:${color[2]}`;
    if (outputKey === lastOutputKey) return;

    try {
        sendDockColor(color, effect);
        device.log(status === STATUS_CHARGING ? "Applying blinking red charging override." :
            status === STATUS_FULL ? "Applying blinking green full-charge override." :
            "Applying SignalRGB canvas color.");
        lastOutputKey = outputKey;
    } catch (error) {
        device.log(`MagDock color write failed: ${error}`);
    }
}

export function Shutdown() {
    if (statusSocket) statusSocket.close();
    statusSocket = null;
}



