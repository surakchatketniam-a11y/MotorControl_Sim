const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.cjs');

function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

function getSldState(html, id) {
    const re = new RegExp(`data-sld-id="${id}"[^>]*data-sld-state="([^"]+)"`);
    const m = html.match(re);
    return m ? m[1] : null;
}

function makeSplitHarness(initialMatches, hasMatchMedia = true) {
    const root = { innerHTML: '' };
    const saved = {};
    const listeners = [];
    let matches = Boolean(initialMatches);

    const mql = {
        get matches() { return matches; },
        addEventListener(type, fn) {
            if (type === 'change') listeners.push(fn);
        },
        removeEventListener(type, fn) {
            const idx = listeners.indexOf(fn);
            if (idx !== -1) listeners.splice(idx, 1);
        }
    };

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
    const fakeWindow = hasMatchMedia
        ? {
            addEventListener() {},
            matchMedia(q) {
                assert.equal(q, '(min-width: 1800px)');
                return mql;
            }
        }
        : { addEventListener() {} };

    const sim = loadSim({
        document: fakeDocument,
        localStorage: fakeStorage,
        window: fakeWindow,
        setTimeout: () => 1,
        clearTimeout: () => {}
    });

    function setWide(next) {
        matches = Boolean(next);
        for (const fn of listeners.slice()) fn({ matches });
    }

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

    function pressKey(key) {
        sim.onDocKeyDown({ key, target: { tagName: 'BODY' }, preventDefault() {} });
    }

    return { sim, root, saved, listeners, setWide, click, changeLesson, pressKey };
}

test('E2: getDiagramViewMode ครอบคลุมครบทุกเงื่อนไข และทำงานปลอดภัยเมื่อไม่มี window/matchMedia', () => {
    // ไม่มี matchMedia -> ถือว่าจอแคบ ('replace')
    const hNoMm = makeSplitHarness(true, false);
    hNoMm.sim.switchLesson('dol');
    assert.equal(hNoMm.sim.getDiagramViewMode(), 'none');
    hNoMm.click({ 'data-toggle-diagram': '1' });
    assert.equal(hNoMm.sim.getDiagramViewMode(), 'replace');
    assert.doesNotMatch(hNoMm.root.innerHTML, /data-split-view="1"/);

    // มี matchMedia: จอแคบ -> 'replace', จอกว้าง -> 'split'
    const h = makeSplitHarness(false, true);
    h.sim.switchLesson('dol');
    assert.equal(h.sim.getDiagramViewMode(), 'none');
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.getDiagramViewMode(), 'replace');

    h.setWide(true);
    assert.equal(h.sim.getDiagramViewMode(), 'split');
    assert.match(h.root.innerHTML, /data-split-view="1"/);
    assert.match(h.root.innerHTML, /is-split-view/);

    // เงื่อนไขยกเว้น: cabinet, troubleshoot, toolroom ก่อนอนุมัติ, และอีก 15 บท -> ต้องไม่เข้า 'split'
    h.sim.appState.boardStyle = 'cabinet';
    assert.equal(h.sim.getDiagramViewMode(), 'replace');
    h.sim.appState.boardStyle = 'schematic';

    h.sim.appState.labMode = 'troubleshoot';
    assert.equal(h.sim.getDiagramViewMode(), 'replace');

    h.sim.appState.labMode = 'assembly';
    h.sim.appState.requisitionApprovedByLesson.dol = false;
    assert.equal(h.sim.getDiagramViewMode(), 'replace');

    h.sim.appState.requisitionApprovedByLesson.dol = true;
    assert.equal(h.sim.getDiagramViewMode(), 'split');

    h.sim.appState.labMode = 'preset';
    const lessons = plain(h.sim.LESSONS);
    for (const les of lessons) {
        if (les.id === 'dol') continue;
        h.changeLesson(les.id);
        h.sim.appState.showDiagram = true;
        assert.equal(h.sim.getDiagramViewMode(), 'replace', `บท ${les.id} ต้องไม่เข้าโหมด split`);
    }
});

test('E-18: ข้ามจุดเปลี่ยน 1799/1800 ไปกลับแล้วลงทะเบียน listener ครั้งเดียว และสถานะทั้งหมดคงอยู่ (K1 ล็อกค้างไม่หลุด)', () => {
    const h = makeSplitHarness(false, true);
    h.sim.bindSplitMediaListener(); // เรียกซ้ำต้องไม่เพิ่ม listener ซ้อน
    assert.equal(h.listeners.length, 1, 'ต้องลงทะเบียน matchMedia listener ครั้งเดียวเท่านั้น');

    h.sim.switchLesson('dol');
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    h.click({ 'data-toggle-power': '1' });
    h.click({ 'data-ctrl': 'start' });
    // ปล่อยปุ่ม START ให้ K1 ล็อกค้าง
    h.sim.appState.startPressed = false;
    h.sim.appState.selectedTerminal = 'F2_95';
    h.sim.appState.selectedWireIndex = 0;
    h.sim.appState.guideStepIndex = 2;
    h.sim.appState.guideHintLevel = 3;
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.getDiagramViewMode(), 'replace');
    assert.equal(h.sim.appState.coils.K1, true);

    // ข้ามไป 1800px -> split
    h.setWide(true);
    assert.equal(h.sim.getDiagramViewMode(), 'split');
    assert.equal(h.sim.appState.wiresByLesson.dol.length, 15);
    assert.equal(h.sim.appState.selectedTerminal, 'F2_95');
    assert.equal(h.sim.appState.selectedWireIndex, 0);
    assert.equal(h.sim.appState.powerOn, true);
    assert.equal(h.sim.appState.coils.K1, true, 'K1 ที่ล็อกค้างต้องไม่หลุดเมื่อขยายข้าม 1800px');
    assert.equal(h.sim.appState.guideStepIndex, 2);
    assert.equal(h.sim.appState.guideHintLevel, 3);
    assert.equal(getSldState(h.root.innerHTML, 'K1'), 'ON');

    // ย่อกลับไป 1799px -> replace
    h.setWide(false);
    assert.equal(h.sim.getDiagramViewMode(), 'replace');
    assert.equal(h.sim.appState.coils.K1, true, 'K1 ที่ล็อกค้างต้องไม่หลุดเมื่อย่อข้าม 1799px');
    assert.equal(h.sim.appState.selectedTerminal, 'F2_95');
    assert.equal(h.sim.appState.selectedWireIndex, 0);
    assert.equal(h.sim.appState.guideStepIndex, 2);
    assert.equal(h.sim.appState.guideHintLevel, 3);
});

test('E-19 & E-20 & E-21: โหมดคู่เรียก solveCircuit ครั้งเดียวต่อ render, สถานะสองฝั่งตรงกัน, Trip ไม่ซ้ำสองฝั่ง, Esc ปิดแบบได้', () => {
    const h = makeSplitHarness(true, true);
    h.sim.switchLesson('dol');
    const dol = plain(h.sim.getLessonById('dol'));
    h.sim.appState.wiresByLesson.dol = dol.solutionWires.map((w) => ({ ...w }));
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.getDiagramViewMode(), 'split');

    // E-20: นับจำนวนครั้งที่เรียก solveCircuit ต่อ render 1 รอบ (ต้องแค่ 1 ครั้งในโหมด split!)
    const origSolve = h.sim.solveCircuit;
    let solveCount = 0;
    h.sim.solveCircuit = function () {
        solveCount++;
        return origSolve.apply(this, arguments);
    };
    try {
        h.sim.renderApp();
    } finally {
        h.sim.solveCircuit = origSolve;
    }
    assert.equal(solveCount, 1, 'โหมด split ต้องเรียก solveCircuit เพียง 1 ครั้งต่อการวาด 1 รอบ');

    // E-19: ไกด์ เลขสาย และทิศทางกระแสยังคงใช้งานได้ในโหมดคู่
    h.click({ 'data-toggle-net-numbers': '1' });
    assert.match(h.root.innerHTML, /data-guided-wiring="1"/);
    assert.match(h.root.innerHTML, /data-toggle-flow="1"/);
    assert.match(h.root.innerHTML, /data-sld-net="1"/);

    // E-20: เปิดไฟ -> START -> OVERLOAD -> Trip ตรงกันสองฝั่ง
    h.click({ 'data-toggle-power': '1' });
    h.click({ 'data-ctrl': 'start' });
    assert.equal(getSldState(h.root.innerHTML, 'Q1'), 'CLOSED');
    assert.equal(getSldState(h.root.innerHTML, 'K1'), 'ON');
    assert.equal(getSldState(h.root.innerHTML, 'H1'), 'ON');
    assert.match(h.root.innerHTML, /RUNNING \(DOL\)/);

    h.click({ 'data-ctrl': 'overload' });
    assert.equal(getSldState(h.root.innerHTML, 'K1'), 'OFF');
    assert.equal(getSldState(h.root.innerHTML, 'H3'), 'ON');
    assert.equal(getSldState(h.root.innerHTML, 'c_F2'), 'OPEN');
    assert.equal(getSldState(h.root.innerHTML, 'c_F2_NO'), 'CLOSED');
    h.click({ 'data-ctrl': 'overload' });

    // Trip notice ต้องแสดงครั้งเดียวเท่านั้น (ไม่ซ้ำสองฝั่ง)
    h.sim.appState.wiresByLesson.dol = [{ from: 'L', to: 'S2_3', color: 'live' }, { from: 'S2_4', to: 'N', color: 'neutral' }];
    h.click({ 'data-ctrl': 'start' });
    const tripNotices = h.root.innerHTML.match(/data-breaker-trip-notice="/g) || [];
    assert.equal(tripNotices.length, 1, 'คำเตือน Trip ต้องแสดงเพียง 1 ครั้งในโหมดคู่ ไม่ซ้ำสองฝั่ง');
    assert.equal(getSldState(h.root.innerHTML, 'Q1'), 'OPEN');
    assert.equal(getSldState(h.root.innerHTML, 'K1'), 'OFF');

    // E-21: กด Esc ปิดแบบวงจรและกลับเป็นเลย์เอาต์ปกติ
    h.pressKey('Escape');
    assert.equal(h.sim.appState.showDiagram, false);
    assert.equal(h.sim.getDiagramViewMode(), 'none');
    assert.doesNotMatch(h.root.innerHTML, /is-split-view/);
    assert.doesNotMatch(h.root.innerHTML, /data-split-view="1"/);
});

test('E-R06 & E-R04/E-R05: หัวแผงโหมดคู่แสดงขั้วที่กำลังลากผ่าน escapeHtml และคลาส is-split-view / tabindex ใช้เฉพาะโหมดคู่', () => {
    const h = makeSplitHarness(false, true);
    h.sim.switchLesson('dol');
    assert.doesNotMatch(h.root.innerHTML, /<header class="top-bar top-bar-compact is-split-view"/);
    assert.doesNotMatch(h.root.innerHTML, /class="split-tools-layout"/);

    // โหมด replace ต้องไม่มี is-split-view บน header และ grade-box ต้องไม่มี tabindex
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.getDiagramViewMode(), 'replace');
    assert.doesNotMatch(h.root.innerHTML, /<header class="top-bar top-bar-compact is-split-view"/);
    h.click({ 'data-action': 'grade' });
    assert.doesNotMatch(h.root.innerHTML, /class="grade-box [^"]*" tabindex="0"/);

    // เข้าโหมด split
    h.setWide(true);
    assert.equal(h.sim.getDiagramViewMode(), 'split');
    assert.match(h.root.innerHTML, /<header class="top-bar top-bar-compact is-split-view"/);
    assert.match(h.root.innerHTML, /class="split-tools-layout"/);
    assert.match(h.root.innerHTML, /class="grade-box [^"]*" tabindex="0"/);

    // E-R06: แสดงขั้วที่กำลังลากสายและผ่าน escapeHtml
    h.sim.appState.selectedTerminal = 'F2_95<script>';
    h.sim.renderApp();
    assert.match(h.root.innerHTML, /แผงฝึกต่อสายคู่แบบวงจรอ้างอิง \(Split-View\) · กำลังลอกจากขั้ว F2_95&lt;script&gt;/);
    assert.doesNotMatch(h.root.innerHTML, /F2_95<script>/);

    h.sim.appState.selectedTerminal = null;
    h.sim.renderApp();
    assert.match(h.root.innerHTML, /แผงฝึกต่อสายคู่แบบวงจรอ้างอิง \(Split-View\)<\/h2>/);
    assert.doesNotMatch(h.root.innerHTML, /กำลังลอกจากขั้ว/);
});

test('E-N04: ในโหมดคู่ Esc ครั้งแรกยกเลิกการเลือก ครั้งที่สองปิดแบบ ส่วนโหมดสลับมุมมองคงลำดับเดิม', () => {
    const h = makeSplitHarness(true, true);
    h.sim.switchLesson('dol');
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.getDiagramViewMode(), 'split');

    // เลือกขั้วและสายในโหมดคู่
    h.sim.appState.selectedTerminal = 'L';
    h.sim.appState.selectedWireIndex = 0;
    h.pressKey('Escape');
    assert.equal(h.sim.appState.selectedTerminal, null);
    assert.equal(h.sim.appState.selectedWireIndex, null);
    assert.equal(h.sim.appState.showDiagram, true, 'Esc ครั้งแรกในโหมดคู่ต้องยังไม่ปิดแบบวงจร');
    assert.equal(h.sim.getDiagramViewMode(), 'split');

    // Esc ครั้งถัดไปเมื่อไม่มีการเลือกแล้ว -> ปิดแบบวงจร
    h.pressKey('Escape');
    assert.equal(h.sim.appState.showDiagram, false);
    assert.equal(h.sim.getDiagramViewMode(), 'none');

    // โหมด replace ต้องคงลำดับเดิม: Esc ครั้งแรกปิดแบบวงจรทันที แม้มีขั้วที่เลือกอยู่
    h.setWide(false);
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.getDiagramViewMode(), 'replace');
    h.sim.appState.selectedTerminal = 'F2_95';
    h.sim.appState.selectedWireIndex = 0;
    h.pressKey('Escape');
    assert.equal(h.sim.appState.showDiagram, false, 'Esc ครั้งแรกในโหมดสลับมุมมองต้องปิดแบบวงจรทันที');
    assert.equal(h.sim.appState.selectedTerminal, 'F2_95');
    assert.equal(h.sim.appState.selectedWireIndex, 0);
});
