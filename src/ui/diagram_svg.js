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

function renderDolDiagram() {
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
        sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'DOL Direct On-Line');

    var ctrl =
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

function renderSingleLineDiagramSvg(lesson) {
    if (!lesson) return '';
    if (lesson.id === 'fwd_rev') return renderFwdRevDiagram();
    if (lesson.id === 'star_delta') return renderStarDeltaDiagram();
    if (lesson.id === 'water_pump') return renderWaterPumpDiagram();
    if (lesson.id === 'jogging') return renderJoggingDiagram();
    if (lesson.id === 'sequential') return renderSequentialDiagram();
    if (lesson.id === 'two_station') return renderTwoStationDiagram();
    return renderDolDiagram();
}
