// เทสต์ตรรกะสถานะการผ่าน (ผ่านเอง/ใช้เฉลย) และ Export/Import ความก้าวหน้า
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.cjs');

const sim = loadSim();
const plain = (v) => JSON.parse(JSON.stringify(v));
const lessons = plain(sim.LESSONS);

test('getPassState: true = ผ่านเอง, "assisted" = ใช้เฉลย, อย่างอื่นไม่นับ', () => {
    assert.equal(sim.getPassState({ dol: true }, 'dol'), 'own');
    assert.equal(sim.getPassState({ dol: 'assisted' }, 'dol'), 'assisted');
    assert.equal(sim.getPassState({ dol: 'yes' }, 'dol'), null);
    assert.equal(sim.getPassState({}, 'dol'), null);
    assert.equal(sim.getPassState(null, 'dol'), null);
});

test('countPassStates: นับผ่านเองแยกจากผ่านโดยใช้เฉลย', () => {
    const map = {};
    map[lessons[0].id] = true;
    map[lessons[1].id] = 'assisted';
    map[lessons[2].id] = 'assisted';
    assert.deepEqual(plain(sim.countPassStates(lessons, map)), { own: 1, assisted: 2 });
});

test('resolvePassOutcome: ใช้เฉลยได้ assisted, ผ่านเองแล้วไม่ถูกลดระดับ, ผ่านเองครั้งใหม่อัปเกรดจาก assisted', () => {
    assert.equal(sim.resolvePassOutcome(undefined, true), 'assisted');
    assert.equal(sim.resolvePassOutcome(undefined, false), true);
    assert.equal(sim.resolvePassOutcome(true, true), true);
    assert.equal(sim.resolvePassOutcome('assisted', false), true);
    assert.equal(sim.resolvePassOutcome('assisted', true), 'assisted');
});

test('sanitizePassedMap: รับเฉพาะ true/"assisted" ของบทเรียนที่มีจริง และข้อมูลเก่า (true) ยังใช้ได้', () => {
    const out = plain(sim.sanitizePassedMap(lessons, { [lessons[0].id]: true, [lessons[1].id]: 'assisted', [lessons[2].id]: 1, ghost: true }));
    assert.deepEqual(out, { [lessons[0].id]: true, [lessons[1].id]: 'assisted' });
    assert.deepEqual(plain(sim.sanitizePassedMap(lessons, null)), {});
});

test('buildProgressExport: ใส่ app/schemaVersion และตัด teacherMode ออก', () => {
    const payload = plain(sim.buildProgressExport({ theme: 'dark', teacherMode: true, passedLessons: { dol: true } }, '2026-11-22T10:00:00.000Z'));
    assert.equal(payload.app, 'motor-control-sim');
    assert.equal(payload.schemaVersion, 1);
    assert.equal(payload.exportedAt, '2026-11-22T10:00:00.000Z');
    assert.equal('teacherMode' in payload.state, false);
    assert.deepEqual(payload.state.passedLessons, { dol: true });
});

test('formatExportFileName: ใช้วันที่จาก ISO หรือ backup ถ้าไม่มี', () => {
    assert.equal(sim.formatExportFileName('2026-11-22T10:00:00.000Z'), 'motorcontrol-sim-progress-20261122.json');
    assert.equal(sim.formatExportFileName(''), 'motorcontrol-sim-progress-backup.json');
});

test('parseProgressImport: ไฟล์ถูกต้องผ่าน และตัด teacherMode ทิ้ง', () => {
    const text = JSON.stringify(sim.buildProgressExport({ passedLessons: { dol: true }, teacherMode: true }, '2026-11-22T00:00:00.000Z'));
    const withTeacher = JSON.parse(text);
    withTeacher.state.teacherMode = true;
    const res = plain(sim.parseProgressImport(JSON.stringify(withTeacher)));
    assert.equal(res.ok, true);
    assert.equal('teacherMode' in res.state, false);
    assert.deepEqual(res.state.passedLessons, { dol: true });
});

test('parseProgressImport: ปฏิเสธข้อมูลที่ไม่ถูกต้องพร้อมข้อความ', () => {
    assert.equal(sim.parseProgressImport('').ok, false);
    assert.equal(sim.parseProgressImport('{not json').ok, false);
    assert.equal(sim.parseProgressImport('{"app":"other","schemaVersion":1,"state":{}}').ok, false);
    assert.equal(sim.parseProgressImport('{"app":"motor-control-sim","schemaVersion":99,"state":{}}').ok, false);
    assert.equal(sim.parseProgressImport('{"app":"motor-control-sim","schemaVersion":1,"state":[]}').ok, false);
    assert.equal(sim.parseProgressImport('{"app":"motor-control-sim","schemaVersion":1}').ok, false);
    assert.equal(sim.parseProgressImport('x'.repeat(2000001)).ok, false);
});
