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

// คำนวณสถานะวงจรจริงจากสายที่นักเรียนต่อ + ปุ่มกด + สถานะคอยล์เดิม
function solveCircuit(lesson, wires, inputs, prevCoils) {
    var inp = inputs || {};
    var powerOn = inp.powerOn !== false;
    var coils = Object.assign({}, prevCoils || {});
    (lesson.coils || []).forEach(function (c) {
        if (coils[c.id] === undefined) coils[c.id] = false;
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
        var adj = buildAdjacency(lesson, wires, inp, coils);
        liveNodes = bfsReachable(adj, 'L');
        neutralNodes = bfsReachable(adj, 'N');

        if (liveNodes['N']) {
            shortCircuit = true;
            (lesson.coils || []).forEach(function (c) { coils[c.id] = false; });
            break;
        }

        var nextCoils = {};
        var changed = false;
        (lesson.coils || []).forEach(function (c) {
            var on = Boolean((liveNodes[c.a1] && neutralNodes[c.a2]) || (liveNodes[c.a2] && neutralNodes[c.a1]));
            nextCoils[c.id] = on;
            if (nextCoils[c.id] !== coils[c.id]) changed = true;
        });
        coils = nextCoils;
        if (!changed) break;
    }

    var lamps = {};
    (lesson.lamps || []).forEach(function (l) {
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
function gradeWiring(lesson, wires) {
    var checks = [];

    // 1. Standby (เปิดไฟ ยังไม่กดปุ่ม)
    var standbyInputs = lesson.controls && lesson.controls.selector
        ? { powerOn: true, selectorMode: 'OFF' }
        : { powerOn: true };
    var s0 = solveCircuit(lesson, wires, standbyInputs, {});
    var standbyOk = !s0.shortCircuit && !s0.phaseShort && s0.motorMode === 'STOPPED';
    checks.push({
        label: '1. สถานะสแตนด์บายปลอดภัย (ไม่ลัดวงจรและมอเตอร์ยังไม่หมุนเอง)',
        pass: standbyOk,
        detail: s0.shortCircuit ? 'พบการลัดวงจร L ชน N โดยตรง!' : (standbyOk ? 'ผ่าน' : 'มอเตอร์ทำงานเองก่อนสั่งเดินเครื่อง')
    });

    var grader = LESSON_GRADERS[lesson.id];
    if (grader) grader(lesson, wires, s0, checks);

    var allPassed = checks.every(function (c) { return c.pass; });
    return { allPassed: allPassed, checks: checks };
}
