const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.cjs');

function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

function edgeKey(a, b) {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function activeCoilIds(simResult) {
    const coils = simResult.coils || {};
    return Object.keys(coils).filter((k) => coils[k]).sort();
}

function makeUiHarness(initialStorage) {
    const root = { innerHTML: '' };
    const saved = Object.assign({}, initialStorage || {});
    const fakeDocument = {
        documentElement: { setAttribute() {} },
        getElementById(id) { return id === 'appRoot' ? root : null; },
        addEventListener() {}
    };
    const fakeStorage = {
        getItem(k) { return Object.prototype.hasOwnProperty.call(saved, k) ? saved[k] : null; },
        setItem(k, v) { saved[k] = String(v); },
        removeItem(k) { delete saved[k]; }
    };
    const fakeWindow = {
        addEventListener() {},
        matchMedia() {
            return { matches: false, addEventListener() {}, removeEventListener() {} };
        }
    };
    const sim = loadSim({
        document: fakeDocument,
        localStorage: fakeStorage,
        window: fakeWindow,
        setTimeout: () => 1,
        clearTimeout: () => {}
    });

    function click(attrs) {
        sim.onDocClick({
            target: {
                closest(selector) {
                    for (const key of Object.keys(attrs)) {
                        if (selector === `[${key}]` || selector === `[${key}="${attrs[key]}"]`) {
                            return { getAttribute: (name) => attrs[name] };
                        }
                    }
                    return null;
                }
            }
        });
    }

    return { sim, root, saved, click };
}

test('K-01: ข้อมูล Star-Delta มี 7 ขั้น 24 คู่ ตรงกับ solutionWires ไม่ขาดไม่ซ้ำ และ componentIds ตรงกับขั้ว', () => {
    const sim = loadSim();
    const les = plain(sim.getLessonById('star_delta'));
    assert.ok(Array.isArray(les.wiringSteps));
    assert.equal(les.wiringSteps.length, 7);

    const termMap = new Map(les.terminals.map((t) => [t.id, t]));
    const stepPairs = [];

    les.wiringSteps.forEach((st, idx) => {
        assert.equal(st.id, `star_delta_step_${idx + 1}`);
        assert.equal(st.stepNo, idx + 1);
        assert.ok(st.title && st.principle);
        assert.ok(st.requiredConnections.length >= 1 && st.requiredConnections.length <= 5,
            `ขั้น ${st.stepNo} ต้องมี 1–5 คู่`);

        const compsFromTerminals = new Set();
        for (const req of st.requiredConnections) {
            const tFrom = termMap.get(req.from);
            const tTo = termMap.get(req.to);
            assert.ok(tFrom, `ไม่พบขั้ว ${req.from}`);
            assert.ok(tTo, `ไม่พบขั้ว ${req.to}`);
            compsFromTerminals.add(tFrom.comp);
            compsFromTerminals.add(tTo.comp);
            stepPairs.push(edgeKey(req.from, req.to));
        }

        assert.deepEqual(
            new Set(st.componentIds),
            compsFromTerminals,
            `ขั้น ${st.stepNo} componentIds ต้องตรงกับอุปกรณ์ของขั้วในขั้นนั้น`
        );
    });

    assert.equal(stepPairs.length, 24);
    assert.equal(new Set(stepPairs).size, 24, 'ต้องไม่มีคู่ขั้วซ้ำ');

    const solPairs = new Set(les.solutionWires.map((w) => edgeKey(w.from, w.to)));
    assert.equal(solPairs.size, 24);
    assert.deepEqual(new Set(stepPairs), solPairs, 'ต้องครอบคลุม solutionWires ครบ 24 คู่แบบไม่สนทิศทาง');
});

test('K-02: buildReferenceNetMap ของ Star-Delta ได้ 11 กลุ่มตาม K1 และคงที่เสมอ', () => {
    const sim = loadSim();
    const les = plain(sim.getLessonById('star_delta'));
    const expectedAnchors = ['L', 'F2_96', 'S1_2', 'S2_4', 'T1_16', 'K2_22', 'T1_18', 'K3_22', 'K1_22', 'F2_98'];
    assert.deepEqual(les.referenceNetAnchors, expectedAnchors);

    const netMap = plain(sim.buildReferenceNetMap(les));
    const uniqueNets = new Set(Object.values(netMap));
    assert.equal(uniqueNets.size, 11, 'ต้องมี 11 กลุ่ม (1–10 และ N)');

    expectedAnchors.forEach((termId, i) => {
        assert.equal(netMap[termId], String(i + 1), `ขั้ว ${termId} ต้องอยู่กลุ่ม ${i + 1}`);
    });
    assert.equal(netMap.N, 'N');
    assert.equal(netMap.K1_A2, 'N');
    assert.equal(netMap.T1_A2, 'N');
    assert.equal(netMap.K3_A2, 'N');
    assert.equal(netMap.K2_A2, 'N');
    assert.equal(netMap.H1_X2, 'N');
    assert.equal(netMap.H2_X2, 'N');
    assert.equal(netMap.H3_X2, 'N');

    // สร้างซ้ำต้องได้ผลเท่าเดิม
    const netMap2 = plain(sim.buildReferenceNetMap(les));
    assert.deepEqual(netMap2, netMap);
    // ไม่ว่าผู้เรียนจะต่อสายอย่างไร กลุ่มอ้างอิงต้องไม่เปลี่ยน
    assert.equal(sim.getWireNetNumber({ from: 'L', to: 'F2_95' }, netMap), '1');
    assert.equal(sim.getWireNetNumber({ from: 'K1_A2', to: 'N' }, netMap), 'N');
    assert.equal(sim.getWireNetNumber({ from: 'L', to: 'N' }, netMap), '?');
});

test('K-03: ต่อสะสมทีละขั้นแล้วจำลองด้วย solveCircuit ได้ผลคอยล์ตรงตารางทั้ง 7 ขั้น', () => {
    const sim = loadSim();
    const les = plain(sim.getLessonById('star_delta'));

    const expected = {
        1: { pressed: [], released: [], timedOut: [] },
        2: { pressed: ['K1'], released: ['K1'], timedOut: ['K1'] },
        3: { pressed: ['K1', 'T1'], released: ['K1', 'T1'], timedOut: ['K1', 'T1'] },
        4: { pressed: ['K1', 'K3', 'T1'], released: ['K1', 'K3', 'T1'], timedOut: ['K1', 'T1'] },
        5: { pressed: ['K1', 'K3', 'T1'], released: ['K1', 'K3', 'T1'], timedOut: ['K1', 'K2', 'T1'] },
        6: { pressed: ['K1', 'K3', 'T1'], released: ['K1', 'K3', 'T1'], timedOut: ['K1', 'K2', 'T1'] },
        7: { pressed: ['K1', 'K3', 'T1'], released: ['K1', 'K3', 'T1'], timedOut: ['K1', 'K2', 'T1'] }
    };

    const wires = [];
    for (let stepNo = 1; stepNo <= 7; stepNo++) {
        const st = les.wiringSteps[stepNo - 1];
        for (const req of st.requiredConnections) {
            wires.push({ from: req.from, to: req.to, color: 'live' });
        }

        const rPressed = plain(sim.solveCircuit(les, wires, { powerOn: true, startPressed: true, t1TimedOut: false, overloadTripped: false }, {}));
        assert.deepEqual(activeCoilIds(rPressed), expected[stepNo].pressed, `ขั้น ${stepNo} กด START`);

        const rReleased = plain(sim.solveCircuit(les, wires, { powerOn: true, startPressed: false, t1TimedOut: false, overloadTripped: false }, rPressed.coils));
        assert.deepEqual(activeCoilIds(rReleased), expected[stepNo].released, `ขั้น ${stepNo} ปล่อย START`);

        const rTimedOut = plain(sim.solveCircuit(les, wires, { powerOn: true, startPressed: false, t1TimedOut: true, overloadTripped: false }, rReleased.coils));
        assert.deepEqual(activeCoilIds(rTimedOut), expected[stepNo].timedOut, `ขั้น ${stepNo} ครบเวลา T1`);

        const rOverload = plain(sim.solveCircuit(les, wires, { powerOn: true, startPressed: true, t1TimedOut: false, overloadTripped: true }, rPressed.coils));
        assert.deepEqual(activeCoilIds(rOverload), [], `ขั้น ${stepNo} โอเวอร์โหลดทริปต้องไม่มีคอยล์ทำงาน`);
    }
});

test('K-04: ไกด์ Star-Delta แผงว่าง 0/7, เฉลยครบ 7/7, พ่วงทางเลือกในกลุ่ม N, สาย L–N เตือน, ลบสายและ Undo ได้', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('star_delta');
    const les = plain(h.sim.getLessonById('star_delta'));

    // แผงว่าง 0/7
    const rEmpty = plain(h.sim.evaluateWiringSteps(les, []));
    assert.equal(rEmpty.totalSteps, 7);
    assert.equal(rEmpty.completedSteps, 0);
    assert.equal(rEmpty.completedConnections, 0);

    // สายเฉลยครบ 7/7
    const rFull = plain(h.sim.evaluateWiringSteps(les, les.solutionWires));
    assert.equal(rFull.totalSteps, 7);
    assert.equal(rFull.completedSteps, 7);
    assert.equal(rFull.completedConnections, 24);
    assert.equal(rFull.hasWarnings, false);
    assert.equal(rFull.allCompleteClean, true);

    // ต่อแบบพ่วงทางเลือกในกลุ่ม N (เปลี่ยน H1_X2 -> N เป็น H3_X2 -> N)
    const altWires = les.solutionWires.map((w) => (
        w.from === 'H1_X2' && w.to === 'N' ? { from: 'H3_X2', to: 'N', color: 'neutral' } : { ...w }
    ));
    const rAlt = plain(h.sim.evaluateWiringSteps(les, altWires));
    assert.equal(rAlt.completedSteps, 7, 'พ่วงทางเลือกในกลุ่ม N ต้องยังครบ 7/7');
    assert.equal(rAlt.hasWarnings, false);

    // สาย L–N ขึ้นคำเตือน
    const withShort = les.solutionWires.concat([{ from: 'L', to: 'N', color: 'live' }]);
    const rWarn = plain(h.sim.evaluateWiringSteps(les, withShort));
    assert.equal(rWarn.hasWarnings, true, 'สาย L–N ต้องขึ้นคำเตือน');
    assert.ok(rWarn.globalWarnings.length >= 1);

    // ลบสายผ่าน UI และ Undo กลับคืน
    h.sim.appState.wiresByLesson.star_delta = [];
    h.sim.renderApp();
    h.click({ 'data-term': 'L' });
    h.click({ 'data-term': 'F2_95' });
    h.click({ 'data-term': 'F2_96' });
    h.click({ 'data-term': 'S1_1' });
    assert.match(h.root.innerHTML, /data-guide-complete-steps="1"/, 'ต่อขั้น 1 ครบต้องเป็น 1/7');

    // Undo 1 เส้น -> สถานะต้องถอยเหลือ 0/7
    h.click({ 'data-action': 'undo-wiring' });
    assert.match(h.root.innerHTML, /data-guide-complete-steps="0"/, 'Undo แล้วสถานะต้องถอยเหลือ 0/7');

    // Redo กลับคืน -> 1/7
    h.click({ 'data-action': 'redo-wiring' });
    assert.match(h.root.innerHTML, /data-guide-complete-steps="1"/, 'Redo แล้วต้องกลับเป็น 1/7');
});

test('K-05: ระดับคำใบ้ 1–2 ไม่แสดงคู่ขั้ว ระดับ 3 แสดงคู่ขั้วและไฮไลต์อุปกรณ์ครบตาม componentIds ทั้ง 7 ขั้น', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('star_delta');
    const les = plain(h.sim.getLessonById('star_delta'));
    h.sim.appState.guideExpanded = true;

    for (let i = 0; i < les.wiringSteps.length; i++) {
        const st = les.wiringSteps[i];
        h.sim.appState.guideStepIndex = i;

        // ระดับ 1: หลักการ — ไม่แสดงรายการคู่ขั้ว
        h.sim.appState.guideHintLevel = 1;
        h.sim.renderApp();
        assert.doesNotMatch(h.root.innerHTML, /class="guided-conn-list"/, `ขั้น ${st.stepNo} ระดับ 1 ต้องไม่แสดงคู่ขั้ว`);

        // ระดับ 2: อุปกรณ์ — ไม่แสดงรายการคู่ขั้ว แต่ไฮไลต์ครบตาม componentIds
        h.sim.appState.guideHintLevel = 2;
        h.sim.renderApp();
        assert.doesNotMatch(h.root.innerHTML, /class="guided-conn-list"/, `ขั้น ${st.stepNo} ระดับ 2 ต้องไม่แสดงคู่ขั้ว`);
        for (const compId of st.componentIds) {
            const re = new RegExp(`data-comp-id="${compId}"[^>]*is-guide-highlight`);
            assert.match(h.root.innerHTML, re, `ขั้น ${st.stepNo} ระดับ 2 ต้องไฮไลต์อุปกรณ์ ${compId}`);
        }

        // ระดับ 3: คู่ขั้ว — แสดงรายการคู่ขั้ว และไฮไลต์ครบตาม componentIds
        h.sim.appState.guideHintLevel = 3;
        h.sim.renderApp();
        assert.match(h.root.innerHTML, /class="guided-conn-list"/, `ขั้น ${st.stepNo} ระดับ 3 ต้องแสดงคู่ขั้ว`);
        for (const compId of st.componentIds) {
            const re = new RegExp(`data-comp-id="${compId}"[^>]*is-guide-highlight`);
            assert.match(h.root.innerHTML, re, `ขั้น ${st.stepNo} ระดับ 3 ต้องไฮไลต์อุปกรณ์ ${compId}`);
        }
    }
});

test('K-06: ตารางสาย Star-Delta มี 24 แถว ซ่อนปลายทางเมื่อยังไม่เปิดเผย สายเฉลยครบได้ 24/24 ไม่มีสายนอกตาราง', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('star_delta');
    const les = plain(h.sim.getLessonById('star_delta'));

    const schedEmpty = plain(h.sim.buildWireSchedule(les, []));
    assert.equal(schedEmpty.rows.length, 24);
    assert.equal(schedEmpty.total, 24);
    assert.equal(schedEmpty.completed, 0);
    assert.equal(schedEmpty.extraWires.length, 0);

    // ตรวจการซ่อนปลายทางบน UI (ปิดโหมดครูเพื่อทดสอบการซ่อน)
    h.sim.appState.teacherMode = false;
    h.sim.appState.guideView = 'wires';
    h.sim.appState.guideExpanded = true;
    h.sim.appState.wireRevealed = {};
    h.sim.renderApp();
    assert.match(h.root.innerHTML, /0\/24/);
    assert.match(h.root.innerHTML, /\?/);

    // สายเฉลยครบ 24/24 ไม่มีสายนอกตาราง
    const schedFull = plain(h.sim.buildWireSchedule(les, les.solutionWires));
    assert.equal(schedFull.rows.length, 24);
    assert.equal(schedFull.completed, 24);
    assert.equal(schedFull.extraWires.length, 0);
    assert.ok(schedFull.rows.every((r) => r.status === 'direct'));
});

test('K-07: เปลี่ยน DOL → Star-Delta → DOL แล้วรีเซ็ตขั้น ระดับ และโฟกัส สายไม่หาย โหลดงานเก่าได้', () => {
    const legacySaved = {
        motor_control_sim_state_v1: JSON.stringify({
            schemaVersion: 1,
            passedLessons: { dol: true, star_delta: 'assisted' },
            usedSolutionByLesson: { star_delta: true },
            wiresByLesson: {
                dol: [{ from: 'L', to: 'F2_95', color: 'live' }],
                star_delta: [{ from: 'L', to: 'F2_95', color: 'live' }, { from: 'F2_96', to: 'S1_1', color: 'live' }]
            }
        })
    };
    const h = makeUiHarness(legacySaved);

    // ตรวจว่าโหลดงานเก่าได้และผลผ่านเดิมไม่เปลี่ยน
    assert.equal(h.sim.appState.passedLessons.dol, true);
    assert.equal(h.sim.appState.passedLessons.star_delta, 'assisted');
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 1);
    assert.equal(h.sim.appState.wiresByLesson.star_delta.length, 2);

    // DOL ตั้งค่าขั้น ระดับ โฟกัส
    h.sim.switchLesson('dol');
    h.sim.appState.guideStepIndex = 2;
    h.sim.appState.guideHintLevel = 3;
    h.sim.appState.wireFocusNo = 4;

    // เปลี่ยนไป Star-Delta -> ต้องรีเซ็ตขั้น ระดับ และโฟกัส
    h.sim.switchLesson('star_delta');
    assert.equal(h.sim.appState.guideStepIndex, 0);
    assert.equal(h.sim.appState.guideHintLevel, 1);
    assert.equal(h.sim.appState.wireFocusNo, null);
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 1);
    assert.equal(h.sim.appState.wiresByLesson.star_delta.length, 2);

    // ตั้งค่าใน Star-Delta แล้วกลับ DOL -> ต้องรีเซ็ตอีก และสาย/ผลผ่านเดิมไม่หาย
    h.sim.appState.guideStepIndex = 5;
    h.sim.appState.guideHintLevel = 3;
    h.sim.appState.wireFocusNo = 10;

    h.sim.switchLesson('dol');
    assert.equal(h.sim.appState.guideStepIndex, 0);
    assert.equal(h.sim.appState.guideHintLevel, 1);
    assert.equal(h.sim.appState.wireFocusNo, null);
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 1);
    assert.equal(h.sim.appState.wiresByLesson.star_delta.length, 2);
    assert.equal(h.sim.appState.passedLessons.dol, true);
    assert.equal(h.sim.appState.passedLessons.star_delta, 'assisted');
});

test('K-08: ไม่มีไกด์ Star-Delta ในโหมดซ่อมบำรุง ห้องเครื่องมือก่อนอนุมัติ ตู้ และแบบวงจรแทนที่แผง', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('star_delta');

    // โหมดซ่อมบำรุง
    h.sim.setLabMode('troubleshoot');
    h.sim.renderApp();
    assert.doesNotMatch(h.root.innerHTML, /data-guided-wiring="1"/);

    // ห้องเครื่องมือก่อนอนุมัติ
    h.sim.setLabMode('assembly');
    h.sim.appState.requisitionApprovedByLesson.star_delta = false;
    h.sim.renderApp();
    assert.doesNotMatch(h.root.innerHTML, /data-guided-wiring="1"/);

    // ตู้
    h.sim.setLabMode('preset');
    h.sim.appState.boardStyle = 'cabinet';
    h.sim.renderApp();
    assert.doesNotMatch(h.root.innerHTML, /data-guided-wiring="1"/);

    // แบบวงจรแทนที่แผง
    h.sim.appState.boardStyle = 'schematic';
    h.sim.appState.showDiagram = true;
    h.sim.renderApp();
    assert.doesNotMatch(h.root.innerHTML, /data-guided-wiring="1"/);

    // บทอื่นอีก 14 บท (ที่ไม่ใช่ dol และ star_delta) ต้องไม่มีไกด์
    const lessons = plain(h.sim.LESSONS);
    for (const les of lessons) {
        if (les.id === 'dol' || les.id === 'star_delta') continue;
        h.sim.switchLesson(les.id);
        h.sim.setLabMode('preset');
        h.sim.appState.boardStyle = 'schematic';
        h.sim.appState.showDiagram = false;
        h.sim.renderApp();
        assert.doesNotMatch(h.root.innerHTML, /data-guided-wiring="1"/, `บท ${les.id} ต้องไม่มีไกด์`);
    }
});
