// เทสต์ผลตรวจที่ไม่ขัดแย้งกันเอง และตรรกะ Undo/Redo การเดินสาย
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.cjs');

const sim = loadSim();
const plain = (v) => JSON.parse(JSON.stringify(v));
const lessons = plain(sim.LESSONS);
const PASS_RE = /^ผ่าน( \(|$)/;

// กติกาความสอดคล้อง: ข้อที่ไม่ผ่านต้องไม่มีรายละเอียดขึ้นว่า "ผ่าน" และข้อที่ผ่านต้องขึ้นว่า "ผ่าน"
function assertConsistent(lessonId, label, res) {
    for (const c of res.checks) {
        if (c.pass) {
            assert.match(c.detail, PASS_RE, `${lessonId}/${label}: ข้อผ่านแต่ข้อความไม่ใช่ผ่าน -> ${c.label}: ${c.detail}`);
            assert.ok(!c.blocked, `${lessonId}/${label}: ข้อผ่านต้องไม่ blocked -> ${c.label}`);
        } else {
            assert.doesNotMatch(c.detail, PASS_RE, `${lessonId}/${label}: ข้อไม่ผ่านแต่ข้อความขึ้นว่าผ่าน -> ${c.label}: ${c.detail}`);
        }
    }
}

test('grade: วงจรว่าง (ไม่ต่อสายเลย) ทุกบทต้องไม่ผ่านและข้อความไม่ขัดแย้งกัน', () => {
    for (const lesson of lessons) {
        const res = plain(sim.gradeWiring(lesson, []));
        assert.equal(res.allPassed, false, lesson.id);
        assertConsistent(lesson.id, 'empty', res);
        const standby = res.checks.find((c) => /^1\./.test(c.label));
        assert.equal(standby.pass, false, lesson.id + ': สแตนด์บายต้องไม่ผ่านเมื่อไม่ต่อสาย');
        assert.match(standby.detail, /ยังไม่ได้ต่อสาย/);
    }
});

test('grade: ถอดสายเฉลยทีละเส้น ทุกบทต้องไม่มีข้อที่ขัดแย้งกันเอง', () => {
    for (const lesson of lessons) {
        const sol = lesson.solutionWires;
        for (let i = 0; i < sol.length; i++) {
            const wires = sol.filter((_, idx) => idx !== i);
            assertConsistent(lesson.id, 'drop#' + i, plain(sim.gradeWiring(lesson, wires)));
        }
    }
});

test('grade: ข้อที่ต้องพึ่งขั้นก่อนหน้าถูกทำเครื่องหมาย blocked พร้อมบอกข้อที่ต้องแก้ก่อน', () => {
    const dol = plain(sim.getLessonById('dol'));
    const res = plain(sim.gradeWiring(dol, []));
    const stop = res.checks.find((c) => /^4\./.test(c.label));
    assert.equal(stop.pass, false);
    assert.equal(stop.blocked, true);
    assert.match(stop.detail, /ต้องแก้ข้อ 1/);
});

test('grade: สายเฉลยครบยังผ่าน 100% ทุกบท และไม่มีข้อ blocked', () => {
    for (const lesson of lessons) {
        const res = plain(sim.gradeWiring(lesson, lesson.solutionWires));
        assert.equal(res.allPassed, true, lesson.id);
        assert.ok(res.checks.every((c) => !c.blocked), lesson.id);
    }
});

test('normalizeGradeChecks: ข้อ blocked ไม่ทำให้ข้อที่ไม่ผ่านจริงถูกบดบัง', () => {
    const checks = plain(sim.normalizeGradeChecks([
        { label: '1. a', pass: true, detail: 'ผ่าน' },
        { label: '2. b', pass: false, detail: 'ตรวจสาย X' },
        { label: '3. c', pass: false, detail: 'ผ่าน' },
        { label: '0. ผ่านใบเบิกแล้ว', pass: false, detail: 'ผ่านใบเบิกแล้ว แต่ยังไม่ได้ติดตั้ง' }
    ]));
    assert.equal(checks[1].blocked, undefined);
    assert.equal(checks[2].blocked, true);
    assert.match(checks[2].detail, /ข้อ 2/);
    assert.equal(checks[3].blocked, undefined, 'ข้อความ "ผ่านใบเบิกแล้ว แต่..." ไม่ใช่ข้อความผ่าน');
});

test('edit history: push/undo/redo ตามลำดับ และ push ใหม่ล้าง redo', () => {
    const h = sim.createEditHistory();
    const s = (n) => sim.makeWiringSnapshot([{ from: 'a' + n, to: 'b' + n, color: 'live' }], [], false);
    sim.historyPush(h, 'dol', s(0));
    sim.historyPush(h, 'dol', s(1));
    assert.deepEqual(plain(sim.historyCounts(h, 'dol')), { undo: 2, redo: 0 });

    const back1 = plain(sim.historyUndo(h, 'dol', s(2)));
    assert.equal(back1.wires[0].from, 'a1');
    const back0 = plain(sim.historyUndo(h, 'dol', s(1)));
    assert.equal(back0.wires[0].from, 'a0');
    assert.equal(sim.historyUndo(h, 'dol', s(0)), null);
    assert.deepEqual(plain(sim.historyCounts(h, 'dol')), { undo: 0, redo: 2 });

    const fwd = plain(sim.historyRedo(h, 'dol', s(0)));
    assert.equal(fwd.wires[0].from, 'a1');

    sim.historyPush(h, 'dol', s(9));
    assert.deepEqual(plain(sim.historyCounts(h, 'dol')).redo, 0);
});

test('edit history: จำกัดจำนวนย้อนหลังและแยกตามบทเรียน', () => {
    const h = sim.createEditHistory();
    for (let i = 0; i < 50; i++) sim.historyPush(h, 'dol', sim.makeWiringSnapshot([], [], false), 30);
    assert.equal(plain(sim.historyCounts(h, 'dol')).undo, 30);
    assert.equal(plain(sim.historyCounts(h, 'fwd_rev')).undo, 0);
});

test('makeWiringSnapshot: ทำสำเนาลึก และเก็บธงใช้เฉลย', () => {
    const wires = [{ from: 'L', to: 'F2_95', color: 'live' }];
    const snap = sim.makeWiringSnapshot(wires, [], true);
    wires[0].to = 'changed';
    assert.equal(snap.wires[0].to, 'F2_95');
    assert.equal(snap.usedSolution, true);
    assert.equal(sim.wiringSnapshotsEqual(snap, sim.makeWiringSnapshot([{ from: 'L', to: 'F2_95', color: 'live' }], [], true)), true);
});
