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

test('UI Renderer: เรนเดอร์หน้าโฮมเลือกบทเรียน และเข้าสู่หน้าห้องปฏิบัติการของแต่ละบทเรียนได้ครบ', () => {
    const cats = plain(sim.getLessonCategories());
    assert.ok(cats.length >= 2);

    // 1. หน้าแรก (Home View)
    sim.appState.view = 'home';
    const homeHtml = sim.renderAppHtml();
    assert.match(homeHtml, /class="home-grid"/);
    assert.match(homeHtml, /class="home-lesson-card"/);
    assert.match(homeHtml, /data-open-lesson="dol"/);
    assert.match(homeHtml, /data-open-lesson="water_pump"/);

    // 2. หน้าห้องปฏิบัติการแต่ละบทเรียน (Lab View)
    for (const lesson of plain(sim.LESSONS)) {
        sim.switchLesson(lesson.id);
        assert.equal(sim.appState.view, 'lab');
        const html = sim.renderAppHtml();
        assert.match(html, /data-go-home="1"/);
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
    sim.switchLesson('dol');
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

test('Persistence: บันทึกและกู้คืนสถานะสายไฟที่ต่อค้างไว้รวมถึงบทเรียนปัจจุบันหลัง Refresh ได้ถูกต้อง', () => {
    sim.switchLesson('water_pump');
    sim.appState.wiresByLesson.water_pump = [
        { from: 'L', to: 'SE_C', color: 'live' },
        { from: 'SE_M', to: 'S1_1', color: 'live' },
        { from: 'INVALID_A', to: 'INVALID_B', color: 'live' }
    ];
    sim.appState.passedLessons = { dol: true };
    sim.appState.selectorMode = 'AUTO';
    sim.appState.theme = 'light';

    const savedJson = sim.serializePersistedState();

    // จำลองการ Refresh (รีเซ็ต state)
    sim.appState.theme = 'dark';
    sim.appState.view = 'home';
    sim.appState.lessonId = 'dol';
    sim.appState.wiresByLesson.water_pump = [];
    sim.appState.passedLessons = {};
    sim.appState.selectorMode = 'OFF';

    // โหลดกลับจาก JSON ที่บันทึกไว้
    const ok = sim.applyPersistedStateJson(savedJson);
    assert.equal(ok, true);
    assert.equal(sim.appState.theme, 'light');
    assert.equal(sim.appState.view, 'lab');
    assert.equal(sim.appState.lessonId, 'water_pump');
    assert.equal(sim.appState.selectorMode, 'AUTO');
    assert.equal(sim.appState.passedLessons.dol, true);
    assert.equal(plain(sim.appState.wiresByLesson.water_pump).length, 2); // กรองสายขั้วที่ไม่ถูกต้องออกอัตโนมัติ
    assert.match(sim.renderAppHtml(), /data-theme="light"/);
    assert.match(sim.renderAppHtml(), /data-toggle-theme="1"/);
});

test('Auto Wire Color: เลือกสีสายไฟ (L) และสายนิวทรัล (N / A2 / X2) ให้อัตโนมัติตามขั้วที่ต่อ', () => {
    sim.switchLesson('dol');
    sim.appState.wiresByLesson.dol = [];

    // ต่อ L -> F2_95 ต้องได้สีสายไฟ (live)
    sim.handleTerminalClick('L');
    sim.handleTerminalClick('F2_95');
    // ต่อ K1_A2 -> N ต้องได้สีสายนิวทรัล (neutral)
    sim.handleTerminalClick('K1_A2');
    sim.handleTerminalClick('N');
    // ต่อ H1_X2 -> H2_X2 ต้องได้สีสายนิวทรัล (neutral)
    sim.handleTerminalClick('H1_X2');
    sim.handleTerminalClick('H2_X2');

    const wires = plain(sim.appState.wiresByLesson.dol);
    assert.equal(wires.length, 3);
    assert.equal(wires[0].color, 'live');
    assert.equal(wires[1].color, 'neutral');
    assert.equal(wires[2].color, 'neutral');
});

test('Run Mode Active Wire Filter: ตอนเปิดเบรกเกอร์รันวงจร แสดงเฉพาะสายที่มีไฟวิ่งและสาย N (ซ่อนสายที่ไม่มีไฟ)', () => {
    const dol = plain(sim.getLessonById('dol'));
    sim.switchLesson('dol');
    sim.appState.wiresByLesson.dol = dol.solutionWires.slice();

    // 1. ตอนปิดเบรกเกอร์ (โหมดต่อสาย) -> ไม่มีสายใดถูกซ่อนด้วย is-inactive-run
    sim.appState.powerOn = false;
    const offHtml = sim.renderAppHtml();
    assert.doesNotMatch(offHtml, /is-inactive-run/);

    // 2. ตอนเปิดเบรกเกอร์สแตนด์บาย (ยังไม่กด START) -> สายหลังปุ่ม START ที่ยังไม่มีไฟถูกซ่อน (is-inactive-run) ส่วนสายมีไฟและสาย N ยังแสดงอยู่
    sim.appState.powerOn = true;
    const standbyHtml = sim.renderAppHtml();
    assert.match(standbyHtml, /is-inactive-run/);
    assert.match(standbyHtml, /wb-wire is-live/);
    assert.match(standbyHtml, /wb-wire is-neutral/);

    sim.appState.powerOn = false;
});

test('Wire Duct Routing: สายไฟทุกเส้นวิ่งเข้าในรางเก็บสายและไม่พาดทับกลางตัวอุปกรณ์ใดๆ', () => {
    for (const lesson of plain(sim.LESSONS)) {
        lesson.solutionWires.forEach((w, idx) => {
            const a = plain(sim.findTerminal(lesson, w.from));
            const b = plain(sim.findTerminal(lesson, w.to));
            const pathStr = sim.buildWirePath(a, b, idx, lesson);
            const nums = pathStr.replace(/[ML]/g, ' ').trim().split(/\s+/).map(Number);
            const pts = [];
            for (let i = 0; i < nums.length; i += 2) {
                pts.push({ x: nums[i], y: nums[i + 1] });
            }

            for (let s = 0; s < pts.length - 1; s++) {
                const p1 = pts[s];
                const p2 = pts[s + 1];

                // เส้นแนวนอนทุกเส้นต้องอยู่ในรางสายไฟกลาง (185..293) หรือรางสายไฟล่าง (508..560)
                if (p1.y === p2.y) {
                    const inMidDuct = p1.y >= 185 && p1.y <= 293;
                    const inBotDuct = p1.y >= 508 && p1.y <= 560;
                    assert.ok(inMidDuct || inBotDuct, `${lesson.id} wire #${idx} horizontal y=${p1.y} outside duct`);
                }

                // เส้นแนวตั้งต้องไม่ผ่ากลางตัวอุปกรณ์ใดๆ (y ระหว่าง c.y+38 .. c.y+c.h-25)
                if (p1.x === p2.x) {
                    const minY = Math.min(p1.y, p2.y);
                    const maxY = Math.max(p1.y, p2.y);
                    for (const c of lesson.components) {
                        const coreTop = c.y + 38;
                        const coreBot = c.y + c.h - 25;
                        const overlapsY = Math.max(minY, coreTop) < Math.min(maxY, coreBot);
                        const insideX = p1.x > c.x + 2 && p1.x < c.x + c.w - 2;
                        assert.equal(overlapsY && insideX, false,
                            `${lesson.id} wire #${idx} (${w.from}->${w.to}) at x=${p1.x} crosses component ${c.id}`);
                    }
                }
            }
        });

        // ตรวจว่าป้ายชื่อขั้วต่อ (labelY = t.y - 13) ไม่ทับเส้นขอบบนของกรอบอุปกรณ์ (c.y)
        for (const t of lesson.terminals) {
            const comp = lesson.components.find((c) => c.id === t.comp);
            const labelTop = t.y - 13 - 10; // ขอบบนสุดของตัวอักษรขนาด 11px
            assert.ok(labelTop >= comp.y + 6, `${lesson.id} terminal ${t.id} label overlaps top border of ${comp.id}`);
        }
    }
});
