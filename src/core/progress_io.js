// ==============================================================
// MotorControl_Sim - Progress status + Export/Import (pure logic, no DOM)
// ==============================================================

var PROGRESS_EXPORT_APP = 'motor-control-sim';
var PROGRESS_SCHEMA_VERSION = 1;
var PROGRESS_MAX_IMPORT_CHARS = 2000000;

// ค่าใน passedLessons: true = ผ่านด้วยตนเอง, 'assisted' = ผ่านโดยใช้เฉลยช่วย
function getPassState(passedMap, lessonId) {
    var v = passedMap && passedMap[lessonId];
    if (v === true) return 'own';
    if (v === 'assisted') return 'assisted';
    return null;
}

function countPassStates(lessons, passedMap) {
    var own = 0;
    var assisted = 0;
    for (var i = 0; i < lessons.length; i++) {
        var st = getPassState(passedMap, lessons[i].id);
        if (st === 'own') own++;
        else if (st === 'assisted') assisted++;
    }
    return { own: own, assisted: assisted };
}

// ผ่านด้วยตนเองไม่ถูกลดระดับ แม้ภายหลังจะกดเฉลยซ้ำ
function resolvePassOutcome(existingValue, usedSolution) {
    if (existingValue === true) return true;
    return usedSolution ? 'assisted' : true;
}

function sanitizePassedMap(lessons, rawMap) {
    var next = {};
    if (!rawMap || typeof rawMap !== 'object') return next;
    for (var i = 0; i < lessons.length; i++) {
        var st = getPassState(rawMap, lessons[i].id);
        if (st === 'own') next[lessons[i].id] = true;
        else if (st === 'assisted') next[lessons[i].id] = 'assisted';
    }
    return next;
}

function sanitizeFlagMap(lessons, rawMap) {
    var next = {};
    if (!rawMap || typeof rawMap !== 'object') return next;
    for (var i = 0; i < lessons.length; i++) {
        if (rawMap[lessons[i].id] === true) next[lessons[i].id] = true;
    }
    return next;
}

// persistedState = ผลของ JSON.parse(serializePersistedState())
// ตัด teacherMode ออก เพื่อไม่ให้สิทธิ์ครูย้ายตามไฟล์ไปกับเครื่องอื่น
function buildProgressExport(persistedState, nowIso) {
    var state = {};
    var src = persistedState || {};
    for (var key in src) {
        if (Object.prototype.hasOwnProperty.call(src, key) && key !== 'teacherMode') {
            state[key] = src[key];
        }
    }
    return {
        app: PROGRESS_EXPORT_APP,
        schemaVersion: PROGRESS_SCHEMA_VERSION,
        exportedAt: nowIso || '',
        state: state
    };
}

function formatExportFileName(nowIso) {
    var d = String(nowIso || '').slice(0, 10).replace(/-/g, '');
    if (!/^\d{8}$/.test(d)) d = 'backup';
    return 'motorcontrol-sim-progress-' + d + '.json';
}

function parseProgressImport(text) {
    if (typeof text !== 'string' || text.length === 0) {
        return { ok: false, error: 'ไฟล์ว่างเปล่า' };
    }
    if (text.length > PROGRESS_MAX_IMPORT_CHARS) {
        return { ok: false, error: 'ไฟล์ใหญ่เกินไป (สูงสุดประมาณ 2 MB)' };
    }
    var data;
    try {
        data = JSON.parse(text);
    } catch (e) {
        return { ok: false, error: 'ไฟล์ไม่ใช่ JSON ที่ถูกต้อง' };
    }
    if (!data || typeof data !== 'object' || data.app !== PROGRESS_EXPORT_APP) {
        return { ok: false, error: 'ไม่ใช่ไฟล์สำรองของ MotorControl_Sim' };
    }
    if (typeof data.schemaVersion !== 'number' || data.schemaVersion > PROGRESS_SCHEMA_VERSION) {
        return { ok: false, error: 'ไฟล์นี้สร้างจากเวอร์ชันที่ใหม่กว่า ไม่สามารถนำเข้าได้' };
    }
    if (!data.state || typeof data.state !== 'object' || Array.isArray(data.state)) {
        return { ok: false, error: 'ไฟล์ไม่มีข้อมูลความก้าวหน้า' };
    }
    var state = {};
    for (var key in data.state) {
        if (Object.prototype.hasOwnProperty.call(data.state, key) && key !== 'teacherMode') {
            state[key] = data.state[key];
        }
    }
    return { ok: true, state: state, exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : '' };
}
