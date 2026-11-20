// เทสต์ตัวจำลองวงจรควบคุมมอเตอร์ (Graph Solver + Grader + SVG Renderer)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.cjs');

const sim = loadSim();
const plain = (v) => JSON.parse(JSON.stringify(v));

test('lessons: สายเฉลยของทุกบทเรียน (DOL, FWD/REV, Star-Delta, Water Pump) ผ่านเกณฑ์ตรวจวงจร 100%', () => {
    assert.ok(plain(sim.LESSONS).length >= 4);
    for (const lesson of plain(sim.LESSONS)) {
        const res = plain(sim.gradeWiring(lesson, lesson.solutionWires));
        assert.equal(res.allPassed, true, lesson.id + ': ' + JSON.stringify(res.checks));
    }
});

test('DOL: ถ้าลืมต่อสายล็อกสถานะ K1(13-14) จะไม่ผ่านข้อ Self-Holding', () => {
    const dol = plain(sim.getLessonById('dol'));
    const noLatchWires = dol.solutionWires.filter((w) => w.to !== 'K1_13' && w.to !== 'K1_14');
    const res = plain(sim.gradeWiring(dol, noLatchWires));
    assert.equal(res.allPassed, false);
    assert.equal(res.checks[1].pass, true); // กด START ติด
    assert.equal(res.checks[2].pass, false); // ปล่อย START ดับ (ลืมล็อก)
});

test('Short Circuit: ถ้าต่อ L ชน N โดยตรงต้องตรวจพบการลัดวงจรทันที', () => {
    const dol = plain(sim.getLessonById('dol'));
    const bad = plain(sim.solveCircuit(dol, [{ from: 'L', to: 'N' }], { powerOn: true }, {}));
    assert.equal(bad.shortCircuit, true);
    assert.equal(bad.motorMode, 'SHORT_CIRCUIT');
    assert.equal(bad.coils.K1, false);
});

test('FWD/REV: ถ้าต่อตรงไม่ผ่าน NC Interlock แล้วกด REV ขณะหมุน FWD ต้องตรวจพบ Phase Short', () => {
    const fr = plain(sim.getLessonById('fwd_rev'));
    const unsafeWires = [
        { from: 'L', to: 'F2_95' },
        { from: 'F2_96', to: 'S1_1' },
        { from: 'S1_2', to: 'S2_3' },
        { from: 'S2_3', to: 'S3_3' },
        { from: 'S2_3', to: 'K1_13' },
        { from: 'S2_4', to: 'K1_14' },
        { from: 'S2_4', to: 'K1_A1' }, // ข้าม K2(21-22 NC)
        { from: 'S3_3', to: 'K2_13' },
        { from: 'S3_4', to: 'K2_14' },
        { from: 'S3_4', to: 'K2_A1' }, // ข้าม K1(21-22 NC)
        { from: 'K1_A2', to: 'K2_A2' },
        { from: 'K1_A2', to: 'N' }
    ];
    const grade = plain(sim.gradeWiring(fr, unsafeWires));
    assert.equal(grade.allPassed, false);
    assert.equal(grade.checks[2].pass, false); // ข้อ Interlock ต้องไม่ผ่าน
});

test('Star-Delta: สตาร์ทแบบ STAR (K1+T1+K3) แล้วสลับเป็น DELTA (K1+K2) เมื่อครบเวลา และทริปเมื่อ F2 ทำงาน', () => {
    const sd = plain(sim.getLessonById('star_delta'));
    const sStart = plain(sim.solveCircuit(sd, sd.solutionWires, { powerOn: true, startPressed: true, t1TimedOut: false }, {}));
    assert.equal(sStart.motorMode, 'STAR');
    assert.equal(sStart.coils.K1, true);
    assert.equal(sStart.coils.T1, true);
    assert.equal(sStart.coils.K3, true);
    assert.equal(sStart.coils.K2, false);
    assert.equal(sStart.lamps.H1, true);
    assert.equal(sStart.lamps.H2, false);
    assert.equal(sStart.lamps.H3, false);

    const sDelta = plain(sim.solveCircuit(sd, sd.solutionWires, { powerOn: true, t1TimedOut: true }, sStart.coils));
    assert.equal(sDelta.motorMode, 'DELTA');
    assert.equal(sDelta.coils.K1, true);
    assert.equal(sDelta.coils.K2, true);
    assert.equal(sDelta.coils.K3, false);
    assert.equal(sDelta.lamps.H1, true);
    assert.equal(sDelta.lamps.H2, false);
    assert.equal(sDelta.lamps.H3, false);

    const sTrip = plain(sim.solveCircuit(sd, sd.solutionWires, { powerOn: true, overloadTripped: true, t1TimedOut: true }, sDelta.coils));
    assert.equal(sTrip.motorMode, 'OVERLOAD');
    assert.equal(sTrip.coils.K1, false);
    assert.equal(sTrip.coils.K2, false);
    assert.equal(sTrip.lamps.H1, false);
    assert.equal(sTrip.lamps.H2, false);
    assert.equal(sTrip.lamps.H3, true);
});

test('Pilot Lamps: H1 (เขียว RUN), H2 (แดง STOP), H3 (เหลือง TRIP) ทำงานถูกต้องทุกสถานะและตรวจจับสายหลุดได้', () => {
    for (const lesson of plain(sim.LESSONS)) {
        if (lesson.id === 'water_pump') continue;
        const off = plain(sim.solveCircuit(lesson, lesson.solutionWires, { powerOn: false }, {}));
        assert.deepEqual(off.lamps, { H1: false, H2: false, H3: false });

        const standby = plain(sim.solveCircuit(lesson, lesson.solutionWires, { powerOn: true }, {}));
        assert.deepEqual(standby.lamps, { H1: false, H2: true, H3: false }, lesson.id + ' standby');

        const started = plain(sim.solveCircuit(lesson, lesson.solutionWires, { powerOn: true, startPressed: true }, standby.coils));
        const running = plain(sim.solveCircuit(lesson, lesson.solutionWires, { powerOn: true }, started.coils));
        assert.deepEqual(running.lamps, { H1: true, H2: false, H3: false }, lesson.id + ' running');

        const tripped = plain(sim.solveCircuit(lesson, lesson.solutionWires, { powerOn: true, overloadTripped: true }, running.coils));
        assert.deepEqual(tripped.lamps, { H1: false, H2: false, H3: true }, lesson.id + ' tripped');
    }

    // ถ้าลืมต่อสายเข้า H3 (TRIP) ต้องไม่ผ่านเฉพาะข้อหลอด H3 (ข้อ 8 / index 7)
    const dol = plain(sim.getLessonById('dol'));
    const noTripLamp = dol.solutionWires.filter((w) => w.to !== 'H3_X1' && w.from !== 'H3_X1');
    const grade = plain(sim.gradeWiring(dol, noTripLamp));
    assert.equal(grade.allPassed, false);
    assert.equal(grade.checks[5].pass, true);  // H1 ผ่าน
    assert.equal(grade.checks[6].pass, true);  // H2 ผ่าน
    assert.equal(grade.checks[7].pass, false); // H3 ไม่ผ่าน
});

test('Water Pump (บทที่ 4): โหมด MAN/AUTO, Flow_SW ตัด Timer, น้ำแห้งครบเวลาตัดปั๊มและติด ALARM', () => {
    const wp = plain(sim.getLessonById('water_pump'));
    const wires = wp.solutionWires;

    // 1. Standby (SE=OFF)
    const s0 = plain(sim.solveCircuit(wp, wires, { powerOn: true, selectorMode: 'OFF' }, {}));
    assert.equal(s0.coils.K1, false);
    assert.equal(s0.coils.T1, false);
    assert.deepEqual(s0.lamps, { H1: false, H2: true, H3: false, H4: false });

    // 2. AUTO เริ่มสูบ (น้ำพร่อง ยังไม่มีน้ำไหล) -> K1 เดิน + T1 นับเวลา
    const sPrime = plain(sim.solveCircuit(wp, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: true, flowActive: false, t1TimedOut: false }, {}));
    assert.equal(sPrime.motorMode, 'PUMP_RUN');
    assert.equal(sPrime.coils.K1, true);
    assert.equal(sPrime.coils.T1, true);
    assert.equal(sPrime.lamps.H1, true);
    assert.equal(sPrime.lamps.H4, false);

    // 3. AUTO มีน้ำไหลทันเวลา (Flow_SW ทำงาน) -> T1 ตัด, ปั๊มเดินต่อปกติ
    const sFlow = plain(sim.solveCircuit(wp, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: true, flowActive: true, t1TimedOut: false }, sPrime.coils));
    assert.equal(sFlow.coils.K1, true);
    assert.equal(sFlow.coils.T1, false);
    assert.equal(sFlow.lamps.H1, true);
    assert.equal(sFlow.lamps.H4, false);

    // 4. AUTO น้ำแห้งครบเวลา (t1TimedOut = true, flowActive = false) -> ตัดปั๊ม K1 + ติด H4 (ALARM)
    const sDry = plain(sim.solveCircuit(wp, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: true, flowActive: false, t1TimedOut: true }, sPrime.coils));
    assert.equal(sDry.motorMode, 'DRY_RUN_ALARM');
    assert.equal(sDry.coils.K1, false);
    assert.equal(sDry.coils.T1, true);
    assert.equal(sDry.lamps.H1, false);
    assert.equal(sDry.lamps.H4, true);

    // 5. OL ทริป -> ตัดปั๊ม + ติด H3 (OL)
    const sOl = plain(sim.solveCircuit(wp, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: true, flowActive: true, overloadTripped: true }, sFlow.coils));
    assert.equal(sOl.motorMode, 'OVERLOAD');
    assert.equal(sOl.coils.K1, false);
    assert.equal(sOl.lamps.H3, true);
});

test('UI Renderer: เรนเดอร์แค็ตตาล็อกหลายบทเรียน แผง SVG และขั้วหลอดไฟสัญญาณได้ครบทุกบทเรียน', () => {
    const cats = plain(sim.getLessonCategories());
    assert.ok(cats.length >= 2);
    for (const lesson of plain(sim.LESSONS)) {
        sim.appState.lessonId = lesson.id;
        const html = sim.renderAppHtml();
        assert.match(html, /class="catalog-bar"/);
        assert.match(html, /class="workbench-svg"/);
        assert.match(html, /class="pilot-strip/);
        assert.match(html, /data-term="L"/);
        assert.match(html, /data-term="N"/);
        assert.match(html, /data-term="H1_X1"/);
        assert.match(html, /data-term="H2_X1"/);
        assert.match(html, /data-term="H3_X1"/);
        if (lesson.id === 'water_pump') {
            assert.match(html, /data-term="H4_X1"/);
            assert.match(html, /data-selector="AUTO"/);
            assert.match(html, /data-sensor="tankLow"/);
            assert.match(html, /data-sensor="flowActive"/);
        }
    }
});

test('Wire Trace: คลิกเลือกสายไฟแล้วแสดงแถบไล่สาย ไฮไลต์เส้นและขั้วต้นทาง-ปลายทาง พร้อมหรี่สายอื่น', () => {
    const dol = plain(sim.getLessonById('dol'));
    sim.appState.lessonId = 'dol';
    sim.appState.wiresByLesson.dol = dol.solutionWires.slice();
    sim.appState.selectedWireIndex = 0; // L -> F2_95

    const html = sim.renderAppHtml();
    assert.match(html, /class="wire-inspector"/);
    assert.match(html, /สายเส้นที่ #1/);
    assert.match(html, /ขั้ว L/);
    assert.match(html, /ขั้ว 95/);
    assert.match(html, /class="wb-wire-halo"/);
    assert.match(html, /is-traced/);
    assert.match(html, /is-dimmed/);
    assert.match(html, /class="wb-pin-trace-ring"/);

    sim.appState.selectedWireIndex = null;
});
