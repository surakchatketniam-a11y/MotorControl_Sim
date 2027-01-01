const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.cjs');

function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

function makeHarness() {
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

    return { sim, root, click };
}

test('G2-1: ตู้ DOL และ Star-Delta ซ่อนคำใบ้เดิมและมีปุ่มกลับแผงมาตรฐาน ส่วนบทอื่น 14 บทยังใช้คำใบ้เดิมได้', () => {
    const h = makeHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.boardStyle = 'cabinet';
    h.sim.appState.wiresByLesson.dol = [{ from: 'L', to: 'F2_95', color: 'live' }];
    h.sim.renderApp();

    assert.doesNotMatch(h.root.innerHTML, /class="hint-box"/, 'ตู้ DOL ต้องไม่มี .hint-box');
    assert.doesNotMatch(h.root.innerHTML, /data-action="hint"/, 'ตู้ DOL ต้องไม่มีปุ่ม data-action="hint"');
    assert.match(h.root.innerHTML, /คำใบ้ 3 ระดับอยู่ที่แผงมาตรฐาน/);
    assert.match(h.root.innerHTML, /data-board-style="schematic"[^>]*>ไปแผงมาตรฐาน<\/button>/);

    // กดกลับแผงมาตรฐานแล้วต้องพบไกด์และสายไม่หาย
    h.sim.appState.boardStyle = 'schematic';
    h.sim.renderApp();
    assert.match(h.root.innerHTML, /data-guided-wiring="1"/);
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 1);

    // Star-Delta แผงมาตรฐานใช้ไกด์เดินสาย ตู้แสดงข้อความและปุ่มไปแผงมาตรฐาน
    h.sim.switchLesson('star_delta');
    h.sim.appState.boardStyle = 'schematic';
    h.sim.renderApp();
    assert.match(h.root.innerHTML, /data-guided-wiring="1"/, 'บท star_delta แผงมาตรฐานต้องมี data-guided-wiring="1"');
    assert.doesNotMatch(h.root.innerHTML, /class="hint-box"/, 'บท star_delta แผงมาตรฐานต้องไม่มี .hint-box');

    h.sim.appState.boardStyle = 'cabinet';
    h.sim.renderApp();
    assert.doesNotMatch(h.root.innerHTML, /class="hint-box"/, 'ตู้ star_delta ต้องไม่มี .hint-box');
    assert.match(h.root.innerHTML, /คำใบ้ 3 ระดับอยู่ที่แผงมาตรฐาน/);
    assert.match(h.root.innerHTML, /data-board-style="schematic"[^>]*>ไปแผงมาตรฐาน<\/button>/);

    // บทอื่น 14 บทยังใช้คำใบ้เดิมได้ทั้งแผงและตู้
    const lessons = plain(h.sim.LESSONS);
    for (const les of lessons) {
        if (les.id === 'dol' || les.id === 'star_delta') continue;
        h.sim.switchLesson(les.id);
        h.sim.appState.boardStyle = 'schematic';
        h.sim.renderApp();
        assert.match(h.root.innerHTML, /class="hint-box"/, `บท ${les.id} แผงมาตรฐานต้องมี .hint-box`);
        assert.match(h.root.innerHTML, /data-action="hint"/, `บท ${les.id} แผงมาตรฐานต้องมีปุ่มคำใบ้`);

        h.sim.appState.boardStyle = 'cabinet';
        h.sim.renderApp();
        assert.match(h.root.innerHTML, /class="hint-box"/, `บท ${les.id} ตู้ต้องมี .hint-box`);
        assert.match(h.root.innerHTML, /data-action="hint"/, `บท ${les.id} ตู้ต้องมีปุ่มคำใบ้`);
    }
});

test('G2-2: ข้อความคำใบ้ตู้ DOL ไม่แสดงในโหมดซ่อมบำรุง ห้องเครื่องมือก่อนอนุมัติ และแบบวงจรแทนที่แผง', () => {
    const h = makeHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.boardStyle = 'cabinet';

    h.sim.setLabMode('troubleshoot');
    h.sim.renderApp();
    assert.doesNotMatch(h.root.innerHTML, /คำใบ้ 3 ระดับอยู่ที่แผงมาตรฐาน/);

    h.sim.setLabMode('assembly');
    h.sim.appState.requisitionApprovedByLesson.dol = false;
    h.sim.renderApp();
    assert.doesNotMatch(h.root.innerHTML, /คำใบ้ 3 ระดับอยู่ที่แผงมาตรฐาน/);

    h.sim.setLabMode('preset');
    h.sim.appState.showDiagram = true;
    h.sim.renderApp();
    assert.doesNotMatch(h.root.innerHTML, /คำใบ้ 3 ระดับอยู่ที่แผงมาตรฐาน/);
});

test('G3-3: ผลตรวจเรียงลำดับ [แก้] -> [รอ] -> [ผ่าน] พร้อมสรุปจำนวน โดยไม่แก้ appState.gradeResult.checks', () => {
    const h = makeHarness();
    h.sim.switchLesson('dol');
    const checks = [
        { label: '1. ข้อผ่านแรก', pass: true, detail: 'ผ่าน' },
        { label: '2. ข้อรอแรก', pass: false, blocked: true, detail: 'รอ' },
        { label: '3. ข้อแก้แรก', pass: false, detail: 'แก้ 1' },
        { label: '4. ข้อผ่านสอง', pass: true, detail: 'ผ่าน' },
        { label: '5. ข้อแก้สอง', pass: false, detail: 'แก้ 2' },
        { label: '6. ข้อรอสอง', pass: false, blocked: true, detail: 'รอ 2' }
    ];
    h.sim.appState.gradeResult = { allPassed: false, checks };
    const origLabels = checks.map((c) => c.label);
    h.sim.renderApp();

    // หัวข้อต้องมีสรุปจำนวน
    assert.match(h.root.innerHTML, /ต้องแก้ 2 · รอ 2 · ผ่าน 2/);

    // ดึงรายการ <li> ใน .grade-list มาตรวจลำดับ
    const listMatch = h.root.innerHTML.match(/<ul class="grade-list">([\s\S]*?)<\/ul>/);
    assert.ok(listMatch, 'ต้องมี .grade-list');
    const tags = [...listMatch[1].matchAll(/\[(แก้|รอ|ผ่าน)\]\s*([^<]+)/g)].map((m) => `${m[1]}:${m[2].trim()}`);
    assert.deepEqual(tags, [
        'แก้:3. ข้อแก้แรก',
        'แก้:5. ข้อแก้สอง',
        'รอ:2. ข้อรอแรก',
        'รอ:6. ข้อรอสอง',
        'ผ่าน:1. ข้อผ่านแรก',
        'ผ่าน:4. ข้อผ่านสอง'
    ]);

    // ต้องไม่แก้ไขลำดับใน appState.gradeResult.checks ต้นฉบับ
    assert.deepEqual(h.sim.appState.gradeResult.checks.map((c) => c.label), origLabels);
});

test('G4-4: รัศมีวงไกด์/มิเตอร์ตามเกณฑ์บนแผงและตู้ และขั้วที่ซ้อนกันวาดวงมิเตอร์วงเดียว', () => {
    const h = makeHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.guideExpanded = true;
    h.sim.appState.guideStepIndex = 0;
    h.sim.appState.guideHintLevel = 3;
    h.sim.appState.meterMode = true;
    h.sim.appState.meterRedTerm = 'L';
    h.sim.appState.meterBlackTerm = 'F2_95';
    h.sim.renderApp();

    // แผงมาตรฐาน: guide ring และ meter ring ใช้ r="9"
    const guideRings = [...h.root.innerHTML.matchAll(/<circle[^>]*class="wb-pin-guide-ring"[^>]*>/g)].map((m) => m[0]);
    const meterRings = [...h.root.innerHTML.matchAll(/<circle[^>]*class="wb-pin-meter-ring[^"]*"[^>]*>/g)].map((m) => m[0]);
    assert.ok(guideRings.length > 0, 'ต้องมีวงไกด์บนขั้วที่ไม่ทับมิเตอร์ (เช่น F2_96)');
    assert.equal(meterRings.length, 2, 'ต้องมีวงมิเตอร์ 2 วง (R และ B)');
    for (const tag of guideRings) {
        assert.match(tag, /\br="9"/, `guide ring บนแผงต้องใช้ r="9": ${tag}`);
    }
    for (const tag of meterRings) {
        assert.match(tag, /\br="9"/, `meter ring บนแผงต้องใช้ r="9": ${tag}`);
    }

    // ขั้ว L มีทั้งไกด์และมิเตอร์ -> ต้องวาดวงมิเตอร์วงเดียว ไม่มี wb-pin-guide-ring ใน <g data-term="L">
    const termLMatch = h.root.innerHTML.match(/<g class="wb-term" data-term="L"[\s\S]*?<\/g><g class="wb-term"/);
    assert.ok(termLMatch, 'ต้องพบกลุ่มขั้ว L');
    assert.match(termLMatch[0], /wb-pin-meter-ring/);
    assert.doesNotMatch(termLMatch[0], /wb-pin-guide-ring/);

    // มุมมองตู้: meter ring ใช้ r="8"
    h.sim.appState.boardStyle = 'cabinet';
    h.sim.renderApp();
    const cabMeterRings = [...h.root.innerHTML.matchAll(/<circle[^>]*class="wb-pin-meter-ring[^"]*"[^>]*>/g)].map((m) => m[0]);
    assert.equal(cabMeterRings.length, 2);
    for (const tag of cabMeterRings) {
        assert.match(tag, /\br="8"/, `meter ring บนตู้ต้องใช้ r="8": ${tag}`);
    }
});

test('G5-5: measureTwoPointVoltage (ใช้ buildAdjacency) อ่าน 220, 0, FLOATING, UNDETERMINED และกรณี fault ถูกต้อง', () => {
    const { sim } = makeHarness();
    const dol = plain(sim.getLessonById('dol'));
    const wires = dol.solutionWires.map((w) => ({ ...w }));

    const sIdle = sim.solveCircuit(dol, wires, { powerOn: true }, {});
    assert.equal(sim.measureTwoPointVoltage(dol, wires, { powerOn: true }, sIdle, 'S2_3', 'S2_4').voltage, 220);
    assert.equal(sim.measureTwoPointVoltage(dol, wires, { powerOn: true }, sIdle, 'S1_1', 'S1_2').voltage, 0);
    assert.equal(sim.measureTwoPointVoltage(dol, [], { powerOn: true }, sim.solveCircuit(dol, [], { powerOn: true }, {}), 'S2_3', 'N').status, 'FLOATING');

    const seriesLesson = {
        id: 'series_g5',
        contacts: [],
        coils: [{ id: 'C1', a1: 'L', a2: 'MID' }, { id: 'C2', a1: 'MID', a2: 'N' }],
        lamps: []
    };
    const sSeries = sim.solveCircuit(seriesLesson, [], { powerOn: true }, {});
    assert.equal(sim.measureTwoPointVoltage(seriesLesson, [], { powerOn: true }, sSeries, 'MID', 'N').status, 'UNDETERMINED');

    const f2Fault = sim.getFaultById(dol, 'dol_f2_nc_open');
    const sF2 = sim.solveCircuit(dol, wires, { powerOn: true, startPressed: true }, {}, null, f2Fault);
    assert.equal(sim.measureTwoPointVoltage(dol, wires, { powerOn: true, startPressed: true }, sF2, 'F2_95', 'F2_96', { fault: f2Fault }).voltage, 220);

    const noA2N = wires.filter((w) => !((w.from === 'K1_A2' && w.to === 'N') || (w.from === 'N' && w.to === 'K1_A2')));
    const coilFault = sim.getFaultById(dol, 'dol_k1_coil_open');
    const sCoil = sim.solveCircuit(dol, noA2N, { powerOn: true, startPressed: true }, {}, null, coilFault);
    assert.equal(sim.measureTwoPointVoltage(dol, noA2N, { powerOn: true, startPressed: true }, sCoil, 'K1_A2', 'N', { fault: coilFault }).status, 'FLOATING');
});
