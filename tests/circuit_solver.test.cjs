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
        if (lesson.id === 'water_pump' || lesson.id === 'duty_standby') continue;
        const off = plain(sim.solveCircuit(lesson, lesson.solutionWires, { powerOn: false }, {}));
        assert.deepEqual(off.lamps, { H1: false, H2: false, H3: false });

        const standby = plain(sim.solveCircuit(lesson, lesson.solutionWires, { powerOn: true }, {}));
        assert.deepEqual(standby.lamps, { H1: false, H2: true, H3: false }, lesson.id + ' standby');

        const baseRunInp = lesson.controls && lesson.controls.selector ? { powerOn: true, selectorMode: 'MAN' } : { powerOn: true };
        const started = plain(sim.solveCircuit(lesson, lesson.solutionWires, Object.assign({ startPressed: true }, baseRunInp), standby.coils));
        const running = plain(sim.solveCircuit(lesson, lesson.solutionWires, baseRunInp, started.coils));
        assert.deepEqual(running.lamps, { H1: true, H2: false, H3: false }, lesson.id + ' running');

        const tripped = plain(sim.solveCircuit(lesson, lesson.solutionWires, Object.assign({ overloadTripped: true }, baseRunInp), running.coils));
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

test('Assembly Mode: getEffectiveLesson กรองอุปกรณ์ ขั้วต่อ คอยล์ และหลอดไฟเฉพาะที่วางบนแผงจริง', () => {
    const dol = plain(sim.getLessonById('dol'));
    const partial = plain(sim.getEffectiveLesson(dol, ['PWR', 'F2', 'S1']));
    const compIds = partial.components.map((c) => c.id);
    assert.deepEqual(compIds, ['PWR', 'F2', 'S1']);
    assert.equal(partial.terminals.some((t) => t.comp === 'K1'), false);
    assert.equal(partial.coils.length, 0);
    assert.equal(partial.lamps.length, 0);

    // ถ้ายังไม่วาง K1 ต่อสายเฉลยแล้วกด START คอยล์ K1 ต้องไม่ทำงาน
    const sStart = plain(sim.solveCircuit(dol, dol.solutionWires, { powerOn: true, startPressed: true }, {}, ['PWR', 'F2', 'S1', 'S2']));
    assert.equal(sStart.coils.K1, false);
    assert.equal(sStart.motorMode, 'STOPPED');
});

test('Assembly Mode Grading: ตรวจข้อ 0 (ติดตั้งอุปกรณ์ครบ) และผ่าน 100% ทุกบทเรียนเมื่อวางครบ + ต่อสายเฉลย', () => {
    const dol = plain(sim.getLessonById('dol'));
    const incomplete = plain(sim.gradeWiring(dol, dol.solutionWires, {
        mode: 'assembly',
        placedComponentIds: ['PWR', 'F2', 'S1', 'S2']
    }));
    assert.equal(incomplete.allPassed, false);
    assert.equal(incomplete.checks[0].pass, false);
    assert.match(incomplete.checks[0].detail, /K1 \(Main\)/);
    assert.match(incomplete.checks[0].detail, /H1 \(RUN\)/);

    for (const lesson of plain(sim.LESSONS)) {
        const allIds = lesson.components.map((c) => c.id);
        const passed = plain(sim.gradeWiring(lesson, lesson.solutionWires, {
            mode: 'assembly',
            placedComponentIds: allIds
        }));
        assert.equal(passed.allPassed, true, lesson.id + ': ' + JSON.stringify(passed.checks));
        assert.equal(passed.checks[0].pass, true);
    }
});

test('Assembly Mode UI & Persistence: แสดงช่องว่าง (Ghost Slots) ถอดอุปกรณ์แล้วลบสายที่เกี่ยวข้อง และจำสถานะได้', () => {
    const dol = plain(sim.getLessonById('dol'));

    // 1. ทดสอบ validateToolRoomCart: ขาด + เกิน + ตัวไม่จำเป็น (แจ้งระดับกลาง ไม่เฉลยชื่อที่ขาด)
    const badCart = { overload: 1, contactor: 2, timer: 1 };
    const badRes = plain(sim.validateToolRoomCart(dol, badCart));
    assert.equal(badRes.ok, false);
    assert.equal(badRes.missingCount, 5); // ขาด stop, start, lamp_green, lamp_red, lamp_amber
    assert.equal(badRes.extraCount, 2);   // เกิน contactor 1 + timer 1
    assert.equal(badRes.extraItems.length, 2);
    assert.equal(badRes.extraItems.some((e) => e.sku === 'timer' && e.isUnused === true), true);
    assert.equal(badRes.extraItems.some((e) => e.sku === 'contactor' && e.isUnused === false && e.extraQty === 1), true);
    assert.doesNotMatch(badRes.message, /STOP|START|Pilot Lamp/);

    // 2. ทดสอบตะกร้าที่ถูกต้องครบทุกบทเรียน (DOL, FWD/REV, Star-Delta, Water Pump)
    for (const lesson of plain(sim.LESSONS)) {
        const reqCart = plain(sim.getLessonRequiredCart(lesson));
        const okRes = plain(sim.validateToolRoomCart(lesson, reqCart));
        assert.equal(okRes.ok, true, lesson.id + ': ' + JSON.stringify(okRes));
    }

    // 3. ทดสอบ UI ห้องเครื่องมือ -> อนุมัติใบเบิก -> ต่อสาย -> Persistence
    sim.switchLesson('dol');
    sim.setLabMode('assembly');
    sim.reopenToolRoom();
    sim.clearCart();

    const storeHtml = sim.renderAppHtml();
    assert.match(storeHtml, /data-lab-mode="assembly" aria-pressed="true"/);
    assert.match(storeHtml, /class="toolroom-shell"/);
    assert.match(storeHtml, /data-cart-inc="timer"/); // ห้องเครื่องมือรวมแสดงทุกอุปกรณ์ ไม่เฉลยล่วงหน้า
    assert.doesNotMatch(storeHtml, /class="workbench-svg"/); // ยังไม่เปิดแผงก่อนผ่านใบเบิก

    // หยิบไม่ครบแล้วกดยืนยันใบเบิก -> แสดงข้อความแจ้งเตือน
    assert.equal(sim.adjustCartItem('overload', 1), true);
    assert.equal(sim.adjustCartItem('timer', 1), true);
    const failSubmit = plain(sim.submitRequisition());
    assert.equal(failSubmit.ok, false);
    const failHtml = sim.renderAppHtml();
    assert.match(failHtml, /class="requisition-feedback is-fail"/);
    assert.match(failHtml, /On-Delay Timer/);

    // หยิบให้ครบถูกต้องตามบท DOL แล้วกดยืนยัน -> อนุมัติและเข้าสู่ขั้นที่ 2 (ถาดอุปกรณ์ที่เบิกมาแล้ว + ช่องราง DIN / รูเจาะฝาตู้)
    sim.clearCart();
    const reqDol = plain(sim.getLessonRequiredCart(dol));
    Object.keys(reqDol).forEach((sku) => sim.adjustCartItem(sku, reqDol[sku]));
    const okSubmit = plain(sim.submitRequisition());
    assert.equal(okSubmit.ok, true);
    assert.equal(sim.isRequisitionApproved(dol), true);

    // ขั้นที่ 2 (เฟส 3): ในมุมมองตู้จริง แสดงถาดอุปกรณ์ที่เบิกมาแล้ว + ช่องว่างราง DIN และรูเจาะฝาตู้
    sim.appState.boardStyle = 'cabinet';
    const trayHtml = sim.renderAppHtml();
    assert.match(trayHtml, /class="toolbox-panel issued-tray"/);
    assert.match(trayHtml, /cab-din-slot-empty/);
    assert.match(trayHtml, /cab-door-knockout/);
    assert.match(trayHtml, /data-drop-slot="K1"/);
    assert.match(trayHtml, /data-drop-slot="H1"/);
    assert.doesNotMatch(trayHtml, /data-term="K1_A1"/);
    assert.doesNotMatch(trayHtml, /data-power-term="K1_L1"/);

    // ติดตั้ง K1 แล้วต่อสายควบคุม + สายกำลัง จากนั้นถอด K1 -> สายทั้งสองประเภทที่ผูกกับ K1 ต้องถูกลบออก
    sim.setCurrentWires([]);
    sim.setCurrentPowerWires([]);
    assert.equal(sim.togglePlaceComponent('K1'), true);
    sim.handleTerminalClick('L');
    sim.handleTerminalClick('K1_A1');
    sim.handlePowerTerminalClick('P_L1');
    sim.handlePowerTerminalClick('K1_L1');
    assert.equal(plain(sim.currentWires()).length, 1);
    assert.equal(plain(sim.currentPowerWires()).length, 1);

    assert.equal(sim.togglePlaceComponent('K1'), true);
    assert.equal(plain(sim.currentWires()).length, 0);
    assert.equal(plain(sim.currentPowerWires()).length, 0);

    // ติดตั้งครบทุกตัว -> แสดงแถบพร้อมต่อสายและแสดงขั้ว K1_A1 / K1_L1 ครบ
    sim.placeAllComponents();
    const boardHtml = sim.renderAppHtml();
    assert.match(boardHtml, /class="requisition-approved-bar"/);
    assert.match(boardHtml, /class="workbench-svg cabinet-svg"/);
    assert.match(boardHtml, /data-term="K1_A1"/);
    assert.match(boardHtml, /data-power-term="K1_L1"/);

    // ทดสอบ Persistence (labMode + cartByLesson + requisitionApprovedByLesson + placedByLesson)
    const savedJson = sim.serializePersistedState();
    const sim2 = loadSim();
    assert.equal(sim2.applyPersistedStateJson(savedJson), true);
    assert.equal(sim2.appState.labMode, 'assembly');
    assert.equal(sim2.isRequisitionApproved(plain(sim2.getLessonById('dol'))), true);
    assert.deepEqual(plain(sim2.currentCart(plain(sim2.getLessonById('dol')))), reqDol);

    // ตรวจวงจรเมื่อยังไม่ผ่านใบเบิก หรือผ่านใบเบิกแล้วแต่ยังติดตั้งไม่ครบ ต้องไม่ผ่านข้อ 0
    const unapprovedGrade = plain(sim.gradeWiring(dol, dol.solutionWires, {
        mode: 'assembly',
        requisitionApproved: false
    }));
    assert.equal(unapprovedGrade.allPassed, false);
    assert.equal(unapprovedGrade.checks[0].pass, false);

    const unmountedGrade = plain(sim.gradeWiring(dol, dol.solutionWires, {
        mode: 'assembly',
        requisitionApproved: true,
        placedComponentIds: ['PWR', 'F2']
    }));
    assert.equal(unmountedGrade.allPassed, false);
    assert.equal(unmountedGrade.checks[0].pass, false);
    assert.match(unmountedGrade.checks[0].detail, /ยังไม่ได้ติดตั้งลงราง\/ฝาตู้/);

    // คืนสถานะเป็น preset + schematic
    sim.appState.boardStyle = 'schematic';
    sim.setLabMode('preset');
});

test('Single Line Diagram: เรนเดอร์แบบวงจร Power 3~ + Control 220VAC ได้ครบทุกบทเรียนและสลับเปิด/ปิดในหน้า Lab ได้', () => {
    for (const lesson of plain(sim.LESSONS)) {
        const svg = sim.renderSingleLineDiagramSvg(lesson);
        assert.match(svg, /class="sld-svg"/, lesson.id);
        assert.match(svg, /POWER SINGLE-LINE/, lesson.id);
        assert.match(svg, /CONTROL CIRCUIT DIAGRAM/, lesson.id);
    }

    sim.switchLesson('star_delta');
    sim.appState.showDiagram = true;
    const html = sim.renderAppHtml();
    assert.match(html, /class="sld-view-shell"/);
    assert.match(html, /class="sld-svg"/);
    assert.match(html, /Star Y/);
    assert.match(html, /Delta Δ/);
    sim.appState.showDiagram = false;
});

test('Cabinet View (Phase 1): เรนเดอร์ตู้คอนโทรล 2 ฝั่งครบทุกบทเรียน พร้อมขั้วต่อครบทุกจุดและจำมุมมองได้', () => {
    for (const lesson of plain(sim.LESSONS)) {
        const solved = plain(sim.solveCircuit(lesson, lesson.solutionWires, { powerOn: false }, {}));
        const svg = sim.renderCabinetSvg(lesson, lesson.solutionWires, solved, { powerOn: false });
        assert.match(svg, /cabinet-svg/, lesson.id);
        assert.match(svg, /cab-backplate/, lesson.id);
        assert.match(svg, /cab-door-panel/, lesson.id);
        for (const t of lesson.terminals) {
            assert.ok(svg.includes('data-term="' + t.id + '"'), lesson.id + ' missing terminal ' + t.id);
        }
    }

    sim.switchLesson('water_pump');
    sim.setLabMode('preset');
    sim.appState.boardStyle = 'cabinet';
    const cabHtml = sim.renderAppHtml();
    assert.match(cabHtml, /data-board-style="cabinet" aria-pressed="true"/);
    assert.match(cabHtml, /cabinet-svg/);
    assert.match(cabHtml, /TRANSFORMER/);

    const saved = sim.serializePersistedState();
    const sim2 = loadSim();
    assert.equal(sim2.applyPersistedStateJson(saved), true);
    assert.equal(sim2.appState.boardStyle, 'cabinet');

    sim.appState.boardStyle = 'schematic';
});

test('Power Wiring 3-Phase (Phase 2): สายกำลังเฉลยทุกบทเรียนผ่าน 100%, ตรวจจับ Phase Short และตรวจการสลับเฟส/Star-Delta ได้', () => {
    // 1. ทุกบทเรียน (DOL, FWD/REV, Star-Delta, Water Pump) ผ่านทั้ง Control + Power 3~
    for (const lesson of plain(sim.LESSONS)) {
        const schema = plain(sim.getPowerSchemaForLesson(lesson));
        const res = plain(sim.gradeWiring(lesson, lesson.solutionWires, {
            boardStyle: 'cabinet',
            powerWires: schema.solutionPowerWires
        }));
        assert.equal(res.allPassed, true, lesson.id + ': ' + JSON.stringify(res.checks));
    }

    // 2. ตรวจจับ Phase Short (L1 ชน L2)
    const dol = plain(sim.getLessonById('dol'));
    const shorted = plain(sim.solvePowerCircuit(dol, [{ from: 'P_L1', to: 'P_L2', phase: 'L1' }], {}, true));
    assert.equal(shorted.phaseShort, true);
    assert.equal(shorted.powerState, 'PHASE_SHORT');

    // 3. FWD/REV: ถ้า K2 ไม่สลับเฟส (ต่อตรง L1->L1, L2->L2, L3->L3) ต้องไม่ผ่านข้อ P2
    const fr = plain(sim.getLessonById('fwd_rev'));
    const noSwapPower = [
        { from: 'P_L1', to: 'K1_L1' }, { from: 'P_L2', to: 'K1_L2' }, { from: 'P_L3', to: 'K1_L3' },
        { from: 'K1_L1', to: 'K2_L1' }, { from: 'K1_L2', to: 'K2_L2' }, { from: 'K1_L3', to: 'K2_L3' },
        { from: 'K1_T1', to: 'F2_L1' }, { from: 'K1_T2', to: 'F2_L2' }, { from: 'K1_T3', to: 'F2_L3' },
        { from: 'K2_T1', to: 'F2_L1' }, { from: 'K2_T2', to: 'F2_L2' }, { from: 'K2_T3', to: 'F2_L3' },
        { from: 'F2_T1', to: 'TB_U' }, { from: 'F2_T2', to: 'TB_V' }, { from: 'F2_T3', to: 'TB_W' }
    ];
    const frGrade = plain(sim.gradeWiring(fr, fr.solutionWires, {
        boardStyle: 'cabinet',
        powerWires: noSwapPower
    }));
    assert.equal(frGrade.allPassed, false);
    assert.equal(frGrade.checks[frGrade.checks.length - 1].pass, false);

    // 4. Star-Delta: ตรวจสอบสภาวะ STAR_3PHASE และ DELTA_3PHASE
    const sd = plain(sim.getLessonById('star_delta'));
    const sdSchema = plain(sim.getPowerSchemaForLesson(sd));
    const pStar = plain(sim.solvePowerCircuit(sd, sdSchema.solutionPowerWires, { K1: true, K3: true, K2: false }, true));
    const pDelta = plain(sim.solvePowerCircuit(sd, sdSchema.solutionPowerWires, { K1: true, K2: true, K3: false }, true));
    assert.equal(pStar.powerState, 'STAR_3PHASE');
    assert.equal(pDelta.powerState, 'DELTA_3PHASE');

    // 5. UI & Persistence ของสายกำลัง 3 เฟส
    sim.switchLesson('dol');
    sim.setLabMode('preset');
    sim.appState.boardStyle = 'cabinet';
    sim.setCurrentPowerWires([]);
    sim.handlePowerTerminalClick('P_L1');
    sim.handlePowerTerminalClick('K1_L1');
    assert.equal(plain(sim.currentPowerWires()).length, 1);

    const html = sim.renderAppHtml();
    assert.match(html, /class="cabinet-layer-bar"/);
    assert.match(html, /data-power-term="TB_U"/);

    const saved = sim.serializePersistedState();
    const sim2 = loadSim();
    assert.equal(sim2.applyPersistedStateJson(saved), true);
    assert.equal(plain(sim2.appState.powerWiresByLesson.dol).length, 1);

    sim.appState.boardStyle = 'schematic';
});

test('Troubleshooting Mode: ฉีดจุดเสียจำลอง (Contact/Coil Open), วัดแรงดันด้วย Voltage Probe และซ่อมเมื่อวินิจฉัยถูก', () => {
    const dol = plain(sim.getLessonById('dol'));

    // 1. DOL: K1(13-14 NO) ขาด -> กด START ติด แต่ปล่อยมือแล้วดับ
    const latchFault = plain(sim.getFaultById(dol, 'dol_latch_open'));
    const sStart = plain(sim.solveCircuit(dol, dol.solutionWires, { powerOn: true, startPressed: true }, {}, null, latchFault));
    const sHold = plain(sim.solveCircuit(dol, dol.solutionWires, { powerOn: true, startPressed: false }, sStart.coils, null, latchFault));
    assert.equal(sStart.coils.K1, true);
    assert.equal(sHold.coils.K1, false);

    // 2. DOL: F2(95-96 NC) ขาด -> วัดไฟที่ F2_95 ได้ 220 VAC (LIVE) แต่ F2_96 ได้ 0 VAC (OPEN)
    const f2Fault = plain(sim.getFaultById(dol, 'dol_f2_nc_open'));
    const sF2 = plain(sim.solveCircuit(dol, dol.solutionWires, { powerOn: true }, {}, null, f2Fault));
    assert.equal(plain(sim.probeTerminalVoltage(sF2, 'F2_95')).state, 'LIVE');
    assert.equal(plain(sim.probeTerminalVoltage(sF2, 'F2_96')).state, 'OPEN');

    // 3. Star-Delta: คอยล์ T1 ขาด -> เข้า STAR (K1+K3) แต่ T1 ไม่ทำงาน
    const sd = plain(sim.getLessonById('star_delta'));
    const t1Fault = plain(sim.getFaultById(sd, 'sd_t1_coil_open'));
    const sSd = plain(sim.solveCircuit(sd, sd.solutionWires, { powerOn: true, startPressed: true }, {}, null, t1Fault));
    assert.equal(sSd.coils.K1, true);
    assert.equal(sSd.coils.K3, true);
    assert.equal(sSd.coils.T1, false);

    // 4. UI & Diagnosis Flow
    sim.switchLesson('dol');
    sim.setLabMode('troubleshoot');
    sim.appState.faultIndexByLesson.dol = 0; // dol_latch_open
    sim.appState.powerOn = true;
    sim.handleTerminalClick('F2_95'); // โหมดซ่อมบำรุง: คลิกขั้ว = วัดไฟ
    assert.equal(sim.appState.probedTerminal, 'F2_95');

    const tsHtml = sim.renderAppHtml();
    assert.match(tsHtml, /class="ts-panel"/);
    assert.match(tsHtml, /220 VAC/);

    // ตอบผิด -> ไม่ซ่อม
    sim.appState.selectedDiagnosisId = 'dol_f2_nc_open';
    assert.equal(plain(sim.submitTroubleshootingDiagnosis()).correct, false);
    assert.equal(sim.appState.faultRepaired, false);

    // ตอบถูก -> ซ่อมเรียบร้อย (faultRepaired = true)
    sim.appState.selectedDiagnosisId = 'dol_latch_open';
    assert.equal(plain(sim.submitTroubleshootingDiagnosis()).correct, true);
    assert.equal(sim.appState.faultRepaired, true);
    assert.equal(sim.currentActiveFault(dol), null);

    sim.setLabMode('preset');
});

test('Limit Switch (บทที่ 8): ชน LS1 ตัด FWD แต่ยังสั่ง REV ได้, ชน LS2 ตัด REV และตรวจจับถ้าต่อข้าม LS1', () => {
    const ls = plain(sim.getLessonById('limit_switch'));
    const wires = ls.solutionWires;

    const fStart = plain(sim.solveCircuit(ls, wires, { powerOn: true, startPressed: true }, {}));
    const fHold = plain(sim.solveCircuit(ls, wires, { powerOn: true }, fStart.coils));
    assert.equal(fHold.motorMode, 'FWD');

    // ชนสุดทาง FWD (LS1) -> ตัด K1 ทันที แต่สั่งถอยหลัง REV ขณะ LS1 ค้างอยู่ต้องเดินได้
    const fLs1 = plain(sim.solveCircuit(ls, wires, { powerOn: true, ls1Tripped: true }, fHold.coils));
    assert.equal(fLs1.coils.K1, false);
    assert.equal(fLs1.motorMode, 'STOPPED');

    const rStart = plain(sim.solveCircuit(ls, wires, { powerOn: true, ls1Tripped: true, revPressed: true }, fLs1.coils));
    const rHold = plain(sim.solveCircuit(ls, wires, { powerOn: true }, rStart.coils));
    assert.equal(rHold.motorMode, 'REV');

    // ชนสุดทาง REV (LS2) -> ตัด K2 ทันที
    const rLs2 = plain(sim.solveCircuit(ls, wires, { powerOn: true, ls2Tripped: true }, rHold.coils));
    assert.equal(rLs2.coils.K2, false);
    assert.equal(rLs2.motorMode, 'STOPPED');

    // ถ้าต่อข้าม LS1 (ไม่ผ่าน LS1_1-LS1_2) ต้องไม่ผ่านข้อ 3
    const bypassLs1 = wires
        .filter((w) => w.from !== 'LS1_1' && w.to !== 'LS1_1' && w.from !== 'LS1_2' && w.to !== 'LS1_2')
        .concat([{ from: 'S2_4', to: 'K2_21', color: 'live' }]);
    const gBad = plain(sim.gradeWiring(ls, bypassLs1));
    assert.equal(gBad.allPassed, false);
    assert.equal(gBad.checks[2].pass, false);
});

test('Manual Sequential (บทที่ 9): ห้ามสตาร์ท M2 ก่อน M1 เดิน และต้องล็อกค้างทั้งคู่เมื่อสตาร์ทตามลำดับ', () => {
    const msq = plain(sim.getLessonById('manual_sequential'));
    const wires = msq.solutionWires;

    // กด START M2 (S4) ก่อน M1 -> ต้องไม่ทำงาน
    const earlyM2 = plain(sim.solveCircuit(msq, wires, { powerOn: true, start2Pressed: true }, {}));
    assert.equal(earlyM2.coils.K1, false);
    assert.equal(earlyM2.coils.K2, false);

    // สตาร์ท M1 -> ล็อกค้าง -> สตาร์ท M2 -> เดินพร้อมกันทั้งคู่ (SEQ_BOTH)
    const m1Start = plain(sim.solveCircuit(msq, wires, { powerOn: true, startPressed: true }, {}));
    const m1Hold = plain(sim.solveCircuit(msq, wires, { powerOn: true }, m1Start.coils));
    assert.equal(m1Hold.motorMode, 'SEQ_M1');

    const m2Start = plain(sim.solveCircuit(msq, wires, { powerOn: true, start2Pressed: true }, m1Hold.coils));
    const m2Hold = plain(sim.solveCircuit(msq, wires, { powerOn: true }, m2Start.coils));
    assert.equal(m2Hold.motorMode, 'SEQ_BOTH');
    assert.equal(m2Hold.coils.K1, true);
    assert.equal(m2Hold.coils.K2, true);

    // ถ้าต่อตรง S1_2 -> S4_3 โดยไม่ผ่าน K1(43-44 NO) ต้องไม่ผ่านข้อ 2 (ล็อกลำดับ)
    const noOrderLock = wires
        .filter((w) => w.from !== 'K1_43' && w.to !== 'K1_43' && w.from !== 'K1_44' && w.to !== 'K1_44')
        .concat([{ from: 'S1_2', to: 'S4_3', color: 'live' }]);
    const gBad = plain(sim.gradeWiring(msq, noOrderLock));
    assert.equal(gBad.allPassed, false);
    assert.equal(gBad.checks[1].pass, false);
});

test('Air Compressor (บทที่ 10): โหมด MAN ล็อกค้าง, โหมด AUTO อัดลมเมื่อแรงดันต่ำ และ PS ตัดเมื่อแรงดันเต็ม', () => {
    const ac = plain(sim.getLessonById('air_compressor'));
    const wires = ac.solutionWires;

    // โหมด MAN: กด START แล้วเดินล็อกค้าง
    const mStart = plain(sim.solveCircuit(ac, wires, { powerOn: true, selectorMode: 'MAN', startPressed: true }, {}));
    const mHold = plain(sim.solveCircuit(ac, wires, { powerOn: true, selectorMode: 'MAN' }, mStart.coils));
    assert.equal(mHold.motorMode, 'COMP_RUN');
    assert.equal(mHold.coils.K1, true);

    // โหมด AUTO: แรงดันต่ำ (pressureFull: false) -> เดินเองทันที
    const aLow = plain(sim.solveCircuit(ac, wires, { powerOn: true, selectorMode: 'AUTO', pressureFull: false }, {}));
    assert.equal(aLow.motorMode, 'COMP_RUN');
    assert.equal(aLow.coils.K1, true);

    // โหมด AUTO: แรงดันเต็ม (pressureFull: true) -> ตัดปั๊มอัตโนมัติ
    const aFull = plain(sim.solveCircuit(ac, wires, { powerOn: true, selectorMode: 'AUTO', pressureFull: true }, aLow.coils));
    assert.equal(aFull.motorMode, 'STOPPED');
    assert.equal(aFull.coils.K1, false);
});

test('LIFO Stop Sequence (บทที่ 12): เดินพร้อมกัน M1+M2, กด STOP แล้ว M2 หยุดก่อนและ T1 นับจนครบแล้ว M1 หยุดตาม', () => {
    const ss = plain(sim.getLessonById('seq_stop'));
    const wires = ss.solutionWires;

    const sStart = plain(sim.solveCircuit(ss, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, {}));
    const sBoth = plain(sim.solveCircuit(ss, wires, { powerOn: true, t1TimedOut: false }, sStart.coils));
    assert.equal(sBoth.coils.K1, true);
    assert.equal(sBoth.coils.K2, true);
    assert.equal(sBoth.coils.T1, false);

    // กด STOP -> K2 หยุดทันที, K1 ยังเดิน, T1 เริ่มนับเวลา
    const sStop = plain(sim.solveCircuit(ss, wires, { powerOn: true, stopPressed: true, t1TimedOut: false }, sBoth.coils));
    const sWait = plain(sim.solveCircuit(ss, wires, { powerOn: true, t1TimedOut: false }, sStop.coils));
    assert.equal(sWait.coils.K2, false);
    assert.equal(sWait.coils.K1, true);
    assert.equal(sWait.coils.T1, true);
    assert.equal(sWait.motorMode, 'SEQ_STOP_WAIT');

    // ครบเวลา T1 -> K1 และ T1 หยุดทั้งหมด
    const sDone = plain(sim.solveCircuit(ss, wires, { powerOn: true, t1TimedOut: true }, sWait.coils));
    assert.equal(sDone.coils.K1, false);
    assert.equal(sDone.coils.K2, false);
    assert.equal(sDone.coils.T1, false);
    assert.equal(sDone.motorMode, 'STOPPED');

    // ถ้าลืมต่อสาย K1(13-14 NO) ต้องไม่ผ่านข้อ 2 และ 3 (M1 ไม่ล็อกค้างหลัง STOP)
    const noK1Latch = wires.filter((w) => w.from !== 'K1_13' && w.to !== 'K1_13');
    const gBad = plain(sim.gradeWiring(ss, noK1Latch));
    assert.equal(gBad.allPassed, false);
});

test('Auto FWD/REV Cyclic (บทที่ 13): ล็อกรอบ R1 แล้วสลับ FWD → REV → รีเซ็ตอัตโนมัติโดยไม่ชนเฟส', () => {
    const cyc = plain(sim.getLessonById('auto_cyclic'));
    const wires = cyc.solutionWires;

    const cStart = plain(sim.solveCircuit(cyc, wires, { powerOn: true, startPressed: true, t1TimedOut: false, t2TimedOut: false }, {}));
    const cFwd = plain(sim.solveCircuit(cyc, wires, { powerOn: true, t1TimedOut: false, t2TimedOut: false }, cStart.coils));
    assert.equal(cFwd.motorMode, 'FWD');
    assert.equal(cFwd.coils.R1, true);
    assert.equal(cFwd.coils.K1, true);
    assert.equal(cFwd.coils.T1, true);
    assert.equal(cFwd.coils.K2, false);

    // T1 ครบเวลา -> สลับ REV (K2 + T2) และตัด K1
    const cRev = plain(sim.solveCircuit(cyc, wires, { powerOn: true, t1TimedOut: true, t2TimedOut: false }, cFwd.coils));
    assert.equal(cRev.motorMode, 'REV');
    assert.equal(cRev.phaseShort, false);
    assert.equal(cRev.coils.K1, false);
    assert.equal(cRev.coils.K2, true);
    assert.equal(cRev.coils.T2, true);

    // T2 ครบเวลา -> ตัด T1 เพื่อรีเซ็ตรอบใหม่ (R1 ยังล็อกค้าง)
    const cReset = plain(sim.solveCircuit(cyc, wires, { powerOn: true, t1TimedOut: true, t2TimedOut: true }, cRev.coils));
    assert.equal(cReset.coils.R1, true);
    assert.equal(cReset.coils.T1, false);
});

test('Duty / Standby Pump (บทที่ 15): เลือก P1/P2 ด้วย SE และสลับเดินปั๊มสำรองอัตโนมัติเมื่อ F2 หรือ F3 ทริป', () => {
    const ds = plain(sim.getLessonById('duty_standby'));
    const wires = ds.solutionWires;

    // SE = P1 (MAN) ปกติ -> เดิน K1 เท่านั้น
    const p1 = plain(sim.solveCircuit(ds, wires, { powerOn: true, selectorMode: 'MAN', overloadTripped: false, overload2Tripped: false }, {}));
    assert.equal(p1.motorMode, 'PUMP1_RUN');
    assert.deepEqual(p1.lamps, { H1: true, H2: false, H3: false, H4: false });

    // SE = P1 + F2 ทริป -> ตัด K1, สลับเดิน K2 สำรอง, ติด H3 (OL1)
    const p1Trip = plain(sim.solveCircuit(ds, wires, { powerOn: true, selectorMode: 'MAN', overloadTripped: true, overload2Tripped: false }, p1.coils));
    assert.equal(p1Trip.coils.K1, false);
    assert.equal(p1Trip.coils.K2, true);
    assert.equal(p1Trip.motorMode, 'PUMP2_RUN');
    assert.deepEqual(p1Trip.lamps, { H1: true, H2: false, H3: true, H4: false });

    // SE = P2 (AUTO) + F3 ทริป -> ตัด K2, สลับเดิน K1 สำรอง, ติด H4 (OL2)
    const p2Trip = plain(sim.solveCircuit(ds, wires, { powerOn: true, selectorMode: 'AUTO', overloadTripped: false, overload2Tripped: true }, {}));
    assert.equal(p2Trip.coils.K1, true);
    assert.equal(p2Trip.coils.K2, false);
    assert.equal(p2Trip.motorMode, 'PUMP1_RUN');
    assert.deepEqual(p2Trip.lamps, { H1: true, H2: false, H3: false, H4: true });

    // ทริปทั้งคู่ -> ดับทั้ง K1 และ K2, ติด H2+H3+H4
    const bothTrip = plain(sim.solveCircuit(ds, wires, { powerOn: true, selectorMode: 'MAN', overloadTripped: true, overload2Tripped: true }, p1Trip.coils));
    assert.equal(bothTrip.coils.K1, false);
    assert.equal(bothTrip.coils.K2, false);
    assert.deepEqual(bothTrip.lamps, { H1: false, H2: true, H3: true, H4: true });
});

test('Pushbutton Interlock FWD/REV (บทที่ 11): กด REV สลับจาก FWD ได้ทันทีไม่ลัดวงจร และกดพร้อมกันต้องไม่ทำงานทั้งคู่', () => {
    const fr = plain(sim.getLessonById('fwd_rev_pb'));
    const wires = fr.solutionWires;

    const fStart = plain(sim.solveCircuit(fr, wires, { powerOn: true, startPressed: true }, {}));
    const fHold = plain(sim.solveCircuit(fr, wires, { powerOn: true }, fStart.coils));
    assert.equal(fHold.motorMode, 'FWD');

    // กด REV ขณะหมุน FWD -> สลับเป็น REV ทันทีโดยไม่เกิด Phase Short
    const rSwitch = plain(sim.solveCircuit(fr, wires, { powerOn: true, revPressed: true }, fHold.coils));
    const rHold = plain(sim.solveCircuit(fr, wires, { powerOn: true }, rSwitch.coils));
    assert.equal(rSwitch.phaseShort, false);
    assert.equal(rHold.motorMode, 'REV');

    // กดทั้ง FWD และ REV พร้อมกัน -> ดับทั้งคู่
    const both = plain(sim.solveCircuit(fr, wires, { powerOn: true, startPressed: true, revPressed: true }, {}));
    assert.equal(both.phaseShort, false);
    assert.equal(both.coils.K1, false);
    assert.equal(both.coils.K2, false);
});

test('Motor Braking (บทที่ 14): กด STOP ตัด K1 เข้าโหมดเบรก K2+T1 และตัดเบรกอัตโนมัติเมื่อครบเวลา', () => {
    const brk = plain(sim.getLessonById('dc_brake'));
    const wires = brk.solutionWires;

    const rStart = plain(sim.solveCircuit(brk, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, {}));
    const rHold = plain(sim.solveCircuit(brk, wires, { powerOn: true, t1TimedOut: false }, rStart.coils));
    assert.equal(rHold.motorMode, 'RUN');
    assert.equal(rHold.coils.K2, false);

    // กด STOP -> ตัด K1, เข้า BRAKING (K2 + T1) และล็อกค้างหลังปล่อยปุ่ม
    const bPress = plain(sim.solveCircuit(brk, wires, { powerOn: true, stopPressed: true, t1TimedOut: false }, rHold.coils));
    const bHold = plain(sim.solveCircuit(brk, wires, { powerOn: true, stopPressed: false, t1TimedOut: false }, bPress.coils));
    assert.equal(bHold.phaseShort, false);
    assert.equal(bHold.motorMode, 'BRAKING');
    assert.equal(bHold.coils.K1, false);
    assert.equal(bHold.coils.K2, true);
    assert.equal(bHold.coils.T1, true);

    // ครบเวลา T1 -> ตัด K2 และ T1 กลับสู่ STOPPED
    const bDone = plain(sim.solveCircuit(brk, wires, { powerOn: true, t1TimedOut: true }, bHold.coils));
    assert.equal(bDone.motorMode, 'STOPPED');
    assert.equal(bDone.coils.K2, false);
    assert.equal(bDone.coils.T1, false);
});

test('FWD/REV + Star-Delta (บทที่ 16): สตาร์ท STAR แล้วสลับ DELTA ได้ทั้งทิศ FWD และ REV โดยไม่ชนเฟส', () => {
    const frsd = plain(sim.getLessonById('fwd_rev_sd'));
    const wires = frsd.solutionWires;

    const fStart = plain(sim.solveCircuit(frsd, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, {}));
    const fStar = plain(sim.solveCircuit(frsd, wires, { powerOn: true, t1TimedOut: false }, fStart.coils));
    assert.equal(fStar.motorMode, 'STAR');
    assert.equal(fStar.coils.K1, true);
    assert.equal(fStar.coils.K3, true);

    const fDelta = plain(sim.solveCircuit(frsd, wires, { powerOn: true, t1TimedOut: true }, fStar.coils));
    assert.equal(fDelta.motorMode, 'DELTA');
    assert.equal(fDelta.coils.K1, true);
    assert.equal(fDelta.coils.K4, true);
    assert.equal(fDelta.coils.K3, false);

    // กด REV ขณะหมุน FWD -> ต้องไม่ลัดวงจรเฟส
    const fInterlock = plain(sim.solveCircuit(frsd, wires, { powerOn: true, revPressed: true, t1TimedOut: true }, fDelta.coils));
    assert.equal(fInterlock.phaseShort, false);
    assert.equal(fInterlock.coils.K2, false);

    // หยุดแล้วสั่ง REV -> Star -> Delta
    const fStop = plain(sim.solveCircuit(frsd, wires, { powerOn: true, stopPressed: true, t1TimedOut: true }, fDelta.coils));
    const rStart = plain(sim.solveCircuit(frsd, wires, { powerOn: true, revPressed: true, t1TimedOut: false }, fStop.coils));
    const rStar = plain(sim.solveCircuit(frsd, wires, { powerOn: true, t1TimedOut: false }, rStart.coils));
    const rDelta = plain(sim.solveCircuit(frsd, wires, { powerOn: true, t1TimedOut: true }, rStar.coils));
    assert.equal(rStar.motorMode, 'STAR');
    assert.equal(rDelta.motorMode, 'DELTA');
    assert.equal(rDelta.coils.K2, true);
    assert.equal(rDelta.coils.K4, true);
});

test('Current Flow Animation: คำนวณทิศจาก L ไปโหลด, จุดรอที่หน้าสัมผัสเปิด, คอนแทคช่วย Self-Holding และไม่ทำแอนิเมชันสาย N', () => {
    const dol = plain(sim.getLessonById('dol'));
    const wires = dol.solutionWires;

    // 1. Standby (ยังไม่กด START): ไฟไหลผ่าน F2(95-96), S1(1-2) แล้ว "รอ" ที่ S2_3 และ K1_13 (หน้าสัมผัสเปิด)
    const f0 = plain(sim.computeCurrentFlow(dol, wires, { powerOn: true }, {}));
    assert.equal(f0.shortCircuit, false);
    const waitIds = f0.waitingNodes.map((n) => n.termId);
    assert.ok(waitIds.includes('S2_3'), 'ควรมีจุดรอที่ S2_3');
    assert.ok(waitIds.includes('K1_13'), 'ควรมีจุดรอที่ K1_13');
    const cS2_0 = f0.contactFlows.find((c) => c.id === 'c_S2');
    const cK1_0 = f0.contactFlows.find((c) => c.id === 'c_K1_NO');
    const cF2_0 = f0.contactFlows.find((c) => c.id === 'c_F2');
    assert.equal(cF2_0.active, true, 'F2 NC ปิดอยู่ต้องเห็นไฟผ่าน');
    assert.equal(cS2_0.active, false);
    assert.equal(cK1_0.active, false);
    // สาย N -> K1_A2 ต้องไม่ active
    const nIdx = wires.findIndex((w) => w.from === 'K1_A2' && w.to === 'N');
    assert.equal(f0.wireFlows[nIdx].active, false, 'ไม่ทำแอนิเมชันสาย N');

    // 2. กด START -> ปล่อยมือ (Self-Holding): K1(13-14 NO) ต้องมีไฟวิ่งผ่าน แต่ S2(3-4 NO) หยุดวิ่ง!
    const sStart = plain(sim.solveCircuit(dol, wires, { powerOn: true, startPressed: true }, {}));
    const sHold = plain(sim.solveCircuit(dol, wires, { powerOn: true, startPressed: false }, sStart.coils));
    const fHold = plain(sim.computeCurrentFlow(dol, wires, { powerOn: true, startPressed: false }, sHold.coils));
    const cS2_h = fHold.contactFlows.find((c) => c.id === 'c_S2');
    const cK1_h = fHold.contactFlows.find((c) => c.id === 'c_K1_NO');
    assert.equal(cS2_h.active, false, 'ปล่อยมือแล้วไฟไม่ผ่าน S2');
    assert.equal(cK1_h.active, true, 'ไฟยังคงไหลผ่านคอนแทคช่วย K1(13-14)');

    // 3. ทุกบทเรียน (16 บท) คำนวณได้ครบโดยไม่ error
    for (const lesson of plain(sim.LESSONS)) {
        const res = plain(sim.computeCurrentFlow(lesson, lesson.solutionWires, { powerOn: true }, {}));
        assert.equal(res.powerOn, true, lesson.id);
        assert.ok(Array.isArray(res.wireFlows), lesson.id);
        assert.ok(Array.isArray(res.contactFlows), lesson.id);
        assert.ok(Array.isArray(res.waitingNodes), lesson.id);
    }

    // 4. UI Toggle & SVG rendering (ปิดเป็นค่าเริ่มต้น, เปิดแล้วแสดงหมายเหตุ AC, เส้น flow และจุดรอ)
    sim.switchLesson('dol');
    sim.appState.labMode = 'preset';
    sim.appState.boardStyle = 'schematic';
    sim.appState.wiresByLesson.dol = wires.slice();
    sim.appState.powerOn = true;
    assert.equal(sim.appState.showCurrentFlow, false);
    const offHtml = sim.renderAppHtml();
    assert.doesNotMatch(offHtml, /wb-wire-flow/);

    sim.appState.showCurrentFlow = true;
    const onHtml = sim.renderAppHtml();
    assert.match(onHtml, /wb-wire-flow/);
    assert.match(onHtml, /wb-contact-flow/);
    assert.match(onHtml, /wb-pin-wait-ring/);
    assert.match(onHtml, /ไฟ AC สลับทิศจริง/);
    assert.match(onHtml, /is-dimmed-run/);

    // คืนค่าเริ่มต้น
    sim.appState.showCurrentFlow = false;
    sim.appState.powerOn = false;
});

test('UX & Safety: ตัวเลือกบทเรียน Dropdown จัดกลุ่ม, แจ้งเตือนสายซ้ำ/ขั้วเดิม และตัวเลือกวินิจฉัย 5 ข้อแบบมีตัวหลอก', () => {
    // 1. Compact header มี <select> + <optgroup> + ปุ่มก่อนหน้า/ถัดไป
    sim.switchLesson('dol');
    sim.appState.labMode = 'preset';
    const labHtml = sim.renderAppHtml();
    assert.match(labHtml, /class="lesson-select"/);
    assert.match(labHtml, /<optgroup label=/);
    assert.match(labHtml, /ก่อนหน้า/);
    assert.match(labHtml, /ถัดไป →/);

    // 2. ต่อขั้วเข้าตัวเอง -> แจ้งเตือน is-info
    sim.appState.wiresByLesson.dol = [];
    sim.appState.selectedTerminal = null;
    sim.appState.wiringNotice = null;
    sim.handleTerminalClick('L');
    sim.handleTerminalClick('L');
    assert.equal(sim.appState.wiringNotice.type, 'info');
    assert.match(sim.appState.wiringNotice.text, /ยกเลิก/);

    // 3. ต่อสายซ้ำ -> แจ้งเตือน is-warn
    sim.handleTerminalClick('L');
    sim.handleTerminalClick('F2_95');
    assert.equal(sim.appState.wiringNotice, null);
    sim.handleTerminalClick('L');
    sim.handleTerminalClick('F2_95');
    assert.equal(sim.appState.wiringNotice.type, 'warn');
    assert.match(sim.appState.wiringNotice.text, /อยู่แล้ว/);

    // 4. ตัวเลือกวินิจฉัยในโหมด Troubleshooting มี 5 ข้อ และมีคำตอบจริงอยู่เสมอ
    const dol = plain(sim.getLessonById('dol'));
    const scenario = plain(sim.getFaultScenariosForLesson(dol)[0]);
    const opts = plain(sim.getDiagnosisOptionsForScenario(dol, scenario));
    assert.equal(opts.length, 5);
    assert.ok(opts.some((o) => o.id === scenario.id));

    // ล้างค่ากลับ
    sim.appState.wiringNotice = null;
    sim.appState.wiresByLesson.dol = [];
});

test('Persistence schemaVersion & Cabinet Polish: มี schemaVersion, เตือนเมื่อแท็บอื่นแก้ข้อมูล และตู้คอนโทรล F3/220VAC Relay แสดงผลถูกต้อง', () => {
    // 1. serializePersistedState มี schemaVersion = 1 และ savedAt
    const raw = sim.serializePersistedState();
    const parsed = JSON.parse(raw);
    assert.equal(parsed.schemaVersion, 1);
    assert.equal(typeof parsed.savedAt, 'number');

    // 2. Cabinet SVG: บท 15 (duty_standby) แสดงป้าย F3 บนโอเวอร์โหลดตัวที่ 2 และรีเลย์ R1 แสดง 220VAC
    const ds = plain(sim.getLessonById('duty_standby'));
    const cabDs = sim.renderCabinetSvg(ds, ds.solutionWires, sim.solveCircuit(ds, ds.solutionWires, { powerOn: true, selectorMode: 'MAN' }, {}), {
        labMode: 'preset',
        boardStyle: 'cabinet',
        selectorMode: 'MAN',
        powerWires: sim.getPowerSchemaForLesson(ds).solutionPowerWires,
        powerSim: sim.solvePowerCircuit(ds, sim.getPowerSchemaForLesson(ds).solutionPowerWires, { K1: true }, true)
    });
    assert.match(cabDs, />F3</);
    assert.match(cabDs, /220VAC OFF/);
});

test('Beginner Knowledge Guides & Upgraded Home UI: ครบทั้ง 16 บทเรียน, ค้นหาได้ และเปิดหน้าต่างคู่มือพื้นฐานได้', () => {
    const lessons = plain(sim.LESSONS);
    assert.equal(lessons.length, 16);
    for (const lesson of lessons) {
        const g = plain(sim.getLessonGuide(lesson.id));
        assert.ok(g, 'ขาดคู่มือพื้นฐานของบท ' + lesson.id);
        assert.ok(g.overview && g.overview.length > 20, lesson.id + ' overview');
        assert.ok(g.whyNeeded && g.whyNeeded.length > 20, lesson.id + ' whyNeeded');
        assert.ok(Array.isArray(g.keyParts) && g.keyParts.length >= 2, lesson.id + ' keyParts');
        assert.ok(Array.isArray(g.stepByStep) && g.stepByStep.length >= 3, lesson.id + ' stepByStep');
        assert.ok(g.safetyTip && g.safetyTip.length > 10, lesson.id + ' safetyTip');
    }

    // Home UI: แสดง stat chips, ช่องค้นหา และปุ่มอ่านความรู้พื้นฐาน
    sim.appState.view = 'home';
    sim.appState.categoryFilter = 'ALL';
    sim.appState.homeSearchQuery = '';
    sim.appState.guideLessonId = null;
    const homeHtml = sim.renderAppHtml();
    assert.match(homeHtml, /class="home-stats-row"/);
    assert.match(homeHtml, /data-home-search="1"/);
    assert.match(homeHtml, /อ่านความรู้พื้นฐาน/);

    // ค้นหา "ปั๊มลม" ต้องเจอบท 10
    sim.appState.homeSearchQuery = 'ปั๊มลม';
    const filteredHtml = sim.renderAppHtml();
    assert.match(filteredHtml, /air_compressor/);
    assert.doesNotMatch(filteredHtml, /data-open-guide="star_delta"/);

    // เปิด Modal คู่มือพื้นฐานของ DOL
    sim.appState.homeSearchQuery = '';
    sim.appState.guideLessonId = 'dol';
    const modalHtml = sim.renderAppHtml();
    assert.match(modalHtml, /class="guide-modal-backdrop"/);
    assert.match(modalHtml, /1\. วงจรนี้คืออะไร\?/);
    assert.match(modalHtml, /4\. ลำดับการทำงานทีละขั้นตอน/);

    // คืนค่า
    sim.appState.guideLessonId = null;
});

test('Regression (งาน A): Dropdown เปลี่ยนบทเรียนผ่าน onDocChange ต้องวาดหน้าจอใหม่ทันที รีเซ็ตสถานะ และเก็บสายเดิมไว้', () => {
    const root = { innerHTML: '' };
    const docAttrs = {};
    const saved = {};
    const fakeDocument = {
        documentElement: {
            setAttribute(name, value) { docAttrs[name] = value; }
        },
        getElementById(id) {
            return id === 'appRoot' ? root : null;
        },
        addEventListener() {}
    };
    const fakeStorage = {
        getItem(k) { return Object.prototype.hasOwnProperty.call(saved, k) ? saved[k] : null; },
        setItem(k, v) { saved[k] = String(v); },
        removeItem(k) { delete saved[k]; }
    };
    const uiSim = loadSim({
        document: fakeDocument,
        localStorage: fakeStorage
    });

    function dispatchLessonChange(nextId) {
        uiSim.onDocChange({
            target: {
                value: nextId,
                matches(selector) { return selector === '[data-lesson-select]'; }
            }
        });
    }

    // เริ่มที่บท DOL พร้อมต่อสายบางส่วนและเปิดไฟ (ใช้สายเฉลยให้คอยล์ K1 ทำงานจริงก่อนเปลี่ยนบท)
    uiSim.switchLesson('dol');
    const dolWires = plain(uiSim.getLessonById('dol')).solutionWires;
    uiSim.appState.wiresByLesson.dol = dolWires.slice(0, 2);
    uiSim.appState.powerOn = true;
    uiSim.renderApp();
    assert.match(root.innerHTML, /Direct On-Line/);
    assert.match(root.innerHTML, /<option value="dol" selected>/);

    // 1. เปลี่ยน DOL -> FWD/REV ผ่าน onDocChange จริง
    dispatchLessonChange('fwd_rev');
    assert.equal(uiSim.appState.lessonId, 'fwd_rev');
    assert.equal(uiSim.appState.powerOn, false);
    assert.equal(Object.values(uiSim.appState.coils).some(Boolean), false, 'ต้องไม่มีคอยล์ทำงานค้างหลังเปลี่ยนบทเรียน');
    assert.equal(uiSim.appState.elapsedSeconds, 0);
    assert.equal(uiSim.appState.t1TimedOut, false);
    assert.equal(uiSim.appState.t2TimedOut, false);
    // หน้าจอต้องเปลี่ยนเป็น FWD/REV ทันทีโดยไม่ต้องเรียก renderApp() เอง
    assert.match(root.innerHTML, /<option value="fwd_rev" selected>/);
    assert.match(root.innerHTML, /K2 \(REV\)/);
    assert.doesNotMatch(root.innerHTML, /Direct On-Line/);
    assert.equal(JSON.parse(saved[uiSim.STORAGE_KEY]).lessonId, 'fwd_rev');

    // ต่อสายใน FWD/REV แล้วเปิดไฟ
    uiSim.appState.wiresByLesson.fwd_rev = [{ from: 'L', to: 'F2_95', color: 'live' }];
    uiSim.appState.powerOn = true;

    // 2. เปลี่ยน FWD/REV -> DOL ผ่าน onDocChange จริง
    dispatchLessonChange('dol');
    assert.equal(uiSim.appState.lessonId, 'dol');
    assert.equal(uiSim.appState.powerOn, false);
    assert.match(root.innerHTML, /<option value="dol" selected>/);
    assert.match(root.innerHTML, /Direct On-Line/);
    assert.doesNotMatch(root.innerHTML, /K2 \(REV\)/);

    // สายของทั้งสองบทต้องไม่สูญหาย
    assert.equal(uiSim.appState.wiresByLesson.dol.length, 2);
    assert.equal(uiSim.appState.wiresByLesson.fwd_rev.length, 1);
    assert.equal(JSON.parse(saved[uiSim.STORAGE_KEY]).lessonId, 'dol');
});

test('Regression (งาน A / A-01): เปลี่ยนบทเรียนจาก Star-Delta ขณะ Timer T1 ทำงานจริงต้องหยุด Timer และล้างสถานะ', () => {
    const root = { innerHTML: '' };
    const clearedTimers = [];
    const saved = {};
    let nowMs = 1000;
    let nextRafId = 100;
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
    const uiSim = loadSim({
        document: fakeDocument,
        localStorage: fakeStorage,
        performance: { now: () => nowMs },
        requestAnimationFrame: (cb) => {
            lastRafCallback = cb;
            return ++nextRafId;
        },
        cancelAnimationFrame: (id) => clearedTimers.push(id)
    });

    function dispatchLessonChange(nextId) {
        uiSim.onDocChange({
            target: {
                value: nextId,
                matches(selector) { return selector === '[data-lesson-select]'; }
            }
        });
    }

    // 1. ตั้งค่า Star-Delta ด้วยสายเฉลย เปิดไฟ แล้วกด START จน T1 ทำงานและล็อกค้าง
    uiSim.switchLesson('star_delta');
    const starDelta = plain(uiSim.getLessonById('star_delta'));
    uiSim.appState.wiresByLesson.star_delta = starDelta.solutionWires.map((w) => ({ ...w }));
    uiSim.appState.powerOn = true;
    uiSim.appState.startPressed = true;
    uiSim.renderApp();
    // ปล่อยปุ่ม START (Self-Holding ต้องรักษา K1 + T1 + K3 ทำงานต่อ)
    uiSim.appState.startPressed = false;
    uiSim.renderApp();

    // ขยับเวลา 1.5 วินาทีผ่าน callback ของ rAF จริง เพื่อให้ elapsedSeconds > 0
    assert.equal(typeof lastRafCallback, 'function', 'ต้องมีการลงทะเบียน Timer loop ผ่าน requestAnimationFrame');
    nowMs += 1500;
    lastRafCallback(nowMs);

    // 2. ยืนยันสถานะก่อนเปลี่ยนบท: Timer T1 กำลังทำงานจริงและยังไม่ถูกยกเลิก
    const activeRafId = uiSim.appState.rafId;
    assert.equal(uiSim.appState.powerOn, true);
    assert.equal(uiSim.appState.coils.T1, true);
    assert.notEqual(activeRafId, null);
    assert.equal(clearedTimers.length, 0, 'Timer ต้องยังไม่ถูกยกเลิกก่อนเปลี่ยนบทเรียน');
    assert.ok(uiSim.appState.elapsedSeconds > 0, 'elapsedSeconds ต้องมากกว่า 0 ก่อนเปลี่ยนบทเรียน');

    // 3. เปลี่ยนจาก Star-Delta -> DOL ผ่าน onDocChange จริง
    dispatchLessonChange('dol');

    // 4. ยืนยันผลหลังเปลี่ยนบทเรียน
    assert.equal(uiSim.appState.lessonId, 'dol');
    assert.equal(uiSim.appState.powerOn, false);
    assert.equal(Object.values(uiSim.appState.coils).some(Boolean), false, 'ต้องไม่มีคอยล์ทำงานค้างหลังเปลี่ยนบทเรียน');
    assert.equal(uiSim.appState.rafId, null);
    assert.equal(uiSim.appState.elapsedSeconds, 0);
    assert.equal(uiSim.appState.t1TimedOut, false);
    assert.equal(uiSim.appState.t2TimedOut, false);
    assert.deepEqual(clearedTimers, [activeRafId], 'ต้องยกเลิก Timer ที่กำลังทำงานระหว่างเปลี่ยนบทเรียน');
    assert.match(root.innerHTML, /<option value="dol" selected>/);
    assert.match(root.innerHTML, /Direct On-Line/);
});

test('Regression (งาน A-02): เปลี่ยนบทเรียนต้องล้าง selectedPowerWireIndex, selectedPowerTerminal และ startPressed', () => {
    const root = { innerHTML: '' };
    const fakeDocument = {
        documentElement: { setAttribute() {} },
        getElementById(id) { return id === 'appRoot' ? root : null; },
        addEventListener() {}
    };
    const uiSim = loadSim({ document: fakeDocument });

    function dispatchLessonChange(nextId) {
        uiSim.onDocChange({
            target: {
                value: nextId,
                matches(selector) { return selector === '[data-lesson-select]'; }
            }
        });
    }

    // กรณี 1: เลือกสายกำลังใน DOL -> เปลี่ยนไป FWD/REV -> กด Delete สายของ FWD/REV ต้องอยู่ครบ
    uiSim.switchLesson('dol');
    uiSim.appState.powerWiresByLesson.dol = [{ from: 'QF_L1', to: 'K1_L1', phase: 'L1' }];
    uiSim.appState.powerWiresByLesson.fwd_rev = [{ from: 'QF_L1', to: 'K1_L1', phase: 'L1' }];
    uiSim.appState.selectedPowerWireIndex = 0;
    uiSim.appState.startPressed = true;
    uiSim.renderApp();

    dispatchLessonChange('fwd_rev');
    assert.equal(uiSim.appState.selectedPowerWireIndex, null);
    assert.equal(uiSim.appState.startPressed, false);

    uiSim.onDocKeyDown({ key: 'Delete', preventDefault() {} });
    assert.equal(uiSim.appState.powerWiresByLesson.fwd_rev.length, 1, 'กด Delete หลังเปลี่ยนบทต้องไม่ลบสายกำลังของ FWD/REV');

    // กรณี 2: เลือกขั้ว K2_T1 ใน FWD/REV -> เปลี่ยนไป DOL -> คลิก F2_L1 ต้องไม่เกิดสายใหม่
    uiSim.appState.powerWiresByLesson.dol = [];
    uiSim.handlePowerTerminalClick('K2_T1');
    assert.equal(uiSim.appState.selectedPowerTerminal, 'K2_T1');

    dispatchLessonChange('dol');
    assert.equal(uiSim.appState.selectedPowerTerminal, null);

    uiSim.handlePowerTerminalClick('F2_L1');
    assert.equal(uiSim.appState.powerWiresByLesson.dol.length, 0, 'คลิกขั้วแรกหลังเปลี่ยนบทต้องไม่เชื่อมกับขั้วค้างจากบทเดิม');
    assert.equal(uiSim.appState.selectedPowerTerminal, 'F2_L1');
});
