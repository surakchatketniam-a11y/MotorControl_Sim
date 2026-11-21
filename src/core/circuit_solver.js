// ==============================================================
// MotorControl_Sim - Core: Pure Circuit Graph Solver & Grader
// จำลองการไหลของกระแสไฟ 220VAC ตรวจลัดวงจร (L-N Short), Self-holding, Interlock และตรวจงานอัตโนมัติ
// ==============================================================

function isContactClosed(contact, inputs, coils) {
    switch (contact.type) {
        case 'overload_nc': return !inputs.overloadTripped;
        case 'overload_no': return Boolean(inputs.overloadTripped);
        case 'stop_nc': return !inputs.stopPressed;
        case 'start_no': return Boolean(inputs.startPressed);
        case 'rev_no': return Boolean(inputs.revPressed);
        case 'selector_man': return inputs.selectorMode === 'MAN';
        case 'selector_auto': return inputs.selectorMode === 'AUTO';
        case 'flow_no': return Boolean(inputs.flowActive);
        case 'flow_nc': return !inputs.flowActive;
        case 'float_no': return Boolean(inputs.tankLow);
        case 'float_nc': return !inputs.tankLow;
        case 'coil_no': return Boolean(coils[contact.coil]);
        case 'coil_nc': return !coils[contact.coil];
        case 'timer_nc': return !inputs.t1TimedOut;
        case 'timer_no': return Boolean(inputs.t1TimedOut);
        default: return false;
    }
}

function buildAdjacency(lesson, wires, inputs, coils) {
    var adj = {};
    function addEdge(a, b) {
        if (!adj[a]) adj[a] = [];
        if (!adj[b]) adj[b] = [];
        adj[a].push(b);
        adj[b].push(a);
    }
    (wires || []).forEach(function (w) {
        if (w && w.from && w.to) addEdge(w.from, w.to);
    });
    (lesson.contacts || []).forEach(function (c) {
        if (isContactClosed(c, inputs, coils)) addEdge(c.from, c.to);
    });
    return adj;
}

function bfsReachable(adj, startNode) {
    var visited = {};
    var queue = [startNode];
    visited[startNode] = true;
    while (queue.length > 0) {
        var cur = queue.shift();
        var nexts = adj[cur] || [];
        for (var i = 0; i < nexts.length; i++) {
            var n = nexts[i];
            if (!visited[n]) {
                visited[n] = true;
                queue.push(n);
            }
        }
    }
    return visited;
}

function filterActiveWires(lesson, wires) {
    var validTermMap = {};
    ((lesson && lesson.terminals) || []).forEach(function (t) {
        validTermMap[t.id] = true;
    });
    return (wires || []).filter(function (w) {
        return Boolean(w && validTermMap[w.from] && validTermMap[w.to]);
    });
}

// คำนวณสถานะวงจรจริงจากสายที่นักเรียนต่อ + ปุ่มกด + สถานะคอยล์เดิม
function solveCircuit(lesson, wires, inputs, prevCoils, placedComponentIds) {
    var activeLesson = Array.isArray(placedComponentIds)
        ? getEffectiveLesson(lesson, placedComponentIds)
        : lesson;
    var activeWires = Array.isArray(placedComponentIds)
        ? filterActiveWires(activeLesson, wires)
        : (wires || []);

    var inp = inputs || {};
    var powerOn = inp.powerOn !== false;
    var coils = {};
    (lesson.coils || []).forEach(function (c) {
        coils[c.id] = false;
    });
    (activeLesson.coils || []).forEach(function (c) {
        coils[c.id] = Boolean(prevCoils && prevCoils[c.id]);
    });

    if (!powerOn) {
        var offLamps = {};
        (lesson.coils || []).forEach(function (c) { coils[c.id] = false; });
        (lesson.lamps || []).forEach(function (l) { offLamps[l.id] = false; });
        return {
            powerOn: false,
            shortCircuit: false,
            phaseShort: false,
            motorMode: 'POWER_OFF',
            coils: coils,
            lamps: offLamps,
            liveNodes: {},
            neutralNodes: {}
        };
    }

    var shortCircuit = false;
    var liveNodes = {};
    var neutralNodes = {};

    // วนหาจุดเสถียร (รองรับ Self-holding และ NC Interlock)
    for (var pass = 0; pass < 6; pass++) {
        var adj = buildAdjacency(activeLesson, activeWires, inp, coils);
        liveNodes = bfsReachable(adj, 'L');
        neutralNodes = bfsReachable(adj, 'N');

        if (liveNodes['N']) {
            shortCircuit = true;
            (lesson.coils || []).forEach(function (c) { coils[c.id] = false; });
            break;
        }

        var nextCoils = {};
        (lesson.coils || []).forEach(function (c) { nextCoils[c.id] = false; });
        var changed = false;
        (activeLesson.coils || []).forEach(function (c) {
            var on = Boolean((liveNodes[c.a1] && neutralNodes[c.a2]) || (liveNodes[c.a2] && neutralNodes[c.a1]));
            nextCoils[c.id] = on;
            if (nextCoils[c.id] !== coils[c.id]) changed = true;
        });
        coils = nextCoils;
        if (!changed) break;
    }

    var lamps = {};
    (lesson.lamps || []).forEach(function (l) { lamps[l.id] = false; });
    (activeLesson.lamps || []).forEach(function (l) {
        lamps[l.id] = !shortCircuit && Boolean(
            (liveNodes[l.x1] && neutralNodes[l.x2]) ||
            (liveNodes[l.x2] && neutralNodes[l.x1])
        );
    });

    var modeRes = resolveMotorMode(lesson, coils, inp, shortCircuit, lamps);

    return {
        powerOn: true,
        shortCircuit: shortCircuit,
        phaseShort: modeRes.phaseShort,
        motorMode: modeRes.motorMode,
        coils: coils,
        lamps: lamps,
        liveNodes: liveNodes,
        neutralNodes: neutralNodes
    };
}

var MOTOR_MODE_RESOLVERS = {
    dol: function (coils) {
        return { phaseShort: false, motorMode: coils.K1 ? 'RUN' : 'STOPPED' };
    },
    fwd_rev: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if (coils.K1) return { phaseShort: false, motorMode: 'FWD' };
        if (coils.K2) return { phaseShort: false, motorMode: 'REV' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    star_delta: function (coils) {
        if (coils.K2 && coils.K3) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if (coils.K1 && coils.K3) return { phaseShort: false, motorMode: 'STAR' };
        if (coils.K1 && coils.K2) return { phaseShort: false, motorMode: 'DELTA' };
        if (coils.K1) return { phaseShort: false, motorMode: 'NO_WINDING' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    water_pump: function (coils, inp, lamps) {
        if (lamps && lamps.H4) return { phaseShort: false, motorMode: 'DRY_RUN_ALARM' };
        if (coils.K1) return { phaseShort: false, motorMode: 'PUMP_RUN' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    }
};

function resolveMotorMode(lesson, coils, inp, shortCircuit, lamps) {
    if (shortCircuit) return { phaseShort: false, motorMode: 'SHORT_CIRCUIT' };
    if (inp.overloadTripped) return { phaseShort: false, motorMode: 'OVERLOAD' };
    var fn = MOTOR_MODE_RESOLVERS[lesson.id];
    if (fn) return fn(coils, inp, lamps);
    return { phaseShort: false, motorMode: coils.K1 ? 'RUN' : 'STOPPED' };
}

function pushPilotLampChecks(checks, lessonId, standbyState, runStates, olState) {
    var allRunH1 = runStates.every(function (st) { return Boolean(st.lamps && st.lamps.H1); });
    var allRunH2Off = runStates.every(function (st) { return !(st.lamps && st.lamps.H2); });
    var allRunH3Off = runStates.every(function (st) { return !(st.lamps && st.lamps.H3); });

    var h1Ok = !(standbyState.lamps && standbyState.lamps.H1) && allRunH1 && !(olState.lamps && olState.lamps.H1);
    var h2Ok = Boolean(standbyState.lamps && standbyState.lamps.H2) && allRunH2Off;
    var h3Ok = !(standbyState.lamps && standbyState.lamps.H3) && allRunH3Off && Boolean(olState.lamps && olState.lamps.H3);

    var h1Hint = lessonId === 'fwd_rev'
        ? 'ต่อขนาน K1(43-44 NO) และ K2(43-44 NO) จาก F2(96) → H1(X1) และ H1(X2) → N'
        : 'ต่อ K1(A1) → H1(X1) และ H1(X2) → N เพื่อให้ไฟเขียวติดเฉพาะตอนมอเตอร์ทำงาน';
    var h2Hint = lessonId === 'fwd_rev'
        ? 'ต่ออนุกรม F2(96) → K1(31-32 NC) → K2(31-32 NC) → H2(X1) และ H2(X2) → N'
        : 'ต่อ F2(96) → K1(21-22 NC) → H2(X1) และ H2(X2) → N เพื่อให้ไฟแดงติดตอนมอเตอร์หยุด';

    checks.push({
        label: '6. หลอดไฟ H1 (เขียว RUN) ติดเมื่อมอเตอร์ทำงาน และดับเมื่อหยุด/ทริป',
        pass: h1Ok,
        detail: h1Ok ? 'ผ่าน' : h1Hint
    });
    checks.push({
        label: '7. หลอดไฟ H2 (แดง STOP) ติดเมื่อสแตนด์บาย และดับเมื่อมอเตอร์ทำงาน',
        pass: h2Ok,
        detail: h2Ok ? 'ผ่าน' : h2Hint
    });
    checks.push({
        label: '8. หลอดไฟ H3 (เหลือง TRIP) ติดเฉพาะเมื่อโอเวอร์โหลด F2 ทริป (97-98 NO)',
        pass: h3Ok,
        detail: h3Ok ? 'ผ่าน' : 'ต่อ F2(95) → F2(97 NO) → F2(98) → H3(X1) และ H3(X2) → N'
    });
}

var LESSON_GRADERS = {
    dol: function (lesson, wires, s0, checks) {
        var sStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var sHold = solveCircuit(lesson, wires, { powerOn: true, startPressed: false }, sStart.coils);
        var sStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true }, sHold.coils);
        var sOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, sHold.coils);

        checks.push({ label: '2. กด START (S2) แล้ว K1 ทำงาน', pass: !sStart.shortCircuit && sStart.coils.K1 === true, detail: sStart.coils.K1 ? 'ผ่าน' : 'K1 ยังไม่ทำงาน ตรวจสาย L → F2 → S1 → S2 → K1(A1) และ A2 → N' });
        checks.push({ label: '3. ปล่อยปุ่ม START แล้ว K1 ยังล็อกค้าง (Self-Holding 13-14)', pass: !sHold.shortCircuit && sHold.coils.K1 === true, detail: sHold.coils.K1 ? 'ผ่าน' : 'K1 ดับเมื่อปล่อยมือ ลืมต่อหน้าสัมผัสช่วย K1(13-14) ขนานกับ S2' });
        checks.push({ label: '4. กด STOP (S1) แล้วมอเตอร์หยุด', pass: sHold.coils.K1 && !sStop.coils.K1, detail: !sStop.coils.K1 ? 'ผ่าน' : 'ปุ่ม STOP ตัดวงจรไม่ได้ ตรวจการต่ออนุกรม S1 (1-2)' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: sHold.coils.K1 && !sOl.coils.K1, detail: !sOl.coils.K1 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้อนุกรมหน้าวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [sHold], sOl);
    },
    fwd_rev: function (lesson, wires, s0, checks) {
        var fStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var fHold = solveCircuit(lesson, wires, { powerOn: true }, fStart.coils);
        var fInterlock = solveCircuit(lesson, wires, { powerOn: true, revPressed: true }, fHold.coils);
        var fStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true }, fHold.coils);
        var rStart = solveCircuit(lesson, wires, { powerOn: true, revPressed: true }, fStop.coils);
        var rHold = solveCircuit(lesson, wires, { powerOn: true }, rStart.coils);
        var rOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, rHold.coils);

        checks.push({ label: '2. กด FWD (S2) แล้วหมุนเดินหน้าและล็อกค้าง (K1)', pass: fHold.motorMode === 'FWD', detail: fHold.motorMode === 'FWD' ? 'ผ่าน' : 'K1 ไม่ทำงานหรือไม่ล็อกค้าง ตรวจ S2 และ K1(13-14) ผ่าน K2(21-22 NC)' });
        checks.push({ label: '3. ขณะหมุน FWD กด REV (S3) ต้องไม่ลัดวงจร (Interlock K1 NC)', pass: fHold.motorMode === 'FWD' && !fInterlock.phaseShort && fInterlock.motorMode === 'FWD', detail: !fInterlock.phaseShort && fInterlock.motorMode === 'FWD' ? 'ผ่าน' : 'อันตราย! K1 และ K2 ทำงานพร้อมกัน (ลืมต่อ NC Interlock 21-22)' });
        checks.push({ label: '4. กด STOP แล้วกด REV (S3) หมุนถอยหลังและล็อกค้าง (K2)', pass: !fStop.coils.K1 && rHold.motorMode === 'REV', detail: rHold.motorMode === 'REV' ? 'ผ่าน' : 'K2 ไม่ทำงานหรือไม่ล็อกค้าง ตรวจ S3 และ K2(13-14) ผ่าน K1(21-22 NC)' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: rHold.coils.K2 && !rOl.coils.K2 && !rOl.coils.K1, detail: !rOl.coils.K2 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้อนุกรมหน้าวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [fHold, rHold], rOl);
    },
    star_delta: function (lesson, wires, s0, checks) {
        var sdStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, s0.coils);
        var sdStar = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false }, sdStart.coils);
        var sdDelta = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true }, sdStar.coils);
        var sdStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true, t1TimedOut: true }, sdDelta.coils);
        var sdOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true, t1TimedOut: true }, sdDelta.coils);

        checks.push({ label: '2. กด START แล้วเข้าช่วง STAR (K1 + T1 + K3 ทำงาน และล็อกค้าง)', pass: sdStar.motorMode === 'STAR' && sdStar.coils.T1 === true, detail: sdStar.motorMode === 'STAR' && sdStar.coils.T1 ? 'ผ่าน' : 'ตรวจวงจร K1(13-14), T1(A1-A2) และแขนง Star: T1(15-16 NC) → K2(21-22 NC) → K3(A1)' });
        checks.push({ label: '3. ครบเวลา Timer สลับเป็น DELTA (K1 + K2 ทำงาน, K3 ตัด)', pass: sdStar.motorMode === 'STAR' && sdDelta.motorMode === 'DELTA' && !sdDelta.coils.K3 && !sdDelta.phaseShort, detail: sdDelta.motorMode === 'DELTA' ? 'ผ่าน' : 'ตรวจแขนง Delta: T1(15-18 NO) → K3(21-22 NC) → K2(A1)' });
        checks.push({ label: '4. กด STOP (S1) แล้วตัด K1, K2, T1 ทั้งหมด', pass: sdDelta.coils.K1 && !sdStop.coils.K1 && !sdStop.coils.K2 && !sdStop.coils.T1, detail: !sdStop.coils.K1 ? 'ผ่าน' : 'ปุ่ม STOP ตัดวงจรไม่สมบูรณ์' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: sdDelta.coils.K1 && !sdOl.coils.K1 && !sdOl.coils.K2, detail: !sdOl.coils.K1 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้ตัดวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [sdStar, sdDelta], sdOl);
    },
    water_pump: function (lesson, wires, s0, checks) {
        // โหมด MAN: กด START ล็อกค้าง, กด STOP หยุด
        var mStart = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', startPressed: true }, s0.coils);
        var mHold = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN' }, mStart.coils);
        var mStop = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', stopPressed: true }, mHold.coils);

        // โหมด AUTO: น้ำพร่องเริ่มสูบ -> มีน้ำไหลปกติ -> น้ำเต็มตัด -> น้ำแห้งครบเวลาตัดปั๊ม+ALARM
        var aPrime = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: true, flowActive: false, t1TimedOut: false }, {});
        var aFlow = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: true, flowActive: true, t1TimedOut: false }, aPrime.coils);
        var aFull = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: false, flowActive: false, t1TimedOut: false }, aFlow.coils);
        var aDry = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: true, flowActive: false, t1TimedOut: true }, aPrime.coils);
        var aOl = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: true, flowActive: true, overloadTripped: true }, aFlow.coils);

        var manOk = mHold.coils.K1 && mHold.lamps.H1 && !mHold.lamps.H2 && !mStop.coils.K1;
        var primeOk = aPrime.coils.K1 && aPrime.coils.T1 && aPrime.lamps.H1 && !aPrime.lamps.H4;
        var flowOk = aFlow.coils.K1 && !aFlow.coils.T1 && aFlow.lamps.H1 && !aFlow.lamps.H4 && !aFull.coils.K1;
        var dryOk = !aDry.coils.K1 && aDry.coils.T1 && aDry.lamps.H4 && !aDry.lamps.H1;
        var olOk = !aOl.coils.K1 && aOl.lamps.H3 && !aOl.lamps.H1;
        var offLampOk = Boolean(s0.lamps && s0.lamps.H2) && !mHold.lamps.H2 && !aFlow.lamps.H2;

        checks.push({ label: '2. โหมด MAN: กด START แล้วปั๊มทำงานล็อกค้าง (K1 + H1 RUN) และกด STOP หยุดได้', pass: manOk, detail: manOk ? 'ผ่าน' : 'ตรวจสาย SE(MAN) → STOP → START ขนาน K1(13-14) → OL(95-96) → K1(A1) และ H1(X1)' });
        checks.push({ label: '3. โหมด AUTO (เริ่มสูบ): น้ำพร่อง (R2) สั่งปั๊ม K1 เดิน และ Timer T1 เริ่มจับเวลา', pass: primeOk, detail: primeOk ? 'ผ่าน' : 'ตรวจแขนง AUTO: SE(AUTO) → T1(8-5 NC) → R2(9-5 NO) → OL(95) และ R1(9-1 NC) → R2(12-8 NO) → T1(A1)' });
        checks.push({ label: '4. โหมด AUTO (มีน้ำไหล): Flow_SW (R1) ตัดไฟ T1 และสูบต่อจนน้ำเต็มถังตัดเอง', pass: flowOk, detail: flowOk ? 'ผ่าน' : 'ตรวจ R1(9-5 NO) ขนานกับ T1(8-5 NC) และ R1(9-1 NC) ตัดไฟ T1 เมื่อมีน้ำไหล' });
        checks.push({ label: '5. โหมด AUTO (น้ำแห้ง Dry-Run): ครบเวลา T1 ต้องตัดปั๊ม K1 และติดหลอด H4 (ALARM)', pass: dryOk, detail: dryOk ? 'ผ่าน' : 'ตรวจ T1(8-5 NC) ตัดปั๊ม และ T1(A1) → T1(1-3 NO) → H4(X1) เพื่อติดหลอด ALARM' });
        checks.push({ label: '6. โอเวอร์โหลด OL (F2) ทริปตัดปั๊ม K1 และติดหลอด H3 (OL)', pass: olOk, detail: olOk ? 'ผ่าน' : 'ตรวจ OL(95-96 NC) อนุกรมก่อน K1(A1) และ OL(97-98 NO) เข้า H3(X1)' });
        checks.push({ label: '7. หลอด H2 (OFF) ติดเมื่อปั๊มหยุดและดับเมื่อปั๊มทำงาน', pass: offLampOk, detail: offLampOk ? 'ผ่าน' : 'ต่อ L → K1(21-22 NC) → H2(X1) และ H2(X2) → N' });
    }
};

// ตรวจวงจรที่นักเรียนต่ออัตโนมัติทีละเงื่อนไขจริง (ไม่ต้องต่อสายเรียงตามเฉลยเป๊ะ ขอแค่ทำงานถูกต้องปลอดภัย!)
function gradeWiring(lesson, wires, options) {
    var checks = [];
    var opts = options || {};
    var isAssembly = opts.mode === 'assembly';
    var activeLesson = lesson;
    var activeWires = wires || [];

    if (isAssembly) {
        if (typeof opts.requisitionApproved === 'boolean' && !opts.requisitionApproved) {
            checks.push({
                label: '0. เบิกอุปกรณ์จากห้องเครื่องมือและติดตั้งลงตู้ครบถ้วนตามแบบวงจร',
                pass: false,
                detail: 'ยังไม่ผ่านการตรวจใบเบิกห้องเครื่องมือ — กรุณาเลือกเบิกอุปกรณ์ใส่ตะกร้าและยืนยันใบเบิกก่อน'
            });
            activeLesson = getEffectiveLesson(lesson, getFixedComponentIds(lesson));
            activeWires = filterActiveWires(activeLesson, wires);
        } else {
            var placedIds = normalizePlacedComponentIds(lesson, opts.placedComponentIds || []);
            var placedMap = {};
            for (var i = 0; i < placedIds.length; i++) {
                placedMap[placedIds[i]] = true;
            }
            var placeable = getPlaceableComponents(lesson);
            var missingNames = [];
            for (var j = 0; j < placeable.length; j++) {
                if (!placedMap[placeable[j].id]) {
                    missingNames.push(placeable[j].label);
                }
            }
            var installedCount = placeable.length - missingNames.length;
            var allPlaced = missingNames.length === 0;
            checks.push({
                label: '0. เบิกอุปกรณ์จากห้องเครื่องมือและติดตั้งลงตู้ครบถ้วนตามแบบวงจร',
                pass: allPlaced,
                detail: allPlaced
                    ? 'ผ่าน (ผ่านใบเบิกและติดตั้งลงตู้ครบ ' + installedCount + '/' + placeable.length + ' ชิ้น)'
                    : 'ผ่านใบเบิกแล้ว แต่ยังไม่ได้ติดตั้งลงราง/ฝาตู้ (' + installedCount + '/' + placeable.length + ' ชิ้น): ' + missingNames.join(', ')
            });
            activeLesson = getEffectiveLesson(lesson, placedIds);
            activeWires = filterActiveWires(activeLesson, wires);
        }
    }

    // 1. Standby (เปิดไฟ ยังไม่กดปุ่ม)
    var standbyInputs = activeLesson.controls && activeLesson.controls.selector
        ? { powerOn: true, selectorMode: 'OFF' }
        : { powerOn: true };
    var s0 = solveCircuit(activeLesson, activeWires, standbyInputs, {});
    var standbyOk = !s0.shortCircuit && !s0.phaseShort && s0.motorMode === 'STOPPED';
    checks.push({
        label: '1. สถานะสแตนด์บายปลอดภัย (ไม่ลัดวงจรและมอเตอร์ยังไม่หมุนเอง)',
        pass: standbyOk,
        detail: s0.shortCircuit ? 'พบการลัดวงจร L ชน N โดยตรง!' : (standbyOk ? 'ผ่าน' : 'มอเตอร์ทำงานเองก่อนสั่งเดินเครื่อง')
    });

    var grader = LESSON_GRADERS[lesson.id];
    if (grader) grader(activeLesson, activeWires, s0, checks);

    // ตรวจวงจรกำลัง 3 เฟส (Power Wiring) เมื่ออยู่ในโหมดตู้จริง 2 ฝั่งและส่ง powerWires มาด้วย
    if (opts.boardStyle === 'cabinet' && Array.isArray(opts.powerWires)) {
        appendPowerWiringChecks(checks, lesson, opts.powerWires);
    }

    var allPassed = checks.every(function (c) { return c.pass; });
    return { allPassed: allPassed, checks: checks };
}

// ==============================================================
// 3-Phase Power Circuit Schema & Solver (เฟส 2: วงจรกำลัง 380VAC + Terminal Block)
// ==============================================================
function getPowerSchemaForLesson(lesson) {
    var lid = lesson ? lesson.id : 'dol';
    var terminals = [
        { id: 'P_L1', comp: 'PWR', label: 'L1', phase: 'L1', pos: 'bot' },
        { id: 'P_L2', comp: 'PWR', label: 'L2', phase: 'L2', pos: 'bot' },
        { id: 'P_L3', comp: 'PWR', label: 'L3', phase: 'L3', pos: 'bot' },
        { id: 'F2_L1', comp: 'F2', label: '1/L1', pos: 'top' },
        { id: 'F2_L2', comp: 'F2', label: '3/L2', pos: 'top' },
        { id: 'F2_L3', comp: 'F2', label: '5/L3', pos: 'top' },
        { id: 'F2_T1', comp: 'F2', label: '2/T1', pos: 'bot' },
        { id: 'F2_T2', comp: 'F2', label: '4/T2', pos: 'bot' },
        { id: 'F2_T3', comp: 'F2', label: '6/T3', pos: 'bot' }
    ];

    var contacts = [
        { from: 'F2_L1', to: 'F2_T1', type: 'always' },
        { from: 'F2_L2', to: 'F2_T2', type: 'always' },
        { from: 'F2_L3', to: 'F2_T3', type: 'always' }
    ];

    var contactorIds = (lesson && lesson.components || []).filter(function (c) {
        return c.kind === 'contactor';
    }).map(function (c) { return c.id; });

    for (var i = 0; i < contactorIds.length; i++) {
        var cid = contactorIds[i];
        terminals.push({ id: cid + '_L1', comp: cid, label: 'L1', pos: 'top' });
        terminals.push({ id: cid + '_L2', comp: cid, label: 'L2', pos: 'top' });
        terminals.push({ id: cid + '_L3', comp: cid, label: 'L3', pos: 'top' });
        terminals.push({ id: cid + '_T1', comp: cid, label: 'T1', pos: 'bot' });
        terminals.push({ id: cid + '_T2', comp: cid, label: 'T2', pos: 'bot' });
        terminals.push({ id: cid + '_T3', comp: cid, label: 'T3', pos: 'bot' });
        contacts.push({ from: cid + '_L1', to: cid + '_T1', type: 'coil', coil: cid });
        contacts.push({ from: cid + '_L2', to: cid + '_T2', type: 'coil', coil: cid });
        contacts.push({ from: cid + '_L3', to: cid + '_T3', type: 'coil', coil: cid });
    }

    var motorTerminals = [];
    var solutionPowerWires = [];

    if (lid === 'star_delta') {
        motorTerminals = [
            { id: 'TB_U1', comp: 'TB', label: 'U1' },
            { id: 'TB_V1', comp: 'TB', label: 'V1' },
            { id: 'TB_W1', comp: 'TB', label: 'W1' },
            { id: 'TB_U2', comp: 'TB', label: 'U2' },
            { id: 'TB_V2', comp: 'TB', label: 'V2' },
            { id: 'TB_W2', comp: 'TB', label: 'W2' }
        ];
        solutionPowerWires = [
            { from: 'P_L1', to: 'K1_L1', phase: 'L1' },
            { from: 'P_L2', to: 'K1_L2', phase: 'L2' },
            { from: 'P_L3', to: 'K1_L3', phase: 'L3' },
            { from: 'K1_T1', to: 'F2_L1', phase: 'L1' },
            { from: 'K1_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K1_T3', to: 'F2_L3', phase: 'L3' },
            { from: 'F2_T1', to: 'TB_U1', phase: 'L1' },
            { from: 'F2_T2', to: 'TB_V1', phase: 'L2' },
            { from: 'F2_T3', to: 'TB_W1', phase: 'L3' },
            // แขนง Delta (K2): คร่อมต่างเฟส U1-U2=L1-L2, V1-V2=L2-L3, W1-W2=L3-L1
            { from: 'K1_L1', to: 'K2_L1', phase: 'L1' },
            { from: 'K1_L2', to: 'K2_L2', phase: 'L2' },
            { from: 'K1_L3', to: 'K2_L3', phase: 'L3' },
            { from: 'K2_T1', to: 'TB_W2', phase: 'L1' },
            { from: 'K2_T2', to: 'TB_U2', phase: 'L2' },
            { from: 'K2_T3', to: 'TB_V2', phase: 'L3' },
            // แขนง Star (K3): ชอร์ตจุดร่วมด้านบน K3_L1-L2-L3 และต่อขาออกเข้า U2-V2-W2
            { from: 'K3_L1', to: 'K3_L2', phase: 'STAR' },
            { from: 'K3_L2', to: 'K3_L3', phase: 'STAR' },
            { from: 'K3_T1', to: 'TB_U2', phase: 'L2' },
            { from: 'K3_T2', to: 'TB_V2', phase: 'L3' },
            { from: 'K3_T3', to: 'TB_W2', phase: 'L1' }
        ];
    } else if (lid === 'fwd_rev') {
        motorTerminals = [
            { id: 'TB_U', comp: 'TB', label: 'U' },
            { id: 'TB_V', comp: 'TB', label: 'V' },
            { id: 'TB_W', comp: 'TB', label: 'W' }
        ];
        solutionPowerWires = [
            { from: 'P_L1', to: 'K1_L1', phase: 'L1' },
            { from: 'P_L2', to: 'K1_L2', phase: 'L2' },
            { from: 'P_L3', to: 'K1_L3', phase: 'L3' },
            // สลับเฟส L1 <-> L3 ที่ K2 (REV)
            { from: 'K1_L1', to: 'K2_L3', phase: 'L1' },
            { from: 'K1_L2', to: 'K2_L2', phase: 'L2' },
            { from: 'K1_L3', to: 'K2_L1', phase: 'L3' },
            { from: 'K1_T1', to: 'F2_L1', phase: 'L1' },
            { from: 'K1_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K1_T3', to: 'F2_L3', phase: 'L3' },
            { from: 'K2_T1', to: 'F2_L1', phase: 'L3' },
            { from: 'K2_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K2_T3', to: 'F2_L3', phase: 'L1' },
            { from: 'F2_T1', to: 'TB_U', phase: 'L1' },
            { from: 'F2_T2', to: 'TB_V', phase: 'L2' },
            { from: 'F2_T3', to: 'TB_W', phase: 'L3' }
        ];
    } else {
        // DOL & Water Pump
        motorTerminals = [
            { id: 'TB_U', comp: 'TB', label: 'U' },
            { id: 'TB_V', comp: 'TB', label: 'V' },
            { id: 'TB_W', comp: 'TB', label: 'W' }
        ];
        solutionPowerWires = [
            { from: 'P_L1', to: 'K1_L1', phase: 'L1' },
            { from: 'P_L2', to: 'K1_L2', phase: 'L2' },
            { from: 'P_L3', to: 'K1_L3', phase: 'L3' },
            { from: 'K1_T1', to: 'F2_L1', phase: 'L1' },
            { from: 'K1_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K1_T3', to: 'F2_L3', phase: 'L3' },
            { from: 'F2_T1', to: 'TB_U', phase: 'L1' },
            { from: 'F2_T2', to: 'TB_V', phase: 'L2' },
            { from: 'F2_T3', to: 'TB_W', phase: 'L3' }
        ];
    }

    for (var m = 0; m < motorTerminals.length; m++) {
        terminals.push(motorTerminals[m]);
    }

    return {
        terminals: terminals,
        motorTerminals: motorTerminals,
        contacts: contacts,
        solutionPowerWires: solutionPowerWires
    };
}

function inferPowerWirePhase(fromId, toId) {
    var s = String(fromId || '') + ' ' + String(toId || '');
    if (/_L1\b|_T1\b|_U1?\b/.test(s)) return 'L1';
    if (/_L2\b|_T2\b|_V1?\b/.test(s)) return 'L2';
    if (/_L3\b|_T3\b|_W1?\b/.test(s)) return 'L3';
    return 'L1';
}

function getPhaseSequenceDirection(pU, pV, pW) {
    if (!pU || !pV || !pW) return 'NONE';
    if (pU === pV || pV === pW || pU === pW) return 'INVALID';
    var seq = pU + '-' + pV + '-' + pW;
    if (seq === 'L1-L2-L3' || seq === 'L2-L3-L1' || seq === 'L3-L1-L2') return 'FWD';
    return 'REV';
}

function solvePowerCircuit(lesson, powerWires, coils, powerOn) {
    var schema = getPowerSchemaForLesson(lesson);
    if (!powerOn) {
        return {
            powerOn: false,
            phaseShort: false,
            powerState: 'POWER_OFF',
            nodePhases: {},
            motorPhases: {}
        };
    }

    var adj = {};
    function addEdge(a, b) {
        if (!adj[a]) adj[a] = [];
        if (!adj[b]) adj[b] = [];
        adj[a].push(b);
        adj[b].push(a);
    }

    var validTerms = {};
    schema.terminals.forEach(function (t) { validTerms[t.id] = true; });
    (powerWires || []).forEach(function (w) {
        if (w && validTerms[w.from] && validTerms[w.to]) addEdge(w.from, w.to);
    });
    schema.contacts.forEach(function (ct) {
        if (ct.type === 'always' || (ct.type === 'coil' && coils && coils[ct.coil])) {
            addEdge(ct.from, ct.to);
        }
    });

    var r1 = bfsReachable(adj, 'P_L1');
    var r2 = bfsReachable(adj, 'P_L2');
    var r3 = bfsReachable(adj, 'P_L3');

    var phaseShort = Boolean(r1['P_L2'] || r1['P_L3'] || r2['P_L3']);
    var nodePhases = {};
    schema.terminals.forEach(function (t) {
        var hits = [];
        if (r1[t.id]) hits.push('L1');
        if (r2[t.id]) hits.push('L2');
        if (r3[t.id]) hits.push('L3');
        if (hits.length > 1) phaseShort = true;
        if (hits.length === 1) nodePhases[t.id] = hits[0];
        else if (hits.length > 1) nodePhases[t.id] = 'SHORT';
    });

    var motorPhases = {};
    schema.motorTerminals.forEach(function (mt) {
        motorPhases[mt.id] = nodePhases[mt.id] || null;
    });

    if (phaseShort) {
        return { powerOn: true, phaseShort: true, powerState: 'PHASE_SHORT', nodePhases: nodePhases, motorPhases: motorPhases };
    }

    var powerState = 'NO_POWER';
    if (lesson.id === 'star_delta') {
        var u1 = motorPhases.TB_U1;
        var v1 = motorPhases.TB_V1;
        var w1 = motorPhases.TB_W1;
        var u2 = motorPhases.TB_U2;
        var v2 = motorPhases.TB_V2;
        var w2 = motorPhases.TB_W2;
        var top3Ok = getPhaseSequenceDirection(u1, v1, w1) !== 'NONE' && getPhaseSequenceDirection(u1, v1, w1) !== 'INVALID';
        if (top3Ok) {
            var rU2 = bfsReachable(adj, 'TB_U2');
            var starShorted = Boolean(rU2['TB_V2'] && rU2['TB_W2']) && !u2 && !v2 && !w2;
            var bot3Ok = getPhaseSequenceDirection(u2, v2, w2) !== 'NONE' && getPhaseSequenceDirection(u2, v2, w2) !== 'INVALID';
            if (starShorted) {
                powerState = 'STAR_3PHASE';
            } else if (bot3Ok && u1 !== u2 && v1 !== v2 && w1 !== w2) {
                powerState = 'DELTA_3PHASE';
            } else {
                powerState = 'NO_WINDING';
            }
        } else if (u1 || v1 || w1) {
            powerState = 'PHASE_LOSS';
        }
    } else {
        var dir = getPhaseSequenceDirection(motorPhases.TB_U, motorPhases.TB_V, motorPhases.TB_W);
        if (dir === 'FWD') powerState = 'FWD_3PHASE';
        else if (dir === 'REV') powerState = 'REV_3PHASE';
        else if (motorPhases.TB_U || motorPhases.TB_V || motorPhases.TB_W) powerState = 'PHASE_LOSS';
    }

    return {
        powerOn: true,
        phaseShort: false,
        powerState: powerState,
        nodePhases: nodePhases,
        motorPhases: motorPhases
    };
}

function appendPowerWiringChecks(checks, lesson, powerWires) {
    var pStandby = solvePowerCircuit(lesson, powerWires, {}, true);
    var standbySafe = !pStandby.phaseShort && pStandby.powerState === 'NO_POWER';
    checks.push({
        label: 'P1. วงจรกำลัง 3 เฟส: สแตนด์บายปลอดภัย (ไม่ลัดวงจรเฟสและยังไม่มีไฟออกมอเตอร์)',
        pass: standbySafe,
        detail: pStandby.phaseShort
            ? 'พบการลัดวงจรระหว่างเฟส L1/L2/L3!'
            : (standbySafe ? 'ผ่าน' : 'มีไฟ 3 เฟสออกไปยัง Terminal Block โดยไม่ผ่าน Contactor')
    });

    if (lesson.id === 'fwd_rev') {
        var pFwd = solvePowerCircuit(lesson, powerWires, { K1: true, K2: false }, true);
        var pRev = solvePowerCircuit(lesson, powerWires, { K1: false, K2: true }, true);
        var fwdOk = !pFwd.phaseShort && (pFwd.powerState === 'FWD_3PHASE' || pFwd.powerState === 'REV_3PHASE');
        var revOk = !pRev.phaseShort && (pRev.powerState === 'FWD_3PHASE' || pRev.powerState === 'REV_3PHASE') && pRev.powerState !== pFwd.powerState;
        checks.push({
            label: 'P2. วงจรกำลัง 3 เฟส: K1 จ่ายไฟครบ 3 เฟส และ K2 สลับเฟสกลับทางหมุนได้จริง',
            pass: fwdOk && revOk,
            detail: (fwdOk && revOk)
                ? 'ผ่าน (K1 เดินหน้า · K2 สลับเฟสกลับทางหมุนถูกต้อง)'
                : (!fwdOk ? 'ตรวจสาย L1-L2-L3 จาก MCCB → K1 → F2 → TB(U,V,W)' : 'K2 ยังไม่ได้สลับคู่เฟส (เช่น L1↔L3) ทำให้มอเตอร์หมุนทิศทางเดิม')
        });
    } else if (lesson.id === 'star_delta') {
        var pStar = solvePowerCircuit(lesson, powerWires, { K1: true, K3: true, K2: false }, true);
        var pDelta = solvePowerCircuit(lesson, powerWires, { K1: true, K2: true, K3: false }, true);
        var starOk = !pStar.phaseShort && pStar.powerState === 'STAR_3PHASE';
        var deltaOk = !pDelta.phaseShort && pDelta.powerState === 'DELTA_3PHASE';
        checks.push({
            label: 'P2. วงจรกำลัง 3 เฟส: ช่วง Star (K1+K3) ชอร์ตจุดร่วม U2-V2-W2 และช่วง Delta (K1+K2) คร่อมต่างเฟสครบ',
            pass: starOk && deltaOk,
            detail: (starOk && deltaOk)
                ? 'ผ่าน (Star Y และ Delta Δ ถูกต้องปลอดภัย)'
                : (!starOk ? 'ตรวจสาย Star: จัมพ์ K3(L1-L2-L3) เป็นจุดร่วมและต่อ K3(T1-T2-T3) เข้า TB(U2-V2-W2)' : 'ตรวจสาย Delta: K2 ต้องจ่ายเฟสให้ U2-V2-W2 ต่างเฟสกับ U1-V1-W1 (ไม่ชอร์ตเฟสเดียวกัน)')
        });
    } else {
        var pRun = solvePowerCircuit(lesson, powerWires, { K1: true }, true);
        var runOk = !pRun.phaseShort && (pRun.powerState === 'FWD_3PHASE' || pRun.powerState === 'REV_3PHASE');
        checks.push({
            label: 'P2. วงจรกำลัง 3 เฟส: เมื่อ K1 ทำงาน จ่ายไฟครบ 3 เฟสผ่าน F2 ออก Terminal Block (U, V, W)',
            pass: runOk,
            detail: runOk
                ? 'ผ่าน (มอเตอร์ได้รับไฟ 3 เฟสครบถ้วน)'
                : (pRun.phaseShort ? 'พบการลัดวงจรระหว่างเฟส!' : 'ต่อสาย L1, L2, L3 จาก MCCB → K1(L1-L3/T1-T3) → F2 → TB(U, V, W)')
        });
    }
}
