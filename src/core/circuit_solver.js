// ==============================================================
// MotorControl_Sim - Core: Pure Circuit Graph Solver & Grader
// จำลองการไหลของกระแสไฟ 220VAC ตรวจลัดวงจร (L-N Short), Self-holding, Interlock และตรวจงานอัตโนมัติ
// ==============================================================

function isContactClosed(contact, inputs, coils) {
    switch (contact.type) {
        case 'overload_nc': return !inputs.overloadTripped;
        case 'overload_no': return Boolean(inputs.overloadTripped);
        case 'stop_nc': return !inputs.stopPressed;
        case 'stop2_nc': return !inputs.stop2Pressed;
        case 'start_no': return Boolean(inputs.startPressed);
        case 'start2_no': return Boolean(inputs.start2Pressed);
        case 'rev_no': return Boolean(inputs.revPressed);
        case 'jog_no': return Boolean(inputs.jogPressed);
        case 'jog_nc': return !inputs.jogPressed && !inputs.jogReleasing;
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

function buildAdjacency(lesson, wires, inputs, coils, fault) {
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
        if (fault && fault.type === 'contact_open' && fault.contactId === c.id) {
            return;
        }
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

// คำนวณสถานะวงจรจริงจากสายที่นักเรียนต่อ + ปุ่มกด + สถานะคอยล์เดิม (+ รองรับ fault injection สำหรับโหมดฝึกซ่อมบำรุง)
function solveCircuit(lesson, wires, inputs, prevCoils, placedComponentIds, fault) {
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
        var adj = buildAdjacency(activeLesson, activeWires, inp, coils, fault);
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
            var coilBroken = Boolean(fault && fault.type === 'coil_open' && fault.coilId === c.id);
            var on = !coilBroken && Boolean((liveNodes[c.a1] && neutralNodes[c.a2]) || (liveNodes[c.a2] && neutralNodes[c.a1]));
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
    },
    jogging: function (coils, inp) {
        if (coils.K1) return { phaseShort: false, motorMode: inp.jogPressed ? 'JOG' : 'RUN' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    sequential: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: false, motorMode: 'SEQ_BOTH' };
        if (coils.K1) return { phaseShort: false, motorMode: 'SEQ_M1' };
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
    },
    jogging: function (lesson, wires, s0, checks) {
        var rStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var rHold = solveCircuit(lesson, wires, { powerOn: true }, rStart.coils);
        var rStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true }, rHold.coils);
        var jPress = solveCircuit(lesson, wires, { powerOn: true, jogPressed: true }, rStop.coils);
        var jMid = solveCircuit(lesson, wires, { powerOn: true, jogPressed: false, jogReleasing: true }, jPress.coils);
        var jRel = solveCircuit(lesson, wires, { powerOn: true, jogPressed: false }, jMid.coils);
        var rOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, rHold.coils);

        checks.push({ label: '2. กด RUN (S2) แล้ว K1 ทำงานและล็อกค้าง (Self-Holding ผ่าน S3 NC)', pass: rHold.coils.K1 === true && !rHold.shortCircuit, detail: rHold.coils.K1 ? 'ผ่าน' : 'ตรวจสาย S2(3) → K1(13-14) → S3(1-2 NC) → S2(4) → K1(A1)' });
        checks.push({ label: '3. กด JOG (S3) แล้วมอเตอร์หมุนเฉพาะตอนกดค้าง และปล่อยมือต้องหยุดทันที', pass: jPress.coils.K1 === true && jRel.coils.K1 === false, detail: (jPress.coils.K1 && !jRel.coils.K1) ? 'ผ่าน' : (!jPress.coils.K1 ? 'กด JOG แล้ว K1 ไม่ทำงาน ตรวจ S3(3-4 NO) → K1(A1)' : 'ปล่อย JOG แล้ว K1 ยังล็อกค้าง! ลืมอนุกรม S3(1-2 NC) ในแขนง Self-Holding K1(13-14)') });
        checks.push({ label: '4. กด STOP (S1) แล้วมอเตอร์หยุดทำงาน', pass: rHold.coils.K1 && !rStop.coils.K1, detail: !rStop.coils.K1 ? 'ผ่าน' : 'ปุ่ม STOP (S1) ตัดวงจรไม่ได้' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: rHold.coils.K1 && !rOl.coils.K1, detail: !rOl.coils.K1 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้อนุกรมหน้าวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [rHold], rOl);
    },
    sequential: function (lesson, wires, s0, checks) {
        var sqStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, s0.coils);
        var sqM1 = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false }, sqStart.coils);
        var sqBoth = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true }, sqM1.coils);
        var sqStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true, t1TimedOut: true }, sqBoth.coils);
        var sqOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true, t1TimedOut: true }, sqBoth.coils);

        checks.push({ label: '2. กด START แล้ว M1 (K1) + Timer T1 ทำงานและล็อกค้าง (M2 ยังไม่เดิน)', pass: sqM1.coils.K1 === true && sqM1.coils.T1 === true && sqM1.coils.K2 === false, detail: (sqM1.coils.K1 && sqM1.coils.T1 && !sqM1.coils.K2) ? 'ผ่าน' : 'ตรวจวงจร K1(13-14) และ T1(A1-A2) โดย K2 ต้องรอ T1(15-18 NO)' });
        checks.push({ label: '3. ครบเวลา Timer T1 แล้ว M2 (K2) เดินตามอัตโนมัติ (K1 + K2 เดินพร้อมกัน)', pass: sqBoth.coils.K1 === true && sqBoth.coils.K2 === true, detail: (sqBoth.coils.K1 && sqBoth.coils.K2) ? 'ผ่าน' : 'ตรวจแขนง M2: K1(14) → T1(15-18 NO) → K2(A1) และ K2(A2) → N' });
        checks.push({ label: '4. กด STOP (S1) แล้วตัด K1, K2, T1 ทั้งหมด', pass: sqBoth.coils.K1 && !sqStop.coils.K1 && !sqStop.coils.K2 && !sqStop.coils.T1, detail: !sqStop.coils.K1 && !sqStop.coils.K2 ? 'ผ่าน' : 'ปุ่ม STOP ตัดวงจรไม่ครบทุกคอยล์' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: sqBoth.coils.K1 && !sqOl.coils.K1 && !sqOl.coils.K2, detail: !sqOl.coils.K1 && !sqOl.coils.K2 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้ตัดวงจรควบคุมทั้งหมด' });
        pushPilotLampChecks(checks, lesson.id, s0, [sqM1, sqBoth], sqOl);
    },
    two_station: function (lesson, wires, s0, checks) {
        var s1Start = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var s1Hold = solveCircuit(lesson, wires, { powerOn: true }, s1Start.coils);
        var s1Stop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true }, s1Hold.coils);
        var s2Start = solveCircuit(lesson, wires, { powerOn: true, start2Pressed: true }, s1Stop.coils);
        var s2Hold = solveCircuit(lesson, wires, { powerOn: true }, s2Start.coils);
        var s2Stop = solveCircuit(lesson, wires, { powerOn: true, stop2Pressed: true }, s2Hold.coils);
        var sOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, s2Hold.coils);

        checks.push({ label: '2. กด START 1 (S2) แล้ว K1 ทำงานล็อกค้าง และกด STOP 1 (S1) หยุดได้', pass: s1Hold.coils.K1 === true && !s1Stop.coils.K1, detail: (s1Hold.coils.K1 && !s1Stop.coils.K1) ? 'ผ่าน' : 'ตรวจวงจรจุดที่ 1: S1(1-2 NC) → S2(3-4 NO) ขนาน K1(13-14)' });
        checks.push({ label: '3. กด START 2 (S4) แล้ว K1 ทำงานล็อกค้าง (ขนานปุ่ม START)', pass: s2Hold.coils.K1 === true && !s2Hold.shortCircuit, detail: s2Hold.coils.K1 ? 'ผ่าน' : 'ลืมต่อปุ่ม START 2 (S4: 3-4 NO) ขนานกับ START 1 (S2)' });
        checks.push({ label: '4. กด STOP 2 (S3) แล้วตัดวงจรหยุดมอเตอร์ได้ (อนุกรมปุ่ม STOP)', pass: s2Hold.coils.K1 === true && !s2Stop.coils.K1, detail: !s2Stop.coils.K1 ? 'ผ่าน' : 'ลืมต่อปุ่ม STOP 2 (S3: 1-2 NC) อนุกรมกับ STOP 1 (S1)' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: s2Hold.coils.K1 && !sOl.coils.K1, detail: !sOl.coils.K1 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้อนุกรมหน้าวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [s1Hold, s2Hold], sOl);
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
    } else if (lid === 'sequential') {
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
            // แขนง M2 (K2)
            { from: 'K1_L1', to: 'K2_L1', phase: 'L1' },
            { from: 'K1_L2', to: 'K2_L2', phase: 'L2' },
            { from: 'K1_L3', to: 'K2_L3', phase: 'L3' },
            { from: 'K2_T1', to: 'TB_U2', phase: 'L1' },
            { from: 'K2_T2', to: 'TB_V2', phase: 'L2' },
            { from: 'K2_T3', to: 'TB_W2', phase: 'L3' }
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
    } else if (lesson.id === 'sequential') {
        var m1Ok = getPhaseSequenceDirection(motorPhases.TB_U1, motorPhases.TB_V1, motorPhases.TB_W1);
        var m2Ok = getPhaseSequenceDirection(motorPhases.TB_U2, motorPhases.TB_V2, motorPhases.TB_W2);
        var hasM1 = m1Ok === 'FWD' || m1Ok === 'REV';
        var hasM2 = m2Ok === 'FWD' || m2Ok === 'REV';
        if (hasM1 && hasM2) powerState = 'SEQ_BOTH_3PHASE';
        else if (hasM1) powerState = 'SEQ_M1_3PHASE';
        else if (motorPhases.TB_U1 || motorPhases.TB_V1 || motorPhases.TB_W1 || motorPhases.TB_U2 || motorPhases.TB_V2 || motorPhases.TB_W2) powerState = 'PHASE_LOSS';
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
    } else if (lesson.id === 'sequential') {
        var pM1 = solvePowerCircuit(lesson, powerWires, { K1: true, K2: false }, true);
        var pBoth = solvePowerCircuit(lesson, powerWires, { K1: true, K2: true }, true);
        var m1Ok = !pM1.phaseShort && pM1.powerState === 'SEQ_M1_3PHASE';
        var bothOk = !pBoth.phaseShort && pBoth.powerState === 'SEQ_BOTH_3PHASE';
        checks.push({
            label: 'P2. วงจรกำลัง 3 เฟส: K1 จ่ายไฟเข้า M1 (U1-V1-W1) และ K2 จ่ายไฟเข้า M2 (U2-V2-W2) ครบ 3 เฟส',
            pass: m1Ok && bothOk,
            detail: (m1Ok && bothOk)
                ? 'ผ่าน (M1 และ M2 ได้รับไฟ 3 เฟสครบถ้วน)'
                : (!m1Ok ? 'ตรวจสาย M1: MCCB → K1 → F2 → TB(U1,V1,W1)' : 'ตรวจสาย M2: K1(L1-L3) → K2(L1-L3) และ K2(T1-T3) → TB(U2,V2,W2)')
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

// ==============================================================
// โหมดฝึกซ่อมบำรุง / หาจุดเสีย (Troubleshooting & Fault Injection)
// ==============================================================
var FAULT_SCENARIOS_BY_LESSON = {
    dol: [
        {
            id: 'dol_latch_open',
            type: 'contact_open',
            contactId: 'c_K1_NO',
            title: 'หน้าสัมผัสช่วย K1 (13-14 NO) สกปรก/ไม่ต่อวงจร',
            symptom: 'กดปุ่ม START (S2) แล้วมอเตอร์หมุนและไฟเขียว H1 ติด แต่พอปล่อยมือจากปุ่ม START มอเตอร์ดับทันที',
            probeHint: 'ลองเปิดเบรกเกอร์แล้วกด START สังเกตการทำงานของวงจรล็อกสถานะ (Self-Holding) ที่ขนานกับ S2',
            explanation: 'เมื่อหน้าสัมผัสช่วย K1 (13-14 NO) ไม่ต่อ ไฟจะไหลผ่านได้เฉพาะตอนกด S2 ค้างไว้ พอปล่อยมือวงจรก็ขาดและ K1 หลุดทันที'
        },
        {
            id: 'dol_f2_nc_open',
            type: 'contact_open',
            contactId: 'c_F2',
            title: 'หน้าสัมผัสโอเวอร์โหลด F2 (95-96 NC) ขาดใน',
            symptom: 'เปิดเบรกเกอร์แล้วไฟแดง STOP (H2) ไม่ติด และกดปุ่ม START (S2) เงียบสนิททั้งระบบ',
            probeHint: 'เปิดเบรกเกอร์แล้วคลิกวัดไฟที่ขั้ว F2_95 เทียบกับ F2_96 (ควรมีไฟ 220V ทั้งสองฝั่ง)',
            explanation: 'F2 (95-96 NC) ต่ออนุกรมอยู่หน้าสุดของวงจรควบคุม เมื่อขาดในทำให้ไฟ 220V ไปไม่ถึงทั้งปุ่มกดและหลอดไฟ STOP (H2)'
        },
        {
            id: 'dol_k1_coil_open',
            type: 'coil_open',
            coilId: 'K1',
            title: 'คอยล์แมกเนติก K1 (A1-A2) ขาดใน',
            symptom: 'ไฟแดง H2 ติดปกติ แต่พอกด START (S2) หลอดไฟเขียว H1 ติดชั่วคราวแล้วดับ ส่วนคอยล์ K1 ไม่ดูดและมอเตอร์ไม่หมุน',
            probeHint: 'สังเกตว่าหลอด H1 ที่ต่อขนานกับ K1(A1) ติดได้ตอนกด START แปลว่าไฟมาถึงขั้ว A1 แล้ว แต่ทำไม K1 ไม่ดูด?',
            explanation: 'ไฟ 220V จ่ายมาถึงขั้ว K1(A1) และมีนิวทรัลที่ A2 ครบ (สังเกตจาก H1 ติด) แต่ขดลวดคอยล์ K1 ขาดในจึงไม่เกิดสนามแม่เหล็กดูดหน้าสัมผัส'
        },
        {
            id: 'dol_s1_nc_open',
            type: 'contact_open',
            contactId: 'c_S1',
            title: 'ปุ่มหยุด S1 (1-2 NC) ค้างเปิดวงจร',
            symptom: 'เปิดเบรกเกอร์แล้วไฟแดง STOP (H2) ติดปกติ แต่พอกดปุ่ม START (S2) มอเตอร์ไม่ทำงานและไฟเขียว H1 ไม่ติด',
            probeHint: 'เปิดเบรกเกอร์แล้วคลิกวัดไฟที่ขั้ว S1_1 เทียบกับ S1_2 และ S2_3',
            explanation: 'ไฟผ่าน F2 (95-96) มาถึง H2 และ S1_1 แล้ว แต่หน้าสัมผัส S1 (1-2 NC) เปิดค้างทำให้ไฟไปไม่ถึงปุ่ม START (S2)'
        }
    ],
    fwd_rev: [
        {
            id: 'fr_k1_nc_open',
            type: 'contact_open',
            contactId: 'c_K1_NC',
            title: 'หน้าสัมผัส Interlock K1 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'กดเดินหน้า FWD (S2) มอเตอร์หมุนและล็อกค้างได้ปกติ แต่พอกด STOP แล้วสั่งถอยหลัง REV (S3) มอเตอร์ไม่ทำงาน',
            probeHint: 'ในแขนงคอยล์ K2 (REV) มีหน้าสัมผัส NC ของคอยล์ใดอนุกรมป้องกันการชนกันอยู่?',
            explanation: 'หน้าสัมผัส Interlock K1 (21-22 NC) ที่อนุกรมก่อนเข้าคอยล์ K2 (A1) เปิดขาดใน ทำให้ไม่สามารถสั่งเดินเครื่อง REV ได้แม้ K1 หยุดแล้ว'
        },
        {
            id: 'fr_k2_latch_open',
            type: 'contact_open',
            contactId: 'c_K2_NO',
            title: 'หน้าสัมผัสช่วย K2 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'เดินหน้า FWD ล็อกค้างปกติ แต่พอกดถอยหลัง REV (S3) มอเตอร์หมุนเฉพาะตอนกดค้าง ปล่อยมือแล้วดับทันที',
            probeHint: 'ทดสอบกด REV (S3) แล้วสังเกตว่าทำไม K2 ไม่ล็อกค้างเหมือน K1',
            explanation: 'หน้าสัมผัสช่วย Self-Holding K2 (13-14 NO) ที่ต่อขนานกับปุ่ม S3 ไม่ต่อวงจร ทำให้ K2 หลุดทันทีเมื่อปล่อยปุ่ม REV'
        },
        {
            id: 'fr_k2_coil_open',
            type: 'coil_open',
            coilId: 'K2',
            title: 'คอยล์แมกเนติก K2 (REV) ขาดใน',
            symptom: 'เดินหน้า FWD ได้ปกติ แต่กด REV (S3) แล้วเงียบสนิททั้งที่วัดไฟถึงขั้ว K2_A1 ปกติ',
            probeHint: 'ลองกด REV (S3) และเช็กว่าไฟมาถึงฝั่ง K2 หรือคอยล์ K2 ไม่ทำงาน',
            explanation: 'ขดลวดคอยล์ K2 (A1-A2) ขาดภายใน ทำให้ไม่สามารถดูดหน้าสัมผัสเพื่อหมุนถอยหลังได้'
        }
    ],
    star_delta: [
        {
            id: 'sd_t1_coil_open',
            type: 'coil_open',
            coilId: 'T1',
            title: 'คอยล์ไทเมอร์ T1 (A1-A2) เสีย/ขาดใน',
            symptom: 'กด START แล้วมอเตอร์สตาร์ทแบบ STAR (Y) ได้ปกติ แต่นาฬิกา Timer ไม่ยอมนับเวลาและไม่เปลี่ยนเป็น DELTA (Δ)',
            probeHint: 'กด START แล้วสังเกตสถานะคอยล์ T1 และหน้าจอตัวเลข Timer ว่าเริ่มนับถอยหลังหรือไม่',
            explanation: 'คอยล์ Timer T1 ขาดใน จึงไม่เริ่มนับเวลาหน่วง ส่งผลให้หน้าสัมผัส T1(15-16 NC) ค้างอยู่ที่โหมด STAR ตลอดเวลา'
        },
        {
            id: 'sd_t1_no_open',
            type: 'contact_open',
            contactId: 'c_T1_NO',
            title: 'หน้าสัมผัสหน่วงเวลา T1 (15-18 NO) เสียไม่ต่อ',
            symptom: 'สตาร์ทแบบ STAR และ Timer นับถอยหลังปกติ แต่พอครบเวลา 0.0s แล้ว K3 ตัดแต่ K2 (Delta) ไม่ทำงาน (ค้าง K1 ONLY)',
            probeHint: 'รอจน Timer นับครบ 0.0s แล้วดูว่าทำไมไฟไม่ผ่านจาก T1(15) ออก T1(18) ไปเข้า K2',
            explanation: 'เมื่อครบเวลา T1(15-16 NC) เปิดตัด K3 ตามปกติ แต่หน้าสัมผัส T1(15-18 NO) เสียไม่ยอมปิด ทำให้ไฟไปไม่ถึงคอยล์ K2 (Delta)'
        },
        {
            id: 'sd_k3_coil_open',
            type: 'coil_open',
            coilId: 'K3',
            title: 'คอยล์แมกเนติก K3 (Star - Y) ขาดใน',
            symptom: 'กด START แล้ว K1 และ Timer T1 ทำงาน แต่ไม่เข้าโหมด STAR (ขึ้น K1 ONLY) จนครบเวลาแล้วจึงกระโดดเข้า DELTA ทันที',
            probeHint: 'กด START ช่วง 5 วินาทีแรก สังเกตว่าคอยล์ไหนที่ควรทำงานคู่กับ K1 และ T1 แต่กลับดับอยู่',
            explanation: 'คอยล์ K3 (Star) ขาดใน ทำให้ไม่สามารถปิดจุดร่วม Star ในช่วงออกตัวได้ มอเตอร์จึงรอจนครบเวลาแล้วค่อยเข้า Delta'
        }
    ],
    water_pump: [
        {
            id: 'wp_r2_no_open',
            type: 'contact_open',
            contactId: 'c_R2_NO1',
            title: 'หน้าสัมผัสรีเลย์ลูกลอย R2 (9-5 NO) ไม่ต่อวงจร',
            symptom: 'บิด SE ไปโหมด MAN ปั๊มเดินปกติ แต่บิดเป็น AUTO และจำลองน้ำพร่อง (Float_SW ON) ปั๊มกลับไม่ยอมเริ่มสูบน้ำ',
            probeHint: 'บิดเป็น AUTO + เปิด Float_SW (น้ำพร่อง) แล้วเช็กไฟที่ขั้ว R2_9 เทียบกับ R2_5',
            explanation: 'หน้าสัมผัส R2 (9-5 NO) ที่ทำหน้าที่สั่งปั๊ม K1 เดินเมื่อน้ำพร่องไม่ยอมปิดวงจร ทำให้โหมด AUTO สั่งสูบน้ำไม่ได้'
        },
        {
            id: 'wp_r1_nc_open',
            type: 'contact_open',
            contactId: 'c_R1_NC',
            title: 'หน้าสัมผัสรีเลย์ Flow_SW R1 (9-1 NC) ขาดใน',
            symptom: 'โหมด AUTO น้ำพร่องปั๊มเดินได้ แต่เมื่อจำลองน้ำแห้ง (Flow_SW OFF) ตัวตั้งเวลา T1 ไม่ยอมนับเวลาป้องกันน้ำแห้ง',
            probeHint: 'บิด AUTO + เปิด Float_SW (น้ำพร่อง) + ปิด Flow_SW (น้ำแห้ง) แล้ววัดไฟที่ R1_9 เทียบกับ R1_1',
            explanation: 'แขนงจ่ายไฟให้ Timer T1 ต้องผ่าน R1 (9-1 NC) ขณะไม่มีน้ำไหล เมื่อหน้าสัมผัสนี้ขาดใน T1 จึงไม่ทำงานและไม่ตัดปั๊มเมื่อน้ำแห้ง'
        },
        {
            id: 'wp_t1_no_open',
            type: 'contact_open',
            contactId: 'c_T1_NO',
            title: 'หน้าสัมผัสไทเมอร์ T1 (1-3 NO) เสียไม่ต่อ',
            symptom: 'โหมด AUTO น้ำแห้งครบเวลาแล้ว T1 ตัดปั๊ม K1 ได้ถูกต้อง แต่หลอดไฟแจ้งเตือน H4 (ALARM) ไม่ยอมติด',
            probeHint: 'รอจน Timer T1 นับครบ 0.0s แล้ววัดไฟที่ขั้ว T1_1 เทียบกับ T1_3 และ H4_X1',
            explanation: 'หน้าสัมผัส T1 (1-3 NO) สำหรับจ่ายไฟเข้าหลอด H4 (ALARM) เสียไม่ปิดเมื่อครบเวลา ทำให้ตัดปั๊มได้แต่ไม่มีไฟสัญญาณแจ้งเตือน'
        }
    ],
    jogging: [
        {
            id: 'jog_s3_nc_open',
            type: 'contact_open',
            contactId: 'c_S3_NC',
            title: 'หน้าสัมผัสปุ่ม JOG S3 (1-2 NC) ไม่ต่อวงจร',
            symptom: 'กด JOG (S3) มอเตอร์หมุนแล้วปล่อยหยุดปกติ แต่พอกด RUN (S2) เพื่อเดินต่อเนื่อง ปล่อยมือแล้วมอเตอร์กลับดับเหมือน JOG',
            probeHint: 'ตรวจแขนง Self-Holding ของ K1(13-14) ที่วิ่งผ่านหน้าสัมผัส NC ของปุ่ม S3 (1-2)',
            explanation: 'เมื่อ S3(1-2 NC) เปิดขาดใน แขนงล็อกสถานะ K1(13-14) จะขาดตลอดเวลา ทำให้ปุ่ม RUN ไม่สามารถล็อกค้างได้'
        },
        {
            id: 'jog_s3_no_open',
            type: 'contact_open',
            contactId: 'c_S3_NO',
            title: 'หน้าสัมผัสปุ่ม JOG S3 (3-4 NO) เสียไม่ต่อ',
            symptom: 'กด RUN (S2) เดินต่อเนื่องปกติ แต่พอกดปุ่ม JOG (S3) มอเตอร์ไม่หมุน (เงียบสนิท)',
            probeHint: 'ลองกด S3 (JOG) แล้วตรวจสอบว่าไฟผ่านขั้ว S3_3 ออก S3_4 ไปเข้า K1(A1) หรือไม่',
            explanation: 'หน้าสัมผัส S3(3-4 NO) ที่จ่ายไฟตรงเข้าคอยล์ K1 ตอนกด JOG เสียไม่ปิดวงจร จึงไม่สามารถเดินเครื่องแบบ JOG ได้'
        },
        {
            id: 'jog_k1_coil_open',
            type: 'coil_open',
            coilId: 'K1',
            title: 'คอยล์แมกเนติก K1 (A1-A2) ขาดใน',
            symptom: 'กดได้ทั้ง RUN และ JOG ไฟเขียว H1 ติดชั่วคราว แต่คอยล์ K1 ไม่ดูดและมอเตอร์ไม่หมุนเลย',
            probeHint: 'ไฟมาถึง K1(A1) แล้ว (สังเกตจากหลอด H1 ติดตอนกดปุ่ม) แต่คอยล์ K1 ไม่ทำงาน',
            explanation: 'ขดลวดคอยล์ K1 ขาดภายใน ทำให้ไม่สามารถสร้างแรงดูดแม่เหล็กได้ทั้งโหมด RUN และ JOG'
        }
    ],
    sequential: [
        {
            id: 'seq_t1_coil_open',
            type: 'coil_open',
            coilId: 'T1',
            title: 'คอยล์ไทเมอร์ T1 (A1-A2) เสีย/ขาดใน',
            symptom: 'กด START แล้วมอเตอร์ตัวที่ 1 (K1) เดินและล็อกค้างปกติ แต่ Timer ไม่ยอมนับถอยหลังและมอเตอร์ตัวที่ 2 (K2) ไม่ยอมเดินตาม',
            probeHint: 'กด START แล้วสังเกตสถานะคอยล์ T1 และหน้าจอตัวเลขนับถอยหลัง',
            explanation: 'คอยล์ Timer T1 ขาดใน จึงไม่เริ่มจับเวลาและไม่สั่งปิดหน้าสัมผัส T1(15-18 NO) เพื่อสตาร์ท K2'
        },
        {
            id: 'seq_t1_no_open',
            type: 'contact_open',
            contactId: 'c_T1_NO',
            title: 'หน้าสัมผัสหน่วงเวลา T1 (15-18 NO) เสียไม่ต่อ',
            symptom: 'M1 (K1) เดินปกติและ Timer T1 นับถอยหลังจนครบ 0.0s แต่ M2 (K2) ยังไม่ยอมทำงาน',
            probeHint: 'รอจน Timer นับครบ 0.0s แล้ววัดไฟที่ขั้ว T1_15 เทียบกับ T1_18 และ K2_A1',
            explanation: 'หน้าสัมผัส T1(15-18 NO) เสียไม่ปิดเมื่อครบเวลา ทำให้ไฟ 220V ไม่สามารถจ่ายไปยังคอยล์ K2 (M2) ได้'
        },
        {
            id: 'seq_k2_coil_open',
            type: 'coil_open',
            coilId: 'K2',
            title: 'คอยล์แมกเนติก K2 (M2) ขาดใน',
            symptom: 'M1 เดินและ Timer ครบเวลา 0.0s แล้ว วัดไฟที่ขั้ว K2_A1 ได้ 220 VAC ปกติ แต่ K2 ไม่ยอมดูด',
            probeHint: 'รอครบเวลา 0.0s แล้วจิ้มวัดไฟที่ K2_A1 (ถ้าได้ 220 VAC แต่ K2 ไม่ทำงาน แสดงว่าตัวคอยล์เองเสีย)',
            explanation: 'ขดลวดคอยล์ K2 ขาดภายใน แม้ไฟ 220V จาก T1(18) จะจ่ายมาถึง K2(A1) แล้วก็ตาม'
        }
    ],
    two_station: [
        {
            id: 'ts_s3_nc_open',
            type: 'contact_open',
            contactId: 'c_S3',
            title: 'ปุ่มหยุดจุดที่ 2 S3 (STOP 2: 1-2 NC) ขาดใน',
            symptom: 'ไฟแดง STOP ติดปกติ แต่กด START ทั้งจุดที่ 1 (S2) และจุดที่ 2 (S4) มอเตอร์ไม่ทำงานเลย',
            probeHint: 'เปิดเบรกเกอร์แล้ววัดไฟที่ S1_2, S3_1 เทียบกับ S3_2',
            explanation: 'ปุ่ม STOP ทั้ง 2 จุดต่ออนุกรมกัน เมื่อ S3(1-2 NC) ขาดใน ไฟ 220V จึงไปไม่ถึงทั้ง S2 และ S4'
        },
        {
            id: 'ts_s4_no_open',
            type: 'contact_open',
            contactId: 'c_S4',
            title: 'ปุ่มสตาร์ทจุดที่ 2 S4 (START 2: 3-4 NO) เสียไม่ต่อ',
            symptom: 'กด START 1 (S2) เดินเครื่องและหยุดจากทั้ง 2 จุดได้ปกติ แต่กด START 2 (S4) มอเตอร์ไม่ยอมสตาร์ท',
            probeHint: 'เปรียบเทียบการกด S2 (จุด 1) กับ S4 (จุด 2) ที่ต่อขนานกันอยู่',
            explanation: 'หน้าสัมผัส S4 (3-4 NO) เสียไม่ปิดเมื่อกด ทำให้สั่งสตาร์ทจากจุดที่ 2 ไม่ได้ในขณะที่จุดที่ 1 ยังใช้งานได้ปกติ'
        },
        {
            id: 'ts_k1_latch_open',
            type: 'contact_open',
            contactId: 'c_K1_NO',
            title: 'หน้าสัมผัสช่วย K1 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'กดสตาร์ทได้ทั้งจุดที่ 1 (S2) และจุดที่ 2 (S4) แต่พอปล่อยมือจากปุ่มมอเตอร์ดับทันทีทั้ง 2 จุด',
            probeHint: 'สังเกตว่าทำไมกดค้างแล้วหมุนได้ทั้ง 2 จุด แต่ไม่ยอมล็อกสถานะ (Self-Holding)',
            explanation: 'หน้าสัมผัสช่วย K1 (13-14 NO) ที่ทำหน้าที่ล็อกสถานะร่วมของทั้ง 2 จุดไม่ต่อวงจร จึงไม่สามารถเดินเครื่องต่อเนื่องได้'
        }
    ]
};

function getFaultScenariosForLesson(lesson) {
    var lid = lesson ? lesson.id : 'dol';
    return FAULT_SCENARIOS_BY_LESSON[lid] || FAULT_SCENARIOS_BY_LESSON.dol;
}

function getFaultById(lesson, faultId) {
    var list = getFaultScenariosForLesson(lesson);
    for (var i = 0; i < list.length; i++) {
        if (list[i].id === faultId) return list[i];
    }
    return list[0] || null;
}

function probeTerminalVoltage(sim, termId) {
    if (!sim || !termId) {
        return { termId: termId || '', voltage: '0 VAC', state: 'OFF', detail: 'ยังไม่ได้เลือกจุดวัด' };
    }
    if (!sim.powerOn) {
        return { termId: termId, voltage: '0 VAC', state: 'OFF', detail: 'เบรกเกอร์ปิดอยู่ — เปิดเบรกเกอร์ 220V ก่อนวัดแรงดัน' };
    }
    if (sim.shortCircuit) {
        return { termId: termId, voltage: 'SHORT!', state: 'DANGER', detail: 'ตรวจพบการลัดวงจร L ชน N' };
    }
    if (sim.liveNodes && sim.liveNodes[termId]) {
        return { termId: termId, voltage: '220 VAC', state: 'LIVE', detail: 'มีไฟเลี้ยง (Live 220VAC)' };
    }
    if (sim.neutralNodes && sim.neutralNodes[termId]) {
        return { termId: termId, voltage: '0 VAC', state: 'NEUTRAL', detail: 'ต่อถึงสายนิวทรัล (N · 0V)' };
    }
    return { termId: termId, voltage: '0 VAC', state: 'OPEN', detail: 'ไฟมาไม่ถึง / วงจรเปิด (Open Circuit)' };
}

function checkTroubleshootingDiagnosis(activeFault, chosenFaultId) {
    if (!activeFault) {
        return { correct: false, message: 'ไม่พบโจทย์อาการเสียในบทเรียนนี้' };
    }
    if (!chosenFaultId) {
        return { correct: false, message: 'กรุณาเลือกสาเหตุของจุดเสียก่อนส่งคำวินิจฉัย' };
    }
    if (activeFault.id === chosenFaultId) {
        return {
            correct: true,
            message: 'วินิจฉัยถูกต้อง! ซ่อมจุดเสียเรียบร้อยแล้ว — ลองกดปุ่มควบคุมเพื่อทดสอบว่าวงจรกลับมาทำงานปกติ',
            explanation: activeFault.explanation
        };
    }
    return {
        correct: false,
        message: 'ยังไม่ตรงกับจุดเสียจริง — ' + activeFault.probeHint
    };
}
