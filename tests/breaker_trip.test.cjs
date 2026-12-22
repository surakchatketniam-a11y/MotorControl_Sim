const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.cjs');

function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

function makeUiHarness(extra) {
    const root = { innerHTML: '' };
    const saved = {};
    const timeouts = [];
    const clearedTimers = [];
    let nowMs = 1000;
    let nextRafId = 200;
    let lastRafCallback = null;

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

    const sim = loadSim(Object.assign({
        document: fakeDocument,
        localStorage: fakeStorage,
        performance: { now: () => nowMs },
        requestAnimationFrame: (cb) => {
            lastRafCallback = cb;
            return ++nextRafId;
        },
        cancelAnimationFrame: (id) => {
            clearedTimers.push(id);
        },
        setTimeout: (fn, ms) => {
            timeouts.push({ fn, ms });
            return timeouts.length;
        },
        clearTimeout: () => {}
    }, extra || {}));

    function makeClickTarget(attrs) {
        return {
            closest(selector) {
                for (const key of Object.keys(attrs)) {
                    if (selector === `[${key}]` || selector === `[${key}="${attrs[key]}"]`) {
                        return { getAttribute: (name) => attrs[name] };
                    }
                }
                return null;
            }
        };
    }

    function click(attrs) {
        sim.onDocClick({ target: makeClickTarget(attrs) });
    }

    function changeLesson(nextId) {
        sim.onDocChange({
            target: {
                value: nextId,
                matches(selector) { return selector === '[data-lesson-select]'; }
            }
        });
    }

    function flushTimeouts() {
        while (timeouts.length > 0) {
            const job = timeouts.shift();
            job.fn();
        }
    }

    function advanceRaf(deltaMs) {
        assert.equal(typeof lastRafCallback, 'function', 'ต้องมี rAF callback ลงทะเบียนอยู่');
        const cb = lastRafCallback;
        lastRafCallback = null;
        nowMs += deltaMs;
        cb(nowMs);
    }

    return {
        sim,
        root,
        saved,
        clearedTimers,
        timeouts,
        click,
        changeLesson,
        flushTimeouts,
        advanceRaf
    };
}

test('classifyBreakerTrip (pure): ลำดับความสำคัญ CONTROL_SHORT > CONTACTOR_CONFLICT > POWER_PHASE_SHORT', () => {
    const sim = loadSim();
    assert.equal(sim.classifyBreakerTrip({ shortCircuit: false, phaseShort: false }, { phaseShort: false }, true), null);
    assert.equal(sim.classifyBreakerTrip({ shortCircuit: true, phaseShort: true }, { phaseShort: true }, true), 'CONTROL_SHORT');
    assert.equal(sim.classifyBreakerTrip({ shortCircuit: false, phaseShort: true }, { phaseShort: true }, true), 'CONTACTOR_CONFLICT');
    assert.equal(sim.classifyBreakerTrip({ shortCircuit: false, phaseShort: false }, { phaseShort: true }, true), 'POWER_PHASE_SHORT');
    // ถ้าไม่ได้อยู่ในโหมดตู้ (checkPower = false) จะไม่ตรวจ POWER_PHASE_SHORT
    assert.equal(sim.classifyBreakerTrip({ shortCircuit: false, phaseShort: false }, { phaseShort: true }, false), null);
});

test('B-01 & B-10 & B-11: เปิดเบรกเกอร์ขณะ L ชน N ตัดทันที, เปิดซ้ำตัดอีก, แก้สายแล้วเปิดสำเร็จ', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.wiresByLesson.dol = [{ from: 'L', to: 'N', color: 'neutral' }];
    h.sim.renderApp();

    // B-01: เปิดเบรกเกอร์ขณะ L ชน N
    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');
    assert.equal(h.sim.appState.breakerTrip.trigger, 'POWER_ON');
    assert.equal(h.sim.appState.breakerTrip.lessonId, 'dol');
    assert.match(h.root.innerHTML, /วงจรควบคุม L ชน N/);
    assert.match(h.root.innerHTML, /data-breaker-trip-notice="CONTROL_SHORT"/);

    // B-10: เปิดเบรกเกอร์ซ้ำขณะยังมีเหตุลัดวงจร -> ตัดซ้ำ
    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');
    assert.equal(h.sim.appState.breakerTrip.trigger, 'POWER_ON');

    // B-11: แก้สายถูกต้องแล้วเปิดเบรกเกอร์ใหม่ -> สำเร็จและล้าง breakerTrip
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, true);
    assert.equal(h.sim.appState.breakerTrip, null);
    assert.doesNotMatch(h.root.innerHTML, /data-breaker-trip-notice/);
});

test('B-02 & B-07 & B-08 & B-09: DOL ต่อ L→S2_3, S2_4→N เปิดไฟได้ กด START แล้วตัด, ปล่อยปุ่มไม่กลับมา, render ใหม่และเปิดแบบวงจรยังเห็น Trip', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.wiresByLesson.dol = [
        { from: 'L', to: 'S2_3', color: 'live' },
        { from: 'S2_4', to: 'N', color: 'neutral' }
    ];
    h.sim.renderApp();

    // เปิดเบรกเกอร์ก่อน (ยังไม่ชนเพราะ S2 เปิดอยู่)
    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, true);
    assert.equal(h.sim.appState.breakerTrip, null);

    // B-02: กด START -> ตัดทันที
    h.click({ 'data-ctrl': 'start' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(Object.values(h.sim.appState.coils).some(Boolean), false);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');
    assert.equal(h.sim.appState.breakerTrip.trigger, 'START');
    assert.equal(h.sim.appState.breakerTrip.lessonId, 'dol');
    assert.match(h.root.innerHTML, /วงจรควบคุม L ชน N/);
    assert.match(h.root.innerHTML, /กดปุ่ม START/);

    // B-07: ปล่อยปุ่ม START (setTimeout 200ms) แล้วไฟไม่กลับมาเอง และเหตุ Trip ยังอยู่
    assert.ok(h.timeouts.length > 0, 'ต้องมี timeout ปล่อยปุ่ม START');
    h.flushTimeouts();
    assert.equal(h.sim.appState.startPressed, false);
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');

    // B-08: Render ใหม่และสลับ boardStyle แล้วเหตุ Trip ยังอยู่
    h.sim.renderApp();
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.match(h.root.innerHTML, /data-breaker-trip-notice="CONTROL_SHORT"/);
    h.click({ 'data-board-style': 'cabinet' });
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.match(h.root.innerHTML, /data-breaker-trip-notice="CONTROL_SHORT"/);
    assert.match(h.root.innerHTML, /วงจรควบคุม L ชน N/);

    // B-09: เปิดแบบวงจร (showDiagram) ต้องยังเห็นเหตุ Trip ทั้งใน banner และ notice
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.appState.showDiagram, true);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.match(h.root.innerHTML, /data-breaker-trip-notice="CONTROL_SHORT"/);
    assert.match(h.root.innerHTML, /\[TRIP\]/);
    assert.match(h.root.innerHTML, /วงจรควบคุม L ชน N/);

    // กลับมาหน้าแผง -> เหตุ Trip ยังอยู่
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.appState.showDiagram, false);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.match(h.root.innerHTML, /data-breaker-trip-notice="CONTROL_SHORT"/);

    // หลังปล่อยปุ่มแล้วเปิดเบรกเกอร์ใหม่ได้ แต่ถ้ากด START อีกโดยไม่แก้สาย ต้องตัดซ้ำ
    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, true);
    assert.equal(h.sim.appState.breakerTrip, null);
    h.click({ 'data-ctrl': 'start' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');
    assert.equal(h.sim.appState.breakerTrip.trigger, 'START');
});

test('B-03: เกิดลัดวงจรเมื่อเปลี่ยน Selector จาก OFF เป็น AUTO', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('water_pump');
    h.sim.appState.selectorMode = 'OFF';
    h.sim.appState.wiresByLesson.water_pump = [
        { from: 'L', to: 'SE_C', color: 'live' },
        { from: 'SE_A', to: 'N', color: 'neutral' }
    ];
    h.sim.renderApp();

    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, true);
    assert.equal(h.sim.appState.breakerTrip, null);

    h.click({ 'data-selector': 'AUTO' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');
    assert.equal(h.sim.appState.breakerTrip.trigger, 'SELECTOR');
    assert.match(h.root.innerHTML, /เปลี่ยนสวิตช์เลือกโหมด/);
});

test('B-04: เกิดลัดวงจรเมื่อ Timer T1 ครบเวลาใน Star-Delta (หยุด Timer และล้างสถานะ)', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('star_delta');
    const sd = plain(h.sim.getLessonById('star_delta'));
    // สายเฉลย Star-Delta + สายลัดวงจรเฉพาะตอนเข้า Delta (K2_A1 ต่อตรงลง N? ระวัง: K2_A1 ช่วง Star ยังไม่เชื่อม L เพราะ T1_15-18 NO เปิดอยู่)
    // ต่อ L -> T1_15 อยู่แล้วในสายเฉลย, เมื่อ T1 ครบเวลา T1_18 จะมีไฟ -> ต่อ T1_18 -> N จะลัดวงจรเฉพาะเมื่อ Timer ครบเวลา!
    // หมายเหตุ: สายเฉลยมี T1_18 -> K3_21 อยู่แล้ว ดังนั้นเพิ่มสาย T1_18 -> N (วงจรทดสอบเฉพาะเพื่อจำลองลัดวงจรหลัง Timer ครบเวลา)
    const testWires = sd.solutionWires
        .filter((w) => !(w.from === 'T1_18' && w.to === 'K3_21') && !(w.from === 'K3_21' && w.to === 'T1_18'))
        .concat([{ from: 'T1_18', to: 'N', color: 'neutral' }]);
    h.sim.appState.wiresByLesson.star_delta = testWires;
    h.sim.appState.presetSeconds = 2;
    h.sim.renderApp();

    // เปิดเบรกเกอร์และกด START -> เข้า STAR และ Timer T1 เริ่มเดิน
    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, true);
    h.click({ 'data-ctrl': 'start' });
    h.flushTimeouts();

    // ยืนยันว่า Timer กำลังทำงานจริงก่อนครบเวลา
    assert.equal(h.sim.appState.powerOn, true);
    assert.equal(h.sim.appState.coils.T1, true);
    const activeRafId = h.sim.appState.rafId;
    assert.notEqual(activeRafId, null);

    // ขยับเวลา 1.0s -> ยังไม่ครบ ยังทำงานปกติ
    h.advanceRaf(1000);
    assert.equal(h.sim.appState.powerOn, true);
    assert.ok(h.sim.appState.elapsedSeconds > 0);
    assert.equal(h.clearedTimers.length, 0);

    // ขยับเวลาอีก 1.1s -> ครบ presetSeconds (2s) -> T1 ครบเวลาและเกิด CONTROL_SHORT
    const rafIdBeforeTimeout = h.sim.appState.rafId;
    assert.notEqual(rafIdBeforeTimeout, null);
    h.advanceRaf(1100);
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');
    assert.equal(h.sim.appState.breakerTrip.trigger, 'TIMER');
    assert.equal(h.sim.appState.rafId, null);
    assert.equal(h.sim.appState.elapsedSeconds, 0);
    assert.equal(h.sim.appState.t1TimedOut, false);
    assert.equal(h.sim.appState.t2TimedOut, false);
    assert.equal(Object.values(h.sim.appState.coils).some(Boolean), false);
    assert.ok(h.clearedTimers.includes(rafIdBeforeTimeout), 'ต้องเรียก cancelAnimationFrame เพื่อหยุด Timer');
    assert.match(h.root.innerHTML, /Timer ครบเวลา/);
});

test('B-05: FWD/REV ไม่มี Interlock แล้วคอยล์ K1+K2 ทำงานชนกัน -> CONTACTOR_CONFLICT', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('fwd_rev');
    const fr = plain(h.sim.getLessonById('fwd_rev'));
    // ตัด NC Interlock ออกจากสายเฉลยและต่อตรงเข้าคอยล์ทั้งสองฝั่ง (วงจรทดสอบเฉพาะ)
    const noInterlock = fr.solutionWires
        .filter((w) => !['K2_21', 'K2_22', 'K1_21', 'K1_22'].includes(w.from) && !['K2_21', 'K2_22', 'K1_21', 'K1_22'].includes(w.to))
        .concat([
            { from: 'S2_4', to: 'K1_A1', color: 'live' },
            { from: 'S3_4', to: 'K2_A1', color: 'live' }
        ]);
    h.sim.appState.wiresByLesson.fwd_rev = noInterlock;
    h.sim.renderApp();

    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, true);

    // กด FWD แล้วปล่อย -> K1 ล็อกค้าง
    h.click({ 'data-ctrl': 'start' });
    h.flushTimeouts();
    assert.equal(h.sim.appState.powerOn, true);
    assert.equal(h.sim.appState.coils.K1, true);
    assert.equal(h.sim.appState.coils.K2, false);

    // กด REV ขณะ K1 ทำงาน -> K1 + K2 ชนกัน -> CONTACTOR_CONFLICT
    h.click({ 'data-ctrl': 'rev' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(Object.values(h.sim.appState.coils).some(Boolean), false);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTACTOR_CONFLICT');
    assert.equal(h.sim.appState.breakerTrip.trigger, 'REV');
    assert.match(h.root.innerHTML, /คอนแทคเตอร์ทำงานขัดกัน/);
});

test('B-06: ลัดวงจรระหว่างเฟสในวงจรกำลังโหมดตู้ -> POWER_PHASE_SHORT', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.boardStyle = 'cabinet';
    h.sim.appState.powerWiresByLesson.dol = [{ from: 'P_L1', to: 'P_L2', phase: 'L1' }];
    h.sim.renderApp();

    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.equal(h.sim.appState.breakerTrip.reason, 'POWER_PHASE_SHORT');
    assert.equal(h.sim.appState.breakerTrip.trigger, 'POWER_ON');
    assert.match(h.root.innerHTML, /ลัดวงจรระหว่างเฟสในวงจรกำลัง/);

    // เปิดแบบวงจรในโหมดตู้ -> ต้องยังเห็นเหตุ POWER_PHASE_SHORT
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.appState.breakerTrip.reason, 'POWER_PHASE_SHORT');
    assert.match(h.root.innerHTML, /ลัดวงจรระหว่างเฟสในวงจรกำลัง/);
});

test('B-12: เปลี่ยนบทเรียนแล้วล้างเหตุ breakerTrip ของบทเดิม', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.wiresByLesson.dol = [{ from: 'L', to: 'N', color: 'neutral' }];
    h.sim.renderApp();
    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.breakerTrip.active, true);

    h.changeLesson('fwd_rev');
    assert.equal(h.sim.appState.lessonId, 'fwd_rev');
    assert.equal(h.sim.appState.breakerTrip, null);
    assert.equal(h.sim.appState.powerOn, false);
    assert.doesNotMatch(h.root.innerHTML, /data-breaker-trip-notice/);
});

test('B-13: Overload Trip ไม่ถูกตีความเป็น Breaker Trip และยังแสดงสถานะโอเวอร์โหลดกับหลอด H3', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    h.sim.renderApp();

    h.click({ 'data-toggle-power': '1' });
    h.click({ 'data-ctrl': 'start' });
    h.flushTimeouts();
    assert.equal(h.sim.appState.powerOn, true);
    assert.equal(h.sim.appState.coils.K1, true);

    // ทริปโอเวอร์โหลด F2
    h.click({ 'data-ctrl': 'overload' });
    assert.equal(h.sim.appState.overloadTripped, true);
    assert.equal(h.sim.appState.powerOn, true, 'Overload Trip ต้องไม่ตัดเบรกเกอร์หลัก');
    assert.equal(h.sim.appState.breakerTrip, null, 'Overload Trip ต้องไม่ถูกตีความเป็น breakerTrip');
    assert.equal(h.sim.appState.coils.K1, false);
    assert.match(h.root.innerHTML, /โอเวอร์โหลดทริป/);
    assert.doesNotMatch(h.root.innerHTML, /data-breaker-trip-notice/);
});

test('B-14: สายเฉลยครบ 16 บทไม่เกิด False Trip ทั้งวงจรควบคุมและวงจรกำลังโหมดตู้', () => {
    const h = makeUiHarness();
    const lessons = plain(h.sim.LESSONS);
    assert.equal(lessons.length, 16);

    for (const lesson of lessons) {
        h.sim.switchLesson(lesson.id);
        h.sim.appState.boardStyle = 'cabinet';
        h.sim.appState.wiresByLesson[lesson.id] = lesson.solutionWires.map((w) => ({ ...w }));
        const pSchema = plain(h.sim.getPowerSchemaForLesson(lesson));
        h.sim.appState.powerWiresByLesson[lesson.id] = pSchema.solutionPowerWires.map((w) => ({ ...w }));
        h.sim.renderApp();

        // เปิดเบรกเกอร์
        h.click({ 'data-toggle-power': '1' });
        assert.equal(h.sim.appState.powerOn, true, `บท ${lesson.id} เปิดไฟต้องไม่ตัดผิด`);
        assert.equal(h.sim.appState.breakerTrip, null, `บท ${lesson.id} ต้องไม่มี breakerTrip หลังเปิดไฟ`);

        // ถ้ามี selector ทดสอบเปลี่ยนเป็น MAN แล้ว AUTO
        if (lesson.controls && lesson.controls.selector) {
            h.click({ 'data-selector': 'MAN' });
            assert.equal(h.sim.appState.breakerTrip, null, `บท ${lesson.id} โหมด MAN ต้องไม่ตัดผิด`);
            h.click({ 'data-selector': 'AUTO' });
            assert.equal(h.sim.appState.breakerTrip, null, `บท ${lesson.id} โหมด AUTO ต้องไม่ตัดผิด`);
            h.click({ 'data-selector': 'MAN' });
        }

        // ทดสอบกด START (ถ้ามี)
        if (!lesson.controls || lesson.controls.start !== false) {
            h.click({ 'data-ctrl': 'start' });
            h.flushTimeouts();
            assert.equal(h.sim.appState.powerOn, true, `บท ${lesson.id} กด START ต้องไม่ตัดผิด`);
            assert.equal(h.sim.appState.breakerTrip, null, `บท ${lesson.id} กด START ต้องไม่มี breakerTrip`);
        }

        // ถ้ามี REV ทดสอบกด REV ขณะ K1 ทำงาน
        if (lesson.controls && (lesson.controls.reverse || lesson.hasReverse)) {
            h.click({ 'data-ctrl': 'rev' });
            h.flushTimeouts();
            assert.equal(h.sim.appState.powerOn, true, `บท ${lesson.id} กด REV ต้องไม่ตัดผิด`);
            assert.equal(h.sim.appState.breakerTrip, null, `บท ${lesson.id} กด REV ต้องไม่มี breakerTrip`);
        }
    }
});

test('B-15: สายเดิมที่ผู้เรียนต่อไว้และประวัติ Undo/Redo ไม่เสียหายหลังเกิด Trip', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.renderApp();

    // ต่อสาย 2 เส้นผ่านคลิกจริงเพื่อให้มีประวัติ Undo
    h.click({ 'data-term': 'L' });
    h.click({ 'data-term': 'S2_3' });
    h.click({ 'data-term': 'S2_4' });
    h.click({ 'data-term': 'N' });
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 2);

    // เปิดไฟและกด START ให้เกิด Trip
    h.click({ 'data-toggle-power': '1' });
    h.click({ 'data-ctrl': 'start' });
    h.flushTimeouts();
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');

    // สายต้องอยู่ครบ 2 เส้น
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 2);

    // Undo / Redo ต้องทำงานได้ตามปกติ
    h.click({ 'data-action': 'undo-wiring' });
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 1);
    h.click({ 'data-action': 'redo-wiring' });
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 2);
});

test('B-R01: Overload ต้องไม่บดบังการตรวจ Contactor Conflict และยังแยกจาก CONTROL_SHORT กับบทที่อนุญาตหลายคอยล์', () => {
    const h = makeUiHarness();
    const fr = plain(h.sim.getLessonById('fwd_rev'));
    // 1. Overload พร้อม Contactor Conflict (K1 และ K2 ได้รับไฟพร้อมกันใน FWD/REV)
    const noInterlock = fr.solutionWires
        .filter((w) => !['K2_21', 'K2_22', 'K1_21', 'K1_22'].includes(w.from) && !['K2_21', 'K2_22', 'K1_21', 'K1_22'].includes(w.to))
        .concat([
            { from: 'L', to: 'K1_A1', color: 'live' },
            { from: 'L', to: 'K2_A1', color: 'live' }
        ]);
    h.sim.switchLesson('fwd_rev');
    h.sim.appState.wiresByLesson.fwd_rev = noInterlock;
    h.sim.appState.overloadTripped = true;
    h.sim.renderApp();
    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, false, 'Overload พร้อม K1+K2 ชนกันใน FWD/REV ต้องตัดเบรกเกอร์');
    assert.equal(Object.values(h.sim.appState.coils).some(Boolean), false);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTACTOR_CONFLICT');
    assert.match(h.root.innerHTML, /คอนแทคเตอร์ทำงานขัดกัน/);

    // 2. Overload พร้อม CONTROL_SHORT (L ชน N) -> ต้องยังเป็น CONTROL_SHORT (ลำดับความสำคัญสูงสุด)
    h.sim.switchLesson('fwd_rev');
    h.sim.appState.wiresByLesson.fwd_rev = [{ from: 'L', to: 'N', color: 'neutral' }];
    h.sim.appState.overloadTripped = true;
    h.sim.renderApp();
    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');

    // 3. Overload ปกติใน FWD/REV (สายเฉลย) ต้องไม่เกิด Breaker Trip
    h.sim.switchLesson('fwd_rev');
    h.sim.appState.wiresByLesson.fwd_rev = fr.solutionWires.map((w) => ({ ...w }));
    h.sim.appState.overloadTripped = true;
    h.sim.renderApp();
    h.click({ 'data-toggle-power': '1' });
    assert.equal(h.sim.appState.powerOn, true);
    assert.equal(h.sim.appState.breakerTrip, null);

    // 4. Sequential Motor (หลายคอยล์ทำงานพร้อมกันได้ตามปกติ แม้เปิด Overload)
    const seq = plain(h.sim.getLessonById('sequential'));
    const seqSim = plain(h.sim.solveCircuit(seq, seq.solutionWires, { powerOn: true, startPressed: true, t1TimedOut: true }, { K1: true, T1: true }));
    assert.equal(seqSim.phaseShort, false);
    assert.equal(seqSim.coils.K1, true);
    assert.equal(seqSim.coils.K2, true);

    // 5. Duty/Standby (K1/K2 ทำงานได้ตามเงื่อนไขเดิม และสลับสำรองเมื่อ F2 ทริป)
    const ds = plain(h.sim.getLessonById('duty_standby'));
    const dsTrip = plain(h.sim.solveCircuit(ds, ds.solutionWires, { powerOn: true, selectorMode: 'MAN', overloadTripped: true }, {}));
    assert.equal(dsTrip.phaseShort, false);
    assert.equal(dsTrip.coils.K1, false);
    assert.equal(dsTrip.coils.K2, true);
    assert.equal(dsTrip.motorMode, 'PUMP2_RUN');

    // 6. บทอื่นที่มีข้อห้ามคอยล์ทำงานพร้อมกัน (star_delta: K2+K3, fwd_rev_sd: K1+K2 / K3+K4, limit_switch, auto_cyclic, fwd_rev_pb, dc_brake)
    const conflictLessons = ['star_delta', 'fwd_rev_sd', 'limit_switch', 'auto_cyclic', 'fwd_rev_pb', 'dc_brake'];
    for (const lid of conflictLessons) {
        const les = plain(h.sim.getLessonById(lid));
        const pair = lid === 'star_delta' ? ['K2', 'K3'] : ['K1', 'K2'];
        const c1 = les.coils.find((c) => c.id === pair[0]);
        const c2 = les.coils.find((c) => c.id === pair[1]);
        const badWires = [
            { from: 'L', to: c1.a1, color: 'live' },
            { from: c1.a2, to: 'N', color: 'neutral' },
            { from: 'L', to: c2.a1, color: 'live' },
            { from: c2.a2, to: 'N', color: 'neutral' }
        ];
        const res = plain(h.sim.solveCircuit(les, badWires, { powerOn: true, overloadTripped: true }, {}));
        assert.equal(res.phaseShort, true, `บท ${lid} ขณะ overloadTripped ต้องยังตรวจพบ phaseShort`);
        assert.equal(res.motorMode, 'PHASE_SHORT', `บท ${lid} ขณะ overloadTripped ต้องคืน motorMode=PHASE_SHORT`);
    }
});

test('B-R02: ล้าง lastSimTrigger หลังประเมินเสร็จ ไม่นำ START เก่ามารายงานกับเหตุการณ์ใหม่', () => {
    const h = makeUiHarness();
    // กรณี 1: กด START ใน DOL สายปกติ -> ปล่อยมือ -> ต่อสาย L→N เพิ่ม -> เกิด CONTROL_SHORT ต้องไม่ระบุ trigger เป็น START
    h.sim.switchLesson('dol');
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    h.sim.renderApp();
    h.click({ 'data-toggle-power': '1' });
    h.click({ 'data-ctrl': 'start' });
    h.flushTimeouts();
    assert.equal(h.sim.appState.powerOn, true);
    assert.equal(h.sim.appState.breakerTrip, null);

    // ต่อสาย L → N ผ่านคลิกจริง (ไม่มี trigger START)
    h.click({ 'data-term': 'L' });
    h.click({ 'data-term': 'N' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');
    assert.notEqual(h.sim.appState.breakerTrip.trigger, 'START', 'ต้องไม่นำ START เก่ามารายงานกับการแก้สายภายหลัง');
    assert.doesNotMatch(h.root.innerHTML, /กดปุ่ม START/);

    // กรณี 2: กด START ในแผงมาตรฐาน แล้วเปลี่ยนไปโหมดตู้ที่มีสายกำลังลัดวงจร -> POWER_PHASE_SHORT ต้องไม่ระบุว่าเกิดจาก START
    const h2 = makeUiHarness();
    h2.sim.switchLesson('dol');
    h2.sim.appState.boardStyle = 'schematic';
    h2.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    h2.sim.appState.powerWiresByLesson.dol = [{ from: 'P_L1', to: 'P_L2', phase: 'L1' }];
    h2.sim.renderApp();
    h2.click({ 'data-toggle-power': '1' });
    h2.click({ 'data-ctrl': 'start' });
    h2.flushTimeouts();
    assert.equal(h2.sim.appState.powerOn, true);

    h2.click({ 'data-board-style': 'cabinet' });
    assert.equal(h2.sim.appState.powerOn, false);
    assert.equal(h2.sim.appState.breakerTrip.reason, 'POWER_PHASE_SHORT');
    assert.notEqual(h2.sim.appState.breakerTrip.trigger, 'START', 'ต้องไม่นำ START เก่ามารายงานเมื่อสลับเข้าโหมดตู้');
    assert.doesNotMatch(h2.root.innerHTML, /กดปุ่ม START/);
});
