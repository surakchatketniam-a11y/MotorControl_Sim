const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.cjs');

function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

function edgeKey(a, b) {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function makeUiHarness() {
    const root = { innerHTML: '' };
    const saved = {};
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
    const sim = loadSim({
        document: fakeDocument,
        localStorage: fakeStorage,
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

    function changeLesson(nextId) {
        sim.onDocChange({
            target: {
                value: nextId,
                matches(selector) { return selector === '[data-lesson-select]'; }
            }
        });
    }

    return { sim, root, saved, click, changeLesson };
}

test('D-01: ข้อมูล DOL มี 5 ขั้น ครอบคลุมคู่ขั้ว solutionWires ครบ 15 คู่ ไม่ตกหล่น ไม่ซ้ำ และมีอยู่จริง', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    assert.ok(Array.isArray(dol.wiringSteps));
    assert.equal(dol.wiringSteps.length, 5);

    const validTerms = new Set(dol.terminals.map((t) => t.id));
    const stepPairs = [];
    for (const st of dol.wiringSteps) {
        assert.ok(st.id && st.title && st.principle && Array.isArray(st.componentIds) && Array.isArray(st.requiredConnections));
        for (const req of st.requiredConnections) {
            assert.ok(validTerms.has(req.from), `ไม่พบขั้ว ${req.from}`);
            assert.ok(validTerms.has(req.to), `ไม่พบขั้ว ${req.to}`);
            stepPairs.push(edgeKey(req.from, req.to));
        }
    }
    assert.equal(stepPairs.length, 15);
    assert.equal(new Set(stepPairs).size, 15, 'ต้องไม่มีคู่ขั้วซ้ำ');

    const solPairs = new Set(dol.solutionWires.map((w) => edgeKey(w.from, w.to)));
    assert.deepEqual(new Set(stepPairs), solPairs, 'ต้องครอบคลุม solutionWires ครบ 15 คู่แบบไม่สนทิศทาง');
});

test('D-02 & D-03 & D-04 & D-05: แผงว่าง 0/5, เฉลยครบ 5/5, บางส่วน และต่อขั้นที่ 4 ก่อนขั้นที่ 1 ได้', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));

    // D-02: แผงว่าง
    const rEmpty = plain(sim.evaluateWiringSteps(dol, []));
    assert.equal(rEmpty.totalSteps, 5);
    assert.equal(rEmpty.completedSteps, 0);
    assert.equal(rEmpty.completedConnections, 0);
    assert.equal(rEmpty.progressPercent, 0);
    assert.equal(rEmpty.hasWarnings, false);
    assert.equal(rEmpty.allCompleteClean, false);
    assert.equal(rEmpty.steps[0].status, 'pending');

    // D-03: สายเฉลยครบ
    const rFull = plain(sim.evaluateWiringSteps(dol, dol.solutionWires));
    assert.equal(rFull.completedSteps, 5);
    assert.equal(rFull.completedConnections, 15);
    assert.equal(rFull.progressPercent, 100);
    assert.equal(rFull.hasWarnings, false);
    assert.equal(rFull.allCompleteClean, true);
    assert.ok(rFull.steps.every((s) => s.status === 'completed'));

    // D-04: ต่อสายบางส่วน (ขั้นที่ 1 ครบ 2 คู่, ขั้นที่ 2 ต่อ 1 คู่)
    const partial = [
        { from: 'L', to: 'F2_95', color: 'live' },
        { from: 'F2_96', to: 'S1_1', color: 'live' },
        { from: 'S1_2', to: 'S2_3', color: 'live' }
    ];
    const rPart = plain(sim.evaluateWiringSteps(dol, partial));
    assert.equal(rPart.completedSteps, 1);
    assert.equal(rPart.completedConnections, 3);
    assert.equal(rPart.progressPercent, 20);
    assert.equal(rPart.steps[0].status, 'completed');
    assert.equal(rPart.steps[1].status, 'in_progress');
    assert.equal(rPart.steps[2].status, 'pending');

    // D-05: ต่อขั้นที่ 4 ก่อนขั้นที่ 1
    const step4Only = [
        { from: 'K1_A1', to: 'H1_X1', color: 'live' },
        { from: 'F2_96', to: 'K1_21', color: 'live' },
        { from: 'K1_22', to: 'H2_X1', color: 'live' }
    ];
    const rS4 = plain(sim.evaluateWiringSteps(dol, step4Only));
    assert.equal(rS4.completedSteps, 1);
    assert.equal(rS4.steps[0].status, 'pending');
    assert.equal(rS4.steps[3].status, 'completed');
});

test('D-06 & D-07: กลับทิศ from/to และเดินสายพ่วงทางเลือกภายในกลุ่มเดียวกันต้องนับสำเร็จ', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));

    // D-06: กลับทิศทุกเส้นของ solutionWires
    const reversed = dol.solutionWires.map((w) => ({ from: w.to, to: w.from, color: w.color }));
    const rRev = plain(sim.evaluateWiringSteps(dol, reversed));
    assert.equal(rRev.completedSteps, 5);
    assert.equal(rRev.allCompleteClean, true);

    // D-07: ต่อแบบพ่วง K1_A2 -> H1_X2 -> N และ L -> F2_97 -> F2_95
    const altWires = [
        { from: 'K1_A2', to: 'H1_X2', color: 'neutral' },
        { from: 'H1_X2', to: 'N', color: 'neutral' },
        { from: 'L', to: 'F2_97', color: 'live' },
        { from: 'F2_97', to: 'F2_95', color: 'live' }
    ];
    const rAlt = plain(sim.evaluateWiringSteps(dol, altWires));
    assert.equal(rAlt.hasWarnings, false);
    const connLto95 = rAlt.steps[0].connections.find((c) => c.from === 'L' && c.to === 'F2_95');
    const connA2toN = rAlt.steps[2].connections.find((c) => c.from === 'K1_A2' && c.to === 'N');
    assert.equal(connLto95.completed, true, 'L→F2_97→F2_95 ต้องนับว่า L ถึง F2_95');
    assert.equal(connA2toN.completed, true, 'K1_A2→H1_X2→N ต้องนับว่า K1_A2 ถึง N');
});

test('D-08 & D-09: หน้าสัมผัส NC และสถานะไฟ/ปุ่ม/Overload ต้องไม่ทำให้ความคืบหน้าเปลี่ยน', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    const dol = plain(h.sim.getLessonById('dol'));

    // D-08: แผงว่างแม้หน้าสัมผัส F2_95-96 และ S1_1-2 เป็น NC ปิดอยู่ ต้องยังคงได้ 0/5
    const rEmpty = plain(h.sim.evaluateWiringSteps(dol, []));
    assert.equal(rEmpty.completedConnections, 0);

    // D-09: เปิดไฟ START STOP Overload -> progress เหมือนเดิม
    h.sim.appState.wiresByLesson.dol = [{ from: 'L', to: 'F2_95', color: 'live' }, { from: 'F2_96', to: 'S1_1', color: 'live' }];
    h.sim.renderApp();
    assert.match(h.root.innerHTML, /data-guide-complete-steps="1"/);

    h.click({ 'data-toggle-power': '1' });
    assert.match(h.root.innerHTML, /data-guide-complete-steps="1"/);
    h.click({ 'data-ctrl': 'start' });
    assert.match(h.root.innerHTML, /data-guide-complete-steps="1"/);
    h.click({ 'data-ctrl': 'stop' });
    assert.match(h.root.innerHTML, /data-guide-complete-steps="1"/);
    h.click({ 'data-ctrl': 'overload' });
    assert.match(h.root.innerHTML, /data-guide-complete-steps="1"/);
});

test('D-10 & D-11: ลบสายแล้วสถานะขั้นถอยถูกต้อง และ Undo/Redo คืนสถานะกับคำเตือนถูกต้อง', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.renderApp();

    // ต่อขั้นที่ 1 ครบ
    h.click({ 'data-term': 'L' });
    h.click({ 'data-term': 'F2_95' });
    h.click({ 'data-term': 'F2_96' });
    h.click({ 'data-term': 'S1_1' });
    assert.match(h.root.innerHTML, /data-guide-complete-steps="1"/);

    // ต่อสายข้ามกลุ่ม L -> N -> มี warning
    h.click({ 'data-term': 'L' });
    h.click({ 'data-term': 'N' });
    assert.match(h.root.innerHTML, /data-guide-has-warnings="1"/);
    assert.match(h.root.innerHTML, /ต่างจากแบบอ้างอิง/);

    // Undo -> คำเตือนหาย กลับเป็น 1/5
    h.click({ 'data-action': 'undo-wiring' });
    assert.match(h.root.innerHTML, /data-guide-has-warnings="0"/);
    assert.match(h.root.innerHTML, /data-guide-complete-steps="1"/);

    // Undo อีกครั้ง -> ถอยเป็น 0/5
    h.click({ 'data-action': 'undo-wiring' });
    assert.match(h.root.innerHTML, /data-guide-complete-steps="0"/);

    // Redo 2 ครั้ง -> กลับมาพร้อมคำเตือน
    h.click({ 'data-action': 'redo-wiring' });
    assert.match(h.root.innerHTML, /data-guide-complete-steps="1"/);
    h.click({ 'data-action': 'redo-wiring' });
    assert.match(h.root.innerHTML, /data-guide-has-warnings="1"/);

    // D-10: เลือกและลบสายเกิน -> คำเตือนหาย
    h.click({ 'data-select-wire': '2' });
    h.click({ 'data-action': 'delete-selected-wire' });
    assert.match(h.root.innerHTML, /data-guide-has-warnings="0"/);
    assert.match(h.root.innerHTML, /data-guide-complete-steps="1"/);
});

test('D-12 & D-13 & D-14 & D-15: สายข้ามกลุ่มแสดงคำเตือน, ต่อครบ+สายเกินไม่แสดงสมบูรณ์, ลบแล้วหาย, ไม่ใช้เส้นทางลัดข้ามกลุ่มผ่านขั้น', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));

    // D-12 & D-13: สายเฉลยครบ 15 + สายข้ามกลุ่ม S2_3 -> K1_A1
    const withExtra = dol.solutionWires.concat([{ from: 'S2_3', to: 'K1_A1', color: 'live' }]);
    const rWarn = plain(sim.evaluateWiringSteps(dol, withExtra));
    assert.equal(rWarn.hasWarnings, true);
    assert.equal(rWarn.allCompleteClean, false);
    assert.ok(rWarn.steps.some((s) => s.status === 'warning' && s.warnings.length > 0));

    // D-14: ลบสายเกินออก -> คำเตือนหาย และกลับเป็น 5/5 clean
    const rClean = plain(sim.evaluateWiringSteps(dol, withExtra.slice(0, 15)));
    assert.equal(rClean.hasWarnings, false);
    assert.equal(rClean.allCompleteClean, true);
    assert.equal(rClean.completedSteps, 5);

    // D-15: เส้นทางลัดผ่านกลุ่มอื่น K1_A2 -> K1_A1 -> H1_X1 -> N ต้องไม่ทำให้ K1_A2 ↔ N ผ่าน
    const badShortcut = [
        { from: 'K1_A2', to: 'K1_A1', color: 'live' },
        { from: 'K1_A1', to: 'H1_X1', color: 'live' },
        { from: 'H1_X1', to: 'N', color: 'neutral' }
    ];
    const rBad = plain(sim.evaluateWiringSteps(dol, badShortcut));
    const connA2N = rBad.steps[2].connections.find((c) => c.from === 'K1_A2' && c.to === 'N');
    assert.equal(connA2N.completed, false, 'ห้ามใช้เส้นทางข้ามกลุ่มอ้างอิงเพื่อผ่านคู่ K1_A2 ↔ N');
    assert.equal(rBad.hasWarnings, true);
});

test('D-16 & D-17 & D-18 & D-19 & D-20: Progressive Hints 3 ระดับ, ไม่เฉลยก่อนระดับ 3, ไม่เปลี่ยน usedSolutionByLesson หรือ Grade', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.renderApp();

    // D-16: ระดับ 1 ไม่แสดงคู่ขั้วเฉลย และไม่ไฮไลต์อุปกรณ์/ขั้ว (ตรวจพื้นที่นอก SVG ทั้งหมด)
    const nonSvg1 = h.root.innerHTML.split('<svg')[0];
    assert.equal(h.sim.appState.guideHintLevel, 1);
    assert.doesNotMatch(nonSvg1, /F2_95|S1_1/);
    assert.doesNotMatch(h.root.innerHTML, /is-guide-highlight/);
    assert.doesNotMatch(h.root.innerHTML, /wb-pin-guide-ring/);

    // D-17: ระดับ 2 แสดงอุปกรณ์และไฮไลต์อุปกรณ์ แต่ยังไม่เปิดเผยคู่ขั้ว
    h.click({ 'data-guide-hint-level': '2' });
    const nonSvg2 = h.root.innerHTML.split('<svg')[0];
    assert.equal(h.sim.appState.guideHintLevel, 2);
    assert.match(nonSvg2, /F2 \(Overload\)/);
    assert.doesNotMatch(nonSvg2, /F2_95|S1_1/);
    assert.match(h.root.innerHTML, /is-guide-highlight/);
    assert.doesNotMatch(h.root.innerHTML, /wb-pin-guide-ring/);

    // D-18: ระดับ 3 แสดงคู่ขั้วและสถานะ + ไฮไลต์ขั้วบน SVG
    h.click({ 'data-guide-hint-level': '3' });
    assert.equal(h.sim.appState.guideHintLevel, 3);
    assert.match(h.root.innerHTML, /L ↔ F2_95/);
    assert.match(h.root.innerHTML, /ยังไม่ครบ/);
    assert.match(h.root.innerHTML, /wb-pin-guide-ring/);

    // เปลี่ยนขั้น -> รีเซ็ตกลับไประดับ 1
    h.click({ 'data-guide-next': '1' });
    assert.equal(h.sim.appState.guideStepIndex, 1);
    assert.equal(h.sim.appState.guideHintLevel, 1);
    assert.doesNotMatch(h.root.innerHTML, /wb-pin-guide-ring/);

    // D-19 & D-20: เปิดคำใบ้ไม่เปลี่ยน usedSolutionByLesson, สายจริง หรือ Grade
    assert.equal(Boolean(h.sim.appState.usedSolutionByLesson.dol), false);
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 0);
    const dol = plain(h.sim.getLessonById('dol'));
    assert.equal(h.sim.gradeWiring(dol, h.sim.appState.wiresByLesson.dol).allPassed, false);

    // ย่อไกด์ -> ล้างไฮไลต์
    h.click({ 'data-guide-step': '0' });
    h.click({ 'data-guide-hint-level': '3' });
    assert.match(h.root.innerHTML, /wb-pin-guide-ring/);
    h.click({ 'data-guide-toggle': '1' });
    assert.equal(h.sim.appState.guideExpanded, false);
    assert.doesNotMatch(h.root.innerHTML, /wb-pin-guide-ring/);
    assert.doesNotMatch(h.root.innerHTML, /is-guide-highlight/);
});

test('D-21 & D-22: ทำงานร่วมกับ Breaker Trip งาน B และเลขสายงาน C ได้โดยไม่เสียหาย', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.wiresByLesson.dol = [
        { from: 'L', to: 'S2_3', color: 'live' },
        { from: 'S2_4', to: 'N', color: 'neutral' }
    ];
    h.click({ 'data-toggle-net-numbers': '1' });
    h.click({ 'data-toggle-power': '1' });
    h.click({ 'data-ctrl': 'start' });

    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');
    assert.match(h.root.innerHTML, /data-breaker-trip-notice="CONTROL_SHORT"/);
    assert.match(h.root.innerHTML, /data-guided-wiring="1"/);
    assert.match(h.root.innerHTML, /data-net-num="\?"/);
    // เหตุ Trip ต้องแสดงก่อน Guided Wiring ใน HTML
    assert.ok(h.root.innerHTML.indexOf('data-breaker-trip-notice') < h.root.innerHTML.indexOf('data-guided-wiring'));
});

test('D-23 & D-24 & D-25: เปลี่ยนบทไม่ค้างไฮไลต์, บทอื่นใช้คำใบ้เดิม, โหมดซ่อมบำรุงไม่แสดงไกด์', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.click({ 'data-guide-hint-level': '3' });
    assert.match(h.root.innerHTML, /data-guided-wiring="1"/);

    // D-25: โหมดซ่อมบำรุงต้องไม่แสดงไกด์หรือไฮไลต์
    h.click({ 'data-lab-mode': 'troubleshoot' });
    assert.doesNotMatch(h.root.innerHTML, /data-guided-wiring="1"/);
    assert.doesNotMatch(h.root.innerHTML, /wb-pin-guide-ring/);
    assert.doesNotMatch(h.root.innerHTML, /is-guide-highlight/);

    // กลับเป็นโหมด preset
    h.click({ 'data-lab-mode': 'preset' });
    assert.equal(h.sim.appState.guideHintLevel, 1);

    // D-23 & D-24: เปลี่ยนไป fwd_rev (ไม่มี wiringSteps)
    h.click({ 'data-guide-hint-level': '3' });
    h.changeLesson('fwd_rev');
    assert.equal(h.sim.appState.guideStepIndex, 0);
    assert.equal(h.sim.appState.guideHintLevel, 1);
    assert.doesNotMatch(h.root.innerHTML, /data-guided-wiring="1"/);
    assert.doesNotMatch(h.root.innerHTML, /wb-pin-guide-ring/);
    assert.doesNotMatch(h.root.innerHTML, /is-guide-highlight/);
    assert.match(h.root.innerHTML, /ขอคำใบ้ทีละขั้น/);
});

test('D-26 & D-27 & D-28: โหลดงานเดิม schemaVersion 1 คำนวณได้ถูก, ไม่แก้ไขข้อมูลต้นฉบับ และไม่กระทบสถานะผ่านเอง/ใช้เฉลย', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.slice(0, 2);
    h.sim.appState.passedLessons = { dol: true, fwd_rev: 'assisted' };
    h.sim.appState.hintStep = 5; // แม้ hintStep เดิมสูง ไกด์ใหม่ต้องเริ่มระดับ 1
    const raw = h.sim.serializePersistedState();
    assert.equal(JSON.parse(raw).schemaVersion, 1);

    // D-26: โหลดงานเดิม
    const h2 = makeUiHarness();
    assert.equal(h2.sim.applyPersistedStateJson(raw), true);
    h2.sim.renderApp();
    assert.equal(h2.sim.appState.guideHintLevel, 1);
    assert.match(h2.root.innerHTML, /data-guide-complete-steps="1"/);

    // D-28: ผลผ่านเองและใช้เฉลยไม่เสียหายเมื่อใช้ไกด์
    h2.click({ 'data-guide-hint-level': '3' });
    assert.equal(h2.sim.appState.passedLessons.dol, true);
    assert.equal(h2.sim.appState.passedLessons.fwd_rev, 'assisted');

    // D-27: ไม่แก้ไขข้อมูลบทเรียนหรือสายต้นฉบับ
    const dolSnap = JSON.stringify(dol);
    const wiresSnap = JSON.stringify(dol.solutionWires);
    h2.sim.evaluateWiringSteps(dol, dol.solutionWires);
    assert.equal(JSON.stringify(dol), dolSnap);
    assert.equal(JSON.stringify(dol.solutionWires), wiresSnap);
});

function extractHighlightedCompIds(html) {
    const ids = [];
    const re = /<rect\b[^>]*data-comp-id="([^"]+)"[^>]*class="[^"]*is-guide-highlight[^"]*"/g;
    let m;
    while ((m = re.exec(html)) !== null) ids.push(m[1]);
    return ids.sort();
}

test('D-R01: ระบบคำใบ้เดิมต้องไม่เปิดเผยเฉลยใน DOL ระดับ 1–2, หลัง Refresh (hintStep=5) และในโหมดซ่อมบำรุง', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.hintStep = 5;
    h.sim.renderApp();

    // 1. ไม่มีปุ่มคำใบ้เดิมและไม่มี hint-box เดิมใน DOL ที่เปิด Guided Wiring
    assert.doesNotMatch(h.root.innerHTML, /data-action="hint"/, 'DOL ที่ใช้ Guided Wiring ต้องไม่แสดงปุ่มขอคำใบ้เดิม');
    assert.doesNotMatch(h.root.innerHTML, /class="hint-box"/, 'DOL ที่ใช้ Guided Wiring ต้องไม่แสดง hint-box เดิม');

    // 2. กด action hint เดิมต้องไม่แสดงเฉลยคู่ขั้ว
    h.click({ 'data-action': 'hint' });
    const nonSvgHtml1 = h.root.innerHTML.split('<svg')[0];
    assert.doesNotMatch(nonSvgHtml1, /L → F2 \(95\)|F2_95|S1_1/, 'ระดับ 1 ต้องไม่มีคู่ขั้วเฉลยในพื้นที่คำใบ้ทั้งหมด');

    // 3. ระดับ 2 ยังไม่เปิดเผยคู่ขั้วในพื้นที่คำใบ้ทั้งหมด
    h.click({ 'data-guide-hint-level': '2' });
    const nonSvgHtml2 = h.root.innerHTML.split('<svg')[0];
    assert.doesNotMatch(nonSvgHtml2, /L → F2 \(95\)|F2_95|S1_1/, 'ระดับ 2 ต้องไม่มีคู่ขั้วเฉลยในพื้นที่คำใบ้ทั้งหมด');

    // 4. ระดับ 3 เปิดเผยคู่ขั้วครบ
    h.click({ 'data-guide-hint-level': '3' });
    const nonSvgHtml3 = h.root.innerHTML.split('<svg')[0];
    assert.match(nonSvgHtml3, /L ↔ F2_95/);
    assert.match(nonSvgHtml3, /F2_96 ↔ S1_1/);

    // 5. โหลด localStorage ที่มี hintStep=5 -> ไม่มีเฉลยเก่าตกค้าง
    const raw = h.sim.serializePersistedState();
    const h2 = makeUiHarness();
    assert.equal(h2.sim.applyPersistedStateJson(raw), true);
    h2.sim.renderApp();
    assert.equal(h2.sim.appState.guideHintLevel, 1);
    const nonSvgReload = h2.root.innerHTML.split('<svg')[0];
    assert.doesNotMatch(nonSvgReload, /L → F2 \(95\)|F2_95|S1_1/);

    // 6. โหมดซ่อมบำรุง: ไม่มี Guided Wiring และไม่มีปุ่ม/กล่องคำใบ้เดินสายเดิม แต่ยังมี ts-panel
    h.click({ 'data-lab-mode': 'troubleshoot' });
    assert.doesNotMatch(h.root.innerHTML, /data-guided-wiring="1"/);
    assert.doesNotMatch(h.root.innerHTML, /data-action="hint"/);
    assert.doesNotMatch(h.root.innerHTML, /class="hint-box"/);
    assert.match(h.root.innerHTML, /class="ts-panel"/);

    // 7. บทเรียนอื่นที่ไม่มี wiringSteps ยังใช้คำใบ้เดิมได้
    h.click({ 'data-lab-mode': 'preset' });
    h.changeLesson('fwd_rev');
    assert.match(h.root.innerHTML, /data-action="hint"/);
    assert.match(h.root.innerHTML, /class="hint-box"/);
});

test('D-R02: ไฮไลต์อุปกรณ์ระดับ 2 และ 3 ต้องครบทุกตัวทั้ง 5 ขั้น รวมถึงหลอด H1, H2, H3 และล้างเมื่อย่อไกด์', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.renderApp();

    const expected = [
        ['F2', 'PWR', 'S1'],
        ['K1', 'S1', 'S2'],
        ['K1', 'PWR', 'S2'],
        ['F2', 'H1', 'H2', 'K1'],
        ['F2', 'H1', 'H2', 'H3', 'PWR']
    ];

    for (let i = 0; i < expected.length; i++) {
        h.click({ 'data-guide-step': String(i) });
        // ระดับ 1 ต้องไม่มีไฮไลต์
        assert.deepEqual(extractHighlightedCompIds(h.root.innerHTML), [], `ขั้น ${i + 1} ระดับ 1 ต้องไม่ไฮไลต์`);

        // ระดับ 2 ต้องไฮไลต์ครบทุกตัวรวมหลอดไฟ
        h.click({ 'data-guide-hint-level': '2' });
        assert.deepEqual(extractHighlightedCompIds(h.root.innerHTML), expected[i], `ขั้น ${i + 1} ระดับ 2 ไฮไลต์ไม่ครบ`);

        // ระดับ 3 ต้องยังไฮไลต์ครบทุกตัวรวมหลอดไฟ
        h.click({ 'data-guide-hint-level': '3' });
        assert.deepEqual(extractHighlightedCompIds(h.root.innerHTML), expected[i], `ขั้น ${i + 1} ระดับ 3 ไฮไลต์ไม่ครบ`);
    }

    // ย่อไกด์ -> ไฮไลต์หาย แต่ไม่ล้างสายหรือขั้วที่เลือกไว้
    h.sim.appState.selectedTerminal = 'L';
    h.click({ 'data-guide-toggle': '1' });
    assert.deepEqual(extractHighlightedCompIds(h.root.innerHTML), []);
    assert.equal(h.sim.appState.selectedTerminal, 'L');
});

test('D-R03: แถบเหนือ SVG ต้องกระชับ (ไม่มี guided-body ขยายทับด้านบน) และรายละเอียดคำใบ้อยู่ในแผงด้านซ้าย', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.renderApp();

    // ในระดับ 3 แผงรายละเอียดต้องอยู่ใน <aside> (ก่อน <section class="board-panel">) ไม่ใช่เหนือ SVG
    h.click({ 'data-guide-step': '4' });
    h.click({ 'data-guide-hint-level': '3' });
    const asidePart = h.root.innerHTML.split('<section class="board-panel">')[0];
    const boardPart = h.root.innerHTML.split('<section class="board-panel">')[1];
    assert.match(asidePart, /class="guided-body"/, 'รายละเอียดคำใบ้ระดับ 3 ต้องอยู่ในแผงด้านซ้าย');
    assert.doesNotMatch(boardPart, /class="guided-body"/, 'เหนือแผง SVG ต้องมีเฉพาะแถบขั้นตอนกระชับ ไม่ดัน SVG ลง');
    assert.match(boardPart, /data-guided-wiring="1"/, 'เหนือแผง SVG ต้องยังแสดงแถบขั้นตอนและ Progress');
});

test('D-R05: ห้องเครื่องมือของ DOL ซ่อนคำใบ้เดิมที่ hintStep=0 และ 5, หลังอนุมัติใบเบิกแสดงไกด์ปกติ, ส่วน fwd_rev กดคำใบ้เพิ่มได้', () => {
    const h = makeUiHarness();

    // 1. DOL ในห้องเครื่องมือก่อนอนุมัติใบเบิก (hintStep = 0)
    h.sim.switchLesson('dol');
    h.sim.appState.labMode = 'assembly';
    h.sim.appState.requisitionApprovedByLesson.dol = false;
    h.sim.appState.hintStep = 0;
    h.sim.renderApp();
    assert.doesNotMatch(h.root.innerHTML, /data-action="hint"/, 'DOL ห้องเครื่องมือต้องซ่อนปุ่มคำใบ้เดิม');
    assert.doesNotMatch(h.root.innerHTML, /class="hint-box"/, 'DOL ห้องเครื่องมือต้องซ่อน hint-box เดิม');
    assert.doesNotMatch(h.root.innerHTML, /data-guided-wiring="1"/, 'DOL ห้องเครื่องมือยังไม่แสดง Guided Wiring บนแผง');
    h.click({ 'data-action': 'hint' });
    assert.equal(h.sim.appState.hintStep, 0, 'กด action hint ในห้องเครื่องมือ DOL ต้องไม่เพิ่ม hintStep');

    // 2. DOL ในห้องเครื่องมือก่อนอนุมัติใบเบิก (hintStep = 5)
    h.sim.appState.hintStep = 5;
    h.sim.renderApp();
    assert.doesNotMatch(h.root.innerHTML, /data-action="hint"/);
    assert.doesNotMatch(h.root.innerHTML, /class="hint-box"/);
    assert.doesNotMatch(h.root.innerHTML, /L → F2 \(95\)|F2_95|S1_1/, 'ต้องไม่เปิดเผยเฉลยคู่ขั้วเดิมเมื่อ hintStep=5');

    // 3. หลังอนุมัติใบเบิก DOL -> ไกด์แสดงปกติ และคำใบ้เดิมยังซ่อนอยู่
    h.sim.appState.requisitionApprovedByLesson.dol = true;
    h.sim.renderApp();
    assert.match(h.root.innerHTML, /data-guided-wiring="1"/);
    assert.match(h.root.innerHTML, /class="guided-body"/);
    assert.doesNotMatch(h.root.innerHTML, /data-action="hint"/);
    assert.doesNotMatch(h.root.innerHTML, /class="hint-box"/);

    // 4. fwd_rev ในห้องเครื่องมือ -> ปุ่มคำใบ้เดิมแสดงและกดแล้วค่าเพิ่ม
    h.changeLesson('fwd_rev');
    h.sim.appState.labMode = 'assembly';
    h.sim.appState.requisitionApprovedByLesson.fwd_rev = false;
    h.sim.appState.hintStep = 0;
    h.sim.renderApp();
    assert.match(h.root.innerHTML, /data-action="hint"/);
    assert.match(h.root.innerHTML, /class="hint-box"/);
    h.click({ 'data-action': 'hint' });
    assert.equal(h.sim.appState.hintStep, 1, 'fwd_rev ในห้องเครื่องมือกดคำใบ้แล้ว hintStep ต้องเพิ่ม');
});
