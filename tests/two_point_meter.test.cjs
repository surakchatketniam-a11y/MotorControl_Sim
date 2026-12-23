const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.cjs');

function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

function makeMeterHarness() {
    const root = { innerHTML: '' };
    const saved = {};
    const timers = [];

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
        setTimeout(fn, ms) {
            timers.push({ fn, ms });
            return timers.length;
        },
        clearTimeout() {}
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

    function pressKey(key) {
        sim.onDocKeyDown({ key, target: { tagName: 'BODY' }, preventDefault() {} });
    }

    function flushTimers() {
        const list = timers.splice(0, timers.length);
        for (const t of list) t.fn();
    }

    return { sim, root, saved, timers, click, pressKey, flushTimers };
}

test('F-01: measureTwoPointVoltage ตรงตามตารางครบทุกแถว และสลับแดงดำได้ค่าเท่าเดิม', () => {
    const { sim } = makeMeterHarness();
    const dol = plain(sim.getLessonById('dol'));
    const wires = dol.solutionWires.map((w) => ({ ...w }));

    function assertPair(wList, inp, prevCoils, a, b, expectedStatus, expectedVoltage, opts) {
        const s = sim.solveCircuit(dol, wList, inp, prevCoils || {}, null, opts && opts.fault);
        const r1 = sim.measureTwoPointVoltage(dol, wList, inp, s, a, b, opts);
        const r2 = sim.measureTwoPointVoltage(dol, wList, inp, s, b, a, opts);
        assert.equal(r1.status, expectedStatus, `${a}-${b} status`);
        assert.equal(r2.status, expectedStatus, `${b}-${a} status`);
        assert.equal(r1.voltage, expectedVoltage, `${a}-${b} voltage`);
        assert.equal(r2.voltage, expectedVoltage, `${b}-${a} voltage`);
    }

    // เปิดไฟ ยังไม่กด START
    const onIdle = { powerOn: true };
    assertPair(wires, onIdle, {}, 'L', 'N', 'VALUE', 220);
    assertPair(wires, onIdle, {}, 'S2_3', 'S2_4', 'VALUE', 220);
    assertPair(wires, onIdle, {}, 'S2_4', 'N', 'VALUE', 0);
    assertPair(wires, onIdle, {}, 'K1_A1', 'K1_A2', 'VALUE', 0);
    assertPair(wires, onIdle, {}, 'S1_1', 'S1_2', 'VALUE', 0);
    assertPair(wires, onIdle, {}, 'F2_97', 'F2_98', 'VALUE', 220);

    // K1 ล็อกค้าง
    const sStart = sim.solveCircuit(dol, wires, { powerOn: true, startPressed: true }, {});
    assertPair(wires, { powerOn: true }, sStart.coils, 'K1_A1', 'K1_A2', 'VALUE', 220);
    assertPair(wires, { powerOn: true }, sStart.coils, 'S2_3', 'S2_4', 'VALUE', 0);
    assertPair(wires, { powerOn: true }, sStart.coils, 'K1_21', 'K1_22', 'VALUE', 220);

    // โอเวอร์โหลดทริป
    assertPair(wires, { powerOn: true, overloadTripped: true }, sStart.coils, 'F2_95', 'F2_96', 'VALUE', 220);

    // ถอดสาย K1_A2 -> N แล้วกด START ค้าง (ต้องหยุดแขนงที่ K1_A1 ใน liveNodes ไม่เดินทะลุผ่าน H1 ไปเจอ N)
    const noA2N = wires.filter((w) => !((w.from === 'K1_A2' && w.to === 'N') || (w.from === 'N' && w.to === 'K1_A2')));
    assertPair(noA2N, { powerOn: true, startPressed: true }, {}, 'K1_A2', 'N', 'VALUE', 220);

    // ถอด K1_A2 -> N และจำลอง coil_open ที่ K1 ขณะกด START ค้าง -> FLOATING
    const coilOpenFault = { id: 'dol_k1_coil_open', type: 'coil_open', coilId: 'K1' };
    assertPair(noA2N, { powerOn: true, startPressed: true }, {}, 'K1_A2', 'N', 'FLOATING', null, { fault: coilOpenFault });

    // ไม่ต่อสายเลย -> FLOATING
    assertPair([], { powerOn: true }, {}, 'S2_3', 'N', 'FLOATING', null);

    // ปิดเบรกเกอร์ปกติ -> POWER_OFF
    assertPair(wires, { powerOn: false }, {}, 'L', 'N', 'POWER_OFF', null);

    // เบรกเกอร์ตัดจากงาน B -> TRIPPED (ตรวจก่อน POWER_OFF)
    assertPair(wires, { powerOn: false }, {}, 'L', 'N', 'TRIPPED', null, { tripped: true });

    // จุดกลางโหลดสองตัวต่ออนุกรมระหว่าง L กับ N -> UNDETERMINED
    const seriesLesson = {
        id: 'series_test',
        contacts: [],
        coils: [{ id: 'C1', a1: 'L', a2: 'MID' }, { id: 'C2', a1: 'MID', a2: 'N' }],
        lamps: []
    };
    const sSeries = sim.solveCircuit(seriesLesson, [], { powerOn: true }, {});
    const rSeries = sim.measureTwoPointVoltage(seriesLesson, [], { powerOn: true }, sSeries, 'MID', 'N');
    assert.equal(rSeries.status, 'UNDETERMINED');
    assert.equal(rSeries.voltage, null);
    assert.equal(rSeries.label, 'ระบุค่าไม่ได้');

    // ลัดวงจร L-N -> SHORT
    const shortWires = [{ from: 'L', to: 'N', color: 'live' }];
    assertPair(shortWires, { powerOn: true }, {}, 'L', 'N', 'SHORT', null);
});

test('F-02: จุดเสีย DOL (F2 ขาด, S1 ค้างเปิด, คอยล์ขาด, K1 NO เสีย) วัดค่าได้ถูกต้อง', () => {
    const { sim } = makeMeterHarness();
    const dol = plain(sim.getLessonById('dol'));
    const wires = dol.solutionWires.map((w) => ({ ...w }));

    const f2Fault = sim.getFaultById(dol, 'dol_f2_nc_open');
    const s1Fault = sim.getFaultById(dol, 'dol_s1_nc_open');
    const coilFault = sim.getFaultById(dol, 'dol_k1_coil_open');
    const latchFault = sim.getFaultById(dol, 'dol_latch_open');

    // กด START ค้าง
    const inpHold = { powerOn: true, startPressed: true };
    const simF2 = sim.solveCircuit(dol, wires, inpHold, {}, null, f2Fault);
    assert.equal(sim.measureTwoPointVoltage(dol, wires, inpHold, simF2, 'F2_95', 'F2_96', { fault: f2Fault }).voltage, 220);

    const simS1 = sim.solveCircuit(dol, wires, inpHold, {}, null, s1Fault);
    assert.equal(sim.measureTwoPointVoltage(dol, wires, inpHold, simS1, 'S1_1', 'S1_2', { fault: s1Fault }).voltage, 220);

    const simCoil = sim.solveCircuit(dol, wires, inpHold, {}, null, coilFault);
    assert.equal(simCoil.coils.K1, false, 'K1 ต้องไม่ดูดเมื่อคอยล์ขาด');
    assert.equal(sim.measureTwoPointVoltage(dol, wires, inpHold, simCoil, 'K1_A1', 'K1_A2', { fault: coilFault }).voltage, 220);

    // ไม่กด START
    const inpIdle = { powerOn: true, startPressed: false };
    const simS1Idle = sim.solveCircuit(dol, wires, inpIdle, {}, null, s1Fault);
    assert.equal(sim.measureTwoPointVoltage(dol, wires, inpIdle, simS1Idle, 'S1_1', 'S1_2', { fault: s1Fault }).status, 'FLOATING');

    const simLatchIdle = sim.solveCircuit(dol, wires, inpIdle, {}, null, latchFault);
    assert.equal(sim.measureTwoPointVoltage(dol, wires, inpIdle, simLatchIdle, 'K1_13', 'K1_14', { fault: latchFault }).voltage, 220);
});

test('F-03 & F-04 & F-05 & F-06: โหมดวัดไม่แก้สาย/Undo, START ค้างไม่หลุดจาก timer 200ms, ปล่อยอัตโนมัติครบทุกกรณี, ไม่บันทึกลง localStorage', () => {
    const h = makeMeterHarness();
    h.sim.switchLesson('dol');
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    const origLen = h.sim.appState.wiresByLesson.dol.length;

    // ต่อสายค้างอยู่แล้วเปิดโหมดวัด -> ยกเลิกขั้วที่ค้าง
    h.sim.appState.selectedTerminal = 'L';
    h.click({ 'data-toggle-meter': '1' });
    assert.equal(h.sim.appState.meterMode, true);
    assert.equal(h.sim.appState.selectedTerminal, null);

    // คลิกเลือก R -> B -> คู่ใหม่ -> ยกเลิกเมื่อคลิกซ้ำขณะรอ B
    h.click({ 'data-term': 'S2_3' });
    assert.equal(h.sim.appState.meterRedTerm, 'S2_3');
    assert.equal(h.sim.appState.meterBlackTerm, null);
    h.click({ 'data-term': 'S2_3' });
    assert.equal(h.sim.appState.meterRedTerm, null);

    h.click({ 'data-term': 'S2_3' });
    h.click({ 'data-term': 'S2_4' });
    assert.equal(h.sim.appState.meterRedTerm, 'S2_3');
    assert.equal(h.sim.appState.meterBlackTerm, 'S2_4');
    assert.equal(h.sim.appState.wiresByLesson.dol.length, origLen);
    assert.equal(h.sim.appState.selectedWireIndex, null);

    // คลิกสายในโหมดวัด -> ไม่เลือกสาย
    h.click({ 'data-select-wire': '0' });
    assert.equal(h.sim.appState.selectedWireIndex, null);

    // เปิดไฟ -> กด START ปกติ -> กด START ค้างก่อน 200ms -> flush timer แล้วต้องยังค้าง
    h.click({ 'data-toggle-power': '1' });
    assert.match(h.root.innerHTML, /220 VAC/);
    h.click({ 'data-ctrl': 'start' });
    h.click({ 'data-toggle-start-hold': '1' });
    h.flushTimers();
    assert.equal(h.sim.appState.startHoldActive, true);
    assert.equal(h.sim.appState.startPressed, true);
    assert.match(h.root.innerHTML, /0 VAC/);

    // ไม่บันทึกลง localStorage
    const rawSaved = h.saved[Object.keys(h.saved)[0]] || '';
    assert.doesNotMatch(rawSaved, /meterMode|meterRedTerm|meterBlackTerm|startHoldActive/);

    // OVERLOAD ทริป -> ปล่อย START ค้างอัตโนมัติ
    h.click({ 'data-ctrl': 'overload' });
    assert.equal(h.sim.appState.startHoldActive, false);
    assert.equal(h.sim.appState.startPressed, false);
    h.click({ 'data-ctrl': 'overload' });

    // Trip จากลัดวงจร -> ปล่อย START ค้างก่อนคำนวณหลังตัดไฟ
    h.sim.appState.wiresByLesson.dol = [{ from: 'L', to: 'S2_3', color: 'live' }, { from: 'S2_4', to: 'N', color: 'neutral' }];
    h.click({ 'data-toggle-start-hold': '1' });
    assert.equal(h.sim.appState.startHoldActive, false);
    assert.equal(h.sim.appState.startPressed, false);
    assert.equal(h.sim.appState.powerOn, false);
    assert.match(h.root.innerHTML, /data-meter-status="TRIPPED"/);

    // ออกจากโหมดวัด -> เดินสายได้เหมือนเดิม
    h.click({ 'data-toggle-meter': '1' });
    assert.equal(h.sim.appState.meterMode, false);
    h.click({ 'data-term': 'L' });
    assert.equal(h.sim.appState.selectedTerminal, 'L');
});

test('F-07 & F-08 & F-09 & F-11 & F-12: ซ่อมบำรุงสลับโพรบ/มิเตอร์, โหมดตู้แจ้งขั้วกำลัง, Esc ล้างขั้ววัดก่อน, อีก 15 บทไม่มีมิเตอร์', () => {
    const h = makeMeterHarness();
    h.sim.switchLesson('dol');
    h.sim.setLabMode('troubleshoot');
    h.sim.renderApp();
    assert.equal(h.sim.appState.tsProbeMode, 'single');
    assert.match(h.root.innerHTML, /data-ts-probe-mode="single"/);

    // สลับเป็นมิเตอร์สองจุด
    h.click({ 'data-ts-probe-mode': 'two_point' });
    assert.equal(h.sim.appState.tsProbeMode, 'two_point');
    h.click({ 'data-term': 'F2_95' });
    h.click({ 'data-term': 'F2_96' });
    assert.equal(h.sim.appState.probedTerminal, null);
    assert.equal(h.sim.appState.meterRedTerm, 'F2_95');
    assert.equal(h.sim.appState.meterBlackTerm, 'F2_96');

    // เปลี่ยนโจทย์ -> ล้างขั้ววัด
    h.click({ 'data-action': 'next-fault' });
    assert.equal(h.sim.appState.meterRedTerm, null);
    assert.equal(h.sim.appState.meterBlackTerm, null);

    // โหมดตู้: คลิกขั้วกำลัง -> แจ้งว่ายังไม่รองรับ ไม่เลือกขั้วและไม่เพิ่มสาย
    h.sim.setLabMode('preset');
    h.sim.appState.boardStyle = 'cabinet';
    h.click({ 'data-toggle-meter': '1' });
    h.click({ 'data-power-term': 'P_L1' });
    assert.equal(h.sim.appState.selectedPowerTerminal, null);
    assert.match(h.root.innerHTML, /ยังไม่รองรับการวัดขั้ววงจรกำลัง 3 เฟส/);

    // F-11: Esc เมื่อเห็นแผงและมีขั้ววัดที่เลือก -> ล้างขั้ววัดก่อน
    h.click({ 'data-term': 'L' });
    h.click({ 'data-term': 'N' });
    h.pressKey('Escape');
    assert.equal(h.sim.appState.meterRedTerm, null);
    assert.equal(h.sim.appState.meterBlackTerm, null);

    // F-12: อีก 15 บทต้องไม่มีมิเตอร์สองจุด
    const lessons = plain(h.sim.LESSONS);
    for (const les of lessons) {
        if (les.id === 'dol') continue;
        h.sim.switchLesson(les.id);
        h.sim.renderApp();
        assert.doesNotMatch(h.root.innerHTML, /data-two-point-meter="1"/, `บท ${les.id} ต้องไม่แสดงมิเตอร์สองจุด`);
    }
});

test('F-R01 & F-R03: START ค้างถูกปล่อยครบทุกเส้นทางรวมกลับห้องเครื่องมือ, ค่าวัดอัปเดตหลัง STOP/ลบสาย/Undo, ซ่อมสำเร็จคืนปกติ, ตู้ไม่เพิ่มสายกำลัง', () => {
    const h = makeMeterHarness();
    const dol = plain(h.sim.getLessonById('dol'));

    function setupHoldOnDol() {
        h.sim.switchLesson('dol');
        h.sim.setLabMode('preset');
        h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
        h.click({ 'data-toggle-meter': '1' });
        h.click({ 'data-toggle-power': '1' });
        h.click({ 'data-toggle-start-hold': '1' });
        assert.equal(h.sim.appState.startHoldActive, true);
        assert.equal(h.sim.appState.startPressed, true);
    }

    // 1. ปิดโหมดวัด
    setupHoldOnDol();
    h.click({ 'data-toggle-meter': '1' });
    assert.equal(h.sim.appState.startHoldActive, false);
    assert.equal(h.sim.appState.startPressed, false);

    // 2. ปิดเบรกเกอร์
    setupHoldOnDol();
    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.startHoldActive, false);
    assert.equal(h.sim.appState.startPressed, false);

    // 3. เปลี่ยนบท
    setupHoldOnDol();
    h.sim.switchLesson('fwd_rev');
    assert.equal(h.sim.appState.startHoldActive, false);
    assert.equal(h.sim.appState.startPressed, false);
    assert.equal(h.sim.appState.meterMode, false);

    // 4. เปลี่ยนโหมดแล็บ
    setupHoldOnDol();
    h.sim.setLabMode('assembly');
    assert.equal(h.sim.appState.startHoldActive, false);
    assert.equal(h.sim.appState.startPressed, false);
    assert.equal(h.sim.appState.meterMode, false);

    // 5. กลับหน้าแรก
    setupHoldOnDol();
    h.click({ 'data-go-home': '1' });
    assert.equal(h.sim.appState.view, 'home');
    assert.equal(h.sim.appState.startHoldActive, false);
    assert.equal(h.sim.appState.startPressed, false);

    // 6. สลับกลับโพรบจุดเดียว & 7. เปลี่ยนโจทย์ซ่อม
    h.sim.switchLesson('dol');
    h.sim.setLabMode('troubleshoot');
    h.click({ 'data-ts-probe-mode': 'two_point' });
    h.click({ 'data-toggle-power': '1' });
    h.click({ 'data-toggle-start-hold': '1' });
    assert.equal(h.sim.appState.startHoldActive, true);
    h.click({ 'data-ts-probe-mode': 'single' });
    assert.equal(h.sim.appState.startHoldActive, false);
    assert.equal(h.sim.appState.startPressed, false);

    h.click({ 'data-ts-probe-mode': 'two_point' });
    h.click({ 'data-toggle-start-hold': '1' });
    assert.equal(h.sim.appState.startHoldActive, true);
    h.click({ 'data-action': 'next-fault' });
    assert.equal(h.sim.appState.startHoldActive, false);
    assert.equal(h.sim.appState.startPressed, false);

    // 8. F-R01: กลับห้องเครื่องมือ -> ยืนยันใบเบิกใหม่ -> เปิดเบรกเกอร์ แล้ว K1 ต้องไม่ทำงานจนกว่าจะกด START
    h.sim.switchLesson('dol');
    h.sim.setLabMode('assembly');
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    h.click({ 'data-action': 'teacher-requisition' });
    h.click({ 'data-action': 'place-all' });
    h.click({ 'data-toggle-meter': '1' });
    h.click({ 'data-toggle-power': '1' });
    h.click({ 'data-toggle-start-hold': '1' });
    assert.equal(h.sim.appState.startHoldActive, true);
    assert.equal(h.sim.appState.coils.K1, true);

    h.click({ 'data-action': 'reopen-toolroom' });
    assert.equal(h.sim.appState.startHoldActive, false);
    assert.equal(h.sim.appState.startPressed, false);
    assert.equal(h.sim.appState.meterMode, false);
    assert.equal(h.sim.appState.meterRedTerm, null);
    assert.equal(h.sim.appState.meterBlackTerm, null);

    h.click({ 'data-action': 'teacher-requisition' });
    h.click({ 'data-action': 'place-all' });
    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, true);
    assert.equal(Boolean(h.sim.appState.coils.K1), false, 'หลังกลับห้องเครื่องมือและเปิดเบรกเกอร์ใหม่ K1 ต้องยังไม่ทำงานจนกว่าจะกด START');

    // 9. resetProgressState ต้องปล่อย START ค้างและล้างสถานะมิเตอร์
    h.click({ 'data-toggle-meter': '1' });
    h.click({ 'data-toggle-start-hold': '1' });
    h.sim.resetProgressState();
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.startHoldActive, false);
    assert.equal(h.sim.appState.startPressed, false);
    assert.equal(h.sim.appState.meterMode, false);

    // 10. ค่าวัดของคู่ขั้วเดิมอัปเดตหลัง STOP, ลบสาย และ Undo
    h.sim.switchLesson('dol');
    h.sim.setLabMode('preset');
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    h.click({ 'data-toggle-meter': '1' });
    h.click({ 'data-term': 'K1_A1' });
    h.click({ 'data-term': 'K1_A2' });
    h.click({ 'data-toggle-power': '1' });
    assert.match(h.root.innerHTML, /data-meter-status="VALUE"[^>]*>[\s\S]*?0 VAC/);
    h.click({ 'data-ctrl': 'start' });
    h.flushTimers();
    assert.match(h.root.innerHTML, /data-meter-status="VALUE"[^>]*>[\s\S]*?220 VAC/);
    h.click({ 'data-ctrl': 'stop' });
    h.flushTimers();
    assert.match(h.root.innerHTML, /data-meter-status="VALUE"[^>]*>[\s\S]*?0 VAC/);

    // ลบสาย S1_2 -> S2_3 และ S2_3 -> K1_13 -> S2_3 กลายเป็น FLOATING แล้ว Undo กลับมาเป็น 220 VAC
    const wWithoutS23 = dol.solutionWires.filter((w) => w.from !== 'S2_3' && w.to !== 'S2_3');
    h.click({ 'data-term': 'S2_3' });
    h.click({ 'data-term': 'N' });
    assert.match(h.root.innerHTML, /data-meter-status="VALUE"[^>]*>[\s\S]*?220 VAC/);
    h.sim.beginUndoTxn();
    h.sim.setCurrentWires(wWithoutS23);
    h.sim.renderApp();
    assert.match(h.root.innerHTML, /data-meter-status="FLOATING"/);
    h.click({ 'data-action': 'undo-wiring' });
    assert.match(h.root.innerHTML, /data-meter-status="VALUE"[^>]*>[\s\S]*?220 VAC/);

    // 11. ซ่อมบำรุง: ซ่อมสำเร็จแล้วค่าวัดกลับเป็นปกติ (โจทย์ dol_f2_nc_open)
    h.sim.switchLesson('dol');
    h.sim.setLabMode('troubleshoot');
    const faults = plain(h.sim.getFaultScenariosForLesson(dol));
    const f2Idx = faults.findIndex((f) => f.id === 'dol_f2_nc_open');
    assert.ok(f2Idx >= 0);
    h.sim.appState.faultIndexByLesson.dol = f2Idx;
    h.click({ 'data-ts-probe-mode': 'two_point' });
    h.click({ 'data-term': 'F2_95' });
    h.click({ 'data-term': 'F2_96' });
    h.click({ 'data-toggle-power': '1' });
    assert.match(h.root.innerHTML, /data-meter-status="VALUE"[^>]*>[\s\S]*?220 VAC/);
    h.click({ 'data-pick-diagnosis': 'dol_f2_nc_open' });
    h.click({ 'data-action': 'submit-diagnosis' });
    assert.equal(h.sim.appState.faultRepaired, true);
    assert.match(h.root.innerHTML, /data-meter-status="VALUE"[^>]*>[\s\S]*?0 VAC/);

    // 12. โหมดตู้: คลิกขั้วกำลังแล้วจำนวนสายกำลังไม่เปลี่ยน
    h.sim.switchLesson('dol');
    h.sim.setLabMode('preset');
    h.sim.appState.boardStyle = 'cabinet';
    const powerBefore = h.sim.currentPowerWires().length;
    h.click({ 'data-toggle-meter': '1' });
    h.click({ 'data-power-term': 'P_L1' });
    h.click({ 'data-power-term': 'P_L2' });
    assert.equal(h.sim.currentPowerWires().length, powerBefore, 'คลิกขั้วกำลังในโหมดวัดต้องไม่เพิ่มสายกำลัง');
    assert.equal(h.sim.appState.selectedPowerTerminal, null);
});
