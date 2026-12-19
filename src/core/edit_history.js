// ==============================================================
// MotorControl_Sim - Undo/Redo history for wiring edits (pure logic, no DOM)
// ==============================================================

var EDIT_HISTORY_MAX = 30;

function createEditHistory() {
    return { undo: {}, redo: {} };
}

// บันทึกสถานะ "ก่อนแก้ไข" ไว้ใน stack ของบทเรียน (key) และล้าง redo เพราะเริ่มสายแก้ไขใหม่
function historyPush(history, key, snapshot, max) {
    var limit = max || EDIT_HISTORY_MAX;
    var stack = history.undo[key] || (history.undo[key] = []);
    stack.push(snapshot);
    while (stack.length > limit) stack.shift();
    history.redo[key] = [];
}

// เลิกทำ: คืนสถานะก่อนหน้า (หรือ null ถ้าไม่มี) และเก็บสถานะปัจจุบันไว้ให้ทำซ้ำ
function historyUndo(history, key, currentSnapshot) {
    var stack = history.undo[key];
    if (!stack || stack.length === 0) return null;
    var prev = stack.pop();
    var redo = history.redo[key] || (history.redo[key] = []);
    redo.push(currentSnapshot);
    return prev;
}

function historyRedo(history, key, currentSnapshot) {
    var redo = history.redo[key];
    if (!redo || redo.length === 0) return null;
    var next = redo.pop();
    var stack = history.undo[key] || (history.undo[key] = []);
    stack.push(currentSnapshot);
    return next;
}

function historyCounts(history, key) {
    return {
        undo: (history.undo[key] || []).length,
        redo: (history.redo[key] || []).length
    };
}

// snapshot = สายควบคุม + สายกำลัง + ธง "ใช้เฉลยแล้ว" (กันการกดเฉลย→ล้าง→เลิกทำ เพื่อโกงสถานะ "ผ่านเอง")
function makeWiringSnapshot(wires, powerWires, usedSolution) {
    return {
        wires: JSON.parse(JSON.stringify(wires || [])),
        powerWires: JSON.parse(JSON.stringify(powerWires || [])),
        usedSolution: Boolean(usedSolution)
    };
}

function wiringSnapshotsEqual(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
}
