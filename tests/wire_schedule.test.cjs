const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.cjs');

function plain(value) {
    return JSON.parse(JSON.stringify(value));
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

    function keyDown(key) {
        let prevented = false;
        sim.onDocKeyDown({
            key,
            ctrlKey: false,
            metaKey: false,
            shiftKey: false,
            target: { tagName: 'BODY', matches() { return false; } },
            preventDefault() { prevented = true; }
        });
        return prevented;
    }

    function enterDol(options = {}) {
        sim.appState.teacherMode = Boolean(options.teacherMode);
        sim.switchLesson('dol');
        sim.renderApp();
    }

    return { sim, root, saved, click, keyDown, enterDol };
}

function extractButtonHtml(html, attrName, attrValue) {
    const needle = `${attrName}="${attrValue}"`;
    const idx = html.indexOf(needle);
    assert.ok(idx !== -1, `ไม่พบปุ่ม ${needle}`);
    const start = html.lastIndexOf('<button', idx);
    const end = html.indexOf('</button>', idx);
    assert.ok(start !== -1 && end !== -1, `อ่านแท็กปุ่ม ${needle} ไม่ได้`);
    return html.slice(start, end + '</button>'.length);
}

test('1. buildWireSchedule: ว่าง ครบ กลับทิศ via สายซ้ำ สายข้ามกลุ่ม บทที่ไม่มี wiringSteps และไม่แก้ข้อมูลต้นฉบับ', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const dolBefore = JSON.stringify(dol);

    // บทที่ไม่มี wiringSteps
    const fwdRev = plain(sim.getLessonById('fwd_rev'));
    assert.equal(sim.buildWireSchedule(fwdRev, []), null);

    // แผงว่าง 0/15
    const empty = plain(sim.buildWireSchedule(dol, []));
    assert.ok(empty);
    assert.equal(empty.total, 15);
    assert.equal(empty.completed, 0);
    assert.equal(empty.rows.length, 15);
    assert.equal(empty.extraWires.length, 0);
    assert.equal(empty.rows[0].no, 1);
    assert.equal(empty.rows[0].stepNo, 1);
    assert.equal(empty.rows[0].from, 'L');
    assert.equal(empty.rows[0].to, 'F2_95');
    assert.equal(empty.rows[0].kind, 'live');
    assert.equal(empty.rows[0].status, 'pending');
    assert.equal(empty.rows[0].wireIndex, -1);
    assert.equal(empty.rows[14].no, 15);
    assert.equal(empty.rows[14].kind, 'neutral');

    // สายเฉลยครบ 15/15 (direct ทุกแถว)
    const solCopy = plain(dol.solutionWires);
    const solBefore = JSON.stringify(solCopy);
    const full = plain(sim.buildWireSchedule(dol, solCopy));
    const evalFull = plain(sim.evaluateWiringSteps(dol, solCopy));
    assert.equal(full.completed, evalFull.completedConnections);
    assert.equal(full.completed, 15);
    assert.equal(full.extraWires.length, 0);
    for (const row of full.rows) {
        assert.equal(row.status, 'direct', `แถว ${row.no} ต้องเป็น direct`);
        assert.ok(row.wireIndex >= 0);
    }

    // กลับทิศ + สายซ้ำ + สาย via + สายข้ามกลุ่ม
    const mixedWires = [
        { from: 'F2_95', to: 'L', color: 'live' },      // 0: กลับทิศของแถว 1
        { from: 'L', to: 'F2_95', color: 'live' },      // 1: ซ้ำกับแถว 1 (ไม่นับเป็น extra)
        { from: 'H1_X2', to: 'N', color: 'neutral' },   // 2: direct ของแถว 15
        { from: 'H2_X2', to: 'N', color: 'neutral' },   // 3: ทำให้ N-H1_X2-H2_X2 อยู่กลุ่มเดียวกัน (extra)
        { from: 'H1_X2', to: 'H3_X2', color: 'neutral' }, // 4: ทำให้ H2_X2-H3_X2 เป็น via (extra)
        { from: 'L', to: 'N', color: 'live' }           // 5: สายข้ามกลุ่ม
    ];
    const mixedBefore = JSON.stringify(mixedWires);
    const mixed = plain(sim.buildWireSchedule(dol, mixedWires));
    const evalMixed = plain(sim.evaluateWiringSteps(dol, mixedWires));
    assert.equal(mixed.completed, evalMixed.completedConnections);

    const row1 = mixed.rows.find((r) => r.no === 1);
    assert.equal(row1.status, 'direct');
    assert.equal(row1.wireIndex, 0);

    const row13 = mixed.rows.find((r) => r.from === 'H1_X2' && r.to === 'H2_X2');
    assert.equal(row13.status, 'via');
    assert.equal(row13.wireIndex, -1);

    const row14 = mixed.rows.find((r) => r.from === 'H2_X2' && r.to === 'H3_X2');
    assert.equal(row14.status, 'via');
    assert.equal(row14.wireIndex, -1);

    assert.ok(!mixed.extraWires.some((e) => e.index === 1), 'สายซ้ำของแถวที่ต่อแล้วต้องไม่นับเป็นสายนอกตาราง');

    const crossExtra = mixed.extraWires.find((e) => e.index === 5);
    assert.ok(crossExtra);
    assert.equal(crossExtra.crossGroup, true);

    assert.equal(JSON.stringify(dol), dolBefore, 'ห้ามแก้ข้อมูล lesson');
    assert.equal(JSON.stringify(solCopy), solBefore, 'ห้ามแก้ข้อมูล solutionWires');
    assert.equal(JSON.stringify(mixedWires), mixedBefore, 'ห้ามแก้ข้อมูล wires');
});

test('2. การซ่อนและเปิดเผยปลายทาง รวมโหมดครู และไม่เปลี่ยน usedSolutionByLesson/passedLessons', () => {
    const h = makeUiHarness();
    h.enterDol({ teacherMode: false });

    h.click({ 'data-guide-view-toggle': '1' });
    assert.equal(h.sim.appState.guideView, 'wires');
    assert.ok(h.root.innerHTML.includes('data-wire-schedule="1"'));

    // แถวที่ 1 ยังไม่เปิดเผย ต้องไม่มี F2_95 หรือ F2 (95) ใน HTML ของแถว
    const row1Hidden = extractButtonHtml(h.root.innerHTML, 'data-wire-row', '1');
    assert.ok(!row1Hidden.includes('F2_95'), 'ห้ามหลุด F2_95 ในแถวที่ยังไม่เปิดเผย');
    assert.ok(!row1Hidden.includes('F2 (95)'), 'ห้ามหลุด F2 (95) ในแถวที่ยังไม่เปิดเผย');
    assert.ok(!row1Hidden.includes('#1'), 'ห้ามหลุดเลขกลุ่มในแถวที่ยังไม่เปิดเผย');
    assert.ok(row1Hidden.includes('?'));

    // โฟกัสแถว 1 แล้วกดดูปลายทาง
    const usedBefore = JSON.stringify(h.sim.appState.usedSolutionByLesson);
    const passedBefore = JSON.stringify(h.sim.appState.passedLessons);
    h.click({ 'data-wire-row': '1' });
    h.click({ 'data-wire-reveal': '1' });

    const row1Revealed = extractButtonHtml(h.root.innerHTML, 'data-wire-row', '1');
    assert.ok(row1Revealed.includes('F2 (95)'));
    assert.ok(row1Revealed.includes('#1'));
    assert.equal(JSON.stringify(h.sim.appState.usedSolutionByLesson), usedBefore);
    assert.equal(JSON.stringify(h.sim.appState.passedLessons), passedBefore);

    // โหมดครูเปิดเผยทุกแถวอัตโนมัติ
    h.enterDol({ teacherMode: true });
    h.click({ 'data-guide-view-toggle': '1' });
    const row2Teacher = extractButtonHtml(h.root.innerHTML, 'data-wire-row', '2');
    assert.ok(row2Teacher.includes('S1 (1)'));
});

test('3. โฟกัสไม่ตั้ง selectedWireIndex และ Delete ไม่ลบสาย', () => {
    const h = makeUiHarness();
    h.enterDol({ teacherMode: false });
    h.sim.setCurrentWires([{ from: 'L', to: 'F2_95', color: 'live' }]);
    h.sim.appState.selectedWireIndex = 0;

    h.click({ 'data-guide-view-toggle': '1' });
    h.click({ 'data-wire-row': '1' });

    assert.equal(h.sim.appState.wireFocusNo, 1);
    assert.equal(h.sim.appState.selectedWireIndex, null);

    h.keyDown('Delete');
    assert.equal(h.sim.currentWires().length, 1, 'กด Delete หลังโฟกัสตารางสายต้องไม่ลบสาย');
});

test('4. การจางและวงไกด์ครบทุกสถานะ รวมเปิดไฟ มิเตอร์ และไม่มี wireFocus ต้องเหมือนเดิมทุกตัวอักษร', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const offSim = sim.solveCircuit(dol, [], { powerOn: false }, {});
    const baseUi = { powerOn: false, labMode: 'preset', selectedTerminal: null, selectedWireIndex: null, meterActive: false };

    const svgNone = sim.renderWorkbenchSvg(dol, [], offSim, baseUi);
    const svgNull = sim.renderWorkbenchSvg(dol, [], offSim, Object.assign({}, baseUi, { wireFocus: null }));
    assert.equal(svgNull, svgNone, 'ไม่มี wireFocus ต้องได้ SVG เหมือนเดิมทุกตัวอักษร');

    // ยังไม่เปิดเผย: วงไกด์สีม่วงที่ต้นทางขั้วเดียว ห้ามจาง
    const svgHidden = sim.renderWorkbenchSvg(dol, [], offSim, Object.assign({}, baseUi, {
        wireFocus: { from: 'L', to: 'F2_95', status: 'pending', revealed: false, wireIndex: -1 }
    }));
    assert.equal((svgHidden.match(/wb-pin-guide-ring/g) || []).length, 1);
    assert.ok(!svgHidden.includes('is-focus-dimmed'));

    // เปิดเผยและ pending: วงไกด์สองขั้ว และจางส่วนอื่น
    const svgPendingRev = sim.renderWorkbenchSvg(dol, [{ from: 'H1_X2', to: 'N', color: 'neutral' }], offSim, Object.assign({}, baseUi, {
        wireFocus: { from: 'L', to: 'F2_95', status: 'pending', revealed: true, wireIndex: -1 }
    }));
    assert.equal((svgPendingRev.match(/wb-pin-guide-ring/g) || []).length, 2);
    assert.ok(svgPendingRev.includes('is-focus-dimmed'));

    // direct: เน้นสายเส้นนั้นด้วย is-traced จางส่วนอื่น ไม่ซ้อนวงไกด์บนวง trace
    const directWires = [{ from: 'L', to: 'F2_95', color: 'live' }, { from: 'H1_X2', to: 'N', color: 'neutral' }];
    const svgDirect = sim.renderWorkbenchSvg(dol, directWires, offSim, Object.assign({}, baseUi, {
        wireFocus: { from: 'L', to: 'F2_95', status: 'direct', revealed: true, wireIndex: 0 }
    }));
    assert.ok(svgDirect.includes('is-traced'));
    assert.ok(svgDirect.includes('is-focus-dimmed'));
    assert.equal((svgDirect.match(/wb-pin-guide-ring/g) || []).length, 0);

    // via: วงไกด์สองขั้ว ไม่จางส่วนอื่น
    const svgVia = sim.renderWorkbenchSvg(dol, directWires, offSim, Object.assign({}, baseUi, {
        wireFocus: { from: 'H1_X2', to: 'H2_X2', status: 'via', revealed: true, wireIndex: -1 }
    }));
    assert.equal((svgVia.match(/wb-pin-guide-ring/g) || []).length, 2);
    assert.ok(!svgVia.includes('is-focus-dimmed'));

    // เปิดไฟ: ไม่จาง
    const onSim = sim.solveCircuit(dol, [], { powerOn: true }, {});
    const svgPowerOn = sim.renderWorkbenchSvg(dol, [], onSim, Object.assign({}, baseUi, {
        powerOn: true,
        wireFocus: { from: 'L', to: 'F2_95', status: 'pending', revealed: true, wireIndex: -1 }
    }));
    assert.ok(!svgPowerOn.includes('is-focus-dimmed'));

    // เปิดมิเตอร์: ไม่จาง
    const svgMeter = sim.renderWorkbenchSvg(dol, [], offSim, Object.assign({}, baseUi, {
        meterActive: true,
        wireFocus: { from: 'L', to: 'F2_95', status: 'pending', revealed: true, wireIndex: -1 }
    }));
    assert.ok(!svgMeter.includes('is-focus-dimmed'));
});

test('5. ปุ่มถัดไปวนรอบ เลขขั้นย้ายโฟกัสถูกแถว และต่อสายสำเร็จคงโฟกัสเดิม', () => {
    const h = makeUiHarness();
    h.enterDol({ teacherMode: false });
    h.click({ 'data-guide-view-toggle': '1' });

    // เริ่มที่แถว 14 (pending) กดถัดไป -> 15 -> วนกลับ 1
    h.click({ 'data-wire-row': '14' });
    h.click({ 'data-wire-next': '1' });
    assert.equal(h.sim.appState.wireFocusNo, 15);
    h.click({ 'data-wire-next': '1' });
    assert.equal(h.sim.appState.wireFocusNo, 1);

    // กดเลขขั้นที่ 3 (index 2) -> โฟกัสแถว pending แรกของขั้นที่ 3 (แถว 5)
    h.click({ 'data-guide-step': '2' });
    assert.equal(h.sim.appState.wireFocusNo, 5);
    assert.equal(h.sim.appState.guideStepIndex, 2);

    // ต่อสายแถวที่ 5 สำเร็จ -> คงโฟกัสที่แถว 5
    h.click({ 'data-term': 'S2_3' });
    h.click({ 'data-term': 'K1_13' });
    assert.equal(h.sim.appState.wireFocusNo, 5);

    // กดเลขขั้นที่ 3 อีกครั้ง -> แถว 5 ต่อแล้ว จึงย้ายไปแถว 6
    h.click({ 'data-guide-step': '2' });
    assert.equal(h.sim.appState.wireFocusNo, 6);
});

test('6. ไม่แสดงในตู้ ซ่อมบำรุง ห้องเครื่องมือ และบทอื่น', () => {
    const h = makeUiHarness();
    h.enterDol({ teacherMode: true });

    // ตู้
    h.sim.appState.boardStyle = 'cabinet';
    h.sim.renderApp();
    assert.ok(!h.root.innerHTML.includes('data-guide-view-toggle'));
    assert.ok(!h.root.innerHTML.includes('data-wire-schedule'));

    // ซ่อมบำรุง
    h.sim.appState.boardStyle = 'schematic';
    h.sim.setLabMode('troubleshoot');
    h.sim.renderApp();
    assert.ok(!h.root.innerHTML.includes('data-guide-view-toggle'));
    assert.ok(!h.root.innerHTML.includes('data-wire-schedule'));

    // ห้องเครื่องมือก่อนอนุมัติ
    h.sim.setLabMode('assembly');
    h.sim.appState.requisitionApprovedByLesson.dol = false;
    h.sim.renderApp();
    assert.ok(!h.root.innerHTML.includes('data-guide-view-toggle'));
    assert.ok(!h.root.innerHTML.includes('data-wire-schedule'));

    // บทอื่น
    h.sim.setLabMode('preset');
    h.sim.switchLesson('fwd_rev');
    h.sim.renderApp();
    assert.ok(!h.root.innerHTML.includes('data-guide-view-toggle'));
    assert.ok(!h.root.innerHTML.includes('data-wire-schedule'));
});

test('7. เปลี่ยนบท เปลี่ยนโหมด reopenToolRoom และ resetProgressState ล้างโฟกัสและการเปิดเผย', () => {
    const h = makeUiHarness();
    h.enterDol({ teacherMode: false });
    h.click({ 'data-guide-view-toggle': '1' });
    h.click({ 'data-wire-row': '1' });
    h.click({ 'data-wire-reveal': '1' });
    assert.equal(h.sim.appState.guideView, 'wires');
    assert.equal(h.sim.appState.wireFocusNo, 1);
    assert.equal(h.sim.appState.wireRevealed[1], true);

    h.sim.setLabMode('assembly');
    assert.equal(h.sim.appState.wireFocusNo, null);
    assert.deepEqual(plain(h.sim.appState.wireRevealed), {});

    h.sim.appState.wireFocusNo = 2;
    h.sim.appState.wireRevealed = { 2: true };
    h.sim.reopenToolRoom();
    assert.equal(h.sim.appState.wireFocusNo, null);
    assert.deepEqual(plain(h.sim.appState.wireRevealed), {});

    h.sim.appState.wireFocusNo = 3;
    h.sim.appState.wireRevealed = { 3: true };
    h.sim.resetProgressState();
    assert.equal(h.sim.appState.wireFocusNo, null);
    assert.deepEqual(plain(h.sim.appState.wireRevealed), {});

    h.sim.appState.guideView = 'wires';
    h.sim.appState.wireFocusNo = 4;
    h.sim.appState.wireRevealed = { 4: true };
    h.sim.switchLesson('dol');
    assert.equal(h.sim.appState.guideView, 'steps');
    assert.equal(h.sim.appState.wireFocusNo, null);
    assert.deepEqual(plain(h.sim.appState.wireRevealed), {});
});

test('8. สถานะใหม่ไม่ถูกบันทึกลง localStorage และไฟล์ส่งออก', () => {
    const h = makeUiHarness();
    h.enterDol({ teacherMode: false });
    h.click({ 'data-guide-view-toggle': '1' });
    h.click({ 'data-wire-row': '1' });
    h.click({ 'data-wire-reveal': '1' });
    h.sim.savePersistedState();

    const persisted = JSON.parse(h.sim.serializePersistedState());
    assert.equal('guideView' in persisted, false);
    assert.equal('wireFocusNo' in persisted, false);
    assert.equal('wireRevealed' in persisted, false);

    const exported = h.sim.buildProgressExport(persisted, '2026-12-28T00:00:00.000Z');
    const expStr = JSON.stringify(exported);
    assert.ok(!expStr.includes('guideView'));
    assert.ok(!expStr.includes('wireFocusNo'));
    assert.ok(!expStr.includes('wireRevealed'));
});

test('9. I-R03/I-R04: สายจางชั้นเดียว และเปิดไฟ มิเตอร์ หรือเลือกสายอื่น ต้องใช้วงไกด์แทนการเน้นสาย', () => {
    const sim = loadSim();
    const dol = plain(sim.getLessonById('dol'));
    const wires = plain(dol.solutionWires);
    const focus = { from: 'L', to: 'F2_95', status: 'direct', revealed: true, wireIndex: 0 };
    assert.deepEqual([wires[0].from, wires[0].to], ['L', 'F2_95']);
    const count = (svg, re) => (svg.match(re) || []).length;
    const ringRe = /wb-pin-guide-ring/g;
    const tracedRe = /class="wb-wire [^"]*is-traced/g;
    const flowRe = /class="wb-wire-flow"/g;
    const baseUi = { labMode: 'preset', selectedTerminal: null, selectedWireIndex: null, meterActive: false };
    const offSim = sim.solveCircuit(dol, wires, { powerOn: false }, {});

    // ปิดไฟ: เน้นสายที่โฟกัส และสายอื่นจางที่กลุ่มเพียงชั้นเดียว
    const off = sim.renderWorkbenchSvg(dol, wires, offSim, Object.assign({}, baseUi, { wireFocus: focus }));
    assert.equal(count(off, tracedRe), 1);
    assert.equal(count(off, ringRe), 0);
    assert.equal(count(off, /class="wb-wire-group[^"]*is-focus-dimmed/g), wires.length - 1);
    assert.equal(count(off, /class="wb-wire [^"]*is-focus-dimmed/g), 0, 'ห้ามจางซ้อนที่เส้นสาย');

    // เปิดไฟพร้อมทิศทางกระแส: ลูกศรต้องครบเท่ากับตอนไม่มีโฟกัส
    const onSim = sim.solveCircuit(dol, wires, { powerOn: true }, {});
    const flowUi = Object.assign({}, baseUi, {
        showCurrentFlow: true,
        currentFlow: { wireFlows: wires.map(() => ({ active: true, direction: 1 })), contactFlows: [], waitingNodes: [] }
    });
    const onNone = sim.renderWorkbenchSvg(dol, wires, onSim, flowUi);
    const onFocus = sim.renderWorkbenchSvg(dol, wires, onSim, Object.assign({}, flowUi, { wireFocus: focus }));
    assert.ok(count(onNone, flowRe) > 0);
    assert.equal(count(onFocus, flowRe), count(onNone, flowRe));
    assert.equal(count(onFocus, tracedRe), 0);
    assert.equal(count(onFocus, ringRe), 2);

    // มิเตอร์
    const meter = sim.renderWorkbenchSvg(dol, wires, offSim, Object.assign({}, baseUi, { meterActive: true, wireFocus: focus }));
    assert.equal(count(meter, tracedRe), 0);
    assert.equal(count(meter, ringRe), 2);

    // เลือกสายอื่นที่ไม่ใช้ขั้วร่วมกัน: เน้นเฉพาะสายที่เลือก และยังเห็นวงไกด์ของแถวที่โฟกัส
    const other = wires.findIndex((w) => ![w.from, w.to].some((t) => t === 'L' || t === 'F2_95'));
    const selected = sim.renderWorkbenchSvg(dol, wires, offSim, Object.assign({}, baseUi, { selectedWireIndex: other, wireFocus: focus }));
    assert.equal(count(selected, tracedRe), 1);
    assert.equal(count(selected, ringRe), 2);
    assert.ok(!selected.includes('is-focus-dimmed'));
});

test('10. I-R01: renderApp คืนตำแหน่งเลื่อน และเลื่อนตามตำแหน่งแถวเทียบกับรายการ', () => {
    const h = makeUiHarness();
    h.enterDol();
    h.sim.appState.guideView = 'wires';
    h.sim.appState.wireFocusNo = 1;
    // รายการสูง 100px อยู่ที่ y=500 ของหน้า ส่วน rowTop คือตำแหน่งแถวภายในรายการ
    function scrollAfterRender(startScroll, rowTop) {
        const list = {
            scrollTop: startScroll,
            clientTop: 1,
            clientHeight: 100,
            getBoundingClientRect: () => ({ top: 500 }),
            querySelector: () => ({
                offsetTop: 501 + rowTop,
                offsetHeight: 20,
                getBoundingClientRect: () => ({ top: 501 + rowTop - list.scrollTop })
            })
        };
        h.root.querySelector = () => list;
        h.sim.renderApp();
        return list.scrollTop;
    }
    assert.equal(scrollAfterRender(0, 10), 0, 'แถวที่เห็นอยู่แล้วต้องไม่ทำให้รายการเลื่อน');
    assert.equal(scrollAfterRender(200, 230), 200, 'ต้องคงตำแหน่งเลื่อนเดิม');
    assert.equal(scrollAfterRender(0, 300), 220, 'แถวที่อยู่ใต้กรอบต้องเลื่อนลงพอดี');
    assert.equal(scrollAfterRender(200, 40), 40, 'แถวที่อยู่เหนือกรอบต้องเลื่อนขึ้นพอดี');
});

function wireStatusText(html) {
    const m = html.match(/wire-schedule-status"[^>]*>([^<]*)/);
    assert.ok(m, 'ไม่พบบรรทัดสถานะของตารางสาย');
    return m[1].replace(/&quot;/g, '"');
}

test('11. J-01/J-02: สายซ้ำจากข้อมูลที่โหลดไม่นับเป็นสายนอกตาราง แต่สายนอกตารางและสายข้ามกลุ่มยังเตือน', () => {
    const h = makeUiHarness();
    h.enterDol();
    const dol = h.sim.getLessonById('dol');
    const solution = plain(dol.solutionWires);
    const reversed = { from: solution[0].to, to: solution[0].from, color: solution[0].color };

    function loadWires(wires) {
        const data = JSON.parse(h.sim.serializePersistedState());
        data.wiresByLesson.dol = wires;
        assert.equal(h.sim.applyPersistedStateJson(JSON.stringify(data)), true);
        h.sim.appState.guideView = 'wires';
        h.sim.renderApp();
        return plain(h.sim.buildWireSchedule(dol, h.sim.currentWires()));
    }

    const dup = loadWires(solution.concat([reversed]));
    assert.equal(dup.completed, 15);
    assert.deepEqual(dup.extraWires, []);
    assert.equal(dup.rows[0].wireIndex, 0, 'ต้องชี้สายตรงเส้นแรก');
    assert.ok(!h.root.innerHTML.includes('สายอื่นที่อยู่นอกตาราง'));
    assert.equal(h.sim.currentWires().length, solution.length + 1, 'ห้ามลบสายของผู้เรียน');

    // สายลัดในกลุ่มเดียวกัน และสายข้ามกลุ่ม ยังนับและเตือนเหมือนเดิม
    const extra = loadWires(solution.concat([
        reversed,
        { from: 'H1_X2', to: 'H3_X2', color: 'neutral' },
        { from: 'L', to: 'N', color: 'live' }
    ]));
    assert.deepEqual(extra.extraWires.map((e) => [e.index, e.crossGroup]), [[16, false], [17, true]]);
    assert.ok(h.root.innerHTML.includes('สายอื่นที่อยู่นอกตาราง 2 เส้น'));
    assert.ok(h.root.innerHTML.includes('พบสายข้ามกลุ่มอ้างอิง 1 เส้น'));
});

test('12. J-03/J-04/J-05: แถวที่อุปกรณ์ยังไม่ติดตั้งบอกให้ติดตั้งก่อน และไม่ใบ้ปลายทาง', () => {
    const h = makeUiHarness();
    h.enterDol();
    h.sim.setLabMode('assembly');
    h.sim.appState.requisitionApprovedByLesson.dol = true;
    h.sim.appState.guideView = 'wires';

    const startText = 'แถว 4: เริ่มจากขั้ว S2 (4) (กด "ดูปลายทาง" หากต้องการคำใบ้)';
    const connectText = 'แถว 4: คลิกขั้ว S2 (4) แล้วต่อไปยัง K1 (A1)';
    const installStart = 'แถว 4: ติดตั้ง S2 ก่อน แล้วเริ่มจากขั้ว S2 (4)';
    const installConnect = (ids) => 'แถว 4: ติดตั้ง ' + ids + ' ก่อน แล้วต่อ S2 (4) → K1 (A1)';

    function statusFor(placed, options = {}) {
        h.sim.appState.teacherMode = Boolean(options.teacher);
        h.sim.setCurrentPlacedIds(placed);
        h.sim.appState.wireFocusNo = 4;
        h.sim.appState.wireRevealed = options.revealed ? { 4: true } : {};
        h.sim.renderApp();
        return wireStatusText(h.root.innerHTML);
    }

    // ยังไม่เปิดเผย: ตรวจเฉพาะต้นทาง และต้องไม่มีชื่ออุปกรณ์ปลายทาง
    const hidden = [
        [['PWR'], installStart],
        [['PWR', 'K1'], installStart],
        [['PWR', 'S2'], startText],
        [['PWR', 'S2', 'K1'], startText]
    ];
    for (const [placed, expected] of hidden) {
        const text = statusFor(placed);
        assert.equal(text, expected, 'ยังไม่เปิดเผย: ' + placed.join('+'));
        assert.ok(!text.includes('K1'), 'ห้ามใบ้ปลายทาง: ' + placed.join('+'));
    }

    // เปิดเผยแล้วหรือโหมดครู: ตรวจทั้งสองฝั่ง
    const shown = [
        [['PWR'], installConnect('S2 และ K1')],
        [['PWR', 'K1'], installConnect('S2')],
        [['PWR', 'S2'], installConnect('K1')],
        [['PWR', 'S2', 'K1'], connectText]
    ];
    for (const [placed, expected] of shown) {
        assert.equal(statusFor(placed, { revealed: true }), expected, 'เปิดเผยแล้ว: ' + placed.join('+'));
        assert.equal(statusFor(placed, { teacher: true }), expected, 'โหมดครู: ' + placed.join('+'));
    }

    // ติดตั้งผ่านหน้าจอแล้วข้อความเปลี่ยนทันที
    assert.equal(statusFor(['PWR', 'S2'], { revealed: true }), installConnect('K1'));
    h.click({ 'data-place-comp': 'K1' });
    assert.equal(wireStatusText(h.root.innerHTML), connectText);

    // โหมดอุปกรณ์พร้อมใช้ข้อความเดิมแม้ยังไม่ได้ติดตั้งในโหมดจัดแผงเอง
    h.sim.setCurrentPlacedIds(['PWR']);
    h.sim.setLabMode('preset');
    h.sim.appState.guideView = 'wires';
    h.sim.appState.wireFocusNo = 4;
    h.sim.renderApp();
    assert.equal(wireStatusText(h.root.innerHTML), startText);

    // ขั้วของอุปกรณ์เดียวกันไม่แสดงชื่อซ้ำ
    h.sim.setLabMode('assembly');
    h.sim.setCurrentPlacedIds(['PWR']);
    assert.deepEqual(plain(h.sim.getUnplacedCompIds(h.sim.getLessonById('dol'), ['S2_3', 'S2_4', 'L'])), ['S2']);
});
