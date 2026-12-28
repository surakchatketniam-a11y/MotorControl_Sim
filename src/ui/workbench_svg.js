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

function getVerticalRiserChannels(lesson) {
    var bottomComps = (lesson.components || []).filter(function (c) {
        return c.y >= 300;
    }).slice().sort(function (a, b) {
        return a.x - b.x;
    });

    if (bottomComps.length === 0) return [24, 968];

    var channels = [];
    var first = bottomComps[0];
    if (first.x >= 44) {
        channels.push(first.x - 16);
    } else {
        channels.push(15);
    }

    for (var i = 0; i < bottomComps.length - 1; i++) {
        var rightEdge = bottomComps[i].x + bottomComps[i].w;
        var nextLeft = bottomComps[i + 1].x;
        if (nextLeft - rightEdge >= 14) {
            channels.push(Math.round((rightEdge + nextLeft) / 2));
        }
    }

    var last = bottomComps[bottomComps.length - 1];
    var lastRight = last.x + last.w;
    if (lastRight <= 952) {
        channels.push(lastRight + 16);
    } else {
        channels.push(975);
    }
    return channels;
}

function pickNearestRiserX(lesson, botX, targetX, idx) {
    var channels = getVerticalRiserChannels(lesson);
    var bestX = channels[0];
    var bestCost = Infinity;
    for (var i = 0; i < channels.length; i++) {
        var cx = channels[i];
        var cost = Math.abs(cx - botX) + 0.35 * Math.abs(cx - targetX);
        if (cost < bestCost) {
            bestCost = cost;
            bestX = cx;
        }
    }
    var laneShift = ((idx % 3) - 1) * 3;
    return bestX + laneShift;
}

// คำนวณจุดหักมุมของเส้นทางสายไฟ (single source of truth ใช้ร่วมกันทั้ง buildWirePath และการจัดวางป้ายเลขสาย)
function getWirePoints(a, b, idx, lesson) {
    var isTopA = a.y < 200;
    var isTopB = b.y < 200;
    var isBottomA = a.y > 420;
    var isBottomB = b.y > 420;

    // 1. สายแถวบนด้วยกัน (y=132 <-> y=132) -> ลงเข้าโซนบนของรางสายไฟกลาง (y=194..226)
    if (isTopA && isTopB) {
        var yTop = 194 + (idx % 5) * 8;
        return [{ x: a.x, y: a.y }, { x: a.x, y: yTop }, { x: b.x, y: yTop }, { x: b.x, y: b.y }];
    }

    // 2. สายขั้วบนของอุปกรณ์แถวล่างด้วยกัน (y=335 <-> y=335) -> ขึ้นเข้าโซนล่างของรางสายไฟกลาง (y=252..282)
    if (!isTopA && !isBottomA && !isTopB && !isBottomB) {
        var yMidLow = 252 + (idx % 5) * 7;
        return [{ x: a.x, y: a.y }, { x: a.x, y: yMidLow }, { x: b.x, y: yMidLow }, { x: b.x, y: b.y }];
    }

    // 3. สายแถวล่างสุดด้วยกัน (A1/A2 y=472 <-> y=472) -> ลงเข้าในรางสายไฟล่าง (y=516..544)
    if (isBottomA && isBottomB) {
        var yBot = 516 + (idx % 5) * 7;
        return [{ x: a.x, y: a.y }, { x: a.x, y: yBot }, { x: b.x, y: yBot }, { x: b.x, y: b.y }];
    }

    // 4. สายเชื่อมข้ามระดับผ่านรางสายไฟกลาง (y=216..272)
    var midY = 216 + (idx % 8) * 8;
    var yBotDuct = 516 + (idx % 5) * 7;

    if (isBottomA && !isBottomB) {
        var riserX1 = lesson ? pickNearestRiserX(lesson, a.x, b.x, idx) : (a.x < b.x ? 16 : 972);
        return [
            { x: a.x, y: a.y },
            { x: a.x, y: yBotDuct },
            { x: riserX1, y: yBotDuct },
            { x: riserX1, y: midY },
            { x: b.x, y: midY },
            { x: b.x, y: b.y }
        ];
    }

    if (isBottomB && !isBottomA) {
        var riserX2 = lesson ? pickNearestRiserX(lesson, b.x, a.x, idx) : (b.x < a.x ? 16 : 972);
        return [
            { x: a.x, y: a.y },
            { x: a.x, y: midY },
            { x: riserX2, y: midY },
            { x: riserX2, y: yBotDuct },
            { x: b.x, y: yBotDuct },
            { x: b.x, y: b.y }
        ];
    }

    return [{ x: a.x, y: a.y }, { x: a.x, y: midY }, { x: b.x, y: midY }, { x: b.x, y: b.y }];
}

// คำนวณเส้นทางสายไฟให้วิ่งอยู่ในรางเก็บสาย (Wire Duct Routing) ทั้งแนวนอนและแนวตั้ง โดยไม่พาดทับตัวอุปกรณ์
function buildWirePath(a, b, idx, lesson) {
    var pts = getWirePoints(a, b, idx, lesson);
    var d = 'M ' + pts[0].x + ' ' + pts[0].y;
    for (var i = 1; i < pts.length; i++) {
        d += ' L ' + pts[i].x + ' ' + pts[i].y;
    }
    return d;
}

function rectsOverlap(a, b, pad) {
    var p = pad || 0;
    return (a.x - p) < (b.x + b.w) && (a.x + a.w + p) > b.x &&
        (a.y - p) < (b.y + b.h) && (a.y + a.h + p) > b.y;
}

// สร้างตำแหน่งทางเลือกสำหรับป้ายเลขสายตามช่วงแนวนอน/แนวตั้งจริงของสาย และเลือกตำแหน่งที่ไม่ทับป้ายอื่นหรือขั้วต่อ
function placeWireLabel(pts, pillW, pillH, placedBoxes, terminalBoxes) {
    var candidates = [];
    var ratios = [0.5, 0.35, 0.65, 0.25, 0.75, 0.15, 0.85];
    var hSegs = [];
    var vSegs = [];

    for (var i = 0; i < pts.length - 1; i++) {
        var p1 = pts[i];
        var p2 = pts[i + 1];
        var dx = p2.x - p1.x;
        var dy = p2.y - p1.y;
        var len = Math.abs(dx) + Math.abs(dy);
        if (len < 16) continue;
        if (dy === 0) hSegs.push({ p1: p1, p2: p2, len: len });
        else if (dx === 0) vSegs.push({ p1: p1, p2: p2, len: len });
    }

    hSegs.sort(function (a, b) { return b.len - a.len; });
    vSegs.sort(function (a, b) { return b.len - a.len; });

    function pushSegmentCandidates(seg, offsets, isHoriz) {
        for (var r = 0; r < ratios.length; r++) {
            var t = ratios[r];
            if (seg.len < 50 && t !== 0.5) continue;
            var cx = Math.round(seg.p1.x + (seg.p2.x - seg.p1.x) * t);
            var cy = Math.round(seg.p1.y + (seg.p2.y - seg.p1.y) * t);
            for (var o = 0; o < offsets.length; o++) {
                var off = offsets[o];
                candidates.push({
                    x: isHoriz ? cx : cx + off,
                    y: isHoriz ? cy + off : cy,
                    penalty: (o === 0 ? 0 : 10) + (isHoriz ? 0 : 5) + r
                });
            }
        }
    }

    for (var hi = 0; hi < hSegs.length; hi++) pushSegmentCandidates(hSegs[hi], [0, -18, 18], true);
    for (var vi = 0; vi < vSegs.length; vi++) pushSegmentCandidates(vSegs[vi], [0, -24, 24], false);

    if (candidates.length === 0) {
        var mp = pts[Math.floor(pts.length / 2)];
        candidates.push({ x: mp.x, y: mp.y, penalty: 0 });
    }

    var best = null;
    var bestScore = Infinity;
    for (var ci = 0; ci < candidates.length; ci++) {
        var c = candidates[ci];
        var box = {
            x: Math.max(12, Math.min(978 - pillW, Math.round(c.x - pillW / 2))),
            y: Math.max(12, Math.min(560 - pillH, Math.round(c.y - pillH / 2))),
            w: pillW,
            h: pillH
        };
        var labelHits = 0;
        for (var pb = 0; pb < placedBoxes.length; pb++) {
            if (rectsOverlap(box, placedBoxes[pb], 2)) labelHits++;
        }
        var termHits = 0;
        for (var tb = 0; tb < terminalBoxes.length; tb++) {
            if (rectsOverlap(box, terminalBoxes[tb], 1)) termHits++;
        }
        var score = labelHits * 10000 + termHits * 500 + c.penalty;
        if (score < bestScore) {
            bestScore = score;
            best = { x: box.x + pillW / 2, y: box.y + pillH / 2, box: box };
            if (labelHits === 0 && termHits === 0 && c.penalty === 0) break;
        }
    }

    placedBoxes.push(best.box);
    return best;
}

function renderWorkbenchSvg(lesson, wires, sim, ui) {
    var parts = [];
    var isAssembly = Boolean(ui && ui.labMode === 'assembly');
    var placedMap = null;
    if (isAssembly) {
        placedMap = {};
        var normalizedIds = normalizePlacedComponentIds(lesson, (ui && ui.placedComponentIds) || []);
        for (var p = 0; p < normalizedIds.length; p++) {
            placedMap[normalizedIds[p]] = true;
        }
    }
    function isCompPlaced(compId) {
        return !isAssembly || Boolean(placedMap && placedMap[compId]);
    }

    var selectedTerm = ui && ui.selectedTerminal ? ui.selectedTerminal : null;
    var selectedWireIdx = (ui && typeof ui.selectedWireIndex === 'number' && wires && wires[ui.selectedWireIndex])
        ? ui.selectedWireIndex
        : null;
    var wireFocus = (ui && ui.wireFocus && ui.wireFocus.from && ui.wireFocus.to) ? ui.wireFocus : null;
    var focusIsDirect = Boolean(
        wireFocus && wireFocus.status === 'direct' &&
        typeof wireFocus.wireIndex === 'number' && wireFocus.wireIndex >= 0 &&
        wires && wires[wireFocus.wireIndex]
    );
    // เน้นสายที่โฟกัสเฉพาะตอนปิดไฟและไม่ใช้มิเตอร์ กรณีอื่นใช้วงไกด์ เพื่อไม่ให้บังทิศทางกระแส
    var focusTraceAllowed = !sim.powerOn && !(ui && ui.meterActive) && selectedWireIdx === null;
    var focusDirectWireIdx = (focusIsDirect && focusTraceAllowed) ? wireFocus.wireIndex : null;
    var effectiveTracedIdx = selectedWireIdx !== null ? selectedWireIdx : focusDirectWireIdx;
    var tracedWire = effectiveTracedIdx !== null ? wires[effectiveTracedIdx] : null;
    var showFlow = Boolean(ui && ui.showCurrentFlow && sim.powerOn && !sim.shortCircuit);
    var flow = showFlow ? (ui.currentFlow || null) : null;
    var showNetNumbers = Boolean(ui && ui.showNetNumbers && ui.netMap);
    var netMap = showNetNumbers ? ui.netMap : null;
    var netLabelParts = [];
    var guideHighlightComps = (ui && ui.guideHighlightComps) ? ui.guideHighlightComps : null;
    var guideHighlightTerms = (ui && ui.guideHighlightTerms) ? ui.guideHighlightTerms : null;
    var meterActive = Boolean(ui && ui.meterActive);
    var meterRedTerm = meterActive && ui.meterRedTerm ? ui.meterRedTerm : null;
    var meterBlackTerm = meterActive && ui.meterBlackTerm ? ui.meterBlackTerm : null;
    var focusDimActive = Boolean(
        wireFocus && wireFocus.revealed &&
        (wireFocus.status === 'pending' || wireFocus.status === 'direct') &&
        !sim.powerOn && !meterActive && selectedWireIdx === null
    );
    var focusKeepComps = null;
    var focusKeepTerms = null;
    var focusGuideTerms = null;
    if (wireFocus) {
        focusGuideTerms = {};
        focusGuideTerms[wireFocus.from] = true;
        if (wireFocus.revealed) focusGuideTerms[wireFocus.to] = true;
        if (focusDimActive) {
            focusKeepComps = {};
            focusKeepTerms = {};
            focusKeepTerms[wireFocus.from] = true;
            focusKeepTerms[wireFocus.to] = true;
            var fta = findTerminal(lesson, wireFocus.from);
            var ftb = findTerminal(lesson, wireFocus.to);
            if (fta && fta.comp) focusKeepComps[fta.comp] = true;
            if (ftb && ftb.comp) focusKeepComps[ftb.comp] = true;
            if (selectedTerm) {
                focusKeepTerms[selectedTerm] = true;
                var fts = findTerminal(lesson, selectedTerm);
                if (fts && fts.comp) focusKeepComps[fts.comp] = true;
            }
        }
    }
    var placedLabelBoxes = [];
    var terminalAvoidBoxes = showNetNumbers
        ? (lesson.terminals || []).filter(function (t) { return isCompPlaced(t.comp); }).map(function (t) {
            return { x: t.x - 16, y: t.y - 26, w: 32, h: 42 };
        })
        : [];
    var flowDelayStyle = (ui && ui.flowAnimDelay) ? (' style="animation-delay:' + escapeHtml(ui.flowAnimDelay) + '"') : '';
    var contactFlowMap = {};
    var waitingTermMap = {};
    if (flow) {
        (flow.contactFlows || []).forEach(function (cf) { contactFlowMap[cf.id] = cf; });
        (flow.waitingNodes || []).forEach(function (wn) { waitingTermMap[wn.termId] = true; });
    }

    // สัญลักษณ์หัวลูกศรนิ่ง (ใช้เมื่อผู้ใช้เปิด prefers-reduced-motion หรือช่วยชี้ทิศ L -> โหลด)
    if (showFlow) {
        parts.push('<defs><marker id="wbFlowArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto">' +
            '<path d="M 1 1 L 9 5 L 1 9 z" class="wb-flow-arrow-head"/></marker></defs>');
    }

    // พื้นหลังแผงและรางสายไฟ (DIN Rail + Wire Duct แนวนอนและแนวตั้ง)
    parts.push('<rect x="8" y="8" width="1164" height="564" rx="12" class="wb-board" data-clear-selection="1"/>');
    var riserChannels = getVerticalRiserChannels(lesson);
    riserChannels.forEach(function (rx) {
        var ductW = (rx <= 18 || rx >= 970) ? 10 : 14;
        parts.push('<rect x="' + (rx - ductW / 2) + '" y="285" width="' + ductW + '" height="227" class="wb-duct" data-clear-selection="1"/>');
    });
    parts.push('<rect x="18" y="185" width="958" height="104" rx="6" class="wb-duct" data-clear-selection="1"/>');
    parts.push('<text x="32" y="205" class="wb-duct-label">รางเดินสายไฟควบคุม (Control Wire Duct) — คลิกขั้วต้นทาง → ปลายทางเพื่อต่อสาย · คลิกที่เส้นสายเพื่อไล่ดูต้นทาง–ปลายทาง</text>');
    parts.push('<rect x="18" y="508" width="958" height="52" rx="6" class="wb-duct" data-clear-selection="1"/>');
    parts.push('<text x="32" y="553" class="wb-duct-label">รางสายนิวทรัลและคอยล์ (Coil &amp; Neutral Duct)</text>');

    // วาดกรอบอุปกรณ์ (Components) หรือช่องว่าง (Ghost Slots) ในโหมดจัดแผงเอง
    lesson.components.forEach(function (c) {
        if (!isCompPlaced(c.id)) {
            var scx = c.x + c.w / 2;
            var scy = c.y + c.h / 2;
            var slotHint = c.w >= 130 ? 'ลากหรือคลิกวางอุปกรณ์' : 'ช่องว่าง';
            parts.push('<g class="wb-slot-empty" data-drop-slot="' + escapeHtml(c.id) + '" role="button" tabindex="0" aria-label="ช่องว่าง ' + escapeHtml(c.id) + ' (' + escapeHtml(c.label) + ')">' +
                '<rect x="' + c.x + '" y="' + c.y + '" width="' + c.w + '" height="' + c.h + '" rx="8" class="wb-slot-rect"/>' +
                '<text x="' + scx + '" y="' + (scy - 4) + '" text-anchor="middle" class="wb-slot-id">' + escapeHtml(c.id) + '</text>' +
                '<text x="' + scx + '" y="' + (scy + 14) + '" text-anchor="middle" class="wb-slot-hint">' + escapeHtml(slotHint) + '</text>' +
                '</g>');
            return;
        }

        if (c.kind === 'lamp') {
            var isLampOn = Boolean(sim.lamps && sim.lamps[c.id]);
            var lampColor = c.lampColor || 'green';
            var isLampGuided = Boolean(guideHighlightComps && guideHighlightComps[c.id]);
            var isLampDimmed = Boolean(focusDimActive && (!focusKeepComps || !focusKeepComps[c.id]));
            var lampDimCls = isLampDimmed ? ' is-focus-dimmed' : '';
            var lampBoxCls = 'wb-comp wb-lamp-box' + (isLampOn ? (' is-lamp-' + lampColor) : '') + (isLampGuided ? ' is-guide-highlight' : '') + lampDimCls;
            var cx = c.x + c.w / 2;
            var cy = c.y + 62;

            parts.push('<rect data-comp-id="' + escapeHtml(c.id) + '" x="' + c.x + '" y="' + c.y + '" width="' + c.w + '" height="' + c.h + '" rx="8" class="' + lampBoxCls + '"/>');
            parts.push('<text x="' + cx + '" y="' + (c.y + 20) + '" text-anchor="middle" class="wb-comp-title' + lampDimCls + '">' + escapeHtml(c.label) + '</text>');
            parts.push('<text x="' + cx + '" y="' + (c.y + 34) + '" text-anchor="middle" class="wb-comp-sub' + lampDimCls + '">' + escapeHtml(c.sub) + '</text>');
            if (isLampOn) {
                parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="20" class="wb-lamp-glow color-' + lampColor + lampDimCls + '"/>');
            }
            parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="16" class="wb-lamp-bezel' + lampDimCls + '"/>');
            parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="13" class="wb-lamp-lens color-' + lampColor + (isLampOn ? ' is-on' : '') + lampDimCls + '"/>');
            parts.push('<circle cx="' + (cx - 4) + '" cy="' + (cy - 4) + '" r="3.2" class="wb-lamp-spec' + lampDimCls + '"/>');
            parts.push('<text x="' + cx + '" y="' + (cy + 3.5) + '" text-anchor="middle" class="wb-lamp-state' + (isLampOn ? ' is-on' : '') + lampDimCls + '">' + (isLampOn ? 'ON' : 'OFF') + '</text>');
            return;
        }

        var isRelay = c.kind === 'relay';
        var isCoilOn = isRelay
            ? Boolean(c.sensorKey ? (sim.powerOn && ui && ui[c.sensorKey]) : (sim.coils && sim.coils[c.id]))
            : Boolean(sim.coils && sim.coils[c.id]);
        var isTrip = (c.id === 'F2' && ui.overloadTripped) ||
            (c.id === 'F3' && ui.overload2Tripped) ||
            (c.id === 'LS1' && ui.ls1Tripped) ||
            (c.id === 'LS2' && ui.ls2Tripped) ||
            (c.id === 'PS' && ui.pressureFull);
        var isCompDimmed = Boolean(focusDimActive && (!focusKeepComps || !focusKeepComps[c.id]));
        var compDimCls = isCompDimmed ? ' is-focus-dimmed' : '';
        var boxCls = 'wb-comp';
        if (isTrip) boxCls += ' is-trip';
        else if (isCoilOn) boxCls += (c.id === 'K3' || c.id === 'T1' || isRelay) ? ' is-amber' : ' is-green';
        if (guideHighlightComps && guideHighlightComps[c.id]) boxCls += ' is-guide-highlight';
        if (isCompDimmed) boxCls += ' is-focus-dimmed';

        var isBottomComp = c.kind === 'contactor' || c.kind === 'timer' || isRelay;
        var titleY = isBottomComp ? (c.y + 82) : (c.y + 24);
        var subY = isBottomComp ? (c.y + 99) : (c.y + 40);
        var subText = c.sub;
        if (c.kind === 'selector') {
            var modeNow = (ui && ui.selectorMode) ? ui.selectorMode : 'OFF';
            subText = c.sub + ' · [' + modeNow + ']';
        } else if (c.id === 'LS1') {
            subText = ui.ls1Tripped ? 'ชนสุดทาง! (เปิด)' : 'NC 1-2 ปกติ';
        } else if (c.id === 'LS2') {
            subText = ui.ls2Tripped ? 'ชนสุดทาง! (เปิด)' : 'NC 1-2 ปกติ';
        } else if (c.id === 'PS') {
            subText = ui.pressureFull ? 'แรงดันเต็ม (ตัด)' : 'ลมต่ำ (ต่อ NC)';
        }

        parts.push('<rect data-comp-id="' + escapeHtml(c.id) + '" x="' + c.x + '" y="' + c.y + '" width="' + c.w + '" height="' + c.h + '" rx="8" class="' + boxCls + '"/>');
        parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + titleY + '" text-anchor="middle" class="wb-comp-title' + compDimCls + '">' + escapeHtml(c.label) + '</text>');
        parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + subY + '" text-anchor="middle" class="wb-comp-sub' + compDimCls + '">' + escapeHtml(subText) + '</text>');

        // ป้ายสถานะคอยล์ตรงกลาง Contactor / Relay / Timer
        if (isBottomComp) {
            var pillText = isCoilOn ? 'ENERGIZED (ON)' : 'DE-ENERGIZED (OFF)';
            var pillCls = isCoilOn ? ((c.id === 'K3' || c.id === 'T1' || isRelay) ? 'wb-pill-amber' : 'wb-pill-green') : 'wb-pill-off';
            parts.push('<rect x="' + (c.x + 16) + '" y="' + (c.y + 110) + '" width="' + (c.w - 32) + '" height="26" rx="6" class="' + pillCls + compDimCls + '"/>');
            parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + (c.y + 127) + '" text-anchor="middle" class="wb-pill-text' + compDimCls + '">' + pillText + '</text>');
            if (isRelay && c.sensorKey) {
                parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + (c.y + 162) + '" text-anchor="middle" class="wb-comp-sub' + compDimCls + '">คอยล์ 24VAC (ต่อผ่านหม้อแปลงแล้ว)</text>');
            }
        }
    });

    // วาดสัญลักษณ์หน้าสัมผัสภายในของอุปกรณ์ (Internal Contacts พร้อมขาตั้งและจุดสัมผัสชัดเจน)
    lesson.contacts.forEach(function (ct) {
        var t1 = findTerminal(lesson, ct.from);
        var t2 = findTerminal(lesson, ct.to);
        if (!t1 || !t2) return;
        if (!isCompPlaced(t1.comp) || !isCompPlaced(t2.comp)) return;
        var leftT = t1.x <= t2.x ? t1 : t2;
        var rightT = t1.x <= t2.x ? t2 : t1;
        var closed = isContactClosed(ct, {
            overloadTripped: ui.overloadTripped,
            overload2Tripped: ui.overload2Tripped,
            stopPressed: ui.stopPressed,
            stop2Pressed: ui.stop2Pressed,
            startPressed: ui.startPressed,
            start2Pressed: ui.start2Pressed,
            revPressed: ui.revPressed,
            jogPressed: ui.jogPressed,
            selectorMode: ui.selectorMode,
            ls1Tripped: ui.ls1Tripped,
            ls2Tripped: ui.ls2Tripped,
            pressureFull: ui.pressureFull,
            flowActive: ui.flowActive,
            tankLow: ui.tankLow,
            t1TimedOut: ui.t1TimedOut,
            t2TimedOut: ui.t2TimedOut
        }, sim.coils || {});
        var isTop = leftT.y < 200;
        var stemY = isTop ? (leftT.y - 22) : (leftT.y + 8);
        var cy = isTop ? (leftT.y - 33) : (leftT.y + 22);
        var x1 = leftT.x + 7;
        var x2 = rightT.x - 7;
        var lineCls = 'wb-contact' + (closed ? ' is-closed' : ' is-open');
        var isNcType = ct.type.indexOf('_nc') !== -1;
        var isContactDimmed = Boolean(focusDimActive && (!focusKeepComps || (!focusKeepComps[t1.comp] && !focusKeepComps[t2.comp])));
        var ctDimCls = isContactDimmed ? ' is-focus-dimmed' : '';

        // ขาตั้งเชื่อมจากขั้วต่อแต่ละฝั่งไปยังชุดหน้าสัมผัส
        parts.push('<line x1="' + leftT.x + '" y1="' + stemY + '" x2="' + leftT.x + '" y2="' + cy + '" class="wb-contact-stem' + ctDimCls + '"/>');
        parts.push('<line x1="' + rightT.x + '" y1="' + stemY + '" x2="' + rightT.x + '" y2="' + cy + '" class="wb-contact-stem' + ctDimCls + '"/>');
        parts.push('<circle cx="' + x1 + '" cy="' + cy + '" r="2.2" class="wb-contact-dot' + ctDimCls + '"/>');
        parts.push('<circle cx="' + x2 + '" cy="' + cy + '" r="2.2" class="wb-contact-dot' + ctDimCls + '"/>');

        if (closed) {
            // ถ้าเป็นคอนแทค NC ที่ปิดอยู่ วาดขีดตั้งเล็กๆ ด้านขวาให้รู้ว่าเป็นหน้าสัมผัส NC
            if (isNcType) {
                parts.push('<line x1="' + x2 + '" y1="' + (cy - 5) + '" x2="' + x2 + '" y2="' + (cy + 5) + '" class="wb-contact-stem' + ctDimCls + '"/>');
            }
            parts.push('<line x1="' + x1 + '" y1="' + cy + '" x2="' + x2 + '" y2="' + cy + '" class="' + lineCls + ctDimCls + '"/>');
            var cf = contactFlowMap[ct.id];
            if (showFlow && cf && cf.active) {
                var fromLeft = cf.from === leftT.id;
                var fx1 = fromLeft ? leftT.x : rightT.x;
                var fx2 = fromLeft ? rightT.x : leftT.x;
                var cFlowD = 'M ' + fx1 + ' ' + stemY + ' L ' + fx1 + ' ' + cy + ' L ' + fx2 + ' ' + cy + ' L ' + fx2 + ' ' + stemY;
                parts.push('<path d="' + cFlowD + '" class="wb-contact-flow"' + flowDelayStyle + '/>');
            }
        } else {
            parts.push('<line x1="' + x1 + '" y1="' + cy + '" x2="' + (x2 - 3) + '" y2="' + (cy - 10) + '" class="' + lineCls + ctDimCls + '"/>');
        }
    });

    // วาดสายไฟที่นักเรียนต่อไว้ทั้งหมด (วาดสายที่กำลังไล่ไว้บนสุดเพื่อให้เห็นเส้นทางชัดเจน)
    var wireEntries = (wires || []).map(function (w, idx) {
        return { wire: w, idx: idx };
    });
    if (effectiveTracedIdx !== null) {
        wireEntries.sort(function (a, b) {
            if (a.idx === effectiveTracedIdx) return 1;
            if (b.idx === effectiveTracedIdx) return -1;
            return a.idx - b.idx;
        });
    }

    wireEntries.forEach(function (entry) {
        var w = entry.wire;
        var idx = entry.idx;
        var a = findTerminal(lesson, w.from);
        var b = findTerminal(lesson, w.to);
        if (!a || !b) return;
        if (!isCompPlaced(a.comp) || !isCompPlaced(b.comp)) return;
        var d = buildWirePath(a, b, idx, lesson);
        var isTraced = effectiveTracedIdx === idx;
        var isDimmed = selectedWireIdx !== null && !isTraced;
        var isFocusWireDimmed = Boolean(focusDimActive && !isTraced);
        var isLive = Boolean(sim.powerOn && (sim.liveNodes[w.from] || sim.liveNodes[w.to]));
        var isNeutral = Boolean(
            (sim.powerOn && !isLive && (sim.neutralNodes[w.from] || sim.neutralNodes[w.to])) ||
            (sim.powerOn && !isLive && w.color === 'neutral')
        );
        var isHiddenOnRun = Boolean(sim.powerOn && !isLive && !isNeutral && !isTraced);
        var wf = (flow && flow.wireFlows && flow.wireFlows[idx]) ? flow.wireFlows[idx] : null;
        var hasFlow = Boolean(showFlow && wf && wf.active && !isTraced);
        var cls = 'wb-wire';
        if (sim.shortCircuit && isLive) cls += ' is-short';
        else if (isLive) cls += ' is-live';
        else if (isNeutral) cls += ' is-neutral';
        else if (w.color === 'neutral') cls += ' color-neutral';
        else cls += ' color-live';
        if (isTraced) cls += ' is-traced';
        if (isDimmed) cls += ' is-dimmed';
        if (isHiddenOnRun) cls += showFlow ? ' is-dimmed-run' : ' is-inactive-run';

        var flowOverlay = '';
        if (hasFlow) {
            var flowD = wf.direction === -1 ? buildWirePath(b, a, idx, lesson) : d;
            flowOverlay = '<path d="' + flowD + '" class="wb-wire-flow" marker-mid="url(#wbFlowArrow)"' + flowDelayStyle + '/>';
        }

        // เส้นคลิกกว้าง (hit area) + เส้นแสงรอง (เมื่อเลือกไล่สาย) + เส้นสายไฟจริง + แอนิเมชันทิศทางกระแส
        parts.push('<g class="wb-wire-group' + (isTraced ? ' is-traced' : '') + (isFocusWireDimmed ? ' is-focus-dimmed' : '') + (isHiddenOnRun ? (showFlow ? ' is-dimmed-run' : ' is-inactive-run') : '') + '" data-select-wire="' + idx + '">' +
            '<path d="' + d + '" class="wb-wire-hit"/>' +
            (isTraced ? '<path d="' + d + '" class="wb-wire-halo"/>' : '') +
            '<path d="' + d + '" class="' + cls + '"/>' +
            flowOverlay +
            '<title>คลิกเพื่อไล่สาย ' + escapeHtml(w.from) + ' ↔ ' + escapeHtml(w.to) + '</title>' +
            '</g>');

        if (showNetNumbers) {
            var netNum = getWireNetNumber(w, netMap);
            var isUnknownNet = netNum === '?';
            var pillW = Math.max(20, String(netNum).length * 8 + 10);
            var pillH = 16;
            var lpos = placeWireLabel(getWirePoints(a, b, idx, lesson), pillW, pillH, placedLabelBoxes, terminalAvoidBoxes);
            var labelCls = 'wb-net-label' + (isTraced ? ' is-traced' : '') + (isDimmed ? ' is-dimmed' : '') + (isFocusWireDimmed ? ' is-focus-dimmed' : '') + (isHiddenOnRun ? (showFlow ? ' is-dimmed-run' : ' is-inactive-run') : '');
            var badgeCls = 'wb-net-badge' + (isUnknownNet ? ' is-unknown' : '') + (isTraced ? ' is-traced' : '');
            netLabelParts.push(
                '<g class="' + labelCls + '" data-select-wire="' + idx + '" data-net-wire="' + idx + '" data-net-num="' + escapeHtml(netNum) + '">' +
                    '<rect x="' + (lpos.x - pillW / 2) + '" y="' + (lpos.y - pillH / 2) + '" width="' + pillW + '" height="' + pillH + '" rx="8" class="' + badgeCls + '"/>' +
                    '<text x="' + lpos.x + '" y="' + (lpos.y + 3.5) + '" text-anchor="middle" class="wb-net-text' + (isUnknownNet ? ' is-unknown' : '') + '" pointer-events="none">' + escapeHtml(netNum) + '</text>' +
                    '<title>สาย #' + escapeHtml(String(idx + 1)) + ' (' + escapeHtml(netNum) + '): ' + escapeHtml(w.from) + ' ↔ ' + escapeHtml(w.to) + '</title>' +
                '</g>'
            );
        }
    });

    if (showNetNumbers && netLabelParts.length > 0) {
        parts.push('<g class="wb-net-labels">' + netLabelParts.join('') + '</g>');
    }

    // วาดขั้วต่อสายไฟ (Terminals) ให้คลิกง่าย
    lesson.terminals.forEach(function (t) {
        if (!isCompPlaced(t.comp)) return;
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

        var isWaiting = Boolean(showFlow && waitingTermMap[t.id]);
        var isGuideTerm = Boolean(
            (guideHighlightTerms && guideHighlightTerms[t.id]) ||
            (focusGuideTerms && focusGuideTerms[t.id] && !isTraceEnd)
        );
        var isTermDimmed = Boolean(focusDimActive && (!focusKeepTerms || !focusKeepTerms[t.id]));
        var isMeterRed = meterActive && meterRedTerm === t.id;
        var isMeterBlack = meterActive && meterBlackTerm === t.id;
        var hasMeterOnTerm = isMeterRed || isMeterBlack;
        var meterRingHtml = isMeterRed
            ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="9" class="wb-pin-meter-ring is-red" pointer-events="none"/>' +
              '<g class="wb-meter-tag is-red" pointer-events="none">' +
                  '<rect x="' + (t.x + 8) + '" y="' + (t.y - 10) + '" width="13" height="13" rx="3" class="wb-meter-tag-bg"/>' +
                  '<text x="' + (t.x + 14.5) + '" y="' + (t.y + 0.2) + '" text-anchor="middle" class="wb-meter-tag-text">R</text>' +
              '</g>'
            : (isMeterBlack
                ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="9" class="wb-pin-meter-ring is-black" pointer-events="none"/>' +
                  '<g class="wb-meter-tag is-black" pointer-events="none">' +
                      '<rect x="' + (t.x + 8) + '" y="' + (t.y - 10) + '" width="13" height="13" rx="3" class="wb-meter-tag-bg"/>' +
                      '<text x="' + (t.x + 14.5) + '" y="' + (t.y + 0.2) + '" text-anchor="middle" class="wb-meter-tag-text">B</text>' +
                  '</g>'
                : '');
        var labelY = t.y - 13;
        parts.push('<g class="wb-term' + (isTermDimmed ? ' is-focus-dimmed' : '') + '" data-term="' + escapeHtml(t.id) + '" role="button" tabindex="0" aria-label="ขั้วต่อ ' + escapeHtml(t.id) + (isMeterRed ? ' (สายแดง R)' : (isMeterBlack ? ' (สายดำ B)' : '')) + '">' +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="15" class="wb-pin-hit"/>' +
            (isGuideTerm && !hasMeterOnTerm ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="9" class="wb-pin-guide-ring" pointer-events="none"/>' : '') +
            (isWaiting ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="12" class="wb-pin-wait-ring"' + flowDelayStyle + '/>' : '') +
            (isSelected ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="13" class="wb-pin-ring"/>' : '') +
            (isTraceEnd ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="14" class="wb-pin-trace-ring"/>' : '') +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="7" class="' + pinCls + '"/>' +
            meterRingHtml +
            '<text x="' + t.x + '" y="' + labelY + '" text-anchor="middle" class="wb-term-label' + (isTraceEnd ? ' is-traced' : '') + '">' + escapeHtml(t.label) + '</text>' +
            (isWaiting ? '<title>ไฟรออยู่ที่ขั้วนี้ (ติดหน้าสัมผัสเปิด)</title>' : '') +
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
    } else if (sim.motorMode === 'COMP_RUN') {
        motorCls += ' is-green';
        rotorCls += ' spin-fast';
        motorStatus = 'COMPRESSOR RUN';
        motorSub = (ui && ui.selectorMode === 'AUTO') ? 'อัดลมอัตโนมัติ (AUTO · ลมต่ำ)' : 'อัดลมด้วยมือ (MAN)';
    } else if (sim.motorMode === 'STAR') {
        motorCls += ' is-amber';
        rotorCls += ' spin-slow';
        motorStatus = 'STAR (Y) START';
        motorSub = 'สตาร์ทลดกระแส 1/3';
    } else if (sim.motorMode === 'JOG') {
        motorCls += ' is-amber';
        rotorCls += ' spin-slow';
        motorStatus = 'JOGGING';
        motorSub = 'หมุนชั่วคราว (ปล่อยหยุด)';
    } else if (sim.motorMode === 'SEQ_M1') {
        motorCls += ' is-amber';
        rotorCls += ' spin-slow';
        motorStatus = 'M1 RUN · WAIT M2';
        motorSub = 'สายพาน 1 เดิน · รอ Timer T1';
    } else if (sim.motorMode === 'SEQ_BOTH') {
        motorCls += ' is-green';
        rotorCls += ' spin-fast';
        motorStatus = 'M1 + M2 RUNNING';
        motorSub = 'สายพานทั้ง 2 ตัวทำงานครบ';
    } else if (sim.motorMode === 'SEQ_STOP_WAIT') {
        motorCls += ' is-amber';
        rotorCls += ' spin-slow';
        motorStatus = 'M2 STOP · M1 WAIT';
        motorSub = 'กำลังรอ Timer T1 เพื่อหยุด M1';
    } else if (sim.motorMode === 'SEQ_M2_ONLY') {
        motorCls += ' is-amber';
        rotorCls += ' spin-slow';
        motorStatus = 'M2 ONLY';
        motorSub = 'M2 ทำงาน · M1 ยังไม่เริ่ม';
    } else if (sim.motorMode === 'PUMP1_RUN') {
        motorCls += ' is-green';
        rotorCls += ' spin-fast';
        motorStatus = 'PUMP 1 RUNNING';
        motorSub = ui && ui.overload2Tripped ? 'สำรองแทน P2 (F3 ทริป!)' : 'ปั๊มน้ำตัวที่ 1 กำลังสูบ';
    } else if (sim.motorMode === 'PUMP2_RUN') {
        motorCls += ' is-cyan';
        rotorCls += ' spin-fast';
        motorStatus = 'PUMP 2 RUNNING';
        motorSub = ui && ui.overloadTripped ? 'สำรองแทน P1 (F2 ทริป!)' : 'ปั๊มน้ำตัวที่ 2 กำลังสูบ';
    } else if (sim.motorMode === 'BRAKING') {
        motorCls += ' is-amber';
        rotorCls += ' spin-rev';
        motorStatus = 'BRAKING (K2)';
        motorSub = 'กำลังเบรกมอเตอร์ · รอ Timer T1 ตัด';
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
