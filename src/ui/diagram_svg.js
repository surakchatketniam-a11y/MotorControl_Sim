// ==============================================================
// MotorControl_Sim - UI: Single Line & Control Diagram SVG Renderer
// วาดแบบวงจรมาตรฐาน (Single-Line Power 3~ + Control Ladder 220VAC)
// เพื่อให้นักเรียนใช้วิเคราะห์รายการอุปกรณ์ก่อนเบิกจากห้องเครื่องมือ
// ==============================================================

function sldLine(x1, y1, x2, y2, cls) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" class="' + (cls || 'sld-wire') + '"/>';
}

function sldDot(x, y) {
    return '<circle cx="' + x + '" cy="' + y + '" r="3.5" class="sld-node"/>';
}

function sldSlash3(x, y) {
    return '<g class="sld-slash3">' +
        '<line x1="' + (x - 7) + '" y1="' + (y + 4) + '" x2="' + (x + 7) + '" y2="' + (y - 4) + '"/>' +
        '<line x1="' + (x - 7) + '" y1="' + (y + 10) + '" x2="' + (x + 7) + '" y2="' + (y + 2) + '"/>' +
        '<line x1="' + (x - 7) + '" y1="' + (y + 16) + '" x2="' + (x + 7) + '" y2="' + (y + 8) + '"/>' +
    '</g>';
}

// หน้าสัมผัสแนวตั้ง NO (ช่วง y-18 ถึง y+18)
function sldVContactNO(x, y, label, pins) {
    return '<g class="sld-sym">' +
        sldLine(x, y - 18, x, y - 8) +
        sldLine(x, y + 8, x, y + 18) +
        '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + (x - 10) + '" y2="' + (y - 7) + '" class="sld-contact-arm"/>' +
        '<text x="' + (x + 12) + '" y="' + (y - 2) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
        (pins ? '<text x="' + (x + 12) + '" y="' + (y + 11) + '" class="sld-pin">' + escapeHtml(pins) + '</text>' : '') +
    '</g>';
}

// หน้าสัมผัสแนวตั้ง NC (ช่วง y-18 ถึง y+18)
function sldVContactNC(x, y, label, pins) {
    return '<g class="sld-sym">' +
        sldLine(x, y - 18, x, y - 8) +
        sldLine(x, y + 8, x, y + 18) +
        '<line x1="' + (x - 6) + '" y1="' + (y - 8) + '" x2="' + (x + 4) + '" y2="' + (y - 8) + '" class="sld-wire"/>' +
        '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + (x - 7) + '" y2="' + (y - 10) + '" class="sld-contact-arm is-nc"/>' +
        '<text x="' + (x + 12) + '" y="' + (y - 2) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
        (pins ? '<text x="' + (x + 12) + '" y="' + (y + 11) + '" class="sld-pin">' + escapeHtml(pins) + '</text>' : '') +
    '</g>';
}

// คอยล์สี่เหลี่ยม IEC (ศูนย์กลางที่ x, y ขนาด 56x32)
function sldCoil(x, y, label, sub) {
    return '<g class="sld-sym">' +
        '<rect x="' + (x - 28) + '" y="' + (y - 16) + '" width="56" height="32" rx="4" class="sld-coil-box"/>' +
        '<text x="' + x + '" y="' + (y + 4) + '" text-anchor="middle" class="sld-coil-text">' + escapeHtml(label) + '</text>' +
        '<text x="' + (x + 6) + '" y="' + (y - 20) + '" class="sld-pin">A1</text>' +
        '<text x="' + (x + 6) + '" y="' + (y + 27) + '" class="sld-pin">A2</text>' +
        (sub ? '<text x="' + (x + 33) + '" y="' + (y + 4) + '" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
    '</g>';
}

// คอยล์ Timer (IEC มีช่อง X ด้านซ้าย)
function sldTimerCoil(x, y, label, sub) {
    return '<g class="sld-sym">' +
        '<rect x="' + (x - 30) + '" y="' + (y - 16) + '" width="60" height="32" rx="4" class="sld-coil-box is-timer"/>' +
        '<line x1="' + (x - 14) + '" y1="' + (y - 16) + '" x2="' + (x - 14) + '" y2="' + (y + 16) + '" class="sld-wire"/>' +
        '<line x1="' + (x - 30) + '" y1="' + (y - 16) + '" x2="' + (x - 14) + '" y2="' + (y + 16) + '" class="sld-wire"/>' +
        '<line x1="' + (x - 14) + '" y1="' + (y - 16) + '" x2="' + (x - 30) + '" y2="' + (y + 16) + '" class="sld-wire"/>' +
        '<text x="' + (x + 8) + '" y="' + (y + 4) + '" text-anchor="middle" class="sld-coil-text">' + escapeHtml(label) + '</text>' +
        '<text x="' + (x + 6) + '" y="' + (y - 20) + '" class="sld-pin">A1</text>' +
        '<text x="' + (x + 6) + '" y="' + (y + 27) + '" class="sld-pin">A2</text>' +
        (sub ? '<text x="' + (x + 35) + '" y="' + (y + 4) + '" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
    '</g>';
}

// หลอดไฟสัญญาณ IEC (วงกลมกากบาท ป้ายชื่ออยู่ด้านขวาไม่ทับเส้นแนวตั้ง)
function sldLamp(x, y, label, color, sub) {
    var r = 16;
    var d = 11;
    return '<g class="sld-sym">' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" class="sld-lamp-circle color-' + escapeHtml(color || 'green') + '"/>' +
        '<line x1="' + (x - d) + '" y1="' + (y - d) + '" x2="' + (x + d) + '" y2="' + (y + d) + '" class="sld-lamp-x"/>' +
        '<line x1="' + (x + d) + '" y1="' + (y - d) + '" x2="' + (x - d) + '" y2="' + (y + d) + '" class="sld-lamp-x"/>' +
        '<text x="' + (x + 21) + '" y="' + (y - 1) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
        (sub ? '<text x="' + (x + 21) + '" y="' + (y + 12) + '" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
    '</g>';
}

// สัญลักษณ์ Overload Relay ใน Single Line Power
function sldPowerOL(x, y, label) {
    return '<g class="sld-sym">' +
        '<rect x="' + (x - 16) + '" y="' + (y - 16) + '" width="32" height="32" rx="4" class="sld-power-box"/>' +
        '<polyline points="' + (x - 8) + ',' + (y - 9) + ' ' + (x - 8) + ',' + (y - 3) + ' ' + (x + 4) + ',' + (y - 3) + ' ' + (x + 4) + ',' + (y + 4) + ' ' + (x - 6) + ',' + (y + 4) + ' ' + (x - 6) + ',' + (y + 10) + '" class="sld-ol-wave"/>' +
        '<text x="' + (x + 24) + '" y="' + (y + 4) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
    '</g>';
}

// สัญลักษณ์มอเตอร์ 3 เฟส
function sldMotor(x, y, title, sub) {
    return '<g class="sld-sym">' +
        '<circle cx="' + x + '" cy="' + y + '" r="28" class="sld-motor-circle"/>' +
        '<text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" class="sld-motor-text">M 3~</text>' +
        '<text x="' + x + '" y="' + (y + 44) + '" text-anchor="middle" class="sld-label">' + escapeHtml(title) + '</text>' +
        (sub ? '<text x="' + x + '" y="' + (y + 57) + '" text-anchor="middle" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
    '</g>';
}

// โครงหลักของ Single Line + Control Frame
function buildDiagramFrame(title, powerContent, controlContent) {
    return '<svg class="sld-svg" viewBox="0 0 1120 560" role="img" aria-label="Single Line Diagram ' + escapeHtml(title) + '">' +
        '<rect x="6" y="6" width="1108" height="548" rx="12" class="sld-board"/>' +
        // โซนซ้าย: Power Single-Line Diagram
        '<rect x="20" y="20" width="290" height="470" rx="8" class="sld-zone"/>' +
        '<text x="165" y="44" text-anchor="middle" class="sld-zone-title">POWER SINGLE-LINE (3~ 380V)</text>' +
        powerContent +
        // โซนขวา: Control Circuit Diagram
        '<rect x="326" y="20" width="774" height="470" rx="8" class="sld-zone"/>' +
        '<text x="713" y="44" text-anchor="middle" class="sld-zone-title">CONTROL CIRCUIT DIAGRAM (220VAC · 1~)</text>' +
        // รางไฟบน L และล่าง N
        sldLine(350, 72, 1076, 72, 'sld-rail-live') +
        '<text x="350" y="65" class="sld-rail-label is-live">L (220VAC)</text>' +
        sldLine(350, 456, 1076, 456, 'sld-rail-neutral') +
        '<text x="350" y="474" class="sld-rail-label is-neutral">N (0V Neutral)</text>' +
        controlContent +
        // แถบคำอธิบายสัญลักษณ์ด้านล่าง
        '<rect x="20" y="502" width="1080" height="40" rx="6" class="sld-legend-bar"/>' +
        '<text x="36" y="526" class="sld-legend-text">' +
            'สัญลักษณ์มาตรฐาน:   /// = สายไฟ 3 เฟส   ·   NO = หน้าสัมผัสปกติเปิด   ·   NC = หน้าสัมผัสปกติปิด   ·   [K] = คอยล์ Magnetic Contactor   ·   [X|T1] = On-Delay Timer   ·   (⊗) = Pilot Lamp (H1 เขียว / H2 แดง / H3 เหลือง / H4 ALARM)' +
        '</text>' +
    '</svg>';
}

function sldStateTag(x, y, text, cls) {
    var w = Math.max(32, String(text).length * 7.4 + 10);
    var h = 16;
    return '<g class="sld-state-tag ' + escapeHtml(cls || '') + '">' +
        '<rect x="' + (x - w / 2) + '" y="' + (y - h / 2) + '" width="' + w + '" height="' + h + '" rx="3.5" class="sld-state-bg"/>' +
        '<text x="' + x + '" y="' + (y + 3.8) + '" text-anchor="middle" class="sld-state-text">' + escapeHtml(text) + '</text>' +
    '</g>';
}

function sldNetBadge(x, y, num) {
    if (num === undefined || num === null || num === '') return '';
    var txt = String(num);
    var w = Math.max(20, txt.length * 8 + 10);
    var h = 18;
    return '<g class="sld-net-badge" data-sld-net="' + escapeHtml(txt) + '">' +
        '<rect x="' + (x - w / 2) + '" y="' + (y - h / 2) + '" width="' + w + '" height="' + h + '" rx="9" class="sld-net-rect"/>' +
        '<text x="' + x + '" y="' + (y + 3.8) + '" text-anchor="middle" class="sld-net-text">' + escapeHtml(txt) + '</text>' +
    '</g>';
}

// หน้าสัมผัสแนวตั้ง NO แบบแสดงสถานะสด (เฉพาะเมื่อส่ง stateObj)
function sldVContactNOLive(x, y, label, pins, id, isClosed) {
    var stateText = isClosed ? 'CLOSED' : 'OPEN';
    var arm = isClosed
        ? '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + x + '" y2="' + (y - 8) + '" class="sld-contact-arm is-closed"/>'
        : '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + (x - 10) + '" y2="' + (y - 7) + '" class="sld-contact-arm is-open"/>';
    return '<g class="sld-sym sld-live-item is-' + (isClosed ? 'closed' : 'open') + '" data-sld-id="' + escapeHtml(id) + '" data-sld-state="' + escapeHtml(stateText) + '">' +
        sldLine(x, y - 18, x, y - 8) +
        sldLine(x, y + 8, x, y + 18) +
        arm +
        '<text x="' + (x + 12) + '" y="' + (y - 7) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
        (pins ? '<text x="' + (x + 12) + '" y="' + (y + 4) + '" class="sld-pin">' + escapeHtml(pins) + '</text>' : '') +
        sldStateTag(x + 40, y + 19, stateText, isClosed ? 'is-closed' : 'is-open') +
    '</g>';
}

// หน้าสัมผัสแนวตั้ง NC แบบแสดงสถานะสด (คงขีด NC ไว้เสมอเพื่อแยก NO กับ NC)
function sldVContactNCLive(x, y, label, pins, id, isClosed) {
    var stateText = isClosed ? 'CLOSED' : 'OPEN';
    var arm = isClosed
        ? '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + x + '" y2="' + (y - 8) + '" class="sld-contact-arm is-nc is-closed"/>'
        : '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + (x - 10) + '" y2="' + (y - 7) + '" class="sld-contact-arm is-nc is-open"/>';
    return '<g class="sld-sym sld-live-item is-' + (isClosed ? 'closed' : 'open') + '" data-sld-id="' + escapeHtml(id) + '" data-sld-state="' + escapeHtml(stateText) + '">' +
        sldLine(x, y - 18, x, y - 8) +
        sldLine(x, y + 8, x, y + 18) +
        '<line x1="' + (x - 6) + '" y1="' + (y - 8) + '" x2="' + (x + 4) + '" y2="' + (y - 8) + '" class="sld-wire"/>' +
        arm +
        '<text x="' + (x + 12) + '" y="' + (y - 7) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
        (pins ? '<text x="' + (x + 12) + '" y="' + (y + 4) + '" class="sld-pin">' + escapeHtml(pins) + '</text>' : '') +
        sldStateTag(x + 40, y + 19, stateText, isClosed ? 'is-closed' : 'is-open') +
    '</g>';
}

function sldCoilLive(x, y, label, sub, id, isOn) {
    var stateText = isOn ? 'ON' : 'OFF';
    return '<g class="sld-sym sld-live-item is-' + (isOn ? 'on' : 'off') + '" data-sld-id="' + escapeHtml(id) + '" data-sld-state="' + escapeHtml(stateText) + '">' +
        '<rect x="' + (x - 28) + '" y="' + (y - 16) + '" width="56" height="32" rx="4" class="sld-coil-box' + (isOn ? ' is-on' : ' is-off') + '"/>' +
        '<text x="' + x + '" y="' + (y + 4) + '" text-anchor="middle" class="sld-coil-text">' + escapeHtml(label) + '</text>' +
        '<text x="' + (x + 6) + '" y="' + (y - 20) + '" class="sld-pin">' + escapeHtml('A1') + '</text>' +
        '<text x="' + (x + 6) + '" y="' + (y + 27) + '" class="sld-pin">' + escapeHtml('A2') + '</text>' +
        (sub ? '<text x="' + (x + 33) + '" y="' + (y + 4) + '" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
        sldStateTag(x - 50, y, stateText, isOn ? 'is-on' : 'is-off') +
    '</g>';
}

function sldLampLive(x, y, label, color, sub, id, isOn) {
    var r = 16;
    var d = 11;
    var stateText = isOn ? 'ON' : 'OFF';
    return '<g class="sld-sym sld-live-item is-' + (isOn ? 'on' : 'off') + '" data-sld-id="' + escapeHtml(id) + '" data-sld-state="' + escapeHtml(stateText) + '">' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" class="sld-lamp-circle color-' + escapeHtml(color || 'green') + (isOn ? ' is-on' : ' is-off') + '"/>' +
        '<line x1="' + (x - d) + '" y1="' + (y - d) + '" x2="' + (x + d) + '" y2="' + (y + d) + '" class="sld-lamp-x"/>' +
        '<line x1="' + (x + d) + '" y1="' + (y - d) + '" x2="' + (x - d) + '" y2="' + (y + d) + '" class="sld-lamp-x"/>' +
        '<text x="' + (x + 21) + '" y="' + (y - 4) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
        (sub ? '<text x="' + (x + 21) + '" y="' + (y + 8) + '" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
        sldStateTag(x + 39, y + 25, stateText, isOn ? 'is-on' : 'is-off') +
    '</g>';
}

function sldMotorLive(x, y, title, sub, powerState) {
    var isRunning = powerState === 'FWD_3PHASE' || powerState === 'REV_3PHASE';
    var isLoss = powerState === 'PHASE_LOSS';
    var isShort = powerState === 'PHASE_SHORT';
    var stateText = isRunning ? 'RUNNING' : (isLoss ? 'PHASE LOSS' : (isShort ? 'PHASE SHORT' : 'STOPPED'));
    var cls = isRunning ? 'is-running' : (isLoss ? 'is-warn' : (isShort ? 'is-danger' : 'is-off'));
    return '<g class="sld-sym sld-live-item ' + cls + '" data-sld-id="MOTOR" data-sld-state="' + escapeHtml(stateText) + '">' +
        '<circle cx="' + x + '" cy="' + y + '" r="28" class="sld-motor-circle ' + cls + '"/>' +
        '<text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" class="sld-motor-text">' + escapeHtml('M 3~') + '</text>' +
        '<text x="' + x + '" y="' + (y + 42) + '" text-anchor="middle" class="sld-label">' + escapeHtml(title) + '</text>' +
        (sub ? '<text x="' + x + '" y="' + (y + 55) + '" text-anchor="middle" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
        sldStateTag(x, y + 71, stateText, cls) +
    '</g>';
}

function renderDolDiagram(live) {
    if (!live) {
        var staticPower =
            '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
            sldLine(165, 86, 165, 130, 'sld-power-line') +
            sldSlash3(165, 98) +
            sldVContactNO(165, 148, 'MCCB', 'Q1 3P') +
            sldLine(165, 166, 165, 214, 'sld-power-line') +
            sldVContactNO(165, 232, 'K1 (Main)', '1-2 / 3-4 / 5-6') +
            sldLine(165, 250, 165, 294, 'sld-power-line') +
            sldPowerOL(165, 310, 'F2 (OL)') +
            sldLine(165, 326, 165, 382, 'sld-power-line') +
            sldSlash3(165, 344) +
            sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'DOL Direct On-Line');

        var staticCtrl =
            // แขนงหลัก K1 (x=420) + Self-holding (x=540)
            sldLine(420, 72, 420, 96) +
            sldDot(420, 72) +
            sldVContactNC(420, 114, 'F2 (OL)', '95-96 NC') +
            sldLine(420, 132, 420, 168) +
            sldVContactNC(420, 186, 'S1 (STOP)', '1-2 NC') +
            sldLine(420, 204, 420, 248) +
            sldDot(420, 224) +
            sldVContactNO(420, 266, 'S2 (START)', '3-4 NO') +
            // ขนาน K1 (13-14 NO)
            sldLine(420, 224, 540, 224) +
            sldLine(540, 224, 540, 248) +
            sldVContactNO(540, 266, 'K1', '13-14 NO') +
            sldLine(540, 284, 540, 308) +
            sldLine(420, 308, 540, 308) +
            sldDot(420, 308) +
            // คอยล์ K1
            sldLine(420, 284, 420, 366) +
            sldCoil(420, 382, 'K1', 'Main') +
            sldLine(420, 398, 420, 456) +
            sldDot(420, 456) +

            // แขนง H1 (RUN เขียว) ขนานคอยล์ K1 (x=665)
            sldLine(540, 308, 665, 308) +
            sldDot(540, 308) +
            sldLine(665, 308, 665, 366) +
            sldLamp(665, 382, 'H1 (RUN)', 'green', 'เขียว') +
            sldLine(665, 398, 665, 456) +
            sldDot(665, 456) +

            // แขนง H2 (STOP แดง) ผ่าน K1 NC (x=820)
            sldLine(420, 148, 820, 148) +
            sldDot(420, 148) +
            sldLine(820, 148, 820, 248) +
            sldVContactNC(820, 266, 'K1', '21-22 NC') +
            sldLine(820, 284, 820, 366) +
            sldLamp(820, 382, 'H2 (STOP)', 'red', 'แดง') +
            sldLine(820, 398, 820, 456) +
            sldDot(820, 456) +

            // แขนง H3 (TRIP เหลือง) ผ่าน F2 NO (x=975)
            sldLine(975, 72, 975, 248) +
            sldDot(975, 72) +
            sldVContactNO(975, 266, 'F2 (OL)', '97-98 NO') +
            sldLine(975, 284, 975, 366) +
            sldLamp(975, 382, 'H3 (TRIP)', 'amber', 'เหลือง') +
            sldLine(975, 398, 975, 456) +
            sldDot(975, 456);

        return buildDiagramFrame('DOL Direct On-Line', staticPower, staticCtrl);
    }

    var sim = live.sim || {};
    var coils = sim.coils || {};
    var lamps = sim.lamps || {};
    var contacts = live.contacts || {};
    var powerOn = Boolean(sim.powerOn);
    var k1On = Boolean(coils.K1);
    var isCabinet = live.boardStyle === 'cabinet';
    var powerState = (isCabinet && live.powerSim) ? live.powerSim.powerState : 'POWER_OFF';
    var showNet = Boolean(live.showNetNumbers && live.netMap);
    var netMap = showNet ? live.netMap : {};

    function netOf(termId) {
        if (!showNet || !Object.prototype.hasOwnProperty.call(netMap, termId)) return '';
        return netMap[termId];
    }

    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">' + escapeHtml('3~ 380VAC 50Hz (L1, L2, L3)') + '</text>' +
        sldLine(165, 86, 165, 130, 'sld-power-line') +
        sldSlash3(165, 98) +
        sldVContactNOLive(165, 148, 'MCCB', 'Q1 3P', 'Q1', powerOn) +
        sldLine(165, 166, 165, 214, 'sld-power-line') +
        sldVContactNOLive(165, 232, 'K1 (Main)', '1-2 / 3-4 / 5-6', 'K1_POWER', k1On) +
        sldLine(165, 250, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        (isCabinet
            ? sldMotorLive(165, 410, 'มอเตอร์ 3 เฟส', 'DOL Direct On-Line', powerState)
            : sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'DOL Direct On-Line'));

    var ctrl =
        // ป้ายกำกับว่าเป็นแบบอ้างอิง ไม่ได้วาดจากสายที่ผู้เรียนต่อ
        '<text x="1076" y="62" text-anchor="end" class="sld-ref-badge" data-sld-ref-badge="1">' + escapeHtml('แบบอ้างอิง - ไม่ได้วาดจากสายที่ผู้เรียนต่อ') + '</text>' +
        // แขนงหลัก K1 (x=420) + Self-holding (x=540)
        sldLine(420, 72, 420, 96) +
        sldDot(420, 72) +
        sldVContactNCLive(420, 114, 'F2 (OL)', '95-96 NC', 'c_F2', Boolean(contacts.c_F2)) +
        sldLine(420, 132, 420, 168) +
        sldVContactNCLive(420, 186, 'S1 (STOP)', '1-2 NC', 'c_S1', Boolean(contacts.c_S1)) +
        sldLine(420, 204, 420, 248) +
        sldDot(420, 224) +
        sldVContactNOLive(420, 266, 'S2 (START)', '3-4 NO', 'c_S2', Boolean(contacts.c_S2)) +
        // ขนาน K1 (13-14 NO)
        sldLine(420, 224, 540, 224) +
        sldLine(540, 224, 540, 248) +
        sldVContactNOLive(540, 266, 'K1', '13-14 NO', 'c_K1_NO', Boolean(contacts.c_K1_NO)) +
        sldLine(540, 284, 540, 308) +
        sldLine(420, 308, 540, 308) +
        sldDot(420, 308) +
        // คอยล์ K1
        sldLine(420, 284, 420, 366) +
        sldCoilLive(420, 382, 'K1', 'Main', 'K1', k1On) +
        sldLine(420, 398, 420, 456) +
        sldDot(420, 456) +

        // แขนง H1 (RUN เขียว) ขนานคอยล์ K1 (x=665)
        sldLine(540, 308, 665, 308) +
        sldDot(540, 308) +
        sldLine(665, 308, 665, 366) +
        sldLampLive(665, 382, 'H1 (RUN)', 'green', 'เขียว', 'H1', Boolean(lamps.H1)) +
        sldLine(665, 398, 665, 456) +
        sldDot(665, 456) +

        // แขนง H2 (STOP แดง) ผ่าน K1 NC (x=820)
        sldLine(420, 148, 820, 148) +
        sldDot(420, 148) +
        sldLine(820, 148, 820, 248) +
        sldVContactNCLive(820, 266, 'K1', '21-22 NC', 'c_K1_NC', Boolean(contacts.c_K1_NC)) +
        sldLine(820, 284, 820, 366) +
        sldLampLive(820, 382, 'H2 (STOP)', 'red', 'แดง', 'H2', Boolean(lamps.H2)) +
        sldLine(820, 398, 820, 456) +
        sldDot(820, 456) +

        // แขนง H3 (TRIP เหลือง) ผ่าน F2 NO (x=975)
        sldLine(975, 72, 975, 248) +
        sldDot(975, 72) +
        sldVContactNOLive(975, 266, 'F2 (OL)', '97-98 NO', 'c_F2_NO', Boolean(contacts.c_F2_NO)) +
        sldLine(975, 284, 975, 366) +
        sldLampLive(975, 382, 'H3 (TRIP)', 'amber', 'เหลือง', 'H3', Boolean(lamps.H3)) +
        sldLine(975, 398, 975, 456) +
        sldDot(975, 456);

    if (showNet) {
        ctrl +=
            sldNetBadge(420, 84, netOf('L')) +
            sldNetBadge(975, 160, netOf('F2_97')) +
            sldNetBadge(620, 148, netOf('F2_96')) +
            sldNetBadge(480, 224, netOf('S1_2')) +
            sldNetBadge(602, 308, netOf('S2_4')) +
            sldNetBadge(820, 326, netOf('K1_22')) +
            sldNetBadge(975, 326, netOf('F2_98')) +
            sldNetBadge(542, 456, netOf('N'));
    }

    return buildDiagramFrame('DOL Direct On-Line', power, ctrl);
}

function renderFwdRevDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 182, 'sld-power-line') +
        // แยก 2 แขนง K1 (FWD) และ K2 (REV)
        sldLine(100, 182, 230, 182, 'sld-power-line') +
        sldDot(165, 182) +
        sldLine(100, 182, 100, 206, 'sld-power-line') +
        sldVContactNO(100, 224, 'K1', 'FWD') +
        sldLine(100, 242, 100, 274, 'sld-power-line') +
        sldLine(230, 182, 230, 206, 'sld-power-line') +
        sldVContactNO(230, 224, 'K2', 'REV') +
        sldLine(230, 242, 230, 274, 'sld-power-line') +
        // เส้นประ Interlock
        '<line x1="115" y1="224" x2="215" y2="224" class="sld-interlock"/>' +
        '<text x="165" y="218" text-anchor="middle" class="sld-pin">Interlock</text>' +
        sldLine(100, 274, 230, 274, 'sld-power-line') +
        sldDot(165, 274) +
        sldLine(165, 274, 165, 298, 'sld-power-line') +
        sldPowerOL(165, 314, 'F2 (OL)') +
        sldLine(165, 330, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'สลับเฟส FWD / REV');

    var ctrl =
        // แขนงร่วม F2 -> S1 (x=390)
        sldLine(390, 72, 390, 92) +
        sldDot(390, 72) +
        sldVContactNC(390, 110, 'F2', '95-96') +
        sldLine(390, 128, 390, 152) +
        sldVContactNC(390, 170, 'S1', 'STOP 1-2') +
        sldLine(390, 188, 390, 218) +
        // แขนง FWD (K1): x=390 + ขนาน x=475
        sldDot(390, 202) +
        sldLine(390, 202, 575, 202) +
        sldVContactNO(390, 236, 'S2', 'FWD 3-4') +
        sldLine(475, 202, 475, 218) +
        sldDot(475, 202) +
        sldVContactNO(475, 236, 'K1', '13-14') +
        sldLine(475, 254, 475, 272) +
        sldLine(390, 272, 475, 272) +
        sldDot(390, 272) +
        sldLine(390, 254, 390, 294) +
        sldVContactNC(390, 312, 'K2', '21-22 NC') +
        sldLine(390, 330, 390, 366) +
        sldCoil(390, 382, 'K1', 'FWD') +
        sldLine(390, 398, 390, 456) +
        sldDot(390, 456) +

        // แขนง REV (K2): x=575 + ขนาน x=660
        sldLine(575, 202, 575, 218) +
        sldDot(575, 202) +
        sldLine(575, 202, 660, 202) +
        sldVContactNO(575, 236, 'S3', 'REV 3-4') +
        sldLine(660, 202, 660, 218) +
        sldVContactNO(660, 236, 'K2', '13-14') +
        sldLine(660, 254, 660, 272) +
        sldLine(575, 272, 660, 272) +
        sldDot(575, 272) +
        sldLine(575, 254, 575, 294) +
        sldVContactNC(575, 312, 'K1', '21-22 NC') +
        sldLine(575, 330, 575, 366) +
        sldCoil(575, 382, 'K2', 'REV') +
        sldLine(575, 398, 575, 456) +
        sldDot(575, 456) +

        // แขนง H1 (RUN) ผ่าน K1 NO || K2 NO (x=765, 835)
        sldLine(390, 140, 915, 140) +
        sldDot(390, 140) +
        sldLine(765, 140, 765, 218) +
        sldDot(765, 140) +
        sldVContactNO(765, 236, 'K1', '43-44') +
        sldLine(835, 140, 835, 218) +
        sldDot(835, 140) +
        sldVContactNO(835, 236, 'K2', '43-44') +
        sldLine(765, 254, 765, 280) +
        sldLine(835, 254, 835, 280) +
        sldLine(765, 280, 835, 280) +
        sldLine(765, 280, 765, 366) +
        sldLamp(765, 382, 'H1', 'green', 'RUN') +
        sldLine(765, 398, 765, 456) +
        sldDot(765, 456) +

        // แขนง H2 (STOP) ผ่าน K1 NC + K2 NC อนุกรม (x=915)
        sldLine(915, 140, 915, 200) +
        sldVContactNC(915, 218, 'K1', '31-32') +
        sldLine(915, 236, 915, 270) +
        sldVContactNC(915, 288, 'K2', '31-32') +
        sldLine(915, 306, 915, 366) +
        sldLamp(915, 382, 'H2', 'red', 'STOP') +
        sldLine(915, 398, 915, 456) +
        sldDot(915, 456) +

        // แขนง H3 (TRIP) ผ่าน F2 NO (x=1020)
        sldLine(1020, 72, 1020, 240) +
        sldDot(1020, 72) +
        sldVContactNO(1020, 258, 'F2', '97-98') +
        sldLine(1020, 276, 1020, 366) +
        sldLamp(1020, 382, 'H3', 'amber', 'TRIP') +
        sldLine(1020, 398, 1020, 456) +
        sldDot(1020, 456);

    return buildDiagramFrame('Forward / Reverse', power, ctrl);
}

function renderStarDeltaDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz</text>' +
        sldLine(165, 86, 165, 114, 'sld-power-line') +
        sldSlash3(165, 90) +
        sldVContactNO(165, 132, 'MCCB', 'Q1 3P') +
        sldLine(165, 150, 165, 174, 'sld-power-line') +
        sldVContactNO(165, 192, 'K1 (Main)', 'Line') +
        sldLine(165, 210, 165, 234, 'sld-power-line') +
        sldPowerOL(165, 250, 'F2 (OL)') +
        sldLine(165, 266, 165, 294, 'sld-power-line') +
        sldMotor(165, 322, 'มอเตอร์ 6 ขั้ว', 'U1-V1-W1 / U2-V2-W2') +
        // ขดลวดด้านล่างแยกเข้า K2 (Delta) และ K3 (Star)
        sldLine(110, 384, 220, 384, 'sld-power-line') +
        sldLine(110, 384, 110, 402, 'sld-power-line') +
        sldVContactNO(110, 420, 'K2', 'Delta Δ') +
        sldLine(220, 384, 220, 402, 'sld-power-line') +
        sldVContactNO(220, 420, 'K3', 'Star Y') +
        '<line x1="205" y1="444" x2="235" y2="444" class="sld-power-line"/>' +
        '<text x="220" y="460" text-anchor="middle" class="sld-pin">จุดร่วม Y</text>';

    var ctrl =
        // แขนงหลัก K1 (x=390) + ขนาน K1 13-14 (x=475) + Timer T1 (x=555)
        sldLine(390, 72, 390, 92) +
        sldDot(390, 72) +
        sldVContactNC(390, 110, 'F2', '95-96') +
        sldLine(390, 128, 390, 152) +
        sldVContactNC(390, 170, 'S1', 'STOP') +
        sldLine(390, 188, 390, 218) +
        sldDot(390, 202) +
        sldLine(390, 202, 475, 202) +
        sldVContactNO(390, 236, 'S2', 'START') +
        sldLine(475, 202, 475, 218) +
        sldVContactNO(475, 236, 'K1', '13-14') +
        sldLine(475, 254, 475, 272) +
        sldLine(390, 272, 855, 272) +
        sldDot(390, 272) +
        sldLine(390, 254, 390, 366) +
        sldCoil(390, 382, 'K1', 'Main') +
        sldLine(390, 398, 390, 456) +
        sldDot(390, 456) +

        // Timer T1 ขนานหลัง START (x=520)
        sldLine(520, 272, 520, 366) +
        sldDot(520, 272) +
        sldTimerCoil(520, 382, 'T1', 'Timer') +
        sldLine(520, 398, 520, 456) +
        sldDot(520, 456) +

        // แขนง Star K3: T1 NC (15-16) -> K2 NC -> K3 (x=635)
        sldLine(635, 272, 635, 278) +
        sldDot(635, 272) +
        sldVContactNC(635, 296, 'T1', '15-16 NC') +
        sldLine(635, 314, 635, 326) +
        sldVContactNC(635, 344, 'K2', '21-22 NC') +
        sldLine(635, 362, 635, 366) +
        sldCoil(635, 382, 'K3', 'Star Y') +
        sldLine(635, 398, 635, 456) +
        sldDot(635, 456) +

        // แขนง Delta K2: T1 NO (15-18) -> K3 NC -> K2 (x=755)
        sldLine(755, 272, 755, 278) +
        sldDot(755, 272) +
        sldVContactNO(755, 296, 'T1', '15-18 NO') +
        sldLine(755, 314, 755, 326) +
        sldVContactNC(755, 344, 'K3', '21-22 NC') +
        sldLine(755, 362, 755, 366) +
        sldCoil(755, 382, 'K2', 'Delta Δ') +
        sldLine(755, 398, 755, 456) +
        sldDot(755, 456) +

        // H1 (RUN) ขนาน K1 (x=855)
        sldLine(855, 272, 855, 366) +
        sldLamp(855, 382, 'H1', 'green', 'RUN') +
        sldLine(855, 398, 855, 456) +
        sldDot(855, 456) +

        // H2 (STOP) ผ่าน K1 NC (x=945)
        sldLine(390, 140, 945, 140) +
        sldDot(390, 140) +
        sldLine(945, 140, 945, 240) +
        sldVContactNC(945, 258, 'K1', '21-22') +
        sldLine(945, 276, 945, 366) +
        sldLamp(945, 382, 'H2', 'red', 'STOP') +
        sldLine(945, 398, 945, 456) +
        sldDot(945, 456) +

        // H3 (TRIP) ผ่าน F2 NO (x=1030)
        sldLine(1030, 72, 1030, 240) +
        sldDot(1030, 72) +
        sldVContactNO(1030, 258, 'F2', '97-98') +
        sldLine(1030, 276, 1030, 366) +
        sldLamp(1030, 382, 'H3', 'amber', 'TRIP') +
        sldLine(1030, 398, 1030, 456) +
        sldDot(1030, 456);

    return buildDiagramFrame('Star-Delta (Y-Δ)', power, ctrl);
}

function renderWaterPumpDiagram() {
    var power =
        '<text x="165" y="74" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC + 24VAC Sensors</text>' +
        sldLine(105, 84, 105, 114, 'sld-power-line') +
        sldSlash3(105, 88) +
        sldVContactNO(105, 132, 'MCCB', 'Q1') +
        sldLine(105, 150, 105, 182, 'sld-power-line') +
        sldVContactNO(105, 200, 'K1', 'Pump') +
        sldLine(105, 218, 105, 250, 'sld-power-line') +
        sldPowerOL(105, 266, 'F2 (OL)') +
        sldLine(105, 282, 105, 332, 'sld-power-line') +
        sldMotor(105, 360, 'ปั๊มน้ำ 3 เฟส', 'Water Pump') +
        // ฝั่งเซนเซอร์ 24VAC (x=235)
        '<rect x="192" y="102" width="102" height="44" rx="6" class="sld-power-box"/>' +
        '<text x="243" y="121" text-anchor="middle" class="sld-label">220/24VAC</text>' +
        '<text x="243" y="136" text-anchor="middle" class="sld-pin">Transformer</text>' +
        '<rect x="192" y="176" width="102" height="58" rx="6" class="sld-power-box"/>' +
        '<text x="243" y="198" text-anchor="middle" class="sld-label">Flow_SW (s0)</text>' +
        '<text x="243" y="214" text-anchor="middle" class="sld-pin">→ Relay R1</text>' +
        '<rect x="192" y="256" width="102" height="58" rx="6" class="sld-power-box"/>' +
        '<text x="243" y="278" text-anchor="middle" class="sld-label">Float_SW (s1)</text>' +
        '<text x="243" y="294" text-anchor="middle" class="sld-pin">→ Relay R2</text>';

    var ctrl =
        // Selector SE แยก MAN (x=395) และ AUTO (x=590)
        '<rect x="445" y="86" width="110" height="28" rx="6" class="sld-power-box"/>' +
        '<text x="500" y="104" text-anchor="middle" class="sld-label">SE (MAN-OFF-AUTO)</text>' +
        sldLine(500, 72, 500, 86) +
        sldDot(500, 72) +
        // แขนง MAN (x=395)
        sldLine(445, 100, 395, 100) +
        sldLine(395, 100, 395, 128) +
        sldVContactNC(395, 146, 'S1', 'STOP') +
        sldLine(395, 164, 395, 198) +
        sldDot(395, 182) +
        sldLine(395, 182, 470, 182) +
        sldVContactNO(395, 216, 'S2', 'START') +
        sldLine(470, 182, 470, 198) +
        sldVContactNO(470, 216, 'K1', '13-14') +
        sldLine(470, 234, 470, 254) +
        sldLine(395, 254, 575, 254) +
        sldDot(395, 254) +
        // จุดรวมผ่าน OL (95-96) -> K1 + H1
        sldLine(395, 234, 395, 286) +
        sldVContactNC(395, 304, 'OL (F2)', '95-96') +
        sldLine(395, 322, 395, 366) +
        sldCoil(395, 382, 'K1', 'Pump') +
        sldLine(395, 398, 395, 456) +
        sldDot(395, 456) +
        // H1 RUN ขนาน K1 (x=485)
        sldLine(395, 342, 485, 342) +
        sldDot(395, 342) +
        sldLine(485, 342, 485, 366) +
        sldLamp(485, 382, 'H1', 'green', 'RUN') +
        sldLine(485, 398, 485, 456) +
        sldDot(485, 456) +

        // แขนง AUTO (x=575 และ x=655): (T1 8-5 NC || R1 9-5 NO) -> R2 9-5 NO -> จุดรวม OL
        sldLine(555, 100, 745, 100) +
        sldLine(575, 100, 575, 128) +
        sldDot(575, 100) +
        sldVContactNC(575, 146, 'T1', '8-5 NC') +
        sldLine(655, 100, 655, 128) +
        sldDot(655, 100) +
        sldVContactNO(655, 146, 'R1', 'Flow NO') +
        sldLine(575, 164, 575, 182) +
        sldLine(655, 164, 655, 182) +
        sldLine(575, 182, 655, 182) +
        sldLine(575, 182, 575, 198) +
        sldVContactNO(575, 216, 'R2', 'Tank NO') +
        sldLine(575, 234, 575, 254) +

        // แขนง Dry-Run Timer T1 & H4 ALARM (x=745 & x=835)
        sldLine(745, 100, 745, 128) +
        sldVContactNC(745, 146, 'R1', 'Flow NC') +
        sldLine(745, 164, 745, 198) +
        sldVContactNO(745, 216, 'R2', '12-8 NO') +
        sldLine(745, 234, 745, 366) +
        sldTimerCoil(745, 382, 'T1', 'Dry-Run') +
        sldLine(745, 398, 745, 456) +
        sldDot(745, 456) +
        // H4 ALARM (x=845)
        sldLine(745, 268, 845, 268) +
        sldDot(745, 268) +
        sldLine(845, 268, 845, 286) +
        sldVContactNO(845, 304, 'T1', '1-3 NO') +
        sldLine(845, 322, 845, 366) +
        sldLamp(845, 382, 'H4', 'red', 'ALARM') +
        sldLine(845, 398, 845, 456) +
        sldDot(845, 456) +

        // H2 OFF (x=945) & H3 OL (x=1030)
        sldLine(945, 72, 945, 240) +
        sldDot(945, 72) +
        sldVContactNC(945, 258, 'K1', '21-22') +
        sldLine(945, 276, 945, 366) +
        sldLamp(945, 382, 'H2', 'red', 'OFF') +
        sldLine(945, 398, 945, 456) +
        sldDot(945, 456) +

        sldLine(1030, 72, 1030, 240) +
        sldDot(1030, 72) +
        sldVContactNO(1030, 258, 'OL', '97-98') +
        sldLine(1030, 276, 1030, 366) +
        sldLamp(1030, 382, 'H3', 'amber', 'OL') +
        sldLine(1030, 398, 1030, 456) +
        sldDot(1030, 456);

    return buildDiagramFrame('Water Pump MAN/AUTO + Dry-Run', power, ctrl);
}

function renderJoggingDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 130, 'sld-power-line') +
        sldSlash3(165, 98) +
        sldVContactNO(165, 148, 'MCCB', 'Q1 3P') +
        sldLine(165, 166, 165, 214, 'sld-power-line') +
        sldVContactNO(165, 232, 'K1 (Main)', '1-2 / 3-4 / 5-6') +
        sldLine(165, 250, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'RUN / JOG Control');

    var ctrl =
        // แขนงหลัก F2 -> S1 -> S2 (RUN) (x=410)
        sldLine(410, 72, 410, 92) +
        sldDot(410, 72) +
        sldVContactNC(410, 110, 'F2 (OL)', '95-96 NC') +
        sldLine(410, 128, 410, 152) +
        sldVContactNC(410, 170, 'S1 (STOP)', '1-2 NC') +
        sldLine(410, 188, 410, 218) +
        sldDot(410, 200) +
        sldLine(410, 200, 625, 200) +
        sldVContactNO(410, 236, 'S2 (RUN)', '3-4 NO') +
        // แขนง Self-Holding ผ่าน S3(1-2 NC) (x=515)
        sldLine(515, 200, 515, 218) +
        sldDot(515, 200) +
        sldVContactNO(515, 236, 'K1', '13-14 NO') +
        sldLine(515, 254, 515, 274) +
        sldVContactNC(515, 292, 'S3 (JOG)', '1-2 NC') +
        sldLine(515, 310, 515, 330) +
        // แขนง JOG ตรงผ่าน S3(3-4 NO) (x=625)
        sldLine(625, 200, 625, 218) +
        sldVContactNO(625, 236, 'S3 (JOG)', '3-4 NO') +
        sldLine(625, 254, 625, 330) +
        '<line x1="530" y1="292" x2="612" y2="236" class="sld-interlock"/>' +
        // รวมเข้าคอยล์ K1 และ H1
        sldLine(410, 330, 725, 330) +
        sldDot(410, 330) +
        sldDot(515, 330) +
        sldDot(625, 330) +
        sldLine(410, 254, 410, 366) +
        sldCoil(410, 382, 'K1', 'Main') +
        sldLine(410, 398, 410, 456) +
        sldDot(410, 456) +
        // H1 (RUN)
        sldLine(725, 330, 725, 366) +
        sldLamp(725, 382, 'H1', 'green', 'RUN') +
        sldLine(725, 398, 725, 456) +
        sldDot(725, 456) +
        // H2 (STOP)
        sldLine(410, 140, 860, 140) +
        sldDot(410, 140) +
        sldLine(860, 140, 860, 240) +
        sldVContactNC(860, 258, 'K1', '21-22 NC') +
        sldLine(860, 276, 860, 366) +
        sldLamp(860, 382, 'H2', 'red', 'STOP') +
        sldLine(860, 398, 860, 456) +
        sldDot(860, 456) +
        // H3 (TRIP)
        sldLine(995, 72, 995, 240) +
        sldDot(995, 72) +
        sldVContactNO(995, 258, 'F2', '97-98 NO') +
        sldLine(995, 276, 995, 366) +
        sldLamp(995, 382, 'H3', 'amber', 'TRIP') +
        sldLine(995, 398, 995, 456) +
        sldDot(995, 456);

    return buildDiagramFrame('Jogging / Inching Control', power, ctrl);
}

function renderSequentialDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC (M1 → M2)</text>' +
        sldLine(165, 86, 165, 114, 'sld-power-line') +
        sldSlash3(165, 90) +
        sldVContactNO(165, 132, 'MCCB', 'Q1 3P') +
        sldLine(165, 150, 165, 182, 'sld-power-line') +
        sldLine(100, 182, 230, 182, 'sld-power-line') +
        sldDot(165, 182) +
        // M1 (ซ้าย)
        sldLine(100, 182, 100, 210, 'sld-power-line') +
        sldVContactNO(100, 228, 'K1', 'M1') +
        sldLine(100, 246, 100, 286, 'sld-power-line') +
        sldPowerOL(100, 302, 'F2') +
        sldLine(100, 318, 100, 372, 'sld-power-line') +
        sldMotor(100, 400, 'Motor 1', 'U1-V1-W1') +
        // M2 (ขวา)
        sldLine(230, 182, 230, 210, 'sld-power-line') +
        sldVContactNO(230, 228, 'K2', 'M2') +
        sldLine(230, 246, 230, 372, 'sld-power-line') +
        sldMotor(230, 400, 'Motor 2', 'U2-V2-W2');

    var ctrl =
        // แขนงหลัก M1 (K1) + Self-holding + Timer T1 -> M2 (K2)
        sldLine(395, 72, 395, 92) +
        sldDot(395, 72) +
        sldVContactNC(395, 110, 'F2', '95-96') +
        sldLine(395, 128, 395, 152) +
        sldVContactNC(395, 170, 'S1', 'STOP') +
        sldLine(395, 188, 395, 218) +
        sldDot(395, 202) +
        sldLine(395, 202, 485, 202) +
        sldVContactNO(395, 236, 'S2', 'START') +
        sldLine(485, 202, 485, 218) +
        sldVContactNO(485, 236, 'K1', '13-14') +
        sldLine(485, 254, 485, 274) +
        sldLine(395, 274, 795, 274) +
        sldDot(395, 274) +
        sldLine(395, 254, 395, 366) +
        sldCoil(395, 382, 'K1', 'M1') +
        sldLine(395, 398, 395, 456) +
        sldDot(395, 456) +
        // Timer T1 (x=540)
        sldLine(540, 274, 540, 366) +
        sldDot(540, 274) +
        sldTimerCoil(540, 382, 'T1', 'Delay') +
        sldLine(540, 398, 540, 456) +
        sldDot(540, 456) +
        // M2 (K2) ผ่าน T1 15-18 NO (x=675)
        sldLine(675, 274, 675, 294) +
        sldDot(675, 274) +
        sldVContactNO(675, 312, 'T1', '15-18 NO') +
        sldLine(675, 330, 675, 366) +
        sldCoil(675, 382, 'K2', 'M2') +
        sldLine(675, 398, 675, 456) +
        sldDot(675, 456) +
        // H1 RUN (x=795)
        sldLine(795, 274, 795, 366) +
        sldLamp(795, 382, 'H1', 'green', 'RUN') +
        sldLine(795, 398, 795, 456) +
        sldDot(795, 456) +
        // H2 STOP (x=905)
        sldLine(395, 140, 905, 140) +
        sldDot(395, 140) +
        sldLine(905, 140, 905, 240) +
        sldVContactNC(905, 258, 'K1', '21-22') +
        sldLine(905, 276, 905, 366) +
        sldLamp(905, 382, 'H2', 'red', 'STOP') +
        sldLine(905, 398, 905, 456) +
        sldDot(905, 456) +
        // H3 TRIP (x=1015)
        sldLine(1015, 72, 1015, 240) +
        sldDot(1015, 72) +
        sldVContactNO(1015, 258, 'F2', '97-98') +
        sldLine(1015, 276, 1015, 366) +
        sldLamp(1015, 382, 'H3', 'amber', 'TRIP') +
        sldLine(1015, 398, 1015, 456) +
        sldDot(1015, 456);

    return buildDiagramFrame('Auto Sequential M1 → M2', power, ctrl);
}

function renderTwoStationDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 130, 'sld-power-line') +
        sldSlash3(165, 98) +
        sldVContactNO(165, 148, 'MCCB', 'Q1 3P') +
        sldLine(165, 166, 165, 214, 'sld-power-line') +
        sldVContactNO(165, 232, 'K1 (Main)', '1-2 / 3-4 / 5-6') +
        sldLine(165, 250, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3 เฟส', '2-Station Start/Stop');

    var ctrl =
        // แขนงหลัก F2 -> S1 (STOP 1) -> S3 (STOP 2) อนุกรม (x=400)
        sldLine(400, 72, 400, 88) +
        sldDot(400, 72) +
        sldVContactNC(400, 106, 'F2 (OL)', '95-96 NC') +
        sldLine(400, 124, 400, 140) +
        sldVContactNC(400, 158, 'S1 (STOP 1)', '1-2 NC') +
        sldLine(400, 176, 400, 194) +
        sldVContactNC(400, 212, 'S3 (STOP 2)', '1-2 NC') +
        sldLine(400, 230, 400, 260) +
        // ขนาน 3 แขนง: S2 (START 1) || S4 (START 2) || K1 (13-14 NO)
        sldDot(400, 246) +
        sldLine(400, 246, 610, 246) +
        sldVContactNO(400, 278, 'S2 (ST 1)', '3-4 NO') +
        sldLine(505, 246, 505, 260) +
        sldDot(505, 246) +
        sldVContactNO(505, 278, 'S4 (ST 2)', '3-4 NO') +
        sldLine(610, 246, 610, 260) +
        sldVContactNO(610, 278, 'K1', '13-14 NO') +
        sldLine(505, 296, 505, 320) +
        sldLine(610, 296, 610, 320) +
        sldLine(400, 320, 720, 320) +
        sldDot(400, 320) +
        sldDot(505, 320) +
        sldDot(610, 320) +
        // คอยล์ K1
        sldLine(400, 296, 400, 366) +
        sldCoil(400, 382, 'K1', 'Main') +
        sldLine(400, 398, 400, 456) +
        sldDot(400, 456) +
        // H1 (RUN)
        sldLine(720, 320, 720, 366) +
        sldLamp(720, 382, 'H1', 'green', 'RUN') +
        sldLine(720, 398, 720, 456) +
        sldDot(720, 456) +
        // H2 (STOP)
        sldLine(400, 132, 855, 132) +
        sldDot(400, 132) +
        sldLine(855, 132, 855, 240) +
        sldVContactNC(855, 258, 'K1', '21-22 NC') +
        sldLine(855, 276, 855, 366) +
        sldLamp(855, 382, 'H2', 'red', 'STOP') +
        sldLine(855, 398, 855, 456) +
        sldDot(855, 456) +
        // H3 (TRIP)
        sldLine(990, 72, 990, 240) +
        sldDot(990, 72) +
        sldVContactNO(990, 258, 'F2', '97-98 NO') +
        sldLine(990, 276, 990, 366) +
        sldLamp(990, 382, 'H3', 'amber', 'TRIP') +
        sldLine(990, 398, 990, 456) +
        sldDot(990, 456);

    return buildDiagramFrame('2-Station Start/Stop Control', power, ctrl);
}

function renderLimitSwitchDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(108, 180, 222, 180, 'sld-power-line') +
        sldLine(108, 180, 108, 204, 'sld-power-line') +
        sldLine(222, 180, 222, 204, 'sld-power-line') +
        sldVContactNO(108, 222, 'K1', 'FWD') +
        sldVContactNO(222, 222, 'K2', 'REV (L1↔L3)') +
        sldLine(108, 240, 108, 266, 'sld-power-line') +
        sldLine(222, 240, 222, 266, 'sld-power-line') +
        sldLine(108, 266, 222, 266, 'sld-power-line') +
        sldDot(165, 266) +
        sldLine(165, 266, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'FWD / REV + Limit SW');

    var ctrl =
        // สายเมน F2 -> S1 (STOP)
        sldLine(385, 72, 385, 84) +
        sldDot(385, 72) +
        sldVContactNC(385, 102, 'F2 (OL)', '95-96') +
        sldLine(385, 120, 385, 134) +
        sldDot(385, 126) +
        sldVContactNC(385, 152, 'S1', '1-2 NC') +
        sldLine(385, 170, 385, 186) +
        // บัสจ่ายไฟเข้าแขนง FWD (385/465) และ REV (575/655)
        sldDot(385, 186) +
        sldLine(385, 186, 655, 186) +
        // แขนง FWD: S2 || K1(13-14) -> LS1(1-2 NC) -> K2(21-22 NC) -> K1
        sldLine(385, 186, 385, 198) +
        sldVContactNO(385, 216, 'S2', 'FWD') +
        sldLine(465, 186, 465, 198) +
        sldDot(465, 186) +
        sldVContactNO(465, 216, 'K1', '13-14') +
        sldLine(465, 234, 465, 248) +
        sldLine(385, 248, 465, 248) +
        sldDot(385, 248) +
        sldLine(385, 234, 385, 258) +
        sldVContactNC(385, 276, 'LS1', '1-2 NC') +
        sldLine(385, 294, 385, 310) +
        sldVContactNC(385, 328, 'K2', '21-22') +
        sldLine(385, 346, 385, 372) +
        sldCoil(385, 388, 'K1', 'FWD') +
        sldLine(385, 404, 385, 456) +
        sldDot(385, 456) +
        // แขนง REV: S3 || K2(13-14) -> LS2(1-2 NC) -> K1(21-22 NC) -> K2
        sldLine(575, 186, 575, 198) +
        sldDot(575, 186) +
        sldVContactNO(575, 216, 'S3', 'REV') +
        sldLine(655, 186, 655, 198) +
        sldVContactNO(655, 216, 'K2', '13-14') +
        sldLine(655, 234, 655, 248) +
        sldLine(575, 248, 655, 248) +
        sldDot(575, 248) +
        sldLine(575, 234, 575, 258) +
        sldVContactNC(575, 276, 'LS2', '1-2 NC') +
        sldLine(575, 294, 575, 310) +
        sldVContactNC(575, 328, 'K1', '21-22') +
        sldLine(575, 346, 575, 372) +
        sldCoil(575, 388, 'K2', 'REV') +
        sldLine(575, 404, 575, 456) +
        sldDot(575, 456) +
        // Pilot Lamps: H1 (K1 43-44 || K2 43-44), H2 (K1 31-32 -> K2 31-32), H3 (F2 97-98)
        sldLine(385, 126, 905, 126) +
        sldDot(765, 126) +
        sldLine(765, 126, 765, 224) +
        sldLine(765, 210, 830, 210) +
        sldDot(765, 210) +
        sldLine(830, 210, 830, 224) +
        sldVContactNO(765, 242, 'K1', '43-44') +
        sldVContactNO(830, 242, 'K2', '43-44') +
        sldLine(830, 260, 830, 276) +
        sldLine(765, 276, 830, 276) +
        sldDot(765, 276) +
        sldLine(765, 260, 765, 372) +
        sldLamp(765, 388, 'H1', 'green', 'RUN') +
        sldLine(765, 404, 765, 456) +
        sldDot(765, 456) +
        sldLine(905, 126, 905, 224) +
        sldVContactNC(905, 242, 'K1', '31-32') +
        sldLine(905, 260, 905, 290) +
        sldVContactNC(905, 308, 'K2', '31-32') +
        sldLine(905, 326, 905, 372) +
        sldLamp(905, 388, 'H2', 'red', 'STOP') +
        sldLine(905, 404, 905, 456) +
        sldDot(905, 456) +
        sldLine(1010, 72, 1010, 240) +
        sldDot(1010, 72) +
        sldVContactNO(1010, 258, 'F2', '97-98') +
        sldLine(1010, 276, 1010, 372) +
        sldLamp(1010, 388, 'H3', 'amber', 'TRIP') +
        sldLine(1010, 404, 1010, 456) +
        sldDot(1010, 456);

    return buildDiagramFrame('Forward / Reverse + Limit Switch', power, ctrl);
}

function renderManualSequentialDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (M1 + M2)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(104, 180, 226, 180, 'sld-power-line') +
        sldLine(104, 180, 104, 212, 'sld-power-line') +
        sldLine(226, 180, 226, 212, 'sld-power-line') +
        sldVContactNO(104, 230, 'K1', 'M1') +
        sldVContactNO(226, 230, 'K2', 'M2') +
        sldLine(104, 248, 104, 292, 'sld-power-line') +
        sldPowerOL(104, 308, 'F2') +
        sldLine(104, 324, 104, 380, 'sld-power-line') +
        sldLine(226, 248, 226, 380, 'sld-power-line') +
        sldMotor(104, 410, 'M1', 'เครื่องหลัก') +
        sldMotor(226, 410, 'M2', 'เครื่องรอง');

    var ctrl =
        // แขนงหลัก F2 -> S1 -> S2 || K1(13-14) -> K1
        sldLine(395, 72, 395, 88) +
        sldDot(395, 72) +
        sldVContactNC(395, 106, 'F2 (OL)', '95-96') +
        sldLine(395, 124, 395, 146) +
        sldDot(395, 134) +
        sldVContactNC(395, 164, 'S1 (STOP)', '1-2 NC') +
        sldLine(395, 182, 395, 228) +
        sldDot(395, 204) +
        sldLine(395, 204, 575, 204) +
        sldVContactNO(395, 246, 'S2 (M1)', '3-4 NO') +
        sldLine(485, 204, 485, 228) +
        sldDot(485, 204) +
        sldVContactNO(485, 246, 'K1', '13-14') +
        sldLine(485, 264, 485, 290) +
        sldLine(395, 290, 485, 290) +
        sldDot(395, 290) +
        sldLine(395, 264, 395, 368) +
        sldCoil(395, 384, 'K1', 'M1') +
        sldLine(395, 400, 395, 456) +
        sldDot(395, 456) +
        // แขนง M2: K1(43-44 NO) -> S4 || K2(13-14) -> K2
        sldLine(575, 204, 575, 218) +
        sldVContactNO(575, 236, 'K1', '43-44 NO') +
        sldLine(575, 254, 575, 274) +
        sldDot(575, 266) +
        sldLine(575, 266, 665, 266) +
        sldVContactNO(575, 292, 'S4 (M2)', '3-4 NO') +
        sldLine(665, 266, 665, 274) +
        sldVContactNO(665, 292, 'K2', '13-14') +
        sldLine(665, 310, 665, 330) +
        sldLine(575, 330, 665, 330) +
        sldDot(575, 330) +
        sldLine(575, 310, 575, 368) +
        sldCoil(575, 384, 'K2', 'M2') +
        sldLine(575, 400, 575, 456) +
        sldDot(575, 456) +
        // H1 (RUN)
        sldLine(395, 344, 775, 344) +
        sldDot(395, 344) +
        sldLine(775, 344, 775, 368) +
        sldLamp(775, 384, 'H1', 'green', 'RUN') +
        sldLine(775, 400, 775, 456) +
        sldDot(775, 456) +
        // H2 (STOP)
        sldLine(395, 134, 890, 134) +
        sldLine(890, 134, 890, 240) +
        sldVContactNC(890, 258, 'K1', '21-22 NC') +
        sldLine(890, 276, 890, 368) +
        sldLamp(890, 384, 'H2', 'red', 'STOP') +
        sldLine(890, 400, 890, 456) +
        sldDot(890, 456) +
        // H3 (TRIP)
        sldLine(1005, 72, 1005, 240) +
        sldDot(1005, 72) +
        sldVContactNO(1005, 258, 'F2', '97-98 NO') +
        sldLine(1005, 276, 1005, 368) +
        sldLamp(1005, 384, 'H3', 'amber', 'TRIP') +
        sldLine(1005, 400, 1005, 456) +
        sldDot(1005, 456);

    return buildDiagramFrame('Manual Sequential Control (M1 → M2)', power, ctrl);
}

function renderAirCompressorDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 130, 'sld-power-line') +
        sldSlash3(165, 98) +
        sldVContactNO(165, 148, 'MCCB', 'Q1 3P') +
        sldLine(165, 166, 165, 214, 'sld-power-line') +
        sldVContactNO(165, 232, 'K1 (Comp)', '1-2 / 3-4 / 5-6') +
        sldLine(165, 250, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ปั๊มลม 3~', 'Air Compressor');

    var ctrl =
        // สายเมน F2 -> SE (MAN / AUTO)
        sldLine(410, 72, 410, 88) +
        sldDot(410, 72) +
        sldVContactNC(410, 106, 'F2 (OL)', '95-96 NC') +
        sldLine(410, 124, 410, 146) +
        sldDot(410, 134) +
        sldLine(410, 146, 610, 146) +
        sldDot(410, 146) +
        // แขนง MAN: SE(MAN) -> S1 -> S2 || K1(13-14)
        sldVContactNO(410, 164, 'SE', 'MAN') +
        sldLine(410, 182, 410, 198) +
        sldVContactNC(410, 216, 'S1', '1-2 NC') +
        sldLine(410, 234, 410, 260) +
        sldDot(410, 248) +
        sldLine(410, 248, 505, 248) +
        sldVContactNO(410, 278, 'S2', '3-4 NO') +
        sldLine(505, 248, 505, 260) +
        sldVContactNO(505, 278, 'K1', '13-14 NO') +
        sldLine(505, 296, 505, 324) +
        sldLine(410, 324, 725, 324) +
        sldDot(410, 324) +
        sldDot(505, 324) +
        // แขนง AUTO: SE(AUTO) -> PS(1-2 NC) -> K1(A1)
        sldLine(610, 146, 610, 146) +
        sldVContactNO(610, 164, 'SE', 'AUTO') +
        sldLine(610, 182, 610, 260) +
        sldVContactNC(610, 278, 'PS', '1-2 NC') +
        sldLine(610, 296, 610, 324) +
        sldDot(610, 324) +
        // คอยล์ K1
        sldLine(410, 296, 410, 368) +
        sldCoil(410, 384, 'K1', 'Comp') +
        sldLine(410, 400, 410, 456) +
        sldDot(410, 456) +
        // H1 (RUN)
        sldLine(725, 324, 725, 368) +
        sldLamp(725, 384, 'H1', 'green', 'RUN') +
        sldLine(725, 400, 725, 456) +
        sldDot(725, 456) +
        // H2 (STOP)
        sldLine(410, 134, 860, 134) +
        sldLine(860, 134, 860, 240) +
        sldVContactNC(860, 258, 'K1', '21-22 NC') +
        sldLine(860, 276, 860, 368) +
        sldLamp(860, 384, 'H2', 'red', 'STOP') +
        sldLine(860, 400, 860, 456) +
        sldDot(860, 456) +
        // H3 (TRIP)
        sldLine(995, 72, 995, 240) +
        sldDot(995, 72) +
        sldVContactNO(995, 258, 'F2', '97-98 NO') +
        sldLine(995, 276, 995, 368) +
        sldLamp(995, 384, 'H3', 'amber', 'TRIP') +
        sldLine(995, 400, 995, 456) +
        sldDot(995, 456);

    return buildDiagramFrame('Air Compressor (MAN / AUTO + Pressure Switch)', power, ctrl);
}

function renderSeqStopDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (M1 + M2)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(104, 180, 226, 180, 'sld-power-line') +
        sldLine(104, 180, 104, 212, 'sld-power-line') +
        sldLine(226, 180, 226, 212, 'sld-power-line') +
        sldVContactNO(104, 230, 'K1', 'M1 หลัก') +
        sldVContactNO(226, 230, 'K2', 'M2 ป้อน') +
        sldLine(104, 248, 104, 292, 'sld-power-line') +
        sldPowerOL(104, 308, 'F2') +
        sldLine(104, 324, 104, 380, 'sld-power-line') +
        sldLine(226, 248, 226, 380, 'sld-power-line') +
        sldMotor(104, 410, 'M1', 'หยุดทีหลัง') +
        sldMotor(226, 410, 'M2', 'หยุดก่อน');

    var ctrl =
        // สายเมน F2 -> แขนง K2 (ผ่าน STOP) + แขนง K1/T1 (ตรงจาก F2_96)
        sldLine(385, 72, 385, 86) +
        sldDot(385, 72) +
        sldVContactNC(385, 104, 'F2 (OL)', '95-96') +
        sldLine(385, 122, 385, 138) +
        sldDot(385, 130) +
        sldLine(385, 130, 905, 130) +
        // K2 (M2 หยุดทันที): S1 -> S2 || K2(13-14) -> K2
        sldVContactNC(385, 156, 'S1 (STOP)', '1-2 NC') +
        sldLine(385, 174, 385, 228) +
        sldDot(385, 200) +
        sldLine(385, 200, 470, 200) +
        sldVContactNO(385, 246, 'S2 (START)', '3-4 NO') +
        sldLine(470, 200, 470, 228) +
        sldVContactNO(470, 246, 'K2', '13-14') +
        sldLine(470, 264, 470, 290) +
        sldLine(385, 290, 470, 290) +
        sldDot(385, 290) +
        sldLine(385, 264, 385, 368) +
        sldCoil(385, 384, 'K2', 'M2') +
        sldLine(385, 400, 385, 456) +
        sldDot(385, 456) +
        // K1 (M1 หยุดทีหลัง): K2(43-44) || K1(13-14) -> T1(15-16 NC) -> K1
        sldDot(570, 130) +
        sldLine(570, 130, 570, 194) +
        sldLine(570, 172, 650, 172) +
        sldDot(570, 172) +
        sldLine(650, 172, 650, 194) +
        sldVContactNO(570, 212, 'K2', '43-44') +
        sldVContactNO(650, 212, 'K1', '13-14') +
        sldLine(650, 230, 650, 250) +
        sldLine(570, 250, 650, 250) +
        sldDot(570, 250) +
        sldLine(570, 230, 570, 274) +
        sldVContactNC(570, 292, 'T1', '15-16 NC') +
        sldLine(570, 310, 570, 368) +
        sldCoil(570, 384, 'K1', 'M1') +
        sldLine(570, 400, 570, 456) +
        sldDot(570, 456) +
        // T1 (นับเวลาเมื่อ K1 เดิน && K2 หยุด)
        sldDot(765, 130) +
        sldLine(765, 130, 765, 194) +
        sldVContactNO(765, 212, 'K1', '43-44') +
        sldLine(765, 230, 765, 274) +
        sldVContactNC(765, 292, 'K2', '21-22 NC') +
        sldLine(765, 310, 765, 368) +
        sldTimerCoil(765, 384, 'T1', 'Delay') +
        sldLine(765, 400, 765, 456) +
        sldDot(765, 456) +
        // H1 (RUN), H2 (STOP), H3 (TRIP)
        sldLine(570, 344, 860, 344) +
        sldDot(570, 344) +
        sldLine(860, 344, 860, 368) +
        sldLamp(860, 384, 'H1', 'green', 'RUN') +
        sldLine(860, 400, 860, 456) +
        sldDot(860, 456) +
        sldLine(905, 130, 935, 130) +
        sldLine(935, 130, 935, 240) +
        sldVContactNC(935, 258, 'K1', '21-22') +
        sldLine(935, 276, 935, 368) +
        sldLamp(935, 384, 'H2', 'red', 'STOP') +
        sldLine(935, 400, 935, 456) +
        sldDot(935, 456) +
        sldLine(1015, 72, 1015, 240) +
        sldDot(1015, 72) +
        sldVContactNO(1015, 258, 'F2', '97-98') +
        sldLine(1015, 276, 1015, 368) +
        sldLamp(1015, 384, 'H3', 'amber', 'TRIP') +
        sldLine(1015, 400, 1015, 456) +
        sldDot(1015, 456);

    return buildDiagramFrame('LIFO Stop Sequence (K2 → T1 → K1)', power, ctrl);
}

function renderAutoCyclicDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(108, 180, 222, 180, 'sld-power-line') +
        sldLine(108, 180, 108, 204, 'sld-power-line') +
        sldLine(222, 180, 222, 204, 'sld-power-line') +
        sldVContactNO(108, 222, 'K1', 'FWD') +
        sldVContactNO(222, 222, 'K2', 'REV (L1↔L3)') +
        sldLine(108, 240, 108, 266, 'sld-power-line') +
        sldLine(222, 240, 222, 266, 'sld-power-line') +
        sldLine(108, 266, 222, 266, 'sld-power-line') +
        sldDot(165, 266) +
        sldLine(165, 266, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3~ Cyclic', 'Auto FWD / REV');

    var ctrl =
        // R1 (Run Latch Relay)
        sldLine(380, 72, 380, 86) +
        sldDot(380, 72) +
        sldVContactNC(380, 104, 'F2', '95-96') +
        sldLine(380, 122, 380, 138) +
        sldDot(380, 130) +
        sldVContactNC(380, 156, 'S1', '1-2 NC') +
        sldLine(380, 174, 380, 212) +
        sldDot(380, 194) +
        sldLine(380, 194, 456, 194) +
        sldVContactNO(380, 230, 'S2', '3-4 NO') +
        sldLine(456, 194, 456, 212) +
        sldVContactNO(456, 230, 'R1', '13-14') +
        sldLine(456, 248, 456, 270) +
        sldLine(380, 270, 456, 270) +
        sldDot(380, 270) +
        sldLine(380, 248, 380, 368) +
        sldCoil(380, 384, 'R1', 'RUN') +
        sldLine(380, 400, 380, 456) +
        sldDot(380, 456) +
        // บัส R1_A1 -> T1 (รีเซ็ตด้วย T2 NC), K1 (FWD), K2+T2 (REV)
        sldLine(380, 326, 860, 326) +
        sldDot(380, 326) +
        sldLine(540, 194, 800, 194) +
        sldLine(540, 194, 540, 326) +
        sldDot(540, 326) +
        // T1: T2(15-16 NC) -> T1(A1)
        sldLine(540, 194, 540, 212) +
        sldVContactNC(540, 230, 'T2', '15-16') +
        sldLine(540, 248, 540, 368) +
        sldTimerCoil(540, 384, 'T1', 'FWD') +
        sldLine(540, 400, 540, 456) +
        sldDot(540, 456) +
        // K1 (FWD): T1(15-16 NC) -> K2(21-22 NC) -> K1
        sldLine(640, 194, 640, 212) +
        sldDot(640, 194) +
        sldVContactNC(640, 230, 'T1', '15-16') +
        sldLine(640, 248, 640, 276) +
        sldVContactNC(640, 294, 'K2', '21-22') +
        sldLine(640, 312, 640, 368) +
        sldCoil(640, 384, 'K1', 'FWD') +
        sldLine(640, 400, 640, 456) +
        sldDot(640, 456) +
        // K2 (REV) + T2: T1(15-18 NO) -> K1(21-22 NC) -> K2 || T2
        sldLine(740, 194, 740, 212) +
        sldDot(740, 194) +
        sldVContactNO(740, 230, 'T1', '15-18') +
        sldLine(740, 248, 740, 276) +
        sldVContactNC(740, 294, 'K1', '21-22') +
        sldLine(740, 312, 740, 368) +
        sldCoil(740, 384, 'K2', 'REV') +
        sldLine(740, 400, 740, 456) +
        sldDot(740, 456) +
        sldLine(740, 344, 825, 344) +
        sldDot(740, 344) +
        sldLine(825, 344, 825, 368) +
        sldTimerCoil(825, 384, 'T2', 'REV') +
        sldLine(825, 400, 825, 456) +
        sldDot(825, 456) +
        // H1 (RUN), H2 (STOP), H3 (TRIP)
        sldLine(860, 326, 905, 326) +
        sldLine(905, 326, 905, 368) +
        sldLamp(905, 384, 'H1', 'green', 'RUN') +
        sldLine(905, 400, 905, 456) +
        sldDot(905, 456) +
        sldLine(380, 130, 975, 130) +
        sldLine(975, 130, 975, 240) +
        sldVContactNC(975, 258, 'R1', '21-22') +
        sldLine(975, 276, 975, 368) +
        sldLamp(975, 384, 'H2', 'red', 'STOP') +
        sldLine(975, 400, 975, 456) +
        sldDot(975, 456) +
        sldLine(1035, 72, 1035, 240) +
        sldDot(1035, 72) +
        sldVContactNO(1035, 258, 'F2', '97-98') +
        sldLine(1035, 276, 1035, 368) +
        sldLamp(1035, 384, 'H3', 'amber', 'TRIP') +
        sldLine(1035, 400, 1035, 456) +
        sldDot(1035, 456);

    return buildDiagramFrame('Auto FWD/REV Cyclic (T1 & T2)', power, ctrl);
}

function renderDutyStandbyDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (Pump 1 + 2)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(104, 180, 226, 180, 'sld-power-line') +
        sldLine(104, 180, 104, 212, 'sld-power-line') +
        sldLine(226, 180, 226, 212, 'sld-power-line') +
        sldVContactNO(104, 230, 'K1', 'Pump 1') +
        sldVContactNO(226, 230, 'K2', 'Pump 2') +
        sldLine(104, 248, 104, 292, 'sld-power-line') +
        sldPowerOL(104, 308, 'F2') +
        sldLine(104, 324, 104, 380, 'sld-power-line') +
        sldLine(226, 248, 226, 292, 'sld-power-line') +
        sldPowerOL(226, 308, 'F3') +
        sldLine(226, 324, 226, 380, 'sld-power-line') +
        sldMotor(104, 410, 'P1', 'Pump 1') +
        sldMotor(226, 410, 'P2', 'Pump 2');

    var ctrl =
        // R1 (F2 Trip) & R2 (F3 Trip)
        sldLine(380, 72, 380, 174) +
        sldDot(380, 72) +
        sldVContactNO(380, 192, 'F2', '97-98') +
        sldLine(380, 210, 380, 368) +
        sldCoil(380, 384, 'R1', 'OL1') +
        sldLine(380, 400, 380, 456) +
        sldDot(380, 456) +
        sldLine(465, 72, 465, 174) +
        sldDot(465, 72) +
        sldVContactNO(465, 192, 'F3', '97-98') +
        sldLine(465, 210, 465, 368) +
        sldCoil(465, 384, 'R2', 'OL2') +
        sldLine(465, 400, 465, 456) +
        sldDot(465, 456) +
        // Duty / Standby Selector SE (P1 / OFF / P2)
        sldLine(565, 72, 565, 140) +
        sldDot(565, 72) +
        sldLine(565, 140, 705, 140) +
        sldVContactNO(565, 160, 'SE', 'P1') +
        sldVContactNO(705, 160, 'SE', 'P2') +
        // Cross failover R2(13-14 NO) -> R1(21-22 NC) -> K1
        sldLine(565, 178, 565, 274) +
        sldVContactNC(565, 292, 'R1', '21-22') +
        sldLine(565, 310, 565, 368) +
        sldCoil(565, 384, 'K1', 'Pump 1') +
        sldLine(565, 400, 565, 456) +
        sldDot(565, 456) +
        // Cross failover R1(13-14 NO) -> R2(21-22 NC) -> K2
        sldLine(705, 178, 705, 274) +
        sldVContactNC(705, 292, 'R2', '21-22') +
        sldLine(705, 310, 705, 368) +
        sldCoil(705, 384, 'K2', 'Pump 2') +
        sldLine(705, 400, 705, 456) +
        sldDot(705, 456) +
        // Failover diagonals (simplified orthogonals)
        sldLine(565, 210, 645, 210) +
        sldDot(565, 210) +
        sldVContactNO(645, 228, 'R1', '13-14') +
        sldLine(645, 246, 705, 246) +
        sldDot(705, 246) +
        // Lamps: H1 (RUN), H2 (STOP), H3 (OL1), H4 (OL2)
        sldLine(825, 72, 825, 240) +
        sldDot(825, 72) +
        sldVContactNO(825, 258, 'K1||K2', '43-44') +
        sldLine(825, 276, 825, 368) +
        sldLamp(825, 384, 'H1', 'green', 'RUN') +
        sldLine(825, 400, 825, 456) +
        sldDot(825, 456) +
        sldLine(910, 72, 910, 240) +
        sldDot(910, 72) +
        sldVContactNC(910, 258, 'K1+K2', '21-22') +
        sldLine(910, 276, 910, 368) +
        sldLamp(910, 384, 'H2', 'red', 'STOP') +
        sldLine(910, 400, 910, 456) +
        sldDot(910, 456) +
        sldLine(995, 72, 995, 240) +
        sldDot(995, 72) +
        sldVContactNO(995, 258, 'R1/R2', 'OL1/2') +
        sldLine(995, 276, 995, 368) +
        sldLamp(995, 384, 'H3/H4', 'amber', 'TRIP') +
        sldLine(995, 400, 995, 456) +
        sldDot(995, 456);

    return buildDiagramFrame('Duty / Standby Pump (Auto Failover)', power, ctrl);
}

function renderFwdRevPbDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(108, 180, 222, 180, 'sld-power-line') +
        sldLine(108, 180, 108, 204, 'sld-power-line') +
        sldLine(222, 180, 222, 204, 'sld-power-line') +
        sldVContactNO(108, 222, 'K1', 'FWD') +
        sldVContactNO(222, 222, 'K2', 'REV (L1↔L3)') +
        sldLine(108, 240, 108, 266, 'sld-power-line') +
        sldLine(222, 240, 222, 266, 'sld-power-line') +
        sldLine(108, 266, 222, 266, 'sld-power-line') +
        sldDot(165, 266) +
        sldLine(165, 266, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'PB + Elec Interlock');

    var ctrl =
        sldLine(385, 72, 385, 84) +
        sldDot(385, 72) +
        sldVContactNC(385, 102, 'F2 (OL)', '95-96') +
        sldLine(385, 120, 385, 134) +
        sldDot(385, 126) +
        sldVContactNC(385, 152, 'S1 (STOP)', '1-2 NC') +
        sldLine(385, 170, 385, 186) +
        sldDot(385, 186) +
        sldLine(385, 186, 575, 186) +
        // FWD: S3(1-2 NC) -> S2(3-4 NO)||K1(13-14) -> K2(21-22 NC) -> K1
        sldVContactNC(385, 208, 'S3', '1-2 NC') +
        sldLine(385, 226, 385, 240) +
        sldDot(385, 234) +
        sldLine(385, 234, 465, 234) +
        sldVContactNO(385, 258, 'S2', '3-4 NO') +
        sldLine(465, 234, 465, 240) +
        sldVContactNO(465, 258, 'K1', '13-14') +
        sldLine(465, 276, 465, 290) +
        sldLine(385, 290, 465, 290) +
        sldDot(385, 290) +
        sldLine(385, 276, 385, 310) +
        sldVContactNC(385, 328, 'K2', '21-22') +
        sldLine(385, 346, 385, 372) +
        sldCoil(385, 388, 'K1', 'FWD') +
        sldLine(385, 404, 385, 456) +
        sldDot(385, 456) +
        // REV: S2(1-2 NC) -> S3(3-4 NO)||K2(13-14) -> K1(21-22 NC) -> K2
        sldVContactNC(575, 208, 'S2', '1-2 NC') +
        sldLine(575, 226, 575, 240) +
        sldDot(575, 234) +
        sldLine(575, 234, 655, 234) +
        sldVContactNO(575, 258, 'S3', '3-4 NO') +
        sldLine(655, 234, 655, 240) +
        sldVContactNO(655, 258, 'K2', '13-14') +
        sldLine(655, 276, 655, 290) +
        sldLine(575, 290, 655, 290) +
        sldDot(575, 290) +
        sldLine(575, 276, 575, 310) +
        sldVContactNC(575, 328, 'K1', '21-22') +
        sldLine(575, 346, 575, 372) +
        sldCoil(575, 388, 'K2', 'REV') +
        sldLine(575, 404, 575, 456) +
        sldDot(575, 456) +
        // H1, H2, H3
        sldLine(385, 126, 905, 126) +
        sldDot(765, 126) +
        sldLine(765, 126, 765, 224) +
        sldLine(765, 210, 830, 210) +
        sldDot(765, 210) +
        sldLine(830, 210, 830, 224) +
        sldVContactNO(765, 242, 'K1', '43-44') +
        sldVContactNO(830, 242, 'K2', '43-44') +
        sldLine(830, 260, 830, 276) +
        sldLine(765, 276, 830, 276) +
        sldDot(765, 276) +
        sldLine(765, 260, 765, 372) +
        sldLamp(765, 388, 'H1', 'green', 'RUN') +
        sldLine(765, 404, 765, 456) +
        sldDot(765, 456) +
        sldLine(905, 126, 905, 224) +
        sldVContactNC(905, 242, 'K1', '31-32') +
        sldLine(905, 260, 905, 290) +
        sldVContactNC(905, 308, 'K2', '31-32') +
        sldLine(905, 326, 905, 372) +
        sldLamp(905, 388, 'H2', 'red', 'STOP') +
        sldLine(905, 404, 905, 456) +
        sldDot(905, 456) +
        sldLine(1010, 72, 1010, 240) +
        sldDot(1010, 72) +
        sldVContactNO(1010, 258, 'F2', '97-98') +
        sldLine(1010, 276, 1010, 372) +
        sldLamp(1010, 388, 'H3', 'amber', 'TRIP') +
        sldLine(1010, 404, 1010, 456) +
        sldDot(1010, 456);

    return buildDiagramFrame('Pushbutton + Electrical Interlock FWD/REV', power, ctrl);
}

function renderDcBrakeDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(108, 180, 222, 180, 'sld-power-line') +
        sldLine(108, 180, 108, 204, 'sld-power-line') +
        sldLine(222, 180, 222, 204, 'sld-power-line') +
        sldVContactNO(108, 222, 'K1', 'RUN') +
        sldVContactNO(222, 222, 'K2', 'BRAKE') +
        sldLine(108, 240, 108, 266, 'sld-power-line') +
        sldLine(222, 240, 222, 266, 'sld-power-line') +
        sldLine(108, 266, 222, 266, 'sld-power-line') +
        sldDot(165, 266) +
        sldLine(165, 266, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3~ + เบรก', 'Timed Braking');

    var ctrl =
        sldLine(385, 72, 385, 86) +
        sldDot(385, 72) +
        sldVContactNC(385, 104, 'F2 (OL)', '95-96') +
        sldLine(385, 122, 385, 138) +
        sldDot(385, 130) +
        sldLine(385, 130, 905, 130) +
        // K1 RUN branch
        sldVContactNC(385, 156, 'S1 (STOP)', '1-2 NC') +
        sldLine(385, 174, 385, 212) +
        sldDot(385, 194) +
        sldLine(385, 194, 465, 194) +
        sldVContactNO(385, 230, 'S2', '3-4 NO') +
        sldLine(465, 194, 465, 212) +
        sldVContactNO(465, 230, 'K1', '13-14') +
        sldLine(465, 248, 465, 270) +
        sldLine(385, 270, 465, 270) +
        sldDot(385, 270) +
        sldLine(385, 248, 385, 300) +
        sldVContactNC(385, 318, 'K2', '21-22') +
        sldLine(385, 336, 385, 368) +
        sldCoil(385, 384, 'K1', 'RUN') +
        sldLine(385, 400, 385, 456) +
        sldDot(385, 456) +
        // K2 BRAKE + T1 branch
        sldDot(575, 130) +
        sldLine(575, 130, 575, 194) +
        sldDot(575, 194) +
        sldLine(575, 194, 655, 194) +
        sldVContactNO(575, 212, 'S1 (BRK)', '3-4 NO') +
        sldVContactNO(655, 212, 'K2', '13-14') +
        sldLine(655, 230, 655, 248) +
        sldLine(575, 248, 655, 248) +
        sldDot(575, 248) +
        sldLine(575, 230, 575, 256) +
        sldVContactNC(575, 274, 'T1', '15-16') +
        sldLine(575, 292, 575, 300) +
        sldVContactNC(575, 318, 'K1', '21-22') +
        sldLine(575, 336, 575, 368) +
        sldCoil(575, 384, 'K2', 'BRK') +
        sldLine(575, 400, 575, 456) +
        sldDot(575, 456) +
        sldLine(575, 348, 685, 348) +
        sldDot(575, 348) +
        sldLine(685, 348, 685, 368) +
        sldTimerCoil(685, 384, 'T1', 'Brake') +
        sldLine(685, 400, 685, 456) +
        sldDot(685, 456) +
        // H1, H2, H3
        sldLine(385, 352, 805, 352) +
        sldDot(385, 352) +
        sldLine(805, 352, 805, 368) +
        sldLamp(805, 384, 'H1', 'green', 'RUN') +
        sldLine(805, 400, 805, 456) +
        sldDot(805, 456) +
        sldLine(905, 130, 905, 224) +
        sldVContactNC(905, 242, 'K1', '31-32') +
        sldLine(905, 260, 905, 290) +
        sldVContactNC(905, 308, 'K2', '31-32') +
        sldLine(905, 326, 905, 368) +
        sldLamp(905, 384, 'H2', 'red', 'STOP') +
        sldLine(905, 400, 905, 456) +
        sldDot(905, 456) +
        sldLine(1010, 72, 1010, 240) +
        sldDot(1010, 72) +
        sldVContactNO(1010, 258, 'F2', '97-98') +
        sldLine(1010, 276, 1010, 368) +
        sldLamp(1010, 384, 'H3', 'amber', 'TRIP') +
        sldLine(1010, 400, 1010, 456) +
        sldDot(1010, 456);

    return buildDiagramFrame('Motor Braking (Timer-Controlled)', power, ctrl);
}

function renderFwdRevSdDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC (FWD/REV + Y-Δ)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 178, 'sld-power-line') +
        sldDot(165, 178) +
        sldLine(108, 178, 222, 178, 'sld-power-line') +
        sldVContactNO(108, 206, 'K1', 'FWD') +
        sldVContactNO(222, 206, 'K2', 'REV') +
        sldLine(108, 224, 108, 246, 'sld-power-line') +
        sldLine(222, 224, 222, 246, 'sld-power-line') +
        sldLine(108, 246, 222, 246, 'sld-power-line') +
        sldDot(165, 246) +
        sldLine(165, 246, 165, 272, 'sld-power-line') +
        sldPowerOL(165, 288, 'F2') +
        sldLine(165, 304, 165, 382, 'sld-power-line') +
        sldLine(165, 336, 232, 336, 'sld-power-line') +
        sldVContactNO(232, 358, 'K4/K3', 'Δ / Y') +
        sldMotor(165, 410, 'มอเตอร์ 6 ขั้ว', 'FWD/REV + Y-Δ');

    var ctrl =
        // K1/K2 FWD/REV with NC Interlock
        sldLine(380, 72, 380, 84) +
        sldDot(380, 72) +
        sldVContactNC(380, 102, 'F2', '95-96') +
        sldLine(380, 120, 380, 134) +
        sldDot(380, 126) +
        sldLine(380, 126, 940, 126) +
        sldVContactNC(380, 152, 'S1', '1-2 NC') +
        sldLine(380, 170, 380, 186) +
        sldDot(380, 186) +
        sldLine(380, 186, 560, 186) +
        sldVContactNO(380, 220, 'S2', 'FWD') +
        sldLine(445, 186, 445, 202) +
        sldVContactNO(445, 220, 'K1', '13-14') +
        sldLine(445, 238, 445, 254) +
        sldLine(380, 254, 445, 254) +
        sldDot(380, 254) +
        sldLine(380, 238, 380, 300) +
        sldVContactNC(380, 318, 'K2', '21-22') +
        sldLine(380, 336, 380, 368) +
        sldCoil(380, 384, 'K1', 'FWD') +
        sldLine(380, 400, 380, 456) +
        sldDot(380, 456) +
        sldVContactNO(505, 220, 'S3', 'REV') +
        sldLine(560, 186, 560, 202) +
        sldVContactNO(560, 220, 'K2', '13-14') +
        sldLine(560, 238, 560, 254) +
        sldLine(505, 254, 560, 254) +
        sldDot(505, 254) +
        sldLine(505, 186, 505, 202) +
        sldLine(505, 238, 505, 300) +
        sldVContactNC(505, 318, 'K1', '21-22') +
        sldLine(505, 336, 505, 368) +
        sldCoil(505, 384, 'K2', 'REV') +
        sldLine(505, 400, 505, 456) +
        sldDot(505, 456) +
        // K1(43-44)||K2(43-44) -> T1 + K3 (Star) + K4 (Delta)
        sldDot(645, 126) +
        sldLine(645, 126, 645, 162) +
        sldVContactNO(645, 180, 'K1||K2', '43-44') +
        sldLine(645, 198, 645, 368) +
        sldTimerCoil(645, 384, 'T1', 'Y→Δ') +
        sldLine(645, 400, 645, 456) +
        sldDot(645, 456) +
        sldLine(645, 214, 830, 214) +
        sldDot(645, 214) +
        sldLine(740, 214, 740, 240) +
        sldDot(740, 214) +
        sldVContactNC(740, 258, 'T1', '15-16') +
        sldLine(740, 276, 740, 296) +
        sldVContactNC(740, 314, 'K4', '21-22') +
        sldLine(740, 332, 740, 368) +
        sldCoil(740, 384, 'K3', 'Y') +
        sldLine(740, 400, 740, 456) +
        sldDot(740, 456) +
        sldLine(830, 214, 830, 240) +
        sldVContactNO(830, 258, 'T1', '15-18') +
        sldLine(830, 276, 830, 296) +
        sldVContactNC(830, 314, 'K3', '21-22') +
        sldLine(830, 332, 830, 368) +
        sldCoil(830, 384, 'K4', 'Δ') +
        sldLine(830, 400, 830, 456) +
        sldDot(830, 456) +
        // H1, H2, H3
        sldLine(830, 214, 900, 214) +
        sldLine(900, 214, 900, 368) +
        sldLamp(900, 384, 'H1', 'green', 'RUN') +
        sldLine(900, 400, 900, 456) +
        sldDot(900, 456) +
        sldLine(940, 126, 965, 126) +
        sldLine(965, 126, 965, 296) +
        sldVContactNC(965, 314, 'K1+K2', '31-32') +
        sldLine(965, 332, 965, 368) +
        sldLamp(965, 384, 'H2', 'red', 'STOP') +
        sldLine(965, 400, 965, 456) +
        sldDot(965, 456) +
        sldLine(1035, 72, 1035, 296) +
        sldDot(1035, 72) +
        sldVContactNO(1035, 314, 'F2', '97-98') +
        sldLine(1035, 332, 1035, 368) +
        sldLamp(1035, 384, 'H3', 'amber', 'TRIP') +
        sldLine(1035, 400, 1035, 456) +
        sldDot(1035, 456);

    return buildDiagramFrame('FWD/REV + Star-Delta (Y-Δ)', power, ctrl);
}

function renderSingleLineDiagramSvg(lesson, live) {
    if (!lesson) return '';
    if (lesson.id === 'fwd_rev') return renderFwdRevDiagram();
    if (lesson.id === 'star_delta') return renderStarDeltaDiagram();
    if (lesson.id === 'water_pump') return renderWaterPumpDiagram();
    if (lesson.id === 'jogging') return renderJoggingDiagram();
    if (lesson.id === 'sequential') return renderSequentialDiagram();
    if (lesson.id === 'two_station') return renderTwoStationDiagram();
    if (lesson.id === 'limit_switch') return renderLimitSwitchDiagram();
    if (lesson.id === 'manual_sequential') return renderManualSequentialDiagram();
    if (lesson.id === 'air_compressor') return renderAirCompressorDiagram();
    if (lesson.id === 'seq_stop') return renderSeqStopDiagram();
    if (lesson.id === 'auto_cyclic') return renderAutoCyclicDiagram();
    if (lesson.id === 'duty_standby') return renderDutyStandbyDiagram();
    if (lesson.id === 'fwd_rev_pb') return renderFwdRevPbDiagram();
    if (lesson.id === 'dc_brake') return renderDcBrakeDiagram();
    if (lesson.id === 'fwd_rev_sd') return renderFwdRevSdDiagram();
    return renderDolDiagram(live);
}
