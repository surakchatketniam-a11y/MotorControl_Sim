// ==============================================================
// MotorControl_Sim - UI: Realistic 2-Side Control Cabinet Renderer (Phase 1)
// แสดงตู้คอนโทรลเสมือนจริง 2 ฝั่ง: แผ่นเพลตด้านในตู้ (DIN Rail 3 แถว) + ด้านหลังฝาตู้
// ใช้รหัสขั้วต่อและตัวจำลองวงจรชุดเดียวกับแผงมาตรฐาน 100%
// ==============================================================

function roundedPolylinePath(pts, radius) {
    if (!pts || pts.length === 0) return '';
    if (pts.length === 1) return 'M ' + pts[0].x + ' ' + pts[0].y;
    var rMax = typeof radius === 'number' ? radius : 9;
    // กรองจุดซ้ำติดกัน
    var clean = [pts[0]];
    for (var i = 1; i < pts.length; i++) {
        var prev = clean[clean.length - 1];
        if (Math.abs(pts[i].x - prev.x) > 0.5 || Math.abs(pts[i].y - prev.y) > 0.5) {
            clean.push(pts[i]);
        }
    }
    if (clean.length < 2) return 'M ' + clean[0].x + ' ' + clean[0].y;
    if (clean.length === 2) {
        return 'M ' + clean[0].x + ' ' + clean[0].y + ' L ' + clean[1].x + ' ' + clean[1].y;
    }

    var d = ['M ' + clean[0].x + ' ' + clean[0].y];
    for (var j = 1; j < clean.length - 1; j++) {
        var p0 = clean[j - 1];
        var p1 = clean[j];
        var p2 = clean[j + 1];
        var dx1 = p1.x - p0.x;
        var dy1 = p1.y - p0.y;
        var dx2 = p2.x - p1.x;
        var dy2 = p2.y - p1.y;
        var len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
        var len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
        if (len1 < 1 || len2 < 1) {
            d.push('L ' + p1.x + ' ' + p1.y);
            continue;
        }
        var r = Math.min(rMax, len1 * 0.45, len2 * 0.45);
        var ax = Math.round((p1.x - (dx1 / len1) * r) * 10) / 10;
        var ay = Math.round((p1.y - (dy1 / len1) * r) * 10) / 10;
        var bx = Math.round((p1.x + (dx2 / len2) * r) * 10) / 10;
        var by = Math.round((p1.y + (dy2 / len2) * r) * 10) / 10;
        d.push('L ' + ax + ' ' + ay);
        d.push('Q ' + p1.x + ' ' + p1.y + ' ' + bx + ' ' + by);
    }
    var last = clean[clean.length - 1];
    d.push('L ' + last.x + ' ' + last.y);
    return d.join(' ');
}

function buildCabinetLayout(lesson) {
    var comps = [];
    var terminals = [];
    var termById = {};
    var powerTerminals = [];
    var powerTermById = {};
    var powerSchema = getPowerSchemaForLesson(lesson);

    function addComp(orig, box, side) {
        var entry = Object.assign({}, orig, {
            cx: box.x,
            cy: box.y,
            cw: box.w,
            ch: box.h,
            side: side
        });
        comps.push(entry);
        return entry;
    }

    function addTerm(orig, x, y, side, zone) {
        var t = Object.assign({}, orig, {
            x: Math.round(x),
            y: Math.round(y),
            side: side,
            zone: zone
        });
        terminals.push(t);
        termById[t.id] = t;
    }

    function addPowerTerm(orig, x, y, zone) {
        var t = Object.assign({}, orig, {
            x: Math.round(x),
            y: Math.round(y),
            side: 'backplate',
            zone: zone,
            isPower: true
        });
        powerTerminals.push(t);
        powerTermById[t.id] = t;
    }

    var byKind = { power: [], overload: [], mid: [], lamps: [], doorCtrl: [] };
    (lesson.components || []).forEach(function (c) {
        if (c.kind === 'power') byKind.power.push(c);
        else if (c.kind === 'overload') byKind.overload.push(c);
        else if (c.kind === 'contactor' || c.kind === 'timer' || c.kind === 'relay') byKind.mid.push(c);
        else if (c.kind === 'lamp') byKind.lamps.push(c);
        else byKind.doorCtrl.push(c);
    });

    function origTermsOf(compId) {
        return (lesson.terminals || []).filter(function (t) { return t.comp === compId; });
    }
    function powerTermsOf(compId, pos) {
        return powerSchema.terminals.filter(function (t) {
            return t.comp === compId && (!pos || t.pos === pos);
        });
    }

    // 1. รางบนแผ่นเพลต: PWR (MCCB 3P+220V) — โล่งสะอาดเหมือนตู้จริง (Overload F2 ย้ายไปเสียบใต้ K1)
    if (byKind.power.length > 0) {
        var pwr = byKind.power[0];
        var pBox = { x: 46, y: 66, w: 118, h: 124 };
        addComp(pwr, pBox, 'backplate');
        // ขั้วควบคุม L, N อยู่ด้านบนของ MCCB
        var pTerms = origTermsOf(pwr.id);
        for (var pi = 0; pi < pTerms.length; pi++) {
            addTerm(pTerms[pi], pBox.x + 34 + pi * 50, pBox.y + 14, 'backplate', 'top');
        }
        // ขั้วกำลัง 3 เฟส P_L1, P_L2, P_L3 อยู่แถบล่างของ MCCB
        var mccbPower = powerTermsOf('PWR');
        for (var mp = 0; mp < mccbPower.length; mp++) {
            addPowerTerm(mccbPower[mp], pBox.x + 24 + mp * 35, pBox.y + pBox.h - 14, 'pwr-top');
        }
    }

    // 2. รางกลางแผ่นเพลต: Contactor (K1-K3 พร้อมคอนแทคช่วยด้านข้าง เข้าบน-ออกล่าง), Relay (R1-R2), Timer (T1)
    var midCount = byKind.mid.length;
    var k1Layout = null;
    if (midCount > 0) {
        var areaLeft = 36;
        var areaWidth = 594;
        var gap = midCount >= 4 ? 10 : 16;
        var maxW = midCount === 1 ? 248 : (midCount === 2 ? 282 : (midCount === 3 ? 186 : 141));
        var itemW = Math.min(maxW, Math.floor((areaWidth - gap * (midCount - 1)) / midCount));
        var totalW = itemW * midCount + gap * (midCount - 1);
        var startX = areaLeft + Math.floor((areaWidth - totalW) / 2);

        for (var mi = 0; mi < midCount; mi++) {
            var mc = byKind.mid[mi];
            var isContactor = mc.kind === 'contactor';
            var mTerms = origTermsOf(mc.id);
            var auxTerms = [];
            var coilTerms = [];
            for (var ti = 0; ti < mTerms.length; ti++) {
                var mt = mTerms[ti];
                if (/_(A1|A2)$/.test(mt.id) || mt.y > 400) coilTerms.push(mt);
                else auxTerms.push(mt);
            }

            // แบ่งความกว้างตัวหลัก (Power L1-L3 + Coil A1/A2) กับแถบคอนแทคช่วยด้านข้าง (Side Aux Block)
            var auxPairCount = Math.ceil(auxTerms.length / 2);
            var auxW = isContactor && auxPairCount > 0
                ? Math.min(Math.floor(itemW * 0.44), Math.max(36, auxPairCount * 24))
                : 0;
            var mainW = itemW - auxW;

            var mBox = { x: startX + mi * (itemW + gap), y: 292, w: itemW, h: 158 };
            var compEntry = addComp(mc, mBox, 'backplate');
            compEntry.mainW = mainW;
            compEntry.auxW = auxW;

            if (isContactor) {
                var kTopP = powerTermsOf(mc.id, 'top');
                var kBotP = powerTermsOf(mc.id, 'bot');
                var pSpan = Math.max(36, mainW - 44);
                var pStep = Math.floor(pSpan / 2);
                var pStartX = mBox.x + 14;
                var pXs = [];
                for (var kt = 0; kt < kTopP.length; kt++) {
                    var px = pStartX + kt * pStep;
                    pXs.push(px);
                    addPowerTerm(kTopP[kt], px, mBox.y + 14, 'pwr-mid-top');
                }
                for (var kb = 0; kb < kBotP.length; kb++) {
                    addPowerTerm(kBotP[kb], pStartX + kb * pStep, mBox.y + mBox.h - 14, 'pwr-mid-bot');
                }
                if (mc.id === 'K1') {
                    k1Layout = { box: mBox, mainW: mainW, pXs: pXs };
                }

                // คอยล์ A1 (บนขวาของตัวหลัก) และ A2 (ล่างขวาของตัวหลัก) — เข้าบน-ออกล่าง
                var coilX = mBox.x + mainW - 14;
                if (coilTerms.length >= 1) addTerm(coilTerms[0], coilX, mBox.y + 14, 'backplate', 'mid-top');
                if (coilTerms.length >= 2) addTerm(coilTerms[1], coilX, mBox.y + mBox.h - 14, 'backplate', 'mid-bot');

                // คอนแทคช่วยด้านข้าง (Side Aux Block): จับคู่ เข้าบน (13,21,31,43) -> ออกล่าง (14,22,32,44)
                if (auxTerms.length > 0 && auxW > 0) {
                    var auxLeft = mBox.x + mainW;
                    var pairStep = auxW / auxPairCount;
                    for (var ap = 0; ap < auxPairCount; ap++) {
                        var ax = auxLeft + pairStep * (ap + 0.5);
                        var topAux = auxTerms[ap * 2];
                        var botAux = auxTerms[ap * 2 + 1];
                        if (topAux) addTerm(topAux, ax, mBox.y + 14, 'backplate', 'mid-top');
                        if (botAux) addTerm(botAux, ax, mBox.y + mBox.h - 14, 'backplate', 'mid-bot');
                    }
                }
            } else {
                // Relay (R1, R2) & Timer (T1): ขั้วคอนแทคบน + ขั้วคอยล์ล่าง
                var topPad = auxTerms.length >= 4 ? 14 : 20;
                var topStep = auxTerms.length > 1 ? (mBox.w - topPad * 2) / (auxTerms.length - 1) : 0;
                for (var tti = 0; tti < auxTerms.length; tti++) {
                    var tx = auxTerms.length === 1 ? (mBox.x + mBox.w / 2) : (mBox.x + topPad + tti * topStep);
                    addTerm(auxTerms[tti], tx, mBox.y + 18, 'backplate', 'mid-top');
                }
                var botPad = Math.min(40, Math.floor(mBox.w * 0.26));
                var botStep = coilTerms.length > 1 ? (mBox.w - botPad * 2) / (coilTerms.length - 1) : 0;
                for (var bti = 0; bti < coilTerms.length; bti++) {
                    var bx = coilTerms.length === 1 ? (mBox.x + mBox.w / 2) : (mBox.x + botPad + bti * botStep);
                    addTerm(coilTerms[bti], bx, mBox.y + mBox.h - 16, 'backplate', 'mid-bot');
                }
            }
        }
    }

    // 2.2 Overload Relay (F2, และ F3 หากมี 2 ตัว) เสียบพ่วงติดใต้ K1 / ถัดไปทางขวา
    for (var oi = 0; oi < byKind.overload.length; oi++) {
        var ol = byKind.overload[oi];
        var olX = oi === 0
            ? (k1Layout ? k1Layout.box.x : 46)
            : ((k1Layout ? k1Layout.box.x + Math.max(k1Layout.box.w, 168) : 234) + 18);
        var olW = oi === 0 && k1Layout ? Math.max(k1Layout.box.w, 168) : 168;
        var olBox = { x: olX, y: 472, w: olW, h: 102 };
        addComp(ol, olBox, 'backplate');

        if (oi === 0) {
            var olTopP = powerTermsOf('F2', 'top');
            var olBotP = powerTermsOf('F2', 'bot');
            for (var op = 0; op < olTopP.length; op++) {
                var opx = (k1Layout && k1Layout.pXs[op]) ? k1Layout.pXs[op] : (olBox.x + 20 + op * 28);
                addPowerTerm(olTopP[op], opx, olBox.y + 12, 'pwr-ol-top');
                if (olBotP[op]) {
                    addPowerTerm(olBotP[op], opx, olBox.y + olBox.h - 12, 'pwr-ol-bot');
                }
            }
        }

        // ขั้วช่วยควบคุม (95, 97 เข้าบนขวา / 96, 98 ออกล่างขวา)
        var olTerms = origTermsOf(ol.id);
        var olAuxLeft = olBox.x + olBox.w - 52;
        if (olTerms.length === 2) {
            addTerm(olTerms[0], olAuxLeft + 17, olBox.y + 12, 'backplate', 'mid-bot');
            addTerm(olTerms[1], olAuxLeft + 17, olBox.y + olBox.h - 12, 'backplate', 'mid-bot');
        } else {
            if (olTerms[0]) addTerm(olTerms[0], olAuxLeft, olBox.y + 12, 'backplate', 'mid-bot');      // 95
            if (olTerms[1]) addTerm(olTerms[1], olAuxLeft, olBox.y + olBox.h - 12, 'backplate', 'mid-bot'); // 96
            if (olTerms[2]) addTerm(olTerms[2], olAuxLeft + 34, olBox.y + 12, 'backplate', 'mid-bot'); // 97
            if (olTerms[3]) addTerm(olTerms[3], olAuxLeft + 34, olBox.y + olBox.h - 12, 'backplate', 'mid-bot'); // 98
        }
    }

    // 2.5 Terminal Block รางล่าง (ขั้วมอเตอร์ 3 เฟส TB_U..W หรือ TB_U1..W2)
    var tbTerms = powerSchema.motorTerminals;
    var tbStartX = tbTerms.length > 3 ? 178 : 230;
    var tbStep = tbTerms.length > 3 ? 52 : 84;
    for (var tbi = 0; tbi < tbTerms.length; tbi++) {
        addPowerTerm(tbTerms[tbi], tbStartX + tbi * tbStep, 712, 'pwr-tb');
    }

    // 3. ฝั่งขวา (ด้านหลังฝาตู้): หลอดไฟสัญญาณ (H1-H4)
    var lampCount = byKind.lamps.length;
    if (lampCount > 0) {
        var lAreaLeft = 716;
        var lAreaWidth = 480;
        var lGap = 16;
        var lW = Math.min(108, Math.floor((lAreaWidth - lGap * (lampCount - 1)) / lampCount));
        var lTotal = lW * lampCount + lGap * (lampCount - 1);
        var lStartX = lAreaLeft + Math.floor((lAreaWidth - lTotal) / 2);

        for (var li = 0; li < lampCount; li++) {
            var lc = byKind.lamps[li];
            var lBox = { x: lStartX + li * (lW + lGap), y: 78, w: lW, h: 124 };
            addComp(lc, lBox, 'door');
            var lTerms = origTermsOf(lc.id);
            for (var lti = 0; lti < lTerms.length; lti++) {
                var lx = lBox.x + lBox.w * (lti === 0 ? 0.3 : 0.7);
                addTerm(lTerms[lti], lx, lBox.y + lBox.h - 14, 'door', 'door-top');
            }
        }
    }

    // 4. ฝั่งขวา (ด้านหลังฝาตู้): ปุ่มกด (S1, S2, S3) และ Selector Switch (SE)
    var ctrlCount = byKind.doorCtrl.length;
    if (ctrlCount > 0) {
        var cAreaLeft = 716;
        var cAreaWidth = 480;
        var cGap = 16;
        var cW = Math.min(132, Math.floor((cAreaWidth - cGap * (ctrlCount - 1)) / ctrlCount));
        var cTotal = cW * ctrlCount + cGap * (ctrlCount - 1);
        var cStartX = cAreaLeft + Math.floor((cAreaWidth - cTotal) / 2);

        for (var ci = 0; ci < ctrlCount; ci++) {
            var cc = byKind.doorCtrl[ci];
            var cBox = { x: cStartX + ci * (cW + cGap), y: 342, w: cW, h: 128 };
            addComp(cc, cBox, 'door');
            var cTerms = origTermsOf(cc.id);
            if (cTerms.length === 2 && cc.kind !== 'selector') {
                // ปุ่มกดจริง: เข้าบน (1 / 3) -> ออกล่าง (2 / 4) เหมือนคอนแทคบล็อกในภาพ
                addTerm(cTerms[0], cBox.x + cBox.w / 2, cBox.y + 42, 'door', 'door-top');
                addTerm(cTerms[1], cBox.x + cBox.w / 2, cBox.y + cBox.h - 14, 'door', 'door-mid');
            } else if (cTerms.length === 4 && cc.kind === 'jog') {
                // ปุ่ม JOG Double-Pole: คู่ NC (1 บน -> 2 ล่าง) และคู่ NO (3 บน -> 4 ล่าง)
                addTerm(cTerms[0], cBox.x + cBox.w * 0.3, cBox.y + 42, 'door', 'door-top');
                addTerm(cTerms[1], cBox.x + cBox.w * 0.3, cBox.y + cBox.h - 14, 'door', 'door-mid');
                addTerm(cTerms[2], cBox.x + cBox.w * 0.7, cBox.y + 42, 'door', 'door-top');
                addTerm(cTerms[3], cBox.x + cBox.w * 0.7, cBox.y + cBox.h - 14, 'door', 'door-mid');
            } else {
                var cPad = cTerms.length >= 3 ? 20 : 28;
                var cStep = cTerms.length > 1 ? (cBox.w - cPad * 2) / (cTerms.length - 1) : 0;
                for (var cti = 0; cti < cTerms.length; cti++) {
                    var cx = cTerms.length === 1 ? (cBox.x + cBox.w / 2) : (cBox.x + cPad + cti * cStep);
                    addTerm(cTerms[cti], cx, cBox.y + cBox.h - 14, 'door', 'door-mid');
                }
            }
        }
    }

    return {
        components: comps,
        terminals: terminals,
        termById: termById,
        powerTerminals: powerTerminals,
        powerTermById: powerTermById
    };
}

function buildCabinetPowerWirePath(a, b, idx) {
    var lane = idx % 6;
    var upperLaneY = 208 + lane * 10;
    var lowerLaneY = 602 + lane * 10;
    var topOverY = 46 + (idx % 3) * 6;
    var leftBusX = 24 + (idx % 3) * 5;

    // เชื่อมขั้วบนด้วยกัน (เช่น K3_L1-L2-L3 Star Point หรือ K1_L1 -> K2_L1)
    if (a.zone === 'pwr-mid-top' && b.zone === 'pwr-mid-top') {
        var midTopY = 296 - (idx % 4) * 9;
        return roundedPolylinePath([
            { x: a.x, y: a.y },
            { x: a.x, y: midTopY },
            { x: b.x, y: midTopY },
            { x: b.x, y: b.y }
        ], 7);
    }

    // MCCB (ล่าง) -> Contactor (บน)
    if ((a.zone === 'pwr-top' && b.zone === 'pwr-mid-top') || (b.zone === 'pwr-top' && a.zone === 'pwr-mid-top')) {
        return roundedPolylinePath([
            { x: a.x, y: a.y },
            { x: a.x, y: upperLaneY },
            { x: b.x, y: upperLaneY },
            { x: b.x, y: b.y }
        ], 8);
    }

    // Contactor (ล่าง) หรือ Overload (ล่าง) -> Terminal Block (ล่าง)
    if ((a.zone === 'pwr-mid-bot' && b.zone === 'pwr-tb') || (b.zone === 'pwr-mid-bot' && a.zone === 'pwr-tb')) {
        return roundedPolylinePath([
            { x: a.x, y: a.y },
            { x: a.x, y: lowerLaneY },
            { x: b.x, y: lowerLaneY },
            { x: b.x, y: b.y }
        ], 8);
    }

    // Contactor (ล่าง) -> Overload (บน) ที่เสียบต่อใต้ K1 โดยตรง!
    if ((a.zone === 'pwr-mid-bot' && b.zone === 'pwr-ol-top') || (b.zone === 'pwr-mid-bot' && a.zone === 'pwr-ol-top')) {
        var cEnd = a.zone === 'pwr-mid-bot' ? a : b;
        var fEnd = a.zone === 'pwr-mid-bot' ? b : a;
        if (Math.abs(cEnd.x - fEnd.x) <= 4) {
            return 'M ' + cEnd.x + ' ' + cEnd.y + ' L ' + fEnd.x + ' ' + fEnd.y;
        }
        var midGapY = 454 + (idx % 3) * 4;
        return roundedPolylinePath([
            { x: cEnd.x, y: cEnd.y },
            { x: cEnd.x, y: midGapY },
            { x: fEnd.x, y: midGapY },
            { x: fEnd.x, y: fEnd.y }
        ], 6);
    }

    // Overload (ล่าง) -> Terminal Block (ล่าง) วิ่งตรงลงรางล่างเข้า Terminal Block!
    if ((a.zone === 'pwr-ol-bot' && b.zone === 'pwr-tb') || (b.zone === 'pwr-ol-bot' && a.zone === 'pwr-tb')) {
        var olEnd = a.zone === 'pwr-ol-bot' ? a : b;
        var tbEnd = a.zone === 'pwr-ol-bot' ? b : a;
        var olToTbY = 612 + (idx % 6) * 10;
        return roundedPolylinePath([
            { x: olEnd.x, y: olEnd.y },
            { x: olEnd.x, y: olToTbY },
            { x: tbEnd.x, y: olToTbY },
            { x: tbEnd.x, y: tbEnd.y }
        ], 8);
    }

    // กรณีทั่วไป
    var fallbackY = (a.y + b.y) / 2;
    return roundedPolylinePath([
        { x: a.x, y: a.y },
        { x: a.x, y: fallbackY },
        { x: b.x, y: fallbackY },
        { x: b.x, y: b.y }
    ], 8);
}

function buildCabinetWirePath(a, b, idx) {
    var topDuctY = 212 + (idx % 7) * 9;
    var botDuctY = 588 + (idx % 6) * 9;
    var doorTopDuctY = 224 + (idx % 8) * 11;
    var doorBotDuctY = 496 + (idx % 7) * 11;
    var leftEdgeX = 24 + (idx % 3) * 4;
    var rightPlateX = 638 - (idx % 3) * 4;

    // 1. ทั้งสองปลายอยู่ฝั่งแผ่นเพลต (ซ้าย)
    if (a.side === 'backplate' && b.side === 'backplate') {
        if (a.zone === 'mid-bot' && b.zone === 'mid-bot') {
            return roundedPolylinePath([
                { x: a.x, y: a.y },
                { x: a.x, y: botDuctY },
                { x: b.x, y: botDuctY },
                { x: b.x, y: b.y }
            ], 8);
        }
        if (a.zone !== 'mid-bot' && b.zone !== 'mid-bot') {
            return roundedPolylinePath([
                { x: a.x, y: a.y },
                { x: a.x, y: topDuctY },
                { x: b.x, y: topDuctY },
                { x: b.x, y: b.y }
            ], 8);
        }
        // ข้ามจากขั้วล่างรางกลาง (A1/A2) ไปด้านบนผ่านขอบซ้ายหรือขวาของแผ่นเพลต
        var botEnd = a.zone === 'mid-bot' ? a : b;
        var topEnd = a.zone === 'mid-bot' ? b : a;
        var riserX = Math.abs(botEnd.x - leftEdgeX) <= Math.abs(botEnd.x - rightPlateX) ? leftEdgeX : rightPlateX;
        return roundedPolylinePath([
            { x: botEnd.x, y: botEnd.y },
            { x: botEnd.x, y: botDuctY },
            { x: riserX, y: botDuctY },
            { x: riserX, y: topDuctY },
            { x: topEnd.x, y: topDuctY },
            { x: topEnd.x, y: topEnd.y }
        ], 9);
    }

    // 2. ทั้งสองปลายอยู่ฝั่งฝาตู้ (ขวา)
    if (a.side === 'door' && b.side === 'door') {
        var dY = (a.zone === 'door-mid' && b.zone === 'door-mid') ? doorBotDuctY : doorTopDuctY;
        return roundedPolylinePath([
            { x: a.x, y: a.y },
            { x: a.x, y: dY },
            { x: b.x, y: dY },
            { x: b.x, y: b.y }
        ], 8);
    }

    // 3. ข้ามฝั่งจากแผ่นเพลต (ซ้าย) ผ่านช่องบานพับ -> ฝาตู้ (ขวา)
    var plateEnd = a.side === 'backplate' ? a : b;
    var doorEnd = a.side === 'door' ? a : b;
    var hingeX = 668;

    if (plateEnd.zone === 'mid-bot') {
        var crossYBot = 588 + (idx % 6) * 9;
        if (doorEnd.zone === 'door-mid') {
            return roundedPolylinePath([
                { x: plateEnd.x, y: plateEnd.y },
                { x: plateEnd.x, y: crossYBot },
                { x: hingeX, y: crossYBot },
                { x: hingeX + 18, y: doorBotDuctY },
                { x: doorEnd.x, y: doorBotDuctY },
                { x: doorEnd.x, y: doorEnd.y }
            ], 9);
        }
        return roundedPolylinePath([
            { x: plateEnd.x, y: plateEnd.y },
            { x: plateEnd.x, y: crossYBot },
            { x: hingeX, y: crossYBot },
            { x: hingeX + 18, y: doorTopDuctY },
            { x: doorEnd.x, y: doorTopDuctY },
            { x: doorEnd.x, y: doorEnd.y }
        ], 9);
    }

    var crossYTop = 224 + (idx % 8) * 10;
    if (doorEnd.zone === 'door-mid') {
        return roundedPolylinePath([
            { x: plateEnd.x, y: plateEnd.y },
            { x: plateEnd.x, y: crossYTop },
            { x: hingeX + 20, y: crossYTop },
            { x: hingeX + 20, y: doorBotDuctY },
            { x: doorEnd.x, y: doorBotDuctY },
            { x: doorEnd.x, y: doorEnd.y }
        ], 9);
    }
    return roundedPolylinePath([
        { x: plateEnd.x, y: plateEnd.y },
        { x: plateEnd.x, y: crossYTop },
        { x: doorEnd.x, y: crossYTop },
        { x: doorEnd.x, y: doorEnd.y }
    ], 9);
}

function renderDinRail(x, y, w) {
    var parts = [];
    parts.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="22" rx="2" class="cab-din-rail"/>');
    parts.push('<line x1="' + x + '" y1="' + (y + 4) + '" x2="' + (x + w) + '" y2="' + (y + 4) + '" class="cab-din-edge"/>');
    parts.push('<line x1="' + x + '" y1="' + (y + 18) + '" x2="' + (x + w) + '" y2="' + (y + 18) + '" class="cab-din-edge"/>');
    for (var sx = x + 14; sx < x + w - 22; sx += 30) {
        parts.push('<rect x="' + sx + '" y="' + (y + 8) + '" width="16" height="6" rx="3" class="cab-din-slot"/>');
    }
    return parts.join('');
}

function renderCabinetComponent(c, sim, ui) {
    var x = c.cx;
    var y = c.cy;
    var w = c.cw;
    var h = c.ch;
    var cx = x + w / 2;
    var out = [];

    // 1. MCCB / แหล่งจ่าย 220VAC (PWR)
    if (c.kind === 'power') {
        var pOn = Boolean(sim.powerOn);
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cab-mccb-body"/>');
        out.push('<rect x="' + (x + 8) + '" y="' + (y + 24) + '" width="' + (w - 16) + '" height="18" rx="3" class="cab-mccb-cap"/>');
        out.push('<text x="' + cx + '" y="' + (y + 36) + '" text-anchor="middle" class="cab-comp-title">MCCB 3P+220V</text>');
        // ก้านโยกเบรกเกอร์
        out.push('<rect x="' + (cx - 18) + '" y="' + (y + 46) + '" width="36" height="40" rx="4" class="cab-mccb-well"/>');
        out.push('<rect x="' + (cx - 13) + '" y="' + (pOn ? (y + 49) : (y + 63)) + '" width="26" height="18" rx="3" class="cab-mccb-toggle' + (pOn ? ' is-on' : '') + '"/>');
        out.push('<text x="' + cx + '" y="' + (pOn ? (y + 61) : (y + 75)) + '" text-anchor="middle" class="cab-toggle-text">' + (pOn ? 'ON' : 'OFF') + '</text>');
        return out.join('');
    }

    // 2. Overload Relay (F2 — เสียบต่อใต้ K1 โดยตรง)
    if (c.kind === 'overload') {
        var isTrip = Boolean(ui && ui.overloadTripped);
        var isTrip = c.id === 'F3' ? Boolean(ui && ui.overload2Tripped) : Boolean(ui && ui.overloadTripped);
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cab-ol-body' + (isTrip ? ' is-trip' : '') + '"/>');
        // ปุ่มปรับกระแสสีฟ้า + ปุ่ม Reset/Test กระชับอยู่ตรงกลางไม่ทับขั้วบน-ล่าง
        out.push('<circle cx="' + (x + 26) + '" cy="' + (y + 52) + '" r="11" class="cab-ol-dial"/>');
        out.push('<line x1="' + (x + 26) + '" y1="' + (y + 44) + '" x2="' + (x + 31) + '" y2="' + (y + 57) + '" class="cab-ol-dial-mark"/>');
        out.push('<rect x="' + (x + 44) + '" y="' + (y + 41) + '" width="36" height="20" rx="3" class="cab-ol-reset"/>');
        out.push('<text x="' + (x + 62) + '" y="' + (y + 54) + '" text-anchor="middle" class="cab-mini-label">RST</text>');
        out.push('<rect x="' + (x + 84) + '" y="' + (y + 41) + '" width="36" height="20" rx="3" class="cab-ol-test' + (isTrip ? ' is-trip' : '') + '"/>');
        out.push('<text x="' + (x + 102) + '" y="' + (y + 54) + '" text-anchor="middle" class="cab-mini-label">' + (isTrip ? 'TRIP' : escapeHtml(c.id)) + '</text>');
        return out.join('');
    }

    // 3. Digital On-Delay Timer (T1 / T2 — นับถอยหลังเรียลไทม์, เว้นระยะเหนือป้ายขั้ว A1/A2 ชัดเจน)
    if (c.kind === 'timer') {
        var tOn = Boolean(sim.coils && sim.coils[c.id]);
        var preset = (ui && typeof ui.presetSeconds === 'number') ? ui.presetSeconds : 5;
        var elapsed = (ui && typeof ui.elapsedSeconds === 'number') ? ui.elapsedSeconds : 0;
        var remaining = tOn ? Math.max(0, preset - elapsed) : preset;
        var dispVal = remaining.toFixed(1);
        var timedOut = Boolean(tOn && (ui && ui.t1TimedOut || remaining <= 0.01));
        var dispIdAttr = c.id === 'T1' ? ' id="cabTimerDisplay"' : '';
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cab-timer-body' + (tOn ? ' is-on' : '') + '"/>');
        out.push('<rect x="' + (x + 10) + '" y="' + (y + 28) + '" width="' + (w - 20) + '" height="38" rx="5" class="cab-timer-screen"/>');
        out.push('<text' + dispIdAttr + ' x="' + cx + '" y="' + (y + 54) + '" text-anchor="middle" class="cab-7seg' + (tOn ? ' is-active' : '') + '">' + escapeHtml(dispVal) + 's</text>');
        for (var b = -1; b <= 1; b++) {
            out.push('<rect x="' + (cx + b * 22 - 7) + '" y="' + (y + 72) + '" width="14" height="11" rx="3" class="cab-timer-btn"/>');
        }
        out.push('<text x="' + cx + '" y="' + (y + 96) + '" text-anchor="middle" class="cab-comp-title">' + escapeHtml(c.label) + '</text>');
        out.push('<text x="' + cx + '" y="' + (y + 110) + '" text-anchor="middle" class="cab-comp-sub">' + (timedOut ? 'TIME UP (0.0s)' : (tOn ? 'COUNTING...' : 'STANDBY')) + '</text>');
        return out.join('');
    }

    // 4. Control Relay ฝาใส (รองรับทั้งรีเลย์เซนเซอร์ 24VAC และรีเลย์ควบคุม 220VAC)
    if (c.kind === 'relay') {
        var rOn = Boolean(c.sensorKey ? (sim.powerOn && ui && ui[c.sensorKey]) : (sim.coils && sim.coils[c.id]));
        var rSub = c.sensorKey ? (rOn ? '24VAC ON' : '24VAC OFF') : (rOn ? '220VAC ON' : '220VAC OFF');
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cab-relay-socket"/>');
        out.push('<rect x="' + (x + 10) + '" y="' + (y + 34) + '" width="' + (w - 20) + '" height="88" rx="5" class="cab-relay-cover' + (rOn ? ' is-on' : '') + '"/>');
        out.push('<rect x="' + (cx - 16) + '" y="' + (y + 44) + '" width="32" height="32" rx="4" class="cab-relay-coil"/>');
        out.push('<circle cx="' + (cx + 20) + '" cy="' + (y + 44) + '" r="4.5" class="cab-relay-led' + (rOn ? ' is-on' : '') + '"/>');
        out.push('<text x="' + cx + '" y="' + (y + 96) + '" text-anchor="middle" class="cab-comp-title is-light">' + escapeHtml(c.label) + '</text>');
        out.push('<text x="' + cx + '" y="' + (y + 111) + '" text-anchor="middle" class="cab-comp-sub is-light">' + rSub + '</text>');
        return out.join('');
    }

    // 5. Magnetic Contactor (K1, K2, K3) — แยกตัวหลัก (ซ้าย) + แถบคอนแทคช่วยด้านข้าง (ขวา)
    if (c.kind === 'contactor') {
        var kOn = Boolean(sim.coils && sim.coils[c.id]);
        var mainW = c.mainW || w;
        var auxW = c.auxW || 0;
        var mainCx = x + mainW / 2;
        // หน้าตาเดียวกันทุกตัว (K1/K2/K3 ทุกบท): ตัวถังสีครีม + ฝาครอบขั้วบน/ล่าง + ช่องแกนดึงสีดำ
        out.push('<rect x="' + x + '" y="' + y + '" width="' + mainW + '" height="' + h + '" rx="6" class="cab-contactor-body' + (kOn ? ' is-on' : '') + '"/>');
        out.push('<rect x="' + (x + 3) + '" y="' + (y + 3) + '" width="' + (mainW - 6) + '" height="26" rx="3" class="cab-contactor-cap"/>');
        out.push('<rect x="' + (x + 3) + '" y="' + (y + h - 29) + '" width="' + (mainW - 6) + '" height="26" rx="3" class="cab-contactor-cap"/>');
        out.push('<rect x="' + (x + 6) + '" y="' + (y + 32) + '" width="' + (mainW - 12) + '" height="' + (h - 64) + '" rx="4" class="cab-contactor-face"/>');
        out.push('<text x="' + mainCx + '" y="' + (y + 50) + '" text-anchor="middle" class="cab-comp-title">' + escapeHtml(c.label) + '</text>');
        // ช่องแกนดึง (armature): แกนสีดำเลื่อนลงเมื่อคอยล์ ON
        var winW = Math.min(46, Math.max(30, mainW * 0.3));
        var winX = mainCx - winW / 2;
        var winY = y + 58;
        out.push('<rect x="' + winX + '" y="' + winY + '" width="' + winW + '" height="34" rx="3" class="cab-contactor-window"/>');
        out.push('<rect x="' + (mainCx - 6) + '" y="' + (winY + 4) + '" width="12" height="20" rx="2" class="cab-contactor-armature' + (kOn ? ' is-on' : '') + '"/>');
        out.push('<rect x="' + (mainCx - 20) + '" y="' + (y + 98) + '" width="40" height="18" rx="4" class="cab-contactor-win' + (kOn ? ' is-on' : '') + '"/>');
        out.push('<text x="' + mainCx + '" y="' + (y + 111) + '" text-anchor="middle" class="cab-mini-label">' + escapeHtml(kOn ? 'ON' : 'OFF') + '</text>');
        if (auxW > 0) {
            var auxX = x + mainW;
            out.push('<rect x="' + auxX + '" y="' + (y + 2) + '" width="' + auxW + '" height="' + (h - 4) + '" rx="4" class="cab-aux-block' + (kOn ? ' is-on' : '') + '"/>');
            out.push('<text x="' + (auxX + auxW / 2) + '" y="' + (y + h / 2 + 4) + '" text-anchor="middle" class="cab-aux-label">' + escapeHtml('AUX') + '</text>');
        }
        return out.join('');
    }

    // 6. ด้านหลังหลอดไฟสัญญาณบนฝาตู้ (H1-H4)
    if (c.kind === 'lamp') {
        var lOn = Boolean(sim.lamps && sim.lamps[c.id]);
        var lColor = c.lampColor || 'green';
        var lcy = y + 54;
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" class="cab-door-plate"/>');
        out.push('<text x="' + cx + '" y="' + (y + 18) + '" text-anchor="middle" class="cab-comp-title">' + escapeHtml(c.label) + '</text>');
        out.push('<circle cx="' + cx + '" cy="' + lcy + '" r="24" class="cab-lamp-nut"/>');
        if (lOn) {
            out.push('<circle cx="' + cx + '" cy="' + lcy + '" r="26" class="wb-lamp-glow color-' + escapeHtml(lColor) + '"/>');
        }
        out.push('<circle cx="' + cx + '" cy="' + lcy + '" r="17" class="wb-lamp-lens color-' + escapeHtml(lColor) + (lOn ? ' is-on' : '') + '"/>');
        out.push('<text x="' + cx + '" y="' + (lcy + 3.5) + '" text-anchor="middle" class="wb-lamp-state' + (lOn ? ' is-on' : '') + '">' + (lOn ? 'ON' : 'OFF') + '</text>');
        return out.join('');
    }

    // 7. ด้านหลังปุ่มกดและสวิตช์บนฝาตู้ (S1, S2, S3, SE, LS, PS)
    var blockColorCls = c.kind === 'stop' ? 'is-nc-red' : (c.kind === 'start' ? 'is-no-green' : (c.kind === 'reverse' ? 'is-no-blue' : 'is-sel-amber'));
    var subText = c.kind === 'selector' ? ('[' + ((ui && ui.selectorMode) || 'OFF') + ']')
        : (c.id === 'LS1' ? (ui && ui.ls1Tripped ? '[ชนสุดทาง]' : 'NC 1-2')
        : (c.id === 'LS2' ? (ui && ui.ls2Tripped ? '[ชนสุดทาง]' : 'NC 1-2')
        : (c.id === 'PS' ? (ui && ui.pressureFull ? '[ลมเต็ม]' : '[ลมต่ำ NC]') : c.sub)));
    out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" class="cab-door-plate"/>');
    out.push('<text x="' + cx + '" y="' + (y + 20) + '" text-anchor="middle" class="cab-comp-title">' + escapeHtml(c.label) + '</text>');
    out.push('<text x="' + cx + '" y="' + (y + 36) + '" text-anchor="middle" class="cab-comp-sub">' + escapeHtml(subText) + '</text>');
    // โมดูลคอนแทคบล็อกด้านหลังปุ่มกด (แถบสีซ้าย/ขวาเหมือนของจริงในภาพ)
    out.push('<rect x="' + (cx - 26) + '" y="' + (y + 42) + '" width="52" height="44" rx="4" class="cab-pb-core"/>');
    out.push('<rect x="' + (cx - 32) + '" y="' + (y + 44) + '" width="10" height="40" rx="2" class="cab-pb-strip ' + blockColorCls + '"/>');
    out.push('<rect x="' + (cx + 22) + '" y="' + (y + 44) + '" width="10" height="40" rx="2" class="cab-pb-strip ' + blockColorCls + '"/>');
    return out.join('');
}

function renderCabinetScrewSlot(x, y) {
    return '<path class="cab-contactor-screw-slot" d="M ' + (x - 3) + ' ' + y + ' h 6 M ' + x + ' ' + (y - 3) + ' v 6" aria-hidden="true"/>';
}

function renderCabinetSvg(lesson, wires, sim, ui) {
    var layout = buildCabinetLayout(lesson);
    var parts = [];
    var contactorIds = {};
    layout.components.forEach(function (lc) {
        if (lc.kind === 'contactor') contactorIds[lc.id] = true;
    });
    var isAssembly = Boolean(ui && ui.labMode === 'assembly');
    var placedMap = null;
    if (isAssembly) {
        placedMap = {};
        var normIds = normalizePlacedComponentIds(lesson, (ui && ui.placedComponentIds) || []);
        for (var p = 0; p < normIds.length; p++) {
            placedMap[normIds[p]] = true;
        }
    }
    function isCompPlaced(compId) {
        if (!isAssembly || compId === 'TB') return true;
        return Boolean(placedMap && placedMap[compId]);
    }

    var powerWires = (ui && Array.isArray(ui.powerWires)) ? ui.powerWires : [];
    var powerSim = (ui && ui.powerSim) || solvePowerCircuit(lesson, powerWires, sim.coils || {}, sim.powerOn);
    var layer = (ui && ui.cabinetLayer) || 'all'; // 'all' | 'power' | 'control'
    var selectedTerm = ui && ui.selectedTerminal ? ui.selectedTerminal : null;
    var selectedPowerTerm = ui && ui.selectedPowerTerminal ? ui.selectedPowerTerminal : null;
    var selectedWireIdx = (ui && typeof ui.selectedWireIndex === 'number' && wires && wires[ui.selectedWireIndex])
        ? ui.selectedWireIndex
        : null;
    var selectedPowerWireIdx = (ui && typeof ui.selectedPowerWireIndex === 'number' && powerWires[ui.selectedPowerWireIndex])
        ? ui.selectedPowerWireIndex
        : null;
    var tracedWire = selectedWireIdx !== null ? wires[selectedWireIdx] : null;
    var tracedPowerWire = selectedPowerWireIdx !== null ? powerWires[selectedPowerWireIdx] : null;

    // พื้นหลังรวม (ขยายความสูงเป็น 820 เพื่อให้ช่องเดินสายกว้างและเห็นสายชัดทุกเส้น)
    parts.push('<rect x="4" y="4" width="1232" height="812" rx="14" class="cab-outer-bg" data-clear-selection="1"/>');

    // ===== ฝั่งซ้าย: แผ่นเพลตด้านในตู้คอนโทรล (Backplate) =====
    parts.push('<rect x="18" y="16" width="630" height="788" rx="8" class="cab-backplate" data-clear-selection="1"/>');
    parts.push('<text x="182" y="38" class="cab-panel-label">ด้านในตู้คอนโทรล (Backplate · 3~ 380V + Control 220V)</text>');
    // ราง DIN Rail 3 ชั้น (รางกลางขยับขึ้นรับชุด K1+F2 ที่เสียบต่อกัน)
    parts.push(renderDinRail(34, 118, 598));
    parts.push(renderDinRail(34, 360, 598));
    parts.push(renderDinRail(34, 712, 598));

    // อุปกรณ์เสริมสมจริงบนรางบน: Voltage Protector (จอ 230V) + Transformer 220/24V (บทปั๊มน้ำ)
    var vpOn = Boolean(sim.powerOn);
    parts.push('<g class="cab-decor">' +
        '<rect x="182" y="74" width="76" height="110" rx="5" class="cab-vp-body"/>' +
        '<rect x="190" y="92" width="60" height="26" rx="3" class="cab-timer-screen"/>' +
        '<text x="220" y="110" text-anchor="middle" class="cab-7seg' + (vpOn ? ' is-active' : '') + '">' + (vpOn ? '230' : '---') + '</text>' +
        '<text x="220" y="138" text-anchor="middle" class="cab-comp-sub">V-Protector</text>' +
        '<circle cx="204" cy="162" r="6" class="cab-timer-btn"/>' +
        '<circle cx="220" cy="162" r="6" class="cab-timer-btn"/>' +
        '<circle cx="236" cy="162" r="6" class="cab-timer-btn"/>' +
    '</g>');

    if (lesson.controls && lesson.controls.sensors) {
        parts.push('<g class="cab-decor">' +
            '<rect x="498" y="72" width="114" height="112" rx="6" class="cab-xfmr-body"/>' +
            '<rect x="518" y="62" width="74" height="132" rx="3" class="cab-xfmr-core"/>' +
            '<text x="555" y="120" text-anchor="middle" class="cab-comp-title">220V/24V</text>' +
            '<text x="555" y="136" text-anchor="middle" class="cab-comp-sub">TRANSFORMER</text>' +
        '</g>');
    }

    // แถบ Terminal Block ทองเหลืองบนรางล่าง (รองรับขั้วกำลังจริง TB_U..W หรือ TB_U1..W2)
    parts.push('<g class="cab-decor">' +
        '<rect x="148" y="690" width="348" height="64" rx="5" class="cab-tb-body"/>' +
        '<text x="322" y="776" text-anchor="middle" class="cab-comp-sub">Terminal Block (ขั้วสายกำลัง 3 เฟสออกสู่มอเตอร์ — คลิกขั้วสกรูสีทองเพื่อต่อสายกำลัง)</text>' +
    '</g>');

    // ===== ช่องบานพับกลาง =====
    parts.push('<rect x="654" y="16" width="30" height="788" rx="4" class="cab-hinge-gap" data-clear-selection="1"/>');
    parts.push('<rect x="658" y="76" width="22" height="36" rx="3" class="cab-hinge"/>');
    parts.push('<rect x="658" y="690" width="22" height="36" rx="3" class="cab-hinge"/>');

    // ===== ฝั่งขวา: ด้านหลังฝาตู้ (Cabinet Door Interior) =====
    parts.push('<rect x="690" y="16" width="532" height="788" rx="8" class="cab-door-panel" data-clear-selection="1"/>');
    parts.push('<rect x="700" y="26" width="512" height="768" rx="6" class="cab-door-inner" data-clear-selection="1"/>');
    parts.push('<text x="716" y="50" class="cab-panel-label">ด้านหลังฝาตู้คอนโทรล (Cabinet Door Interior)</text>');

    // วาดอุปกรณ์ทั้งหมดทั้ง 2 ฝั่ง (หรือช่องว่างราง DIN / รูเจาะฝาตู้ ในโหมดติดตั้งเอง)
    layout.components.forEach(function (c) {
        if (!isCompPlaced(c.id)) {
            var scx = c.cx + c.cw / 2;
            var scy = c.cy + c.ch / 2;
            if (c.side === 'door') {
                parts.push('<g class="wb-slot-empty cab-door-knockout" data-drop-slot="' + escapeHtml(c.id) + '" role="button" tabindex="0" aria-label="รูเจาะฝาตู้สำหรับ ' + escapeHtml(c.label) + '">' +
                    '<rect x="' + c.cx + '" y="' + c.cy + '" width="' + c.cw + '" height="' + c.ch + '" rx="8" class="wb-slot-rect cab-slot-rect"/>' +
                    '<circle cx="' + scx + '" cy="' + (scy - 10) + '" r="22" class="cab-knockout-hole"/>' +
                    '<text x="' + scx + '" y="' + (scy - 6) + '" text-anchor="middle" class="wb-slot-id">' + escapeHtml(c.id) + '</text>' +
                    '<text x="' + scx + '" y="' + (scy + 30) + '" text-anchor="middle" class="wb-slot-hint">รูเจาะฝาตู้</text>' +
                '</g>');
            } else {
                parts.push('<g class="wb-slot-empty cab-din-slot-empty" data-drop-slot="' + escapeHtml(c.id) + '" role="button" tabindex="0" aria-label="ช่องราง DIN สำหรับ ' + escapeHtml(c.label) + '">' +
                    '<rect x="' + c.cx + '" y="' + c.cy + '" width="' + c.cw + '" height="' + c.ch + '" rx="8" class="wb-slot-rect cab-slot-rect"/>' +
                    '<text x="' + scx + '" y="' + (scy - 4) + '" text-anchor="middle" class="wb-slot-id">' + escapeHtml(c.id) + '</text>' +
                    '<text x="' + scx + '" y="' + (scy + 14) + '" text-anchor="middle" class="wb-slot-hint">ติดตั้งลงราง DIN</text>' +
                '</g>');
            }
            return;
        }
        parts.push(renderCabinetComponent(c, sim, ui));
    });

    // วาดสายไฟกำลัง 3 เฟส (Power Wires เส้นหนา)
    var dimPowerLayer = layer === 'control';
    powerWires.forEach(function (pw, idx) {
        var pa = layout.powerTermById[pw.from];
        var pb = layout.powerTermById[pw.to];
        if (!pa || !pb) return;
        if (!isCompPlaced(pa.comp) || !isCompPlaced(pb.comp)) return;
        var pd = buildCabinetPowerWirePath(pa, pb, idx);
        var isTraced = selectedPowerWireIdx === idx;
        var activePhase = powerSim.powerOn ? (powerSim.nodePhases[pw.from] || powerSim.nodePhases[pw.to] || null) : null;
        var phaseCls = 'phase-' + String(activePhase || pw.phase || 'L1').toLowerCase();
        var cls = 'wb-wire cab-pwr-wire ' + phaseCls;
        if (powerSim.phaseShort && activePhase === 'SHORT') cls += ' is-short';
        else if (powerSim.powerOn && activePhase) cls += ' is-energized';
        if (isTraced) cls += ' is-traced';
        if (dimPowerLayer && !isTraced) cls += ' is-layer-dim';

        parts.push('<g class="wb-wire-group' + (isTraced ? ' is-traced' : '') + '" data-select-power-wire="' + idx + '">' +
            '<path d="' + pd + '" class="wb-wire-hit"/>' +
            (isTraced ? '<path d="' + pd + '" class="wb-wire-halo"/>' : '') +
            '<path d="' + pd + '" class="' + cls + '"/>' +
            '<title>สายกำลัง 3~ ' + escapeHtml(pw.from) + ' ↔ ' + escapeHtml(pw.to) + '</title>' +
            '</g>');
    });

    // วาดสายไฟควบคุม (Control Wires) แบบโค้งมนวิ่งผ่านรางและบานพับ
    var dimCtrlLayer = layer === 'power';
    var wireEntries = (wires || []).map(function (w, idx) { return { wire: w, idx: idx }; });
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
        var a = layout.termById[w.from];
        var b = layout.termById[w.to];
        if (!a || !b) return;
        if (!isCompPlaced(a.comp) || !isCompPlaced(b.comp)) return;
        var d = buildCabinetWirePath(a, b, idx);
        var isTraced = selectedWireIdx === idx;
        var isDimmed = (selectedWireIdx !== null && !isTraced) || (dimCtrlLayer && !isTraced);
        var isLive = Boolean(sim.powerOn && (sim.liveNodes[w.from] || sim.liveNodes[w.to]));
        var isNeutral = Boolean(
            (sim.powerOn && !isLive && (sim.neutralNodes[w.from] || sim.neutralNodes[w.to])) ||
            (sim.powerOn && !isLive && w.color === 'neutral')
        );
        var isHiddenOnRun = Boolean(sim.powerOn && !isLive && !isNeutral && !isTraced);
        var cls = 'wb-wire cab-ctrl-wire';
        if (sim.shortCircuit && isLive) cls += ' is-short';
        else if (isLive) cls += ' is-live';
        else if (isNeutral) cls += ' is-neutral';
        else if (w.color === 'neutral') cls += ' color-neutral';
        else cls += ' color-live';
        if (isTraced) cls += ' is-traced';
        if (isDimmed) cls += ' is-dimmed';
        if (isHiddenOnRun) cls += ' is-inactive-run';

        parts.push('<g class="wb-wire-group' + (isTraced ? ' is-traced' : '') + (isHiddenOnRun ? ' is-inactive-run' : '') + '" data-select-wire="' + idx + '">' +
            '<path d="' + d + '" class="wb-wire-hit"/>' +
            (isTraced ? '<path d="' + d + '" class="wb-wire-halo"/>' : '') +
            '<path d="' + d + '" class="' + cls + '"/>' +
            '<title>สายควบคุม ' + escapeHtml(w.from) + ' ↔ ' + escapeHtml(w.to) + '</title>' +
            '</g>');
    });

    // วาดหัวสกรูขั้วกำลัง 3 เฟส (Power Terminals — สีทองเหลือง/เฟส)
    layout.powerTerminals.forEach(function (pt) {
        if (!isCompPlaced(pt.comp)) return;
        var isSel = selectedPowerTerm === pt.id;
        var isTraceEnd = Boolean(tracedPowerWire && (tracedPowerWire.from === pt.id || tracedPowerWire.to === pt.id));
        var activePh = powerSim.powerOn ? (powerSim.nodePhases[pt.id] || null) : null;
        var pCls = 'wb-pin cab-power-pin';
        if (isSel) pCls += ' is-selected';
        else if (isTraceEnd) pCls += ' is-traced';
        else if (activePh === 'SHORT') pCls += ' is-short';
        else if (activePh) pCls += ' phase-' + activePh.toLowerCase();
        else if (pt.phase) pCls += ' phase-' + pt.phase.toLowerCase();

        var lblY = pt.zone === 'pwr-tb' ? (pt.y + 24) : (pt.zone === 'pwr-ol-top' ? (pt.y + 16) : (pt.y - 10));
        var pOnDark = pt.comp === 'F2';
        var photoPowerTerm = Boolean(contactorIds[pt.comp]);
        parts.push('<g class="wb-term cab-power-term' + (photoPowerTerm ? ' cab-contactor-terminal' : '') + '" data-power-term="' + escapeHtml(pt.id) + '" role="button" tabindex="0" aria-label="ขั้วกำลัง 3 เฟส ' + escapeHtml(pt.id) + '">' +
            '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="13" class="wb-pin-hit"/>' +
            (isSel ? '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="11.5" class="wb-pin-ring"/>' : '') +
            (isTraceEnd ? '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="12.5" class="wb-pin-trace-ring"/>' : '') +
            '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="6.8" class="' + pCls + '"/>' +
            (photoPowerTerm ? renderCabinetScrewSlot(pt.x, pt.y) : '') +
            '<text x="' + pt.x + '" y="' + lblY + '" text-anchor="middle" class="wb-term-label cab-power-label' + (pt.zone === 'pwr-tb' ? ' is-tb' : '') + (pOnDark ? ' is-on-dark' : '') + '">' + escapeHtml(pt.label) + '</text>' +
            '</g>');
    });

    // วาดหัวสกรูขั้วต่อสายควบคุม (Control Terminals)
    layout.terminals.forEach(function (t) {
        if (!isCompPlaced(t.comp)) return;
        var isSelected = selectedTerm === t.id;
        var isTraceEnd = Boolean(tracedWire && (tracedWire.from === t.id || tracedWire.to === t.id));
        var isLive = Boolean(sim.powerOn && sim.liveNodes[t.id]);
        var isNeutral = Boolean(sim.powerOn && !isLive && sim.neutralNodes[t.id]);
        var pinCls = 'wb-pin cab-screw-pin';
        if (isSelected) pinCls += ' is-selected';
        else if (isTraceEnd) pinCls += ' is-traced';
        else if (isLive) pinCls += ' is-live';
        else if (isNeutral) pinCls += ' is-neutral';
        else if (t.role === 'live') pinCls += ' role-live';
        else if (t.role === 'neutral') pinCls += ' role-neutral';

        var photoControlTerm = Boolean(contactorIds[t.comp]);
        // Stagger the coil label above the adjacent power and auxiliary labels.
        var isOverloadTopCtrl = (t.comp === 'F2' || t.comp === 'F3') && /_(95|97)$/.test(t.id);
        var labelY = isOverloadTopCtrl
            ? (t.y + 18)
            : (t.y - (photoControlTerm && /_A2$/.test(t.id) ? 22 : 10));
        var shortLabel = t.zone === 'mid-top' || photoControlTerm
            ? String(t.label).replace(/\s*\((NO|NC|C)\)/g, '')
            : String(t.label);
        // ปุ่มกดบนฝาตู้: ขั้วบนอยู่ใต้ชื่อ/ป้ายย่อยของปุ่ม จึงวางเลขขั้วไว้ข้างขั้วแทนด้านบนเพื่อไม่ให้ทับตัวอักษร
        var labelX = t.x;
        var labelAnchor = 'middle';
        if (t.zone === 'door-top' && !/^H\d/.test(t.comp)) {
            labelX = t.x + 12;
            labelY = t.y + 11;
            labelAnchor = 'start';
        }
        var tOnDark = t.comp === 'F2' || t.comp === 'F3' || t.comp === 'R1' || t.comp === 'R2';
        var cabMeterActive = Boolean(ui && ui.meterActive);
        var isCabRed = cabMeterActive && ui.meterRedTerm === t.id;
        var isCabBlack = cabMeterActive && ui.meterBlackTerm === t.id;
        var meterRingDarkCls = tOnDark ? ' is-on-dark' : '';
        var cabMeterHtml = isCabRed
            ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="8" class="wb-pin-meter-ring is-red' + meterRingDarkCls + '" pointer-events="none"/>' +
              '<g class="wb-meter-tag is-red" pointer-events="none">' +
                  '<rect x="' + (t.x + 7) + '" y="' + (t.y - 10) + '" width="12" height="12" rx="3" class="wb-meter-tag-bg"/>' +
                  '<text x="' + (t.x + 13) + '" y="' + (t.y - 0.5) + '" text-anchor="middle" class="wb-meter-tag-text">R</text>' +
              '</g>'
            : (isCabBlack
                ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="8" class="wb-pin-meter-ring is-black' + meterRingDarkCls + '" pointer-events="none"/>' +
                  '<g class="wb-meter-tag is-black" pointer-events="none">' +
                      '<rect x="' + (t.x + 7) + '" y="' + (t.y - 10) + '" width="12" height="12" rx="3" class="wb-meter-tag-bg"/>' +
                      '<text x="' + (t.x + 13) + '" y="' + (t.y - 0.5) + '" text-anchor="middle" class="wb-meter-tag-text">B</text>' +
                  '</g>'
                : '');
        parts.push('<g class="wb-term' + (photoControlTerm ? ' cab-contactor-terminal' : '') + '" data-term="' + escapeHtml(t.id) + '" role="button" tabindex="0" aria-label="ขั้วต่อ ' + escapeHtml(t.id) + (isCabRed ? ' (สายแดง R)' : (isCabBlack ? ' (สายดำ B)' : '')) + '">' +
            (photoControlTerm && shortLabel !== t.label ? '<title>' + escapeHtml(t.label) + '</title>' : '') +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="13" class="wb-pin-hit"/>' +
            (isSelected ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="11" class="wb-pin-ring"/>' : '') +
            (isTraceEnd ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="12" class="wb-pin-trace-ring"/>' : '') +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="6" class="' + pinCls + '"/>' +
            cabMeterHtml +
            (photoControlTerm ? renderCabinetScrewSlot(t.x, t.y) : '') +
            '<text x="' + labelX + '" y="' + labelY + '" text-anchor="' + labelAnchor + '" class="wb-term-label cab-term-label' + (tOnDark ? ' is-on-dark' : '') + (isTraceEnd ? ' is-traced' : '') + '">' + escapeHtml(shortLabel) + '</text>' +
            '</g>');
    });

    // มอเตอร์ 3 เฟสขนาดกะทัดรัดด้านล่างขวาของฝาตู้ (แสดงผลร่วมกับวงจรกำลัง 3 เฟสจริง!)
    var mx = 800;
    var my = 690;
    var motorCls = 'wb-motor-ring';
    var rotorCls = 'wb-rotor cab-rotor';
    var motorStatus = 'STOPPED';
    var motorSub = 'มอเตอร์หยุดนิ่ง';
    var pwrLineText = !sim.powerOn
        ? 'วงจรกำลัง 3~: ปิดเบรกเกอร์ (' + powerWires.length + ' เส้น)'
        : (powerSim.phaseShort
            ? '3~ POWER: ลัดวงจรเฟส (PHASE SHORT)!'
            : (powerSim.powerState === 'FWD_3PHASE' || powerSim.powerState === 'REV_3PHASE' || powerSim.powerState === 'STAR_3PHASE' || powerSim.powerState === 'DELTA_3PHASE'
                ? '3~ POWER: จ่ายไฟครบ 3 เฟส (' + powerSim.powerState + ')'
                : (powerSim.powerState === 'PHASE_LOSS'
                    ? '3~ POWER: ขาดเฟส! (ตรวจสาย L1-L2-L3)'
                    : '3~ POWER: ยังไม่มีไฟออก Terminal Block')));

    var ctrlWantsRun = sim.motorMode === 'RUN' || sim.motorMode === 'FWD' || sim.motorMode === 'REV' ||
        sim.motorMode === 'STAR' || sim.motorMode === 'DELTA' || sim.motorMode === 'PUMP_RUN' ||
        sim.motorMode === 'PUMP1_RUN' || sim.motorMode === 'PUMP2_RUN' || sim.motorMode === 'BRAKING' ||
        sim.motorMode === 'COMP_RUN' || sim.motorMode === 'JOG' ||
        sim.motorMode === 'SEQ_M1' || sim.motorMode === 'SEQ_BOTH' || sim.motorMode === 'SEQ_STOP_WAIT' || sim.motorMode === 'SEQ_M2_ONLY';
    var powerReady = powerSim.powerState === 'FWD_3PHASE' || powerSim.powerState === 'REV_3PHASE' ||
        powerSim.powerState === 'STAR_3PHASE' || powerSim.powerState === 'DELTA_3PHASE' ||
        powerSim.powerState === 'SEQ_M1_3PHASE' || powerSim.powerState === 'SEQ_BOTH_3PHASE';

    if (sim.motorMode === 'POWER_OFF') { motorStatus = 'POWER OFF'; motorSub = 'เบรกเกอร์ปิด (โหมดต่อสาย)'; }
    else if (sim.motorMode === 'SHORT_CIRCUIT' || powerSim.phaseShort) { motorCls += ' is-danger'; motorStatus = 'SHORT CIRCUIT!'; motorSub = powerSim.phaseShort ? 'ลัดวงจรระหว่างเฟส 380V!' : 'ลัดวงจร L ชน N!'; }
    else if (sim.motorMode === 'PHASE_SHORT') { motorCls += ' is-danger'; motorStatus = 'PHASE SHORT!'; motorSub = 'ลัดวงจรเฟส (ขาด Interlock)'; }
    else if (sim.motorMode === 'OVERLOAD') { motorCls += ' is-danger'; motorStatus = 'OVERLOAD TRIP'; motorSub = 'F2 ตัดวงจรป้องกันมอเตอร์'; }
    else if (sim.motorMode === 'DRY_RUN_ALARM') { motorCls += ' is-danger'; motorStatus = 'DRY-RUN ALARM!'; motorSub = 'น้ำแห้งเกินเวลา — T1 ตัดปั๊มแล้ว'; }
    else if (ctrlWantsRun && !powerReady) { motorCls += ' is-amber'; motorStatus = 'NO 3~ POWER'; motorSub = 'คอยล์ทำงานแล้ว แต่ยังไม่ได้ต่อสายกำลัง 3 เฟสครบ'; }
    else if (sim.motorMode === 'PUMP_RUN') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = 'PUMP RUNNING'; motorSub = 'ปั๊มน้ำกำลังสูบทำงาน (3~ 380V)'; }
    else if (sim.motorMode === 'COMP_RUN') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = 'COMPRESSOR RUN'; motorSub = 'ปั๊มลมกำลังอัดลม (3~ 380V)'; }
    else if (sim.motorMode === 'STAR') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'STAR (Y) START'; motorSub = 'สตาร์ทลดกระแส 1/3'; }
    else if (sim.motorMode === 'JOG') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'JOGGING'; motorSub = 'หมุนชั่วคราว (ปล่อยหยุด)'; }
    else if (sim.motorMode === 'SEQ_M1') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'M1 RUN · WAIT M2'; motorSub = 'สายพาน 1 เดิน · รอ Timer T1'; }
    else if (sim.motorMode === 'SEQ_BOTH') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = 'M1 + M2 RUNNING'; motorSub = 'สายพานทั้ง 2 ตัวทำงานครบ (3~ 380V)'; }
    else if (sim.motorMode === 'SEQ_STOP_WAIT') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'M2 STOP · M1 WAIT'; motorSub = 'รอ Timer T1 หยุด M1'; }
    else if (sim.motorMode === 'SEQ_M2_ONLY') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'M2 ONLY'; motorSub = 'M2 เดิน · รอ M1'; }
    else if (sim.motorMode === 'PUMP1_RUN') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = 'PUMP 1 RUNNING'; motorSub = 'ปั๊มน้ำ 1 กำลังทำงาน (3~ 380V)'; }
    else if (sim.motorMode === 'PUMP2_RUN') { motorCls += ' is-cyan'; rotorCls += ' spin-fast'; motorStatus = 'PUMP 2 RUNNING'; motorSub = 'ปั๊มน้ำ 2 กำลังทำงาน (3~ 380V)'; }
    else if (sim.motorMode === 'BRAKING') { motorCls += ' is-amber'; rotorCls += ' spin-rev'; motorStatus = 'BRAKING (K2)'; motorSub = 'กำลังเบรกมอเตอร์ · รอ T1'; }
    else if (sim.motorMode === 'DELTA' || sim.motorMode === 'RUN') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = sim.motorMode === 'DELTA' ? 'DELTA (Δ) RUN' : 'RUNNING (DOL)'; motorSub = 'เดินเครื่องเต็มพิกัด (3~ 380V)'; }
    else if (sim.motorMode === 'FWD') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = 'FORWARD (CW)'; motorSub = 'หมุนเดินหน้าตามเข็ม'; }
    else if (sim.motorMode === 'REV') { motorCls += ' is-cyan'; rotorCls += ' spin-rev'; motorStatus = 'REVERSE (CCW)'; motorSub = 'หมุนถอยหลังทวนเข็ม'; }
    else if (sim.motorMode === 'NO_WINDING') { motorCls += ' is-amber'; motorStatus = 'K1 ONLY'; motorSub = 'ยังไม่มี K3/K2 ปิดปลายขดลวด'; }

    parts.push('<rect x="716" y="612" width="480" height="156" rx="10" class="wb-motor-panel"/>');
    parts.push('<circle cx="' + mx + '" cy="' + my + '" r="48" class="' + motorCls + '"/>');
    parts.push('<g class="' + rotorCls + '" style="transform-origin: ' + mx + 'px ' + my + 'px;">' +
        '<circle cx="' + mx + '" cy="' + my + '" r="35" class="wb-rotor-dashed"/>' +
        '<line x1="' + mx + '" y1="' + (my - 35) + '" x2="' + mx + '" y2="' + (my - 20) + '" class="wb-rotor-mark"/>' +
        '</g>');
    parts.push('<text x="' + mx + '" y="' + (my + 6) + '" text-anchor="middle" class="wb-motor-m">M 3~</text>');
    parts.push('<text x="876" y="652" class="wb-comp-title">' + escapeHtml(lesson.motorTitle || 'มอเตอร์ 3 เฟส') + '</text>');
    parts.push('<text x="876" y="678" class="wb-motor-status">' + escapeHtml(motorStatus) + '</text>');
    parts.push('<text x="876" y="700" class="wb-comp-sub">' + escapeHtml(motorSub) + '</text>');
    parts.push('<text x="876" y="724" class="cab-pwr-status">' + escapeHtml(pwrLineText) + '</text>');
    parts.push('<text x="876" y="748" class="cab-comp-sub cab-motor-note">ขั้วสีทอง = สายกำลัง 3~ · ขั้วสีเงิน = สายควบคุม 220V</text>');

    return '<svg class="workbench-svg cabinet-svg" viewBox="0 0 1240 820" aria-label="ตู้คอนโทรลเสมือนจริง 2 ฝั่ง">' + parts.join('') + '</svg>';
}
