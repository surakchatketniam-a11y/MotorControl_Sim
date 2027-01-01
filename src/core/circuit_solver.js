// ==============================================================
// MotorControl_Sim - Core: Pure Circuit Graph Solver & Grader
// จำลองการไหลของกระแสไฟ 220VAC ตรวจลัดวงจร (L-N Short), Self-holding, Interlock และตรวจงานอัตโนมัติ
// ==============================================================

function isContactClosed(contact, inputs, coils) {
    switch (contact.type) {
        case 'overload_nc': return !inputs.overloadTripped;
        case 'overload_no': return Boolean(inputs.overloadTripped);
        case 'overload2_nc': return !inputs.overload2Tripped;
        case 'overload2_no': return Boolean(inputs.overload2Tripped);
        case 'stop_nc': return !inputs.stopPressed;
        case 'stop_no': return Boolean(inputs.stopPressed);
        case 'stop2_nc': return !inputs.stop2Pressed;
        case 'start_no': return Boolean(inputs.startPressed);
        case 'start_nc': return !inputs.startPressed;
        case 'start2_no': return Boolean(inputs.start2Pressed);
        case 'rev_no': return Boolean(inputs.revPressed);
        case 'rev_nc': return !inputs.revPressed;
        case 'jog_no': return Boolean(inputs.jogPressed);
        case 'jog_nc': return !inputs.jogPressed && !inputs.jogReleasing;
        case 'selector_man': return inputs.selectorMode === 'MAN';
        case 'selector_auto': return inputs.selectorMode === 'AUTO';
        case 'ls1_nc': return !inputs.ls1Tripped;
        case 'ls2_nc': return !inputs.ls2Tripped;
        case 'pressure_nc': return !inputs.pressureFull;
        case 'flow_no': return Boolean(inputs.flowActive);
        case 'flow_nc': return !inputs.flowActive;
        case 'float_no': return Boolean(inputs.tankLow);
        case 'float_nc': return !inputs.tankLow;
        case 'coil_no': return Boolean(coils[contact.coil]);
        case 'coil_nc': return !coils[contact.coil];
        case 'timer_nc': return !inputs.t1TimedOut;
        case 'timer_no': return Boolean(inputs.t1TimedOut);
        case 'timer2_nc': return !inputs.t2TimedOut;
        case 'timer2_no': return Boolean(inputs.t2TimedOut);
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

// คืนสถานะเปิด/ปิด (true = CLOSED, false = OPEN) ของหน้าสัมผัสทุกตัวจากคำสั่งและสถานะคอยล์
// ใช้ isContactClosed ร่วมกับแผงมาตรฐาน (ไม่รวม fault เพื่อไม่เปิดเผยจุดเสียบนแบบวงจรอ้างอิง)
function getContactStates(lesson, inputs, coils) {
    var states = {};
    var contacts = (lesson && Array.isArray(lesson.contacts)) ? lesson.contacts : [];
    var inp = inputs || {};
    var coilMap = coils || {};
    for (var i = 0; i < contacts.length; i++) {
        var c = contacts[i];
        if (!c || !c.id) continue;
        states[c.id] = Boolean(isContactClosed(c, inp, coilMap));
    }
    return states;
}

// คำนวณทิศทางการไหลของไฟฝั่ง L (ออกจากขั้ว L ตามระยะ BFS ที่เพิ่มขึ้น) เพื่อใช้แสดงแอนิเมชันช่วยสอน
// หมายเหตุ: ไฟ AC สลับทิศจริง แต่สมมติทิศ L -> โหลด เพื่อให้นักเรียนไล่วงจรได้เข้าใจง่าย
function computeCurrentFlow(lesson, wires, inputs, coils, placedComponentIds, fault) {
    var activeLesson = Array.isArray(placedComponentIds)
        ? getEffectiveLesson(lesson, placedComponentIds)
        : lesson;
    var activeWires = Array.isArray(placedComponentIds)
        ? filterActiveWires(activeLesson, wires)
        : (wires || []);
    var inp = inputs || {};
    if (inp.powerOn === false) {
        return { powerOn: false, shortCircuit: false, distances: {}, wireFlows: [], contactFlows: [], waitingNodes: [] };
    }

    var validTerms = {};
    ((activeLesson && activeLesson.terminals) || []).forEach(function (t) {
        validTerms[t.id] = true;
    });

    var adj = buildAdjacency(activeLesson, activeWires, inp, coils || {}, fault);
    var dist = { L: 0 };
    var queue = ['L'];
    while (queue.length > 0) {
        var cur = queue.shift();
        var d = dist[cur];
        var nexts = adj[cur] || [];
        for (var i = 0; i < nexts.length; i++) {
            var n = nexts[i];
            if (dist[n] === undefined) {
                dist[n] = d + 1;
                queue.push(n);
            }
        }
    }

    var shortCircuit = dist['N'] !== undefined;
    var wireFlows = (wires || []).map(function (w, idx) {
        if (!w || !validTerms[w.from] || !validTerms[w.to]) {
            return { idx: idx, active: false, direction: 0 };
        }
        var da = dist[w.from];
        var db = dist[w.to];
        if (da === undefined || db === undefined || da === db) {
            return { idx: idx, active: false, direction: 0 };
        }
        return {
            idx: idx,
            active: true,
            direction: da < db ? 1 : -1,
            from: da < db ? w.from : w.to,
            to: da < db ? w.to : w.from
        };
    });

    var contactFlows = ((activeLesson && activeLesson.contacts) || []).map(function (c) {
        var broken = Boolean(fault && fault.type === 'contact_open' && fault.contactId === c.id);
        var closed = !broken && isContactClosed(c, inp, coils || {});
        var da = dist[c.from];
        var db = dist[c.to];
        var active = closed && da !== undefined && db !== undefined && da !== db;
        return {
            id: c.id,
            active: active,
            closed: closed,
            from: (active && da > db) ? c.to : c.from,
            to: (active && da > db) ? c.from : c.to,
            direction: active ? (da < db ? 1 : -1) : 0
        };
    });

    // จุดรอ: ขั้วที่มีไฟจาก L มาถึงแล้ว แต่ติดหน้าสัมผัสที่เปิดอยู่
    var waitingMap = {};
    var waitingNodes = [];
    ((activeLesson && activeLesson.contacts) || []).forEach(function (c) {
        var broken = Boolean(fault && fault.type === 'contact_open' && fault.contactId === c.id);
        var closed = !broken && isContactClosed(c, inp, coils || {});
        if (closed) return;
        var aLive = dist[c.from] !== undefined;
        var bLive = dist[c.to] !== undefined;
        if (aLive && !bLive && !waitingMap[c.from]) {
            waitingMap[c.from] = true;
            waitingNodes.push({ termId: c.from, contactId: c.id });
        } else if (bLive && !aLive && !waitingMap[c.to]) {
            waitingMap[c.to] = true;
            waitingNodes.push({ termId: c.to, contactId: c.id });
        }
    });

    return {
        powerOn: true,
        shortCircuit: shortCircuit,
        distances: dist,
        wireFlows: wireFlows,
        contactFlows: contactFlows,
        waitingNodes: waitingNodes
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
    },
    limit_switch: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if (coils.K1) return { phaseShort: false, motorMode: 'FWD' };
        if (coils.K2) return { phaseShort: false, motorMode: 'REV' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    manual_sequential: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: false, motorMode: 'SEQ_BOTH' };
        if (coils.K1) return { phaseShort: false, motorMode: 'SEQ_M1' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    air_compressor: function (coils) {
        return { phaseShort: false, motorMode: coils.K1 ? 'COMP_RUN' : 'STOPPED' };
    },
    seq_stop: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: false, motorMode: 'SEQ_BOTH' };
        if (coils.K1) return { phaseShort: false, motorMode: 'SEQ_STOP_WAIT' };
        if (coils.K2) return { phaseShort: false, motorMode: 'SEQ_M2_ONLY' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    auto_cyclic: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if (coils.K1) return { phaseShort: false, motorMode: 'FWD' };
        if (coils.K2) return { phaseShort: false, motorMode: 'REV' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    duty_standby: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: false, motorMode: 'SEQ_BOTH' };
        if (coils.K1) return { phaseShort: false, motorMode: 'PUMP1_RUN' };
        if (coils.K2) return { phaseShort: false, motorMode: 'PUMP2_RUN' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    fwd_rev_pb: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if (coils.K1) return { phaseShort: false, motorMode: 'FWD' };
        if (coils.K2) return { phaseShort: false, motorMode: 'REV' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    dc_brake: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if (coils.K2) return { phaseShort: false, motorMode: 'BRAKING' };
        if (coils.K1) return { phaseShort: false, motorMode: 'RUN' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    fwd_rev_sd: function (coils) {
        if ((coils.K1 && coils.K2) || (coils.K3 && coils.K4)) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if ((coils.K1 || coils.K2) && coils.K3) return { phaseShort: false, motorMode: 'STAR' };
        if ((coils.K1 || coils.K2) && coils.K4) return { phaseShort: false, motorMode: 'DELTA' };
        if (coils.K1 || coils.K2) return { phaseShort: false, motorMode: 'NO_WINDING' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    }
};

function resolveMotorMode(lesson, coils, inp, shortCircuit, lamps) {
    if (shortCircuit) return { phaseShort: false, motorMode: 'SHORT_CIRCUIT' };
    var fn = MOTOR_MODE_RESOLVERS[lesson.id];
    var resolved = fn ? fn(coils, inp, lamps) : { phaseShort: false, motorMode: coils.K1 ? 'RUN' : 'STOPPED' };
    if (resolved.phaseShort) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
    if (inp.overloadTripped && lesson.id !== 'duty_standby') return { phaseShort: false, motorMode: 'OVERLOAD' };
    return resolved;
}

// จำแนกสาเหตุการตัดเบรกเกอร์ตามลำดับความสำคัญที่แน่นอน:
// 1. CONTROL_SHORT (L ชน N ในวงจรควบคุม — ตัดไฟควบคุมก่อน จึงต้องตรวจเป็นอันดับแรก)
// 2. CONTACTOR_CONFLICT (คอยล์ที่ห้ามทำงานร่วมกันดูดพร้อมกันในวงจรควบคุม)
// 3. POWER_PHASE_SHORT (วงจรกำลัง 3 เฟสลัดระหว่างเฟส เฉพาะเมื่อเปิดโหมดตู้)
// หมายเหตุ: Overload Trip (F2/F3) ไม่ถือเป็น Breaker Trip
function classifyBreakerTrip(sim, powerSim, checkPower) {
    if (sim && sim.shortCircuit) return 'CONTROL_SHORT';
    if (sim && sim.phaseShort) return 'CONTACTOR_CONFLICT';
    if (checkPower && powerSim && powerSim.phaseShort) return 'POWER_PHASE_SHORT';
    return null;
}

function pushPilotLampChecks(checks, lessonId, standbyState, runStates, olState) {
    var allRunH1 = runStates.every(function (st) { return Boolean(st.lamps && st.lamps.H1); });
    var allRunH2Off = runStates.every(function (st) { return !(st.lamps && st.lamps.H2); });
    var allRunH3Off = runStates.every(function (st) { return !(st.lamps && st.lamps.H3); });

    var h1Ok = !(standbyState.lamps && standbyState.lamps.H1) && allRunH1 && !(olState.lamps && olState.lamps.H1);
    var h2Ok = Boolean(standbyState.lamps && standbyState.lamps.H2) && allRunH2Off;
    var h3Ok = !(standbyState.lamps && standbyState.lamps.H3) && allRunH3Off && Boolean(olState.lamps && olState.lamps.H3);

    var isFwdRevLamp = lessonId === 'fwd_rev' || lessonId === 'limit_switch' || lessonId === 'fwd_rev_pb' || lessonId === 'dc_brake' || lessonId === 'fwd_rev_sd';
    var h1Hint = isFwdRevLamp
        ? 'ต่อขนาน K1(43-44 NO) และ K2(43-44 NO) จาก F2(96) → H1(X1) และ H1(X2) → N'
        : 'ต่อ K1(A1) → H1(X1) และ H1(X2) → N เพื่อให้ไฟเขียวติดเฉพาะตอนมอเตอร์ทำงาน';
    var h2Hint = isFwdRevLamp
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
    },
    limit_switch: function (lesson, wires, s0, checks) {
        var fStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var fHold = solveCircuit(lesson, wires, { powerOn: true }, fStart.coils);
        var fInterlock = solveCircuit(lesson, wires, { powerOn: true, revPressed: true }, fHold.coils);
        var fLs1 = solveCircuit(lesson, wires, { powerOn: true, ls1Tripped: true }, fHold.coils);
        var rStartWhileLs1 = solveCircuit(lesson, wires, { powerOn: true, ls1Tripped: true, revPressed: true }, fLs1.coils);
        var rHold = solveCircuit(lesson, wires, { powerOn: true }, rStartWhileLs1.coils);
        var rLs2 = solveCircuit(lesson, wires, { powerOn: true, ls2Tripped: true }, rHold.coils);
        var rOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, rHold.coils);

        var fwdAndInterlockOk = fHold.motorMode === 'FWD' && !fInterlock.phaseShort && fInterlock.motorMode === 'FWD';
        var ls1Ok = fHold.motorMode === 'FWD' && !fLs1.coils.K1 && rHold.motorMode === 'REV';
        var ls2Ok = rHold.motorMode === 'REV' && !rLs2.coils.K2 && !rLs2.coils.K1;

        checks.push({ label: '2. กด FWD (S2) ล็อกค้าง (K1) และมี NC Interlock ป้องกันกด REV ชนกัน', pass: fwdAndInterlockOk, detail: fwdAndInterlockOk ? 'ผ่าน' : 'ตรวจแขนง FWD: S2 || K1(13-14) → LS1(1-2 NC) → K2(21-22 NC) → K1(A1)' });
        checks.push({ label: '3. ชนสุดทาง FWD (LS1) ต้องตัด K1 ทันที และยังสั่งถอยกลับ REV (S3) ได้', pass: ls1Ok, detail: ls1Ok ? 'ผ่าน' : 'ต้องอนุกรม LS1(1-2 NC) เฉพาะในแขนง K1 เพื่อให้ตัดเฉพาะทางเดินหน้าแต่ยังสั่งถอยหลัง K2 ได้' });
        checks.push({ label: '4. ชนสุดทาง REV (LS2) ต้องตัด K2 ทันที (ป้องกันชนสุดทางถอยหลัง)', pass: ls2Ok, detail: ls2Ok ? 'ผ่าน' : 'ต้องอนุกรม LS2(1-2 NC) ในแขนง K2 เพื่อตัดมอเตอร์เมื่อชนสุดทางถอยหลัง' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: rHold.coils.K2 && !rOl.coils.K2 && !rOl.coils.K1, detail: !rOl.coils.K2 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้อนุกรมหน้าวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [fHold, rHold], rOl);
    },
    manual_sequential: function (lesson, wires, s0, checks) {
        // ทดสอบกด M2 (S4) ก่อน M1 (K1) -> ต้องห้ามทำงาน!
        var m2TooEarly = solveCircuit(lesson, wires, { powerOn: true, start2Pressed: true }, s0.coils);
        var m1Start = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var m1Hold = solveCircuit(lesson, wires, { powerOn: true }, m1Start.coils);
        var m2Start = solveCircuit(lesson, wires, { powerOn: true, start2Pressed: true }, m1Hold.coils);
        var m2Hold = solveCircuit(lesson, wires, { powerOn: true }, m2Start.coils);
        var sqStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true }, m2Hold.coils);
        var sqOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, m2Hold.coils);

        var interlockOrderOk = !m2TooEarly.shortCircuit && !m2TooEarly.coils.K2 && !m2TooEarly.coils.K1;
        var m1Ok = m1Hold.coils.K1 === true && m1Hold.coils.K2 === false;
        var m2Ok = m2Hold.coils.K1 === true && m2Hold.coils.K2 === true;
        var stopAndOlOk = !sqStop.coils.K1 && !sqStop.coils.K2 && !sqOl.coils.K1 && !sqOl.coils.K2;

        checks.push({ label: '2. ล็อกลำดับสตาร์ท: กด START M2 (S4) ก่อน M1 เดิน ต้องสตาร์ทไม่ได้ (K1 43-44 NO)', pass: interlockOrderOk, detail: interlockOrderOk ? 'ผ่าน' : 'M2 สตาร์ทได้เองก่อน M1! ต้องนำหน้าสัมผัส K1(43-44 NO) มาอนุกรมก่อนเข้าปุ่ม S4' });
        checks.push({ label: '3. กด START M1 (S2) แล้ว K1 ทำงานและล็อกค้าง (M2 ยังไม่เดิน)', pass: m1Ok, detail: m1Ok ? 'ผ่าน' : 'ตรวจแขนง M1: S1(2) → S2(3-4) ขนาน K1(13-14) → K1(A1)' });
        checks.push({ label: '4. เมื่อ M1 เดินอยู่ กด START M2 (S4) แล้ว K2 เดินและล็อกค้างพร้อม M1', pass: m2Ok, detail: m2Ok ? 'ผ่าน' : 'ตรวจแขนง M2: K1(43-44 NO) → S4(3-4) ขนาน K2(13-14) → K2(A1)' });
        checks.push({ label: '5. กด STOP (S1) หรือโอเวอร์โหลด F2 ทริป แล้วตัดทั้ง K1 และ K2 พร้อมกัน', pass: m2Ok && stopAndOlOk, detail: stopAndOlOk ? 'ผ่าน' : 'S1 (1-2) หรือ F2 (95-96) ไม่ได้อนุกรมหน้าสุดตัดทั้ง K1 และ K2' });
        pushPilotLampChecks(checks, lesson.id, s0, [m1Hold, m2Hold], sqOl);
    },
    air_compressor: function (lesson, wires, s0, checks) {
        // โหมด MAN: กด START ล็อกค้าง, กด STOP หยุด
        var mStart = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', startPressed: true }, s0.coils);
        var mHold = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN' }, mStart.coils);
        var mStop = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', stopPressed: true }, mHold.coils);

        // โหมด AUTO: แรงดันต่ำ (pressureFull: false) ปั๊มเดินเอง -> แรงดันเต็ม (pressureFull: true) ปั๊มตัดเอง
        var aLow = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', pressureFull: false }, {});
        var aFull = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', pressureFull: true }, aLow.coils);
        var aOl = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', pressureFull: false, overloadTripped: true }, aLow.coils);

        var manOk = mHold.coils.K1 === true && !mStop.coils.K1;
        var autoLowOk = aLow.coils.K1 === true && !aLow.shortCircuit;
        var autoFullOk = aLow.coils.K1 === true && aFull.coils.K1 === false;
        var olOk = aLow.coils.K1 === true && aOl.coils.K1 === false;

        checks.push({ label: '2. โหมด MAN: กด START (S2) ปั๊มลมทำงานล็อกค้าง และกด STOP (S1) หยุดได้', pass: manOk, detail: manOk ? 'ผ่าน' : 'ตรวจแขนง MAN: SE(MAN) → S1(1-2 NC) → S2(3-4 NO) ขนาน K1(13-14) → K1(A1)' });
        checks.push({ label: '3. โหมด AUTO (แรงดันต่ำ): Pressure Switch PS (1-2 NC) สั่งปั๊ม K1 เดินอัตโนมัติ', pass: autoLowOk, detail: autoLowOk ? 'ผ่าน' : 'ตรวจแขนง AUTO: SE(AUTO) → PS(1-2 NC) → K1(A1)' });
        checks.push({ label: '4. โหมด AUTO (แรงดันเต็ม): PS เปิดวงจรตัดปั๊ม K1 หยุดอัตโนมัติ', pass: autoFullOk, detail: autoFullOk ? 'ผ่าน' : 'เมื่อแรงดันเต็ม PS ต้องตัดไฟไม่ให้เข้า K1(A1) (ตรวจว่าไม่ได้ต่อข้าม PS)' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรได้ทั้งโหมด MAN และ AUTO', pass: olOk, detail: olOk ? 'ผ่าน' : 'F2 (95-96) ต้องต่ออนุกรมก่อนเข้าขั้ว SE(C) เพื่อป้องกันทั้งสองโหมด' });
        pushPilotLampChecks(checks, lesson.id, s0, [mHold, aLow], aOl);
    },
    seq_stop: function (lesson, wires, s0, checks) {
        var sqStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, s0.coils);
        var sqBoth = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false }, sqStart.coils);
        var sqStopWait = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true, t1TimedOut: false }, sqBoth.coils);
        var sqWaitHold = solveCircuit(lesson, wires, { powerOn: true, stopPressed: false, t1TimedOut: false }, sqStopWait.coils);
        var sqDone = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true }, sqWaitHold.coils);
        var sqOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true, t1TimedOut: false }, sqBoth.coils);

        var startOk = !sqBoth.shortCircuit && sqBoth.coils.K1 === true && sqBoth.coils.K2 === true && sqBoth.coils.T1 === false;
        var stopWaitOk = sqStopWait.coils.K2 === false && sqStopWait.coils.K1 === true && sqStopWait.coils.T1 === true &&
            sqWaitHold.coils.K2 === false && sqWaitHold.coils.K1 === true && sqWaitHold.coils.T1 === true;
        var doneOk = sqDone.coils.K1 === false && sqDone.coils.K2 === false && sqDone.coils.T1 === false;
        var olOk = sqBoth.coils.K1 && sqBoth.coils.K2 && !sqOl.coils.K1 && !sqOl.coils.K2 && !sqOl.coils.T1;

        checks.push({ label: '2. กด START (S2) แล้ว M1 (K1) และ M2 (K2) เดินพร้อมกันและล็อกค้าง (T1 ยังไม่นับ)', pass: startOk, detail: startOk ? 'ผ่าน' : 'ตรวจวงจร K2(13-14) และ K1 ผ่าน K2(43-44 NO) ขนาน K1(13-14) → T1(15-16 NC) → K1(A1)' });
        checks.push({ label: '3. กด STOP (S1) แล้ว M2 (K2) หยุดทันที แต่ M1 (K1) ยังเดินพร้อม Timer T1 เริ่มนับเวลา', pass: stopWaitOk, detail: stopWaitOk ? 'ผ่าน' : 'ตรวจแขนง K1 จาก F2(96) (ไม่ผ่าน S1) และแขนง T1: F2(96) → K1(43-44 NO) → K2(21-22 NC) → T1(A1)' });
        checks.push({ label: '4. ครบเวลา Timer T1 แล้ว M1 (K1) หยุดตามและระบบกลับสู่ STOP', pass: doneOk, detail: doneOk ? 'ผ่าน' : 'ตรวจ T1(15-16 NC) ที่อนุกรมตัดไฟคอยล์ K1(A1) เมื่อครบเวลา' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดทั้ง M1, M2 และ T1 ทันที', pass: olOk, detail: olOk ? 'ผ่าน' : 'F2 (95-96) ต้องต่ออนุกรมหน้าสุดตัดวงจรควบคุมทั้งหมด' });
        pushPilotLampChecks(checks, lesson.id, s0, [sqBoth, sqWaitHold], sqOl);
    },
    auto_cyclic: function (lesson, wires, s0, checks) {
        var cStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, t1TimedOut: false, t2TimedOut: false }, s0.coils);
        var cFwd = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false, t2TimedOut: false }, cStart.coils);
        var cRev = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true, t2TimedOut: false }, cFwd.coils);
        var cReset = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true, t2TimedOut: true }, cRev.coils);
        var cStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true, t1TimedOut: false, t2TimedOut: false }, cFwd.coils);
        var cOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true, t1TimedOut: false, t2TimedOut: false }, cFwd.coils);

        var fwdOk = !cFwd.shortCircuit && !cFwd.phaseShort && cFwd.coils.R1 && cFwd.coils.K1 && !cFwd.coils.K2 && cFwd.coils.T1 && !cFwd.coils.T2;
        var revOk = !cRev.shortCircuit && !cRev.phaseShort && cRev.coils.R1 && cRev.coils.K2 && !cRev.coils.K1 && cRev.coils.T2;
        var resetOk = cReset.coils.R1 && !cReset.coils.T1;
        var stopAndOlOk = !cStop.coils.R1 && !cStop.coils.K1 && !cStop.coils.K2 && !cStop.coils.T1 &&
            !cOl.coils.R1 && !cOl.coils.K1 && !cOl.coils.K2;

        checks.push({ label: '2. กด START แล้วล็อกรอบ R1 และหมุนเดินหน้า (K1 + T1 ทำงาน, K2 หยุด)', pass: fwdOk, detail: fwdOk ? 'ผ่าน' : 'ตรวจวงจร R1(13-14) และแขนง FWD: R1(A1) → T1(15-16 NC) → K2(21-22 NC) → K1(A1) พร้อม T1' });
        checks.push({ label: '3. ครบเวลา T1 แล้วสลับเป็นถอยหลัง (K2 + T2 ทำงาน, K1 ตัดไม่ชนเฟส)', pass: revOk, detail: revOk ? 'ผ่าน' : 'ตรวจแขนง REV: T1(15-18 NO) → K1(21-22 NC) → K2(A1) → T2(A1)' });
        checks.push({ label: '4. ครบเวลา T2 แล้วตัด T1 เพื่อรีเซ็ตรอบใหม่ (R1 ยังล็อกค้าง)', pass: resetOk, detail: resetOk ? 'ผ่าน' : 'ตรวจสายรีเซ็ต T1: R1(A1) → T2(15-16 NC) → T1(A1)' });
        checks.push({ label: '5. กด STOP (S1) หรือโอเวอร์โหลด F2 ทริปแล้วตัดทั้งระบบ', pass: stopAndOlOk, detail: stopAndOlOk ? 'ผ่าน' : 'S1(1-2) และ F2(95-96) ต้องต่ออนุกรมหน้าคอยล์ R1' });
        pushPilotLampChecks(checks, lesson.id, s0, [cFwd, cRev], cOl);
    },
    duty_standby: function (lesson, wires, s0, checks) {
        var p1Normal = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', overloadTripped: false, overload2Tripped: false }, {});
        var p1Failover = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', overloadTripped: true, overload2Tripped: false }, p1Normal.coils);
        var p2Normal = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', overloadTripped: false, overload2Tripped: false }, {});
        var p2Failover = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', overloadTripped: false, overload2Tripped: true }, p2Normal.coils);
        var bothTrip = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', overloadTripped: true, overload2Tripped: true }, p1Failover.coils);

        var dutyOk = !p1Normal.shortCircuit && p1Normal.coils.K1 && !p1Normal.coils.K2 && !p2Normal.shortCircuit && p2Normal.coils.K2 && !p2Normal.coils.K1;
        var f1Ok = !p1Failover.coils.K1 && p1Failover.coils.K2 && p1Failover.coils.R1 && !p1Failover.coils.R2;
        var f2Ok = p2Failover.coils.K1 && !p2Failover.coils.K2 && p2Failover.coils.R2 && !p2Failover.coils.R1;
        var bothOffOk = !bothTrip.coils.K1 && !bothTrip.coils.K2;
        var runStopLampsOk = !s0.lamps.H1 && s0.lamps.H2 && p1Normal.lamps.H1 && !p1Normal.lamps.H2 && p2Normal.lamps.H1 && !p2Normal.lamps.H2 && !bothTrip.lamps.H1 && bothTrip.lamps.H2;
        var tripLampsOk = !s0.lamps.H3 && !s0.lamps.H4 && p1Failover.lamps.H3 && !p1Failover.lamps.H4 && !p2Failover.lamps.H3 && p2Failover.lamps.H4 && bothTrip.lamps.H3 && bothTrip.lamps.H4;

        checks.push({ label: '2. โหมดเลือกปั๊มหลัก: SE=P1 เดิน K1 เท่านั้น, SE=P2 เดิน K2 เท่านั้น', pass: dutyOk, detail: dutyOk ? 'ผ่าน' : 'ตรวจสาย L → SE(C), SE(P1) → R1(21-22 NC) → K1(A1) และ SE(P2) → R2(21-22 NC) → K2(A1)' });
        checks.push({ label: '3. ปั๊ม 1 ทริป (F2): ตัด K1 และสลับไปเดินปั๊ม 2 สำรอง (K2) อัตโนมัติ', pass: f1Ok, detail: f1Ok ? 'ผ่าน' : 'ตรวจ F2(97-98 NO) → R1(A1) และ SE(P1) → R1(13-14 NO) → R2(21-22 NC) → K2(A1)' });
        checks.push({ label: '4. ปั๊ม 2 ทริป (F3): ตัด K2 และสลับไปเดินปั๊ม 1 สำรอง (K1) อัตโนมัติ', pass: f2Ok, detail: f2Ok ? 'ผ่าน' : 'ตรวจ F3(97-98 NO) → R2(A1) และ SE(P2) → R2(13-14 NO) → R1(21-22 NC) → K1(A1)' });
        checks.push({ label: '5. โอเวอร์โหลดทริปทั้งคู่ (F2+F3) ต้องตัดปั๊มทั้ง 2 ตัว', pass: bothOffOk, detail: bothOffOk ? 'ผ่าน' : 'ต้องต่อ R1(21-22 NC) หน้าคอยล์ K1 และ R2(21-22 NC) หน้าคอยล์ K2' });
        checks.push({ label: '6. หลอดไฟ H1 (RUN) และ H2 (STOP) แสดงสถานะถูกต้องทุกโหมด', pass: runStopLampsOk, detail: runStopLampsOk ? 'ผ่าน' : 'ขนาน K1(43-44) || K2(43-44) → H1 และอนุกรม K1(21-22) → K2(21-22) → H2' });
        checks.push({ label: '7. หลอดไฟ H3 (OL1) และ H4 (OL2) แยกแจ้งเตือนโอเวอร์โหลดแต่ละปั๊มถูกต้อง', pass: tripLampsOk, detail: tripLampsOk ? 'ผ่าน' : 'ต่อ R1(A1) → H3(X1) และ R2(A1) → H4(X1) พร้อมรวม X2 เข้า N' });
    },
    fwd_rev_pb: function (lesson, wires, s0, checks) {
        var fStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var fHold = solveCircuit(lesson, wires, { powerOn: true }, fStart.coils);
        var rSwitch = solveCircuit(lesson, wires, { powerOn: true, revPressed: true }, fHold.coils);
        var rHold = solveCircuit(lesson, wires, { powerOn: true }, rSwitch.coils);
        var bothPress = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, revPressed: true }, s0.coils);
        var rOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, rHold.coils);

        checks.push({ label: '2. กด FWD (S2) แล้วหมุนเดินหน้าและล็อกค้าง (K1)', pass: fHold.motorMode === 'FWD', detail: fHold.motorMode === 'FWD' ? 'ผ่าน' : 'ตรวจแขนง FWD: S1(2) → S3(1-2 NC) → S2(3-4 NO) || K1(13-14) → K2(21-22 NC) → K1(A1)' });
        checks.push({ label: '3. ขณะหมุน FWD กด REV (S3) แล้วสลับเป็น REV ทันทีโดยไม่ลัดวงจร', pass: !rSwitch.phaseShort && rSwitch.motorMode === 'REV' && rHold.motorMode === 'REV', detail: (!rSwitch.phaseShort && rHold.motorMode === 'REV') ? 'ผ่าน' : 'ต้องต่อ S3(1-2 NC) ตัดแขนง FWD และ S2(1-2 NC) ตัดแขนง REV (Pushbutton Interlock)' });
        checks.push({ label: '4. กด FWD+REV พร้อมกัน ต้องไม่ทำงานทั้งคู่ (ปลอดภัย 2 ชั้น)', pass: !bothPress.phaseShort && !bothPress.coils.K1 && !bothPress.coils.K2, detail: (!bothPress.coils.K1 && !bothPress.coils.K2) ? 'ผ่าน' : 'ลืมอนุกรมปุ่มกด NC (1-2) ไขว้กันระหว่าง S2 และ S3' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: rHold.coils.K2 && !rOl.coils.K2 && !rOl.coils.K1, detail: !rOl.coils.K2 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้อนุกรมหน้าวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [fHold, rHold], rOl);
    },
    dc_brake: function (lesson, wires, s0, checks) {
        var rStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, s0.coils);
        var rHold = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false }, rStart.coils);
        var bPress = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true, t1TimedOut: false }, rHold.coils);
        var bHold = solveCircuit(lesson, wires, { powerOn: true, stopPressed: false, t1TimedOut: false }, bPress.coils);
        var bDone = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true }, bHold.coils);
        var rOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true, t1TimedOut: false }, rHold.coils);

        checks.push({ label: '2. กด START (S2) แล้วมอเตอร์ทำงานและล็อกค้าง (K1 ผ่าน K2 21-22 NC)', pass: rHold.motorMode === 'RUN' && !rHold.coils.K2, detail: rHold.motorMode === 'RUN' ? 'ผ่าน' : 'ตรวจแขนง RUN: S1(1-2 NC) → S2(3-4)||K1(13-14) → K2(21-22 NC) → K1(A1)' });
        checks.push({ label: '3. กด STOP (S1) แล้วตัด K1 ทันที และเข้าโหมดเบรก (K2 + T1 ล็อกค้าง)', pass: !bPress.phaseShort && bHold.coils.K2 && !bHold.coils.K1 && bHold.coils.T1, detail: (bHold.coils.K2 && bHold.coils.T1) ? 'ผ่าน' : 'ตรวจแขนง BRAKE: F2(96) → S1(3-4 NO)||K2(13-14) → T1(15-16 NC) → K1(21-22 NC) → K2(A1)+T1(A1)' });
        checks.push({ label: '4. ครบเวลา Timer T1 แล้วตัดเบรก K2 และ T1 กลับสู่ STOP', pass: !bDone.coils.K1 && !bDone.coils.K2 && !bDone.coils.T1, detail: !bDone.coils.K2 ? 'ผ่าน' : 'ต้องอนุกรม T1(15-16 NC) เพื่อตัดไฟ K2 เมื่อครบเวลาเบรก' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดทั้ง RUN และ BRAKE ทันที', pass: rHold.coils.K1 && !rOl.coils.K1 && !rOl.coils.K2, detail: (!rOl.coils.K1 && !rOl.coils.K2) ? 'ผ่าน' : 'F2 (95-96) ต้องอยู่หน้าทั้งแขนง RUN และ BRAKE' });
        pushPilotLampChecks(checks, lesson.id, s0, [rHold], rOl);
    },
    fwd_rev_sd: function (lesson, wires, s0, checks) {
        var fStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, s0.coils);
        var fStar = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false }, fStart.coils);
        var fDelta = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true }, fStar.coils);
        var fInterlock = solveCircuit(lesson, wires, { powerOn: true, revPressed: true, t1TimedOut: true }, fDelta.coils);
        var fStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true, t1TimedOut: true }, fDelta.coils);
        var rStart = solveCircuit(lesson, wires, { powerOn: true, revPressed: true, t1TimedOut: false }, fStop.coils);
        var rStar = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false }, rStart.coils);
        var rDelta = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true }, rStar.coils);
        var rOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true, t1TimedOut: true }, rDelta.coils);

        var starOk = fStar.motorMode === 'STAR' && rStar.motorMode === 'STAR' && fStar.coils.T1 && rStar.coils.T1;
        var deltaOk = fDelta.motorMode === 'DELTA' && rDelta.motorMode === 'DELTA' && !fDelta.coils.K3 && !rDelta.coils.K3;
        var interlockOk = !fInterlock.phaseShort && fInterlock.coils.K1 && !fInterlock.coils.K2;
        var olOk = !rOl.coils.K1 && !rOl.coils.K2 && !rOl.coils.K3 && !rOl.coils.K4;

        checks.push({ label: '2. กด FWD หรือ REV แล้วเข้าช่วง STAR (K1/K2 + T1 + K3 ทำงาน)', pass: starOk, detail: starOk ? 'ผ่าน' : 'ตรวจ K1/K2(43-44 NO) → T1(A1) และ T1(15-16 NC) → K4(21-22 NC) → K3(A1)' });
        checks.push({ label: '3. ครบเวลา Timer T1 สลับเป็น DELTA (K4 ทำงาน, K3 ตัด) ทั้ง FWD และ REV', pass: deltaOk, detail: deltaOk ? 'ผ่าน' : 'ตรวจ T1(15-18 NO) → K3(21-22 NC) → K4(A1)' });
        checks.push({ label: '4. ขณะหมุน FWD กด REV ต้องไม่ลัดวงจรเฟส (NC Interlock K1/K2)', pass: interlockOk, detail: interlockOk ? 'ผ่าน' : 'ต้องอนุกรม K2(21-22 NC) หน้า K1(A1) และ K1(21-22 NC) หน้า K2(A1)' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัด K1, K2, K3, K4 ทั้งหมด', pass: olOk, detail: olOk ? 'ผ่าน' : 'F2 (95-96) ต้องอยู่หน้าวงจรควบคุมทั้งหมด' });
        pushPilotLampChecks(checks, lesson.id, s0, [fStar, fDelta, rStar, rDelta], rOl);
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
    // วงจรว่างเปล่าห้ามนับว่า "ปลอดภัย" โดยปริยาย (ยังไม่ได้ทำอะไรเลย)
    var hasControlWires = activeWires.length > 0;
    var standbyOk = hasControlWires && !s0.shortCircuit && !s0.phaseShort && s0.motorMode === 'STOPPED';
    checks.push({
        label: '1. สถานะสแตนด์บายปลอดภัย (ไม่ลัดวงจรและมอเตอร์ยังไม่หมุนเอง)',
        pass: standbyOk,
        detail: !hasControlWires
            ? 'ยังไม่ได้ต่อสายควบคุมเลย — เริ่มต่อสายตามใบงาน (กด “ขอคำใบ้” ได้หากไม่แน่ใจ)'
            : (s0.shortCircuit ? 'พบการลัดวงจร L ชน N โดยตรง!' : (standbyOk ? 'ผ่าน' : 'มอเตอร์ทำงานเองก่อนสั่งเดินเครื่อง'))
    });

    var grader = LESSON_GRADERS[lesson.id];
    if (grader) grader(activeLesson, activeWires, s0, checks);

    // ตรวจวงจรกำลัง 3 เฟส (Power Wiring) เมื่ออยู่ในโหมดตู้จริง 2 ฝั่งและส่ง powerWires มาด้วย
    if (opts.boardStyle === 'cabinet' && Array.isArray(opts.powerWires)) {
        appendPowerWiringChecks(checks, lesson, opts.powerWires);
    }

    normalizeGradeChecks(checks);
    var allPassed = checks.every(function (c) { return c.pass; });
    return { allPassed: allPassed, checks: checks };
}

// ข้อที่ยังไม่ผ่านแต่ข้อความอธิบายขึ้นว่า "ผ่าน" เกิดจากเงื่อนไขย่อยของข้อนั้นถูกต้อง
// ทว่าข้อนี้ต้องพึ่งผลของขั้นก่อนหน้า (เช่น ต้องให้มอเตอร์ล็อกค้างได้ก่อนจึงทดสอบ STOP ได้)
// จึงทำเครื่องหมาย blocked และอธิบายให้ตรงกับสถานะจริง แทนที่จะขัดแย้งกันเอง
var GRADE_PASS_DETAIL_RE = /^ผ่าน( \(|$)/;

function normalizeGradeChecks(checks) {
    var firstRealFail = null;
    for (var i = 0; i < checks.length; i++) {
        var c = checks[i];
        if (c.pass) continue;
        if (typeof c.detail === 'string' && GRADE_PASS_DETAIL_RE.test(c.detail)) {
            c.blocked = true;
            c.detail = firstRealFail
                ? 'ยังตรวจข้อนี้ไม่ได้ — ต้องแก้ข้อ ' + firstRealFail + ' ให้ผ่านก่อน (ข้อนี้ทดสอบต่อจากการทำงานของขั้นก่อนหน้า)'
                : 'ยังตรวจข้อนี้ไม่ได้ — วงจรยังไม่ทำงานตามขั้นก่อนหน้า';
        } else if (firstRealFail === null) {
            var m = /^(\d+)\./.exec(String(c.label || ''));
            if (m) firstRealFail = m[1];
        }
    }
    return checks;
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
    } else if (lid === 'sequential' || lid === 'manual_sequential' || lid === 'seq_stop' || lid === 'duty_standby') {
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
    } else if (lid === 'fwd_rev_sd') {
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
            // K2 (REV) สลับเฟส L1 <-> L3
            { from: 'K1_L1', to: 'K2_L3', phase: 'L1' },
            { from: 'K1_L2', to: 'K2_L2', phase: 'L2' },
            { from: 'K1_L3', to: 'K2_L1', phase: 'L3' },
            { from: 'K1_T1', to: 'F2_L1', phase: 'L1' },
            { from: 'K1_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K1_T3', to: 'F2_L3', phase: 'L3' },
            { from: 'K2_T1', to: 'F2_L1', phase: 'L3' },
            { from: 'K2_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K2_T3', to: 'F2_L3', phase: 'L1' },
            { from: 'F2_T1', to: 'TB_U1', phase: 'L1' },
            { from: 'F2_T2', to: 'TB_V1', phase: 'L2' },
            { from: 'F2_T3', to: 'TB_W1', phase: 'L3' },
            // Delta (K4) ดึงไฟจากหลังจุดกลับเฟส F2_L1..L3 เพื่อให้ต่างเฟสทั้ง FWD และ REV
            { from: 'F2_L1', to: 'K4_L1', phase: 'L1' },
            { from: 'F2_L2', to: 'K4_L2', phase: 'L2' },
            { from: 'F2_L3', to: 'K4_L3', phase: 'L3' },
            { from: 'K4_T1', to: 'TB_W2', phase: 'L1' },
            { from: 'K4_T2', to: 'TB_U2', phase: 'L2' },
            { from: 'K4_T3', to: 'TB_V2', phase: 'L3' },
            // Star (K3) ชอร์ตจุดร่วมด้านบน K3_L1-L2-L3 และต่อขาออกเข้า U2-V2-W2
            { from: 'K3_L1', to: 'K3_L2', phase: 'STAR' },
            { from: 'K3_L2', to: 'K3_L3', phase: 'STAR' },
            { from: 'K3_T1', to: 'TB_U2', phase: 'L2' },
            { from: 'K3_T2', to: 'TB_V2', phase: 'L3' },
            { from: 'K3_T3', to: 'TB_W2', phase: 'L1' }
        ];
    } else if (lid === 'fwd_rev' || lid === 'limit_switch' || lid === 'auto_cyclic' || lid === 'fwd_rev_pb' || lid === 'dc_brake') {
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
    if (lesson.id === 'star_delta' || lesson.id === 'fwd_rev_sd') {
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
    } else if (lesson.id === 'sequential' || lesson.id === 'manual_sequential' || lesson.id === 'seq_stop' || lesson.id === 'duty_standby') {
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

    if (lesson.id === 'fwd_rev' || lesson.id === 'limit_switch' || lesson.id === 'auto_cyclic' || lesson.id === 'fwd_rev_pb' || lesson.id === 'dc_brake') {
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
    } else if (lesson.id === 'fwd_rev_sd') {
        var pfStar = solvePowerCircuit(lesson, powerWires, { K1: true, K3: true }, true);
        var pfDelta = solvePowerCircuit(lesson, powerWires, { K1: true, K4: true }, true);
        var prStar = solvePowerCircuit(lesson, powerWires, { K2: true, K3: true }, true);
        var prDelta = solvePowerCircuit(lesson, powerWires, { K2: true, K4: true }, true);
        var allSdOk = !pfStar.phaseShort && pfStar.powerState === 'STAR_3PHASE' &&
            !pfDelta.phaseShort && pfDelta.powerState === 'DELTA_3PHASE' &&
            !prStar.phaseShort && prStar.powerState === 'STAR_3PHASE' &&
            !prDelta.phaseShort && prDelta.powerState === 'DELTA_3PHASE';
        checks.push({
            label: 'P2. วงจรกำลัง 3 เฟส: สลับเฟส FWD/REV และเข้า Star (K3) / Delta (K4) ได้ถูกต้องทั้งสองทิศทาง',
            pass: allSdOk,
            detail: allSdOk
                ? 'ผ่าน (FWD/REV + Star Y / Delta Δ ถูกต้องปลอดภัย)'
                : 'ตรวจสายสลับเฟส K1/K2, จุดร่วม Star ที่ K3 และสาย Delta K4 ดึงจาก F2(L1-L3) เข้า TB(W2,U2,V2)'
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
    } else if (lesson.id === 'sequential' || lesson.id === 'manual_sequential' || lesson.id === 'seq_stop' || lesson.id === 'duty_standby') {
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
    ],
    limit_switch: [
        {
            id: 'ls_ls1_nc_open',
            type: 'contact_open',
            contactId: 'c_LS1',
            title: 'ลิมิตสวิตช์ LS1 (1-2 NC) ค้างเปิดวงจร',
            symptom: 'กดถอยหลัง REV (S3) หมุนได้ปกติ แต่กดเดินหน้า FWD (S2) มอเตอร์ไม่ทำงานเลยแม้ไม่ได้ชนสุดทาง',
            probeHint: 'กด FWD (S2) แล้ววัดไฟที่ขั้ว LS1_1 เทียบกับ LS1_2 (ควรมีไฟ 220V ผ่านได้เมื่อไม่ชนสุดทาง)',
            explanation: 'หน้าสัมผัสลิมิตสวิตช์ LS1 (1-2 NC) ที่อนุกรมอยู่ในแขนงเดินหน้า K1 ค้างเปิด ทำให้สั่งเปิดประตู/เดินหน้าไม่ได้'
        },
        {
            id: 'ls_ls2_nc_open',
            type: 'contact_open',
            contactId: 'c_LS2',
            title: 'ลิมิตสวิตช์ LS2 (1-2 NC) ค้างเปิดวงจร',
            symptom: 'กดเดินหน้า FWD (S2) ทำงานได้ปกติ แต่กดถอยหลัง REV (S3) มอเตอร์ไม่หมุนเลยแม้ไม่ได้ชนสุดทาง',
            probeHint: 'กด REV (S3) แล้ววัดไฟที่ขั้ว LS2_1 เทียบกับ LS2_2 ในแขนงคอยล์ K2',
            explanation: 'หน้าสัมผัสลิมิตสวิตช์ LS2 (1-2 NC) ที่อนุกรมในแขนงถอยหลัง K2 ค้างเปิดวงจร ทำให้ไม่สามารถสั่งปิดประตู/ถอยหลังได้'
        },
        {
            id: 'ls_k2_nc_open',
            type: 'contact_open',
            contactId: 'c_K2_NC',
            title: 'หน้าสัมผัส Interlock K2 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'ถอยหลัง REV (S3) ปกติ แต่เดินหน้า FWD (S2) ไม่ได้ วัดไฟที่ LS1_2 มีไฟ 220V ปกติแต่ไฟไม่ถึง K1_A1',
            probeHint: 'ไฟผ่าน S2 และ LS1 มาถึง K2_21 แล้ว ลองวัดเทียบกับ K2_22 และ K1_A1',
            explanation: 'หน้าสัมผัส Interlock K2 (21-22 NC) ที่อนุกรมก่อนเข้า K1 (A1) ขาดใน ทำให้ไม่สามารถสั่งเดินหน้า FWD ได้'
        }
    ],
    manual_sequential: [
        {
            id: 'msq_k1_no2_open',
            type: 'contact_open',
            contactId: 'c_K1_NO2',
            title: 'หน้าสัมผัสเงื่อนไขลำดับ K1 (43-44 NO) ไม่ต่อวงจร',
            symptom: 'กด START M1 (S2) แล้วมอเตอร์ตัวที่ 1 (K1) เดินปกติ แต่พอกด START M2 (S4) มอเตอร์ตัวที่ 2 (K2) ไม่ยอมทำงานเลย',
            probeHint: 'ให้ K1 เดินก่อนแล้ววัดไฟที่ขั้ว K1_43 เทียบกับ K1_44 และ S4_3',
            explanation: 'หน้าสัมผัสช่วย K1 (43-44 NO) ที่ใช้เป็นเงื่อนไขอนุญาตให้สตาร์ท M2 ไม่ยอมปิดวงจร ทำให้ไฟไปไม่ถึงปุ่ม S4'
        },
        {
            id: 'msq_k2_latch_open',
            type: 'contact_open',
            contactId: 'c_K2_NO',
            title: 'หน้าสัมผัสช่วย K2 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'M1 เดินปกติ พอกด START M2 (S4) ค้างไว้ K2 ทำงาน แต่พอปล่อยมือจาก S4 มอเตอร์ตัวที่ 2 ดับทันที',
            probeHint: 'ทดสอบกด S4 แล้วสังเกตแขนง Self-Holding ของ K2 (13-14 NO)',
            explanation: 'หน้าสัมผัสช่วย K2 (13-14 NO) ที่ขนานกับ S4 ไม่ต่อวงจร ทำให้ K2 ไม่สามารถล็อกค้างได้เมื่อปล่อยปุ่ม'
        },
        {
            id: 'msq_s4_no_open',
            type: 'contact_open',
            contactId: 'c_S4',
            title: 'ปุ่มกด START M2 (S4: 3-4 NO) เสียไม่ต่อ',
            symptom: 'M1 เดินปกติ วัดไฟที่ขั้ว S4_3 ได้ 220 VAC แล้ว แต่พอกดปุ่ม S4 มอเตอร์ตัวที่ 2 (K2) เงียบสนิท',
            probeHint: 'เมื่อ M1 เดินแล้ว ไฟมาถึง S4_3 ปกติ แต่ทำไมกดปุ่ม S4 แล้วไฟไม่ออก S4_4?',
            explanation: 'หน้าสัมผัสปุ่มกด S4 (3-4 NO) เสียไม่ปิดเมื่อกด ทำให้สั่งสตาร์ทมอเตอร์ตัวที่ 2 ไม่ได้'
        }
    ],
    air_compressor: [
        {
            id: 'ac_ps_nc_open',
            type: 'contact_open',
            contactId: 'c_PS',
            title: 'สวิตช์แรงดัน Pressure Switch PS (1-2 NC) ค้างเปิด',
            symptom: 'โหมด MAN กดเดิน/หยุดปั๊มลมได้ปกติ แต่บิดไปโหมด AUTO ทั้งที่แรงดันลมต่ำ ปั๊มลมกลับไม่ยอมทำงาน',
            probeHint: 'บิด SE ไปโหมด AUTO (แรงดันต่ำ) แล้ววัดไฟที่ขั้ว PS_1 เทียบกับ PS_2',
            explanation: 'หน้าสัมผัส Pressure Switch PS (1-2 NC) ค้างเปิดวงจร ทำให้โหมด AUTO ไม่สามารถจ่ายไฟไปสั่งปั๊มลม K1 ได้'
        },
        {
            id: 'ac_se_auto_open',
            type: 'contact_open',
            contactId: 'c_SE_AUTO',
            title: 'สวิตช์เลือกโหมด SE ขั้ว AUTO ขาดใน',
            symptom: 'โหมด MAN ทำงานปกติ แต่บิดเป็น AUTO แล้วเงียบสนิท วัดไฟที่ขั้ว PS_1 ได้ 0 VAC',
            probeHint: 'บิด SE เป็น AUTO แล้ววัดไฟที่ขั้ว SE_C เทียบกับ SE_AUTO',
            explanation: 'หน้าสัมผัสภายในของ Selector Switch ด้าน AUTO ไม่ต่อวงจร ทำให้ไฟจาก SE(C) ไม่จ่ายออกไปยัง Pressure Switch'
        },
        {
            id: 'ac_k1_latch_open',
            type: 'contact_open',
            contactId: 'c_K1_NO',
            title: 'หน้าสัมผัสช่วย K1 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'โหมด AUTO ทำงานอัตโนมัติตามแรงดันได้ปกติ แต่บิดเป็นโหมด MAN กด START แล้วปล่อยมือปั๊มลมดับทันที',
            probeHint: 'ในโหมด MAN ต้องใช้วงจร Self-Holding ผ่านหน้าสัมผัสใดของ K1?',
            explanation: 'หน้าสัมผัสช่วย K1 (13-14 NO) ที่ขนานกับปุ่ม S2 ไม่ต่อวงจร ทำให้โหมด MAN ไม่สามารถล็อกค้างได้'
        }
    ],
    seq_stop: [
        {
            id: 'ss_k2_nc_open',
            type: 'contact_open',
            contactId: 'c_K2_NC',
            title: 'หน้าสัมผัส K2 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'กด START เดินเครื่อง M1+M2 ปกติ แต่พอกด STOP แล้ว M2 หยุดทันที ส่วน M1 ยังเดินค้างตลอดและ Timer T1 ไม่ยอมนับเวลา',
            probeHint: 'กด STOP แล้ววัดไฟที่ขั้ว K2_21 เทียบกับ K2_22 และ T1_A1',
            explanation: 'หน้าสัมผัส K2 (21-22 NC) ที่จ่ายไฟเริ่มนับเวลาให้ T1 เมื่อ K2 หยุดเปิดขาดใน ทำให้ T1 ไม่ทำงานและ M1 ไม่ยอมหยุด'
        },
        {
            id: 'ss_t1_coil_open',
            type: 'coil_open',
            coilId: 'T1',
            title: 'คอยล์ไทเมอร์ T1 (A1-A2) ขาดใน',
            symptom: 'กด STOP แล้ว M2 หยุด แต่วัดไฟที่ขั้ว T1_A1 ได้ 220 VAC ปกติแต่หน้าจอ Timer ไม่นับเวลาและ M1 เดินไม่หยุด',
            probeHint: 'เมื่อมีไฟ 220V มาถึง T1_A1 แล้วแต่ T1 ไม่นับเวลา แปลว่าตัวคอยล์ของอุปกรณ์ใดเสีย?',
            explanation: 'ขดลวดคอยล์ Timer T1 ขาดภายใน จึงไม่นับเวลาหน่วงและไม่สั่งเปิด T1(15-16 NC) เพื่อหยุด M1'
        },
        {
            id: 'ss_k1_latch_open',
            type: 'contact_open',
            contactId: 'c_K1_NO',
            title: 'หน้าสัมผัสช่วย K1 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'กด START แล้วเดินพร้อมกัน M1+M2 ปกติ แต่พอกด STOP ทั้ง M1 และ M2 หยุดทันทีพร้อมกันไม่รอ Timer T1',
            probeHint: 'ตรวจแขนงล็อกค้างของ K1 ที่ขนานกับ K2(43-44 NO) ว่าต่อถึง T1_15 หรือไม่',
            explanation: 'หน้าสัมผัส K1 (13-14 NO) ที่ล็อกค้างให้ M1 เดินต่อหลัง M2 หยุดไม่ต่อวงจร ทำให้ M1 หลุดตาม M2 ทันที'
        }
    ],
    auto_cyclic: [
        {
            id: 'cyc_t1_no_open',
            type: 'contact_open',
            contactId: 'c_T1_NO',
            title: 'หน้าสัมผัสหน่วงเวลา T1 (15-18 NO) ไม่ต่อวงจร',
            symptom: 'กด START แล้วหมุนเดินหน้า (K1) และ T1 นับจนครบเวลา แล้ว K1 ตัดแต่ไม่ยอมสลับไปหมุนถอยหลัง (K2)',
            probeHint: 'รอจน T1 ครบเวลาแล้ววัดไฟที่ขั้ว T1_15 เทียบกับ T1_18',
            explanation: 'เมื่อครบเวลา T1(15-18 NO) เสียไม่ปิดวงจร ทำให้ไฟไม่จ่ายต่อไปยังแขนงหมุนถอยหลัง K2 และ T2'
        },
        {
            id: 'cyc_t2_nc_open',
            type: 'contact_open',
            contactId: 'c_T2_NC',
            title: 'หน้าสัมผัสหน่วงเวลา T2 (15-16 NC) ขาดใน',
            symptom: 'กด START แล้วล็อก R1 และไฟเขียว H1 ติด แต่ T1 ไม่นับเวลาและสลับรอบไปถอยหลังไม่ได้',
            probeHint: 'วัดไฟที่ขั้ว T2_15 เทียบกับ T2_16 และ T1_A1',
            explanation: 'หน้าสัมผัส T2 (15-16 NC) ที่อนุกรมหน้าคอยล์ T1 เปิดค้าง ทำให้ T1 ไม่ได้รับไฟเลี้ยงตั้งแต่เริ่มรอบ'
        },
        {
            id: 'cyc_k2_nc_open',
            type: 'contact_open',
            contactId: 'c_K2_NC',
            title: 'หน้าสัมผัส Interlock K2 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'กด START แล้ว R1 ล็อกและ T1 นับเวลาปกติ แต่ช่วงแรกมอเตอร์ไม่หมุนเดินหน้า (K1 ไม่ดูด)',
            probeHint: 'ตรวจไฟที่ขั้ว K2_21 เทียบกับ K2_22 และ K1_A1 ในแขนงเดินหน้า',
            explanation: 'หน้าสัมผัส Interlock K2 (21-22 NC) ที่อนุกรมหน้าคอยล์ K1 เปิดขาดใน ทำให้ K1 ทำงานไม่ได้'
        }
    ],
    duty_standby: [
        {
            id: 'ds_r1_no_open',
            type: 'contact_open',
            contactId: 'c_R1_NO',
            title: 'หน้าสัมผัสรีเลย์สลับสำรอง R1 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'บิด SE=P1 เดินปั๊ม 1 ปกติ แต่เมื่อจำลอง F2 ทริป ปั๊ม 1 ตัดและไฟ H3 ติด แต่ปั๊ม 2 (K2) ไม่ยอมเดินสำรอง',
            probeHint: 'ตั้ง SE=P1 และทริป F2 แล้ววัดไฟที่ขั้ว R1_13 เทียบกับ R1_14',
            explanation: 'หน้าสัมผัส R1 (13-14 NO) ที่ใช้สลับไฟไปเดินปั๊ม 2 เมื่อ F2 ทริปไม่ยอมปิดวงจร'
        },
        {
            id: 'ds_r2_no_open',
            type: 'contact_open',
            contactId: 'c_R2_NO',
            title: 'หน้าสัมผัสรีเลย์สลับสำรอง R2 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'บิด SE=P2 เดินปั๊ม 2 ปกติ แต่เมื่อจำลอง F3 ทริป ปั๊ม 2 ตัดและไฟ H4 ติด แต่ปั๊ม 1 (K1) ไม่ยอมเดินสำรอง',
            probeHint: 'ตั้ง SE=P2 และทริป F3 แล้ววัดไฟที่ขั้ว R2_13 เทียบกับ R2_14',
            explanation: 'หน้าสัมผัส R2 (13-14 NO) ที่ใช้สลับไฟไปเดินปั๊ม 1 เมื่อ F3 ทริปไม่ยอมปิดวงจร'
        },
        {
            id: 'ds_r1_coil_open',
            type: 'coil_open',
            coilId: 'R1',
            title: 'คอยล์รีเลย์ R1 (ตรวจจับ F2) ขาดใน',
            symptom: 'บิด SE=P1 เดินปั๊ม 1 แล้วจำลอง F2 ทริป ไฟเตือน H3 ติด แต่ปั๊ม 1 ไม่ตัดและไม่สลับไปปั๊ม 2',
            probeHint: 'ไฟ H3 ติดแสดงว่าไฟมาถึง R1_A1 แล้ว แต่ทำไมหน้าสัมผัส R1 ไม่สลับ?',
            explanation: 'ขดลวดคอยล์ R1 ขาดภายใน จึงไม่สามารถตัด R1(21-22 NC) และปิด R1(13-14 NO) เพื่อสลับไปปั๊มสำรองได้'
        }
    ],
    fwd_rev_pb: [
        {
            id: 'frpb_s3_nc_open',
            type: 'contact_open',
            contactId: 'c_S3_NC',
            title: 'หน้าสัมผัสปุ่ม REV S3 (1-2 NC) ไม่ต่อวงจร',
            symptom: 'กด REV (S3) หมุนถอยหลังได้ปกติ แต่กด FWD (S2) แล้วมอเตอร์ไม่ยอมทำงานเลย',
            probeHint: 'กด FWD แล้ววัดไฟที่ขั้ว S3_1 เทียบกับ S3_2 และ S2_3',
            explanation: 'หน้าสัมผัส Pushbutton Interlock S3(1-2 NC) ที่อนุกรมในแขนงเดินหน้า FWD เปิดขาดใน ทำให้ไฟไปไม่ถึงปุ่ม S2'
        },
        {
            id: 'frpb_s2_nc_open',
            type: 'contact_open',
            contactId: 'c_S2_NC',
            title: 'หน้าสัมผัสปุ่ม FWD S2 (1-2 NC) ไม่ต่อวงจร',
            symptom: 'กด FWD (S2) หมุนเดินหน้าได้ปกติ แต่กด REV (S3) แล้วมอเตอร์ไม่ยอมทำงานเลย',
            probeHint: 'กด REV แล้ววัดไฟที่ขั้ว S2_1 เทียบกับ S2_2 และ S3_3',
            explanation: 'หน้าสัมผัส Pushbutton Interlock S2(1-2 NC) ที่อนุกรมในแขนงถอยหลัง REV เปิดขาดใน ทำให้ไฟไปไม่ถึงปุ่ม S3'
        },
        {
            id: 'frpb_k1_nc_open',
            type: 'contact_open',
            contactId: 'c_K1_NC',
            title: 'หน้าสัมผัส Interlock K1 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'เดินหน้า FWD ได้ปกติ แต่วัดไฟถึง K1_21 ตอนกด REV แล้วแต่ไฟไม่ออก K1_22 ไปหา K2_A1',
            probeHint: 'เปรียบเทียบแรงดันที่ K1_21 กับ K1_22 ขณะ K1 หยุดทำงาน',
            explanation: 'หน้าสัมผัส Electrical Interlock K1(21-22 NC) ขาดใน ทำให้สั่งเดิน K2 (REV) ไม่ได้'
        }
    ],
    dc_brake: [
        {
            id: 'brk_s1_no_open',
            type: 'contact_open',
            contactId: 'c_S1_NO',
            title: 'หน้าสัมผัสปุ่มเบรก S1 (3-4 NO) ไม่ต่อวงจร',
            symptom: 'กด START เดินเครื่อง K1 ปกติ แต่พอกด STOP มอเตอร์ตัด K1 แต่ไม่เข้าโหมดเบรก (K2 และ T1 ไม่ทำงาน)',
            probeHint: 'ลองกด STOP แล้ววัดไฟที่ขั้ว S1_3 เทียบกับ S1_4',
            explanation: 'หน้าสัมผัส S1(3-4 NO) ที่ใช้กระตุ้นคอยล์เบรก K2 และ T1 เสียไม่ปิดเมื่อกด STOP'
        },
        {
            id: 'brk_t1_coil_open',
            type: 'coil_open',
            coilId: 'T1',
            title: 'คอยล์ไทเมอร์ T1 (A1-A2) ขาดใน',
            symptom: 'กด STOP แล้วเข้าโหมดเบรก K2 ค้างไม่ยอมตัด และตัวเลข Timer ไม่นับเวลาเลย',
            probeHint: 'วัดไฟที่ T1_A1 ขณะเบรก K2 ทำงาน (ถ้ามี 220V แต่ไม่นับเวลา แสดงว่าคอยล์ T1 ขาด)',
            explanation: 'คอยล์ Timer T1 ขาดใน จึงไม่นับเวลาหน่วงและไม่ตัดเบรก K2 อัตโนมัติ'
        },
        {
            id: 'brk_k2_nc_open',
            type: 'contact_open',
            contactId: 'c_K2_NC',
            title: 'หน้าสัมผัส Interlock K2 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'เปิดเบรกเกอร์แล้วไฟแดง H2 ติดปกติ แต่กด START แล้ว K1 ไม่ยอมทำงานเลย',
            probeHint: 'วัดไฟที่ขั้ว K2_21 เทียบกับ K2_22 และ K1_A1 ขณะกด START',
            explanation: 'หน้าสัมผัส Interlock K2(21-22 NC) ที่อนุกรมก่อนเข้า K1(A1) เปิดขาดใน ทำให้สตาร์ท K1 ไม่ได้'
        }
    ],
    fwd_rev_sd: [
        {
            id: 'frsd_t1_no_open',
            type: 'contact_open',
            contactId: 'c_T1_NO',
            title: 'หน้าสัมผัสหน่วงเวลา T1 (15-18 NO) ไม่ต่อวงจร',
            symptom: 'สตาร์ทแบบ STAR (K3) ได้ทั้ง FWD และ REV แต่พอ T1 ครบเวลาแล้ว K3 ตัดแต่ K4 (Delta) ไม่ยอมทำงาน',
            probeHint: 'รอครบเวลา T1 แล้ววัดไฟที่ T1_15 เทียบกับ T1_18',
            explanation: 'หน้าสัมผัส T1(15-18 NO) เสียไม่ปิดเมื่อครบเวลา ทำให้ไฟไม่เข้าคอยล์ K4 (Delta)'
        },
        {
            id: 'frsd_k3_coil_open',
            type: 'coil_open',
            coilId: 'K3',
            title: 'คอยล์แมกเนติก K3 (Star) ขาดใน',
            symptom: 'กด FWD/REV แล้ว T1 นับเวลาปกติ แต่ขึ้น K1/K2 ONLY (ไม่เข้าโหมด STAR) จนครบเวลาจึงกระโดดเข้า DELTA',
            probeHint: 'ตรวจช่วง 5 วินาทีแรกว่าทำไม K3 ไม่ดูดทั้งที่มีไฟ 220V มาถึง K3_A1',
            explanation: 'ขดลวดคอยล์ K3 (Star) ขาดใน จึงไม่สามารถออกตัวแบบ Star ได้'
        },
        {
            id: 'frsd_k2_nc_open',
            type: 'contact_open',
            contactId: 'c_K2_NC',
            title: 'หน้าสัมผัส Interlock K2 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'หมุนถอยหลัง REV (K2) พร้อม Star-Delta ได้ปกติ แต่กดเดินหน้า FWD (S2) แล้วเงียบสนิท',
            probeHint: 'วัดไฟที่ขั้ว K2_21 เทียบกับ K2_22 ในแขนงเดินหน้า K1',
            explanation: 'หน้าสัมผัส Interlock K2(21-22 NC) ที่อนุกรมก่อนเข้า K1(A1) ขาดใน ทำให้ไม่สามารถสั่ง FWD ได้'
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

var COMMON_DISTRACTORS = [
    { id: 'dist_neutral_open', title: 'สายนิวทรัล (N) ของคอยล์หรือหลอดไฟหลุด' },
    { id: 'dist_f2_nc_open', title: 'หน้าสัมผัสโอเวอร์โหลด F2 (95-96 NC) ขาดใน' },
    { id: 'dist_s1_nc_open', title: 'ปุ่มหยุด S1 (1-2 NC) ค้างเปิดวงจร' },
    { id: 'dist_supply_loose', title: 'ขั้วจ่ายไฟเมน L (220VAC) หลวม/ไม่มีไฟเข้า' },
    { id: 'dist_s2_no_open', title: 'ปุ่มสตาร์ท S2 (3-4 NO) หน้าสัมผัสสกปรกไม่ต่อ' }
];

// สร้างตัวเลือกคำวินิจฉัย 5 ข้อ (รวมตัวเลือกหลอกและสลับลำดับแบบคงที่ต่อโจทย์เพื่อไม่ให้เดาง่ายเกินไป)
function getDiagnosisOptionsForScenario(lesson, scenario) {
    var list = getFaultScenariosForLesson(lesson).slice();
    var seenTitle = {};
    var seenId = {};
    var pool = [];
    for (var i = 0; i < list.length; i++) {
        if (!seenId[list[i].id]) {
            seenId[list[i].id] = true;
            seenTitle[list[i].title] = true;
            pool.push({ id: list[i].id, title: list[i].title });
        }
    }
    for (var j = 0; j < COMMON_DISTRACTORS.length && pool.length < 5; j++) {
        var d = COMMON_DISTRACTORS[j];
        if (!seenId[d.id] && !seenTitle[d.title]) {
            seenId[d.id] = true;
            seenTitle[d.title] = true;
            pool.push({ id: d.id, title: d.title });
        }
    }
    // Deterministic Fisher-Yates shuffle keyed by scenario.id
    var seedStr = String((scenario && scenario.id) || (lesson && lesson.id) || 'fault');
    var seed = 0;
    for (var s = 0; s < seedStr.length; s++) {
        seed = ((seed * 31) + seedStr.charCodeAt(s)) >>> 0;
    }
    for (var k = pool.length - 1; k > 0; k--) {
        seed = ((seed * 1664525) + 1013904223) >>> 0;
        var idx = seed % (k + 1);
        var tmp = pool[k];
        pool[k] = pool[idx];
        pool[idx] = tmp;
    }
    return pool;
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

// ==============================================================
// ระบบหมายเลขสายตามจุดต่อร่วมทางไฟฟ้า (Electrical Net Numbering)
// คำนวณจาก lesson.solutionWires เท่านั้น ไม่รวมหน้าสัมผัส คอยล์ หลอดไฟ หรือสถานะจำลอง
// ==============================================================
function buildReferenceNetMap(lesson) {
    var netMap = {};
    if (!lesson || !Array.isArray(lesson.solutionWires)) return netMap;

    var adj = {};
    var nodeSet = {};
    function addEdge(a, b) {
        if (!adj[a]) adj[a] = [];
        if (!adj[b]) adj[b] = [];
        if (adj[a].indexOf(b) === -1) adj[a].push(b);
        if (adj[b].indexOf(a) === -1) adj[b].push(a);
    }

    for (var i = 0; i < lesson.solutionWires.length; i++) {
        var w = lesson.solutionWires[i];
        if (!w || typeof w.from !== 'string' || typeof w.to !== 'string' || !w.from || !w.to) continue;
        nodeSet[w.from] = true;
        nodeSet[w.to] = true;
        addEdge(w.from, w.to);
    }

    var allNodes = Object.keys(nodeSet).sort();
    var visited = {};
    var components = [];
    for (var n = 0; n < allNodes.length; n++) {
        var start = allNodes[n];
        if (visited[start]) continue;
        var comp = [];
        var queue = [start];
        visited[start] = true;
        while (queue.length > 0) {
            var cur = queue.shift();
            comp.push(cur);
            var neighbors = (adj[cur] || []).slice().sort();
            for (var j = 0; j < neighbors.length; j++) {
                var nxt = neighbors[j];
                if (!visited[nxt]) {
                    visited[nxt] = true;
                    queue.push(nxt);
                }
            }
        }
        comp.sort();
        components.push(comp);
    }

    var nComp = null;
    var otherComps = [];
    for (var c = 0; c < components.length; c++) {
        if (components[c].indexOf('N') !== -1) {
            nComp = components[c];
        } else {
            otherComps.push(components[c]);
        }
    }

    if (nComp) {
        for (var ni = 0; ni < nComp.length; ni++) {
            netMap[nComp[ni]] = 'N';
        }
    }

    var anchorOrder = (lesson.referenceNetAnchors && Array.isArray(lesson.referenceNetAnchors))
        ? lesson.referenceNetAnchors
        : null;

    function compSortKey(comp) {
        if (comp.indexOf('L') !== -1) return { tier: 0, idx: -1, key: '' };
        if (anchorOrder) {
            for (var a = 0; a < anchorOrder.length; a++) {
                if (comp.indexOf(anchorOrder[a]) !== -1) {
                    return { tier: 1, idx: a, key: comp[0] };
                }
            }
        }
        return { tier: 2, idx: 0, key: comp[0] };
    }

    otherComps.sort(function (ca, cb) {
        var ka = compSortKey(ca);
        var kb = compSortKey(cb);
        if (ka.tier !== kb.tier) return ka.tier - kb.tier;
        if (ka.idx !== kb.idx) return ka.idx - kb.idx;
        if (ka.key < kb.key) return -1;
        if (ka.key > kb.key) return 1;
        return 0;
    });

    var num = 1;
    for (var oi = 0; oi < otherComps.length; oi++) {
        var group = otherComps[oi];
        var label = String(num);
        for (var gi = 0; gi < group.length; gi++) {
            netMap[group[gi]] = label;
        }
        num++;
    }

    return netMap;
}

// คืนค่าหมายเลขสาย (netNumber) สำหรับสายไฟ 1 เส้นจาก Reference Net Map
// - อยู่กลุ่มเดียวกัน: คืนหมายเลขกลุ่ม
// - คนละกลุ่ม หรือไม่พบขั้วใดขั้วหนึ่ง: คืน '?' (ระวังไม่ให้ undefined === undefined)
function getWireNetNumber(wire, netMap) {
    if (!wire || !netMap || typeof wire.from !== 'string' || typeof wire.to !== 'string') return '?';
    if (!Object.prototype.hasOwnProperty.call(netMap, wire.from) ||
        !Object.prototype.hasOwnProperty.call(netMap, wire.to)) {
        return '?';
    }
    var na = netMap[wire.from];
    var nb = netMap[wire.to];
    if (na === undefined || nb === undefined || na === null || nb === null) return '?';
    if (na !== nb) return '?';
    return String(na);
}

// ==============================================================
// ระบบไกด์เดินสายทีละขั้น (Guided Wiring Evaluator - Pure Logic)
// แยก Reference Net Map (จากงาน C) ออกจาก Student Wire Graph อย่างชัดเจน
// ไม่รวมหน้าสัมผัส NO/NC คอยล์ หลอดไฟ หรือสถานะจำลองใดๆ
// ==============================================================
function buildStudentWireGraph(wires, filterFn) {
    var adj = {};
    function addEdge(a, b) {
        if (!adj[a]) adj[a] = [];
        if (!adj[b]) adj[b] = [];
        if (adj[a].indexOf(b) === -1) adj[a].push(b);
        if (adj[b].indexOf(a) === -1) adj[b].push(a);
    }
    var list = Array.isArray(wires) ? wires : [];
    for (var i = 0; i < list.length; i++) {
        var w = list[i];
        if (!w || typeof w.from !== 'string' || typeof w.to !== 'string' || !w.from || !w.to) continue;
        if (w.from === w.to) continue;
        if (typeof filterFn === 'function' && !filterFn(w)) continue;
        addEdge(w.from, w.to);
    }
    return adj;
}

function buildSameNetStudentGraph(wires, refNetMap) {
    return buildStudentWireGraph(wires, function (w) {
        return getWireNetNumber(w, refNetMap) !== '?';
    });
}

function areTerminalsConnected(adj, fromId, toId) {
    if (!adj || !fromId || !toId) return false;
    if (!Object.prototype.hasOwnProperty.call(adj, fromId) ||
        !Object.prototype.hasOwnProperty.call(adj, toId)) {
        return false;
    }
    if (fromId === toId) return true;
    var visited = bfsReachable(adj, fromId);
    return Boolean(Object.prototype.hasOwnProperty.call(visited, toId) && visited[toId]);
}

function evaluateWiringSteps(lesson, wires) {
    if (!lesson || !Array.isArray(lesson.wiringSteps) || lesson.wiringSteps.length === 0) {
        return null;
    }
    var refNetMap = buildReferenceNetMap(lesson);
    var studentWires = Array.isArray(wires) ? wires : [];
    var sameNetAdj = buildSameNetStudentGraph(studentWires, refNetMap);

    // รวบรวมสายที่ข้ามกลุ่มอ้างอิงหรือไม่รู้จักขั้ว (ต่างจากแบบอ้างอิง)
    var crossGroupWires = [];
    for (var wi = 0; wi < studentWires.length; wi++) {
        var sw = studentWires[wi];
        if (!sw || typeof sw.from !== 'string' || typeof sw.to !== 'string') continue;
        if (getWireNetNumber(sw, refNetMap) === '?') {
            crossGroupWires.push({ index: wi, from: sw.from, to: sw.to });
        }
    }

    var steps = [];
    var totalConnections = 0;
    var completedConnections = 0;
    var completedSteps = 0;

    for (var si = 0; si < lesson.wiringSteps.length; si++) {
        var st = lesson.wiringSteps[si];
        var reqs = Array.isArray(st.requiredConnections) ? st.requiredConnections : [];
        var stepNetSet = {};
        var stepTermSet = {};
        var connResults = [];
        var stepCompleted = 0;

        for (var ri = 0; ri < reqs.length; ri++) {
            var req = reqs[ri];
            var ok = areTerminalsConnected(sameNetAdj, req.from, req.to);
            if (ok) stepCompleted++;
            connResults.push({
                from: req.from,
                to: req.to,
                completed: ok
            });
            stepTermSet[req.from] = true;
            stepTermSet[req.to] = true;
            if (Object.prototype.hasOwnProperty.call(refNetMap, req.from)) {
                stepNetSet[refNetMap[req.from]] = true;
            }
            if (Object.prototype.hasOwnProperty.call(refNetMap, req.to)) {
                stepNetSet[refNetMap[req.to]] = true;
            }
        }

        // จับคู่สายข้ามกลุ่มที่กระทบกับขั้วหรือกลุ่มอ้างอิงของขั้นนี้
        var warnings = [];
        for (var ci = 0; ci < crossGroupWires.length; ci++) {
            var cw = crossGroupWires[ci];
            var fromInStep = Boolean(stepTermSet[cw.from]);
            var toInStep = Boolean(stepTermSet[cw.to]);
            var fromNetInStep = Object.prototype.hasOwnProperty.call(refNetMap, cw.from) && Boolean(stepNetSet[refNetMap[cw.from]]);
            var toNetInStep = Object.prototype.hasOwnProperty.call(refNetMap, cw.to) && Boolean(stepNetSet[refNetMap[cw.to]]);
            if (fromInStep || toInStep || fromNetInStep || toNetInStep) {
                warnings.push({
                    index: cw.index,
                    from: cw.from,
                    to: cw.to,
                    message: 'ต่างจากแบบอ้างอิง: สาย ' + cw.from + ' ↔ ' + cw.to + ' เชื่อมข้ามกลุ่มอ้างอิง'
                });
            }
        }

        var total = reqs.length;
        var status = 'pending';
        if (warnings.length > 0) {
            status = 'warning';
        } else if (total > 0 && stepCompleted === total) {
            status = 'completed';
            completedSteps++;
        } else if (stepCompleted > 0) {
            status = 'in_progress';
        }

        totalConnections += total;
        completedConnections += stepCompleted;

        steps.push({
            id: st.id,
            stepNo: st.stepNo,
            title: st.title,
            principle: st.principle,
            componentIds: Array.isArray(st.componentIds) ? st.componentIds.slice() : [],
            completed: stepCompleted,
            total: total,
            status: status,
            connections: connResults,
            warnings: warnings
        });
    }

    var globalWarnings = crossGroupWires.map(function (cw) {
        return {
            index: cw.index,
            from: cw.from,
            to: cw.to,
            message: 'ต่างจากแบบอ้างอิง: สาย ' + cw.from + ' ↔ ' + cw.to + ' เชื่อมข้ามกลุ่มอ้างอิง'
        };
    });

    var totalSteps = steps.length;
    return {
        totalSteps: totalSteps,
        completedSteps: completedSteps,
        totalConnections: totalConnections,
        completedConnections: completedConnections,
        progressPercent: totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0,
        hasWarnings: globalWarnings.length > 0,
        globalWarnings: globalWarnings,
        allCompleteClean: totalSteps > 0 && completedSteps === totalSteps && globalWarnings.length === 0,
        steps: steps
    };
}

// สร้างตารางสายตามแบบ (Wire Schedule - Pure Logic) จาก evaluateWiringSteps โดยไม่แก้ไขข้อมูลนำเข้า
function buildWireSchedule(lesson, wires) {
    var evalResult = evaluateWiringSteps(lesson, wires);
    if (!evalResult) return null;

    var refNetMap = buildReferenceNetMap(lesson);
    var studentWires = Array.isArray(wires) ? wires : [];
    var solWires = Array.isArray(lesson.solutionWires) ? lesson.solutionWires : [];

    var kindByPair = {};
    function pairKey(a, b) {
        return a < b ? (a + '|' + b) : (b + '|' + a);
    }
    for (var si = 0; si < solWires.length; si++) {
        var sw = solWires[si];
        if (!sw || typeof sw.from !== 'string' || typeof sw.to !== 'string') continue;
        var pk = pairKey(sw.from, sw.to);
        if (!Object.prototype.hasOwnProperty.call(kindByPair, pk)) {
            kindByPair[pk] = sw.color === 'neutral' ? 'neutral' : 'live';
        }
    }

    var firstDirectIndexByPair = {};
    for (var wi = 0; wi < studentWires.length; wi++) {
        var w = studentWires[wi];
        if (!w || typeof w.from !== 'string' || typeof w.to !== 'string') continue;
        var wpk = pairKey(w.from, w.to);
        if (!Object.prototype.hasOwnProperty.call(firstDirectIndexByPair, wpk)) {
            firstDirectIndexByPair[wpk] = wi;
        }
    }

    var rows = [];
    var matchedPairs = {};
    var rowNo = 1;
    for (var i = 0; i < evalResult.steps.length; i++) {
        var step = evalResult.steps[i];
        var conns = Array.isArray(step.connections) ? step.connections : [];
        for (var j = 0; j < conns.length; j++) {
            var conn = conns[j];
            var key = pairKey(conn.from, conn.to);
            var directIdx = Object.prototype.hasOwnProperty.call(firstDirectIndexByPair, key)
                ? firstDirectIndexByPair[key]
                : -1;
            var status = 'pending';
            var wireIndex = -1;
            if (conn.completed) {
                if (directIdx >= 0) {
                    status = 'direct';
                    wireIndex = directIdx;
                    matchedPairs[key] = true;
                } else {
                    status = 'via';
                }
            }
            var netNumber = getWireNetNumber({ from: conn.from, to: conn.to }, refNetMap);
            var kind = Object.prototype.hasOwnProperty.call(kindByPair, key) ? kindByPair[key] : 'live';
            rows.push({
                no: rowNo++,
                stepNo: step.stepNo,
                stepTitle: step.title,
                from: conn.from,
                to: conn.to,
                netNumber: netNumber,
                kind: kind,
                status: status,
                wireIndex: wireIndex
            });
        }
    }

    var extraWires = [];
    for (var ei = 0; ei < studentWires.length; ei++) {
        var ew = studentWires[ei];
        if (!ew || typeof ew.from !== 'string' || typeof ew.to !== 'string') continue;
        if (Object.prototype.hasOwnProperty.call(matchedPairs, pairKey(ew.from, ew.to))) continue;
        extraWires.push({
            index: ei,
            from: ew.from,
            to: ew.to,
            crossGroup: getWireNetNumber(ew, refNetMap) === '?'
        });
    }

    return {
        rows: rows,
        total: rows.length,
        completed: evalResult.completedConnections,
        extraWires: extraWires
    };
}

// วัดแรงดันไฟฟ้ากระแสสลับ (V~) แบบสองจุดในวงจรควบคุม 220V (pure · ไม่เรียก solveCircuit · ไม่แก้ข้อมูลนำเข้า)
// ลำดับการตรวจ: Trip -> ปิดไฟ -> ลัดวงจร -> หาศักย์แต่ละขั้ว (หยุดแขนงทันทีเมื่อถึงขั้วใน liveNodes/neutralNodes)
function measureTwoPointVoltage(lesson, wires, inputs, sim, redTerm, blackTerm, opts) {
    var red = redTerm ? String(redTerm) : null;
    var black = blackTerm ? String(blackTerm) : null;
    var opt = opts || {};

    if (!red || !black) {
        return {
            status: 'IDLE',
            voltage: null,
            label: 'ยังไม่ได้เลือกขั้วครบ 2 จุด',
            detail: !red ? 'คลิกขั้วแรกเพื่อวางสายวัดแดง (R)' : 'คลิกขั้วที่สองเพื่อวางสายวัดดำ (B)',
            redTerm: red,
            blackTerm: black
        };
    }

    if (opt.tripped) {
        return {
            status: 'TRIPPED',
            voltage: null,
            label: 'เบรกเกอร์ตัดวงจร',
            detail: 'เบรกเกอร์ตัดอัตโนมัติ (Trip) — ไม่สามารถอ่านค่าแรงดันใช้งานได้',
            redTerm: red,
            blackTerm: black
        };
    }

    if (!sim || !sim.powerOn) {
        return {
            status: 'POWER_OFF',
            voltage: null,
            label: 'ปิดไฟ',
            detail: 'เบรกเกอร์ปิดอยู่ — เปิดเบรกเกอร์ 220V เพื่อวัดแรงดัน V~',
            redTerm: red,
            blackTerm: black
        };
    }

    var liveNodes = (sim && sim.liveNodes) || {};
    var neutralNodes = (sim && sim.neutralNodes) || {};
    function hasNode(map, key) {
        return Boolean(map && Object.prototype.hasOwnProperty.call(map, key) && map[key]);
    }

    if (sim.shortCircuit || hasNode(liveNodes, 'N') ||
        (hasNode(liveNodes, red) && hasNode(neutralNodes, red)) ||
        (hasNode(liveNodes, black) && hasNode(neutralNodes, black))) {
        return {
            status: 'SHORT',
            voltage: null,
            label: 'ลัดวงจร L–N',
            detail: 'พบการลัดวงจรระหว่าง L กับ N — หยุดจ่ายไฟและตรวจสอบสาย',
            redTerm: red,
            blackTerm: black
        };
    }

    var placed = Array.isArray(opt.placedComponentIds) ? opt.placedComponentIds : null;
    var activeLesson = placed ? getEffectiveLesson(lesson, placed) : lesson;
    var activeWires = placed ? filterActiveWires(activeLesson, wires) : (wires || []);
    var fault = opt.fault || null;
    var inp = inputs || {};
    var coils = (sim && sim.coils) || {};

    var adj = buildAdjacency(activeLesson, activeWires, inp, coils, fault);
    function addEdge(a, b) {
        if (!a || !b) return;
        if (!Object.prototype.hasOwnProperty.call(adj, a)) adj[a] = [];
        if (!Object.prototype.hasOwnProperty.call(adj, b)) adj[b] = [];
        adj[a].push(b);
        adj[b].push(a);
    }

    var lessonCoils = (activeLesson && Array.isArray(activeLesson.coils)) ? activeLesson.coils : [];
    for (var ki = 0; ki < lessonCoils.length; ki++) {
        var cl = lessonCoils[ki];
        if (!cl) continue;
        if (fault && fault.type === 'coil_open' && fault.coilId === cl.id) continue;
        addEdge(cl.a1, cl.a2);
    }

    var lessonLamps = (activeLesson && Array.isArray(activeLesson.lamps)) ? activeLesson.lamps : [];
    for (var li = 0; li < lessonLamps.length; li++) {
        var lp = lessonLamps[li];
        if (!lp) continue;
        addEdge(lp.x1, lp.x2);
    }

    function findPotential(startTerm) {
        var sLive = hasNode(liveNodes, startTerm);
        var sNeutral = hasNode(neutralNodes, startTerm);
        if (sLive && sNeutral) return 'UNDETERMINED';
        if (sLive) return 'L';
        if (sNeutral) return 'N';

        var visited = {};
        visited[startTerm] = true;
        var queue = [startTerm];
        var foundL = false;
        var foundN = false;

        while (queue.length > 0) {
            var cur = queue.shift();
            var nexts = Object.prototype.hasOwnProperty.call(adj, cur) ? adj[cur] : [];
            for (var i = 0; i < nexts.length; i++) {
                var nb = nexts[i];
                if (Object.prototype.hasOwnProperty.call(visited, nb)) continue;
                visited[nb] = true;
                var nbLive = hasNode(liveNodes, nb);
                var nbNeutral = hasNode(neutralNodes, nb);
                if (nbLive || nbNeutral) {
                    if (nbLive) foundL = true;
                    if (nbNeutral) foundN = true;
                    continue;
                }
                queue.push(nb);
            }
        }

        if (foundL && foundN) return 'UNDETERMINED';
        if (foundL) return 'L';
        if (foundN) return 'N';
        return 'FLOATING';
    }

    var redPot = findPotential(red);
    var blackPot = findPotential(black);

    if (redPot === 'UNDETERMINED' || blackPot === 'UNDETERMINED') {
        return {
            status: 'UNDETERMINED',
            voltage: null,
            label: 'ระบุค่าไม่ได้',
            detail: 'จุดวัดเชื่อมต่อได้ทั้งฝั่ง L และ N ผ่านโหลด (ยังไม่มีโมเดลแบ่งแรงดัน)',
            redTerm: red,
            blackTerm: black
        };
    }

    if (redPot === 'FLOATING' || blackPot === 'FLOATING') {
        return {
            status: 'FLOATING',
            voltage: null,
            label: 'ขั้วลอย',
            detail: 'มีจุดวัดที่ไม่ได้ต่อถึงทั้งฝั่ง L และ N (ขั้วลอย / วงจรเปิด)',
            redTerm: red,
            blackTerm: black
        };
    }

    if (redPot === blackPot) {
        return {
            status: 'VALUE',
            voltage: 0,
            label: '0 VAC',
            detail: 'ศักย์ไฟฟ้าเท่ากัน (' + redPot + '–' + blackPot + ')',
            redTerm: red,
            blackTerm: black
        };
    }

    return {
        status: 'VALUE',
        voltage: 220,
        label: '220 VAC',
        detail: 'มีความต่างศักย์ระหว่าง L กับ N',
        redTerm: red,
        blackTerm: black
    };
}
