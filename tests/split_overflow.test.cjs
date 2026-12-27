const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.cjs');

function makeHarness(initialWide) {
    const root = { innerHTML: '' };
    const saved = {};
    let matches = Boolean(initialWide);
    const listeners = [];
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
    const fakeWindow = {
        addEventListener() {},
        matchMedia(q) {
            assert.equal(q, '(min-width: 1800px)');
            return mql;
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

    function setWide(next) {
        matches = Boolean(next);
        for (const fn of listeners.slice()) fn({ matches });
    }

    return { sim, root, click, setWide };
}

function getBannerText(html) {
    const m = html.match(/class="status-banner"[^>]*>([\s\S]*?)<\/div>/);
    assert.ok(m, 'ต้องพบ .status-banner');
    return m[1].replace(/<[^>]+>/g, '').trim();
}

function getTripNotice(html) {
    const m = html.match(/data-breaker-trip-notice="([^"]*)"[^>]*>([\s\S]*?)<\/div>/);
    assert.ok(m, 'ต้องพบ data-breaker-trip-notice');
    return { reason: m[1], text: m[2].replace(/<[^>]+>/g, '').trim() };
}

function getGradeBoxMatches(html) {
    return [...html.matchAll(/<section class="grade-box\b[^"]*"[^>]*>/g)];
}

test('H1-1: Trip ในโหมดคู่ แถบบนใช้ข้อความสั้น และแผงมีสาเหตุเต็ม', () => {
    const h = makeHarness(true);
    h.sim.switchLesson('dol');
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.getDiagramViewMode(), 'split');

    h.sim.appState.wiresByLesson.dol = [{ from: 'L', to: 'N', color: 'live' }];
    h.click({ 'data-toggle-power': '1' });

    const bannerText = getBannerText(h.root.innerHTML);
    assert.equal(bannerText, '[TRIP] เบรกเกอร์ตัดวงจร — ดูสาเหตุที่แผง');

    const fullMsg = h.sim.getBreakerTripMessage(h.sim.appState.breakerTrip);
    const notice = getTripNotice(h.root.innerHTML);
    assert.ok(notice.reason, 'ต้องมี reason ใน data-breaker-trip-notice');
    assert.ok(notice.text.includes(fullMsg), 'แผงต้องยังแสดงข้อความสาเหตุเต็ม');
});

test('H1-2: Trip นอกโหมดคู่ แถบบนใช้ข้อความเต็มเหมือนเดิม', () => {
    const h = makeHarness(false);
    h.sim.switchLesson('dol');
    h.sim.appState.wiresByLesson.dol = [{ from: 'L', to: 'N', color: 'live' }];
    h.click({ 'data-toggle-power': '1' });

    const fullMsg = h.sim.getBreakerTripMessage(h.sim.appState.breakerTrip);
    assert.equal(getBannerText(h.root.innerHTML), '[TRIP] ' + fullMsg);
    assert.ok(getTripNotice(h.root.innerHTML).text.includes(fullMsg));

    // โหมด replace (จอแคบเปิดแบบวงจร) ก็ต้องใช้ข้อความเต็มเหมือนเดิม
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.getDiagramViewMode(), 'replace');
    assert.equal(getBannerText(h.root.innerHTML), '[TRIP] ' + fullMsg);
    assert.ok(getTripNotice(h.root.innerHTML).text.includes(fullMsg));
});

test('H2-3: โหมดคู่ grade-box อยู่ใน split-tools-left และมีเพียงกล่องเดียว', () => {
    const h = makeHarness(true);
    h.sim.switchLesson('dol');
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.getDiagramViewMode(), 'split');

    h.sim.appState.gradeResult = {
        allPassed: false,
        checks: [{ label: '1. ตัวอย่าง', pass: false, detail: 'ยังไม่ต่อสาย' }]
    };
    h.sim.renderApp();

    const html = h.root.innerHTML;
    assert.equal(getGradeBoxMatches(html).length, 1, 'ต้องมี .grade-box เพียงกล่องเดียว');

    const leftIdx = html.indexOf('class="split-tools-left"');
    const rightIdx = html.indexOf('class="split-tools-right"');
    const actionIdx = html.indexOf('class="action-stack"');
    const gradeIdx = html.indexOf('class="grade-box ');
    assert.ok(leftIdx !== -1 && rightIdx !== -1 && actionIdx !== -1 && gradeIdx !== -1);
    assert.ok(actionIdx > leftIdx && gradeIdx > actionIdx && gradeIdx < rightIdx,
        'grade-box ต้องอยู่ท้าย .split-tools-left ใต้ .action-stack และก่อน .split-tools-right');
});

test('H2-4: นอกโหมดคู่ grade-box อยู่หลังไกด์เหมือนเดิม และมีเพียงกล่องเดียว', () => {
    const h = makeHarness(false);
    h.sim.switchLesson('dol');
    h.sim.appState.guideExpanded = true;
    h.sim.appState.gradeResult = {
        allPassed: false,
        checks: [{ label: '1. ตัวอย่าง', pass: false, detail: 'ยังไม่ต่อสาย' }]
    };
    h.sim.renderApp();

    const html = h.root.innerHTML;
    assert.equal(getGradeBoxMatches(html).length, 1, 'ต้องมี .grade-box เพียงกล่องเดียว');
    assert.equal(html.indexOf('class="split-tools-left"'), -1, 'นอกโหมดคู่ต้องไม่มี .split-tools-left');

    const guideIdx = html.indexOf('class="guided-body');
    const gradeIdx = html.indexOf('class="grade-box ');
    assert.ok(guideIdx !== -1 && gradeIdx > guideIdx, 'grade-box ต้องอยู่หลังกล่องไกด์เหมือนเดิม');
});

test('H4-5: ตู้ ขั้ว F2 มี is-on-dark ทั้งวงแดงและดำ ขั้ว K1 ไม่มี', () => {
    const h = makeHarness(false);
    h.sim.switchLesson('dol');
    h.sim.appState.boardStyle = 'cabinet';
    h.sim.appState.meterMode = true;

    // วงแดงบน F2_95, วงดำบน K1_A1
    h.sim.appState.meterRedTerm = 'F2_95';
    h.sim.appState.meterBlackTerm = 'K1_A1';
    h.sim.renderApp();
    let f2Group = h.root.innerHTML.match(/<g class="wb-term[^"]*" data-term="F2_95"[\s\S]*?<\/g><g class="wb-term|<g class="wb-term[^"]*" data-term="F2_95"[\s\S]*?<\/g><rect/);
    assert.ok(f2Group, 'ต้องพบกลุ่มขั้ว F2_95');
    assert.match(f2Group[0], /wb-pin-meter-ring is-red is-on-dark/, 'วงแดงบน F2 ต้องมี is-on-dark');
    let k1Group = h.root.innerHTML.match(/<g class="wb-term[^"]*" data-term="K1_A1"[\s\S]*?<\/g><g class="wb-term|<g class="wb-term[^"]*" data-term="K1_A1"[\s\S]*?<\/g><rect/);
    assert.ok(k1Group, 'ต้องพบกลุ่มขั้ว K1_A1');
    assert.match(k1Group[0], /wb-pin-meter-ring is-black"/, 'วงดำบน K1 ต้องไม่มี is-on-dark');
    assert.doesNotMatch(k1Group[0], /wb-pin-meter-ring[^"]*is-on-dark/);

    // สลับ: วงดำบน F2_95, วงแดงบน K1_A1
    h.sim.appState.meterRedTerm = 'K1_A1';
    h.sim.appState.meterBlackTerm = 'F2_95';
    h.sim.renderApp();
    f2Group = h.root.innerHTML.match(/<g class="wb-term[^"]*" data-term="F2_95"[\s\S]*?<\/g><g class="wb-term|<g class="wb-term[^"]*" data-term="F2_95"[\s\S]*?<\/g><rect/);
    assert.ok(f2Group, 'ต้องพบกลุ่มขั้ว F2_95');
    assert.match(f2Group[0], /wb-pin-meter-ring is-black is-on-dark/, 'วงดำบน F2 ต้องมี is-on-dark');
    k1Group = h.root.innerHTML.match(/<g class="wb-term[^"]*" data-term="K1_A1"[\s\S]*?<\/g><g class="wb-term|<g class="wb-term[^"]*" data-term="K1_A1"[\s\S]*?<\/g><rect/);
    assert.ok(k1Group, 'ต้องพบกลุ่มขั้ว K1_A1');
    assert.match(k1Group[0], /wb-pin-meter-ring is-red"/, 'วงแดงบน K1 ต้องไม่มี is-on-dark');
    assert.doesNotMatch(k1Group[0], /wb-pin-meter-ring[^"]*is-on-dark/);
});

function getWiringNoticeMatches(html) {
    return [...html.matchAll(/<div class="wiring-notice\b(?![^"]*breaker-trip-notice)[^"]*"[^>]*>/g)];
}

function getTermTextY(html, termId) {
    const re = new RegExp('<g class="wb-term[^"]*" data-term="' + termId + '"[\\s\\S]*?<circle cx="\\d+" cy="(\\d+)" r="6"[\\s\\S]*?<text x="\\d+" y="(\\d+)"[^>]*class="([^"]*)"');
    const m = html.match(re);
    assert.ok(m, `ต้องพบขั้ว ${termId}`);
    return { cy: Number(m[1]), labelY: Number(m[2]), cls: m[3] };
}

test('HR-1: โหมดคู่ + ข้อความเตือน อยู่ใน split-notice-row และมีกล่องเดียว', () => {
    const h = makeHarness(true);
    h.sim.switchLesson('dol');
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.getDiagramViewMode(), 'split');

    h.sim.appState.wiringNotice = { type: 'warn', text: 'มีสาย L → N อยู่แล้ว' };
    h.sim.appState.showCurrentFlow = true;
    h.sim.renderApp();

    const html = h.root.innerHTML;
    assert.equal(getWiringNoticeMatches(html).length, 1, 'ต้องมี .wiring-notice เพียงกล่องเดียว');
    const rowMatch = html.match(/<div class="split-notice-row">([\s\S]*?)<\/div><div class="split-view-grid"|<div class="split-notice-row">([\s\S]*?)<\/div><div class="guided-panel|<div class="split-notice-row">([\s\S]*?)<\/div><div class="wire-inspector|<div class="split-notice-row">([\s\S]*?)<\/div><div class="wiring-notice is-danger breaker-trip-notice"/);
    assert.ok(rowMatch, 'ต้องพบ .split-notice-row ในโหมดคู่เมื่อมีข้อความเตือน');
    const inner = rowMatch[1] || rowMatch[2] || rowMatch[3] || rowMatch[4];
    assert.match(inner, /class="flow-note"/, 'split-notice-row ต้องครอบ flow-note');
    assert.match(inner, /class="wiring-notice is-warn"/, 'split-notice-row ต้องครอบ wiring-notice');
});

test('HR-2: โหมดคู่ไม่มีข้อความเตือน ต้องไม่มี split-notice-row', () => {
    const h = makeHarness(true);
    h.sim.switchLesson('dol');
    h.click({ 'data-toggle-diagram': '1' });
    assert.equal(h.sim.getDiagramViewMode(), 'split');

    h.sim.appState.wiringNotice = null;
    h.sim.renderApp();
    assert.doesNotMatch(h.root.innerHTML, /split-notice-row/);
    assert.equal(getWiringNoticeMatches(h.root.innerHTML).length, 0);
});

test('HR-3: นอกโหมดคู่ + ข้อความเตือน ต้องไม่มี split-notice-row และมีกล่องเดียว', () => {
    const h = makeHarness(false);
    h.sim.switchLesson('dol');
    h.sim.appState.wiringNotice = { type: 'warn', text: 'มีสาย L → N อยู่แล้ว' };
    h.sim.renderApp();

    assert.doesNotMatch(h.root.innerHTML, /split-notice-row/);
    assert.equal(getWiringNoticeMatches(h.root.innerHTML).length, 1);
});

test('HR-4: ข้อความเตือนยังอยู่หลังกดตรวจและเลือกสาย และหายเมื่อกดปิด', () => {
    const h = makeHarness(true);
    h.sim.switchLesson('dol');
    h.click({ 'data-toggle-diagram': '1' });
    h.sim.appState.wiresByLesson.dol = [{ from: 'L', to: 'F2_95', color: 'live' }];
    h.sim.appState.wiringNotice = { type: 'warn', text: 'มีสาย L → F2_95 อยู่แล้ว' };
    h.sim.renderApp();

    h.click({ 'data-action': 'grade' });
    assert.ok(h.sim.appState.wiringNotice, 'ข้อความเตือนต้องยังอยู่หลังกดตรวจ');
    assert.equal(getWiringNoticeMatches(h.root.innerHTML).length, 1);

    h.click({ 'data-select-wire': '0' });
    assert.ok(h.sim.appState.wiringNotice, 'ข้อความเตือนต้องยังอยู่หลังเลือกสาย');
    assert.equal(getWiringNoticeMatches(h.root.innerHTML).length, 1);

    h.click({ 'data-dismiss-wiring-notice': '1' });
    assert.equal(h.sim.appState.wiringNotice, null, 'ข้อความเตือนต้องหายเมื่อกดปิด');
    assert.doesNotMatch(h.root.innerHTML, /split-notice-row/);
});

test('HR-5: ตู้บท dol ป้าย F2_95 และ F2_97 อยู่ใต้ขั้ว 18 ส่วน F2_96 และ F2_98 อยู่เหนือขั้ว 10', () => {
    const h = makeHarness(false);
    h.sim.switchLesson('dol');
    h.sim.appState.boardStyle = 'cabinet';
    h.sim.renderApp();

    const t95 = getTermTextY(h.root.innerHTML, 'F2_95');
    const t97 = getTermTextY(h.root.innerHTML, 'F2_97');
    const t96 = getTermTextY(h.root.innerHTML, 'F2_96');
    const t98 = getTermTextY(h.root.innerHTML, 'F2_98');
    assert.equal(t95.labelY - t95.cy, 18, 'F2_95 ต้องอยู่ใต้ขั้ว 18px');
    assert.equal(t97.labelY - t97.cy, 18, 'F2_97 ต้องอยู่ใต้ขั้ว 18px');
    assert.equal(t96.labelY - t96.cy, -10, 'F2_96 ต้องอยู่เหนือขั้ว 10px');
    assert.equal(t98.labelY - t98.cy, -10, 'F2_98 ต้องอยู่เหนือขั้ว 10px');
});

test('HR-6: ตู้บท duty_standby ป้าย F3_97 และ F3_98 มี is-on-dark และ F3_97 อยู่ใต้ขั้ว 18', () => {
    const h = makeHarness(false);
    h.sim.switchLesson('duty_standby');
    h.sim.appState.boardStyle = 'cabinet';
    h.sim.renderApp();

    const t97 = getTermTextY(h.root.innerHTML, 'F3_97');
    const t98 = getTermTextY(h.root.innerHTML, 'F3_98');
    assert.match(t97.cls, /\bis-on-dark\b/, 'ป้าย F3_97 ต้องมี is-on-dark');
    assert.match(t98.cls, /\bis-on-dark\b/, 'ป้าย F3_98 ต้องมี is-on-dark');
    assert.equal(t97.labelY - t97.cy, 18, 'F3_97 ต้องอยู่ใต้ขั้ว 18px');
    assert.equal(t98.labelY - t98.cy, -10, 'F3_98 ต้องอยู่เหนือขั้ว 10px');
});
