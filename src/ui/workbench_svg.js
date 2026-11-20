// ==============================================================
// MotorControl_Sim - UI: Pure SVG Wiring Workbench Renderer
// วาดแผงฝึกต่อสายขนาดใหญ่ (1180 x 580) พร้อมขั้วต่อสายคลิกได้ หลอดไฟสัญญาณ สายไฟเรืองแสง และมอเตอร์หมุนจริง
// ==============================================================

function findTerminal(lesson, termId) {
    for (var i = 0; i < lesson.terminals.length; i++) {
        if (lesson.terminals[i].id === termId) return lesson.terminals[i];
    }
    return null;
}

// คำนวณเส้นทางสายไฟแบบรางสายไฟ (Wire Duct Routing) เพื่อให้อ่านง่ายไม่พันกัน
function buildWirePath(a, b, idx) {
    var laneOffset = ((idx % 9) - 4) * 9;
    var isTopA = a.y < 200;
    var isTopB = b.y < 200;
    var isBottomA = a.y > 420;
    var isBottomB = b.y > 420;

    // สายแถวบนด้วยกัน (เช่น L -> 95, 96 -> S1_1, 98 -> H3_X1, X2 -> N)
    if (isTopA && isTopB) {
        var yTop = 174 + (idx % 6) * 9;
        return 'M ' + a.x + ' ' + a.y + ' L ' + a.x + ' ' + yTop + ' L ' + b.x + ' ' + yTop + ' L ' + b.x + ' ' + b.y;
    }
    // สายแถวล่างสุด (สายนิวทรัล A2 <-> A2)
    if (isBottomA && isBottomB) {
        var yBot = 522 + (idx % 4) * 10;
        return 'M ' + a.x + ' ' + a.y + ' L ' + a.x + ' ' + yBot + ' L ' + b.x + ' ' + yBot + ' L ' + b.x + ' ' + b.y;
    }
    // สายเชื่อมระหว่างรางบนกับรางล่าง -> วิ่งผ่านรางสายไฟกลาง (y ≈ 212..284)
    var midY = 250 + laneOffset;
    // ถ้าปลายหนึ่งอยู่ด้านล่าง (A1/A2) ให้อ้อมด้านข้างเล็กน้อยไม่ทับตัวอุปกรณ์
    if (isBottomA && !isBottomB) {
        var sideX = a.x + (a.x < b.x ? -28 : 28);
        return 'M ' + a.x + ' ' + a.y + ' L ' + a.x + ' 512 L ' + sideX + ' 512 L ' + sideX + ' ' + midY + ' L ' + b.x + ' ' + midY + ' L ' + b.x + ' ' + b.y;
    }
    if (isBottomB && !isBottomA) {
        var sideX2 = b.x + (b.x < a.x ? -28 : 28);
        return 'M ' + a.x + ' ' + a.y + ' L ' + a.x + ' ' + midY + ' L ' + sideX2 + ' ' + midY + ' L ' + sideX2 + ' 512 L ' + b.x + ' 512 L ' + b.x + ' ' + b.y;
    }
    return 'M ' + a.x + ' ' + a.y + ' L ' + a.x + ' ' + midY + ' L ' + b.x + ' ' + midY + ' L ' + b.x + ' ' + b.y;
}

function renderWorkbenchSvg(lesson, wires, sim, ui) {
    var parts = [];
    var selectedTerm = ui && ui.selectedTerminal ? ui.selectedTerminal : null;
    var selectedWireIdx = (ui && typeof ui.selectedWireIndex === 'number' && wires && wires[ui.selectedWireIndex])
        ? ui.selectedWireIndex
        : null;
    var tracedWire = selectedWireIdx !== null ? wires[selectedWireIdx] : null;

    // พื้นหลังแผงและรางสายไฟ (DIN Rail + Wire Duct)
    parts.push('<rect x="8" y="8" width="1164" height="564" rx="12" class="wb-board" data-clear-selection="1"/>');
    parts.push('<rect x="18" y="185" width="958" height="108" rx="6" class="wb-duct" data-clear-selection="1"/>');
    parts.push('<text x="32" y="205" class="wb-duct-label">รางเดินสายไฟควบคุม (Control Wire Duct) — คลิกขั้วต้นทาง → ปลายทางเพื่อต่อสาย · คลิกที่เส้นสายเพื่อไล่ดูต้นทาง–ปลายทาง</text>');
    parts.push('<rect x="18" y="508" width="958" height="52" rx="6" class="wb-duct" data-clear-selection="1"/>');
    parts.push('<text x="32" y="553" class="wb-duct-label">รางสายนิวทรัลและคอยล์ (Coil &amp; Neutral Duct)</text>');

    // วาดกรอบอุปกรณ์ (Components)
    lesson.components.forEach(function (c) {
        if (c.kind === 'lamp') {
            var isLampOn = Boolean(sim.lamps && sim.lamps[c.id]);
            var lampColor = c.lampColor || 'green';
            var lampBoxCls = 'wb-comp wb-lamp-box' + (isLampOn ? (' is-lamp-' + lampColor) : '');
            var cx = c.x + c.w / 2;
            var cy = c.y + 62;

            parts.push('<rect x="' + c.x + '" y="' + c.y + '" width="' + c.w + '" height="' + c.h + '" rx="8" class="' + lampBoxCls + '"/>');
            parts.push('<text x="' + cx + '" y="' + (c.y + 20) + '" text-anchor="middle" class="wb-comp-title">' + escapeHtml(c.label) + '</text>');
            parts.push('<text x="' + cx + '" y="' + (c.y + 34) + '" text-anchor="middle" class="wb-comp-sub">' + escapeHtml(c.sub) + '</text>');
            if (isLampOn) {
                parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="20" class="wb-lamp-glow color-' + lampColor + '"/>');
            }
            parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="16" class="wb-lamp-bezel"/>');
            parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="13" class="wb-lamp-lens color-' + lampColor + (isLampOn ? ' is-on' : '') + '"/>');
            parts.push('<circle cx="' + (cx - 4) + '" cy="' + (cy - 4) + '" r="3.2" class="wb-lamp-spec"/>');
            parts.push('<text x="' + cx + '" y="' + (cy + 3.5) + '" text-anchor="middle" class="wb-lamp-state' + (isLampOn ? ' is-on' : '') + '">' + (isLampOn ? 'ON' : 'OFF') + '</text>');
            return;
        }

        var isRelay = c.kind === 'relay';
        var isCoilOn = isRelay
            ? Boolean(sim.powerOn && c.sensorKey && ui && ui[c.sensorKey])
            : Boolean(sim.coils && sim.coils[c.id]);
        var isTrip = (c.id === 'F2' && ui.overloadTripped);
        var boxCls = 'wb-comp';
        if (isTrip) boxCls += ' is-trip';
        else if (isCoilOn) boxCls += (c.id === 'K3' || c.id === 'T1' || isRelay) ? ' is-amber' : ' is-green';

        var isBottomComp = c.kind === 'contactor' || c.kind === 'timer' || isRelay;
        var titleY = isBottomComp ? (c.y + 66) : (c.y + 28);
        var subY = isBottomComp ? (c.y + 84) : (c.y + 48);

        parts.push('<rect x="' + c.x + '" y="' + c.y + '" width="' + c.w + '" height="' + c.h + '" rx="8" class="' + boxCls + '"/>');
        parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + titleY + '" text-anchor="middle" class="wb-comp-title">' + escapeHtml(c.label) + '</text>');
        parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + subY + '" text-anchor="middle" class="wb-comp-sub">' + escapeHtml(c.sub) + '</text>');

        if (c.kind === 'selector') {
            var modeNow = (ui && ui.selectorMode) ? ui.selectorMode : 'OFF';
            var modeCls = modeNow === 'AUTO' ? 'wb-pill-green' : (modeNow === 'MAN' ? 'wb-pill-amber' : 'wb-pill-off');
            parts.push('<rect x="' + (c.x + 18) + '" y="' + (c.y + 56) + '" width="' + (c.w - 36) + '" height="22" rx="5" class="' + modeCls + '"/>');
            parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + (c.y + 71) + '" text-anchor="middle" class="wb-pill-text">' + escapeHtml(modeNow) + '</text>');
        }

        // ป้ายสถานะคอยล์ตรงกลาง Contactor / Relay / Timer
        if (isBottomComp) {
            var pillText = isCoilOn ? 'ENERGIZED (ON)' : 'DE-ENERGIZED (OFF)';
            var pillCls = isCoilOn ? ((c.id === 'K3' || c.id === 'T1' || isRelay) ? 'wb-pill-amber' : 'wb-pill-green') : 'wb-pill-off';
            parts.push('<rect x="' + (c.x + 16) + '" y="' + (c.y + 96) + '" width="' + (c.w - 32) + '" height="28" rx="6" class="' + pillCls + '"/>');
            parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + (c.y + 114) + '" text-anchor="middle" class="wb-pill-text">' + pillText + '</text>');
            if (isRelay) {
                parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + (c.y + 150) + '" text-anchor="middle" class="wb-comp-sub">คอยล์ 24VAC (ต่อผ่านหม้อแปลงแล้ว)</text>');
            }
        }
    });

    // วาดสัญลักษณ์หน้าสัมผัสภายในของอุปกรณ์ (Internal Contacts)
    lesson.contacts.forEach(function (ct) {
        var t1 = findTerminal(lesson, ct.from);
        var t2 = findTerminal(lesson, ct.to);
        if (!t1 || !t2) return;
        var closed = isContactClosed(ct, {
            overloadTripped: ui.overloadTripped,
            stopPressed: ui.stopPressed,
            startPressed: ui.startPressed,
            revPressed: ui.revPressed,
            selectorMode: ui.selectorMode,
            flowActive: ui.flowActive,
            tankLow: ui.tankLow,
            t1TimedOut: ui.t1TimedOut
        }, sim.coils || {});
        var cy = t1.y < 200 ? (t1.y - 34) : (t1.y + 26);
        var midX = (t1.x + t2.x) / 2;
        var lineCls = 'wb-contact' + (closed ? ' is-closed' : ' is-open');
        if (closed) {
            parts.push('<line x1="' + (t1.x + 8) + '" y1="' + cy + '" x2="' + (t2.x - 8) + '" y2="' + cy + '" class="' + lineCls + '"/>');
        } else {
            parts.push('<line x1="' + (t1.x + 8) + '" y1="' + cy + '" x2="' + (midX + 6) + '" y2="' + (cy - 14) + '" class="' + lineCls + '"/>');
        }
    });

    // วาดสายไฟที่นักเรียนต่อไว้ทั้งหมด (วาดสายที่กำลังไล่ไว้บนสุดเพื่อให้เห็นเส้นทางชัดเจน)
    var wireEntries = (wires || []).map(function (w, idx) {
        return { wire: w, idx: idx };
    });
    if (selectedWireIdx !== null) {
        wireEntries.sort(function (a, b) {
            if (a.idx === selectedWireIdx) return 1;
            if (b.idx === selectedWireIdx) return -1;
            return a.idx - b.idx;
        });
    }

    wireEntries.forEach(function (entry) {
        var w = entry.wire;
        var idx = entry.idx;
        var a = findTerminal(lesson, w.from);
        var b = findTerminal(lesson, w.to);
        if (!a || !b) return;
        var d = buildWirePath(a, b, idx);
        var isTraced = selectedWireIdx === idx;
        var isDimmed = selectedWireIdx !== null && !isTraced;
        var isLive = Boolean(sim.powerOn && (sim.liveNodes[w.from] || sim.liveNodes[w.to]));
        var isNeutral = Boolean(sim.powerOn && !isLive && (sim.neutralNodes[w.from] || sim.neutralNodes[w.to]));
        var cls = 'wb-wire';
        if (sim.shortCircuit && isLive) cls += ' is-short';
        else if (isLive) cls += ' is-live';
        else if (isNeutral) cls += ' is-neutral';
        else if (w.color === 'neutral') cls += ' color-neutral';
        else cls += ' color-live';
        if (isTraced) cls += ' is-traced';
        if (isDimmed) cls += ' is-dimmed';

        // เส้นคลิกกว้าง (hit area) + เส้นแสงรอง (เมื่อเลือกไล่สาย) + เส้นสายไฟจริง
        parts.push('<g class="wb-wire-group' + (isTraced ? ' is-traced' : '') + '" data-select-wire="' + idx + '">' +
            '<path d="' + d + '" class="wb-wire-hit"/>' +
            (isTraced ? '<path d="' + d + '" class="wb-wire-halo"/>' : '') +
            '<path d="' + d + '" class="' + cls + '"/>' +
            '<title>คลิกเพื่อไล่สาย ' + escapeHtml(w.from) + ' ↔ ' + escapeHtml(w.to) + '</title>' +
            '</g>');
    });

    // วาดขั้วต่อสายไฟ (Terminals) ให้คลิกง่าย
    lesson.terminals.forEach(function (t) {
        var isSelected = selectedTerm === t.id;
        var isTraceEnd = Boolean(tracedWire && (tracedWire.from === t.id || tracedWire.to === t.id));
        var isLive = Boolean(sim.powerOn && sim.liveNodes[t.id]);
        var isNeutral = Boolean(sim.powerOn && !isLive && sim.neutralNodes[t.id]);
        var pinCls = 'wb-pin';
        if (isSelected) pinCls += ' is-selected';
        else if (isTraceEnd) pinCls += ' is-traced';
        else if (isLive) pinCls += ' is-live';
        else if (isNeutral) pinCls += ' is-neutral';
        else if (t.role === 'live') pinCls += ' role-live';
        else if (t.role === 'neutral') pinCls += ' role-neutral';

        var labelY = t.y < 200 ? (t.y - 14) : (t.y > 420 ? (t.y - 14) : (t.y - 14));
        parts.push('<g class="wb-term" data-term="' + escapeHtml(t.id) + '" role="button" tabindex="0" aria-label="ขั้วต่อ ' + escapeHtml(t.id) + '">' +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="15" class="wb-pin-hit"/>' +
            (isSelected ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="13" class="wb-pin-ring"/>' : '') +
            (isTraceEnd ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="14" class="wb-pin-trace-ring"/>' : '') +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="7" class="' + pinCls + '"/>' +
            '<text x="' + t.x + '" y="' + labelY + '" text-anchor="middle" class="wb-term-label' + (isTraceEnd ? ' is-traced' : '') + '">' + escapeHtml(t.label) + '</text>' +
            '</g>');
    });

    // วาดมอเตอร์ 3 เฟสสดๆ ด้านขวาของแผง (x=992..1164)
    var mx = 1078;
    var my = 290;
    var motorCls = 'wb-motor-ring';
    var rotorCls = 'wb-rotor';
    var motorStatus = 'STOPPED';
    var motorSub = 'มอเตอร์หยุดนิ่ง';

    if (sim.motorMode === 'POWER_OFF') {
        motorStatus = 'POWER OFF';
        motorSub = 'เบรกเกอร์ปิด (โหมดต่อสาย)';
    } else if (sim.motorMode === 'SHORT_CIRCUIT') {
        motorCls += ' is-danger';
        motorStatus = 'SHORT CIRCUIT!';
        motorSub = 'ลัดวงจร L ชน N!';
    } else if (sim.motorMode === 'PHASE_SHORT') {
        motorCls += ' is-danger';
        motorStatus = 'PHASE SHORT!';
        motorSub = 'ลัดวงจรเฟส (ขาด Interlock)';
    } else if (sim.motorMode === 'OVERLOAD') {
        motorCls += ' is-danger';
        motorStatus = 'OVERLOAD TRIP';
        motorSub = 'F2 ตัดวงจรป้องกันมอเตอร์';
    } else if (sim.motorMode === 'DRY_RUN_ALARM') {
        motorCls += ' is-danger';
        motorStatus = 'DRY-RUN ALARM!';
        motorSub = 'น้ำแห้งเกินเวลา — T1 ตัดปั๊มแล้ว';
    } else if (sim.motorMode === 'PUMP_RUN') {
        motorCls += ' is-green';
        rotorCls += ' spin-fast';
        motorStatus = 'PUMP RUNNING';
        motorSub = (ui && ui.selectorMode === 'AUTO') ? 'สูบน้ำอัตโนมัติ (AUTO)' : 'สูบน้ำด้วยมือ (MAN)';
    } else if (sim.motorMode === 'STAR') {
        motorCls += ' is-amber';
        rotorCls += ' spin-slow';
        motorStatus = 'STAR (Y) START';
        motorSub = 'สตาร์ทลดกระแส 1/3';
    } else if (sim.motorMode === 'DELTA' || sim.motorMode === 'RUN') {
        motorCls += ' is-green';
        rotorCls += ' spin-fast';
        motorStatus = sim.motorMode === 'DELTA' ? 'DELTA (Δ) RUN' : 'RUNNING (DOL)';
        motorSub = 'เดินเครื่องเต็มพิกัด';
    } else if (sim.motorMode === 'FWD') {
        motorCls += ' is-green';
        rotorCls += ' spin-fast';
        motorStatus = 'FORWARD (CW)';
        motorSub = 'หมุนเดินหน้าตามเข็ม';
    } else if (sim.motorMode === 'REV') {
        motorCls += ' is-cyan';
        rotorCls += ' spin-rev';
        motorStatus = 'REVERSE (CCW)';
        motorSub = 'หมุนถอยหลังทวนเข็ม';
    } else if (sim.motorMode === 'NO_WINDING') {
        motorCls += ' is-amber';
        motorStatus = 'K1 ONLY';
        motorSub = 'ยังไม่มี K3/K2 ปิดปลายขดลวด';
    }

    var motorTitle = lesson.motorTitle || 'มอเตอร์ 3 เฟส';
    var motorSubTitle = lesson.motorSub || '3-Phase Induction Motor';
    parts.push('<rect x="992" y="30" width="172" height="530" rx="10" class="wb-motor-panel"/>');
    parts.push('<text x="' + mx + '" y="62" text-anchor="middle" class="wb-comp-title">' + escapeHtml(motorTitle) + '</text>');
    parts.push('<text x="' + mx + '" y="82" text-anchor="middle" class="wb-comp-sub">' + escapeHtml(motorSubTitle) + '</text>');
    parts.push('<circle cx="' + mx + '" cy="' + my + '" r="60" class="' + motorCls + '"/>');
    parts.push('<g class="' + rotorCls + '">' +
        '<circle cx="' + mx + '" cy="' + my + '" r="44" class="wb-rotor-dashed"/>' +
        '<line x1="' + mx + '" y1="' + (my - 44) + '" x2="' + mx + '" y2="' + (my - 26) + '" class="wb-rotor-mark"/>' +
        '</g>');
    parts.push('<text x="' + mx + '" y="' + (my + 6) + '" text-anchor="middle" class="wb-motor-m">M 3~</text>');
    parts.push('<text x="' + mx + '" y="' + (my + 92) + '" text-anchor="middle" class="wb-motor-status">' + escapeHtml(motorStatus) + '</text>');
    parts.push('<text x="' + mx + '" y="' + (my + 114) + '" text-anchor="middle" class="wb-comp-sub">' + escapeHtml(motorSub) + '</text>');

    return '<svg class="workbench-svg" viewBox="0 0 1180 580" aria-label="แผงฝึกต่อสายวงจรควบคุมมอเตอร์">' + parts.join('') + '</svg>';
}
