const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.cjs');

function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

const EXPECTED_DOL_GROUPS = {
    '1': ['L', 'F2_95', 'F2_97'],
    '2': ['F2_96', 'S1_1', 'K1_21'],
    '3': ['S1_2', 'S2_3', 'K1_13'],
    '4': ['S2_4', 'K1_14', 'K1_A1', 'H1_X1'],
    '5': ['K1_22', 'H2_X1'],
    '6': ['F2_98', 'H3_X1'],
    'N': ['N', 'K1_A2', 'H1_X2', 'H2_X2', 'H3_X2']
};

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

    return { sim, root, saved, click };
}

test('C-01 & C-02: DOL ได้กลุ่มอ้างอิงครบ 7 กลุ่ม และสมาชิกแต่ละกลุ่มตรงตามข้อกำหนด', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const netMap = plain(sim.buildReferenceNetMap(dol));

    const grouped = {};
    for (const [termId, num] of Object.entries(netMap)) {
        if (!grouped[num]) grouped[num] = [];
        grouped[num].push(termId);
    }

    // C-01: ต้องได้ครบ 7 กลุ่ม
    assert.deepEqual(Object.keys(grouped).sort(), Object.keys(EXPECTED_DOL_GROUPS).sort());

    // C-02: สมาชิกแต่ละกลุ่มตรงตาม docs/gemini_handoff.md
    for (const [num, expectedMembers] of Object.entries(EXPECTED_DOL_GROUPS)) {
        assert.deepEqual(grouped[num].slice().sort(), expectedMembers.slice().sort(), `กลุ่ม ${num} ไม่ตรงข้อกำหนด`);
    }
});

test('C-03: กลับทิศ from/to ของ solutionWires แล้วหมายเลขกลุ่มไม่เปลี่ยน', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const base = plain(sim.buildReferenceNetMap(dol));

    const reversed = Object.assign({}, dol, {
        solutionWires: dol.solutionWires.map((w) => ({ from: w.to, to: w.from, color: w.color }))
    });
    const revMap = plain(sim.buildReferenceNetMap(reversed));
    assert.deepEqual(revMap, base);
});

test('C-04: สลับลำดับรายการ solutionWires แล้วหมายเลขกลุ่มไม่เปลี่ยน', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const base = plain(sim.buildReferenceNetMap(dol));

    const shuffled = Object.assign({}, dol, {
        solutionWires: dol.solutionWires.slice().reverse()
    });
    const shufMap = plain(sim.buildReferenceNetMap(shuffled));
    assert.deepEqual(shufMap, base);

    // สลับแบบ deterministic seed อื่น
    const interleaved = dol.solutionWires.filter((_, i) => i % 2 === 1).concat(dol.solutionWires.filter((_, i) => i % 2 === 0));
    const intMap = plain(sim.buildReferenceNetMap(Object.assign({}, dol, { solutionWires: interleaved })));
    assert.deepEqual(intMap, base);
});

test('C-05: พ่วงสายภายในกลุ่มเดียวกันด้วยเส้นทางทางเลือกแล้วได้หมายเลขกลุ่มเดิม', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const netMap = plain(sim.buildReferenceNetMap(dol));

    assert.equal(sim.getWireNetNumber({ from: 'L', to: 'F2_95' }, netMap), '1');
    assert.equal(sim.getWireNetNumber({ from: 'F2_95', to: 'F2_97' }, netMap), '1');
    assert.equal(sim.getWireNetNumber({ from: 'L', to: 'F2_97' }, netMap), '1');
    assert.equal(sim.getWireNetNumber({ from: 'N', to: 'H3_X2' }, netMap), 'N');
    assert.equal(sim.getWireNetNumber({ from: 'H3_X2', to: 'K1_A2' }, netMap), 'N');
    assert.equal(sim.getWireNetNumber({ from: 'K1_A1', to: 'S2_4' }, netMap), '4');
});

test('C-06: สายที่ต่อข้ามกลุ่มอ้างอิงต้องแสดง ?', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const netMap = plain(sim.buildReferenceNetMap(dol));

    assert.equal(sim.getWireNetNumber({ from: 'L', to: 'N' }, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: 'F2_95', to: 'S1_1' }, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: 'S2_3', to: 'K1_A1' }, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: 'K1_22', to: 'H3_X1' }, netMap), '?');
});

test('C-07: ไม่พบ Terminal ID ต้องไม่เกิด Exception และไม่เกิด undefined === undefined', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const netMap = plain(sim.buildReferenceNetMap(dol));

    assert.equal(sim.getWireNetNumber({ from: 'UNKNOWN_A', to: 'UNKNOWN_B' }, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: 'L', to: 'UNKNOWN_B' }, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: 'UNKNOWN_A', to: 'N' }, netMap), '?');
    assert.equal(sim.getWireNetNumber(null, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: 'L', to: 'F2_95' }, null), '?');
});

test('C-08: หน้าสัมผัส NO/NC ของอุปกรณ์ต้องไม่ถูกนำมารวมกลุ่มอ้างอิง', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const netMap = plain(sim.buildReferenceNetMap(dol));

    // F2_95 และ F2_96 เป็นหน้าสัมผัส NC ของ F2 (ปิดปกติ) -> ต้องคนละกลุ่ม (1 กับ 2)
    assert.notEqual(netMap.F2_95, netMap.F2_96);
    // S1_1 และ S1_2 เป็นหน้าสัมผัส NC ของ S1 -> ต้องคนละกลุ่ม (2 กับ 3)
    assert.notEqual(netMap.S1_1, netMap.S1_2);
    // S2_3 และ S2_4 เป็นหน้าสัมผัส NO ของ S2 -> ต้องคนละกลุ่ม (3 กับ 4)
    assert.notEqual(netMap.S2_3, netMap.S2_4);
    // K1_A1 และ K1_A2 เป็นคอยล์ -> ต้องคนละกลุ่ม (4 กับ N)
    assert.notEqual(netMap.K1_A1, netMap.K1_A2);
});

test('C-09: เปิดไฟ ปิดไฟ START STOP และ Overload ต้องไม่เปลี่ยนเลขสายตามแบบ', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    h.click({ 'data-toggle-net-numbers': '1' });

    function extractNetNums(html) {
        const matches = [...html.matchAll(/data-net-num="([^"]+)"/g)].map((m) => m[1]);
        return matches;
    }

    const offNums = extractNetNums(h.root.innerHTML);
    assert.equal(offNums.length, 15, 'ต้องแสดงป้ายครบทั้ง 15 เส้นที่ต่อไว้');

    h.click({ 'data-toggle-power': '1' });
    assert.deepEqual(extractNetNums(h.root.innerHTML), offNums);

    h.click({ 'data-ctrl': 'start' });
    assert.deepEqual(extractNetNums(h.root.innerHTML), offNums);

    h.click({ 'data-ctrl': 'stop' });
    assert.deepEqual(extractNetNums(h.root.innerHTML), offNums);

    h.click({ 'data-ctrl': 'overload' });
    assert.deepEqual(extractNetNums(h.root.innerHTML), offNums);
});

test('C-10: Undo/Redo แล้วหมายเลขสายแสดงถูกต้อง และไม่เก็บ netNumber ลงในสายจริง', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.click({ 'data-toggle-net-numbers': '1' });

    // ต่อสายกลุ่ม 1 และข้ามกลุ่ม
    h.click({ 'data-term': 'L' });
    h.click({ 'data-term': 'F2_95' });
    h.click({ 'data-term': 'L' });
    h.click({ 'data-term': 'N' });
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 2);
    assert.deepEqual(Object.keys(h.sim.appState.wiresByLesson.dol[0]).sort(), ['color', 'from', 'to']);
    assert.match(h.root.innerHTML, /data-net-num="1"/);
    assert.match(h.root.innerHTML, /data-net-num="\?"/);

    // Undo -> เหลือสายกลุ่ม 1 เส้นเดียว
    h.click({ 'data-action': 'undo-wiring' });
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 1);
    assert.match(h.root.innerHTML, /data-net-num="1"/);
    assert.doesNotMatch(h.root.innerHTML, /data-net-num="\?"/);

    // Redo -> กลับมาทั้ง 2 เส้น
    h.click({ 'data-action': 'redo-wiring' });
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 2);
    assert.match(h.root.innerHTML, /data-net-num="\?"/);
});

test('C-11: Export/Import หรือโหลดงานเดิม (schemaVersion 1) แล้วยังคำนวณเลขสายได้ถูกต้อง', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    const serialized = h.sim.serializePersistedState();
    const parsed = JSON.parse(serialized);
    assert.equal(parsed.schemaVersion, 1);
    assert.equal(parsed.wiresByLesson.dol[0].netNumber, undefined);

    const h2 = makeUiHarness();
    const ok = h2.sim.applyPersistedStateJson(serialized);
    assert.equal(ok, true);
    h2.sim.switchLesson('dol');
    h2.click({ 'data-toggle-net-numbers': '1' });
    const count = [...h2.root.innerHTML.matchAll(/data-net-num="/g)].length;
    assert.equal(count, 15);
});

test('C-12: เปิด/ปิดปุ่ม # (ค่าเริ่มต้นปิด) แล้วข้อมูลสายและผล Grade ไม่เปลี่ยน', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    h.sim.renderApp();

    // ค่าเริ่มต้นต้องปิด
    assert.equal(h.sim.appState.showNetNumbers, false);
    assert.doesNotMatch(h.root.innerHTML, /wb-net-labels/);
    assert.match(h.root.innerHTML, /data-toggle-net-numbers="1" aria-pressed="false"/);

    const wiresBefore = plain(h.sim.appState.wiresByLesson.dol);
    const gradeBefore = plain(h.sim.gradeWiring(dol, h.sim.appState.wiresByLesson.dol));

    // เปิด
    h.click({ 'data-toggle-net-numbers': '1' });
    assert.equal(h.sim.appState.showNetNumbers, true);
    assert.match(h.root.innerHTML, /wb-net-labels/);
    assert.match(h.root.innerHTML, /data-toggle-net-numbers="1" aria-pressed="true"/);

    // ปิด
    h.click({ 'data-toggle-net-numbers': '1' });
    assert.equal(h.sim.appState.showNetNumbers, false);
    assert.doesNotMatch(h.root.innerHTML, /wb-net-labels/);

    assert.deepEqual(plain(h.sim.appState.wiresByLesson.dol), wiresBefore);
    assert.deepEqual(plain(h.sim.gradeWiring(dol, h.sim.appState.wiresByLesson.dol)), gradeBefore);
});

test('C-13: สร้าง Reference Net Map ได้ครบทั้ง 16 บทเรียนโดยไม่เกิด error', () => {
    const sim = loadSim();
    const lessons = plain(sim.LESSONS);
    assert.equal(lessons.length, 16);

    for (const lesson of lessons) {
        const netMap = plain(sim.buildReferenceNetMap(lesson));
        assert.ok(Object.keys(netMap).length > 0, `บท ${lesson.id} ต้องมีอย่างน้อย 1 ขั้วใน netMap`);
        for (const w of lesson.solutionWires) {
            const num = sim.getWireNetNumber(w, netMap);
            assert.notEqual(num, '?', `สายเฉลย ${w.from}→${w.to} ในบท ${lesson.id} ต้องได้เลขกลุ่ม ไม่ใช่ ?`);
        }
        // ลำดับไม่เปลี่ยนเมื่อกลับทิศและสลับลำดับ
        const rev = Object.assign({}, lesson, {
            solutionWires: lesson.solutionWires.slice().reverse().map((w) => ({ from: w.to, to: w.from, color: w.color }))
        });
        assert.deepEqual(plain(sim.buildReferenceNetMap(rev)), netMap, `บท ${lesson.id} ต้องคงที่เมื่อกลับทิศและสลับลำดับ`);
    }
});

test('C-14: การสร้าง Reference Net Map ต้องไม่แก้ไขข้อมูล lesson หรือ solutionWires ต้นฉบับ', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const snapshot = JSON.stringify(dol);
    sim.buildReferenceNetMap(dol);
    assert.equal(JSON.stringify(dol), snapshot);
});

test('C-15: เปิด/ปิดหมายเลขสายร่วมกับ Breaker Trip งาน B แล้วเหตุ Trip ต้องไม่หาย', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.wiresByLesson.dol = [
        { from: 'L', to: 'S2_3', color: 'live' },
        { from: 'S2_4', to: 'N', color: 'neutral' }
    ];
    h.sim.renderApp();
    h.click({ 'data-toggle-power': '1' });
    h.click({ 'data-ctrl': 'start' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');

    // เปิด # แล้วปิด # -> เหตุ Trip ยังต้องอยู่ครบ
    h.click({ 'data-toggle-net-numbers': '1' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');
    assert.match(h.root.innerHTML, /data-breaker-trip-notice="CONTROL_SHORT"/);
    assert.match(h.root.innerHTML, /wb-net-labels/);

    h.click({ 'data-toggle-net-numbers': '1' });
    assert.equal(h.sim.appState.breakerTrip.active, true);
    assert.match(h.root.innerHTML, /data-breaker-trip-notice="CONTROL_SHORT"/);
});

function parseNetBadgeBoxes(html) {
    const boxes = [];
    const re = /<g\b[^>]*data-net-wire="(\d+)"[^>]*data-net-num="([^"]+)"[^>]*>\s*<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g;
    let m;
    while ((m = re.exec(html)) !== null) {
        boxes.push({
            idx: Number(m[1]),
            num: m[2],
            x: Number(m[3]),
            y: Number(m[4]),
            w: Number(m[5]),
            h: Number(m[6]),
            fullTag: m[0]
        });
    }
    return boxes;
}

function boxesOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

test('C-R01: ป้ายหมายเลขต้องมี data-select-wire ของสายเจ้าของและรับคลิกได้ (pointer-events ไม่ปิดทั้งกลุ่ม)', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    h.click({ 'data-toggle-net-numbers': '1' });

    // Wrapper .wb-net-labels ต้องไม่ใส่ pointer-events="none"
    const groupMatch = h.root.innerHTML.match(/<g class="wb-net-labels"([^>]*)>/);
    assert.ok(groupMatch, 'ต้องมีกลุ่ม .wb-net-labels');
    assert.doesNotMatch(groupMatch[1], /pointer-events="none"/, 'กลุ่ม .wb-net-labels ต้องไม่ปิดการรับคลิกป้ายทั้งหมด');

    // ทุกป้ายทั้ง 15 เส้นต้องระบุ data-select-wire ตรงกับ index ของสายเจ้าของ
    const boxes = parseNetBadgeBoxes(h.root.innerHTML);
    assert.equal(boxes.length, 15);
    for (const b of boxes) {
        assert.match(
            b.fullTag,
            new RegExp(`data-select-wire="${b.idx}"`),
            `ป้ายสาย ${b.idx} (${b.num}) ต้องมี data-select-wire="${b.idx}"`
        );
    }
});

test('C-R02: ป้ายหมายเลขต้องไม่ซ้อนทับกันทั้งกรณี 6 เส้น (Codex) และ Auto-Wire ครบ 15 เส้น', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    const sixWires = [
        { from: 'S1_2', to: 'S2_3', color: 'live' },
        { from: 'L', to: 'F2_95', color: 'live' },
        { from: 'F2_96', to: 'S1_1', color: 'live' },
        { from: 'S2_3', to: 'K1_13', color: 'live' },
        { from: 'S2_4', to: 'K1_14', color: 'live' },
        { from: 'N', to: 'H2_X2', color: 'neutral' }
    ];
    h.sim.appState.wiresByLesson.dol = sixWires;
    h.click({ 'data-toggle-net-numbers': '1' });

    const sixBoxes = parseNetBadgeBoxes(h.root.innerHTML);
    assert.equal(sixBoxes.length, 6);
    assert.deepEqual(sixBoxes.sort((a, b) => a.idx - b.idx).map((b) => b.num), ['3', '1', '2', '3', '4', 'N']);
    for (let i = 0; i < sixBoxes.length; i++) {
        for (let j = i + 1; j < sixBoxes.length; j++) {
            assert.equal(
                boxesOverlap(sixBoxes[i], sixBoxes[j]),
                false,
                `กรณี 6 เส้น: ป้าย ${sixBoxes[i].idx}(${sixBoxes[i].num}) ทับกับ ${sixBoxes[j].idx}(${sixBoxes[j].num})`
            );
        }
    }

    // กรณี Auto-Wire ครบ 15 เส้น
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    h.sim.renderApp();
    const allBoxes = parseNetBadgeBoxes(h.root.innerHTML);
    assert.equal(allBoxes.length, 15);
    for (let i = 0; i < allBoxes.length; i++) {
        for (let j = i + 1; j < allBoxes.length; j++) {
            assert.equal(
                boxesOverlap(allBoxes[i], allBoxes[j]),
                false,
                `กรณี 15 เส้น: ป้าย ${allBoxes[i].idx}(${allBoxes[i].num}) ทับกับ ${allBoxes[j].idx}(${allBoxes[j].num})`
            );
        }
    }
});

test('C-N02: getWireNetNumber ต้องไม่ชนกับคุณสมบัติสืบทอดของ Object.prototype (constructor, toString, __proto__)', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const netMap = plain(sim.buildReferenceNetMap(dol));

    assert.equal(sim.getWireNetNumber({ from: 'constructor', to: 'constructor' }, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: 'toString', to: 'toString' }, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: '__proto__', to: '__proto__' }, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: 'hasOwnProperty', to: 'hasOwnProperty' }, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: 'constructor', to: 'L' }, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: 'UNKNOWN_X', to: 'UNKNOWN_Y' }, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: 'L', to: 'UNKNOWN_Y' }, netMap), '?');
    assert.equal(sim.getWireNetNumber({ from: 'L', to: 'F2_95' }, netMap), '1');
});
