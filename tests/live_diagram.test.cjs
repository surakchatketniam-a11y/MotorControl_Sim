const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadSim } = require('./load.cjs');

const STATIC_SLD_SHA256_1B2DA5B = {
    dol: '8c2576f74621e9f125161b53cfa9a82d9a46ed80cf84a8d58dccba4899feb57e',
    fwd_rev: 'b9283b8a4be29eba0cfa38217403bcf46dd8c3bfdbee13a303a0b7d35895b6fb',
    star_delta: 'f192f3bde3b4bbce9e71ac2a7a104e896a1abe9346365adb84a978e001f5dfbb',
    water_pump: '1bc68ce8f8212455362017bec410b6bd6ad5b1b831e4e431fe3060ad9b946ac6',
    jogging: '4948422d93f652470be3ae9dc9228c2d5cc8e729f138cafd0688e7f4696b418b',
    sequential: '0a7cddc809cf4e71c9ea4e17e9170a273cce588960b3ba37f42077df6745d972',
    two_station: '4873ccad66fa6736fedc3e8aae65203e0545a327a59a53a1169f01fe9523f08b',
    limit_switch: '3e89b3f75cf9bc50d7cf85b3818d892152c52e8e76b7be2345fb653d1ce159ec',
    manual_sequential: 'ace613066d2e409d3637598df12e2f81932605b2af75435b6f5f4ba81ea256f9',
    air_compressor: 'f8c44ef0cf1338fd4de6879fea2fc0e3ea7e74bbcd8101af769303982a0857f0',
    seq_stop: 'a9b9cbcedd5cea0c63765a93b808870911db2a4084408bb83b1c98748599874e',
    auto_cyclic: '3e11eef87e9342853a72d8bec670d460cbdfd672ff7b374b987bcd7a9e73548d',
    duty_standby: 'e003e19930b8048fc92a8b4ad03dd74334e95324f83e09777c99ab15f0f03032',
    fwd_rev_pb: '6392de56b31ca07bd7007958f802c985d598aabff11616adad4408e65efc3aec',
    dc_brake: '72b8d30a46663c7134a01ad5c683a446cbc267257544e738a63f53f3daeaeee9',
    fwd_rev_sd: 'd7d0d187090d18a926391cbf702c6befcadfe31ef4a10674ea60939adc6a939d',
    __dolDirect: '8c2576f74621e9f125161b53cfa9a82d9a46ed80cf84a8d58dccba4899feb57e'
};

function sha256(str) {
    return crypto.createHash('sha256').update(String(str)).digest('hex');
}

function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

function getSldState(html, id) {
    const re = new RegExp(`data-sld-id="${id}"[^>]*data-sld-state="([^"]+)"`);
    const m = html.match(re);
    return m ? m[1] : null;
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

test('E-01 & E-13 & E-R03: เรียก renderSingleLineDiagramSvg(lesson) แบบไม่ส่ง live ต้องได้ SHA-256 ตรงกับ 1b2da5b ครบ 16 บทโดยไม่พึ่ง git', () => {
    const sim = loadSim();
    const lessons = plain(sim.LESSONS);
    assert.equal(lessons.length, 16);

    for (const lesson of lessons) {
        const expectedHash = STATIC_SLD_SHA256_1B2DA5B[lesson.id];
        assert.ok(expectedHash, `ต้องมี SHA-256 อ้างอิงของบท ${lesson.id}`);
        const actual = sim.renderSingleLineDiagramSvg(lesson);
        assert.equal(sha256(actual), expectedHash, `SVG บท ${lesson.id} แบบไม่ส่ง live ต้องตรงกับ 1b2da5b ทุกตัวอักษร`);
        // E-13: อีก 15 บทที่ไม่ใช่ DOL แม้ส่ง live ก็ต้องยังได้ภาพนิ่งเหมือนเดิม
        if (lesson.id !== 'dol') {
            const withLive = sim.renderSingleLineDiagramSvg(lesson, { sim: { powerOn: true, coils: { K1: true }, lamps: { H1: true } } });
            assert.equal(sha256(withLive), expectedHash, `บท ${lesson.id} ต้องยังแสดงภาพนิ่งแม้ส่ง live`);
        }
    }
    assert.equal(sha256(sim.renderDolDiagram()), STATIC_SLD_SHA256_1B2DA5B.__dolDirect);
});

test('E-02 & E-03 & E-04 & E-05 & E-06: สถานะสดของ K1, H1-H3 และหน้าสัมผัสทั้ง 6 ตัวบนแบบวงจร DOL', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));

    const scenarios = [
        { name: 'ปิดไฟ', inp: { powerOn: false }, prevCoils: {}, expect: { K1: 'OFF', H1: 'OFF', H2: 'OFF', H3: 'OFF', c_F2: 'CLOSED', c_F2_NO: 'OPEN', c_S1: 'CLOSED', c_S2: 'OPEN', c_K1_NO: 'OPEN', c_K1_NC: 'CLOSED' } },
        { name: 'เปิดไฟ', inp: { powerOn: true }, prevCoils: {}, expect: { K1: 'OFF', H1: 'OFF', H2: 'ON', H3: 'OFF', c_F2: 'CLOSED', c_F2_NO: 'OPEN', c_S1: 'CLOSED', c_S2: 'OPEN', c_K1_NO: 'OPEN', c_K1_NC: 'CLOSED' } },
        { name: 'กด START ค้าง', inp: { powerOn: true, startPressed: true }, prevCoils: {}, expect: { K1: 'ON', H1: 'ON', H2: 'OFF', H3: 'OFF', c_F2: 'CLOSED', c_F2_NO: 'OPEN', c_S1: 'CLOSED', c_S2: 'CLOSED', c_K1_NO: 'CLOSED', c_K1_NC: 'OPEN' } },
        { name: 'ปล่อย START (Self-Hold)', inp: { powerOn: true, startPressed: false }, prevCoils: { K1: true }, expect: { K1: 'ON', H1: 'ON', H2: 'OFF', H3: 'OFF', c_F2: 'CLOSED', c_F2_NO: 'OPEN', c_S1: 'CLOSED', c_S2: 'OPEN', c_K1_NO: 'CLOSED', c_K1_NC: 'OPEN' } },
        { name: 'กด STOP', inp: { powerOn: true, stopPressed: true }, prevCoils: { K1: true }, expect: { K1: 'OFF', H1: 'OFF', H2: 'ON', H3: 'OFF', c_F2: 'CLOSED', c_F2_NO: 'OPEN', c_S1: 'OPEN', c_S2: 'OPEN', c_K1_NO: 'OPEN', c_K1_NC: 'CLOSED' } },
        { name: 'OVERLOAD ทริป', inp: { powerOn: true, overloadTripped: true }, prevCoils: { K1: true }, expect: { K1: 'OFF', H1: 'OFF', H2: 'OFF', H3: 'ON', c_F2: 'OPEN', c_F2_NO: 'CLOSED', c_S1: 'CLOSED', c_S2: 'OPEN', c_K1_NO: 'OPEN', c_K1_NC: 'CLOSED' } }
    ];

    for (const sc of scenarios) {
        const solved = plain(sim.solveCircuit(dol, dol.solutionWires, sc.inp, sc.prevCoils));
        const contactStates = plain(sim.getContactStates(dol, sc.inp, solved.coils));
        const svg = sim.renderSingleLineDiagramSvg(dol, { sim: solved, contacts: contactStates, boardStyle: 'schematic' });

        for (const [id, expectedState] of Object.entries(sc.expect)) {
            assert.equal(getSldState(svg, id), expectedState, `[${sc.name}] ${id} ต้องเป็น ${expectedState}`);
        }
        // E-06: ยังคงมีป้าย NO/NC และข้อความ OPEN/CLOSED/ON/OFF
        assert.match(svg, /95-96 NC/);
        assert.match(svg, /97-98 NO/);
        assert.match(svg, /13-14 NO/);
        assert.match(svg, /21-22 NC/);
    }
});

test('E-07: โหมดซ่อมบำรุง แบบวงจรต้องไม่เปิดเผยจุดเสีย (ใช้ตำแหน่งคำสั่งเหมือนแผง)', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.click({ 'data-lab-mode': 'troubleshoot' });
    h.click({ 'data-toggle-power': '1' });
    h.click({ 'data-toggle-diagram': '1' });

    // แม้มี fault (เช่น dol_f2_nc_open) แบบวงจรอ้างอิงต้องแสดง c_F2 เป็น CLOSED ตามคำสั่งปกติ (ไม่เปิดเผยจุดเสีย)
    assert.equal(getSldState(h.root.innerHTML, 'c_F2'), 'CLOSED');
    assert.equal(getSldState(h.root.innerHTML, 'c_S1'), 'CLOSED');
});

test('E-08: เมื่อ Breaker Trip แบบวงจรแสดงสถานะหลังตัดไฟ และเหตุ Trip ยังแสดงชัดเจน', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.wiresByLesson.dol = [
        { from: 'L', to: 'S2_3', color: 'live' },
        { from: 'S2_4', to: 'N', color: 'neutral' }
    ];
    h.click({ 'data-toggle-power': '1' });
    h.click({ 'data-ctrl': 'start' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(h.sim.appState.breakerTrip.reason, 'CONTROL_SHORT');

    h.click({ 'data-toggle-diagram': '1' });
    assert.match(h.root.innerHTML, /data-breaker-trip-notice="CONTROL_SHORT"/);
    assert.equal(getSldState(h.root.innerHTML, 'K1'), 'OFF');
    assert.equal(getSldState(h.root.innerHTML, 'H1'), 'OFF');
    assert.equal(getSldState(h.root.innerHTML, 'H2'), 'OFF');
    assert.equal(getSldState(h.root.innerHTML, 'H3'), 'OFF');
});

test('E-09: แยกคอยล์กับมอเตอร์ — ขาดเฟสในโหมดตู้ต้องไม่แสดงว่ามอเตอร์เดินปกติ, แผงมาตรฐานเป็นสัญลักษณ์นิ่ง', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const solvedRun = plain(sim.solveCircuit(dol, dol.solutionWires, { powerOn: true, startPressed: true }, {}));
    const contacts = plain(sim.getContactStates(dol, { powerOn: true, startPressed: true }, solvedRun.coils));

    // แผงมาตรฐาน -> ไม่มี data-sld-id="MOTOR" แบบสถานะวิ่ง (เป็นสัญลักษณ์นิ่ง)
    const svgSch = sim.renderSingleLineDiagramSvg(dol, { sim: solvedRun, contacts, boardStyle: 'schematic' });
    assert.equal(getSldState(svgSch, 'K1'), 'ON');
    assert.equal(getSldState(svgSch, 'MOTOR'), null);

    // โหมดตู้ + กำลังครบ 3 เฟส -> RUNNING
    const pSch = plain(sim.getPowerSchemaForLesson(dol));
    const pFull = plain(sim.solvePowerCircuit(dol, pSch.solutionPowerWires, solvedRun.coils, true));
    const svgCabFull = sim.renderSingleLineDiagramSvg(dol, { sim: solvedRun, contacts, powerSim: pFull, boardStyle: 'cabinet' });
    assert.equal(getSldState(svgCabFull, 'K1_POWER'), 'CLOSED');
    assert.equal(getSldState(svgCabFull, 'MOTOR'), 'RUNNING');

    // โหมดตู้ + ขาด 1 เฟส -> PHASE LOSS (ห้ามแสดง RUNNING!)
    const missingPhase = pSch.solutionPowerWires.filter((w) => w.phase !== 'L3');
    const pLoss = plain(sim.solvePowerCircuit(dol, missingPhase, solvedRun.coils, true));
    assert.equal(pLoss.powerState, 'PHASE_LOSS');
    const svgCabLoss = sim.renderSingleLineDiagramSvg(dol, { sim: solvedRun, contacts, powerSim: pLoss, boardStyle: 'cabinet' });
    assert.equal(getSldState(svgCabLoss, 'K1'), 'ON');
    assert.equal(getSldState(svgCabLoss, 'MOTOR'), 'PHASE LOSS');
});

test('E-10 & E-11: ปุ่ม # บนแบบวงจร DOL ดึงเลขจาก buildReferenceNetMap ไม่ hardcode และมีป้ายแบบอ้างอิง', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.click({ 'data-toggle-diagram': '1' });

    // E-11: ป้ายแบบอ้างอิง
    assert.match(h.root.innerHTML, /แบบอ้างอิง - ไม่ได้วาดจากสายที่ผู้เรียนต่อ/);

    // ค่าเริ่มต้นปิดเลขสาย
    assert.doesNotMatch(h.root.innerHTML, /data-sld-net=/);

    // เปิด # บนแบบวงจร DOL
    h.click({ 'data-toggle-net-numbers': '1' });
    assert.match(h.root.innerHTML, /data-sld-net="1"/);
    assert.match(h.root.innerHTML, /data-sld-net="2"/);
    assert.match(h.root.innerHTML, /data-sld-net="3"/);
    assert.match(h.root.innerHTML, /data-sld-net="4"/);
    assert.match(h.root.innerHTML, /data-sld-net="5"/);
    assert.match(h.root.innerHTML, /data-sld-net="6"/);
    assert.match(h.root.innerHTML, /data-sld-net="N"/);

    // ยืนยันว่ามาจาก netMap ที่ส่งเข้าจริง (ไม่ hardcode)
    const dol = plain(h.sim.getLessonById('dol'));
    const customMap = { L: 'A', F2_97: 'A', F2_96: 'B', S1_2: 'C', S2_4: 'D', K1_22: 'E', F2_98: 'F', N: 'Z' };
    const customSvg = h.sim.renderSingleLineDiagramSvg(dol, { sim: { coils: {}, lamps: {} }, contacts: {}, showNetNumbers: true, netMap: customMap });
    assert.match(customSvg, /data-sld-net="A"/);
    assert.match(customSvg, /data-sld-net="Z"/);
});

test('E-12: ใน DOL มุมมองแบบวงจรและมุมมองตู้ซ่อนปุ่มและกล่องคำใบ้เดิม แต่มุมมองตู้มีปุ่มกลับแผงมาตรฐานและบทอื่นคงเดิม', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.click({ 'data-toggle-diagram': '1' });
    assert.doesNotMatch(h.root.innerHTML, /data-action="hint"/);
    assert.doesNotMatch(h.root.innerHTML, /class="hint-box"/);

    // กลับไปแผงแล้วเข้าโหมดตู้ -> ซ่อนคำใบ้เดิมและมีข้อความ/ปุ่มกลับแผงมาตรฐาน (G2)
    h.click({ 'data-toggle-diagram': '1' });
    h.click({ 'data-board-style': 'cabinet' });
    assert.doesNotMatch(h.root.innerHTML, /data-action="hint"/);
    assert.doesNotMatch(h.root.innerHTML, /class="hint-box"/);
    assert.match(h.root.innerHTML, /class="cabinet-guide-note"/);
    assert.match(h.root.innerHTML, /data-board-style="schematic"[^>]*>ไปแผงมาตรฐาน<\/button>/);

    // บทอื่น (fwd_rev) ในมุมมองแบบวงจร -> คำใบ้เดิมยังคงอยู่
    h.changeLesson('fwd_rev');
    h.click({ 'data-toggle-diagram': '1' });
    assert.match(h.root.innerHTML, /data-action="hint"/);
    assert.match(h.root.innerHTML, /class="hint-box"/);
});

test('E-R01: MCCB Q1 บนแบบ DOL แบบ live ต้องแสดง OPEN/CLOSED ตาม sim.powerOn ทั้งปิดไฟ เปิดไฟ มอเตอร์เดิน และหลัง Trip', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));

    // ปิดไฟ -> Q1 OPEN (โหมดแผงมาตรฐาน และมอเตอร์เป็นสัญลักษณ์นิ่ง)
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(getSldState(h.root.innerHTML, 'Q1'), 'OPEN');
    assert.equal(getSldState(h.root.innerHTML, 'MOTOR'), null);

    // เปิดไฟ -> Q1 CLOSED
    h.click({ 'data-toggle-power': '1' });
    assert.equal(getSldState(h.root.innerHTML, 'Q1'), 'CLOSED');

    // มอเตอร์เดิน -> Q1 CLOSED, K1 ON
    h.click({ 'data-ctrl': 'start' });
    assert.equal(getSldState(h.root.innerHTML, 'Q1'), 'CLOSED');
    assert.equal(getSldState(h.root.innerHTML, 'K1'), 'ON');

    // โหมดตู้ -> Q1 CLOSED และ MOTOR มี live state
    h.sim.appState.boardStyle = 'cabinet';
    h.sim.appState.powerWiresByLesson.dol = plain(h.sim.getPowerSchemaForLesson(dol)).solutionPowerWires;
    h.sim.renderApp();
    assert.equal(getSldState(h.root.innerHTML, 'Q1'), 'CLOSED');
    assert.equal(getSldState(h.root.innerHTML, 'MOTOR'), 'RUNNING');

    // หลัง Trip -> Q1 OPEN
    h.sim.appState.wiresByLesson.dol = [{ from: 'L', to: 'S2_3', color: 'live' }, { from: 'S2_4', to: 'N', color: 'neutral' }];
    h.click({ 'data-ctrl': 'start' });
    assert.equal(h.sim.appState.powerOn, false);
    assert.equal(getSldState(h.root.innerHTML, 'Q1'), 'OPEN');
});

test('E-N01: ช่วงห้องเครื่องมือก่อนอนุมัติใบเบิก แบบ DOL ต้องแสดงคำแนะนำการวิเคราะห์อุปกรณ์ก่อนเบิกพร้อมป้ายแบบอ้างอิง', () => {
    const h = makeUiHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.labMode = 'assembly';
    h.sim.appState.requisitionApprovedByLesson.dol = false;
    h.click({ 'data-toggle-diagram': '1' });
    assert.match(h.root.innerHTML, /ใช้วิเคราะห์ชนิดและจำนวนอุปกรณ์ทั้งหมดในวงจรก่อนเบิกจากห้องเครื่องมือ/);
    assert.match(h.root.innerHTML, /แบบอ้างอิง - ไม่ได้วาดจากสายที่ผู้เรียนต่อ/);
});
