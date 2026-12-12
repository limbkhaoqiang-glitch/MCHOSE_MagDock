import { udp } from "@SignalRGB/udp";

const STATUS_PORT = 47631;
const BRIDGE_MAGIC = [0x4D, 0x43, 0x48, 0x53]; // "MCHS"
const STATUS_UNKNOWN = 0;
const STATUS_CHARGING = 1;
const STATUS_FULL = 2;

let statusSocket = null;
let currentStatus = STATUS_UNKNOWN;
let lastPollAt = 0;
let lastSentAt = 0;
let lastDiagnostic = null;
let sequence = 0;
let lastConfirmedChargeAt = 0;
const CHARGE_GRACE_MS = 20000;

export function Name() { return "MCHOSE A7 V3 Ultra+ Charge Status"; }
export function Publisher() { return "Community"; }
export function VendorId() { return 0x3837; }
export function ProductId() { return 0x1018; }
export function Type() { return "Hid"; }

export function Validate(endpoint) {
    return endpoint.usage_page === 0xFF01 && endpoint.usage === 0x0001;
}

function logWhenChanged(message) {
    if (message === lastDiagnostic) return;
    device.log(message);
    lastDiagnostic = message;
}

function statusName(status) {
    if (status === STATUS_CHARGING) return "charging";
    if (status === STATUS_FULL) return "full";
    return "unknown / idle";
}

function publishStatus(status, force) {
    const now = Date.now();
    if (!statusSocket) return;
    if (!force && status === currentStatus && now - lastSentAt < 2000) return;

    statusSocket.write([
        BRIDGE_MAGIC[0], BRIDGE_MAGIC[1], BRIDGE_MAGIC[2], BRIDGE_MAGIC[3], status
    ], "127.0.0.1", STATUS_PORT);
    if (status !== currentStatus || force) {
        device.log(`Charge bridge sending status: ${statusName(status)}`);
    }
    currentStatus = status;
    lastSentAt = now;
}

function queryChargeStatus() {
    // A7 V3 command 0x0900: status query, with XOR checksum over body bytes 1–6.
    const report = [0x4D, 0x01, 0x01, 0x00, 0x00, 0x09, 0x00, sequence, 0x08 ^ sequence];
    while (report.length < 64) report.push(0);
    sequence = (sequence + 1) & 0xFF;

    device.write(report, 64);
    const reply = device.read([0x4D], 64, 500);
    if (!reply || reply.length < 8) {
        logWhenChanged(`Charge query got no usable reply (${reply ? reply.length : 0} bytes).`);
        return null;
    }

    const hasReportId = reply[0] === 0x4D;
    const body = hasReportId ? 1 : 0;
    if (reply[body] !== 0x01) {
        logWhenChanged(`Charge reply has unexpected protocol version ${reply[body]}.`);
        return null;
    }

    const length = reply[body + 2];
    const command = reply[body + 3] | (reply[body + 4] << 8);
    if (command !== 0x0900 || length < 13) {
        logWhenChanged(`Charge reply mismatch (command 0x${command.toString(16)}, length ${length}).`);
        return null;
    }

    const data = body + 7;
    if (reply.length <= data + 12) {
        logWhenChanged(`Charge reply is truncated (${reply.length} bytes).`);
        return null;
    }

    const connected = reply[data + 10] !== 0;
    const chargeState = reply[data + 11];
    const batteryPercent = reply[data + 12];
    const rawPayload = [];
    for (let i = 0; i < length && i < 16; i++) {
        rawPayload.push(reply[data + i].toString(16).padStart(2, "0"));
    }
    logWhenChanged(`Charge data: connected=${connected}, chargeState=${chargeState}, battery=${batteryPercent}%, payload=${rawPayload.join(" ")}.`);

    if (!connected) return STATUS_UNKNOWN;
    if (chargeState === 1) return STATUS_CHARGING;
    if (chargeState === 2 || batteryPercent >= 100) return STATUS_FULL;
    return STATUS_UNKNOWN;
}

export function Initialize() {
    currentStatus = STATUS_UNKNOWN;
    lastPollAt = 0;
    lastSentAt = 0;
    lastDiagnostic = null;
    sequence = 0;
    lastConfirmedChargeAt = 0;

    try {
        statusSocket = udp.createSocket();
        statusSocket.on("error", (error) => device.log(`Charge bridge send error: ${error}`));
        device.log("A7 V3 charge monitor initialized; sending to dock plugin.");
        publishStatus(STATUS_UNKNOWN, true);
    } catch (error) {
        device.log(`Charge monitor initialization failed: ${error}`);
        statusSocket = null;
    }
}

export function Render() {
    const now = Date.now();
    if (now - lastPollAt < 1500) return;
    lastPollAt = now;

    let status = null;
    try {
        status = queryChargeStatus();
    } catch (error) {
        logWhenChanged(`Charge poll failed: ${error}`);
    }
    if (status === STATUS_CHARGING) {
        lastConfirmedChargeAt = now;
    } else if (status === STATUS_UNKNOWN && lastConfirmedChargeAt && now - lastConfirmedChargeAt < CHARGE_GRACE_MS) {
        // The device occasionally returns a valid but transient idle state while still charging.
        status = STATUS_CHARGING;
    }
    // Malformed or unrelated HID replies do not represent a status update. Keep the last
    // known state and let the dock's heartbeat timeout handle an inactive helper.
    if (status !== null) publishStatus(status, false);
}

export function Shutdown() {
    if (statusSocket) statusSocket.close();
    statusSocket = null;
}

