// ==============================================================
// MotorControl_Sim - Unified Application Bundle
// Generated automatically by scripts/build.cjs - do not edit
// ==============================================================

// >>> src/core/formatters.js >>>
// ==============================================================
// MotorControl_Sim - Formatters
// ==============================================================

function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// <<< src/core/formatters.js <<<

// >>> src/core/progress_io.js >>>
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

// <<< src/core/progress_io.js <<<

// >>> src/core/edit_history.js >>>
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

// <<< src/core/edit_history.js <<<

// >>> src/core/lessons.js >>>
// ==============================================================
// MotorControl_Sim - Lessons Catalog (ระบบบทเรียนแบบขยายได้หลายบทเรียน)
// 1. DOL (Direct On-Line + Self-Holding + Pilot Lamps)
// 2. Forward / Reverse (กลับทางหมุน + Interlock + Pilot Lamps)
// 3. Star-Delta (Y-Δ) พร้อม Timer T1, Interlock และ Pilot Lamps
// 4. Auto/Manual Water Pump พร้อม Dry-Run Protection (Flow_SW + Float_SW + Timer T1 + ALARM)
// 5. Jogging / Inching (กดติด-ปล่อยดับ + เดินต่อเนื่อง)
// 6. Auto Sequential Control (K1 -> Timer T1 -> K2)
// 7. 2-Station Start/Stop Control (อนุกรม STOP / ขนาน START)
// 8. Forward / Reverse + Limit Switch (ประตูรั้วไฟฟ้า / รอกเครน LS1/LS2)
// 9. Manual Sequential Control (สตาร์ทเรียงลำดับด้วยมือ M1 -> M2)
// 10. Air Compressor Pressure Switch Control (ปั๊มลมอัตโนมัติ MAN/OFF/AUTO + PS)
// 12. LIFO Stop Sequence (หยุดมอเตอร์เรียงลำดับถอยหลัง K2 หยุดก่อน -> T1 -> K1 หยุดตาม)
// 13. Auto FWD/REV Cyclic (กลับทางหมุนอัตโนมัติพร้อม Timer T1 และ T2)
// 15. Duty / Standby Pump (ปั๊มน้ำ 2 ตัวสลับการทำงาน + สำรองเมื่อทริป)
// 11. Pushbutton + Electrical Interlock FWD/REV (กลับทางหมุนแบบกดสลับทันที)
// 14. Motor Braking (เบรกมอเตอร์อัตโนมัติด้วย Timer T1)
// 16. FWD/REV Star-Delta (กลับทางหมุน + ลดกระแสสตาร์ท Y-Δ)
// ==============================================================

var PILOT_LAMP_COMPONENTS = [
    { id: 'H1', kind: 'lamp', lampColor: 'green', label: 'H1 (RUN)', sub: 'เขียว เดินเครื่อง', x: 696, y: 30, w: 86, h: 120 },
    { id: 'H2', kind: 'lamp', lampColor: 'red', label: 'H2 (STOP)', sub: 'แดง หยุดเครื่อง', x: 792, y: 30, w: 86, h: 120 },
    { id: 'H3', kind: 'lamp', lampColor: 'amber', label: 'H3 (TRIP)', sub: 'เหลือง ทริป', x: 888, y: 30, w: 86, h: 120 }
];

var PILOT_LAMP_TERMINALS = [
    { id: 'H1_X1', comp: 'H1', label: 'X1', x: 718, y: 132 },
    { id: 'H1_X2', comp: 'H1', label: 'X2', x: 760, y: 132 },
    { id: 'H2_X1', comp: 'H2', label: 'X1', x: 814, y: 132 },
    { id: 'H2_X2', comp: 'H2', label: 'X2', x: 856, y: 132 },
    { id: 'H3_X1', comp: 'H3', label: 'X1', x: 910, y: 132 },
    { id: 'H3_X2', comp: 'H3', label: 'X2', x: 952, y: 132 }
];

var PILOT_LAMPS = [
    { id: 'H1', x1: 'H1_X1', x2: 'H1_X2', color: 'green', name: 'H1 (RUN)' },
    { id: 'H2', x1: 'H2_X1', x2: 'H2_X2', color: 'red', name: 'H2 (STOP)' },
    { id: 'H3', x1: 'H3_X1', x2: 'H3_X2', color: 'amber', name: 'H3 (TRIP)' }
];

var LESSONS = [
    {
        id: 'dol',
        number: '01',
        category: 'ควบคุมมอเตอร์พื้นฐาน',
        difficulty: 'พื้นฐาน',
        shortTitle: 'DOL สตาร์ททางตรง',
        title: 'วงจรสตาร์ทมอเตอร์ทางตรง (Direct On-Line + Self-Holding + Pilot Lamp)',
        description: 'ฝึกต่อสายวงจรควบคุม 220VAC ผ่านโอเวอร์โหลด F2 (95-96/97-98), ปุ่มหยุด S1, ปุ่มสตาร์ท S2, คอนแทคช่วย K1 และหลอดไฟสัญญาณ H1/H2/H3',
        howItWorks: 'กดปุ่ม START เพื่อจ่ายไฟให้แมกเนติกทำงานและล็อกสถานะเดินเครื่องต่อเนื่องเอง (Self-Holding) จนกว่าจะกดปุ่ม STOP หรือเกิดกระแสเกินจนโอเวอร์โหลดตัดวงจร พร้อมไฟสัญญาณบอกสถานะ RUN / STOP / TRIP',
        realWorldUse: 'ปั๊มน้ำขนาดเล็ก-กลาง (≤ 5 HP), พัดลมระบายอากาศโรงงาน, เครื่องเป่าลม (Blower) และเครื่องจักรทั่วไปที่ไม่ต้องลดกระแสสตาร์ท',
        hasReverse: false,
        hasTimer: false,
        referenceNetAnchors: ['L', 'F2_96', 'S1_2', 'S2_4', 'K1_22', 'F2_98'],
        controls: { start: true, stop: true, reverse: false, overload: true, timer: false, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: 'แหล่งจ่าย 220VAC', sub: 'Control Supply', x: 24, y: 30, w: 124, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (Overload)', sub: 'NC 95-96 / NO 97-98', x: 164, y: 30, w: 176, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP)', sub: 'NC 1-2', x: 356, y: 30, w: 148, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (START)', sub: 'NO 3-4', x: 520, y: 30, w: 148, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (Main)', sub: 'Magnetic Contactor', x: 260, y: 305, w: 320, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 58, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 114, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 192, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 232, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 272, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 312, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 398, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 462, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 562, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 626, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            { id: 'K1_13', comp: 'K1', label: '13(NO)', x: 308, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14(NO)', x: 376, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21(NC)', x: 464, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22(NC)', x: 532, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 360, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 480, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (Main)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'S2_4', to: 'K1_14', color: 'live' },
            { from: 'S2_4', to: 'K1_A1', color: 'live' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps: H1 (RUN), H2 (STOP), H3 (TRIP)
            { from: 'K1_A1', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (สายเมนเข้าอุปกรณ์ป้องกัน): ต่อ L → F2 (95) และ F2 (96) → S1 (1)',
            'ขั้นที่ 2 (ต่อปุ่มสตาร์ทเข้าคอยล์): ต่อ S1 (2) → S2 (3) และ S2 (4) → K1 (A1)',
            'ขั้นที่ 3 (ต่อวงจรล็อกสถานะ Self-Holding): ต่อขนาน S2 ด้วย K1 (13-14) คือ S2 (3) → K1 (13) และ S2 (4) → K1 (14) พร้อมต่อ K1 (A2) → N',
            'ขั้นที่ 4 (ต่อหลอดไฟ RUN & STOP): ต่อ K1 (A1) → H1 (X1) สำหรับไฟเขียว RUN และต่อ F2 (96) → K1 (21 NC) → K1 (22) → H2 (X1) สำหรับไฟแดง STOP',
            'ขั้นที่ 5 (ต่อหลอดไฟ TRIP และนิวทรัลหลอด): จัมพ์ F2 (95) → F2 (97 NO), ต่อ F2 (98) → H3 (X1) แล้วรวมสายนิวทรัล X2 ของ H1, H2, H3 กลับเข้าขั้ว N'
        ],
        wiringSteps: [
            {
                id: 'dol_step_1',
                stepNo: 1,
                title: 'สายเมนและอุปกรณ์ป้องกัน',
                principle: 'ไฟควบคุมผ่านหน้าสัมผัสป้องกันโอเวอร์โหลดก่อนเข้าสู่วงจรหยุดและสั่งงาน',
                componentIds: ['PWR', 'F2', 'S1'],
                requiredConnections: [
                    { from: 'L', to: 'F2_95' },
                    { from: 'F2_96', to: 'S1_1' }
                ]
            },
            {
                id: 'dol_step_2',
                stepNo: 2,
                title: 'ปุ่ม START และคอยล์คอนแทคเตอร์',
                principle: 'ปุ่ม START ใช้สั่งให้คอยล์ของคอนแทคเตอร์ทำงานผ่านวงจรควบคุมที่มีปุ่ม STOP อยู่ก่อนหน้า',
                componentIds: ['S1', 'S2', 'K1'],
                requiredConnections: [
                    { from: 'S1_2', to: 'S2_3' },
                    { from: 'S2_4', to: 'K1_A1' }
                ]
            },
            {
                id: 'dol_step_3',
                stepNo: 3,
                title: 'วงจรล็อกสถานะ Self-Holding',
                principle: 'ใช้หน้าสัมผัสช่วย NO ของคอนแทคเตอร์ต่อขนานกับปุ่ม START เพื่อรักษาการทำงานหลังปล่อยปุ่ม พร้อมต่อวงจรกลับของคอยล์',
                componentIds: ['S2', 'K1', 'PWR'],
                requiredConnections: [
                    { from: 'S2_3', to: 'K1_13' },
                    { from: 'S2_4', to: 'K1_14' },
                    { from: 'K1_A2', to: 'N' }
                ]
            },
            {
                id: 'dol_step_4',
                stepNo: 4,
                title: 'หลอดแสดงสถานะ RUN และ STOP',
                principle: 'หลอด RUN แสดงการทำงานของคอนแทคเตอร์ ส่วนหลอด STOP แสดงสถานะผ่านหน้าสัมผัสช่วย NC',
                componentIds: ['K1', 'H1', 'F2', 'H2'],
                requiredConnections: [
                    { from: 'K1_A1', to: 'H1_X1' },
                    { from: 'F2_96', to: 'K1_21' },
                    { from: 'K1_22', to: 'H2_X1' }
                ]
            },
            {
                id: 'dol_step_5',
                stepNo: 5,
                title: 'หลอด TRIP และสายนิวทรัล',
                principle: 'ใช้หน้าสัมผัสแจ้งเตือนของโอเวอร์โหลดควบคุมหลอด TRIP และจัดทางกลับสายนิวทรัลของหลอดแสดงสถานะ',
                componentIds: ['F2', 'H3', 'H1', 'H2', 'PWR'],
                requiredConnections: [
                    { from: 'F2_95', to: 'F2_97' },
                    { from: 'F2_98', to: 'H3_X1' },
                    { from: 'H1_X2', to: 'H2_X2' },
                    { from: 'H2_X2', to: 'H3_X2' },
                    { from: 'H1_X2', to: 'N' }
                ]
            }
        ]
    },
    {
        id: 'fwd_rev',
        number: '02',
        category: 'ควบคุมมอเตอร์พื้นฐาน',
        difficulty: 'กลาง',
        shortTitle: 'กลับทางหมุน FWD/REV',
        title: 'วงจรกลับทางหมุนมอเตอร์ (Forward / Reverse + Interlock + Pilot Lamp)',
        description: 'ฝึกต่อวงจรหมุนตามเข็ม (K1) และทวนเข็ม (K2) พร้อม NC Interlock (21-22) และต่อหลอดไฟสัญญาณ H1 (RUN), H2 (STOP), H3 (TRIP)',
        howItWorks: 'ควบคุมมอเตอร์ให้หมุนได้ 2 ทิศทาง (เดินหน้า-ถอยหลัง) โดยสลับคู่เฟสไฟ 3 เฟส และมีระบบ Interlock ป้องกันไม่ให้คอยล์ทั้งสองทำงานพร้อมกันจนเกิดลัดวงจร ต้องกด STOP ก่อนเปลี่ยนทิศทาง',
        realWorldUse: 'รอกไฟฟ้า/เครนยกของ (ขึ้น-ลง), ประตูม้วน/ประตูรั้วโรงงานอัตโนมัติ, ลิฟต์ขนส่งสินค้า และเครื่องจักรที่ต้องเคลื่อนที่ไป-กลับ',
        hasReverse: true,
        hasTimer: false,
        controls: { start: true, stop: true, reverse: true, overload: true, timer: false, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Supply', x: 20, y: 30, w: 102, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: '95-96 / 97-98', x: 132, y: 30, w: 164, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP)', sub: 'NC 1-2', x: 306, y: 30, w: 114, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (FWD)', sub: 'NO 3-4', x: 430, y: 30, w: 114, h: 120 },
            { id: 'S3', kind: 'reverse', label: 'S3 (REV)', sub: 'NO 3-4', x: 554, y: 30, w: 114, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (FWD)', sub: 'หมุนเดินหน้า · 13-14 NO · 21-22/31-32 NC · 43-44 NO', x: 24, y: 305, w: 456, h: 186 },
            { id: 'K2', kind: 'contactor', label: 'K2 (REV)', sub: 'หมุนถอยหลัง · 13-14 NO · 21-22/31-32 NC · 43-44 NO', x: 504, y: 305, w: 456, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 48, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 94, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 156, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 194, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 234, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 272, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 338, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 388, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 462, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 512, y: 132 },
            { id: 'S3_3', comp: 'S3', label: '3', x: 586, y: 132 },
            { id: 'S3_4', comp: 'S3', label: '4', x: 636, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            // K1 terminals
            { id: 'K1_13', comp: 'K1', label: '13', x: 56, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14', x: 108, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21', x: 168, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22', x: 220, y: 340 },
            { id: 'K1_31', comp: 'K1', label: '31', x: 280, y: 340 },
            { id: 'K1_32', comp: 'K1', label: '32', x: 332, y: 340 },
            { id: 'K1_43', comp: 'K1', label: '43', x: 392, y: 340 },
            { id: 'K1_44', comp: 'K1', label: '44', x: 444, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 180, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 320, y: 474 },
            // K2 terminals
            { id: 'K2_13', comp: 'K2', label: '13', x: 536, y: 340 },
            { id: 'K2_14', comp: 'K2', label: '14', x: 588, y: 340 },
            { id: 'K2_21', comp: 'K2', label: '21', x: 648, y: 340 },
            { id: 'K2_22', comp: 'K2', label: '22', x: 700, y: 340 },
            { id: 'K2_31', comp: 'K2', label: '31', x: 760, y: 340 },
            { id: 'K2_32', comp: 'K2', label: '32', x: 812, y: 340 },
            { id: 'K2_43', comp: 'K2', label: '43', x: 872, y: 340 },
            { id: 'K2_44', comp: 'K2', label: '44', x: 924, y: 340 },
            { id: 'K2_A1', comp: 'K2', label: 'A1', x: 660, y: 474 },
            { id: 'K2_A2', comp: 'K2', label: 'A2', x: 800, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_S3', from: 'S3_3', to: 'S3_4', type: 'rev_no' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K1_NC2', from: 'K1_31', to: 'K1_32', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K1_NO2', from: 'K1_43', to: 'K1_44', type: 'coil_no', coil: 'K1' },
            { id: 'c_K2_NO', from: 'K2_13', to: 'K2_14', type: 'coil_no', coil: 'K2' },
            { id: 'c_K2_NC', from: 'K2_21', to: 'K2_22', type: 'coil_nc', coil: 'K2' },
            { id: 'c_K2_NC2', from: 'K2_31', to: 'K2_32', type: 'coil_nc', coil: 'K2' },
            { id: 'c_K2_NO2', from: 'K2_43', to: 'K2_44', type: 'coil_no', coil: 'K2' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (FWD)' },
            { id: 'K2', a1: 'K2_A1', a2: 'K2_A2', name: 'K2 (REV)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            { from: 'S2_3', to: 'S3_3', color: 'live' },
            // FWD branch + Self-holding + K2 NC Interlock
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'S2_4', to: 'K1_14', color: 'live' },
            { from: 'S2_4', to: 'K2_21', color: 'live' },
            { from: 'K2_22', to: 'K1_A1', color: 'live' },
            // REV branch + Self-holding + K1 NC Interlock
            { from: 'S3_3', to: 'K2_13', color: 'live' },
            { from: 'S3_4', to: 'K2_14', color: 'live' },
            { from: 'S3_4', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'K2_A1', color: 'live' },
            // Coil neutral bus
            { from: 'K1_A2', to: 'K2_A2', color: 'neutral' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps: H1 (RUN via K1 43-44 || K2 43-44), H2 (STOP via K1 31-32 && K2 31-32), H3 (TRIP via F2 97-98)
            { from: 'F2_96', to: 'K1_43', color: 'live' },
            { from: 'K1_43', to: 'K2_43', color: 'live' },
            { from: 'K1_44', to: 'H1_X1', color: 'live' },
            { from: 'K2_44', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_31', color: 'live' },
            { from: 'K1_32', to: 'K2_31', color: 'live' },
            { from: 'K2_32', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (ไฟเมน): ต่อ L → F2(95), F2(96) → S1(1), S1(2) → S2(3) และ S2(3) → S3(3)',
            'ขั้นที่ 2 (ชุดเดินหน้า K1 พร้อม Interlock K2): ต่อขนาน S2 ด้วย K1(13-14) จากนั้นต่อ S2(4) → K2(21 NC) → K2(22) → K1(A1)',
            'ขั้นที่ 3 (ชุดถอยหลัง K2 พร้อม Interlock K1): ต่อขนาน S3 ด้วย K2(13-14) จากนั้นต่อ S3(4) → K1(21 NC) → K1(22) → K2(A1) และต่อ A2 ของ K1/K2 กลับเข้า N',
            'ขั้นที่ 4 (หลอดไฟเขียว RUN & แดง STOP): ต่อขนาน K1(43-44 NO) และ K2(43-44 NO) จาก F2(96) เข้า H1(X1) และต่ออนุกรม K1(31-32 NC) → K2(31-32 NC) เข้า H2(X1)',
            'ขั้นที่ 5 (หลอดไฟเหลือง TRIP & นิวทรัลหลอด): จัมพ์ F2(95) → F2(97 NO), ต่อ F2(98) → H3(X1) แล้วรวมสาย X2 ของ H1, H2, H3 กลับเข้า N'
        ]
    },
    {
        id: 'star_delta',
        number: '03',
        category: 'ควบคุมมอเตอร์พื้นฐาน',
        difficulty: 'กลาง',
        shortTitle: 'Star-Delta (Y-Δ)',
        title: 'วงจรควบคุมมอเตอร์แบบ Star-Delta (Y-Δ) พร้อม Timer T1 และ Pilot Lamp',
        description: 'ฝึกต่อวงจร K1 (Main), Timer T1 (15-16 NC / 15-18 NO), K3 (Star), K2 (Delta) พร้อม Interlock และหลอดไฟสัญญาณ H1/H2/H3',
        howItWorks: 'ออกตัวมอเตอร์ด้วยการต่อขดลวดแบบ Star (Y) เพื่อลดกระแสสตาร์ทลงเหลือ 1/3 ป้องกันไฟตกในโรงงาน จากนั้น Timer จะนับเวลาแล้วสลับเข้าสู่โหมด Delta (Δ) เพื่อเดินเครื่องเต็มกำลังโดยอัตโนมัติ',
        realWorldUse: 'มอเตอร์ขนาดใหญ่ (≥ 7.5–10 HP) เช่น ปั๊มน้ำอุตสาหกรรมขนาดใหญ่, เครื่องอัดอากาศ (Air Compressor), พัดลมหอยโข่ง และเครื่องโม่/เครื่องบด',
        hasReverse: false,
        hasTimer: true,
        timerLabel: 'Timer T1 (หน่วงเปลี่ยน Y → Δ)',
        referenceNetAnchors: ['L', 'F2_96', 'S1_2', 'S2_4', 'T1_16', 'K2_22', 'T1_18', 'K3_22', 'K1_22', 'F2_98'],
        controls: { start: true, stop: true, reverse: false, overload: true, timer: true, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Control Supply', x: 24, y: 30, w: 124, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: 'NC 95-96 / NO 97-98', x: 164, y: 30, w: 176, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP)', sub: 'NC 1-2', x: 356, y: 30, w: 148, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (START)', sub: 'NO 3-4', x: 520, y: 30, w: 148, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (Main)', sub: 'แมกเนติกหลัก', x: 24, y: 305, w: 260, h: 186 },
            { id: 'T1', kind: 'timer', label: 'T1 (Timer)', sub: 'หน่วงเวลา Y→Δ', x: 304, y: 305, w: 224, h: 186 },
            { id: 'K3', kind: 'contactor', label: 'K3 (Star - Y)', sub: 'แมกเนติกสตาร์', x: 548, y: 305, w: 196, h: 186 },
            { id: 'K2', kind: 'contactor', label: 'K2 (Delta - Δ)', sub: 'แมกเนติกเดลต้า', x: 764, y: 305, w: 196, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 58, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 114, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 192, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 232, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 272, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 312, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 398, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 462, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 562, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 626, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            // K1
            { id: 'K1_13', comp: 'K1', label: '13', x: 58, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14', x: 114, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21(NC)', x: 184, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22(NC)', x: 244, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 96, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 208, y: 474 },
            // T1 (วาง 15(C) ไว้ตรงกลางระหว่าง 16(NC) และ 18(NO) เพื่อไม่ให้สัญลักษณ์คอนแทคทับกัน)
            { id: 'T1_16', comp: 'T1', label: '16(NC)', x: 348, y: 340 },
            { id: 'T1_15', comp: 'T1', label: '15(C)', x: 416, y: 340 },
            { id: 'T1_18', comp: 'T1', label: '18(NO)', x: 484, y: 340 },
            { id: 'T1_A1', comp: 'T1', label: 'A1', x: 368, y: 474 },
            { id: 'T1_A2', comp: 'T1', label: 'A2', x: 464, y: 474 },
            // K3 (Star)
            { id: 'K3_21', comp: 'K3', label: '21(NC)', x: 600, y: 340 },
            { id: 'K3_22', comp: 'K3', label: '22(NC)', x: 692, y: 340 },
            { id: 'K3_A1', comp: 'K3', label: 'A1', x: 600, y: 474 },
            { id: 'K3_A2', comp: 'K3', label: 'A2', x: 692, y: 474 },
            // K2 (Delta)
            { id: 'K2_21', comp: 'K2', label: '21(NC)', x: 816, y: 340 },
            { id: 'K2_22', comp: 'K2', label: '22(NC)', x: 908, y: 340 },
            { id: 'K2_A1', comp: 'K2', label: 'A1', x: 816, y: 474 },
            { id: 'K2_A2', comp: 'K2', label: 'A2', x: 908, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' },
            { id: 'c_T1_NC', from: 'T1_15', to: 'T1_16', type: 'timer_nc' },
            { id: 'c_T1_NO', from: 'T1_15', to: 'T1_18', type: 'timer_no' },
            { id: 'c_K3_NC', from: 'K3_21', to: 'K3_22', type: 'coil_nc', coil: 'K3' },
            { id: 'c_K2_NC', from: 'K2_21', to: 'K2_22', type: 'coil_nc', coil: 'K2' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (Main)' },
            { id: 'T1', a1: 'T1_A1', a2: 'T1_A2', name: 'T1 (Timer)' },
            { id: 'K3', a1: 'K3_A1', a2: 'K3_A2', name: 'K3 (Star)' },
            { id: 'K2', a1: 'K2_A1', a2: 'K2_A2', name: 'K2 (Delta)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'S2_4', to: 'K1_14', color: 'live' },
            { from: 'S2_4', to: 'K1_A1', color: 'live' },
            { from: 'K1_14', to: 'T1_A1', color: 'live' },
            { from: 'K1_14', to: 'T1_15', color: 'live' },
            // Star path: T1(16 NC) -> K2(21-22 NC Interlock) -> K3(A1)
            { from: 'T1_16', to: 'K2_21', color: 'live' },
            { from: 'K2_22', to: 'K3_A1', color: 'live' },
            // Delta path: T1(18 NO) -> K3(21-22 NC Interlock) -> K2(A1)
            { from: 'T1_18', to: 'K3_21', color: 'live' },
            { from: 'K3_22', to: 'K2_A1', color: 'live' },
            // Coil neutral bus
            { from: 'K1_A2', to: 'T1_A2', color: 'neutral' },
            { from: 'T1_A2', to: 'K3_A2', color: 'neutral' },
            { from: 'K3_A2', to: 'K2_A2', color: 'neutral' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps: H1 (RUN), H2 (STOP), H3 (TRIP)
            { from: 'K1_A1', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (วงจรหลัก K1 + Self-holding): ต่อ L → F2(95), F2(96) → S1(1), S1(2) → S2(3), ขนาน S2 ด้วย K1(13-14) และต่อ S2(4) → K1(A1)',
            'ขั้นที่ 2 (จ่ายไฟเข้า Timer T1): ต่อจากจุดหลังปุ่มสตาร์ท K1(14) → T1(A1) และ K1(14) → ขั้วร่วม T1(15)',
            'ขั้นที่ 3 (แขนง Star K3 & Delta K2 ผ่าน Interlock): ต่อ T1(16 NC) → K2(21-22) → K3(A1) และ T1(18 NO) → K3(21-22) → K2(A1) พร้อมต่อ A2 ของทุกตัวเข้า N',
            'ขั้นที่ 4 (หลอดไฟเขียว RUN & แดง STOP): ต่อ K1(A1) → H1(X1) และต่อ F2(96) → K1(21-22 NC) → H2(X1)',
            'ขั้นที่ 5 (หลอดไฟเหลือง TRIP & นิวทรัลหลอด): จัมพ์ F2(95) → F2(97 NO), ต่อ F2(98) → H3(X1) แล้วรวมสาย X2 ของ H1, H2, H3 กลับเข้าขั้ว N'
        ],
        wiringSteps: [
            {
                id: 'star_delta_step_1',
                stepNo: 1,
                title: 'สายเมนและอุปกรณ์ป้องกัน',
                principle: 'ไฟควบคุมผ่านหน้าสัมผัสป้องกันโอเวอร์โหลดก่อนเข้าสู่ปุ่มหยุด เมื่อโอเวอร์โหลดทริป ทุกคอยล์จึงหยุดพร้อมกัน',
                componentIds: ['PWR', 'F2', 'S1'],
                requiredConnections: [
                    { from: 'L', to: 'F2_95' },
                    { from: 'F2_96', to: 'S1_1' }
                ]
            },
            {
                id: 'star_delta_step_2',
                stepNo: 2,
                title: 'คอนแทคเตอร์หลัก K1 และวงจรล็อกสถานะ',
                principle: 'ปุ่ม START สั่งคอยล์ K1 และหน้าสัมผัสช่วย NO ของ K1 ต่อขนานกับปุ่มเพื่อรักษาการทำงานหลังปล่อยปุ่ม',
                componentIds: ['S1', 'S2', 'K1', 'PWR'],
                requiredConnections: [
                    { from: 'S1_2', to: 'S2_3' },
                    { from: 'S2_4', to: 'K1_A1' },
                    { from: 'S2_3', to: 'K1_13' },
                    { from: 'S2_4', to: 'K1_14' },
                    { from: 'K1_A2', to: 'N' }
                ]
            },
            {
                id: 'star_delta_step_3',
                stepNo: 3,
                title: 'ไทเมอร์ T1',
                principle: 'จุดหลังหน้าสัมผัสล็อกของ K1 จ่ายไฟให้คอยล์ไทเมอร์และขั้วร่วมของหน้าสัมผัสไทเมอร์ จึงเริ่มจับเวลาพร้อมกับ K1',
                componentIds: ['K1', 'T1'],
                requiredConnections: [
                    { from: 'K1_14', to: 'T1_A1' },
                    { from: 'K1_14', to: 'T1_15' },
                    { from: 'K1_A2', to: 'T1_A2' }
                ]
            },
            {
                id: 'star_delta_step_4',
                stepNo: 4,
                title: 'แขนง Star (K3) ผ่านอินเตอร์ล็อก',
                principle: 'หน้าสัมผัส NC ของไทเมอร์จ่ายคอยล์ Star ระหว่างออกตัว โดยผ่านหน้าสัมผัส NC ของคอนแทคเตอร์ Delta เพื่อไม่ให้ทำงานพร้อมกัน',
                componentIds: ['T1', 'K2', 'K3'],
                requiredConnections: [
                    { from: 'T1_16', to: 'K2_21' },
                    { from: 'K2_22', to: 'K3_A1' },
                    { from: 'T1_A2', to: 'K3_A2' }
                ]
            },
            {
                id: 'star_delta_step_5',
                stepNo: 5,
                title: 'แขนง Delta (K2) ผ่านอินเตอร์ล็อก',
                principle: 'เมื่อครบเวลา หน้าสัมผัส NO ของไทเมอร์จ่ายคอยล์ Delta โดยผ่านหน้าสัมผัส NC ของคอนแทคเตอร์ Star เพื่อรอให้ Star ปลดก่อน',
                componentIds: ['T1', 'K3', 'K2'],
                requiredConnections: [
                    { from: 'T1_18', to: 'K3_21' },
                    { from: 'K3_22', to: 'K2_A1' },
                    { from: 'K3_A2', to: 'K2_A2' }
                ]
            },
            {
                id: 'star_delta_step_6',
                stepNo: 6,
                title: 'หลอดแสดงสถานะ RUN และ STOP',
                principle: 'หลอด RUN ต่อขนานกับคอยล์ K1 ส่วนหลอด STOP แสดงสถานะผ่านหน้าสัมผัสช่วย NC ของ K1',
                componentIds: ['K1', 'H1', 'F2', 'H2'],
                requiredConnections: [
                    { from: 'K1_A1', to: 'H1_X1' },
                    { from: 'F2_96', to: 'K1_21' },
                    { from: 'K1_22', to: 'H2_X1' }
                ]
            },
            {
                id: 'star_delta_step_7',
                stepNo: 7,
                title: 'หลอด TRIP และสายนิวทรัล',
                principle: 'ใช้หน้าสัมผัสแจ้งเตือนของโอเวอร์โหลดควบคุมหลอด TRIP และจัดทางกลับสายนิวทรัลของหลอดแสดงสถานะ',
                componentIds: ['F2', 'H3', 'H1', 'H2', 'PWR'],
                requiredConnections: [
                    { from: 'F2_95', to: 'F2_97' },
                    { from: 'F2_98', to: 'H3_X1' },
                    { from: 'H1_X2', to: 'H2_X2' },
                    { from: 'H2_X2', to: 'H3_X2' },
                    { from: 'H1_X2', to: 'N' }
                ]
            }
        ]
    },
    {
        id: 'water_pump',
        number: '04',
        category: 'ระบบอัตโนมัติและปั๊มน้ำ',
        difficulty: 'ขั้นสูง',
        shortTitle: 'ปั๊มน้ำ MAN/AUTO + Dry-Run',
        title: 'วงจรควบคุมปั๊มน้ำ MAN/AUTO พร้อมป้องกันน้ำแห้ง (Flow_SW + Float_SW + Timer T1 + ALARM)',
        description: 'ฝึกต่อวงจรปั๊มน้ำ 2 โหมด (MAN/AUTO) ทำงานร่วมกับรีเลย์ R1 (Flow_SW 24VAC), R2 (Float_SW 24VAC), Timer T1 (8-5 NC / 1-3 NO) ตัดปั๊มและแจ้งเตือน ALARM เมื่อน้ำแห้ง',
        howItWorks: 'เลือกโหมดควบคุมด้วยมือ (MAN) หรืออัตโนมัติ (AUTO) ตามระดับน้ำจากลูกลอย หากปั๊มเดินแล้วไม่มีน้ำไหลผ่าน Flow Switch เกินเวลาที่ตั้งไว้ Timer จะสั่งตัดปั๊มและแจ้งเตือน ALARM เพื่อป้องกันปั๊มไหม้',
        realWorldUse: 'ระบบสูบน้ำขึ้นถังพักอาคารสูง/หอพัก, ระบบรดน้ำเกษตรอัตโนมัติ, ปั๊มบาดาล และระบบจ่ายน้ำในโรงงานที่เสี่ยงน้ำแห้งบ่อ',
        hasReverse: false,
        hasTimer: true,
        timerLabel: 'Timer T1 (หน่วงจับน้ำแห้ง Dry-Run)',
        motorTitle: 'ปั๊มน้ำ 3 เฟส',
        motorSub: '3-Phase Water Pump',
        controls: { start: true, stop: true, reverse: false, overload: true, timer: true, selector: true, sensors: true },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Supply', x: 20, y: 30, w: 86, h: 120 },
            { id: 'F2', kind: 'overload', label: 'OL (F2)', sub: '95-96 / 97-98', x: 114, y: 30, w: 148, h: 120 },
            { id: 'SE', kind: 'selector', label: 'SE (โหมด)', sub: 'MAN / OFF / AUTO', x: 270, y: 30, w: 122, h: 120 },
            { id: 'S1', kind: 'stop', label: 'STOP', sub: 'NC 1-2', x: 400, y: 30, w: 96, h: 120 },
            { id: 'S2', kind: 'start', label: 'START', sub: 'NO 3-4', x: 504, y: 30, w: 96, h: 120 },
            { id: 'H1', kind: 'lamp', lampColor: 'green', label: 'H1 (RUN)', sub: 'เขียว ปั๊มเดิน', x: 612, y: 30, w: 84, h: 120 },
            { id: 'H2', kind: 'lamp', lampColor: 'red', label: 'H2 (OFF)', sub: 'แดง ปั๊มหยุด', x: 704, y: 30, w: 84, h: 120 },
            { id: 'H3', kind: 'lamp', lampColor: 'amber', label: 'H3 (OL)', sub: 'เหลือง ทริป', x: 796, y: 30, w: 84, h: 120 },
            { id: 'H4', kind: 'lamp', lampColor: 'red', label: 'H4 (ALARM)', sub: 'แดง น้ำแห้ง', x: 888, y: 30, w: 84, h: 120 },
            { id: 'K1', kind: 'contactor', label: 'K1 (Pump)', sub: 'แมกเนติกปั๊มน้ำ', x: 24, y: 305, w: 230, h: 186 },
            { id: 'R1', kind: 'relay', sensorKey: 'flowActive', label: 'R1 (Flow s0)', sub: 'MY2N 24VAC · 9-5 NO / 9-1 NC', x: 274, y: 305, w: 204, h: 186 },
            { id: 'R2', kind: 'relay', sensorKey: 'tankLow', label: 'R2 (Tank s1)', sub: 'MY2N 24VAC · 9-5 / 12-8 NO', x: 498, y: 305, w: 220, h: 186 },
            { id: 'T1', kind: 'timer', label: 'T1 (Dry-Run)', sub: '8-5 NC / 1-3 NO', x: 738, y: 305, w: 234, h: 186 }
        ],
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 44, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 82, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 134, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 168, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 204, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 238, y: 132 },
            { id: 'SE_M', comp: 'SE', label: 'MAN', x: 294, y: 132 },
            { id: 'SE_C', comp: 'SE', label: 'C', x: 331, y: 132 },
            { id: 'SE_A', comp: 'SE', label: 'AUTO', x: 368, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 426, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 470, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 530, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 574, y: 132 },
            // 4 Pilot Lamps
            { id: 'H1_X1', comp: 'H1', label: 'X1', x: 634, y: 132 },
            { id: 'H1_X2', comp: 'H1', label: 'X2', x: 674, y: 132 },
            { id: 'H2_X1', comp: 'H2', label: 'X1', x: 726, y: 132 },
            { id: 'H2_X2', comp: 'H2', label: 'X2', x: 766, y: 132 },
            { id: 'H3_X1', comp: 'H3', label: 'X1', x: 818, y: 132 },
            { id: 'H3_X2', comp: 'H3', label: 'X2', x: 858, y: 132 },
            { id: 'H4_X1', comp: 'H4', label: 'X1', x: 910, y: 132 },
            { id: 'H4_X2', comp: 'H4', label: 'X2', x: 950, y: 132 },
            // K1 (Pump Contactor)
            { id: 'K1_13', comp: 'K1', label: '13', x: 58, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14', x: 108, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21(NC)', x: 170, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22(NC)', x: 222, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 94, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 184, y: 474 },
            // R1 (MY2N ฐานแบน - 1C Changeover: วาง 9(C) ไว้กลางระหว่าง 1(NC) กับ 5(NO) เพื่อเห็นสัญลักษณ์ชัดเจน)
            { id: 'R1_1', comp: 'R1', label: '1(NC)', x: 314, y: 340 },
            { id: 'R1_9', comp: 'R1', label: '9(C)', x: 376, y: 340 },
            { id: 'R1_5', comp: 'R1', label: '5(NO)', x: 438, y: 340 },
            // R2 (MY2N ฐานแบน - 2NO: 9-5, 12-8)
            { id: 'R2_9', comp: 'R2', label: '9(C)', x: 530, y: 340 },
            { id: 'R2_5', comp: 'R2', label: '5(NO)', x: 580, y: 340 },
            { id: 'R2_12', comp: 'R2', label: '12(C)', x: 636, y: 340 },
            { id: 'R2_8', comp: 'R2', label: '8(NO)', x: 686, y: 340 },
            // T1 (Dry-Run On-Delay Timer: 8-5 NC, 1-3 NO)
            { id: 'T1_8', comp: 'T1', label: '8(NC)', x: 768, y: 340 },
            { id: 'T1_5', comp: 'T1', label: '5(NC)', x: 822, y: 340 },
            { id: 'T1_1', comp: 'T1', label: '1(NO)', x: 886, y: 340 },
            { id: 'T1_3', comp: 'T1', label: '3(NO)', x: 940, y: 340 },
            { id: 'T1_A1', comp: 'T1', label: 'A1(2)', x: 806, y: 474 },
            { id: 'T1_A2', comp: 'T1', label: 'A2(7)', x: 904, y: 474 }
        ],
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_SE_M', from: 'SE_C', to: 'SE_M', type: 'selector_man' },
            { id: 'c_SE_A', from: 'SE_C', to: 'SE_A', type: 'selector_auto' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' },
            { id: 'c_R1_NO', from: 'R1_9', to: 'R1_5', type: 'flow_no' },
            { id: 'c_R1_NC', from: 'R1_9', to: 'R1_1', type: 'flow_nc' },
            { id: 'c_R2_NO1', from: 'R2_9', to: 'R2_5', type: 'float_no' },
            { id: 'c_R2_NO2', from: 'R2_12', to: 'R2_8', type: 'float_no' },
            { id: 'c_T1_NC', from: 'T1_8', to: 'T1_5', type: 'timer_nc' },
            { id: 'c_T1_NO', from: 'T1_1', to: 'T1_3', type: 'timer_no' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (Pump)' },
            { id: 'T1', a1: 'T1_A1', a2: 'T1_A2', name: 'T1 (Dry-Run)' }
        ],
        lamps: [
            { id: 'H1', x1: 'H1_X1', x2: 'H1_X2', color: 'green', name: 'H1 (RUN)' },
            { id: 'H2', x1: 'H2_X1', x2: 'H2_X2', color: 'red', name: 'H2 (OFF)' },
            { id: 'H3', x1: 'H3_X1', x2: 'H3_X2', color: 'amber', name: 'H3 (OL)' },
            { id: 'H4', x1: 'H4_X1', x2: 'H4_X2', color: 'red', name: 'H4 (ALARM)' }
        ],
        solutionWires: [
            // Main supply to Selector, OL lamp, OFF lamp
            { from: 'L', to: 'SE_C', color: 'live' },
            { from: 'L', to: 'F2_97', color: 'live' },
            { from: 'L', to: 'K1_21', color: 'live' },
            // MAN mode (DOL + Self-holding -> OL NC -> K1 + RUN)
            { from: 'SE_M', to: 'S1_1', color: 'live' },
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'S2_4', to: 'K1_14', color: 'live' },
            { from: 'S2_4', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'K1_A1', color: 'live' },
            { from: 'K1_A1', to: 'H1_X1', color: 'live' },
            // AUTO mode pump branch: SE_A -> (T1 8-5 NC || R1 9-5 NO) -> R2 9-5 NO -> F2_95
            { from: 'SE_A', to: 'T1_8', color: 'live' },
            { from: 'SE_A', to: 'R1_9', color: 'live' },
            { from: 'T1_5', to: 'R1_5', color: 'live' },
            { from: 'T1_5', to: 'R2_9', color: 'live' },
            { from: 'R2_5', to: 'F2_95', color: 'live' },
            // AUTO mode Dry-Run Timer & ALARM: R1 1(NC) -> R2 12-8 NO -> T1_A1 & T1_1 -> T1_3 -> H4_X1
            { from: 'R1_1', to: 'R2_12', color: 'live' },
            { from: 'R2_8', to: 'T1_A1', color: 'live' },
            { from: 'T1_A1', to: 'T1_1', color: 'live' },
            { from: 'T1_3', to: 'H4_X1', color: 'live' },
            // OFF & OL Lamps
            { from: 'K1_22', to: 'H2_X1', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            // Neutral bus
            { from: 'K1_A2', to: 'T1_A2', color: 'neutral' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H3_X2', to: 'H4_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (โหมด MAN — เดินเครื่องด้วยมือ): ต่อ L → SE(C), SE(MAN) → STOP(1-2) → START(3-4) ขนาน K1(13-14) แล้วต่อ START(4) → OL(95-96 NC) → K1(A1) และขนานไป H1(X1)',
            'ขั้นที่ 2 (โหมด AUTO — สั่งปั๊มผ่านลูกลอย): ต่อ SE(AUTO) → T1(8 NC) และ SE(AUTO) → R1(9 C), จัมพ์ T1(5) ↔ R1(5 NO) → R2(9-5 NO) → OL(95)',
            'ขั้นที่ 3 (ป้องกันน้ำแห้ง Dry-Run Timer T1): ต่อ R1(1 NC) → R2(12-8 NO) → T1(A1) เพื่อให้ Timer เริ่มนับเมื่อน้ำพร่องแต่ยังไม่มีน้ำไหล',
            'ขั้นที่ 4 (หลอด ALARM เมื่อครบเวลา): จัมพ์ T1(A1) → T1(1 NO) และต่อ T1(3 NO) → H4(X1) เพื่อให้ไฟ ALARM ติดค้างเมื่อครบเวลาและตัดปั๊มแล้ว',
            'ขั้นที่ 5 (หลอด OFF, OL และสายนิวทรัล): ต่อ L → K1(21-22 NC) → H2(X1), ต่อ L → OL(97-98 NO) → H3(X1) และรวมสาย A2 ของ K1/T1 กับ X2 ของ H1–H4 กลับเข้า N'
        ]
    },
    {
        id: 'jogging',
        number: '05',
        category: 'ควบคุมมอเตอร์พื้นฐาน',
        difficulty: 'พื้นฐาน',
        shortTitle: 'Jogging กดติดปล่อยดับ',
        title: 'วงจรควบคุมมอเตอร์แบบ Jogging / Inching + เดินต่อเนื่อง (RUN / JOG)',
        description: 'ฝึกต่อวงจรแยกโหมดเดินต่อเนื่องผ่าน S2 (RUN + Self-Holding) และโหมดกดติด-ปล่อยดับผ่านปุ่ม S3 (JOG Double-Pole NO 3-4 / NC 1-2) สำหรับตั้งแนวเครื่องจักร',
        howItWorks: 'รองรับ 2 รูปแบบในตู้เดียว: กดปุ่ม RUN เพื่อเดินเครื่องต่อเนื่อง และกดปุ่ม JOG เพื่อขยับมอเตอร์ทีละนิดเฉพาะตอนกดค้าง เมื่อปล่อยมือมอเตอร์จะหยุดทันทีโดยไม่ล็อกค้าง',
        realWorldUse: 'การตั้งแนวชิ้นงานบนเครื่องกลึง/เครื่องกัด, การจัดตำแหน่งสายพานลำเลียง, เครื่องพิมพ์/เครื่องบรรจุภัณฑ์ และงานซ่อมบำรุงที่ต้องทดสอบขยับเครื่องสั้นๆ',
        hasReverse: false,
        hasTimer: false,
        controls: { start: true, stop: true, reverse: false, jog: true, overload: true, timer: false, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Supply', x: 20, y: 30, w: 102, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: '95-96 / 97-98', x: 132, y: 30, w: 160, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP)', sub: 'NC 1-2', x: 302, y: 30, w: 104, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (RUN)', sub: 'NO 3-4', x: 416, y: 30, w: 104, h: 120 },
            { id: 'S3', kind: 'jog', label: 'S3 (JOG)', sub: 'NC 1-2 / NO 3-4', x: 530, y: 30, w: 152, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (Main)', sub: 'Magnetic Contactor', x: 260, y: 305, w: 320, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 48, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 94, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 156, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 192, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 230, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 268, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 332, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 376, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 446, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 490, y: 132 },
            { id: 'S3_1', comp: 'S3', label: '1(NC)', x: 552, y: 132 },
            { id: 'S3_2', comp: 'S3', label: '2(NC)', x: 588, y: 132 },
            { id: 'S3_3', comp: 'S3', label: '3(NO)', x: 626, y: 132 },
            { id: 'S3_4', comp: 'S3', label: '4(NO)', x: 662, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            { id: 'K1_13', comp: 'K1', label: '13(NO)', x: 308, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14(NO)', x: 376, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21(NC)', x: 464, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22(NC)', x: 532, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 360, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 480, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_S3_NC', from: 'S3_1', to: 'S3_2', type: 'jog_nc' },
            { id: 'c_S3_NO', from: 'S3_3', to: 'S3_4', type: 'jog_no' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (Main)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            // แขนง Self-Holding ผ่าน S3(1-2 NC) เพื่อตัดล็อกเวลา JOG
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'K1_14', to: 'S3_1', color: 'live' },
            { from: 'S3_2', to: 'S2_4', color: 'live' },
            // แขนง JOG ตรงผ่าน S3(3-4 NO)
            { from: 'S2_3', to: 'S3_3', color: 'live' },
            { from: 'S3_4', to: 'K1_A1', color: 'live' },
            { from: 'S2_4', to: 'K1_A1', color: 'live' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps
            { from: 'K1_A1', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (สายเมนเข้าอุปกรณ์ป้องกัน): ต่อ L → F2(95), F2(96) → S1(1) และ S1(2) → S2(3)',
            'ขั้นที่ 2 (เดินต่อเนื่อง RUN): ต่อ S2(4) → K1(A1) และ K1(A2) → N',
            'ขั้นที่ 3 (ล็อกสถานะผ่าน JOG NC): ต่อ S2(3) → K1(13), K1(14) → S3(1 NC) และ S3(2 NC) → S2(4) เพื่อให้ JOG ตัดล็อกได้',
            'ขั้นที่ 4 (ปุ่ม JOG กดติดปล่อยดับ): ต่อ S2(3) → S3(3 NO) และ S3(4 NO) → K1(A1)',
            'ขั้นที่ 5 (หลอดไฟ H1/H2/H3): ต่อ K1(A1) → H1(X1), F2(96) → K1(21-22 NC) → H2(X1), F2(95) → F2(97-98) → H3(X1) และรวม X2 เข้า N'
        ]
    },
    {
        id: 'sequential',
        number: '06',
        category: 'ระบบอัตโนมัติและปั๊มน้ำ',
        difficulty: 'กลาง',
        shortTitle: 'สตาร์ทเรียงลำดับ M1→M2',
        title: 'วงจรสตาร์ทมอเตอร์เรียงลำดับอัตโนมัติ (Auto Sequential Control: K1 → Timer T1 → K2)',
        description: 'ฝึกต่อวงจรสายพานลำเลียง 2 ตัว: กด START แล้วมอเตอร์ตัวที่ 1 (K1) เดินทันทีพร้อมนับเวลา Timer T1 เมื่อครบเวลาสั่งมอเตอร์ตัวที่ 2 (K2) เดินตามอัตโนมัติ',
        howItWorks: 'กด START ครั้งเดียวมอเตอร์ตัวที่ 1 จะเริ่มเดินก่อนพร้อมให้ Timer นับเวลาหน่วง เมื่อครบเวลาจึงสั่งสตาร์ทมอเตอร์ตัวที่ 2 ตามอัตโนมัติ เพื่อลดกระแสพีคและป้องกันวัสดุติดขัดระหว่างเครื่อง',
        realWorldUse: 'ระบบสายพานลำเลียงหลายช่วงในโรงงานผลิต/โรงสี, พัดลมระบายความร้อน+เครื่องจักรหลัก, และระบบป้อนวัตถุดิบที่ต้องให้เครื่องปลายทางเดินก่อน',
        hasReverse: false,
        hasTimer: true,
        timerLabel: 'Timer T1 (หน่วงสตาร์ท M2 หลัง M1)',
        motorTitle: 'มอเตอร์ M1 + M2',
        motorSub: 'Sequential Conveyors',
        controls: { start: true, stop: true, reverse: false, overload: true, timer: true, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Control Supply', x: 24, y: 30, w: 124, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: 'NC 95-96 / NO 97-98', x: 164, y: 30, w: 176, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP)', sub: 'NC 1-2', x: 356, y: 30, w: 148, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (START)', sub: 'NO 3-4', x: 520, y: 30, w: 148, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (Motor 1)', sub: 'สายพานตัวที่ 1 · 13-14 NO · 21-22 NC', x: 40, y: 305, w: 280, h: 186 },
            { id: 'T1', kind: 'timer', label: 'T1 (Timer)', sub: 'หน่วงเวลา M1 → M2', x: 356, y: 305, w: 248, h: 186 },
            { id: 'K2', kind: 'contactor', label: 'K2 (Motor 2)', sub: 'สายพานตัวที่ 2 · 13-14 NO', x: 640, y: 305, w: 280, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 58, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 114, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 192, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 232, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 272, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 312, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 398, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 462, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 562, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 626, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            { id: 'K1_13', comp: 'K1', label: '13(NO)', x: 84, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14(NO)', x: 148, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21(NC)', x: 214, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22(NC)', x: 278, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 120, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 240, y: 474 },
            { id: 'T1_15', comp: 'T1', label: '15(C)', x: 432, y: 340 },
            { id: 'T1_18', comp: 'T1', label: '18(NO)', x: 528, y: 340 },
            { id: 'T1_A1', comp: 'T1', label: 'A1', x: 432, y: 474 },
            { id: 'T1_A2', comp: 'T1', label: 'A2', x: 528, y: 474 },
            { id: 'K2_13', comp: 'K2', label: '13(NO)', x: 720, y: 340 },
            { id: 'K2_14', comp: 'K2', label: '14(NO)', x: 840, y: 340 },
            { id: 'K2_A1', comp: 'K2', label: 'A1', x: 720, y: 474 },
            { id: 'K2_A2', comp: 'K2', label: 'A2', x: 840, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' },
            { id: 'c_T1_NO', from: 'T1_15', to: 'T1_18', type: 'timer_no' },
            { id: 'c_K2_NO', from: 'K2_13', to: 'K2_14', type: 'coil_no', coil: 'K2' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (M1)' },
            { id: 'T1', a1: 'T1_A1', a2: 'T1_A2', name: 'T1 (Timer)' },
            { id: 'K2', a1: 'K2_A1', a2: 'K2_A2', name: 'K2 (M2)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'S2_4', to: 'K1_14', color: 'live' },
            { from: 'S2_4', to: 'K1_A1', color: 'live' },
            // จ่ายไฟให้ Timer T1 พร้อม K1 และต่อแขนง T1(15-18 NO) -> K2(A1)
            { from: 'K1_14', to: 'T1_A1', color: 'live' },
            { from: 'K1_14', to: 'T1_15', color: 'live' },
            { from: 'T1_18', to: 'K2_A1', color: 'live' },
            // นิวทรัลคอยล์
            { from: 'K1_A2', to: 'T1_A2', color: 'neutral' },
            { from: 'T1_A2', to: 'K2_A2', color: 'neutral' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps
            { from: 'K1_A1', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (วงจรมอเตอร์ตัวที่ 1 — K1): ต่อ L → F2(95-96) → S1(1-2) → S2(3-4) ขนาน K1(13-14) → K1(A1)',
            'ขั้นที่ 2 (ไทเมอร์ T1 หน่วงเวลา): จัมพ์ไฟจากหลังปุ่มสตาร์ท K1(14) → T1(A1) และ K1(14) → T1(15 C)',
            'ขั้นที่ 3 (มอเตอร์ตัวที่ 2 — K2): ต่อจากขั้วหน่วงเวลาเปิด T1(18 NO) → K2(A1) และรวมสาย A2 ของ K1, T1, K2 กลับเข้า N',
            'ขั้นที่ 4 (หลอดไฟ RUN/STOP/TRIP): ต่อ K1(A1) → H1(X1), F2(96) → K1(21-22 NC) → H2(X1), F2(95) → F2(97-98) → H3(X1) และรวม X2 เข้า N'
        ]
    },
    {
        id: 'two_station',
        number: '07',
        category: 'ควบคุมมอเตอร์พื้นฐาน',
        difficulty: 'พื้นฐาน',
        shortTitle: 'ควบคุม 2 จุด (2-Station)',
        title: 'วงจรควบคุมมอเตอร์จาก 2 จุด (2-Station Start/Stop Control)',
        description: 'ฝึกต่อปุ่มหยุด STOP 2 จุด (S1, S3) แบบอนุกรมกัน และปุ่มสตาร์ท START 2 จุด (S2, S4) แบบขนานกันพร้อมหน้าสัมผัสล็อกสถานะ K1(13-14) และหลอดไฟ H1/H2/H3',
        howItWorks: 'สั่งเปิดหรือหยุดมอเตอร์ได้จากทั้งหน้าตู้คอนโทรลและสวิตช์ระยะไกล โดยปุ่ม STOP ทั้ง 2 จุดต่ออนุกรมกัน (กดจุดไหนก็ตัดไฟทันที) และปุ่ม START ทั้ง 2 จุดต่อขนานกันเพื่อสั่งเดินเครื่องได้ทั้งสองฝั่ง',
        realWorldUse: 'สายพานลำเลียงยาวที่มีปุ่มกดหัว-ท้าย, เครื่องจักรขนาดใหญ่ที่มีผู้ปฏิบัติงาน 2 ฝั่ง, และปั๊มน้ำที่ควบคุมได้ทั้งหน้าห้องเครื่องและชั้นบนอาคาร',
        hasReverse: false,
        hasTimer: false,
        controls: { start: true, stop: true, reverse: false, twoStation: true, overload: true, timer: false, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Supply', x: 16, y: 30, w: 90, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: '95-96 / 97-98', x: 114, y: 30, w: 146, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP 1)', sub: 'NC 1-2', x: 268, y: 30, w: 96, h: 120 },
            { id: 'S3', kind: 'stop', label: 'S3 (STOP 2)', sub: 'NC 1-2', x: 372, y: 30, w: 96, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (START 1)', sub: 'NO 3-4', x: 476, y: 30, w: 96, h: 120 },
            { id: 'S4', kind: 'start', label: 'S4 (START 2)', sub: 'NO 3-4', x: 580, y: 30, w: 96, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (Main)', sub: 'Magnetic Contactor', x: 260, y: 305, w: 320, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 42, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 80, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 134, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 168, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 204, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 238, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 294, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 338, y: 132 },
            { id: 'S3_1', comp: 'S3', label: '1', x: 398, y: 132 },
            { id: 'S3_2', comp: 'S3', label: '2', x: 442, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 502, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 546, y: 132 },
            { id: 'S4_3', comp: 'S4', label: '3', x: 606, y: 132 },
            { id: 'S4_4', comp: 'S4', label: '4', x: 650, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            { id: 'K1_13', comp: 'K1', label: '13(NO)', x: 308, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14(NO)', x: 376, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21(NC)', x: 464, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22(NC)', x: 532, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 360, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 480, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S3', from: 'S3_1', to: 'S3_2', type: 'stop2_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_S4', from: 'S4_3', to: 'S4_4', type: 'start2_no' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (Main)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            // อนุกรม STOP 1 (S1) -> STOP 2 (S3)
            { from: 'S1_2', to: 'S3_1', color: 'live' },
            // ขนาน START 1 (S2) || START 2 (S4) || K1 (13-14)
            { from: 'S3_2', to: 'S2_3', color: 'live' },
            { from: 'S2_3', to: 'S4_3', color: 'live' },
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'S2_4', to: 'S4_4', color: 'live' },
            { from: 'S2_4', to: 'K1_14', color: 'live' },
            { from: 'S2_4', to: 'K1_A1', color: 'live' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps
            { from: 'K1_A1', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (อนุกรมปุ่มหยุด 2 จุด): ต่อ L → F2(95-96) → S1(1-2) → S3(1-2) เพื่อให้กดหยุดจากจุดไหนก็ตัดวงจรได้',
            'ขั้นที่ 2 (ขนานปุ่มสตาร์ท 2 จุด): ต่อ S3(2) → S2(3) และ S2(3) → S4(3), แล้วรวมขาออก S2(4) ↔ S4(4) → K1(A1)',
            'ขั้นที่ 3 (ล็อกสถานะ Self-Holding): ต่อขนาน K1(13-14) กับปุ่มสตาร์ท คือ S2(3) → K1(13) และ S2(4) → K1(14) พร้อมต่อ K1(A2) → N',
            'ขั้นที่ 4 (หลอดไฟ H1/H2/H3): ต่อ K1(A1) → H1(X1), F2(96) → K1(21-22 NC) → H2(X1), F2(95) → F2(97-98) → H3(X1) และรวม X2 เข้า N'
        ]
    },
    {
        id: 'limit_switch',
        number: '08',
        category: 'ควบคุมมอเตอร์พื้นฐาน',
        difficulty: 'กลาง',
        shortTitle: 'ประตูไฟฟ้า / Limit Switch',
        title: 'วงจรประตูรั้วไฟฟ้า / รอกเครน (FWD/REV + Limit Switch LS1/LS2)',
        description: 'ฝึกต่อวงจรกลับทางหมุน K1 (FWD) / K2 (REV) พร้อมอนุกรมลิมิตสวิตช์ตัดสุดทาง LS1 (NC) และ LS2 (NC) เพื่อหยุดมอเตอร์อัตโนมัติเมื่อชนสุดระยะ',
        howItWorks: 'ทำงานแบบกลับทางหมุนพร้อม NC Interlock โดยเพิ่ม Limit Switch LS1 (NC) อนุกรมในแขนงเดินหน้า K1 และ LS2 (NC) ในแขนงถอยหลัง K2 เมื่อเคลื่อนที่ชนสุดทางด้านใด สวิตช์จะเปิดวงจรตัดเฉพาะทิศทางนั้นทันที แต่ยังสั่งเดินกลับทางตรงข้ามได้',
        realWorldUse: 'ประตูรั้ว/ประตูม้วนโรงงานอัตโนมัติ, รอกไฟฟ้า/เครนยกของ (ตัดสุดทางขึ้น-ลง), โต๊ะงานเครื่องกัด/เครื่องไส และลิฟต์ขนส่งสินค้า',
        hasReverse: true,
        hasTimer: false,
        controls: { start: true, stop: true, reverse: true, limitSwitches: true, overload: true, timer: false, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220V', sub: 'Supply', x: 16, y: 30, w: 72, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: '95-96/97-98', x: 94, y: 30, w: 128, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP)', sub: 'NC 1-2', x: 228, y: 30, w: 78, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (FWD)', sub: 'NO 3-4', x: 312, y: 30, w: 78, h: 120 },
            { id: 'S3', kind: 'reverse', label: 'S3 (REV)', sub: 'NO 3-4', x: 396, y: 30, w: 78, h: 120 },
            { id: 'LS1', kind: 'limit', label: 'LS1 (FWD)', sub: 'NC 1-2 สุดทาง', x: 480, y: 30, w: 96, h: 120 },
            { id: 'LS2', kind: 'limit', label: 'LS2 (REV)', sub: 'NC 1-2 สุดทาง', x: 582, y: 30, w: 98, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (FWD)', sub: 'หมุนเดินหน้า · 13-14 NO · 21-22/31-32 NC · 43-44 NO', x: 24, y: 305, w: 456, h: 186 },
            { id: 'K2', kind: 'contactor', label: 'K2 (REV)', sub: 'หมุนถอยหลัง · 13-14 NO · 21-22/31-32 NC · 43-44 NO', x: 504, y: 305, w: 456, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 36, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 68, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 112, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 142, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 174, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 204, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 248, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 286, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 332, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 370, y: 132 },
            { id: 'S3_3', comp: 'S3', label: '3', x: 416, y: 132 },
            { id: 'S3_4', comp: 'S3', label: '4', x: 454, y: 132 },
            { id: 'LS1_1', comp: 'LS1', label: '1', x: 506, y: 132 },
            { id: 'LS1_2', comp: 'LS1', label: '2', x: 550, y: 132 },
            { id: 'LS2_1', comp: 'LS2', label: '1', x: 608, y: 132 },
            { id: 'LS2_2', comp: 'LS2', label: '2', x: 654, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            // K1 terminals
            { id: 'K1_13', comp: 'K1', label: '13', x: 56, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14', x: 108, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21', x: 168, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22', x: 220, y: 340 },
            { id: 'K1_31', comp: 'K1', label: '31', x: 280, y: 340 },
            { id: 'K1_32', comp: 'K1', label: '32', x: 332, y: 340 },
            { id: 'K1_43', comp: 'K1', label: '43', x: 392, y: 340 },
            { id: 'K1_44', comp: 'K1', label: '44', x: 444, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 180, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 320, y: 474 },
            // K2 terminals
            { id: 'K2_13', comp: 'K2', label: '13', x: 536, y: 340 },
            { id: 'K2_14', comp: 'K2', label: '14', x: 588, y: 340 },
            { id: 'K2_21', comp: 'K2', label: '21', x: 648, y: 340 },
            { id: 'K2_22', comp: 'K2', label: '22', x: 700, y: 340 },
            { id: 'K2_31', comp: 'K2', label: '31', x: 760, y: 340 },
            { id: 'K2_32', comp: 'K2', label: '32', x: 812, y: 340 },
            { id: 'K2_43', comp: 'K2', label: '43', x: 872, y: 340 },
            { id: 'K2_44', comp: 'K2', label: '44', x: 924, y: 340 },
            { id: 'K2_A1', comp: 'K2', label: 'A1', x: 660, y: 474 },
            { id: 'K2_A2', comp: 'K2', label: 'A2', x: 800, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_S3', from: 'S3_3', to: 'S3_4', type: 'rev_no' },
            { id: 'c_LS1', from: 'LS1_1', to: 'LS1_2', type: 'ls1_nc' },
            { id: 'c_LS2', from: 'LS2_1', to: 'LS2_2', type: 'ls2_nc' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K1_NC2', from: 'K1_31', to: 'K1_32', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K1_NO2', from: 'K1_43', to: 'K1_44', type: 'coil_no', coil: 'K1' },
            { id: 'c_K2_NO', from: 'K2_13', to: 'K2_14', type: 'coil_no', coil: 'K2' },
            { id: 'c_K2_NC', from: 'K2_21', to: 'K2_22', type: 'coil_nc', coil: 'K2' },
            { id: 'c_K2_NC2', from: 'K2_31', to: 'K2_32', type: 'coil_nc', coil: 'K2' },
            { id: 'c_K2_NO2', from: 'K2_43', to: 'K2_44', type: 'coil_no', coil: 'K2' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (FWD)' },
            { id: 'K2', a1: 'K2_A1', a2: 'K2_A2', name: 'K2 (REV)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            { from: 'S2_3', to: 'S3_3', color: 'live' },
            // แขนง FWD (K1): S2 || K1(13-14) -> LS1(1-2 NC) -> K2(21-22 NC) -> K1(A1)
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'S2_4', to: 'K1_14', color: 'live' },
            { from: 'S2_4', to: 'LS1_1', color: 'live' },
            { from: 'LS1_2', to: 'K2_21', color: 'live' },
            { from: 'K2_22', to: 'K1_A1', color: 'live' },
            // แขนง REV (K2): S3 || K2(13-14) -> LS2(1-2 NC) -> K1(21-22 NC) -> K2(A1)
            { from: 'S3_3', to: 'K2_13', color: 'live' },
            { from: 'S3_4', to: 'K2_14', color: 'live' },
            { from: 'S3_4', to: 'LS2_1', color: 'live' },
            { from: 'LS2_2', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'K2_A1', color: 'live' },
            // นิวทรัลคอยล์
            { from: 'K1_A2', to: 'K2_A2', color: 'neutral' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps: H1 (RUN), H2 (STOP), H3 (TRIP)
            { from: 'F2_96', to: 'K1_43', color: 'live' },
            { from: 'K1_43', to: 'K2_43', color: 'live' },
            { from: 'K1_44', to: 'K2_44', color: 'live' },
            { from: 'K1_44', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_31', color: 'live' },
            { from: 'K1_32', to: 'K2_31', color: 'live' },
            { from: 'K2_32', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (สายเมนหลัก): ต่อ L → F2(95-96) → S1(1-2) → S2(3) และจัมพ์ S2(3) → S3(3)',
            'ขั้นที่ 2 (แขนง FWD + ลิมิต LS1): ต่อขนาน S2(3-4) กับ K1(13-14) จากนั้นต่อ S2(4) → LS1(1-2 NC) → K2(21-22 NC) → K1(A1)',
            'ขั้นที่ 3 (แขนง REV + ลิมิต LS2): ต่อขนาน S3(3-4) กับ K2(13-14) จากนั้นต่อ S3(4) → LS2(1-2 NC) → K1(21-22 NC) → K2(A1) และรวม A2 เข้า N',
            'ขั้นที่ 4 (หลอดไฟ RUN/STOP/TRIP): ขนาน K1(43-44) || K2(43-44) เข้า H1(X1), อนุกรม K1(31-32) → K2(31-32) เข้า H2(X1), ต่อ F2(97-98) เข้า H3(X1) และรวม X2 เข้า N'
        ]
    },
    {
        id: 'manual_sequential',
        number: '09',
        category: 'ระบบอัตโนมัติและปั๊มน้ำ',
        difficulty: 'กลาง',
        shortTitle: 'สตาร์ทเรียงลำดับด้วยมือ',
        title: 'วงจรสตาร์ทมอเตอร์เรียงลำดับด้วยมือ (Manual Sequential Control: M1 → M2)',
        description: 'ฝึกต่อวงจรล็อกลำดับการสตาร์ทด้วยมือ: มอเตอร์ตัวที่ 2 (K2) จะกดสตาร์ทผ่าน S4 ได้ก็ต่อเมื่อมอเตอร์ตัวที่ 1 (K1) เดินเครื่องแล้วเท่านั้น (ผ่านเงื่อนไข K1 43-44 NO)',
        howItWorks: 'บังคับลำดับความปลอดภัยให้ผู้ควบคุมต้องสตาร์ทเครื่องตัวที่ 1 (เช่น ปั๊มน้ำมันหล่อลื่นหรือพัดลมระบายความร้อน) ก่อนเสมอ โดยนำหน้าสัมผัสช่วย K1 (43-44 NO) มาอนุกรมหน้าปุ่มสตาร์ท S4 ของเครื่องตัวที่ 2 และกด STOP ตัวเดียวตัดทั้งระบบ',
        realWorldUse: 'ปั๊มน้ำมันหล่อลื่น + มอเตอร์เครื่องอัดอากาศ/เครื่องกลึง, พัดลมดูดฝุ่น + เครื่องเลื่อยไม้, และปั๊มน้ำหล่อเย็น + คอมเพรสเซอร์ชิลเลอร์',
        hasReverse: false,
        hasTimer: false,
        motorTitle: 'มอเตอร์ M1 + M2',
        motorSub: 'Manual Sequential',
        controls: { start: true, stop: true, reverse: false, startM2: true, overload: true, timer: false, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Supply', x: 20, y: 30, w: 102, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: '95-96 / 97-98', x: 132, y: 30, w: 164, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP)', sub: 'NC 1-2', x: 306, y: 30, w: 114, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (ST M1)', sub: 'NO 3-4', x: 430, y: 30, w: 114, h: 120 },
            { id: 'S4', kind: 'start', label: 'S4 (ST M2)', sub: 'NO 3-4', x: 554, y: 30, w: 114, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (Motor 1)', sub: 'เครื่องหลัก · 13-14 NO · 21-22 NC · 43-44 NO', x: 60, y: 305, w: 380, h: 186 },
            { id: 'K2', kind: 'contactor', label: 'K2 (Motor 2)', sub: 'เครื่องรอง · 13-14 NO · 21-22 NC', x: 520, y: 305, w: 380, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 48, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 94, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 156, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 194, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 234, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 272, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 338, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 388, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 462, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 512, y: 132 },
            { id: 'S4_3', comp: 'S4', label: '3', x: 586, y: 132 },
            { id: 'S4_4', comp: 'S4', label: '4', x: 636, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            // K1 terminals
            { id: 'K1_13', comp: 'K1', label: '13(NO)', x: 104, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14(NO)', x: 164, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21(NC)', x: 232, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22(NC)', x: 292, y: 340 },
            { id: 'K1_43', comp: 'K1', label: '43(NO)', x: 354, y: 340 },
            { id: 'K1_44', comp: 'K1', label: '44(NO)', x: 410, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 180, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 320, y: 474 },
            // K2 terminals
            { id: 'K2_13', comp: 'K2', label: '13(NO)', x: 590, y: 340 },
            { id: 'K2_14', comp: 'K2', label: '14(NO)', x: 680, y: 340 },
            { id: 'K2_21', comp: 'K2', label: '21(NC)', x: 760, y: 340 },
            { id: 'K2_22', comp: 'K2', label: '22(NC)', x: 840, y: 340 },
            { id: 'K2_A1', comp: 'K2', label: 'A1', x: 640, y: 474 },
            { id: 'K2_A2', comp: 'K2', label: 'A2', x: 780, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_S4', from: 'S4_3', to: 'S4_4', type: 'start2_no' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K1_NO2', from: 'K1_43', to: 'K1_44', type: 'coil_no', coil: 'K1' },
            { id: 'c_K2_NO', from: 'K2_13', to: 'K2_14', type: 'coil_no', coil: 'K2' },
            { id: 'c_K2_NC', from: 'K2_21', to: 'K2_22', type: 'coil_nc', coil: 'K2' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (M1)' },
            { id: 'K2', a1: 'K2_A1', a2: 'K2_A2', name: 'K2 (M2)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            // แขนง M1 (K1) + Self-holding
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'S2_4', to: 'K1_14', color: 'live' },
            { from: 'S2_4', to: 'K1_A1', color: 'live' },
            // แขนง M2 (K2): ผ่านเงื่อนไข K1(43-44 NO) -> S4 || K2(13-14) -> K2(A1)
            { from: 'S1_2', to: 'K1_43', color: 'live' },
            { from: 'K1_44', to: 'S4_3', color: 'live' },
            { from: 'S4_3', to: 'K2_13', color: 'live' },
            { from: 'S4_4', to: 'K2_14', color: 'live' },
            { from: 'S4_4', to: 'K2_A1', color: 'live' },
            // นิวทรัลคอยล์
            { from: 'K1_A2', to: 'K2_A2', color: 'neutral' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps
            { from: 'K1_A1', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (วงจรมอเตอร์ตัวที่ 1 — K1): ต่อ L → F2(95-96) → S1(1-2) → S2(3-4) ขนาน K1(13-14) → K1(A1)',
            'ขั้นที่ 2 (เงื่อนไขล็อกลำดับ M1→M2): จัมพ์ไฟจาก S1(2) → K1(43-44 NO) → S4(3) เพื่อให้ S4 รับไฟได้เฉพาะตอน K1 เดินแล้ว',
            'ขั้นที่ 3 (วงจรมอเตอร์ตัวที่ 2 — K2): ต่อขนาน S4(3-4) กับ K2(13-14) → K2(A1) แล้วรวมสาย A2 ของ K1 และ K2 กลับเข้า N',
            'ขั้นที่ 4 (หลอดไฟ RUN/STOP/TRIP): ต่อ K1(A1) → H1(X1), F2(96) → K1(21-22 NC) → H2(X1), F2(95) → F2(97-98) → H3(X1) และรวม X2 เข้า N'
        ]
    },
    {
        id: 'air_compressor',
        number: '10',
        category: 'ระบบอัตโนมัติและปั๊มน้ำ',
        difficulty: 'กลาง',
        shortTitle: 'ปั๊มลมอัตโนมัติ (Pressure SW)',
        title: 'วงจรควบคุมปั๊มลมอัตโนมัติ (MAN / OFF / AUTO + Pressure Switch)',
        description: 'ฝึกต่อวงจรปั๊มลมเลือกโหมดด้วย Selector Switch (SE): โหมด MAN กดเดิน/หยุดด้วยมือ และโหมด AUTO ควบคุมอัตโนมัติตามแรงดันถังลมด้วย Pressure Switch (PS)',
        howItWorks: 'บิดสวิตช์เลือกโหมดเป็น MAN เพื่อสตาร์ท/หยุดปั๊มลมด้วยปุ่มกดแบบ Self-Holding หรือบิดเป็น AUTO ให้ Pressure Switch (PS 1-2 NC) สั่งอัดลมอัตโนมัติเมื่อแรงดันต่ำ และตัดมอเตอร์เองทันทีเมื่อแรงดันลมเต็มพิกัด',
        realWorldUse: 'ปั๊มลมลูกสูบ/สกรูในอู่ซ่อมรถและโรงงานอุตสาหกรรม, ระบบอัดอากาศเครื่องมือลม (Pneumatic), และปั๊มบูสเตอร์เพิ่มแรงดันน้ำประปา',
        hasReverse: false,
        hasTimer: false,
        motorTitle: 'มอเตอร์ปั๊มลม 3~',
        motorSub: 'Air Compressor',
        controls: { start: true, stop: true, reverse: false, overload: true, timer: false, selector: true, pressureSwitch: true, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220V', sub: 'Supply', x: 16, y: 30, w: 86, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: '95-96 / 97-98', x: 108, y: 30, w: 136, h: 120 },
            { id: 'SE', kind: 'selector', label: 'SE (โหมด)', sub: 'C / MAN / AUTO', x: 250, y: 30, w: 116, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP)', sub: 'NC 1-2', x: 372, y: 30, w: 96, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (START)', sub: 'NO 3-4', x: 474, y: 30, w: 96, h: 120 },
            { id: 'PS', kind: 'pressure', label: 'PS (แรงดัน)', sub: 'NC 1-2 ลมต่ำปิด', x: 576, y: 30, w: 104, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (Compressor)', sub: 'Magnetic Contactor · 13-14 NO · 21-22 NC', x: 260, y: 305, w: 320, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 40, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 78, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 126, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 158, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 192, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 224, y: 132 },
            { id: 'SE_C', comp: 'SE', label: 'C', x: 274, y: 132 },
            { id: 'SE_MAN', comp: 'SE', label: 'MAN', x: 308, y: 132 },
            { id: 'SE_AUTO', comp: 'SE', label: 'AUTO', x: 342, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 398, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 442, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 500, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 544, y: 132 },
            { id: 'PS_1', comp: 'PS', label: '1', x: 604, y: 132 },
            { id: 'PS_2', comp: 'PS', label: '2', x: 652, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            { id: 'K1_13', comp: 'K1', label: '13(NO)', x: 308, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14(NO)', x: 376, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21(NC)', x: 464, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22(NC)', x: 532, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 360, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 480, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_SE_MAN', from: 'SE_C', to: 'SE_MAN', type: 'selector_man' },
            { id: 'c_SE_AUTO', from: 'SE_C', to: 'SE_AUTO', type: 'selector_auto' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_PS', from: 'PS_1', to: 'PS_2', type: 'pressure_nc' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (Compressor)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'SE_C', color: 'live' },
            // โหมด MAN: SE(MAN) -> S1(1-2) -> S2(3-4) || K1(13-14) -> K1(A1)
            { from: 'SE_MAN', to: 'S1_1', color: 'live' },
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'S2_4', to: 'K1_14', color: 'live' },
            { from: 'S2_4', to: 'K1_A1', color: 'live' },
            // โหมด AUTO: SE(AUTO) -> PS(1-2 NC) -> K1(A1)
            { from: 'SE_AUTO', to: 'PS_1', color: 'live' },
            { from: 'PS_2', to: 'K1_A1', color: 'live' },
            // นิวทรัลคอยล์
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps
            { from: 'K1_A1', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (สายเมนเข้าสวิตช์เลือกโหมด): ต่อ L → F2(95-96) → SE(C)',
            'ขั้นที่ 2 (แขนง MAN): ต่อ SE(MAN) → S1(1-2 NC) → S2(3-4 NO) ขนาน K1(13-14 NO) → K1(A1)',
            'ขั้นที่ 3 (แขนง AUTO + Pressure Switch): ต่อ SE(AUTO) → PS(1-2 NC) → K1(A1) และต่อ K1(A2) → N',
            'ขั้นที่ 4 (หลอดไฟ RUN/STOP/TRIP): ต่อ K1(A1) → H1(X1), F2(96) → K1(21-22 NC) → H2(X1), F2(95) → F2(97-98) → H3(X1) และรวม X2 เข้า N'
        ]
    },
    {
        id: 'seq_stop',
        number: '12',
        category: 'ระบบอัตโนมัติและปั๊มน้ำ',
        difficulty: 'กลาง',
        shortTitle: 'หยุดเรียงลำดับ (LIFO Stop)',
        title: 'วงจรหยุดมอเตอร์เรียงลำดับถอยหลัง (LIFO Stop Sequence: K2 หยุดก่อน → T1 → K1 หยุดตาม)',
        description: 'ฝึกต่อวงจรสายพาน 2 ตัวที่กด START แล้วเดินพร้อมกัน แต่เมื่อกด STOP สายพานตัวป้อน (K2) จะหยุดทันที แล้ว Timer T1 นับถอยหลังให้สายพานหลัก (K1) เดินเคลียร์ของต่อจนครบเวลาจึงหยุดตาม',
        howItWorks: 'กด START (S2) สั่ง K2 และ K1 เดินเครื่องพร้อมกันและล็อกค้าง เมื่อกด STOP (S1) จะตัด K2 ทันทีทำให้หน้าสัมผัส K2(21-22 NC) ปิดจ่ายไฟเข้า Timer T1 ขณะที่ K1 ยังล็อกค้างผ่าน T1(15-16 NC) เมื่อครบเวลา T1 จึงตัด K1 หยุดตามอัตโนมัติ',
        realWorldUse: 'สายพานลำเลียงที่ต้องหยุดตัวป้อนก่อนเพื่อเคลียร์วัสดุบนสายพานหลัก, เตาอบ/เครื่องทำความร้อนที่ต้องให้พัดลมระบายความร้อนเดินต่อหลังปิดฮีตเตอร์ และระบบลำเลียงเศษวัสดุ',
        hasReverse: false,
        hasTimer: true,
        timerLabel: 'Timer T1 (หน่วงหยุด M1 หลัง M2 หยุด)',
        motorTitle: 'มอเตอร์ M1 + M2',
        motorSub: 'LIFO Stop Sequence',
        controls: { start: true, stop: true, reverse: false, overload: true, timer: true, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Control Supply', x: 24, y: 30, w: 124, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: 'NC 95-96 / NO 97-98', x: 164, y: 30, w: 176, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP)', sub: 'NC 1-2', x: 356, y: 30, w: 148, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (START)', sub: 'NO 3-4', x: 520, y: 30, w: 148, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (M1 หลัก)', sub: 'หยุดทีหลัง · 13-14/43-44 NO · 21-22 NC', x: 28, y: 305, w: 308, h: 186 },
            { id: 'T1', kind: 'timer', label: 'T1 (Timer)', sub: 'หน่วงหยุด M1', x: 356, y: 305, w: 256, h: 186 },
            { id: 'K2', kind: 'contactor', label: 'K2 (M2 ป้อน)', sub: 'หยุดก่อน · 13-14/43-44 NO · 21-22 NC', x: 632, y: 305, w: 308, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 58, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 114, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 192, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 232, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 272, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 312, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 398, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 462, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 562, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 626, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            // K1 (Main / stops after T1)
            { id: 'K1_13', comp: 'K1', label: '13', x: 62, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14', x: 108, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21', x: 158, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22', x: 204, y: 340 },
            { id: 'K1_43', comp: 'K1', label: '43', x: 254, y: 340 },
            { id: 'K1_44', comp: 'K1', label: '44', x: 300, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 120, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 244, y: 474 },
            // T1 (Timer)
            { id: 'T1_15', comp: 'T1', label: '15(C)', x: 432, y: 340 },
            { id: 'T1_16', comp: 'T1', label: '16(NC)', x: 536, y: 340 },
            { id: 'T1_A1', comp: 'T1', label: 'A1', x: 432, y: 474 },
            { id: 'T1_A2', comp: 'T1', label: 'A2', x: 536, y: 474 },
            // K2 (Feeder / stops first)
            { id: 'K2_13', comp: 'K2', label: '13', x: 666, y: 340 },
            { id: 'K2_14', comp: 'K2', label: '14', x: 712, y: 340 },
            { id: 'K2_21', comp: 'K2', label: '21', x: 762, y: 340 },
            { id: 'K2_22', comp: 'K2', label: '22', x: 808, y: 340 },
            { id: 'K2_43', comp: 'K2', label: '43', x: 858, y: 340 },
            { id: 'K2_44', comp: 'K2', label: '44', x: 904, y: 340 },
            { id: 'K2_A1', comp: 'K2', label: 'A1', x: 724, y: 474 },
            { id: 'K2_A2', comp: 'K2', label: 'A2', x: 848, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K1_NO2', from: 'K1_43', to: 'K1_44', type: 'coil_no', coil: 'K1' },
            { id: 'c_T1_NC', from: 'T1_15', to: 'T1_16', type: 'timer_nc' },
            { id: 'c_K2_NO', from: 'K2_13', to: 'K2_14', type: 'coil_no', coil: 'K2' },
            { id: 'c_K2_NC', from: 'K2_21', to: 'K2_22', type: 'coil_nc', coil: 'K2' },
            { id: 'c_K2_NO2', from: 'K2_43', to: 'K2_44', type: 'coil_no', coil: 'K2' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (M1)' },
            { id: 'T1', a1: 'T1_A1', a2: 'T1_A2', name: 'T1 (Timer)' },
            { id: 'K2', a1: 'K2_A1', a2: 'K2_A2', name: 'K2 (M2)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            // K2 (M2 หยุดทันทีเมื่อกด S1 STOP)
            { from: 'S2_3', to: 'K2_13', color: 'live' },
            { from: 'S2_4', to: 'K2_14', color: 'live' },
            { from: 'S2_4', to: 'K2_A1', color: 'live' },
            // K1 (M1 เริ่มจาก K2 43-44 NO และล็อกค้างผ่าน F2_96 -> K1 13-14 -> T1 15-16 NC)
            { from: 'F2_96', to: 'K2_43', color: 'live' },
            { from: 'K2_44', to: 'T1_15', color: 'live' },
            { from: 'F2_96', to: 'K1_13', color: 'live' },
            { from: 'K1_14', to: 'T1_15', color: 'live' },
            { from: 'T1_16', to: 'K1_A1', color: 'live' },
            // T1 เริ่มนับเวลาเมื่อ K1 ยังเดินอยู่แต่ K2 หยุดแล้ว (K1 43-44 NO -> K2 21-22 NC -> T1 A1)
            { from: 'F2_96', to: 'K1_43', color: 'live' },
            { from: 'K1_44', to: 'K2_21', color: 'live' },
            { from: 'K2_22', to: 'T1_A1', color: 'live' },
            // นิวทรัลคอยล์
            { from: 'K1_A2', to: 'T1_A2', color: 'neutral' },
            { from: 'T1_A2', to: 'K2_A2', color: 'neutral' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps
            { from: 'K1_A1', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (วงจร M2 — หยุดทันที): ต่อ L → F2(95-96) → S1(1-2) → S2(3-4) ขนาน K2(13-14) → K2(A1)',
            'ขั้นที่ 2 (วงจร M1 — ล็อกค้างหลัง STOP): ต่อ F2(96) → K2(43-44 NO) ขนาน K1(13-14 NO) → T1(15-16 NC) → K1(A1)',
            'ขั้นที่ 3 (ไทเมอร์หน่วงหยุด T1): ต่อ F2(96) → K1(43-44 NO) → K2(21-22 NC) → T1(A1) และรวม A2 ทั้ง 3 ตัวเข้า N',
            'ขั้นที่ 4 (หลอดไฟ RUN/STOP/TRIP): ต่อ K1(A1) → H1(X1), F2(96) → K1(21-22 NC) → H2(X1), F2(95) → F2(97-98) → H3(X1) และรวม X2 เข้า N'
        ]
    },
    {
        id: 'auto_cyclic',
        number: '13',
        category: 'ระบบอัตโนมัติและปั๊มน้ำ',
        difficulty: 'กลาง',
        shortTitle: 'กลับทางหมุนอัตโนมัติ Cyclic',
        title: 'วงจรกลับทางหมุนอัตโนมัติ (Auto FWD/REV Cyclic + Timer T1 & T2)',
        description: 'ฝึกต่อวงจรสลับทิศทางการหมุนอัตโนมัติ: กด START เพื่อล็อกรีเลย์ R1 จากนั้นมอเตอร์หมุนเดินหน้า (K1) ครบเวลา T1 สลับเป็นถอยหลัง (K2) ครบเวลา T2 แล้ววนรอบใหม่อัตโนมัติ',
        howItWorks: 'กด START (S2) ล็อกรีเลย์ช่วย R1 ไว้เป็นไฟหลักของรอบการทำงาน ช่วงแรก T1(15-16 NC) สั่ง K1 หมุนเดินหน้าพร้อม T1 นับเวลา เมื่อ T1 ครบเวลาจะตัด K1 และสลับไปสั่ง K2 หมุนถอยหลังพร้อม T2 นับเวลา เมื่อ T2 ครบเวลาจะเปิด T2(15-16 NC) รีเซ็ต T1 เพื่อเริ่มรอบใหม่ทันที',
        realWorldUse: 'เครื่องซักผ้าอุตสาหกรรม, เครื่องผสมสารเคมี/ผสมอาหาร, เครื่องกวนสี และระบบพลิกชิ้นงานอัตโนมัติที่ต้องหมุนสลับซ้าย-ขวาต่อเนื่อง',
        hasReverse: false,
        hasTimer: true,
        hasCyclicTimers: true,
        timerLabel: 'Timer T1 (FWD) / T2 (REV)',
        motorTitle: 'มอเตอร์ 3~ Cyclic',
        motorSub: 'Auto FWD / REV',
        controls: { start: true, stop: true, reverse: false, overload: true, timer: true, cyclicTimers: true, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Control Supply', x: 24, y: 30, w: 124, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: 'NC 95-96 / NO 97-98', x: 164, y: 30, w: 176, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP)', sub: 'NC 1-2', x: 356, y: 30, w: 148, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (START)', sub: 'NO 3-4', x: 520, y: 30, w: 148, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'R1', kind: 'relay', label: 'R1 (RUN)', sub: 'ล็อกรอบ · 13-14 NO · 21-22 NC', x: 18, y: 305, w: 174, h: 186 },
            { id: 'K1', kind: 'contactor', label: 'K1 (FWD)', sub: 'เดินหน้า · 21-22 NC', x: 204, y: 305, w: 174, h: 186 },
            { id: 'T1', kind: 'timer', label: 'T1 (FWD)', sub: 'หน่วงสลับ REV', x: 390, y: 305, w: 192, h: 186 },
            { id: 'K2', kind: 'contactor', label: 'K2 (REV)', sub: 'ถอยหลัง · 21-22 NC', x: 594, y: 305, w: 174, h: 186 },
            { id: 'T2', kind: 'timer', label: 'T2 (REV)', sub: 'รีเซ็ตรอบใหม่', x: 780, y: 305, w: 184, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 58, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 114, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 192, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 232, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 272, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 312, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 398, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 462, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 562, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 626, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            // R1 (Run Latch Relay — 220VAC control relay)
            { id: 'R1_13', comp: 'R1', label: '13', x: 44, y: 340 },
            { id: 'R1_14', comp: 'R1', label: '14', x: 82, y: 340 },
            { id: 'R1_21', comp: 'R1', label: '21', x: 126, y: 340 },
            { id: 'R1_22', comp: 'R1', label: '22', x: 164, y: 340 },
            { id: 'R1_A1', comp: 'R1', label: 'A1', x: 64, y: 474 },
            { id: 'R1_A2', comp: 'R1', label: 'A2', x: 146, y: 474 },
            // K1 (FWD)
            { id: 'K1_21', comp: 'K1', label: '21(NC)', x: 256, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22(NC)', x: 326, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 256, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 326, y: 474 },
            // T1 (Timer FWD)
            { id: 'T1_15', comp: 'T1', label: '15', x: 428, y: 340 },
            { id: 'T1_16', comp: 'T1', label: '16', x: 486, y: 340 },
            { id: 'T1_18', comp: 'T1', label: '18', x: 544, y: 340 },
            { id: 'T1_A1', comp: 'T1', label: 'A1', x: 446, y: 474 },
            { id: 'T1_A2', comp: 'T1', label: 'A2', x: 526, y: 474 },
            // K2 (REV)
            { id: 'K2_21', comp: 'K2', label: '21(NC)', x: 646, y: 340 },
            { id: 'K2_22', comp: 'K2', label: '22(NC)', x: 716, y: 340 },
            { id: 'K2_A1', comp: 'K2', label: 'A1', x: 646, y: 474 },
            { id: 'K2_A2', comp: 'K2', label: 'A2', x: 716, y: 474 },
            // T2 (Timer REV)
            { id: 'T2_15', comp: 'T2', label: '15', x: 828, y: 340 },
            { id: 'T2_16', comp: 'T2', label: '16', x: 916, y: 340 },
            { id: 'T2_A1', comp: 'T2', label: 'A1', x: 828, y: 474 },
            { id: 'T2_A2', comp: 'T2', label: 'A2', x: 916, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_R1_NO', from: 'R1_13', to: 'R1_14', type: 'coil_no', coil: 'R1' },
            { id: 'c_R1_NC', from: 'R1_21', to: 'R1_22', type: 'coil_nc', coil: 'R1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' },
            { id: 'c_T1_NC', from: 'T1_15', to: 'T1_16', type: 'timer_nc' },
            { id: 'c_T1_NO', from: 'T1_15', to: 'T1_18', type: 'timer_no' },
            { id: 'c_K2_NC', from: 'K2_21', to: 'K2_22', type: 'coil_nc', coil: 'K2' },
            { id: 'c_T2_NC', from: 'T2_15', to: 'T2_16', type: 'timer2_nc' }
        ],
        coils: [
            { id: 'R1', a1: 'R1_A1', a2: 'R1_A2', name: 'R1 (RUN)' },
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (FWD)' },
            { id: 'T1', a1: 'T1_A1', a2: 'T1_A2', name: 'T1 (FWD)' },
            { id: 'K2', a1: 'K2_A1', a2: 'K2_A2', name: 'K2 (REV)' },
            { id: 'T2', a1: 'T2_A1', a2: 'T2_A2', name: 'T2 (REV)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            // R1 Self-Holding
            { from: 'S2_3', to: 'R1_13', color: 'live' },
            { from: 'S2_4', to: 'R1_14', color: 'live' },
            { from: 'S2_4', to: 'R1_A1', color: 'live' },
            // Timer T1 ผ่าน T2(15-16 NC) เพื่อรีเซ็ตเมื่อครบรอบ
            { from: 'R1_A1', to: 'T2_15', color: 'live' },
            { from: 'T2_16', to: 'T1_A1', color: 'live' },
            // จุดร่วม T1(15 C) และแขนง FWD (K1) / REV (K2 + T2) พร้อม NC Interlock
            { from: 'R1_A1', to: 'T1_15', color: 'live' },
            { from: 'T1_16', to: 'K2_21', color: 'live' },
            { from: 'K2_22', to: 'K1_A1', color: 'live' },
            { from: 'T1_18', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'K2_A1', color: 'live' },
            { from: 'K2_A1', to: 'T2_A1', color: 'live' },
            // นิวทรัลคอยล์ทั้งหมด
            { from: 'R1_A2', to: 'K1_A2', color: 'neutral' },
            { from: 'K1_A2', to: 'T1_A2', color: 'neutral' },
            { from: 'T1_A2', to: 'K2_A2', color: 'neutral' },
            { from: 'K2_A2', to: 'T2_A2', color: 'neutral' },
            { from: 'R1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps
            { from: 'R1_A1', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'R1_21', color: 'live' },
            { from: 'R1_22', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (รีเลย์ล็อกรอบ R1): ต่อ L → F2(95-96) → S1(1-2) → S2(3-4) ขนาน R1(13-14) → R1(A1)',
            'ขั้นที่ 2 (ไทเมอร์ T1 รีเซ็ตด้วย T2): ต่อ R1(A1) → T2(15-16 NC) → T1(A1) และต่อ R1(A1) → T1(15 C)',
            'ขั้นที่ 3 (สลับ FWD/REV พร้อม Interlock): ต่อ T1(16 NC) → K2(21-22 NC) → K1(A1) และ T1(18 NO) → K1(21-22 NC) → K2(A1) → T2(A1)',
            'ขั้นที่ 4 (นิวทรัลและหลอดไฟ): รวม A2 ทั้ง 5 ตัวเข้า N, ต่อ R1(A1) → H1(X1), F2(96) → R1(21-22 NC) → H2(X1), F2(97-98) → H3(X1) และรวม X2 เข้า N'
        ]
    },
    {
        id: 'duty_standby',
        number: '15',
        category: 'ระบบอัตโนมัติและปั๊มน้ำ',
        difficulty: 'ขั้นสูง',
        shortTitle: 'ปั๊มน้ำ 2 ตัวสลับ/สำรอง',
        title: 'วงจรปั๊มน้ำ 2 ตัวสลับการทำงาน + สำรองเมื่อทริป (Duty / Standby Pump)',
        description: 'ฝึกต่อวงจรเลือกปั๊มหลักด้วย Selector Switch (SE: P1 / OFF / P2) ร่วมกับรีเลย์ตรวจจับทริป R1 (จาก F2) และ R2 (จาก F3) เพื่อสลับไปเดินปั๊มสำรองอัตโนมัติทันทีเมื่อปั๊มหลักโอเวอร์โหลดทริป',
        howItWorks: 'บิด SE ไปตำแหน่ง P1 (MAN) เพื่อเดินปั๊ม 1 ผ่าน R1(21-22 NC) หาก F2 ทริปจะสั่งรีเลย์ R1 ทำงานและติดหลอด H3 (OL1) พร้อมปิด R1(13-14 NO) สลับไฟไปเดินปั๊ม 2 สำรองอัตโนมัติ และทำงานสลับกันได้เมื่อบิด SE ไป P2 (AUTO) โดยมี R2 และ H4 (OL2) คอยตรวจจับ',
        realWorldUse: 'ระบบปั๊มน้ำอาคารสูง/โรงพยาบาล/โรงงาน, ปั๊มน้ำดับเพลิง, พัดลมระบายอากาศห้องเซิร์ฟเวอร์ และเครื่องอัดอากาศที่ห้ามหยุดทำงาน',
        hasReverse: false,
        hasTimer: false,
        motorTitle: 'ปั๊มน้ำ 1 + 2',
        motorSub: 'Duty / Standby',
        controls: { start: false, stop: false, reverse: false, overload: true, overload2: true, timer: false, selector: true, dutySelectorLabels: true, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Supply', x: 16, y: 30, w: 84, h: 120 },
            { id: 'SE', kind: 'selector', label: 'SE (เลือกปั๊ม)', sub: 'C / P1 / P2', x: 110, y: 30, w: 128, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL1)', sub: '97-98 NO', x: 248, y: 30, w: 150, h: 120 },
            { id: 'F3', kind: 'overload', label: 'F3 (OL2)', sub: '97-98 NO', x: 408, y: 30, w: 150, h: 120 },
            { id: 'H1', kind: 'lamp', lampColor: 'green', label: 'H1 (RUN)', sub: 'เขียว เดิน', x: 576, y: 30, w: 88, h: 120 },
            { id: 'H2', kind: 'lamp', lampColor: 'red', label: 'H2 (STOP)', sub: 'แดง หยุด', x: 672, y: 30, w: 88, h: 120 },
            { id: 'H3', kind: 'lamp', lampColor: 'amber', label: 'H3 (OL1)', sub: 'เหลือง P1 ทริป', x: 768, y: 30, w: 96, h: 120 },
            { id: 'H4', kind: 'lamp', lampColor: 'red', label: 'H4 (OL2)', sub: 'แดง P2 ทริป', x: 872, y: 30, w: 96, h: 120 },
            { id: 'R1', kind: 'relay', label: 'R1 (OL1)', sub: '13-14 NO · 21-22 NC', x: 22, y: 305, w: 212, h: 186 },
            { id: 'K1', kind: 'contactor', label: 'K1 (Pump 1)', sub: '21-22 NC · 43-44 NO', x: 252, y: 305, w: 222, h: 186 },
            { id: 'K2', kind: 'contactor', label: 'K2 (Pump 2)', sub: '21-22 NC · 43-44 NO', x: 492, y: 305, w: 222, h: 186 },
            { id: 'R2', kind: 'relay', label: 'R2 (OL2)', sub: '13-14 NO · 21-22 NC', x: 732, y: 305, w: 212, h: 186 }
        ],
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 40, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 78, y: 132, role: 'neutral' },
            { id: 'SE_C', comp: 'SE', label: 'C', x: 134, y: 132 },
            { id: 'SE_MAN', comp: 'SE', label: 'P1', x: 174, y: 132 },
            { id: 'SE_AUTO', comp: 'SE', label: 'P2', x: 214, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 292, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 356, y: 132 },
            { id: 'F3_97', comp: 'F3', label: '97', x: 452, y: 132 },
            { id: 'F3_98', comp: 'F3', label: '98', x: 516, y: 132 },
            { id: 'H1_X1', comp: 'H1', label: 'X1', x: 598, y: 132 },
            { id: 'H1_X2', comp: 'H1', label: 'X2', x: 642, y: 132 },
            { id: 'H2_X1', comp: 'H2', label: 'X1', x: 694, y: 132 },
            { id: 'H2_X2', comp: 'H2', label: 'X2', x: 738, y: 132 },
            { id: 'H3_X1', comp: 'H3', label: 'X1', x: 792, y: 132 },
            { id: 'H3_X2', comp: 'H3', label: 'X2', x: 840, y: 132 },
            { id: 'H4_X1', comp: 'H4', label: 'X1', x: 896, y: 132 },
            { id: 'H4_X2', comp: 'H4', label: 'X2', x: 944, y: 132 },
            // R1 (OL1 trip relay)
            { id: 'R1_13', comp: 'R1', label: '13', x: 56, y: 340 },
            { id: 'R1_14', comp: 'R1', label: '14', x: 100, y: 340 },
            { id: 'R1_21', comp: 'R1', label: '21', x: 152, y: 340 },
            { id: 'R1_22', comp: 'R1', label: '22', x: 196, y: 340 },
            { id: 'R1_A1', comp: 'R1', label: 'A1', x: 84, y: 474 },
            { id: 'R1_A2', comp: 'R1', label: 'A2', x: 172, y: 474 },
            // K1 (Pump 1)
            { id: 'K1_21', comp: 'K1', label: '21', x: 288, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22', x: 334, y: 340 },
            { id: 'K1_43', comp: 'K1', label: '43', x: 388, y: 340 },
            { id: 'K1_44', comp: 'K1', label: '44', x: 434, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 316, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 410, y: 474 },
            // K2 (Pump 2)
            { id: 'K2_21', comp: 'K2', label: '21', x: 528, y: 340 },
            { id: 'K2_22', comp: 'K2', label: '22', x: 574, y: 340 },
            { id: 'K2_43', comp: 'K2', label: '43', x: 628, y: 340 },
            { id: 'K2_44', comp: 'K2', label: '44', x: 674, y: 340 },
            { id: 'K2_A1', comp: 'K2', label: 'A1', x: 556, y: 474 },
            { id: 'K2_A2', comp: 'K2', label: 'A2', x: 650, y: 474 },
            // R2 (OL2 trip relay)
            { id: 'R2_13', comp: 'R2', label: '13', x: 766, y: 340 },
            { id: 'R2_14', comp: 'R2', label: '14', x: 810, y: 340 },
            { id: 'R2_21', comp: 'R2', label: '21', x: 862, y: 340 },
            { id: 'R2_22', comp: 'R2', label: '22', x: 906, y: 340 },
            { id: 'R2_A1', comp: 'R2', label: 'A1', x: 794, y: 474 },
            { id: 'R2_A2', comp: 'R2', label: 'A2', x: 882, y: 474 }
        ],
        contacts: [
            { id: 'c_SE_MAN', from: 'SE_C', to: 'SE_MAN', type: 'selector_man' },
            { id: 'c_SE_AUTO', from: 'SE_C', to: 'SE_AUTO', type: 'selector_auto' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_F3_NO', from: 'F3_97', to: 'F3_98', type: 'overload2_no' },
            { id: 'c_R1_NO', from: 'R1_13', to: 'R1_14', type: 'coil_no', coil: 'R1' },
            { id: 'c_R1_NC', from: 'R1_21', to: 'R1_22', type: 'coil_nc', coil: 'R1' },
            { id: 'c_R2_NO', from: 'R2_13', to: 'R2_14', type: 'coil_no', coil: 'R2' },
            { id: 'c_R2_NC', from: 'R2_21', to: 'R2_22', type: 'coil_nc', coil: 'R2' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K1_NO2', from: 'K1_43', to: 'K1_44', type: 'coil_no', coil: 'K1' },
            { id: 'c_K2_NC', from: 'K2_21', to: 'K2_22', type: 'coil_nc', coil: 'K2' },
            { id: 'c_K2_NO2', from: 'K2_43', to: 'K2_44', type: 'coil_no', coil: 'K2' }
        ],
        coils: [
            { id: 'R1', a1: 'R1_A1', a2: 'R1_A2', name: 'R1 (OL1)' },
            { id: 'R2', a1: 'R2_A1', a2: 'R2_A2', name: 'R2 (OL2)' },
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (Pump 1)' },
            { id: 'K2', a1: 'K2_A1', a2: 'K2_A2', name: 'K2 (Pump 2)' }
        ],
        lamps: [
            { id: 'H1', x1: 'H1_X1', x2: 'H1_X2', color: 'green', name: 'H1 (RUN)' },
            { id: 'H2', x1: 'H2_X1', x2: 'H2_X2', color: 'red', name: 'H2 (STOP)' },
            { id: 'H3', x1: 'H3_X1', x2: 'H3_X2', color: 'amber', name: 'H3 (OL1)' },
            { id: 'H4', x1: 'H4_X1', x2: 'H4_X2', color: 'red', name: 'H4 (OL2)' }
        ],
        solutionWires: [
            // รีเลย์ตรวจจับโอเวอร์โหลด R1 (จาก F2) และ R2 (จาก F3)
            { from: 'L', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'R1_A1', color: 'live' },
            { from: 'L', to: 'F3_97', color: 'live' },
            { from: 'F3_98', to: 'R2_A1', color: 'live' },
            // Selector เลือกปั๊มหลัก
            { from: 'L', to: 'SE_C', color: 'live' },
            // ปั๊ม 1: ปกติจาก SE(P1) ผ่าน R1(21-22 NC) และสลับสำรองเมื่อ F3 ทริป (R2 13-14 NO)
            { from: 'SE_MAN', to: 'R1_21', color: 'live' },
            { from: 'R1_22', to: 'K1_A1', color: 'live' },
            { from: 'SE_AUTO', to: 'R2_13', color: 'live' },
            { from: 'R2_14', to: 'R1_21', color: 'live' },
            // ปั๊ม 2: ปกติจาก SE(P2) ผ่าน R2(21-22 NC) และสลับสำรองเมื่อ F2 ทริป (R1 13-14 NO)
            { from: 'SE_AUTO', to: 'R2_21', color: 'live' },
            { from: 'R2_22', to: 'K2_A1', color: 'live' },
            { from: 'SE_MAN', to: 'R1_13', color: 'live' },
            { from: 'R1_14', to: 'R2_21', color: 'live' },
            // นิวทรัลคอยล์ทั้งหมด
            { from: 'R1_A2', to: 'K1_A2', color: 'neutral' },
            { from: 'K1_A2', to: 'K2_A2', color: 'neutral' },
            { from: 'K2_A2', to: 'R2_A2', color: 'neutral' },
            { from: 'R1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps: H1 (RUN), H2 (STOP), H3 (OL1), H4 (OL2)
            { from: 'L', to: 'K1_43', color: 'live' },
            { from: 'K1_43', to: 'K2_43', color: 'live' },
            { from: 'K1_44', to: 'K2_44', color: 'live' },
            { from: 'K1_44', to: 'H1_X1', color: 'live' },
            { from: 'L', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'K2_21', color: 'live' },
            { from: 'K2_22', to: 'H2_X1', color: 'live' },
            { from: 'R1_A1', to: 'H3_X1', color: 'live' },
            { from: 'R2_A1', to: 'H4_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H3_X2', to: 'H4_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (รีเลย์ตรวจจับทริป R1/R2): ต่อ L → F2(97-98 NO) → R1(A1) และ L → F3(97-98 NO) → R2(A1)',
            'ขั้นที่ 2 (เลือกปั๊มหลักด้วย SE): ต่อ L → SE(C), ต่อ SE(P1) → R1(21-22 NC) → K1(A1) และ SE(P2) → R2(21-22 NC) → K2(A1)',
            'ขั้นที่ 3 (สลับปั๊มสำรองอัตโนมัติ): ต่อ SE(P1) → R1(13-14 NO) → R2(21) และ SE(P2) → R2(13-14 NO) → R1(21) พร้อมรวม A2 ทั้ง 4 ตัวเข้า N',
            'ขั้นที่ 4 (หลอดไฟสัญญาณ): ขนาน K1(43-44) || K2(43-44) → H1(X1), อนุกรม K1(21-22) → K2(21-22) → H2(X1), R1(A1) → H3(X1), R2(A1) → H4(X1) และรวม X2 เข้า N'
        ]
    },
    {
        id: 'fwd_rev_pb',
        number: '11',
        category: 'ควบคุมมอเตอร์พื้นฐาน',
        difficulty: 'กลาง',
        shortTitle: 'กลับทางหมุนกดสลับทันที',
        title: 'วงจรกลับทางหมุนแบบกดสลับทันที (Pushbutton + Electrical Interlock)',
        description: 'ฝึกต่อวงจรกลับทางหมุนที่ใช้ปุ่มกด Double-Pole (S2 FWD และ S3 REV ที่มีทั้ง NC 1-2 และ NO 3-4) ทำ Pushbutton Interlock ร่วมกับ NC Interlock ของคอนแทคเตอร์ ทำให้กดสลับทิศทางได้ทันทีโดยไม่ต้องกด STOP ก่อน',
        howItWorks: 'ขณะหมุนเดินหน้า (K1) เมื่อกดปุ่ม REV (S3) หน้าสัมผัส S3(1-2 NC) จะตัดไฟคอยล์ K1 ทันทีพร้อม S3(3-4 NO) ต่อไฟไปสั่ง K2 (REV) และล็อกค้างอัตโนมัติ โดยมีคอนแทค NC (21-22) ของทั้งสองฝั่งป้องกันลัดวงจรเฟสซ้ำอีกชั้น',
        realWorldUse: 'แท่นกลึง/แท่นกัด CNC ขนาดเล็ก, รอกเครนควบคุมทิศทางต่อเนื่อง, เครื่องดัดท่อ/เหล็ก และประตูเลื่อนที่ต้องการเปลี่ยนทิศทางได้ฉับไวและปลอดภัย',
        hasReverse: true,
        hasTimer: false,
        controls: { start: true, stop: true, reverse: true, overload: true, timer: false, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Supply', x: 18, y: 30, w: 94, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: '95-96 / 97-98', x: 120, y: 30, w: 148, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP)', sub: 'NC 1-2', x: 276, y: 30, w: 102, h: 120 },
            { id: 'S2', kind: 'jog', label: 'S2 (FWD)', sub: 'NC 1-2 / NO 3-4', x: 386, y: 30, w: 138, h: 120 },
            { id: 'S3', kind: 'jog', label: 'S3 (REV)', sub: 'NC 1-2 / NO 3-4', x: 532, y: 30, w: 138, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (FWD)', sub: 'เดินหน้า · 13-14 NO · 21-22/31-32 NC · 43-44 NO', x: 24, y: 305, w: 456, h: 186 },
            { id: 'K2', kind: 'contactor', label: 'K2 (REV)', sub: 'ถอยหลัง · 13-14 NO · 21-22/31-32 NC · 43-44 NO', x: 504, y: 305, w: 456, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 44, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 86, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 142, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 176, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 212, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 246, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 304, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 350, y: 132 },
            { id: 'S2_1', comp: 'S2', label: '1(NC)', x: 406, y: 132 },
            { id: 'S2_2', comp: 'S2', label: '2(NC)', x: 438, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3(NO)', x: 472, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4(NO)', x: 504, y: 132 },
            { id: 'S3_1', comp: 'S3', label: '1(NC)', x: 552, y: 132 },
            { id: 'S3_2', comp: 'S3', label: '2(NC)', x: 584, y: 132 },
            { id: 'S3_3', comp: 'S3', label: '3(NO)', x: 618, y: 132 },
            { id: 'S3_4', comp: 'S3', label: '4(NO)', x: 650, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            { id: 'K1_13', comp: 'K1', label: '13', x: 56, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14', x: 108, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21', x: 168, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22', x: 220, y: 340 },
            { id: 'K1_31', comp: 'K1', label: '31', x: 280, y: 340 },
            { id: 'K1_32', comp: 'K1', label: '32', x: 332, y: 340 },
            { id: 'K1_43', comp: 'K1', label: '43', x: 392, y: 340 },
            { id: 'K1_44', comp: 'K1', label: '44', x: 444, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 180, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 320, y: 474 },
            { id: 'K2_13', comp: 'K2', label: '13', x: 536, y: 340 },
            { id: 'K2_14', comp: 'K2', label: '14', x: 588, y: 340 },
            { id: 'K2_21', comp: 'K2', label: '21', x: 648, y: 340 },
            { id: 'K2_22', comp: 'K2', label: '22', x: 700, y: 340 },
            { id: 'K2_31', comp: 'K2', label: '31', x: 760, y: 340 },
            { id: 'K2_32', comp: 'K2', label: '32', x: 812, y: 340 },
            { id: 'K2_43', comp: 'K2', label: '43', x: 872, y: 340 },
            { id: 'K2_44', comp: 'K2', label: '44', x: 924, y: 340 },
            { id: 'K2_A1', comp: 'K2', label: 'A1', x: 660, y: 474 },
            { id: 'K2_A2', comp: 'K2', label: 'A2', x: 800, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2_NC', from: 'S2_1', to: 'S2_2', type: 'start_nc' },
            { id: 'c_S2_NO', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_S3_NC', from: 'S3_1', to: 'S3_2', type: 'rev_nc' },
            { id: 'c_S3_NO', from: 'S3_3', to: 'S3_4', type: 'rev_no' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K1_NC2', from: 'K1_31', to: 'K1_32', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K1_NO2', from: 'K1_43', to: 'K1_44', type: 'coil_no', coil: 'K1' },
            { id: 'c_K2_NO', from: 'K2_13', to: 'K2_14', type: 'coil_no', coil: 'K2' },
            { id: 'c_K2_NC', from: 'K2_21', to: 'K2_22', type: 'coil_nc', coil: 'K2' },
            { id: 'c_K2_NC2', from: 'K2_31', to: 'K2_32', type: 'coil_nc', coil: 'K2' },
            { id: 'c_K2_NO2', from: 'K2_43', to: 'K2_44', type: 'coil_no', coil: 'K2' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (FWD)' },
            { id: 'K2', a1: 'K2_A1', a2: 'K2_A2', name: 'K2 (REV)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            // Pushbutton Interlock: แขนง FWD ผ่าน S3(1-2 NC) และแขนง REV ผ่าน S2(1-2 NC)
            { from: 'S1_2', to: 'S3_1', color: 'live' },
            { from: 'S3_2', to: 'S2_3', color: 'live' },
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'S2_4', to: 'K1_14', color: 'live' },
            { from: 'S2_4', to: 'K2_21', color: 'live' },
            { from: 'K2_22', to: 'K1_A1', color: 'live' },
            { from: 'S1_2', to: 'S2_1', color: 'live' },
            { from: 'S2_2', to: 'S3_3', color: 'live' },
            { from: 'S3_3', to: 'K2_13', color: 'live' },
            { from: 'S3_4', to: 'K2_14', color: 'live' },
            { from: 'S3_4', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'K2_A1', color: 'live' },
            // นิวทรัลคอยล์
            { from: 'K1_A2', to: 'K2_A2', color: 'neutral' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps
            { from: 'F2_96', to: 'K1_43', color: 'live' },
            { from: 'K1_43', to: 'K2_43', color: 'live' },
            { from: 'K1_44', to: 'K2_44', color: 'live' },
            { from: 'K1_44', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_31', color: 'live' },
            { from: 'K1_32', to: 'K2_31', color: 'live' },
            { from: 'K2_32', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (สายเมน): ต่อ L → F2(95-96) → S1(1-2 NC)',
            'ขั้นที่ 2 (แขนง FWD + PB Interlock): ต่อ S1(2) → S3(1-2 NC) → S2(3-4 NO) ขนาน K1(13-14) → K2(21-22 NC) → K1(A1)',
            'ขั้นที่ 3 (แขนง REV + PB Interlock): ต่อ S1(2) → S2(1-2 NC) → S3(3-4 NO) ขนาน K2(13-14) → K1(21-22 NC) → K2(A1) และรวม A2 เข้า N',
            'ขั้นที่ 4 (หลอดไฟ RUN/STOP/TRIP): ขนาน K1(43-44) || K2(43-44) → H1(X1), อนุกรม K1(31-32) → K2(31-32) → H2(X1), F2(97-98) → H3(X1) และรวม X2 เข้า N'
        ]
    },
    {
        id: 'dc_brake',
        number: '14',
        category: 'ระบบอัตโนมัติและปั๊มน้ำ',
        difficulty: 'ขั้นสูง',
        shortTitle: 'เบรกมอเตอร์ (Timer Brake)',
        title: 'วงจรเบรกมอเตอร์แบบอัตโนมัติ (Plugging / DC Injection Braking + Timer T1)',
        description: 'ฝึกต่อวงจรเบรกมอเตอร์เมื่อสั่งหยุด: ใช้ปุ่ม STOP แบบ Double-Pole (S1) ตัดคอนแทคเตอร์หลัก (K1) พร้อมสั่งคอนแทคเตอร์เบรก (K2) และไทเมอร์ T1 ทำงานสั้นๆ เพื่อให้มอเตอร์หยุดสนิทแล้วตัดอัตโนมัติ',
        howItWorks: 'กด START (S2) เพื่อเดินมอเตอร์ (K1) ล็อกค้างผ่าน K2(21-22 NC) เมื่อกด STOP (S1) หน้าสัมผัส S1(1-2 NC) จะตัด K1 ทันที และ S1(3-4 NO) จะสั่ง K2 (เบรก) กับ Timer T1 ทำงานพร้อมล็อกค้างผ่าน K1(21-22 NC) เมื่อครบเวลา T1 จะตัด K2 และหยุดสนิท',
        realWorldUse: 'เครื่องเลื่อยวงเดือน/เลื่อยสายพาน, เครื่องปั่นเหวี่ยง (Centrifuge), เครื่องบดและเครื่องจักรที่มีความเฉื่อยสูงที่ต้องการให้หยุดสนิททันทีเพื่อความปลอดภัย',
        hasReverse: false,
        hasTimer: true,
        timerLabel: 'Timer T1 (เวลาเบรกมอเตอร์)',
        motorTitle: 'มอเตอร์ 3~ + เบรก',
        motorSub: 'Timed Braking',
        controls: { start: true, stop: true, reverse: false, overload: true, timer: true, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Control Supply', x: 20, y: 30, w: 108, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: 'NC 95-96 / NO 97-98', x: 140, y: 30, w: 164, h: 120 },
            { id: 'S1', kind: 'jog', label: 'S1 (STOP/BRK)', sub: 'NC 1-2 / NO 3-4', x: 316, y: 30, w: 184, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (START)', sub: 'NO 3-4', x: 512, y: 30, w: 156, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (Main RUN)', sub: '13-14 NO · 21-22/31-32 NC', x: 28, y: 305, w: 308, h: 186 },
            { id: 'K2', kind: 'contactor', label: 'K2 (BRAKE)', sub: '13-14 NO · 21-22/31-32 NC', x: 356, y: 305, w: 308, h: 186 },
            { id: 'T1', kind: 'timer', label: 'T1 (Brake)', sub: 'หน่วงตัดเบรก', x: 684, y: 305, w: 260, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 50, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 98, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 164, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 202, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 242, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 280, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1(NC)', x: 344, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2(NC)', x: 386, y: 132 },
            { id: 'S1_3', comp: 'S1', label: '3(NO)', x: 432, y: 132 },
            { id: 'S1_4', comp: 'S1', label: '4(NO)', x: 474, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 556, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 622, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            // K1 (Main)
            { id: 'K1_13', comp: 'K1', label: '13', x: 62, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14', x: 108, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21', x: 158, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22', x: 204, y: 340 },
            { id: 'K1_31', comp: 'K1', label: '31', x: 254, y: 340 },
            { id: 'K1_32', comp: 'K1', label: '32', x: 300, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 120, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 244, y: 474 },
            // K2 (Brake)
            { id: 'K2_13', comp: 'K2', label: '13', x: 390, y: 340 },
            { id: 'K2_14', comp: 'K2', label: '14', x: 436, y: 340 },
            { id: 'K2_21', comp: 'K2', label: '21', x: 486, y: 340 },
            { id: 'K2_22', comp: 'K2', label: '22', x: 532, y: 340 },
            { id: 'K2_31', comp: 'K2', label: '31', x: 582, y: 340 },
            { id: 'K2_32', comp: 'K2', label: '32', x: 628, y: 340 },
            { id: 'K2_A1', comp: 'K2', label: 'A1', x: 448, y: 474 },
            { id: 'K2_A2', comp: 'K2', label: 'A2', x: 572, y: 474 },
            // T1 (Brake Timer)
            { id: 'T1_15', comp: 'T1', label: '15(C)', x: 758, y: 340 },
            { id: 'T1_16', comp: 'T1', label: '16(NC)', x: 866, y: 340 },
            { id: 'T1_A1', comp: 'T1', label: 'A1', x: 758, y: 474 },
            { id: 'T1_A2', comp: 'T1', label: 'A2', x: 866, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1_NC', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S1_NO', from: 'S1_3', to: 'S1_4', type: 'stop_no' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K1_NC2', from: 'K1_31', to: 'K1_32', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K2_NO', from: 'K2_13', to: 'K2_14', type: 'coil_no', coil: 'K2' },
            { id: 'c_K2_NC', from: 'K2_21', to: 'K2_22', type: 'coil_nc', coil: 'K2' },
            { id: 'c_K2_NC2', from: 'K2_31', to: 'K2_32', type: 'coil_nc', coil: 'K2' },
            { id: 'c_T1_NC', from: 'T1_15', to: 'T1_16', type: 'timer_nc' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (RUN)' },
            { id: 'K2', a1: 'K2_A1', a2: 'K2_A2', name: 'K2 (BRAKE)' },
            { id: 'T1', a1: 'T1_A1', a2: 'T1_A2', name: 'T1 (Timer)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            // แขนง RUN (K1): S1(1-2 NC) -> S2 || K1(13-14) -> K2(21-22 NC) -> K1(A1)
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'S2_4', to: 'K1_14', color: 'live' },
            { from: 'S2_4', to: 'K2_21', color: 'live' },
            { from: 'K2_22', to: 'K1_A1', color: 'live' },
            // แขนง BRAKE (K2 + T1): F2(96) -> S1(3-4 NO) || K2(13-14) -> T1(15-16 NC) -> K1(21-22 NC) -> K2(A1) + T1(A1)
            { from: 'F2_96', to: 'S1_3', color: 'live' },
            { from: 'S1_3', to: 'K2_13', color: 'live' },
            { from: 'S1_4', to: 'K2_14', color: 'live' },
            { from: 'S1_4', to: 'T1_15', color: 'live' },
            { from: 'T1_16', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'K2_A1', color: 'live' },
            { from: 'K2_A1', to: 'T1_A1', color: 'live' },
            // นิวทรัลคอยล์
            { from: 'K1_A2', to: 'K2_A2', color: 'neutral' },
            { from: 'K2_A2', to: 'T1_A2', color: 'neutral' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps
            { from: 'K1_A1', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_31', color: 'live' },
            { from: 'K1_32', to: 'K2_31', color: 'live' },
            { from: 'K2_32', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (วงจรเดินเครื่อง K1): ต่อ L → F2(95-96) → S1(1-2 NC) → S2(3-4) ขนาน K1(13-14) → K2(21-22 NC) → K1(A1)',
            'ขั้นที่ 2 (วงจรเบรก K2 + T1): ต่อ F2(96) → S1(3-4 NO) ขนาน K2(13-14) → T1(15-16 NC) → K1(21-22 NC) → K2(A1) และ K2(A1) → T1(A1)',
            'ขั้นที่ 3 (นิวทรัลคอยล์): รวม A2 ของ K1, K2, T1 กลับเข้า N',
            'ขั้นที่ 4 (หลอดไฟ RUN/STOP/TRIP): ต่อ K1(A1) → H1(X1), F2(96) → K1(31-32 NC) → K2(31-32 NC) → H2(X1), F2(97-98) → H3(X1) และรวม X2 เข้า N'
        ]
    },
    {
        id: 'fwd_rev_sd',
        number: '16',
        category: 'ระบบอัตโนมัติและปั๊มน้ำ',
        difficulty: 'ขั้นสูง',
        shortTitle: 'Star-Delta กลับทางหมุน',
        title: 'วงจรกลับทางหมุน + สตาร์ทแบบ Star-Delta (FWD/REV + Y-Δ)',
        description: 'บททดสอบขั้นสูงสุด: รวมวงจรกลับทางหมุน K1 (FWD) / K2 (REV) พร้อม Interlock เข้ากับระบบลดกระแสสตาร์ท Star (K3) → Timer T1 → Delta (K4)',
        howItWorks: 'เลือกกด FWD (S2) หรือ REV (S3) เพื่อเดินคอนแทคเตอร์ทิศทางพร้อม NC Interlock จากนั้นหน้าสัมผัสช่วย K1/K2 (43-44 NO) จะสั่ง Timer T1 และเข้าโหมด Star (K3) ก่อน เมื่อครบเวลาจึงสลับเป็น Delta (K4) โดยไม่เกิดลัดวงจรเฟส',
        realWorldUse: 'มอเตอร์ขนาดใหญ่ (> 10 HP) ที่ต้องกลับทางหมุนได้ เช่น เครนโรงงานขนาดใหญ่, เครื่องโม่/เครื่องบด, เครื่องผสมคอนกรีต และลิฟต์ขนส่งอุตสาหกรรม',
        hasReverse: true,
        hasTimer: true,
        timerLabel: 'Timer T1 (สลับ Star → Delta)',
        motorTitle: 'มอเตอร์ 3~ 6 ขั้ว',
        motorSub: 'FWD/REV + Star-Delta',
        controls: { start: true, stop: true, reverse: true, overload: true, timer: true, selector: false, sensors: false },
        components: [
            { id: 'PWR', kind: 'power', label: '220VAC', sub: 'Supply', x: 18, y: 30, w: 96, h: 120 },
            { id: 'F2', kind: 'overload', label: 'F2 (OL)', sub: '95-96 / 97-98', x: 122, y: 30, w: 156, h: 120 },
            { id: 'S1', kind: 'stop', label: 'S1 (STOP)', sub: 'NC 1-2', x: 286, y: 30, w: 120, h: 120 },
            { id: 'S2', kind: 'start', label: 'S2 (FWD)', sub: 'NO 3-4', x: 414, y: 30, w: 120, h: 120 },
            { id: 'S3', kind: 'reverse', label: 'S3 (REV)', sub: 'NO 3-4', x: 542, y: 30, w: 120, h: 120 }
        ].concat(PILOT_LAMP_COMPONENTS, [
            { id: 'K1', kind: 'contactor', label: 'K1 (FWD)', sub: '13-14/43-44 NO · 21-22/31-32 NC', x: 16, y: 305, w: 196, h: 186 },
            { id: 'K2', kind: 'contactor', label: 'K2 (REV)', sub: '13-14/43-44 NO · 21-22/31-32 NC', x: 222, y: 305, w: 196, h: 186 },
            { id: 'T1', kind: 'timer', label: 'T1 (Y→Δ)', sub: '15 C / 16 NC / 18 NO', x: 428, y: 305, w: 170, h: 186 },
            { id: 'K3', kind: 'contactor', label: 'K3 (Star)', sub: '21-22 NC', x: 608, y: 305, w: 170, h: 186 },
            { id: 'K4', kind: 'contactor', label: 'K4 (Delta)', sub: '21-22 NC', x: 788, y: 305, w: 170, h: 186 }
        ]),
        terminals: [
            { id: 'L', comp: 'PWR', label: 'L', x: 44, y: 132, role: 'live' },
            { id: 'N', comp: 'PWR', label: 'N', x: 88, y: 132, role: 'neutral' },
            { id: 'F2_95', comp: 'F2', label: '95', x: 144, y: 132 },
            { id: 'F2_96', comp: 'F2', label: '96', x: 180, y: 132 },
            { id: 'F2_97', comp: 'F2', label: '97', x: 218, y: 132 },
            { id: 'F2_98', comp: 'F2', label: '98', x: 254, y: 132 },
            { id: 'S1_1', comp: 'S1', label: '1', x: 320, y: 132 },
            { id: 'S1_2', comp: 'S1', label: '2', x: 372, y: 132 },
            { id: 'S2_3', comp: 'S2', label: '3', x: 448, y: 132 },
            { id: 'S2_4', comp: 'S2', label: '4', x: 500, y: 132 },
            { id: 'S3_3', comp: 'S3', label: '3', x: 576, y: 132 },
            { id: 'S3_4', comp: 'S3', label: '4', x: 628, y: 132 }
        ].concat(PILOT_LAMP_TERMINALS, [
            // K1 (FWD)
            { id: 'K1_13', comp: 'K1', label: '13', x: 34, y: 340 },
            { id: 'K1_14', comp: 'K1', label: '14', x: 58, y: 340 },
            { id: 'K1_21', comp: 'K1', label: '21', x: 82, y: 340 },
            { id: 'K1_22', comp: 'K1', label: '22', x: 106, y: 340 },
            { id: 'K1_31', comp: 'K1', label: '31', x: 130, y: 340 },
            { id: 'K1_32', comp: 'K1', label: '32', x: 154, y: 340 },
            { id: 'K1_43', comp: 'K1', label: '43', x: 178, y: 340 },
            { id: 'K1_44', comp: 'K1', label: '44', x: 198, y: 340 },
            { id: 'K1_A1', comp: 'K1', label: 'A1', x: 74, y: 474 },
            { id: 'K1_A2', comp: 'K1', label: 'A2', x: 154, y: 474 },
            // K2 (REV)
            { id: 'K2_13', comp: 'K2', label: '13', x: 240, y: 340 },
            { id: 'K2_14', comp: 'K2', label: '14', x: 264, y: 340 },
            { id: 'K2_21', comp: 'K2', label: '21', x: 288, y: 340 },
            { id: 'K2_22', comp: 'K2', label: '22', x: 312, y: 340 },
            { id: 'K2_31', comp: 'K2', label: '31', x: 336, y: 340 },
            { id: 'K2_32', comp: 'K2', label: '32', x: 360, y: 340 },
            { id: 'K2_43', comp: 'K2', label: '43', x: 384, y: 340 },
            { id: 'K2_44', comp: 'K2', label: '44', x: 404, y: 340 },
            { id: 'K2_A1', comp: 'K2', label: 'A1', x: 280, y: 474 },
            { id: 'K2_A2', comp: 'K2', label: 'A2', x: 360, y: 474 },
            // T1 (Timer Y->D)
            { id: 'T1_15', comp: 'T1', label: '15', x: 462, y: 340 },
            { id: 'T1_16', comp: 'T1', label: '16', x: 514, y: 340 },
            { id: 'T1_18', comp: 'T1', label: '18', x: 566, y: 340 },
            { id: 'T1_A1', comp: 'T1', label: 'A1', x: 478, y: 474 },
            { id: 'T1_A2', comp: 'T1', label: 'A2', x: 548, y: 474 },
            // K3 (Star)
            { id: 'K3_21', comp: 'K3', label: '21(NC)', x: 658, y: 340 },
            { id: 'K3_22', comp: 'K3', label: '22(NC)', x: 728, y: 340 },
            { id: 'K3_A1', comp: 'K3', label: 'A1', x: 658, y: 474 },
            { id: 'K3_A2', comp: 'K3', label: 'A2', x: 728, y: 474 },
            // K4 (Delta)
            { id: 'K4_21', comp: 'K4', label: '21(NC)', x: 838, y: 340 },
            { id: 'K4_22', comp: 'K4', label: '22(NC)', x: 908, y: 340 },
            { id: 'K4_A1', comp: 'K4', label: 'A1', x: 838, y: 474 },
            { id: 'K4_A2', comp: 'K4', label: 'A2', x: 908, y: 474 }
        ]),
        contacts: [
            { id: 'c_F2', from: 'F2_95', to: 'F2_96', type: 'overload_nc' },
            { id: 'c_F2_NO', from: 'F2_97', to: 'F2_98', type: 'overload_no' },
            { id: 'c_S1', from: 'S1_1', to: 'S1_2', type: 'stop_nc' },
            { id: 'c_S2', from: 'S2_3', to: 'S2_4', type: 'start_no' },
            { id: 'c_S3', from: 'S3_3', to: 'S3_4', type: 'rev_no' },
            { id: 'c_K1_NO', from: 'K1_13', to: 'K1_14', type: 'coil_no', coil: 'K1' },
            { id: 'c_K1_NC', from: 'K1_21', to: 'K1_22', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K1_NC2', from: 'K1_31', to: 'K1_32', type: 'coil_nc', coil: 'K1' },
            { id: 'c_K1_NO2', from: 'K1_43', to: 'K1_44', type: 'coil_no', coil: 'K1' },
            { id: 'c_K2_NO', from: 'K2_13', to: 'K2_14', type: 'coil_no', coil: 'K2' },
            { id: 'c_K2_NC', from: 'K2_21', to: 'K2_22', type: 'coil_nc', coil: 'K2' },
            { id: 'c_K2_NC2', from: 'K2_31', to: 'K2_32', type: 'coil_nc', coil: 'K2' },
            { id: 'c_K2_NO2', from: 'K2_43', to: 'K2_44', type: 'coil_no', coil: 'K2' },
            { id: 'c_T1_NC', from: 'T1_15', to: 'T1_16', type: 'timer_nc' },
            { id: 'c_T1_NO', from: 'T1_15', to: 'T1_18', type: 'timer_no' },
            { id: 'c_K3_NC', from: 'K3_21', to: 'K3_22', type: 'coil_nc', coil: 'K3' },
            { id: 'c_K4_NC', from: 'K4_21', to: 'K4_22', type: 'coil_nc', coil: 'K4' }
        ],
        coils: [
            { id: 'K1', a1: 'K1_A1', a2: 'K1_A2', name: 'K1 (FWD)' },
            { id: 'K2', a1: 'K2_A1', a2: 'K2_A2', name: 'K2 (REV)' },
            { id: 'T1', a1: 'T1_A1', a2: 'T1_A2', name: 'T1 (Y→Δ)' },
            { id: 'K3', a1: 'K3_A1', a2: 'K3_A2', name: 'K3 (Star)' },
            { id: 'K4', a1: 'K4_A1', a2: 'K4_A2', name: 'K4 (Delta)' }
        ],
        lamps: PILOT_LAMPS,
        solutionWires: [
            { from: 'L', to: 'F2_95', color: 'live' },
            { from: 'F2_96', to: 'S1_1', color: 'live' },
            { from: 'S1_2', to: 'S2_3', color: 'live' },
            { from: 'S2_3', to: 'S3_3', color: 'live' },
            // FWD (K1) + Self-hold + K2 NC Interlock
            { from: 'S2_3', to: 'K1_13', color: 'live' },
            { from: 'S2_4', to: 'K1_14', color: 'live' },
            { from: 'S2_4', to: 'K2_21', color: 'live' },
            { from: 'K2_22', to: 'K1_A1', color: 'live' },
            // REV (K2) + Self-hold + K1 NC Interlock
            { from: 'S3_3', to: 'K2_13', color: 'live' },
            { from: 'S3_4', to: 'K2_14', color: 'live' },
            { from: 'S3_4', to: 'K1_21', color: 'live' },
            { from: 'K1_22', to: 'K2_A1', color: 'live' },
            // Common RUN bus -> T1 -> Star (K3) / Delta (K4)
            { from: 'F2_96', to: 'K1_43', color: 'live' },
            { from: 'K1_43', to: 'K2_43', color: 'live' },
            { from: 'K1_44', to: 'K2_44', color: 'live' },
            { from: 'K1_44', to: 'T1_A1', color: 'live' },
            { from: 'T1_A1', to: 'T1_15', color: 'live' },
            { from: 'T1_16', to: 'K4_21', color: 'live' },
            { from: 'K4_22', to: 'K3_A1', color: 'live' },
            { from: 'T1_18', to: 'K3_21', color: 'live' },
            { from: 'K3_22', to: 'K4_A1', color: 'live' },
            // นิวทรัลคอยล์ทั้งหมด
            { from: 'K1_A2', to: 'K2_A2', color: 'neutral' },
            { from: 'K2_A2', to: 'T1_A2', color: 'neutral' },
            { from: 'T1_A2', to: 'K3_A2', color: 'neutral' },
            { from: 'K3_A2', to: 'K4_A2', color: 'neutral' },
            { from: 'K1_A2', to: 'N', color: 'neutral' },
            // Pilot Lamps
            { from: 'T1_A1', to: 'H1_X1', color: 'live' },
            { from: 'F2_96', to: 'K1_31', color: 'live' },
            { from: 'K1_32', to: 'K2_31', color: 'live' },
            { from: 'K2_32', to: 'H2_X1', color: 'live' },
            { from: 'F2_95', to: 'F2_97', color: 'live' },
            { from: 'F2_98', to: 'H3_X1', color: 'live' },
            { from: 'H1_X2', to: 'H2_X2', color: 'neutral' },
            { from: 'H2_X2', to: 'H3_X2', color: 'neutral' },
            { from: 'H1_X2', to: 'N', color: 'neutral' }
        ],
        hints: [
            'ขั้นที่ 1 (กลับทางหมุน K1/K2): ต่อ L → F2(95-96) → S1(1-2) → S2(3-4)||K1(13-14) → K2(21-22 NC) → K1(A1) และทำแบบเดียวกันกับ S3 → K2',
            'ขั้นที่ 2 (จ่ายไฟเข้า Timer T1): ขนาน K1(43-44 NO) || K2(43-44 NO) จาก F2(96) → T1(A1) และ T1(15 C)',
            'ขั้นที่ 3 (Star K3 / Delta K4 + Interlock): ต่อ T1(16 NC) → K4(21-22 NC) → K3(A1) และ T1(18 NO) → K3(21-22 NC) → K4(A1) พร้อมรวม A2 ทั้ง 5 ตัวเข้า N',
            'ขั้นที่ 4 (หลอดไฟ RUN/STOP/TRIP): ต่อ T1(A1) → H1(X1), F2(96) → K1(31-32 NC) → K2(31-32 NC) → H2(X1), F2(97-98) → H3(X1) และรวม X2 เข้า N'
        ]
    }
];

function getLessonCategories() {
    var seen = {};
    var cats = [];
    for (var i = 0; i < LESSONS.length; i++) {
        var c = LESSONS[i].category || 'ทั่วไป';
        if (!seen[c]) {
            seen[c] = true;
            cats.push(c);
        }
    }
    return cats;
}

function getLessonById(id) {
    for (var i = 0; i < LESSONS.length; i++) {
        if (LESSONS[i].id === id) return LESSONS[i];
    }
    return LESSONS[0];
}

function getFixedComponentIds(lesson) {
    if (lesson && Array.isArray(lesson.fixedComponents) && lesson.fixedComponents.length > 0) {
        return lesson.fixedComponents.slice();
    }
    return ['PWR'];
}

function getPlaceableComponents(lesson) {
    var fixedList = getFixedComponentIds(lesson);
    var fixedMap = {};
    for (var i = 0; i < fixedList.length; i++) {
        fixedMap[fixedList[i]] = true;
    }
    return ((lesson && lesson.components) || []).filter(function (c) {
        return !fixedMap[c.id];
    });
}

function normalizePlacedComponentIds(lesson, rawPlacedIds) {
    var validCompMap = {};
    ((lesson && lesson.components) || []).forEach(function (c) {
        validCompMap[c.id] = true;
    });
    var seen = {};
    var result = [];
    var fixedList = getFixedComponentIds(lesson);
    for (var i = 0; i < fixedList.length; i++) {
        var fid = fixedList[i];
        if (validCompMap[fid] && !seen[fid]) {
            seen[fid] = true;
            result.push(fid);
        }
    }
    if (Array.isArray(rawPlacedIds)) {
        for (var j = 0; j < rawPlacedIds.length; j++) {
            var id = rawPlacedIds[j];
            if (typeof id === 'string' && validCompMap[id] && !seen[id]) {
                seen[id] = true;
                result.push(id);
            }
        }
    }
    return result;
}

function getEffectiveLesson(lesson, placedComponentIds) {
    if (!lesson || !Array.isArray(placedComponentIds)) {
        return lesson;
    }
    var normalizedIds = normalizePlacedComponentIds(lesson, placedComponentIds);
    var placedMap = {};
    for (var i = 0; i < normalizedIds.length; i++) {
        placedMap[normalizedIds[i]] = true;
    }

    var activeComponents = (lesson.components || []).filter(function (c) {
        return Boolean(placedMap[c.id]);
    });
    var activeTerminals = (lesson.terminals || []).filter(function (t) {
        return Boolean(placedMap[t.comp]);
    });
    var validTermMap = {};
    for (var k = 0; k < activeTerminals.length; k++) {
        validTermMap[activeTerminals[k].id] = true;
    }
    var activeContacts = (lesson.contacts || []).filter(function (ct) {
        return Boolean(validTermMap[ct.from] && validTermMap[ct.to]);
    });
    var activeCoils = (lesson.coils || []).filter(function (c) {
        return Boolean(validTermMap[c.a1] && validTermMap[c.a2]);
    });
    var activeLamps = (lesson.lamps || []).filter(function (l) {
        return Boolean(validTermMap[l.x1] && validTermMap[l.x2]);
    });

    return Object.assign({}, lesson, {
        components: activeComponents,
        terminals: activeTerminals,
        contacts: activeContacts,
        coils: activeCoils,
        lamps: activeLamps
    });
}

// ==============================================================
// ห้องเครื่องมือกลาง (Tool Room Catalog) — ใช้ร่วมกันทุกบทเรียน ไม่เฉลยล่วงหน้า
// ==============================================================
var TOOLROOM_CATALOG = [
    {
        sku: 'overload',
        category: 'อุปกรณ์ป้องกันและปุ่มควบคุม',
        name: 'Overload Relay (F2 / F3 / OL)',
        spec: 'หน้าสัมผัส NC 95-96 / NO 97-98 ป้องกันกระแสเกิน (เลือกจำนวนตามมอเตอร์)',
        badge: 'OL',
        maxQty: 2
    },
    {
        sku: 'stop',
        category: 'อุปกรณ์ป้องกันและปุ่มควบคุม',
        name: 'ปุ่มกดหยุด STOP (NC)',
        spec: 'ปุ่มแดง หน้าสัมผัสปกติปิด NC 1-2 (เลือกจำนวนตามจุดควบคุม)',
        badge: 'NC',
        maxQty: 2
    },
    {
        sku: 'start',
        category: 'อุปกรณ์ป้องกันและปุ่มควบคุม',
        name: 'ปุ่มกดสตาร์ท START / FWD (NO)',
        spec: 'ปุ่มเขียว หน้าสัมผัสปกติเปิด NO 3-4 (เลือกจำนวนตามจุดควบคุม)',
        badge: 'NO',
        maxQty: 2
    },
    {
        sku: 'reverse',
        category: 'อุปกรณ์ป้องกันและปุ่มควบคุม',
        name: 'ปุ่มกดกลับทางหมุน REV (NO)',
        spec: 'ปุ่มน้ำเงิน หน้าสัมผัสปกติเปิด NO 3-4',
        badge: 'REV',
        maxQty: 1
    },
    {
        sku: 'jog',
        category: 'อุปกรณ์ป้องกันและปุ่มควบคุม',
        name: 'ปุ่มกด Double-Pole (NO/NC · JOG / PB Interlock)',
        spec: 'ปุ่มกดมีทั้งหน้าสัมผัส NC 1-2 และ NO 3-4 ในตัว (เลือกจำนวนตามวงจร)',
        badge: '2P',
        maxQty: 2
    },
    {
        sku: 'selector',
        category: 'อุปกรณ์ป้องกันและปุ่มควบคุม',
        name: 'Selector Switch (MAN-OFF-AUTO)',
        spec: 'สวิตช์บิดเลือกโหมด 3 ตำแหน่ง (C / MAN / AUTO)',
        badge: 'SE',
        maxQty: 1
    },
    {
        sku: 'limit',
        category: 'อุปกรณ์ป้องกันและปุ่มควบคุม',
        name: 'Limit Switch สุดทาง (LS · NC 1-2)',
        spec: 'สวิตช์ตัดสุดทาง หน้าสัมผัสปกติปิด NC 1-2 (เปิดตัดเมื่อชนสุดระยะ)',
        badge: 'LS',
        maxQty: 2
    },
    {
        sku: 'pressure',
        category: 'อุปกรณ์ป้องกันและปุ่มควบคุม',
        name: 'Pressure Switch ปั๊มลม (PS · NC 1-2)',
        spec: 'สวิตช์แรงดันลม หน้าสัมผัส NC 1-2 (ปิดเมื่อแรงดันต่ำ / เปิดตัดเมื่อเต็ม)',
        badge: 'PS',
        maxQty: 1
    },
    {
        sku: 'contactor',
        category: 'คอยล์ รีเลย์ และตัวตั้งเวลา',
        name: 'Magnetic Contactor (K)',
        spec: 'คอยล์ 220VAC พร้อมหน้าสัมผัสช่วย NO/NC (เลือกจำนวนตามวงจร)',
        badge: 'K',
        maxQty: 4
    },
    {
        sku: 'timer',
        category: 'คอยล์ รีเลย์ และตัวตั้งเวลา',
        name: 'On-Delay Timer (T1 / T2)',
        spec: 'ไทเมอร์หน่วงเวลา 220VAC พร้อมคอนแทคหน่วงเวลา NO/NC',
        badge: 'T',
        maxQty: 2
    },
    {
        sku: 'relay',
        category: 'คอยล์ รีเลย์ และตัวตั้งเวลา',
        name: 'Control Relay 24VAC (R)',
        spec: 'รีเลย์ช่วยรับสัญญาณเซนเซอร์ (Flow_SW / Float_SW)',
        badge: 'R',
        maxQty: 2
    },
    {
        sku: 'lamp_green',
        category: 'หลอดไฟสัญญาณ (Pilot Lamps)',
        name: 'Pilot Lamp สีเขียว (RUN)',
        spec: 'หลอดสัญญาณ 220VAC แสดงสถานะเดินเครื่อง (X1-X2)',
        badge: 'H1',
        lampColor: 'green',
        maxQty: 1
    },
    {
        sku: 'lamp_red',
        category: 'หลอดไฟสัญญาณ (Pilot Lamps)',
        name: 'Pilot Lamp สีแดง (STOP / OFF)',
        spec: 'หลอดสัญญาณ 220VAC แสดงสถานะหยุดเครื่อง (X1-X2)',
        badge: 'H2',
        lampColor: 'red',
        maxQty: 1
    },
    {
        sku: 'lamp_amber',
        category: 'หลอดไฟสัญญาณ (Pilot Lamps)',
        name: 'Pilot Lamp สีเหลือง (TRIP / OL)',
        spec: 'หลอดสัญญาณ 220VAC แสดงสถานะโอเวอร์โหลดทริป (X1-X2)',
        badge: 'H3',
        lampColor: 'amber',
        maxQty: 1
    },
    {
        sku: 'lamp_alarm',
        category: 'หลอดไฟสัญญาณ (Pilot Lamps)',
        name: 'Pilot Lamp แจ้งเตือน (DRY-RUN ALARM)',
        spec: 'หลอดสัญญาณ 220VAC แสดงเหตุขัดข้องน้ำแห้ง (X1-X2)',
        badge: 'H4',
        lampColor: 'red',
        maxQty: 1
    }
];

function getToolRoomItemBySku(sku) {
    for (var i = 0; i < TOOLROOM_CATALOG.length; i++) {
        if (TOOLROOM_CATALOG[i].sku === sku) return TOOLROOM_CATALOG[i];
    }
    return null;
}

function getToolRoomCategories() {
    var seen = {};
    var cats = [];
    for (var i = 0; i < TOOLROOM_CATALOG.length; i++) {
        var cat = TOOLROOM_CATALOG[i].category;
        if (!seen[cat]) {
            seen[cat] = true;
            cats.push(cat);
        }
    }
    return cats;
}

function getComponentSku(comp) {
    if (!comp) return null;
    if (comp.kind === 'lamp') {
        if (comp.id === 'H4') return 'lamp_alarm';
        if (comp.lampColor === 'green') return 'lamp_green';
        if (comp.lampColor === 'amber') return 'lamp_amber';
        return 'lamp_red';
    }
    if (comp.kind === 'power') return null;
    return comp.kind || null;
}

function getLessonRequiredCart(lesson) {
    var required = {};
    var placeable = getPlaceableComponents(lesson);
    for (var i = 0; i < placeable.length; i++) {
        var sku = getComponentSku(placeable[i]);
        if (sku) {
            required[sku] = (required[sku] || 0) + 1;
        }
    }
    return required;
}

function sanitizeCart(rawCart) {
    var clean = {};
    if (!rawCart || typeof rawCart !== 'object') return clean;
    for (var i = 0; i < TOOLROOM_CATALOG.length; i++) {
        var item = TOOLROOM_CATALOG[i];
        var val = Number(rawCart[item.sku]);
        if (isFinite(val) && val > 0) {
            clean[item.sku] = Math.min(item.maxQty, Math.floor(val));
        }
    }
    return clean;
}

// ตรวจใบเบิกอุปกรณ์จากตะกร้า (แจ้งระดับกลาง: บอกจำนวนที่ขาด/เกิน และระบุเฉพาะรายการที่เกิน แต่ไม่เฉลยรายการที่ขาด)
function validateToolRoomCart(lesson, rawCart) {
    var cart = sanitizeCart(rawCart);
    var required = getLessonRequiredCart(lesson);
    var totalSelected = 0;
    var missingCount = 0;
    var extraCount = 0;
    var extraItems = [];

    for (var i = 0; i < TOOLROOM_CATALOG.length; i++) {
        var item = TOOLROOM_CATALOG[i];
        var sel = cart[item.sku] || 0;
        var req = required[item.sku] || 0;
        totalSelected += sel;
        if (sel < req) {
            missingCount += (req - sel);
        } else if (sel > req) {
            var diff = sel - req;
            extraCount += diff;
            extraItems.push({
                sku: item.sku,
                name: item.name,
                extraQty: diff,
                isUnused: req === 0
            });
        }
    }

    var ok = missingCount === 0 && extraCount === 0;
    var summaryParts = [];
    if (ok) {
        summaryParts.push('ใบเบิกอุปกรณ์ถูกต้องครบถ้วน (' + totalSelected + ' ชิ้น) — อนุมัตินำอุปกรณ์ลงแผงเพื่อฝึกต่อสาย');
    } else {
        if (totalSelected === 0) {
            summaryParts.push('ตะกร้ายังว่างอยู่ กรุณาอ่านโจทย์แล้วเลือกหยิบอุปกรณ์ที่จำเป็นใส่ตะกร้าก่อน');
        } else {
            if (missingCount > 0) {
                summaryParts.push('ยังขาดอุปกรณ์อีก ' + missingCount + ' ชิ้น (ลองทบทวนองค์ประกอบของวงจรจากโจทย์)');
            }
            if (extraCount > 0) {
                summaryParts.push('มีอุปกรณ์เกินหรือไม่จำเป็น ' + extraCount + ' ชิ้น');
            }
        }
    }

    return {
        ok: ok,
        totalSelected: totalSelected,
        missingCount: missingCount,
        extraCount: extraCount,
        extraItems: extraItems,
        message: summaryParts.join(' · ')
    };
}

// <<< src/core/lessons.js <<<

// >>> src/core/lesson_guides.js >>>
// ==============================================================
// MotorControl_Sim - Core: Beginner-Friendly Lesson Knowledge Guides
// คลังความรู้พื้นฐานสำหรับนักเรียนที่ไม่มีพื้นฐานมาก่อน (ครบทั้ง 16 บทเรียน)
// ==============================================================

var LESSON_GUIDES = {
    dol: {
        overview: 'วงจร DOL (Direct On-Line) คือวิธีสตาร์ทมอเตอร์ 3 เฟสที่พื้นฐานที่สุด จ่ายไฟเข้ามอเตอร์โดยตรงผ่านสวิตช์แม่เหล็กไฟฟ้า (แมกเนติกคอนแทคเตอร์) โดยมีปุ่มกด START และ STOP ควบคุมให้มอเตอร์ทำงานค้างต่อเนื่องได้โดยไม่ต้องกดปุ่มค้างไว้',
        whyNeeded: 'ถ้าใช้สวิตช์เปิด-ปิดธรรมดา เวลาไฟดับแล้วไฟกลับมา มอเตอร์จะติดเองทันทีซึ่งอันตรายมาก แต่ DOL ใช้แมกเนติกคอนแทคเตอร์ช่วยตัดวงจรอัตโนมัติเมื่อไฟดับ และมีโอเวอร์โหลดรีเลย์ป้องกันมอเตอร์ไหม้เมื่อกินกระแสเกิน',
        keyParts: [
            { name: 'F2 (Overload Relay)', desc: 'ตัวป้องกันมอเตอร์ไหม้ เมื่อกระแสเกินนานๆ หน้าสัมผัส 95-96 (NC) จะเปิดตัดไฟวงจรควบคุม และ 97-98 (NO) จะปิดเปิดไฟเตือน TRIP' },
            { name: 'S1 (ปุ่ม STOP สีแดง)', desc: 'หน้าสัมผัสปกติปิด (NC 1-2) กดเมื่อไหร่จะตัดไฟให้มอเตอร์หยุดทันที' },
            { name: 'S2 (ปุ่ม START สีเขียว)', desc: 'หน้าสัมผัสปกติเปิด (NO 3-4) กดแล้วจ่ายไฟเข้าคอยล์ K1 เพื่อเริ่มเดินมอเตอร์' },
            { name: 'K1 (Magnetic Contactor)', desc: 'สวิตช์แม่เหล็กไฟฟ้า มีคอยล์ A1-A2 และหน้าสัมผัสช่วย 13-14 (NO) ใช้ล็อกไฟค้างเอง (Self-Holding)' },
            { name: 'H1 / H2 / H3 (หลอดไฟสัญญาณ)', desc: 'เขียว (RUN) ติดตอนหมุน · แดง (STOP) ติดตอนหยุดรอ · เหลือง (TRIP) ติดตอนโอเวอร์โหลดตัด' }
        ],
        stepByStep: [
            'เปิดเบรกเกอร์ 220V ไฟไหลผ่าน F2(95-96) ไปรอที่ปุ่ม S2 และไหลผ่าน K1(21-22 NC) ไปติดหลอดแดง H2 (STOP)',
            'กดปุ่ม START (S2) ไฟไหลเข้าคอยล์ K1(A1-A2) ทำให้แมกเนติกดูด มอเตอร์เริ่มหมุน หลอดเขียว H1 ติด และ H2 ดับ',
            'พร้อมกันนั้นหน้าสัมผัสช่วย K1(13-14 NO) จะปิดตัวเอง ทำให้ไฟไหลอ้อมปุ่ม S2 เข้า K1 ต่อได้แม้ปล่อยมือ (เรียกว่า Self-Holding)',
            'กด STOP (S1) หรือเกิดโอเวอร์โหลด F2 ทริป ไฟที่คอยล์ K1 ขาด มอเตอร์หยุดทันที (ถ้า F2 ทริป หลอดเหลือง H3 จะติดเตือน)'
        ],
        safetyTip: 'ข้อผิดพลาดที่พบบ่อยที่สุดคือลืมต่อสาย K1(13-14 NO) ขนานกับปุ่ม START ทำให้กดแล้วหมุนแต่ปล่อยมือแล้วดับทันที'
    },
    fwd_rev: {
        overview: 'วงจรกลับทางหมุน (Forward / Reverse) ช่วยให้มอเตอร์ 3 เฟสหมุนได้ทั้งตามเข็มนาฬิกา (เดินหน้า FWD) และทวนเข็มนาฬิกา (ถอยหลัง REV) โดยใช้แมกเนติก 2 ตัวสลับคู่เฟสไฟเข้ามอเตอร์',
        whyNeeded: 'มอเตอร์ 3 เฟสเปลี่ยนทิศทางหมุนได้ด้วยการสลับสายไฟคู่ใดคู่หนึ่ง (เช่น L1 กับ L3) แต่ถ้าเผลอให้แมกเนติกทั้ง 2 ตัวดูดพร้อมกัน เฟส L1 กับ L3 จะชนกันจนลัดวงจรระเบิดได้ จึงต้องมีระบบป้องกันที่เรียกว่า Interlock',
        keyParts: [
            { name: 'K1 (FWD) และ K2 (REV)', desc: 'แมกเนติกตัวที่ 1 จ่ายไฟปกติ (L1-L2-L3) ตัวที่ 2 สลับเฟส (L3-L2-L1) เพื่อหมุนกลับทาง' },
            { name: 'S2 (FWD) และ S3 (REV)', desc: 'ปุ่มกดเลือกทิศทางเดินหน้าหรือถอยหลัง (แบบ NO 3-4)' },
            { name: 'หน้าสัมผัส NC Interlock (21-22)', desc: 'นำคอนแทค NC ของ K2 มาขวางหน้าคอยล์ K1 และนำ NC ของ K1 มาขวางหน้าคอยล์ K2 เพื่อไม่ให้ทำงานพร้อมกัน' }
        ],
        stepByStep: [
            'สถานะหยุด (สแตนด์บาย): ไฟผ่าน F2(95-96) → K1(31-32 NC) → K2(31-32 NC) ไปติดหลอดแดง H2',
            'กด FWD (S2) ไฟไหลผ่าน K2(21-22 NC) เข้าคอยล์ K1 และล็อกค้างด้วย K1(13-14) มอเตอร์หมุนเดินหน้า หลอดเขียว H1 ติด',
            'ขณะ K1 ทำงาน หน้าสัมผัส K1(21-22 NC) จะเปิดออก ดังนั้นต่อให้เผลอกดปุ่ม REV (S3) ไฟก็เข้า K2 ไม่ได้ ปลอดภัยจากการลัดวงจร',
            'เมื่อต้องการกลับทาง ต้องกด STOP (S1) ให้ K1 หยุดก่อน แล้วจึงกด REV (S3) ให้ K2 ทำงานหมุนถอยหลัง'
        ],
        safetyTip: 'ห้ามต่อสายจากปุ่ม S2/S3 เข้าคอยล์ K1/K2 ตรงๆ โดยข้ามหน้าสัมผัส NC (21-22) ของอีกฝั่ง เพราะจะทำให้เกิดการลัดวงจรเฟส (Phase Short) ทันทีเมื่อกดสลับทิศทาง'
    },
    star_delta: {
        overview: 'วงจร Star-Delta (Y-Δ) เป็นวิธีลดกระแสกระชากตอนสตาร์ทมอเตอร์ 3 เฟสขนาดใหญ่ โดยช่วงออกตัวจะต่อขดลวดมอเตอร์แบบสตาร์ (Y) เพื่อให้กินกระแสเหลือ 1 ใน 3 แล้วพอรอบหมุนใกล้เต็มจะสลับเป็นเดลต้า (Δ) เพื่อทำงานเต็มกำลัง',
        whyNeeded: 'มอเตอร์ขนาดใหญ่ (> 5–10 HP) ถ้าสตาร์ททางตรง (DOL) จะกินกระแสพุ่งสูงถึง 6–8 เท่าของพิกัด ทำให้ไฟตก เบรกเกอร์ทริป และขดลวดมอเตอร์เสื่อมเร็ว',
        keyParts: [
            { name: 'K1 (Main)', desc: 'แมกเนติกหลัก จ่ายไฟเข้าหัวขดลวด U1-V1-W1 ตลอดเวลาที่มอเตอร์ทำงาน' },
            { name: 'K3 (Star - Y)', desc: 'แมกเนติกช่วงออกตัว ทำหน้าที่ชอร์ตปลายขดลวด U2-V2-W2 รวมกันเป็นจุดเดียว' },
            { name: 'K2 (Delta - Δ)', desc: 'แมกเนติกช่วงทำงานเต็มพิกัด จ่ายไฟต่างเฟสเข้าปลายขดลวด U2-V2-W2' },
            { name: 'T1 (On-Delay Timer)', desc: 'ตัวตั้งเวลาหน่วง นับถอยหลังช่วง Star (เช่น 5 วินาที) แล้วสลับจาก K3 ไป K2 อัตโนมัติ' }
        ],
        stepByStep: [
            'กด START (S2) คอยล์ K1 และ Timer T1 ทำงานพร้อมล็อกค้างด้วย K1(13-14)',
            'ในช่วงแรกหน้าสัมผัส T1(15-16 NC) ยังปิดอยู่ ไฟจึงไหลผ่าน K2(21-22 NC) ไปสั่ง K3 (Star) ทำงาน — มอเตอร์ออกตัวนิ่มนวลแบบ Y',
            'เมื่อ T1 นับครบเวลา หน้าสัมผัส T1(15-16 NC) เปิดเพื่อตัด K3 ทันที แล้ว T1(15-18 NO) ปิดเพื่อส่งไฟผ่าน K3(21-22 NC) ไปสั่ง K2 (Delta)',
            'มอเตอร์ทำงานเต็มพิกัดแบบ Δ ต่อเนื่องจนกว่าจะกด STOP หรือโอเวอร์โหลด F2 ทริป'
        ],
        safetyTip: 'ต้องมี Interlock NC (21-22) ไขว้กันระหว่าง K2 (Delta) และ K3 (Star) เสมอ เพราะถ้าดูดพร้อมกันจะเกิดลัดวงจรระหว่างเฟสทันที'
    },
    water_pump: {
        overview: 'วงจรควบคุมปั๊มน้ำอัตโนมัติแบบ MAN / OFF / AUTO พร้อมระบบป้องกันน้ำแห้ง (Dry-Run Protection) สามารถเลือกสูบน้ำด้วยมือหรือปล่อยให้ลูกลอยสั่งสูบอัตโนมัติได้ และตัดปั๊มพร้อมไฟแจ้งเตือนหากน้ำไม่ไหลเกินเวลาที่ตั้งไว้',
        whyNeeded: 'ถ้าปั๊มน้ำเดินตัวเปล่าโดยไม่มีน้ำไหลผ่าน (น้ำแห้ง) ซีลยางและใบพัดจะร้อนจนไหม้เสียหายภายในไม่กี่นาที ระบบ Flow Switch + Timer T1 จึงช่วยป้องกันความเสียหายนี้โดยอัตโนมัติ',
        keyParts: [
            { name: 'SE (Selector Switch)', desc: 'สวิตช์บิดเลือกโหมด MAN (ควบคุมด้วยมือ) · OFF (ปิดระบบ) · AUTO (อัตโนมัติ)' },
            { name: 'Float_SW → R2', desc: 'สวิตช์ลูกลอยในถังพัก สั่งรีเลย์ R2 เมื่อน้ำพร่องให้เริ่มสูบ และตัดเมื่อน้ำเต็ม' },
            { name: 'Flow_SW → R1', desc: 'สวิตช์ตรวจการไหลของน้ำในท่อ สั่งรีเลย์ R1 เมื่อมีน้ำไหลผ่านจริงเพื่อหยุดการจับเวลา T1' },
            { name: 'T1 (Timer) และ H4 (ALARM)', desc: 'จับเวลารอน้ำไหลเข้าท่อ ถ้าครบเวลาแล้วยังไม่มีน้ำไหลจะตัดปั๊ม K1 และติดหลอดแดง H4 เตือน' }
        ],
        stepByStep: [
            'โหมด MAN: บิด SE ไป MAN แล้วกด START ปั๊มทำงานล็อกค้างด้วยมือ กด STOP เพื่อหยุด (เหมาะสำหรับทดสอบปั๊ม)',
            'โหมด AUTO (น้ำพร่อง): เมื่อ Float_SW สั่ง R2 ทำงาน ปั๊ม K1 เริ่มสูบพร้อม Timer T1 เริ่มจับเวลารอน้ำขึ้นท่อ',
            'กรณีปกติ (มีน้ำไหล): Flow_SW ตรวจพบน้ำไหล → R1 ทำงาน → ตัดไฟ T1 และล็อกปั๊มเดินต่อจนน้ำเต็มถังจึงหยุดเอง',
            'กรณีน้ำแห้ง (Dry-Run): ไม่มีน้ำไหล R1 ไม่ทำงาน → T1 นับจนครบเวลา → ตัดปั๊ม K1 ทันทีและติดหลอด H4 (ALARM)'
        ],
        safetyTip: 'ในวงจรจริงเซนเซอร์ลูกลอยและสวิตช์การไหลใช้แรงดันต่ำ 24VAC เพื่อความปลอดภัยจากไฟดูดในพื้นที่เปียกชื้น'
    },
    jogging: {
        overview: 'วงจร Jogging / Inching คือวงจรที่ให้เลือกได้ 2 โหมดระหว่างเดินเครื่องต่อเนื่อง (RUN) กับเดินชั่วคราวแบบ "กดติด-ปล่อยดับ" (JOG) เพื่อใช้ตั้งตำแหน่งเครื่องจักรอย่างแม่นยำ',
        whyNeeded: 'เวลาช่างต้องการขยับสายพานทีละนิดเพื่อจัดแนวชิ้นงาน หรือทดสอบทิศทางหมุนของใบพัด จะไม่ต้องการให้มอเตอร์ล็อกค้างเดินยาว การใช้ปุ่ม JOG ช่วยให้ขยับเครื่องได้สั้นๆ อย่างปลอดภัย',
        keyParts: [
            { name: 'S2 (ปุ่ม RUN - NO 3-4)', desc: 'กดแล้วมอเตอร์ทำงานล็อกค้างต่อเนื่องผ่านหน้าสัมผัสช่วย K1(13-14)' },
            { name: 'S3 (ปุ่ม JOG - Double-Pole)', desc: 'ปุ่มพิเศษที่มี 2 ชุดหน้าสัมผัสในตัว: NC (1-2) ไว้ตัดวงจรล็อกค้าง และ NO (3-4) ไว้จ่ายไฟตรงเข้าคอยล์ K1' }
        ],
        stepByStep: [
            'กด RUN (S2): ไฟเข้าคอยล์ K1 และล็อกค้างผ่านแขนง K1(13-14) → S3(1-2 NC) มอเตอร์จึงหมุนต่อเนื่อง',
            'กด JOG (S3): หน้าสัมผัส S3(1-2 NC) จะเปิดตัดวงจรล็อกค้างก่อน แล้ว S3(3-4 NO) จะปิดจ่ายไฟตรงให้ K1 หมุนเฉพาะตอนกดค้างไว้',
            'ปล่อยปุ่ม JOG (S3): ไฟที่เข้าคอยล์ K1 ขาดทันที มอเตอร์หยุดหมุนโดยไม่ล็อกค้าง'
        ],
        safetyTip: 'หัวใจของบทนี้คือการนำ S3(1-2 NC) ไปอนุกรมไว้ในแขนง Self-Holding ของ K1(13-14) ถ้าลืมใส่ พอกด JOG แล้วปล่อยมือมอเตอร์จะไม่ยอมหยุด!'
    },
    sequential: {
        overview: 'วงจรสตาร์ทมอเตอร์เรียงลำดับอัตโนมัติ (Auto Sequential) ใช้กด START เพียงครั้งเดียวให้มอเตอร์ตัวที่ 1 (M1) เริ่มทำงานก่อน จากนั้นรอเวลาตามที่ Timer T1 ตั้งไว้ แล้วสั่งมอเตอร์ตัวที่ 2 (M2) เดินตามอัตโนมัติ',
        whyNeeded: 'ในสายการผลิตที่มีสายพานหลายช่วงต่อกัน หรือระบบพัดลมระบายอากาศ+เครื่องจักรหลัก จำเป็นต้องสตาร์ททีละตัวเพื่อลดกระแสพีคพร้อมกัน และป้องกันวัสดุไปกองทับกันบนเครื่องที่ยังไม่หมุน',
        keyParts: [
            { name: 'K1 (มอเตอร์ตัวที่ 1)', desc: 'เริ่มเดินทันทีเมื่อกด START และล็อกค้างด้วย K1(13-14)' },
            { name: 'T1 (On-Delay Timer)', desc: 'ได้รับไฟพร้อมกับ K1 เพื่อเริ่มนับเวลาหน่วงก่อนเปิดสั่งมอเตอร์ตัวที่ 2' },
            { name: 'K2 (มอเตอร์ตัวที่ 2)', desc: 'รอรับไฟจากหน้าสัมผัสหน่วงเวลา T1(15-18 NO) เพื่อเดินตามอัตโนมัติ' }
        ],
        stepByStep: [
            'กด START (S2) → คอยล์ K1 และ Timer T1 ทำงานพร้อมกัน (M1 เริ่มหมุน ส่วน M2 ยังหยุด)',
            'T1 นับเวลาหน่วงตามที่ตั้งไว้ (เช่น 5 วินาที)',
            'ครบเวลา T1 → หน้าสัมผัส T1(15-18 NO) ปิดจ่ายไฟให้คอยล์ K2 → M2 เริ่มเดินตาม (ทำงานพร้อมกันทั้ง M1+M2)',
            'กด STOP (S1) หรือโอเวอร์โหลด F2 ทริป จะตัดทั้ง K1, T1 และ K2 พร้อมกันทั้งหมด'
        ],
        safetyTip: 'สังเกตว่าสายไฟที่ไปเลี้ยงคอยล์ T1 และขั้วร่วม T1(15) ต้องต่อจากด้านหลังปุ่ม START (จุดที่มีไฟเฉพาะตอน K1 ล็อกค้าง) เพื่อให้ T1 ดับเมื่อกด STOP'
    },
    two_station: {
        overview: 'วงจรควบคุมมอเตอร์จาก 2 จุด (2-Station Start/Stop) ช่วยให้สั่งเปิดหรือหยุดมอเตอร์ได้จากทั้งหน้าตู้คอนโทรลและสวิตช์อีกจุดที่อยู่ไกลออกไป (เช่น หัวสายพานและท้ายสายพาน)',
        whyNeeded: 'เครื่องจักรขนาดใหญ่หรือปั๊มน้ำที่ควบคุมจากหลายชั้นอาคาร ต้องให้พนักงานสามารถกดหยุดฉุกเฉินได้จากทุกจุด และกดเริ่มเดินได้สะดวกโดยไม่ต้องเดินกลับไปที่ตู้หลัก',
        keyParts: [
            { name: 'S1 (STOP 1) และ S3 (STOP 2)', desc: 'ปุ่มหยุดแบบ NC (1-2) ต้องนำมาต่อ "อนุกรม" กัน เพื่อให้กดจุดใดจุดหนึ่งก็ตัดไฟได้ทันที' },
            { name: 'S2 (START 1) และ S4 (START 2)', desc: 'ปุ่มสตาร์ทแบบ NO (3-4) ต้องนำมาต่อ "ขนาน" กัน เพื่อให้กดจุดใดจุดหนึ่งก็สั่งเดินเครื่องได้' }
        ],
        stepByStep: [
            'จำหลักการง่ายๆ ของช่างไฟฟ้า: "STOP อนุกรม — START ขนาน"',
            'ไฟผ่าน F2(95-96) → S1(1-2 NC) → S3(1-2 NC) จึงไปจ่ายเข้ากลุ่มปุ่ม START ทั้งสองจุด',
            'กด S2 (จุดที่ 1) หรือ S4 (จุดที่ 2) ก็จ่ายไฟเข้าคอยล์ K1 และล็อกค้างผ่าน K1(13-14) ได้เหมือนกัน',
            'กด S1 (จุดที่ 1) หรือ S3 (จุดที่ 2) ก็ตัดไฟคอยล์ K1 หยุดมอเตอร์ได้ทันที'
        ],
        safetyTip: 'ข้อผิดพลาดที่พบบ่อยคือต่อปุ่ม STOP ขนานกัน (จะทำให้กดหยุดไม่ได้ถ้าอีกปุ่มไม่ถูกกด) หรือต่อปุ่ม START อนุกรมกัน (จะทำให้ต้องกด 2 คนพร้อมกันถึงจะติด)'
    },
    limit_switch: {
        overview: 'วงจรกลับทางหมุนพร้อม Limit Switch (ประตูรั้วไฟฟ้า / รอกเครน) คือการเพิ่มสวิตช์ตัดสุดทาง LS1 และ LS2 เพื่อหยุดมอเตอร์อัตโนมัติทันทีที่ประตูหรือเครนเคลื่อนที่ไปชนสุดระยะ',
        whyNeeded: 'ถ้าไม่มีลิมิตสวิตช์ เวลาผู้ใช้งานลืมกด STOP ประตูหรือรอกจะวิ่งชนขอบจนสายสลิงขาดหรือมอเตอร์ไหม้ ลิมิตสวิตช์จึงเป็นตัวป้องกันระยะทางอัตโนมัติที่ขาดไม่ได้',
        keyParts: [
            { name: 'LS1 (Limit Switch เดินหน้า)', desc: 'หน้าสัมผัสปกติปิด NC (1-2) อนุกรมในแขนงคอยล์ K1 เมื่อชนสุดทางฝั่งเดินหน้าจะตัดเฉพาะ K1' },
            { name: 'LS2 (Limit Switch ถอยหลัง)', desc: 'หน้าสัมผัสปกติปิด NC (1-2) อนุกรมในแขนงคอยล์ K2 เมื่อชนสุดทางฝั่งถอยหลังจะตัดเฉพาะ K2' },
            { name: 'K1 / K2 (FWD / REV)', desc: 'แมกเนติกกลับทางหมุนพร้อม NC Interlock (21-22) ป้องกันเฟสชนกัน' }
        ],
        stepByStep: [
            'กด FWD (S2) ประตูเปิด/เครนเคลื่อนเดินหน้าจนชนสุดทาง → LS1 เปิดวงจรตัด K1 หยุดทันที',
            'แม้ LS1 จะเปิดค้างอยู่ แขนงถอยหลัง (K2) ยังทำงานได้ปกติ จึงกด REV (S3) เพื่อสั่งถอยกลับได้ทันที',
            'เมื่อถอยกลับมาชนสุดทางอีกฝั่ง → LS2 เปิดวงจรตัด K2 หยุดทันทีเช่นกัน'
        ],
        safetyTip: 'ต้องนำ LS1/LS2 มาอนุกรม "เฉพาะในแขนงทิศทางของตัวเอง" เท่านั้น ถ้านำไปอนุกรมหน้าปุ่มรวมจะทำให้กดกลับทางออกจากจุดสุดทางไม่ได้'
    },
    manual_sequential: {
        overview: 'วงจรสตาร์ทมอเตอร์เรียงลำดับด้วยมือ (Manual Sequential) บังคับลำดับความปลอดภัยให้ผู้ปฏิบัติงานต้องกดสตาร์ทมอเตอร์ตัวที่ 1 (M1) ก่อนเสมอ จึงจะสามารถกดสตาร์ทมอเตอร์ตัวที่ 2 (M2) ได้',
        whyNeeded: 'ในเครื่องจักรจริงบางชนิด เช่น ปั๊มน้ำมันหล่อลื่นคู่กับมอเตอร์หลัก หรือพัดลมดูดฝุ่นคู่กับเครื่องเลื่อย ถ้าเผลอกดเปิดเครื่องหลักก่อนเครื่องหล่อลื่น อาจทำให้ลูกปืนพังหรือเกิดอุบัติเหตุได้',
        keyParts: [
            { name: 'S2 (START M1) และ K1', desc: 'ปุ่มและแมกเนติกเครื่องหลัก สามารถกดสตาร์ทได้ก่อนเป็นอันดับแรก' },
            { name: 'K1(43-44 NO)', desc: 'หน้าสัมผัสเงื่อนไข นำไปอนุกรมหน้าปุ่ม S4 เพื่อเปิดทางให้ M2 สตาร์ทได้ก็ต่อเมื่อ K1 เดินแล้วเท่านั้น' },
            { name: 'S4 (START M2) และ K2', desc: 'ปุ่มและแมกเนติกเครื่องรอง สตาร์ทได้เฉพาะตอน K1 ทำงานอยู่' }
        ],
        stepByStep: [
            'ถ้าลองกด START M2 (S4) ตั้งแต่แรกจะไม่มีอะไรเกิดขึ้น เพราะหน้าสัมผัส K1(43-44 NO) ยังเปิดอยู่',
            'กด START M1 (S2) → K1 ทำงานล็อกค้าง ทำให้ K1(43-44 NO) ปิดส่งไฟไปรอที่ปุ่ม S4',
            'กด START M2 (S4) → K2 ทำงานและล็อกค้างด้วย K2(13-14) เดินพร้อมกันทั้ง M1+M2',
            'กด STOP (S1) ตัวเดียวจะตัดไฟทั้งหมด ทำให้ทั้ง M1 และ M2 หยุดพร้อมกัน'
        ],
        safetyTip: 'ต้องนำ K1(43-44 NO) ไปอนุกรม "ก่อนเข้าปุ่ม S4" ไม่ใช่ไปขนาน เพราะเราต้องการให้เป็นเงื่อนไขอนุญาตในการเดิน M2'
    },
    air_compressor: {
        overview: 'วงจรควบคุมปั๊มลมอัตโนมัติ (Air Compressor) ใช้สวิตช์เลือกโหมด MAN / OFF / AUTO ร่วมกับสวิตช์แรงดัน (Pressure Switch - PS) เพื่ออัดลมเข้าถังอัตโนมัติเมื่อลมลดและตัดเองเมื่อลมเต็ม',
        whyNeeded: 'ถังลมในอู่ซ่อมรถและโรงงานมีการใช้งานเป็นระยะ ถ้าต้องคอยเดินไปกดเปิด-ปิดปั๊มเองจะไม่สะดวกและเสี่ยงแรงดันเกินจนถังระเบิด Pressure Switch จึงคอยควบคุมแรงดันให้อยู่ในช่วงปลอดภัยตลอดเวลา',
        keyParts: [
            { name: 'SE (Selector Switch)', desc: 'เลือกโหมด MAN (เดินด้วยปุ่มกด) · OFF (ปิดระบบ) · AUTO (ให้สวิตช์แรงดันควบคุม)' },
            { name: 'PS (Pressure Switch)', desc: 'หน้าสัมผัส NC (1-2) จะปิดต่อวงจรเมื่อแรงดันลมต่ำ และจะดีดเปิดตัดปั๊มทันทีเมื่อแรงดันเต็มพิกัด' }
        ],
        stepByStep: [
            'โหมด MAN: บิด SE ไป MAN แล้วกด START ปั๊มลมทำงานล็อกค้างด้วย K1(13-14) และกด STOP หยุดได้ตามต้องการ',
            'โหมด AUTO (ลมต่ำ): บิด SE ไป AUTO ขณะแรงดันต่ำ หน้าสัมผัส PS(1-2 NC) ปิดอยู่ ปั๊มลม K1 จะเดินอัดลมเองทันที',
            'โหมด AUTO (ลมเต็ม): เมื่อแรงดันถึงค่าที่ตั้ง (เช่น 8 Bar) PS จะเปิดวงจรตัดปั๊ม K1 หยุดอัตโนมัติ',
            'หากเกิดโอเวอร์โหลด F2 ทริป จะตัดวงจรได้ทั้งโหมด MAN และ AUTO พร้อมไฟเหลือง H3 เตือน'
        ],
        safetyTip: 'F2 (95-96 NC) ต้องต่ออนุกรมอยู่ "ก่อนเข้าขั้วร่วม SE(C)" เสมอ เพื่อให้ป้องกันมอเตอร์ได้ครอบคลุมทั้งโหมด MAN และโหมด AUTO'
    },
    fwd_rev_pb: {
        overview: 'วงจรกลับทางหมุนแบบกดสลับทันที (Pushbutton + Electrical Interlock) เป็นการอัปเกรดจากบทที่ 02 โดยใช้ปุ่มกดแบบ Double-Pole (มีทั้ง NO และ NC ในปุ่มเดียว) ทำให้กดสลับเดินหน้า ↔ ถอยหลังได้ทันทีโดยไม่ต้องกด STOP ก่อน',
        whyNeeded: 'งานที่ต้องควบคุมทิศทางสลับไปมาบ่อยๆ เช่น แท่นกลึงหรือรอกเครน การกด STOP ทุกครั้งก่อนเปลี่ยนทิศทางจะช้าไม่ทันใจ วงจรนี้จึงใช้การล็อก 2 ชั้น (ปุ่มกด + หน้าสัมผัสแมกเนติก) เพื่อให้สลับได้เร็วและปลอดภัยสูงสุด',
        keyParts: [
            { name: 'S2 (FWD Double-Pole)', desc: 'เมื่อกดจะเปิด NC(1-2) ตัดแขนง REV ทันที แล้วปิด NO(3-4) สั่ง FWD' },
            { name: 'S3 (REV Double-Pole)', desc: 'เมื่อกดจะเปิด NC(1-2) ตัดแขนง FWD ทันที แล้วปิด NO(3-4) สั่ง REV' },
            { name: 'K1/K2 (21-22 NC)', desc: 'Electrical Interlock ชั้นที่ 2 ป้องกันไม่ให้คอยล์ทั้งสองทำงานพร้อมกันแม้ปุ่มกดจะมีปัญหา' }
        ],
        stepByStep: [
            'กด FWD (S2) → S2(1-2) ตัดทาง REV และ S2(3-4) สั่ง K1 เดินหน้าพร้อมล็อกค้าง',
            'ขณะหมุนเดินหน้า กด REV (S3) ทันที → S3(1-2 NC) ตัดไฟ K1 ให้หลุดก่อน แล้ว S3(3-4 NO) สั่ง K2 ถอยหลังและล็อกค้างทันที',
            'หากเผลอกดปุ่ม FWD และ REV พร้อมกันทั้งคู่ หน้าสัมผัส NC ของทั้งสองปุ่มจะเปิดทั้งคู่ ทำให้ไม่มีฝั่งใดทำงานได้เลย (ปลอดภัย 100%)'
        ],
        safetyTip: 'สังเกตการต่อไขว้: ไฟเข้าแขนง FWD (K1) ต้องผ่าน S3(1-2 NC) และ K2(21-22 NC) ส่วนแขนง REV (K2) ต้องผ่าน S2(1-2 NC) และ K1(21-22 NC)'
    },
    seq_stop: {
        overview: 'วงจรหยุดมอเตอร์เรียงลำดับถอยหลัง (LIFO Stop Sequence) เป็นคู่ตรงข้ามของบทที่ 06 กด START แล้วสายพาน M1 และ M2 เดินพร้อมกัน แต่เมื่อกด STOP สายพานตัวป้อน (M2) จะหยุดทันที แล้วรอเวลา T1 ให้สายพานหลัก (M1) เดินเคลียร์ของต่อจนหมดแล้วจึงหยุดตาม',
        whyNeeded: 'ถ้าสายพานหลักหยุดพร้อมตัวป้อน วัสดุที่ยังค้างอยู่บนสายพานจะกองเต็มและติดขัดตอนสตาร์ทครั้งถัดไป หรือในเตาอบที่ปิดฮีตเตอร์แล้วแต่ต้องให้พัดลมระบายความร้อนเป่าต่ออีกสักพัก',
        keyParts: [
            { name: 'K2 (M2 ตัวป้อน)', desc: 'หยุดทันทีเมื่อกดปุ่ม STOP (S1) และใช้ K2(21-22 NC) ส่งสัญญาณเริ่มนับเวลาให้ Timer T1' },
            { name: 'K1 (M1 ตัวหลัก)', desc: 'รับไฟตรงจากหลัง F2(96) (ไม่ผ่าน S1) จึงยังคงเดินเคลียร์ของต่อได้หลังกด STOP จนกว่า T1 จะครบเวลา' },
            { name: 'T1 (On-Delay Timer)', desc: 'เริ่มนับเวลาเฉพาะตอน "K1 ยังเดินอยู่แต่ K2 หยุดแล้ว" พอครบเวลาจะเปิด T1(15-16 NC) ตัด K1' }
        ],
        stepByStep: [
            'กด START (S2) → K2 ทำงานและล็อกค้าง พร้อม K2(43-44 NO) ปิดสั่ง K1 ทำงานล็อกค้างไปด้วย (T1 ยังไม่ทำงาน)',
            'กด STOP (S1) → ตัด K2 หยุดทันที แต่ K1 ยังล็อกค้างผ่าน F2(96) → K1(13-14) → T1(15-16 NC)',
            'เมื่อ K2 หยุด หน้าสัมผัส K2(21-22 NC) ปิดจ่ายไฟให้ Timer T1 เริ่มนับถอยหลังเคลียร์ของ',
            'ครบเวลา T1 → หน้าสัมผัส T1(15-16 NC) เปิดตัด K1 และดับ T1 ระบบกลับสู่สถานะ STOP อย่างเรียบร้อย'
        ],
        safetyTip: 'ระวังอย่าต่อสาย K1(13-14) ย้อนกลับไปชนขั้วเดียวกับ K2(A1) เพราะจะทำให้ไฟย้อนมาเลี้ยง K2 และกด STOP ไม่หยุด'
    },
    auto_cyclic: {
        overview: 'วงจรกลับทางหมุนอัตโนมัติ (Auto FWD/REV Cyclic) กด START ครั้งเดียวมอเตอร์จะหมุนเดินหน้าครบเวลา T1 แล้วสลับเป็นถอยหลังครบเวลา T2 จากนั้นรีเซ็ตวนรอบใหม่ไปเรื่อยๆ อัตโนมัติจนกว่าจะกด STOP',
        whyNeeded: 'เครื่องจักรอย่างเครื่องซักผ้าอุตสาหกรรม เครื่องผสมสารเคมี หรือเครื่องกวนสี ต้องการการหมุนสลับซ้าย-ขวาต่อเนื่องเพื่อให้ส่วนผสมเข้ากันทั่วถึงโดยไม่ต้องมีคนคอยสลับสวิตช์',
        keyParts: [
            { name: 'R1 (รีเลย์ล็อกรอบ)', desc: 'รีเลย์ช่วยสำหรับจำสถานะว่ากำลังเปิดรอบทำงานอยู่ เมื่อกด STOP จะตัด R1 หยุดทั้งหมดทันที' },
            { name: 'T1 (เวลาเดินหน้า FWD)', desc: 'ควบคุมให้ K1 หมุนเดินหน้าจนครบเวลา แล้วสลับไป K2' },
            { name: 'T2 (เวลาถอยหลัง REV)', desc: 'ควบคุมให้ K2 หมุนถอยหลังจนครบเวลา แล้วเปิด T2(15-16 NC) ตัดไฟ T1 เพื่อรีเซ็ตรอบใหม่' }
        ],
        stepByStep: [
            'กด START (S2) → รีเลย์ R1 ล็อกค้าง ไฟเขียว H1 ติด และเข้าสู่ช่วงเดินหน้า (K1 + T1 ทำงาน)',
            'T1 นับครบเวลา → ตัด K1 ทันทีและเปิดทางให้ K2 (ถอยหลัง) กับ T2 เริ่มทำงานแทน',
            'T2 นับครบเวลา → หน้าสัมผัส T2(15-16 NC) เปิดชั่วครู่เพื่อตัด T1 รีเซ็ตเวลากลับไปเริ่มที่ K1 (เดินหน้า) รอบใหม่',
            'กด STOP (S1) หรือ F2 ทริป → ตัด R1 หยุดทั้ง K1, K2, T1, T2 ทันที'
        ],
        safetyTip: 'ต้องมีทั้ง R1 (ล็อกรอบ) และ NC Interlock (K1/K2 21-22) เพื่อไม่ให้ไฟดับระหว่างจังหวะสลับและไม่ให้เฟสชนกัน'
    },
    dc_brake: {
        overview: 'วงจรเบรกมอเตอร์แบบอัตโนมัติ (Timed Braking) ใช้ปุ่ม STOP แบบ Double-Pole เพื่อตัดไฟเดินเครื่อง (K1) พร้อมจ่ายไฟเบรก (K2) ชั่วระยะเวลาหนึ่งตาม Timer T1 ให้มอเตอร์หยุดสนิทเร็วขึ้นแล้วตัดออกอัตโนมัติ',
        whyNeeded: 'มอเตอร์ที่มีใบเลื่อยหรือจานหมุนหนักๆ (ความเฉื่อยสูง) แม้กด STOP แล้วก็ยังหมุนฟรีต่อได้อีกหลายวินาทีซึ่งอันตรายต่อช่าง ระบบเบรกด้วย Timer ช่วยหยุดเครื่องได้รวดเร็วและปลอดภัย',
        keyParts: [
            { name: 'S1 (STOP/BRK Double-Pole)', desc: 'กดแล้วเปิด NC(1-2) ตัด K1 และปิด NO(3-4) กระตุ้นชุดเบรก K2+T1' },
            { name: 'K1 (Main RUN) และ K2 (BRAKE)', desc: 'มี NC Interlock (21-22) ไขว้กันเพื่อไม่ให้ไฟเดินเครื่องและไฟเบรกทำงานพร้อมกันเด็ดขาด' },
            { name: 'T1 (Brake Timer)', desc: 'จับเวลาเบรกสั้นๆ พอครบเวลาจะเปิด T1(15-16 NC) ตัด K2 เพื่อไม่ให้ขดลวดมอเตอร์ร้อน' }
        ],
        stepByStep: [
            'กด START (S2) → K1 ทำงานล็อกค้างผ่าน K2(21-22 NC) มอเตอร์หมุนปกติ',
            'กด STOP (S1) → ตัด K1 ทันที และสั่ง K2 (เบรก) + Timer T1 ทำงานล็อกค้างผ่าน K1(21-22 NC)',
            'เมื่อ T1 นับครบเวลาเบรก → เปิด T1(15-16 NC) ตัดทั้ง K2 และ T1 กลับสู่สถานะ STOP สนิท'
        ],
        safetyTip: 'ในงานจริงเวลาเบรกควรถูกตั้งไว้สั้นๆ (เช่น 1–3 วินาที) ให้พอหยุดสนิท เพื่อป้องกันมอเตอร์ร้อนหรือหมุนกลับทาง'
    },
    duty_standby: {
        overview: 'วงจรปั๊มน้ำ 2 ตัวสลับการทำงาน + สำรองเมื่อทริป (Duty / Standby Pump) ให้เลือกปั๊มหลักด้วยสวิตช์ P1 / OFF / P2 เพื่อเฉลี่ยชั่วโมงการใช้งาน และหากปั๊มหลักโอเวอร์โหลดทริป ระบบจะสลับไปเดินปั๊มสำรองให้ทันทีโดยอัตโนมัติ',
        whyNeeded: 'ระบบสำคัญอย่างปั๊มน้ำโรงพยาบาล อาคารสูง หรือพัดลมห้องเซิร์ฟเวอร์ ห้ามหยุดทำงานเด็ดขาด แม้ปั๊มตัวหนึ่งจะเสียหรือทริป อีกตัวต้องรับช่วงต่อได้ทันทีเพื่อความต่อเนื่องและปลอดภัย',
        keyParts: [
            { name: 'SE (เลือกปั๊มหลัก)', desc: 'ตำแหน่ง P1 เลือกปั๊ม 1 เป็นตัวหลัก · P2 เลือกปั๊ม 2 เป็นตัวหลัก · OFF ปิดทั้งคู่' },
            { name: 'F2/R1 (ชุดตรวจจับ OL ปั๊ม 1)', desc: 'เมื่อ F2 ทริป รีเลย์ R1 จะติดหลอด H3 (OL1), ตัด K1 และสลับไฟไปเดิน K2 สำรอง' },
            { name: 'F3/R2 (ชุดตรวจจับ OL ปั๊ม 2)', desc: 'เมื่อ F3 ทริป รีเลย์ R2 จะติดหลอด H4 (OL2), ตัด K2 และสลับไฟไปเดิน K1 สำรอง' }
        ],
        stepByStep: [
            'ตั้ง SE=P1 (ภาวะปกติ): ปั๊ม 1 (K1) ทำงานผ่าน R1(21-22 NC) เพียงตัวเดียว หลอดเขียว H1 ติด',
            'จำลอง F2 ทริป: R1 ทำงาน → หลอดเหลือง H3 (OL1) ติด · R1(21-22 NC) ตัดปั๊ม 1 · R1(13-14 NO) สลับไฟไปเดินปั๊ม 2 (K2) สำรองทันที!',
            'ตั้ง SE=P2 และจำลอง F3 ทริป: R2 ทำงานสลับกลับมาเดินปั๊ม 1 (K1) สำรองเช่นเดียวกัน พร้อมติดหลอด H4 (OL2)',
            'หากทริปทั้ง F2 และ F3 พร้อมกัน ระบบจะตัดทั้งสองปั๊มและติดหลอด H2+H3+H4 แจ้งเตือนครบ'
        ],
        safetyTip: 'การใช้รีเลย์ R1 และ R2 แยกชุดตรวจจับโอเวอร์โหลดช่วยไม่ให้เกิดไฟย้อน (Backfeed) ระหว่างสายของปั๊ม 1 และปั๊ม 2'
    },
    fwd_rev_sd: {
        overview: 'วงจรกลับทางหมุน + Star-Delta (FWD/REV + Y-Δ) คือบททดสอบขั้นสูงสุดที่รวมความสามารถของบทที่ 02 (กลับทางหมุน) เข้ากับบทที่ 03 (ลดกระแสสตาร์ท Y-Δ) เพื่อขับมอเตอร์ขนาดใหญ่ที่ต้องหมุนได้ทั้งสองทิศทาง',
        whyNeeded: 'เครนโรงงานขนาดใหญ่ เครื่องผสมคอนกรีต หรือเครื่องโม่ขนาด > 10 HP ทั้งต้องการเปลี่ยนทิศทางหมุนและต้องการลดกระแสกระชากตอนออกตัวไปพร้อมๆ กัน',
        keyParts: [
            { name: 'K1 (FWD) และ K2 (REV)', desc: 'เลือกทิศทางการหมุนเดินหน้าหรือถอยหลัง พร้อม NC Interlock (21-22) ป้องกันชนกัน' },
            { name: 'T1 (Timer Y→Δ)', desc: 'ได้รับไฟผ่าน K1(43-44 NO) || K2(43-44 NO) จึงทำงานได้ทั้งสองทิศทาง' },
            { name: 'K3 (Star) และ K4 (Delta)', desc: 'ออกตัวด้วย K3 (ชอร์ตจุดร่วม Y) แล้วสลับเป็น K4 (จ่ายต่างเฟส Δ) พร้อม Interlock NC ไขว้กัน' }
        ],
        stepByStep: [
            'กด FWD (S2) หรือ REV (S3) → K1 หรือ K2 ทำงานพร้อมล็อกค้าง',
            'หน้าสัมผัสช่วย (43-44 NO) ของตัวที่ทำงานจะส่งไฟเข้า Timer T1 และเข้าโหมด Star (K3) ก่อนเพื่อลดกระแสสตาร์ท',
            'เมื่อครบเวลา T1 → ตัด K3 (Star) และสลับเข้า K4 (Delta) เพื่อทำงานเต็มพิกัดได้ทั้งทิศทาง FWD และ REV',
            'ในวงจรกำลัง 3 เฟส: แขนง Delta (K4) ดึงไฟจากหลังจุดกลับเฟส F2(L1-L3) เพื่อให้ต่างเฟสถูกต้องทั้งสองทิศทาง'
        ],
        safetyTip: 'วงจรนี้มีคอนแทคเตอร์ 4 ตัว ต้องระวัง Interlock ทั้ง 2 คู่ คือ K1↔K2 (กันกลับเฟสชนกัน) และ K3↔K4 (กัน Star ชน Delta)'
    }
};

function getLessonGuide(lessonId) {
    return LESSON_GUIDES[lessonId] || null;
}

// <<< src/core/lesson_guides.js <<<

// >>> src/core/circuit_solver.js >>>
// ==============================================================
// MotorControl_Sim - Core: Pure Circuit Graph Solver & Grader
// จำลองการไหลของกระแสไฟ 220VAC ตรวจลัดวงจร (L-N Short), Self-holding, Interlock และตรวจงานอัตโนมัติ
// ==============================================================

function isContactClosed(contact, inputs, coils) {
    switch (contact.type) {
        case 'overload_nc': return !inputs.overloadTripped;
        case 'overload_no': return Boolean(inputs.overloadTripped);
        case 'overload2_nc': return !inputs.overload2Tripped;
        case 'overload2_no': return Boolean(inputs.overload2Tripped);
        case 'stop_nc': return !inputs.stopPressed;
        case 'stop_no': return Boolean(inputs.stopPressed);
        case 'stop2_nc': return !inputs.stop2Pressed;
        case 'start_no': return Boolean(inputs.startPressed);
        case 'start_nc': return !inputs.startPressed;
        case 'start2_no': return Boolean(inputs.start2Pressed);
        case 'rev_no': return Boolean(inputs.revPressed);
        case 'rev_nc': return !inputs.revPressed;
        case 'jog_no': return Boolean(inputs.jogPressed);
        case 'jog_nc': return !inputs.jogPressed && !inputs.jogReleasing;
        case 'selector_man': return inputs.selectorMode === 'MAN';
        case 'selector_auto': return inputs.selectorMode === 'AUTO';
        case 'ls1_nc': return !inputs.ls1Tripped;
        case 'ls2_nc': return !inputs.ls2Tripped;
        case 'pressure_nc': return !inputs.pressureFull;
        case 'flow_no': return Boolean(inputs.flowActive);
        case 'flow_nc': return !inputs.flowActive;
        case 'float_no': return Boolean(inputs.tankLow);
        case 'float_nc': return !inputs.tankLow;
        case 'coil_no': return Boolean(coils[contact.coil]);
        case 'coil_nc': return !coils[contact.coil];
        case 'timer_nc': return !inputs.t1TimedOut;
        case 'timer_no': return Boolean(inputs.t1TimedOut);
        case 'timer2_nc': return !inputs.t2TimedOut;
        case 'timer2_no': return Boolean(inputs.t2TimedOut);
        default: return false;
    }
}

function buildAdjacency(lesson, wires, inputs, coils, fault) {
    var adj = {};
    function addEdge(a, b) {
        if (!adj[a]) adj[a] = [];
        if (!adj[b]) adj[b] = [];
        adj[a].push(b);
        adj[b].push(a);
    }
    (wires || []).forEach(function (w) {
        if (w && w.from && w.to) addEdge(w.from, w.to);
    });
    (lesson.contacts || []).forEach(function (c) {
        if (fault && fault.type === 'contact_open' && fault.contactId === c.id) {
            return;
        }
        if (isContactClosed(c, inputs, coils)) addEdge(c.from, c.to);
    });
    return adj;
}

function bfsReachable(adj, startNode) {
    var visited = {};
    var queue = [startNode];
    visited[startNode] = true;
    while (queue.length > 0) {
        var cur = queue.shift();
        var nexts = adj[cur] || [];
        for (var i = 0; i < nexts.length; i++) {
            var n = nexts[i];
            if (!visited[n]) {
                visited[n] = true;
                queue.push(n);
            }
        }
    }
    return visited;
}

function filterActiveWires(lesson, wires) {
    var validTermMap = {};
    ((lesson && lesson.terminals) || []).forEach(function (t) {
        validTermMap[t.id] = true;
    });
    return (wires || []).filter(function (w) {
        return Boolean(w && validTermMap[w.from] && validTermMap[w.to]);
    });
}

// คำนวณสถานะวงจรจริงจากสายที่นักเรียนต่อ + ปุ่มกด + สถานะคอยล์เดิม (+ รองรับ fault injection สำหรับโหมดฝึกซ่อมบำรุง)
function solveCircuit(lesson, wires, inputs, prevCoils, placedComponentIds, fault) {
    var activeLesson = Array.isArray(placedComponentIds)
        ? getEffectiveLesson(lesson, placedComponentIds)
        : lesson;
    var activeWires = Array.isArray(placedComponentIds)
        ? filterActiveWires(activeLesson, wires)
        : (wires || []);

    var inp = inputs || {};
    var powerOn = inp.powerOn !== false;
    var coils = {};
    (lesson.coils || []).forEach(function (c) {
        coils[c.id] = false;
    });
    (activeLesson.coils || []).forEach(function (c) {
        coils[c.id] = Boolean(prevCoils && prevCoils[c.id]);
    });

    if (!powerOn) {
        var offLamps = {};
        (lesson.coils || []).forEach(function (c) { coils[c.id] = false; });
        (lesson.lamps || []).forEach(function (l) { offLamps[l.id] = false; });
        return {
            powerOn: false,
            shortCircuit: false,
            phaseShort: false,
            motorMode: 'POWER_OFF',
            coils: coils,
            lamps: offLamps,
            liveNodes: {},
            neutralNodes: {}
        };
    }

    var shortCircuit = false;
    var liveNodes = {};
    var neutralNodes = {};

    // วนหาจุดเสถียร (รองรับ Self-holding และ NC Interlock)
    for (var pass = 0; pass < 6; pass++) {
        var adj = buildAdjacency(activeLesson, activeWires, inp, coils, fault);
        liveNodes = bfsReachable(adj, 'L');
        neutralNodes = bfsReachable(adj, 'N');

        if (liveNodes['N']) {
            shortCircuit = true;
            (lesson.coils || []).forEach(function (c) { coils[c.id] = false; });
            break;
        }

        var nextCoils = {};
        (lesson.coils || []).forEach(function (c) { nextCoils[c.id] = false; });
        var changed = false;
        (activeLesson.coils || []).forEach(function (c) {
            var coilBroken = Boolean(fault && fault.type === 'coil_open' && fault.coilId === c.id);
            var on = !coilBroken && Boolean((liveNodes[c.a1] && neutralNodes[c.a2]) || (liveNodes[c.a2] && neutralNodes[c.a1]));
            nextCoils[c.id] = on;
            if (nextCoils[c.id] !== coils[c.id]) changed = true;
        });
        coils = nextCoils;
        if (!changed) break;
    }

    var lamps = {};
    (lesson.lamps || []).forEach(function (l) { lamps[l.id] = false; });
    (activeLesson.lamps || []).forEach(function (l) {
        lamps[l.id] = !shortCircuit && Boolean(
            (liveNodes[l.x1] && neutralNodes[l.x2]) ||
            (liveNodes[l.x2] && neutralNodes[l.x1])
        );
    });

    var modeRes = resolveMotorMode(lesson, coils, inp, shortCircuit, lamps);

    return {
        powerOn: true,
        shortCircuit: shortCircuit,
        phaseShort: modeRes.phaseShort,
        motorMode: modeRes.motorMode,
        coils: coils,
        lamps: lamps,
        liveNodes: liveNodes,
        neutralNodes: neutralNodes
    };
}

// คืนสถานะเปิด/ปิด (true = CLOSED, false = OPEN) ของหน้าสัมผัสทุกตัวจากคำสั่งและสถานะคอยล์
// ใช้ isContactClosed ร่วมกับแผงมาตรฐาน (ไม่รวม fault เพื่อไม่เปิดเผยจุดเสียบนแบบวงจรอ้างอิง)
function getContactStates(lesson, inputs, coils) {
    var states = {};
    var contacts = (lesson && Array.isArray(lesson.contacts)) ? lesson.contacts : [];
    var inp = inputs || {};
    var coilMap = coils || {};
    for (var i = 0; i < contacts.length; i++) {
        var c = contacts[i];
        if (!c || !c.id) continue;
        states[c.id] = Boolean(isContactClosed(c, inp, coilMap));
    }
    return states;
}

// คำนวณทิศทางการไหลของไฟฝั่ง L (ออกจากขั้ว L ตามระยะ BFS ที่เพิ่มขึ้น) เพื่อใช้แสดงแอนิเมชันช่วยสอน
// หมายเหตุ: ไฟ AC สลับทิศจริง แต่สมมติทิศ L -> โหลด เพื่อให้นักเรียนไล่วงจรได้เข้าใจง่าย
function computeCurrentFlow(lesson, wires, inputs, coils, placedComponentIds, fault) {
    var activeLesson = Array.isArray(placedComponentIds)
        ? getEffectiveLesson(lesson, placedComponentIds)
        : lesson;
    var activeWires = Array.isArray(placedComponentIds)
        ? filterActiveWires(activeLesson, wires)
        : (wires || []);
    var inp = inputs || {};
    if (inp.powerOn === false) {
        return { powerOn: false, shortCircuit: false, distances: {}, wireFlows: [], contactFlows: [], waitingNodes: [] };
    }

    var validTerms = {};
    ((activeLesson && activeLesson.terminals) || []).forEach(function (t) {
        validTerms[t.id] = true;
    });

    var adj = buildAdjacency(activeLesson, activeWires, inp, coils || {}, fault);
    var dist = { L: 0 };
    var queue = ['L'];
    while (queue.length > 0) {
        var cur = queue.shift();
        var d = dist[cur];
        var nexts = adj[cur] || [];
        for (var i = 0; i < nexts.length; i++) {
            var n = nexts[i];
            if (dist[n] === undefined) {
                dist[n] = d + 1;
                queue.push(n);
            }
        }
    }

    var shortCircuit = dist['N'] !== undefined;
    var wireFlows = (wires || []).map(function (w, idx) {
        if (!w || !validTerms[w.from] || !validTerms[w.to]) {
            return { idx: idx, active: false, direction: 0 };
        }
        var da = dist[w.from];
        var db = dist[w.to];
        if (da === undefined || db === undefined || da === db) {
            return { idx: idx, active: false, direction: 0 };
        }
        return {
            idx: idx,
            active: true,
            direction: da < db ? 1 : -1,
            from: da < db ? w.from : w.to,
            to: da < db ? w.to : w.from
        };
    });

    var contactFlows = ((activeLesson && activeLesson.contacts) || []).map(function (c) {
        var broken = Boolean(fault && fault.type === 'contact_open' && fault.contactId === c.id);
        var closed = !broken && isContactClosed(c, inp, coils || {});
        var da = dist[c.from];
        var db = dist[c.to];
        var active = closed && da !== undefined && db !== undefined && da !== db;
        return {
            id: c.id,
            active: active,
            closed: closed,
            from: (active && da > db) ? c.to : c.from,
            to: (active && da > db) ? c.from : c.to,
            direction: active ? (da < db ? 1 : -1) : 0
        };
    });

    // จุดรอ: ขั้วที่มีไฟจาก L มาถึงแล้ว แต่ติดหน้าสัมผัสที่เปิดอยู่
    var waitingMap = {};
    var waitingNodes = [];
    ((activeLesson && activeLesson.contacts) || []).forEach(function (c) {
        var broken = Boolean(fault && fault.type === 'contact_open' && fault.contactId === c.id);
        var closed = !broken && isContactClosed(c, inp, coils || {});
        if (closed) return;
        var aLive = dist[c.from] !== undefined;
        var bLive = dist[c.to] !== undefined;
        if (aLive && !bLive && !waitingMap[c.from]) {
            waitingMap[c.from] = true;
            waitingNodes.push({ termId: c.from, contactId: c.id });
        } else if (bLive && !aLive && !waitingMap[c.to]) {
            waitingMap[c.to] = true;
            waitingNodes.push({ termId: c.to, contactId: c.id });
        }
    });

    return {
        powerOn: true,
        shortCircuit: shortCircuit,
        distances: dist,
        wireFlows: wireFlows,
        contactFlows: contactFlows,
        waitingNodes: waitingNodes
    };
}

var MOTOR_MODE_RESOLVERS = {
    dol: function (coils) {
        return { phaseShort: false, motorMode: coils.K1 ? 'RUN' : 'STOPPED' };
    },
    fwd_rev: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if (coils.K1) return { phaseShort: false, motorMode: 'FWD' };
        if (coils.K2) return { phaseShort: false, motorMode: 'REV' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    star_delta: function (coils) {
        if (coils.K2 && coils.K3) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if (coils.K1 && coils.K3) return { phaseShort: false, motorMode: 'STAR' };
        if (coils.K1 && coils.K2) return { phaseShort: false, motorMode: 'DELTA' };
        if (coils.K1) return { phaseShort: false, motorMode: 'NO_WINDING' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    water_pump: function (coils, inp, lamps) {
        if (lamps && lamps.H4) return { phaseShort: false, motorMode: 'DRY_RUN_ALARM' };
        if (coils.K1) return { phaseShort: false, motorMode: 'PUMP_RUN' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    jogging: function (coils, inp) {
        if (coils.K1) return { phaseShort: false, motorMode: inp.jogPressed ? 'JOG' : 'RUN' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    sequential: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: false, motorMode: 'SEQ_BOTH' };
        if (coils.K1) return { phaseShort: false, motorMode: 'SEQ_M1' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    limit_switch: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if (coils.K1) return { phaseShort: false, motorMode: 'FWD' };
        if (coils.K2) return { phaseShort: false, motorMode: 'REV' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    manual_sequential: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: false, motorMode: 'SEQ_BOTH' };
        if (coils.K1) return { phaseShort: false, motorMode: 'SEQ_M1' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    air_compressor: function (coils) {
        return { phaseShort: false, motorMode: coils.K1 ? 'COMP_RUN' : 'STOPPED' };
    },
    seq_stop: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: false, motorMode: 'SEQ_BOTH' };
        if (coils.K1) return { phaseShort: false, motorMode: 'SEQ_STOP_WAIT' };
        if (coils.K2) return { phaseShort: false, motorMode: 'SEQ_M2_ONLY' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    auto_cyclic: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if (coils.K1) return { phaseShort: false, motorMode: 'FWD' };
        if (coils.K2) return { phaseShort: false, motorMode: 'REV' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    duty_standby: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: false, motorMode: 'SEQ_BOTH' };
        if (coils.K1) return { phaseShort: false, motorMode: 'PUMP1_RUN' };
        if (coils.K2) return { phaseShort: false, motorMode: 'PUMP2_RUN' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    fwd_rev_pb: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if (coils.K1) return { phaseShort: false, motorMode: 'FWD' };
        if (coils.K2) return { phaseShort: false, motorMode: 'REV' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    dc_brake: function (coils) {
        if (coils.K1 && coils.K2) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if (coils.K2) return { phaseShort: false, motorMode: 'BRAKING' };
        if (coils.K1) return { phaseShort: false, motorMode: 'RUN' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    },
    fwd_rev_sd: function (coils) {
        if ((coils.K1 && coils.K2) || (coils.K3 && coils.K4)) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
        if ((coils.K1 || coils.K2) && coils.K3) return { phaseShort: false, motorMode: 'STAR' };
        if ((coils.K1 || coils.K2) && coils.K4) return { phaseShort: false, motorMode: 'DELTA' };
        if (coils.K1 || coils.K2) return { phaseShort: false, motorMode: 'NO_WINDING' };
        return { phaseShort: false, motorMode: 'STOPPED' };
    }
};

function resolveMotorMode(lesson, coils, inp, shortCircuit, lamps) {
    if (shortCircuit) return { phaseShort: false, motorMode: 'SHORT_CIRCUIT' };
    var fn = MOTOR_MODE_RESOLVERS[lesson.id];
    var resolved = fn ? fn(coils, inp, lamps) : { phaseShort: false, motorMode: coils.K1 ? 'RUN' : 'STOPPED' };
    if (resolved.phaseShort) return { phaseShort: true, motorMode: 'PHASE_SHORT' };
    if (inp.overloadTripped && lesson.id !== 'duty_standby') return { phaseShort: false, motorMode: 'OVERLOAD' };
    return resolved;
}

// จำแนกสาเหตุการตัดเบรกเกอร์ตามลำดับความสำคัญที่แน่นอน:
// 1. CONTROL_SHORT (L ชน N ในวงจรควบคุม — ตัดไฟควบคุมก่อน จึงต้องตรวจเป็นอันดับแรก)
// 2. CONTACTOR_CONFLICT (คอยล์ที่ห้ามทำงานร่วมกันดูดพร้อมกันในวงจรควบคุม)
// 3. POWER_PHASE_SHORT (วงจรกำลัง 3 เฟสลัดระหว่างเฟส เฉพาะเมื่อเปิดโหมดตู้)
// หมายเหตุ: Overload Trip (F2/F3) ไม่ถือเป็น Breaker Trip
function classifyBreakerTrip(sim, powerSim, checkPower) {
    if (sim && sim.shortCircuit) return 'CONTROL_SHORT';
    if (sim && sim.phaseShort) return 'CONTACTOR_CONFLICT';
    if (checkPower && powerSim && powerSim.phaseShort) return 'POWER_PHASE_SHORT';
    return null;
}

function pushPilotLampChecks(checks, lessonId, standbyState, runStates, olState) {
    var allRunH1 = runStates.every(function (st) { return Boolean(st.lamps && st.lamps.H1); });
    var allRunH2Off = runStates.every(function (st) { return !(st.lamps && st.lamps.H2); });
    var allRunH3Off = runStates.every(function (st) { return !(st.lamps && st.lamps.H3); });

    var h1Ok = !(standbyState.lamps && standbyState.lamps.H1) && allRunH1 && !(olState.lamps && olState.lamps.H1);
    var h2Ok = Boolean(standbyState.lamps && standbyState.lamps.H2) && allRunH2Off;
    var h3Ok = !(standbyState.lamps && standbyState.lamps.H3) && allRunH3Off && Boolean(olState.lamps && olState.lamps.H3);

    var isFwdRevLamp = lessonId === 'fwd_rev' || lessonId === 'limit_switch' || lessonId === 'fwd_rev_pb' || lessonId === 'dc_brake' || lessonId === 'fwd_rev_sd';
    var h1Hint = isFwdRevLamp
        ? 'ต่อขนาน K1(43-44 NO) และ K2(43-44 NO) จาก F2(96) → H1(X1) และ H1(X2) → N'
        : 'ต่อ K1(A1) → H1(X1) และ H1(X2) → N เพื่อให้ไฟเขียวติดเฉพาะตอนมอเตอร์ทำงาน';
    var h2Hint = isFwdRevLamp
        ? 'ต่ออนุกรม F2(96) → K1(31-32 NC) → K2(31-32 NC) → H2(X1) และ H2(X2) → N'
        : 'ต่อ F2(96) → K1(21-22 NC) → H2(X1) และ H2(X2) → N เพื่อให้ไฟแดงติดตอนมอเตอร์หยุด';

    checks.push({
        label: '6. หลอดไฟ H1 (เขียว RUN) ติดเมื่อมอเตอร์ทำงาน และดับเมื่อหยุด/ทริป',
        pass: h1Ok,
        detail: h1Ok ? 'ผ่าน' : h1Hint
    });
    checks.push({
        label: '7. หลอดไฟ H2 (แดง STOP) ติดเมื่อสแตนด์บาย และดับเมื่อมอเตอร์ทำงาน',
        pass: h2Ok,
        detail: h2Ok ? 'ผ่าน' : h2Hint
    });
    checks.push({
        label: '8. หลอดไฟ H3 (เหลือง TRIP) ติดเฉพาะเมื่อโอเวอร์โหลด F2 ทริป (97-98 NO)',
        pass: h3Ok,
        detail: h3Ok ? 'ผ่าน' : 'ต่อ F2(95) → F2(97 NO) → F2(98) → H3(X1) และ H3(X2) → N'
    });
}

var LESSON_GRADERS = {
    dol: function (lesson, wires, s0, checks) {
        var sStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var sHold = solveCircuit(lesson, wires, { powerOn: true, startPressed: false }, sStart.coils);
        var sStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true }, sHold.coils);
        var sOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, sHold.coils);

        checks.push({ label: '2. กด START (S2) แล้ว K1 ทำงาน', pass: !sStart.shortCircuit && sStart.coils.K1 === true, detail: sStart.coils.K1 ? 'ผ่าน' : 'K1 ยังไม่ทำงาน ตรวจสาย L → F2 → S1 → S2 → K1(A1) และ A2 → N' });
        checks.push({ label: '3. ปล่อยปุ่ม START แล้ว K1 ยังล็อกค้าง (Self-Holding 13-14)', pass: !sHold.shortCircuit && sHold.coils.K1 === true, detail: sHold.coils.K1 ? 'ผ่าน' : 'K1 ดับเมื่อปล่อยมือ ลืมต่อหน้าสัมผัสช่วย K1(13-14) ขนานกับ S2' });
        checks.push({ label: '4. กด STOP (S1) แล้วมอเตอร์หยุด', pass: sHold.coils.K1 && !sStop.coils.K1, detail: !sStop.coils.K1 ? 'ผ่าน' : 'ปุ่ม STOP ตัดวงจรไม่ได้ ตรวจการต่ออนุกรม S1 (1-2)' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: sHold.coils.K1 && !sOl.coils.K1, detail: !sOl.coils.K1 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้อนุกรมหน้าวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [sHold], sOl);
    },
    fwd_rev: function (lesson, wires, s0, checks) {
        var fStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var fHold = solveCircuit(lesson, wires, { powerOn: true }, fStart.coils);
        var fInterlock = solveCircuit(lesson, wires, { powerOn: true, revPressed: true }, fHold.coils);
        var fStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true }, fHold.coils);
        var rStart = solveCircuit(lesson, wires, { powerOn: true, revPressed: true }, fStop.coils);
        var rHold = solveCircuit(lesson, wires, { powerOn: true }, rStart.coils);
        var rOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, rHold.coils);

        checks.push({ label: '2. กด FWD (S2) แล้วหมุนเดินหน้าและล็อกค้าง (K1)', pass: fHold.motorMode === 'FWD', detail: fHold.motorMode === 'FWD' ? 'ผ่าน' : 'K1 ไม่ทำงานหรือไม่ล็อกค้าง ตรวจ S2 และ K1(13-14) ผ่าน K2(21-22 NC)' });
        checks.push({ label: '3. ขณะหมุน FWD กด REV (S3) ต้องไม่ลัดวงจร (Interlock K1 NC)', pass: fHold.motorMode === 'FWD' && !fInterlock.phaseShort && fInterlock.motorMode === 'FWD', detail: !fInterlock.phaseShort && fInterlock.motorMode === 'FWD' ? 'ผ่าน' : 'อันตราย! K1 และ K2 ทำงานพร้อมกัน (ลืมต่อ NC Interlock 21-22)' });
        checks.push({ label: '4. กด STOP แล้วกด REV (S3) หมุนถอยหลังและล็อกค้าง (K2)', pass: !fStop.coils.K1 && rHold.motorMode === 'REV', detail: rHold.motorMode === 'REV' ? 'ผ่าน' : 'K2 ไม่ทำงานหรือไม่ล็อกค้าง ตรวจ S3 และ K2(13-14) ผ่าน K1(21-22 NC)' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: rHold.coils.K2 && !rOl.coils.K2 && !rOl.coils.K1, detail: !rOl.coils.K2 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้อนุกรมหน้าวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [fHold, rHold], rOl);
    },
    star_delta: function (lesson, wires, s0, checks) {
        var sdStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, s0.coils);
        var sdStar = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false }, sdStart.coils);
        var sdDelta = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true }, sdStar.coils);
        var sdStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true, t1TimedOut: true }, sdDelta.coils);
        var sdOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true, t1TimedOut: true }, sdDelta.coils);

        checks.push({ label: '2. กด START แล้วเข้าช่วง STAR (K1 + T1 + K3 ทำงาน และล็อกค้าง)', pass: sdStar.motorMode === 'STAR' && sdStar.coils.T1 === true, detail: sdStar.motorMode === 'STAR' && sdStar.coils.T1 ? 'ผ่าน' : 'ตรวจวงจร K1(13-14), T1(A1-A2) และแขนง Star: T1(15-16 NC) → K2(21-22 NC) → K3(A1)' });
        checks.push({ label: '3. ครบเวลา Timer สลับเป็น DELTA (K1 + K2 ทำงาน, K3 ตัด)', pass: sdStar.motorMode === 'STAR' && sdDelta.motorMode === 'DELTA' && !sdDelta.coils.K3 && !sdDelta.phaseShort, detail: sdDelta.motorMode === 'DELTA' ? 'ผ่าน' : 'ตรวจแขนง Delta: T1(15-18 NO) → K3(21-22 NC) → K2(A1)' });
        checks.push({ label: '4. กด STOP (S1) แล้วตัด K1, K2, T1 ทั้งหมด', pass: sdDelta.coils.K1 && !sdStop.coils.K1 && !sdStop.coils.K2 && !sdStop.coils.T1, detail: !sdStop.coils.K1 ? 'ผ่าน' : 'ปุ่ม STOP ตัดวงจรไม่สมบูรณ์' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: sdDelta.coils.K1 && !sdOl.coils.K1 && !sdOl.coils.K2, detail: !sdOl.coils.K1 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้ตัดวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [sdStar, sdDelta], sdOl);
    },
    water_pump: function (lesson, wires, s0, checks) {
        // โหมด MAN: กด START ล็อกค้าง, กด STOP หยุด
        var mStart = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', startPressed: true }, s0.coils);
        var mHold = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN' }, mStart.coils);
        var mStop = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', stopPressed: true }, mHold.coils);

        // โหมด AUTO: น้ำพร่องเริ่มสูบ -> มีน้ำไหลปกติ -> น้ำเต็มตัด -> น้ำแห้งครบเวลาตัดปั๊ม+ALARM
        var aPrime = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: true, flowActive: false, t1TimedOut: false }, {});
        var aFlow = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: true, flowActive: true, t1TimedOut: false }, aPrime.coils);
        var aFull = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: false, flowActive: false, t1TimedOut: false }, aFlow.coils);
        var aDry = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: true, flowActive: false, t1TimedOut: true }, aPrime.coils);
        var aOl = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', tankLow: true, flowActive: true, overloadTripped: true }, aFlow.coils);

        var manOk = mHold.coils.K1 && mHold.lamps.H1 && !mHold.lamps.H2 && !mStop.coils.K1;
        var primeOk = aPrime.coils.K1 && aPrime.coils.T1 && aPrime.lamps.H1 && !aPrime.lamps.H4;
        var flowOk = aFlow.coils.K1 && !aFlow.coils.T1 && aFlow.lamps.H1 && !aFlow.lamps.H4 && !aFull.coils.K1;
        var dryOk = !aDry.coils.K1 && aDry.coils.T1 && aDry.lamps.H4 && !aDry.lamps.H1;
        var olOk = !aOl.coils.K1 && aOl.lamps.H3 && !aOl.lamps.H1;
        var offLampOk = Boolean(s0.lamps && s0.lamps.H2) && !mHold.lamps.H2 && !aFlow.lamps.H2;

        checks.push({ label: '2. โหมด MAN: กด START แล้วปั๊มทำงานล็อกค้าง (K1 + H1 RUN) และกด STOP หยุดได้', pass: manOk, detail: manOk ? 'ผ่าน' : 'ตรวจสาย SE(MAN) → STOP → START ขนาน K1(13-14) → OL(95-96) → K1(A1) และ H1(X1)' });
        checks.push({ label: '3. โหมด AUTO (เริ่มสูบ): น้ำพร่อง (R2) สั่งปั๊ม K1 เดิน และ Timer T1 เริ่มจับเวลา', pass: primeOk, detail: primeOk ? 'ผ่าน' : 'ตรวจแขนง AUTO: SE(AUTO) → T1(8-5 NC) → R2(9-5 NO) → OL(95) และ R1(9-1 NC) → R2(12-8 NO) → T1(A1)' });
        checks.push({ label: '4. โหมด AUTO (มีน้ำไหล): Flow_SW (R1) ตัดไฟ T1 และสูบต่อจนน้ำเต็มถังตัดเอง', pass: flowOk, detail: flowOk ? 'ผ่าน' : 'ตรวจ R1(9-5 NO) ขนานกับ T1(8-5 NC) และ R1(9-1 NC) ตัดไฟ T1 เมื่อมีน้ำไหล' });
        checks.push({ label: '5. โหมด AUTO (น้ำแห้ง Dry-Run): ครบเวลา T1 ต้องตัดปั๊ม K1 และติดหลอด H4 (ALARM)', pass: dryOk, detail: dryOk ? 'ผ่าน' : 'ตรวจ T1(8-5 NC) ตัดปั๊ม และ T1(A1) → T1(1-3 NO) → H4(X1) เพื่อติดหลอด ALARM' });
        checks.push({ label: '6. โอเวอร์โหลด OL (F2) ทริปตัดปั๊ม K1 และติดหลอด H3 (OL)', pass: olOk, detail: olOk ? 'ผ่าน' : 'ตรวจ OL(95-96 NC) อนุกรมก่อน K1(A1) และ OL(97-98 NO) เข้า H3(X1)' });
        checks.push({ label: '7. หลอด H2 (OFF) ติดเมื่อปั๊มหยุดและดับเมื่อปั๊มทำงาน', pass: offLampOk, detail: offLampOk ? 'ผ่าน' : 'ต่อ L → K1(21-22 NC) → H2(X1) และ H2(X2) → N' });
    },
    jogging: function (lesson, wires, s0, checks) {
        var rStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var rHold = solveCircuit(lesson, wires, { powerOn: true }, rStart.coils);
        var rStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true }, rHold.coils);
        var jPress = solveCircuit(lesson, wires, { powerOn: true, jogPressed: true }, rStop.coils);
        var jMid = solveCircuit(lesson, wires, { powerOn: true, jogPressed: false, jogReleasing: true }, jPress.coils);
        var jRel = solveCircuit(lesson, wires, { powerOn: true, jogPressed: false }, jMid.coils);
        var rOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, rHold.coils);

        checks.push({ label: '2. กด RUN (S2) แล้ว K1 ทำงานและล็อกค้าง (Self-Holding ผ่าน S3 NC)', pass: rHold.coils.K1 === true && !rHold.shortCircuit, detail: rHold.coils.K1 ? 'ผ่าน' : 'ตรวจสาย S2(3) → K1(13-14) → S3(1-2 NC) → S2(4) → K1(A1)' });
        checks.push({ label: '3. กด JOG (S3) แล้วมอเตอร์หมุนเฉพาะตอนกดค้าง และปล่อยมือต้องหยุดทันที', pass: jPress.coils.K1 === true && jRel.coils.K1 === false, detail: (jPress.coils.K1 && !jRel.coils.K1) ? 'ผ่าน' : (!jPress.coils.K1 ? 'กด JOG แล้ว K1 ไม่ทำงาน ตรวจ S3(3-4 NO) → K1(A1)' : 'ปล่อย JOG แล้ว K1 ยังล็อกค้าง! ลืมอนุกรม S3(1-2 NC) ในแขนง Self-Holding K1(13-14)') });
        checks.push({ label: '4. กด STOP (S1) แล้วมอเตอร์หยุดทำงาน', pass: rHold.coils.K1 && !rStop.coils.K1, detail: !rStop.coils.K1 ? 'ผ่าน' : 'ปุ่ม STOP (S1) ตัดวงจรไม่ได้' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: rHold.coils.K1 && !rOl.coils.K1, detail: !rOl.coils.K1 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้อนุกรมหน้าวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [rHold], rOl);
    },
    sequential: function (lesson, wires, s0, checks) {
        var sqStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, s0.coils);
        var sqM1 = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false }, sqStart.coils);
        var sqBoth = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true }, sqM1.coils);
        var sqStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true, t1TimedOut: true }, sqBoth.coils);
        var sqOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true, t1TimedOut: true }, sqBoth.coils);

        checks.push({ label: '2. กด START แล้ว M1 (K1) + Timer T1 ทำงานและล็อกค้าง (M2 ยังไม่เดิน)', pass: sqM1.coils.K1 === true && sqM1.coils.T1 === true && sqM1.coils.K2 === false, detail: (sqM1.coils.K1 && sqM1.coils.T1 && !sqM1.coils.K2) ? 'ผ่าน' : 'ตรวจวงจร K1(13-14) และ T1(A1-A2) โดย K2 ต้องรอ T1(15-18 NO)' });
        checks.push({ label: '3. ครบเวลา Timer T1 แล้ว M2 (K2) เดินตามอัตโนมัติ (K1 + K2 เดินพร้อมกัน)', pass: sqBoth.coils.K1 === true && sqBoth.coils.K2 === true, detail: (sqBoth.coils.K1 && sqBoth.coils.K2) ? 'ผ่าน' : 'ตรวจแขนง M2: K1(14) → T1(15-18 NO) → K2(A1) และ K2(A2) → N' });
        checks.push({ label: '4. กด STOP (S1) แล้วตัด K1, K2, T1 ทั้งหมด', pass: sqBoth.coils.K1 && !sqStop.coils.K1 && !sqStop.coils.K2 && !sqStop.coils.T1, detail: !sqStop.coils.K1 && !sqStop.coils.K2 ? 'ผ่าน' : 'ปุ่ม STOP ตัดวงจรไม่ครบทุกคอยล์' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: sqBoth.coils.K1 && !sqOl.coils.K1 && !sqOl.coils.K2, detail: !sqOl.coils.K1 && !sqOl.coils.K2 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้ตัดวงจรควบคุมทั้งหมด' });
        pushPilotLampChecks(checks, lesson.id, s0, [sqM1, sqBoth], sqOl);
    },
    two_station: function (lesson, wires, s0, checks) {
        var s1Start = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var s1Hold = solveCircuit(lesson, wires, { powerOn: true }, s1Start.coils);
        var s1Stop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true }, s1Hold.coils);
        var s2Start = solveCircuit(lesson, wires, { powerOn: true, start2Pressed: true }, s1Stop.coils);
        var s2Hold = solveCircuit(lesson, wires, { powerOn: true }, s2Start.coils);
        var s2Stop = solveCircuit(lesson, wires, { powerOn: true, stop2Pressed: true }, s2Hold.coils);
        var sOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, s2Hold.coils);

        checks.push({ label: '2. กด START 1 (S2) แล้ว K1 ทำงานล็อกค้าง และกด STOP 1 (S1) หยุดได้', pass: s1Hold.coils.K1 === true && !s1Stop.coils.K1, detail: (s1Hold.coils.K1 && !s1Stop.coils.K1) ? 'ผ่าน' : 'ตรวจวงจรจุดที่ 1: S1(1-2 NC) → S2(3-4 NO) ขนาน K1(13-14)' });
        checks.push({ label: '3. กด START 2 (S4) แล้ว K1 ทำงานล็อกค้าง (ขนานปุ่ม START)', pass: s2Hold.coils.K1 === true && !s2Hold.shortCircuit, detail: s2Hold.coils.K1 ? 'ผ่าน' : 'ลืมต่อปุ่ม START 2 (S4: 3-4 NO) ขนานกับ START 1 (S2)' });
        checks.push({ label: '4. กด STOP 2 (S3) แล้วตัดวงจรหยุดมอเตอร์ได้ (อนุกรมปุ่ม STOP)', pass: s2Hold.coils.K1 === true && !s2Stop.coils.K1, detail: !s2Stop.coils.K1 ? 'ผ่าน' : 'ลืมต่อปุ่ม STOP 2 (S3: 1-2 NC) อนุกรมกับ STOP 1 (S1)' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: s2Hold.coils.K1 && !sOl.coils.K1, detail: !sOl.coils.K1 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้อนุกรมหน้าวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [s1Hold, s2Hold], sOl);
    },
    limit_switch: function (lesson, wires, s0, checks) {
        var fStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var fHold = solveCircuit(lesson, wires, { powerOn: true }, fStart.coils);
        var fInterlock = solveCircuit(lesson, wires, { powerOn: true, revPressed: true }, fHold.coils);
        var fLs1 = solveCircuit(lesson, wires, { powerOn: true, ls1Tripped: true }, fHold.coils);
        var rStartWhileLs1 = solveCircuit(lesson, wires, { powerOn: true, ls1Tripped: true, revPressed: true }, fLs1.coils);
        var rHold = solveCircuit(lesson, wires, { powerOn: true }, rStartWhileLs1.coils);
        var rLs2 = solveCircuit(lesson, wires, { powerOn: true, ls2Tripped: true }, rHold.coils);
        var rOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, rHold.coils);

        var fwdAndInterlockOk = fHold.motorMode === 'FWD' && !fInterlock.phaseShort && fInterlock.motorMode === 'FWD';
        var ls1Ok = fHold.motorMode === 'FWD' && !fLs1.coils.K1 && rHold.motorMode === 'REV';
        var ls2Ok = rHold.motorMode === 'REV' && !rLs2.coils.K2 && !rLs2.coils.K1;

        checks.push({ label: '2. กด FWD (S2) ล็อกค้าง (K1) และมี NC Interlock ป้องกันกด REV ชนกัน', pass: fwdAndInterlockOk, detail: fwdAndInterlockOk ? 'ผ่าน' : 'ตรวจแขนง FWD: S2 || K1(13-14) → LS1(1-2 NC) → K2(21-22 NC) → K1(A1)' });
        checks.push({ label: '3. ชนสุดทาง FWD (LS1) ต้องตัด K1 ทันที และยังสั่งถอยกลับ REV (S3) ได้', pass: ls1Ok, detail: ls1Ok ? 'ผ่าน' : 'ต้องอนุกรม LS1(1-2 NC) เฉพาะในแขนง K1 เพื่อให้ตัดเฉพาะทางเดินหน้าแต่ยังสั่งถอยหลัง K2 ได้' });
        checks.push({ label: '4. ชนสุดทาง REV (LS2) ต้องตัด K2 ทันที (ป้องกันชนสุดทางถอยหลัง)', pass: ls2Ok, detail: ls2Ok ? 'ผ่าน' : 'ต้องอนุกรม LS2(1-2 NC) ในแขนง K2 เพื่อตัดมอเตอร์เมื่อชนสุดทางถอยหลัง' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: rHold.coils.K2 && !rOl.coils.K2 && !rOl.coils.K1, detail: !rOl.coils.K2 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้อนุกรมหน้าวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [fHold, rHold], rOl);
    },
    manual_sequential: function (lesson, wires, s0, checks) {
        // ทดสอบกด M2 (S4) ก่อน M1 (K1) -> ต้องห้ามทำงาน!
        var m2TooEarly = solveCircuit(lesson, wires, { powerOn: true, start2Pressed: true }, s0.coils);
        var m1Start = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var m1Hold = solveCircuit(lesson, wires, { powerOn: true }, m1Start.coils);
        var m2Start = solveCircuit(lesson, wires, { powerOn: true, start2Pressed: true }, m1Hold.coils);
        var m2Hold = solveCircuit(lesson, wires, { powerOn: true }, m2Start.coils);
        var sqStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true }, m2Hold.coils);
        var sqOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, m2Hold.coils);

        var interlockOrderOk = !m2TooEarly.shortCircuit && !m2TooEarly.coils.K2 && !m2TooEarly.coils.K1;
        var m1Ok = m1Hold.coils.K1 === true && m1Hold.coils.K2 === false;
        var m2Ok = m2Hold.coils.K1 === true && m2Hold.coils.K2 === true;
        var stopAndOlOk = !sqStop.coils.K1 && !sqStop.coils.K2 && !sqOl.coils.K1 && !sqOl.coils.K2;

        checks.push({ label: '2. ล็อกลำดับสตาร์ท: กด START M2 (S4) ก่อน M1 เดิน ต้องสตาร์ทไม่ได้ (K1 43-44 NO)', pass: interlockOrderOk, detail: interlockOrderOk ? 'ผ่าน' : 'M2 สตาร์ทได้เองก่อน M1! ต้องนำหน้าสัมผัส K1(43-44 NO) มาอนุกรมก่อนเข้าปุ่ม S4' });
        checks.push({ label: '3. กด START M1 (S2) แล้ว K1 ทำงานและล็อกค้าง (M2 ยังไม่เดิน)', pass: m1Ok, detail: m1Ok ? 'ผ่าน' : 'ตรวจแขนง M1: S1(2) → S2(3-4) ขนาน K1(13-14) → K1(A1)' });
        checks.push({ label: '4. เมื่อ M1 เดินอยู่ กด START M2 (S4) แล้ว K2 เดินและล็อกค้างพร้อม M1', pass: m2Ok, detail: m2Ok ? 'ผ่าน' : 'ตรวจแขนง M2: K1(43-44 NO) → S4(3-4) ขนาน K2(13-14) → K2(A1)' });
        checks.push({ label: '5. กด STOP (S1) หรือโอเวอร์โหลด F2 ทริป แล้วตัดทั้ง K1 และ K2 พร้อมกัน', pass: m2Ok && stopAndOlOk, detail: stopAndOlOk ? 'ผ่าน' : 'S1 (1-2) หรือ F2 (95-96) ไม่ได้อนุกรมหน้าสุดตัดทั้ง K1 และ K2' });
        pushPilotLampChecks(checks, lesson.id, s0, [m1Hold, m2Hold], sqOl);
    },
    air_compressor: function (lesson, wires, s0, checks) {
        // โหมด MAN: กด START ล็อกค้าง, กด STOP หยุด
        var mStart = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', startPressed: true }, s0.coils);
        var mHold = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN' }, mStart.coils);
        var mStop = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', stopPressed: true }, mHold.coils);

        // โหมด AUTO: แรงดันต่ำ (pressureFull: false) ปั๊มเดินเอง -> แรงดันเต็ม (pressureFull: true) ปั๊มตัดเอง
        var aLow = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', pressureFull: false }, {});
        var aFull = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', pressureFull: true }, aLow.coils);
        var aOl = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', pressureFull: false, overloadTripped: true }, aLow.coils);

        var manOk = mHold.coils.K1 === true && !mStop.coils.K1;
        var autoLowOk = aLow.coils.K1 === true && !aLow.shortCircuit;
        var autoFullOk = aLow.coils.K1 === true && aFull.coils.K1 === false;
        var olOk = aLow.coils.K1 === true && aOl.coils.K1 === false;

        checks.push({ label: '2. โหมด MAN: กด START (S2) ปั๊มลมทำงานล็อกค้าง และกด STOP (S1) หยุดได้', pass: manOk, detail: manOk ? 'ผ่าน' : 'ตรวจแขนง MAN: SE(MAN) → S1(1-2 NC) → S2(3-4 NO) ขนาน K1(13-14) → K1(A1)' });
        checks.push({ label: '3. โหมด AUTO (แรงดันต่ำ): Pressure Switch PS (1-2 NC) สั่งปั๊ม K1 เดินอัตโนมัติ', pass: autoLowOk, detail: autoLowOk ? 'ผ่าน' : 'ตรวจแขนง AUTO: SE(AUTO) → PS(1-2 NC) → K1(A1)' });
        checks.push({ label: '4. โหมด AUTO (แรงดันเต็ม): PS เปิดวงจรตัดปั๊ม K1 หยุดอัตโนมัติ', pass: autoFullOk, detail: autoFullOk ? 'ผ่าน' : 'เมื่อแรงดันเต็ม PS ต้องตัดไฟไม่ให้เข้า K1(A1) (ตรวจว่าไม่ได้ต่อข้าม PS)' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรได้ทั้งโหมด MAN และ AUTO', pass: olOk, detail: olOk ? 'ผ่าน' : 'F2 (95-96) ต้องต่ออนุกรมก่อนเข้าขั้ว SE(C) เพื่อป้องกันทั้งสองโหมด' });
        pushPilotLampChecks(checks, lesson.id, s0, [mHold, aLow], aOl);
    },
    seq_stop: function (lesson, wires, s0, checks) {
        var sqStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, s0.coils);
        var sqBoth = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false }, sqStart.coils);
        var sqStopWait = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true, t1TimedOut: false }, sqBoth.coils);
        var sqWaitHold = solveCircuit(lesson, wires, { powerOn: true, stopPressed: false, t1TimedOut: false }, sqStopWait.coils);
        var sqDone = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true }, sqWaitHold.coils);
        var sqOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true, t1TimedOut: false }, sqBoth.coils);

        var startOk = !sqBoth.shortCircuit && sqBoth.coils.K1 === true && sqBoth.coils.K2 === true && sqBoth.coils.T1 === false;
        var stopWaitOk = sqStopWait.coils.K2 === false && sqStopWait.coils.K1 === true && sqStopWait.coils.T1 === true &&
            sqWaitHold.coils.K2 === false && sqWaitHold.coils.K1 === true && sqWaitHold.coils.T1 === true;
        var doneOk = sqDone.coils.K1 === false && sqDone.coils.K2 === false && sqDone.coils.T1 === false;
        var olOk = sqBoth.coils.K1 && sqBoth.coils.K2 && !sqOl.coils.K1 && !sqOl.coils.K2 && !sqOl.coils.T1;

        checks.push({ label: '2. กด START (S2) แล้ว M1 (K1) และ M2 (K2) เดินพร้อมกันและล็อกค้าง (T1 ยังไม่นับ)', pass: startOk, detail: startOk ? 'ผ่าน' : 'ตรวจวงจร K2(13-14) และ K1 ผ่าน K2(43-44 NO) ขนาน K1(13-14) → T1(15-16 NC) → K1(A1)' });
        checks.push({ label: '3. กด STOP (S1) แล้ว M2 (K2) หยุดทันที แต่ M1 (K1) ยังเดินพร้อม Timer T1 เริ่มนับเวลา', pass: stopWaitOk, detail: stopWaitOk ? 'ผ่าน' : 'ตรวจแขนง K1 จาก F2(96) (ไม่ผ่าน S1) และแขนง T1: F2(96) → K1(43-44 NO) → K2(21-22 NC) → T1(A1)' });
        checks.push({ label: '4. ครบเวลา Timer T1 แล้ว M1 (K1) หยุดตามและระบบกลับสู่ STOP', pass: doneOk, detail: doneOk ? 'ผ่าน' : 'ตรวจ T1(15-16 NC) ที่อนุกรมตัดไฟคอยล์ K1(A1) เมื่อครบเวลา' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดทั้ง M1, M2 และ T1 ทันที', pass: olOk, detail: olOk ? 'ผ่าน' : 'F2 (95-96) ต้องต่ออนุกรมหน้าสุดตัดวงจรควบคุมทั้งหมด' });
        pushPilotLampChecks(checks, lesson.id, s0, [sqBoth, sqWaitHold], sqOl);
    },
    auto_cyclic: function (lesson, wires, s0, checks) {
        var cStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, t1TimedOut: false, t2TimedOut: false }, s0.coils);
        var cFwd = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false, t2TimedOut: false }, cStart.coils);
        var cRev = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true, t2TimedOut: false }, cFwd.coils);
        var cReset = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true, t2TimedOut: true }, cRev.coils);
        var cStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true, t1TimedOut: false, t2TimedOut: false }, cFwd.coils);
        var cOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true, t1TimedOut: false, t2TimedOut: false }, cFwd.coils);

        var fwdOk = !cFwd.shortCircuit && !cFwd.phaseShort && cFwd.coils.R1 && cFwd.coils.K1 && !cFwd.coils.K2 && cFwd.coils.T1 && !cFwd.coils.T2;
        var revOk = !cRev.shortCircuit && !cRev.phaseShort && cRev.coils.R1 && cRev.coils.K2 && !cRev.coils.K1 && cRev.coils.T2;
        var resetOk = cReset.coils.R1 && !cReset.coils.T1;
        var stopAndOlOk = !cStop.coils.R1 && !cStop.coils.K1 && !cStop.coils.K2 && !cStop.coils.T1 &&
            !cOl.coils.R1 && !cOl.coils.K1 && !cOl.coils.K2;

        checks.push({ label: '2. กด START แล้วล็อกรอบ R1 และหมุนเดินหน้า (K1 + T1 ทำงาน, K2 หยุด)', pass: fwdOk, detail: fwdOk ? 'ผ่าน' : 'ตรวจวงจร R1(13-14) และแขนง FWD: R1(A1) → T1(15-16 NC) → K2(21-22 NC) → K1(A1) พร้อม T1' });
        checks.push({ label: '3. ครบเวลา T1 แล้วสลับเป็นถอยหลัง (K2 + T2 ทำงาน, K1 ตัดไม่ชนเฟส)', pass: revOk, detail: revOk ? 'ผ่าน' : 'ตรวจแขนง REV: T1(15-18 NO) → K1(21-22 NC) → K2(A1) → T2(A1)' });
        checks.push({ label: '4. ครบเวลา T2 แล้วตัด T1 เพื่อรีเซ็ตรอบใหม่ (R1 ยังล็อกค้าง)', pass: resetOk, detail: resetOk ? 'ผ่าน' : 'ตรวจสายรีเซ็ต T1: R1(A1) → T2(15-16 NC) → T1(A1)' });
        checks.push({ label: '5. กด STOP (S1) หรือโอเวอร์โหลด F2 ทริปแล้วตัดทั้งระบบ', pass: stopAndOlOk, detail: stopAndOlOk ? 'ผ่าน' : 'S1(1-2) และ F2(95-96) ต้องต่ออนุกรมหน้าคอยล์ R1' });
        pushPilotLampChecks(checks, lesson.id, s0, [cFwd, cRev], cOl);
    },
    duty_standby: function (lesson, wires, s0, checks) {
        var p1Normal = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', overloadTripped: false, overload2Tripped: false }, {});
        var p1Failover = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', overloadTripped: true, overload2Tripped: false }, p1Normal.coils);
        var p2Normal = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', overloadTripped: false, overload2Tripped: false }, {});
        var p2Failover = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'AUTO', overloadTripped: false, overload2Tripped: true }, p2Normal.coils);
        var bothTrip = solveCircuit(lesson, wires, { powerOn: true, selectorMode: 'MAN', overloadTripped: true, overload2Tripped: true }, p1Failover.coils);

        var dutyOk = !p1Normal.shortCircuit && p1Normal.coils.K1 && !p1Normal.coils.K2 && !p2Normal.shortCircuit && p2Normal.coils.K2 && !p2Normal.coils.K1;
        var f1Ok = !p1Failover.coils.K1 && p1Failover.coils.K2 && p1Failover.coils.R1 && !p1Failover.coils.R2;
        var f2Ok = p2Failover.coils.K1 && !p2Failover.coils.K2 && p2Failover.coils.R2 && !p2Failover.coils.R1;
        var bothOffOk = !bothTrip.coils.K1 && !bothTrip.coils.K2;
        var runStopLampsOk = !s0.lamps.H1 && s0.lamps.H2 && p1Normal.lamps.H1 && !p1Normal.lamps.H2 && p2Normal.lamps.H1 && !p2Normal.lamps.H2 && !bothTrip.lamps.H1 && bothTrip.lamps.H2;
        var tripLampsOk = !s0.lamps.H3 && !s0.lamps.H4 && p1Failover.lamps.H3 && !p1Failover.lamps.H4 && !p2Failover.lamps.H3 && p2Failover.lamps.H4 && bothTrip.lamps.H3 && bothTrip.lamps.H4;

        checks.push({ label: '2. โหมดเลือกปั๊มหลัก: SE=P1 เดิน K1 เท่านั้น, SE=P2 เดิน K2 เท่านั้น', pass: dutyOk, detail: dutyOk ? 'ผ่าน' : 'ตรวจสาย L → SE(C), SE(P1) → R1(21-22 NC) → K1(A1) และ SE(P2) → R2(21-22 NC) → K2(A1)' });
        checks.push({ label: '3. ปั๊ม 1 ทริป (F2): ตัด K1 และสลับไปเดินปั๊ม 2 สำรอง (K2) อัตโนมัติ', pass: f1Ok, detail: f1Ok ? 'ผ่าน' : 'ตรวจ F2(97-98 NO) → R1(A1) และ SE(P1) → R1(13-14 NO) → R2(21-22 NC) → K2(A1)' });
        checks.push({ label: '4. ปั๊ม 2 ทริป (F3): ตัด K2 และสลับไปเดินปั๊ม 1 สำรอง (K1) อัตโนมัติ', pass: f2Ok, detail: f2Ok ? 'ผ่าน' : 'ตรวจ F3(97-98 NO) → R2(A1) และ SE(P2) → R2(13-14 NO) → R1(21-22 NC) → K1(A1)' });
        checks.push({ label: '5. โอเวอร์โหลดทริปทั้งคู่ (F2+F3) ต้องตัดปั๊มทั้ง 2 ตัว', pass: bothOffOk, detail: bothOffOk ? 'ผ่าน' : 'ต้องต่อ R1(21-22 NC) หน้าคอยล์ K1 และ R2(21-22 NC) หน้าคอยล์ K2' });
        checks.push({ label: '6. หลอดไฟ H1 (RUN) และ H2 (STOP) แสดงสถานะถูกต้องทุกโหมด', pass: runStopLampsOk, detail: runStopLampsOk ? 'ผ่าน' : 'ขนาน K1(43-44) || K2(43-44) → H1 และอนุกรม K1(21-22) → K2(21-22) → H2' });
        checks.push({ label: '7. หลอดไฟ H3 (OL1) และ H4 (OL2) แยกแจ้งเตือนโอเวอร์โหลดแต่ละปั๊มถูกต้อง', pass: tripLampsOk, detail: tripLampsOk ? 'ผ่าน' : 'ต่อ R1(A1) → H3(X1) และ R2(A1) → H4(X1) พร้อมรวม X2 เข้า N' });
    },
    fwd_rev_pb: function (lesson, wires, s0, checks) {
        var fStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true }, s0.coils);
        var fHold = solveCircuit(lesson, wires, { powerOn: true }, fStart.coils);
        var rSwitch = solveCircuit(lesson, wires, { powerOn: true, revPressed: true }, fHold.coils);
        var rHold = solveCircuit(lesson, wires, { powerOn: true }, rSwitch.coils);
        var bothPress = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, revPressed: true }, s0.coils);
        var rOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true }, rHold.coils);

        checks.push({ label: '2. กด FWD (S2) แล้วหมุนเดินหน้าและล็อกค้าง (K1)', pass: fHold.motorMode === 'FWD', detail: fHold.motorMode === 'FWD' ? 'ผ่าน' : 'ตรวจแขนง FWD: S1(2) → S3(1-2 NC) → S2(3-4 NO) || K1(13-14) → K2(21-22 NC) → K1(A1)' });
        checks.push({ label: '3. ขณะหมุน FWD กด REV (S3) แล้วสลับเป็น REV ทันทีโดยไม่ลัดวงจร', pass: !rSwitch.phaseShort && rSwitch.motorMode === 'REV' && rHold.motorMode === 'REV', detail: (!rSwitch.phaseShort && rHold.motorMode === 'REV') ? 'ผ่าน' : 'ต้องต่อ S3(1-2 NC) ตัดแขนง FWD และ S2(1-2 NC) ตัดแขนง REV (Pushbutton Interlock)' });
        checks.push({ label: '4. กด FWD+REV พร้อมกัน ต้องไม่ทำงานทั้งคู่ (ปลอดภัย 2 ชั้น)', pass: !bothPress.phaseShort && !bothPress.coils.K1 && !bothPress.coils.K2, detail: (!bothPress.coils.K1 && !bothPress.coils.K2) ? 'ผ่าน' : 'ลืมอนุกรมปุ่มกด NC (1-2) ไขว้กันระหว่าง S2 และ S3' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดวงจรทั้งหมด', pass: rHold.coils.K2 && !rOl.coils.K2 && !rOl.coils.K1, detail: !rOl.coils.K2 ? 'ผ่าน' : 'F2 (95-96) ไม่ได้อนุกรมหน้าวงจรควบคุม' });
        pushPilotLampChecks(checks, lesson.id, s0, [fHold, rHold], rOl);
    },
    dc_brake: function (lesson, wires, s0, checks) {
        var rStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, s0.coils);
        var rHold = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false }, rStart.coils);
        var bPress = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true, t1TimedOut: false }, rHold.coils);
        var bHold = solveCircuit(lesson, wires, { powerOn: true, stopPressed: false, t1TimedOut: false }, bPress.coils);
        var bDone = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true }, bHold.coils);
        var rOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true, t1TimedOut: false }, rHold.coils);

        checks.push({ label: '2. กด START (S2) แล้วมอเตอร์ทำงานและล็อกค้าง (K1 ผ่าน K2 21-22 NC)', pass: rHold.motorMode === 'RUN' && !rHold.coils.K2, detail: rHold.motorMode === 'RUN' ? 'ผ่าน' : 'ตรวจแขนง RUN: S1(1-2 NC) → S2(3-4)||K1(13-14) → K2(21-22 NC) → K1(A1)' });
        checks.push({ label: '3. กด STOP (S1) แล้วตัด K1 ทันที และเข้าโหมดเบรก (K2 + T1 ล็อกค้าง)', pass: !bPress.phaseShort && bHold.coils.K2 && !bHold.coils.K1 && bHold.coils.T1, detail: (bHold.coils.K2 && bHold.coils.T1) ? 'ผ่าน' : 'ตรวจแขนง BRAKE: F2(96) → S1(3-4 NO)||K2(13-14) → T1(15-16 NC) → K1(21-22 NC) → K2(A1)+T1(A1)' });
        checks.push({ label: '4. ครบเวลา Timer T1 แล้วตัดเบรก K2 และ T1 กลับสู่ STOP', pass: !bDone.coils.K1 && !bDone.coils.K2 && !bDone.coils.T1, detail: !bDone.coils.K2 ? 'ผ่าน' : 'ต้องอนุกรม T1(15-16 NC) เพื่อตัดไฟ K2 เมื่อครบเวลาเบรก' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัดทั้ง RUN และ BRAKE ทันที', pass: rHold.coils.K1 && !rOl.coils.K1 && !rOl.coils.K2, detail: (!rOl.coils.K1 && !rOl.coils.K2) ? 'ผ่าน' : 'F2 (95-96) ต้องอยู่หน้าทั้งแขนง RUN และ BRAKE' });
        pushPilotLampChecks(checks, lesson.id, s0, [rHold], rOl);
    },
    fwd_rev_sd: function (lesson, wires, s0, checks) {
        var fStart = solveCircuit(lesson, wires, { powerOn: true, startPressed: true, t1TimedOut: false }, s0.coils);
        var fStar = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false }, fStart.coils);
        var fDelta = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true }, fStar.coils);
        var fInterlock = solveCircuit(lesson, wires, { powerOn: true, revPressed: true, t1TimedOut: true }, fDelta.coils);
        var fStop = solveCircuit(lesson, wires, { powerOn: true, stopPressed: true, t1TimedOut: true }, fDelta.coils);
        var rStart = solveCircuit(lesson, wires, { powerOn: true, revPressed: true, t1TimedOut: false }, fStop.coils);
        var rStar = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: false }, rStart.coils);
        var rDelta = solveCircuit(lesson, wires, { powerOn: true, t1TimedOut: true }, rStar.coils);
        var rOl = solveCircuit(lesson, wires, { powerOn: true, overloadTripped: true, t1TimedOut: true }, rDelta.coils);

        var starOk = fStar.motorMode === 'STAR' && rStar.motorMode === 'STAR' && fStar.coils.T1 && rStar.coils.T1;
        var deltaOk = fDelta.motorMode === 'DELTA' && rDelta.motorMode === 'DELTA' && !fDelta.coils.K3 && !rDelta.coils.K3;
        var interlockOk = !fInterlock.phaseShort && fInterlock.coils.K1 && !fInterlock.coils.K2;
        var olOk = !rOl.coils.K1 && !rOl.coils.K2 && !rOl.coils.K3 && !rOl.coils.K4;

        checks.push({ label: '2. กด FWD หรือ REV แล้วเข้าช่วง STAR (K1/K2 + T1 + K3 ทำงาน)', pass: starOk, detail: starOk ? 'ผ่าน' : 'ตรวจ K1/K2(43-44 NO) → T1(A1) และ T1(15-16 NC) → K4(21-22 NC) → K3(A1)' });
        checks.push({ label: '3. ครบเวลา Timer T1 สลับเป็น DELTA (K4 ทำงาน, K3 ตัด) ทั้ง FWD และ REV', pass: deltaOk, detail: deltaOk ? 'ผ่าน' : 'ตรวจ T1(15-18 NO) → K3(21-22 NC) → K4(A1)' });
        checks.push({ label: '4. ขณะหมุน FWD กด REV ต้องไม่ลัดวงจรเฟส (NC Interlock K1/K2)', pass: interlockOk, detail: interlockOk ? 'ผ่าน' : 'ต้องอนุกรม K2(21-22 NC) หน้า K1(A1) และ K1(21-22 NC) หน้า K2(A1)' });
        checks.push({ label: '5. โอเวอร์โหลด F2 ทริปแล้วตัด K1, K2, K3, K4 ทั้งหมด', pass: olOk, detail: olOk ? 'ผ่าน' : 'F2 (95-96) ต้องอยู่หน้าวงจรควบคุมทั้งหมด' });
        pushPilotLampChecks(checks, lesson.id, s0, [fStar, fDelta, rStar, rDelta], rOl);
    }
};

// ตรวจวงจรที่นักเรียนต่ออัตโนมัติทีละเงื่อนไขจริง (ไม่ต้องต่อสายเรียงตามเฉลยเป๊ะ ขอแค่ทำงานถูกต้องปลอดภัย!)
function gradeWiring(lesson, wires, options) {
    var checks = [];
    var opts = options || {};
    var isAssembly = opts.mode === 'assembly';
    var activeLesson = lesson;
    var activeWires = wires || [];

    if (isAssembly) {
        if (typeof opts.requisitionApproved === 'boolean' && !opts.requisitionApproved) {
            checks.push({
                label: '0. เบิกอุปกรณ์จากห้องเครื่องมือและติดตั้งลงตู้ครบถ้วนตามแบบวงจร',
                pass: false,
                detail: 'ยังไม่ผ่านการตรวจใบเบิกห้องเครื่องมือ — กรุณาเลือกเบิกอุปกรณ์ใส่ตะกร้าและยืนยันใบเบิกก่อน'
            });
            activeLesson = getEffectiveLesson(lesson, getFixedComponentIds(lesson));
            activeWires = filterActiveWires(activeLesson, wires);
        } else {
            var placedIds = normalizePlacedComponentIds(lesson, opts.placedComponentIds || []);
            var placedMap = {};
            for (var i = 0; i < placedIds.length; i++) {
                placedMap[placedIds[i]] = true;
            }
            var placeable = getPlaceableComponents(lesson);
            var missingNames = [];
            for (var j = 0; j < placeable.length; j++) {
                if (!placedMap[placeable[j].id]) {
                    missingNames.push(placeable[j].label);
                }
            }
            var installedCount = placeable.length - missingNames.length;
            var allPlaced = missingNames.length === 0;
            checks.push({
                label: '0. เบิกอุปกรณ์จากห้องเครื่องมือและติดตั้งลงตู้ครบถ้วนตามแบบวงจร',
                pass: allPlaced,
                detail: allPlaced
                    ? 'ผ่าน (ผ่านใบเบิกและติดตั้งลงตู้ครบ ' + installedCount + '/' + placeable.length + ' ชิ้น)'
                    : 'ผ่านใบเบิกแล้ว แต่ยังไม่ได้ติดตั้งลงราง/ฝาตู้ (' + installedCount + '/' + placeable.length + ' ชิ้น): ' + missingNames.join(', ')
            });
            activeLesson = getEffectiveLesson(lesson, placedIds);
            activeWires = filterActiveWires(activeLesson, wires);
        }
    }

    // 1. Standby (เปิดไฟ ยังไม่กดปุ่ม)
    var standbyInputs = activeLesson.controls && activeLesson.controls.selector
        ? { powerOn: true, selectorMode: 'OFF' }
        : { powerOn: true };
    var s0 = solveCircuit(activeLesson, activeWires, standbyInputs, {});
    // วงจรว่างเปล่าห้ามนับว่า "ปลอดภัย" โดยปริยาย (ยังไม่ได้ทำอะไรเลย)
    var hasControlWires = activeWires.length > 0;
    var standbyOk = hasControlWires && !s0.shortCircuit && !s0.phaseShort && s0.motorMode === 'STOPPED';
    checks.push({
        label: '1. สถานะสแตนด์บายปลอดภัย (ไม่ลัดวงจรและมอเตอร์ยังไม่หมุนเอง)',
        pass: standbyOk,
        detail: !hasControlWires
            ? 'ยังไม่ได้ต่อสายควบคุมเลย — เริ่มต่อสายตามใบงาน (กด “ขอคำใบ้” ได้หากไม่แน่ใจ)'
            : (s0.shortCircuit ? 'พบการลัดวงจร L ชน N โดยตรง!' : (standbyOk ? 'ผ่าน' : 'มอเตอร์ทำงานเองก่อนสั่งเดินเครื่อง'))
    });

    var grader = LESSON_GRADERS[lesson.id];
    if (grader) grader(activeLesson, activeWires, s0, checks);

    // ตรวจวงจรกำลัง 3 เฟส (Power Wiring) เมื่ออยู่ในโหมดตู้จริง 2 ฝั่งและส่ง powerWires มาด้วย
    if (opts.boardStyle === 'cabinet' && Array.isArray(opts.powerWires)) {
        appendPowerWiringChecks(checks, lesson, opts.powerWires);
    }

    normalizeGradeChecks(checks);
    var allPassed = checks.every(function (c) { return c.pass; });
    return { allPassed: allPassed, checks: checks };
}

// ข้อที่ยังไม่ผ่านแต่ข้อความอธิบายขึ้นว่า "ผ่าน" เกิดจากเงื่อนไขย่อยของข้อนั้นถูกต้อง
// ทว่าข้อนี้ต้องพึ่งผลของขั้นก่อนหน้า (เช่น ต้องให้มอเตอร์ล็อกค้างได้ก่อนจึงทดสอบ STOP ได้)
// จึงทำเครื่องหมาย blocked และอธิบายให้ตรงกับสถานะจริง แทนที่จะขัดแย้งกันเอง
var GRADE_PASS_DETAIL_RE = /^ผ่าน( \(|$)/;

function normalizeGradeChecks(checks) {
    var firstRealFail = null;
    for (var i = 0; i < checks.length; i++) {
        var c = checks[i];
        if (c.pass) continue;
        if (typeof c.detail === 'string' && GRADE_PASS_DETAIL_RE.test(c.detail)) {
            c.blocked = true;
            c.detail = firstRealFail
                ? 'ยังตรวจข้อนี้ไม่ได้ — ต้องแก้ข้อ ' + firstRealFail + ' ให้ผ่านก่อน (ข้อนี้ทดสอบต่อจากการทำงานของขั้นก่อนหน้า)'
                : 'ยังตรวจข้อนี้ไม่ได้ — วงจรยังไม่ทำงานตามขั้นก่อนหน้า';
        } else if (firstRealFail === null) {
            var m = /^(\d+)\./.exec(String(c.label || ''));
            if (m) firstRealFail = m[1];
        }
    }
    return checks;
}

// ==============================================================
// 3-Phase Power Circuit Schema & Solver (เฟส 2: วงจรกำลัง 380VAC + Terminal Block)
// ==============================================================
function getPowerSchemaForLesson(lesson) {
    var lid = lesson ? lesson.id : 'dol';
    var terminals = [
        { id: 'P_L1', comp: 'PWR', label: 'L1', phase: 'L1', pos: 'bot' },
        { id: 'P_L2', comp: 'PWR', label: 'L2', phase: 'L2', pos: 'bot' },
        { id: 'P_L3', comp: 'PWR', label: 'L3', phase: 'L3', pos: 'bot' },
        { id: 'F2_L1', comp: 'F2', label: '1/L1', pos: 'top' },
        { id: 'F2_L2', comp: 'F2', label: '3/L2', pos: 'top' },
        { id: 'F2_L3', comp: 'F2', label: '5/L3', pos: 'top' },
        { id: 'F2_T1', comp: 'F2', label: '2/T1', pos: 'bot' },
        { id: 'F2_T2', comp: 'F2', label: '4/T2', pos: 'bot' },
        { id: 'F2_T3', comp: 'F2', label: '6/T3', pos: 'bot' }
    ];

    var contacts = [
        { from: 'F2_L1', to: 'F2_T1', type: 'always' },
        { from: 'F2_L2', to: 'F2_T2', type: 'always' },
        { from: 'F2_L3', to: 'F2_T3', type: 'always' }
    ];

    var contactorIds = (lesson && lesson.components || []).filter(function (c) {
        return c.kind === 'contactor';
    }).map(function (c) { return c.id; });

    for (var i = 0; i < contactorIds.length; i++) {
        var cid = contactorIds[i];
        terminals.push({ id: cid + '_L1', comp: cid, label: 'L1', pos: 'top' });
        terminals.push({ id: cid + '_L2', comp: cid, label: 'L2', pos: 'top' });
        terminals.push({ id: cid + '_L3', comp: cid, label: 'L3', pos: 'top' });
        terminals.push({ id: cid + '_T1', comp: cid, label: 'T1', pos: 'bot' });
        terminals.push({ id: cid + '_T2', comp: cid, label: 'T2', pos: 'bot' });
        terminals.push({ id: cid + '_T3', comp: cid, label: 'T3', pos: 'bot' });
        contacts.push({ from: cid + '_L1', to: cid + '_T1', type: 'coil', coil: cid });
        contacts.push({ from: cid + '_L2', to: cid + '_T2', type: 'coil', coil: cid });
        contacts.push({ from: cid + '_L3', to: cid + '_T3', type: 'coil', coil: cid });
    }

    var motorTerminals = [];
    var solutionPowerWires = [];

    if (lid === 'star_delta') {
        motorTerminals = [
            { id: 'TB_U1', comp: 'TB', label: 'U1' },
            { id: 'TB_V1', comp: 'TB', label: 'V1' },
            { id: 'TB_W1', comp: 'TB', label: 'W1' },
            { id: 'TB_U2', comp: 'TB', label: 'U2' },
            { id: 'TB_V2', comp: 'TB', label: 'V2' },
            { id: 'TB_W2', comp: 'TB', label: 'W2' }
        ];
        solutionPowerWires = [
            { from: 'P_L1', to: 'K1_L1', phase: 'L1' },
            { from: 'P_L2', to: 'K1_L2', phase: 'L2' },
            { from: 'P_L3', to: 'K1_L3', phase: 'L3' },
            { from: 'K1_T1', to: 'F2_L1', phase: 'L1' },
            { from: 'K1_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K1_T3', to: 'F2_L3', phase: 'L3' },
            { from: 'F2_T1', to: 'TB_U1', phase: 'L1' },
            { from: 'F2_T2', to: 'TB_V1', phase: 'L2' },
            { from: 'F2_T3', to: 'TB_W1', phase: 'L3' },
            // แขนง Delta (K2): คร่อมต่างเฟส U1-U2=L1-L2, V1-V2=L2-L3, W1-W2=L3-L1
            { from: 'K1_L1', to: 'K2_L1', phase: 'L1' },
            { from: 'K1_L2', to: 'K2_L2', phase: 'L2' },
            { from: 'K1_L3', to: 'K2_L3', phase: 'L3' },
            { from: 'K2_T1', to: 'TB_W2', phase: 'L1' },
            { from: 'K2_T2', to: 'TB_U2', phase: 'L2' },
            { from: 'K2_T3', to: 'TB_V2', phase: 'L3' },
            // แขนง Star (K3): ชอร์ตจุดร่วมด้านบน K3_L1-L2-L3 และต่อขาออกเข้า U2-V2-W2
            { from: 'K3_L1', to: 'K3_L2', phase: 'STAR' },
            { from: 'K3_L2', to: 'K3_L3', phase: 'STAR' },
            { from: 'K3_T1', to: 'TB_U2', phase: 'L2' },
            { from: 'K3_T2', to: 'TB_V2', phase: 'L3' },
            { from: 'K3_T3', to: 'TB_W2', phase: 'L1' }
        ];
    } else if (lid === 'sequential' || lid === 'manual_sequential' || lid === 'seq_stop' || lid === 'duty_standby') {
        motorTerminals = [
            { id: 'TB_U1', comp: 'TB', label: 'U1' },
            { id: 'TB_V1', comp: 'TB', label: 'V1' },
            { id: 'TB_W1', comp: 'TB', label: 'W1' },
            { id: 'TB_U2', comp: 'TB', label: 'U2' },
            { id: 'TB_V2', comp: 'TB', label: 'V2' },
            { id: 'TB_W2', comp: 'TB', label: 'W2' }
        ];
        solutionPowerWires = [
            { from: 'P_L1', to: 'K1_L1', phase: 'L1' },
            { from: 'P_L2', to: 'K1_L2', phase: 'L2' },
            { from: 'P_L3', to: 'K1_L3', phase: 'L3' },
            { from: 'K1_T1', to: 'F2_L1', phase: 'L1' },
            { from: 'K1_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K1_T3', to: 'F2_L3', phase: 'L3' },
            { from: 'F2_T1', to: 'TB_U1', phase: 'L1' },
            { from: 'F2_T2', to: 'TB_V1', phase: 'L2' },
            { from: 'F2_T3', to: 'TB_W1', phase: 'L3' },
            // แขนง M2 (K2)
            { from: 'K1_L1', to: 'K2_L1', phase: 'L1' },
            { from: 'K1_L2', to: 'K2_L2', phase: 'L2' },
            { from: 'K1_L3', to: 'K2_L3', phase: 'L3' },
            { from: 'K2_T1', to: 'TB_U2', phase: 'L1' },
            { from: 'K2_T2', to: 'TB_V2', phase: 'L2' },
            { from: 'K2_T3', to: 'TB_W2', phase: 'L3' }
        ];
    } else if (lid === 'fwd_rev_sd') {
        motorTerminals = [
            { id: 'TB_U1', comp: 'TB', label: 'U1' },
            { id: 'TB_V1', comp: 'TB', label: 'V1' },
            { id: 'TB_W1', comp: 'TB', label: 'W1' },
            { id: 'TB_U2', comp: 'TB', label: 'U2' },
            { id: 'TB_V2', comp: 'TB', label: 'V2' },
            { id: 'TB_W2', comp: 'TB', label: 'W2' }
        ];
        solutionPowerWires = [
            { from: 'P_L1', to: 'K1_L1', phase: 'L1' },
            { from: 'P_L2', to: 'K1_L2', phase: 'L2' },
            { from: 'P_L3', to: 'K1_L3', phase: 'L3' },
            // K2 (REV) สลับเฟส L1 <-> L3
            { from: 'K1_L1', to: 'K2_L3', phase: 'L1' },
            { from: 'K1_L2', to: 'K2_L2', phase: 'L2' },
            { from: 'K1_L3', to: 'K2_L1', phase: 'L3' },
            { from: 'K1_T1', to: 'F2_L1', phase: 'L1' },
            { from: 'K1_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K1_T3', to: 'F2_L3', phase: 'L3' },
            { from: 'K2_T1', to: 'F2_L1', phase: 'L3' },
            { from: 'K2_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K2_T3', to: 'F2_L3', phase: 'L1' },
            { from: 'F2_T1', to: 'TB_U1', phase: 'L1' },
            { from: 'F2_T2', to: 'TB_V1', phase: 'L2' },
            { from: 'F2_T3', to: 'TB_W1', phase: 'L3' },
            // Delta (K4) ดึงไฟจากหลังจุดกลับเฟส F2_L1..L3 เพื่อให้ต่างเฟสทั้ง FWD และ REV
            { from: 'F2_L1', to: 'K4_L1', phase: 'L1' },
            { from: 'F2_L2', to: 'K4_L2', phase: 'L2' },
            { from: 'F2_L3', to: 'K4_L3', phase: 'L3' },
            { from: 'K4_T1', to: 'TB_W2', phase: 'L1' },
            { from: 'K4_T2', to: 'TB_U2', phase: 'L2' },
            { from: 'K4_T3', to: 'TB_V2', phase: 'L3' },
            // Star (K3) ชอร์ตจุดร่วมด้านบน K3_L1-L2-L3 และต่อขาออกเข้า U2-V2-W2
            { from: 'K3_L1', to: 'K3_L2', phase: 'STAR' },
            { from: 'K3_L2', to: 'K3_L3', phase: 'STAR' },
            { from: 'K3_T1', to: 'TB_U2', phase: 'L2' },
            { from: 'K3_T2', to: 'TB_V2', phase: 'L3' },
            { from: 'K3_T3', to: 'TB_W2', phase: 'L1' }
        ];
    } else if (lid === 'fwd_rev' || lid === 'limit_switch' || lid === 'auto_cyclic' || lid === 'fwd_rev_pb' || lid === 'dc_brake') {
        motorTerminals = [
            { id: 'TB_U', comp: 'TB', label: 'U' },
            { id: 'TB_V', comp: 'TB', label: 'V' },
            { id: 'TB_W', comp: 'TB', label: 'W' }
        ];
        solutionPowerWires = [
            { from: 'P_L1', to: 'K1_L1', phase: 'L1' },
            { from: 'P_L2', to: 'K1_L2', phase: 'L2' },
            { from: 'P_L3', to: 'K1_L3', phase: 'L3' },
            // สลับเฟส L1 <-> L3 ที่ K2 (REV)
            { from: 'K1_L1', to: 'K2_L3', phase: 'L1' },
            { from: 'K1_L2', to: 'K2_L2', phase: 'L2' },
            { from: 'K1_L3', to: 'K2_L1', phase: 'L3' },
            { from: 'K1_T1', to: 'F2_L1', phase: 'L1' },
            { from: 'K1_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K1_T3', to: 'F2_L3', phase: 'L3' },
            { from: 'K2_T1', to: 'F2_L1', phase: 'L3' },
            { from: 'K2_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K2_T3', to: 'F2_L3', phase: 'L1' },
            { from: 'F2_T1', to: 'TB_U', phase: 'L1' },
            { from: 'F2_T2', to: 'TB_V', phase: 'L2' },
            { from: 'F2_T3', to: 'TB_W', phase: 'L3' }
        ];
    } else {
        // DOL & Water Pump
        motorTerminals = [
            { id: 'TB_U', comp: 'TB', label: 'U' },
            { id: 'TB_V', comp: 'TB', label: 'V' },
            { id: 'TB_W', comp: 'TB', label: 'W' }
        ];
        solutionPowerWires = [
            { from: 'P_L1', to: 'K1_L1', phase: 'L1' },
            { from: 'P_L2', to: 'K1_L2', phase: 'L2' },
            { from: 'P_L3', to: 'K1_L3', phase: 'L3' },
            { from: 'K1_T1', to: 'F2_L1', phase: 'L1' },
            { from: 'K1_T2', to: 'F2_L2', phase: 'L2' },
            { from: 'K1_T3', to: 'F2_L3', phase: 'L3' },
            { from: 'F2_T1', to: 'TB_U', phase: 'L1' },
            { from: 'F2_T2', to: 'TB_V', phase: 'L2' },
            { from: 'F2_T3', to: 'TB_W', phase: 'L3' }
        ];
    }

    for (var m = 0; m < motorTerminals.length; m++) {
        terminals.push(motorTerminals[m]);
    }

    return {
        terminals: terminals,
        motorTerminals: motorTerminals,
        contacts: contacts,
        solutionPowerWires: solutionPowerWires
    };
}

function inferPowerWirePhase(fromId, toId) {
    var s = String(fromId || '') + ' ' + String(toId || '');
    if (/_L1\b|_T1\b|_U1?\b/.test(s)) return 'L1';
    if (/_L2\b|_T2\b|_V1?\b/.test(s)) return 'L2';
    if (/_L3\b|_T3\b|_W1?\b/.test(s)) return 'L3';
    return 'L1';
}

function getPhaseSequenceDirection(pU, pV, pW) {
    if (!pU || !pV || !pW) return 'NONE';
    if (pU === pV || pV === pW || pU === pW) return 'INVALID';
    var seq = pU + '-' + pV + '-' + pW;
    if (seq === 'L1-L2-L3' || seq === 'L2-L3-L1' || seq === 'L3-L1-L2') return 'FWD';
    return 'REV';
}

function solvePowerCircuit(lesson, powerWires, coils, powerOn) {
    var schema = getPowerSchemaForLesson(lesson);
    if (!powerOn) {
        return {
            powerOn: false,
            phaseShort: false,
            powerState: 'POWER_OFF',
            nodePhases: {},
            motorPhases: {}
        };
    }

    var adj = {};
    function addEdge(a, b) {
        if (!adj[a]) adj[a] = [];
        if (!adj[b]) adj[b] = [];
        adj[a].push(b);
        adj[b].push(a);
    }

    var validTerms = {};
    schema.terminals.forEach(function (t) { validTerms[t.id] = true; });
    (powerWires || []).forEach(function (w) {
        if (w && validTerms[w.from] && validTerms[w.to]) addEdge(w.from, w.to);
    });
    schema.contacts.forEach(function (ct) {
        if (ct.type === 'always' || (ct.type === 'coil' && coils && coils[ct.coil])) {
            addEdge(ct.from, ct.to);
        }
    });

    var r1 = bfsReachable(adj, 'P_L1');
    var r2 = bfsReachable(adj, 'P_L2');
    var r3 = bfsReachable(adj, 'P_L3');

    var phaseShort = Boolean(r1['P_L2'] || r1['P_L3'] || r2['P_L3']);
    var nodePhases = {};
    schema.terminals.forEach(function (t) {
        var hits = [];
        if (r1[t.id]) hits.push('L1');
        if (r2[t.id]) hits.push('L2');
        if (r3[t.id]) hits.push('L3');
        if (hits.length > 1) phaseShort = true;
        if (hits.length === 1) nodePhases[t.id] = hits[0];
        else if (hits.length > 1) nodePhases[t.id] = 'SHORT';
    });

    var motorPhases = {};
    schema.motorTerminals.forEach(function (mt) {
        motorPhases[mt.id] = nodePhases[mt.id] || null;
    });

    if (phaseShort) {
        return { powerOn: true, phaseShort: true, powerState: 'PHASE_SHORT', nodePhases: nodePhases, motorPhases: motorPhases };
    }

    var powerState = 'NO_POWER';
    if (lesson.id === 'star_delta' || lesson.id === 'fwd_rev_sd') {
        var u1 = motorPhases.TB_U1;
        var v1 = motorPhases.TB_V1;
        var w1 = motorPhases.TB_W1;
        var u2 = motorPhases.TB_U2;
        var v2 = motorPhases.TB_V2;
        var w2 = motorPhases.TB_W2;
        var top3Ok = getPhaseSequenceDirection(u1, v1, w1) !== 'NONE' && getPhaseSequenceDirection(u1, v1, w1) !== 'INVALID';
        if (top3Ok) {
            var rU2 = bfsReachable(adj, 'TB_U2');
            var starShorted = Boolean(rU2['TB_V2'] && rU2['TB_W2']) && !u2 && !v2 && !w2;
            var bot3Ok = getPhaseSequenceDirection(u2, v2, w2) !== 'NONE' && getPhaseSequenceDirection(u2, v2, w2) !== 'INVALID';
            if (starShorted) {
                powerState = 'STAR_3PHASE';
            } else if (bot3Ok && u1 !== u2 && v1 !== v2 && w1 !== w2) {
                powerState = 'DELTA_3PHASE';
            } else {
                powerState = 'NO_WINDING';
            }
        } else if (u1 || v1 || w1) {
            powerState = 'PHASE_LOSS';
        }
    } else if (lesson.id === 'sequential' || lesson.id === 'manual_sequential' || lesson.id === 'seq_stop' || lesson.id === 'duty_standby') {
        var m1Ok = getPhaseSequenceDirection(motorPhases.TB_U1, motorPhases.TB_V1, motorPhases.TB_W1);
        var m2Ok = getPhaseSequenceDirection(motorPhases.TB_U2, motorPhases.TB_V2, motorPhases.TB_W2);
        var hasM1 = m1Ok === 'FWD' || m1Ok === 'REV';
        var hasM2 = m2Ok === 'FWD' || m2Ok === 'REV';
        if (hasM1 && hasM2) powerState = 'SEQ_BOTH_3PHASE';
        else if (hasM1) powerState = 'SEQ_M1_3PHASE';
        else if (motorPhases.TB_U1 || motorPhases.TB_V1 || motorPhases.TB_W1 || motorPhases.TB_U2 || motorPhases.TB_V2 || motorPhases.TB_W2) powerState = 'PHASE_LOSS';
    } else {
        var dir = getPhaseSequenceDirection(motorPhases.TB_U, motorPhases.TB_V, motorPhases.TB_W);
        if (dir === 'FWD') powerState = 'FWD_3PHASE';
        else if (dir === 'REV') powerState = 'REV_3PHASE';
        else if (motorPhases.TB_U || motorPhases.TB_V || motorPhases.TB_W) powerState = 'PHASE_LOSS';
    }

    return {
        powerOn: true,
        phaseShort: false,
        powerState: powerState,
        nodePhases: nodePhases,
        motorPhases: motorPhases
    };
}

function appendPowerWiringChecks(checks, lesson, powerWires) {
    var pStandby = solvePowerCircuit(lesson, powerWires, {}, true);
    var standbySafe = !pStandby.phaseShort && pStandby.powerState === 'NO_POWER';
    checks.push({
        label: 'P1. วงจรกำลัง 3 เฟส: สแตนด์บายปลอดภัย (ไม่ลัดวงจรเฟสและยังไม่มีไฟออกมอเตอร์)',
        pass: standbySafe,
        detail: pStandby.phaseShort
            ? 'พบการลัดวงจรระหว่างเฟส L1/L2/L3!'
            : (standbySafe ? 'ผ่าน' : 'มีไฟ 3 เฟสออกไปยัง Terminal Block โดยไม่ผ่าน Contactor')
    });

    if (lesson.id === 'fwd_rev' || lesson.id === 'limit_switch' || lesson.id === 'auto_cyclic' || lesson.id === 'fwd_rev_pb' || lesson.id === 'dc_brake') {
        var pFwd = solvePowerCircuit(lesson, powerWires, { K1: true, K2: false }, true);
        var pRev = solvePowerCircuit(lesson, powerWires, { K1: false, K2: true }, true);
        var fwdOk = !pFwd.phaseShort && (pFwd.powerState === 'FWD_3PHASE' || pFwd.powerState === 'REV_3PHASE');
        var revOk = !pRev.phaseShort && (pRev.powerState === 'FWD_3PHASE' || pRev.powerState === 'REV_3PHASE') && pRev.powerState !== pFwd.powerState;
        checks.push({
            label: 'P2. วงจรกำลัง 3 เฟส: K1 จ่ายไฟครบ 3 เฟส และ K2 สลับเฟสกลับทางหมุนได้จริง',
            pass: fwdOk && revOk,
            detail: (fwdOk && revOk)
                ? 'ผ่าน (K1 เดินหน้า · K2 สลับเฟสกลับทางหมุนถูกต้อง)'
                : (!fwdOk ? 'ตรวจสาย L1-L2-L3 จาก MCCB → K1 → F2 → TB(U,V,W)' : 'K2 ยังไม่ได้สลับคู่เฟส (เช่น L1↔L3) ทำให้มอเตอร์หมุนทิศทางเดิม')
        });
    } else if (lesson.id === 'fwd_rev_sd') {
        var pfStar = solvePowerCircuit(lesson, powerWires, { K1: true, K3: true }, true);
        var pfDelta = solvePowerCircuit(lesson, powerWires, { K1: true, K4: true }, true);
        var prStar = solvePowerCircuit(lesson, powerWires, { K2: true, K3: true }, true);
        var prDelta = solvePowerCircuit(lesson, powerWires, { K2: true, K4: true }, true);
        var allSdOk = !pfStar.phaseShort && pfStar.powerState === 'STAR_3PHASE' &&
            !pfDelta.phaseShort && pfDelta.powerState === 'DELTA_3PHASE' &&
            !prStar.phaseShort && prStar.powerState === 'STAR_3PHASE' &&
            !prDelta.phaseShort && prDelta.powerState === 'DELTA_3PHASE';
        checks.push({
            label: 'P2. วงจรกำลัง 3 เฟส: สลับเฟส FWD/REV และเข้า Star (K3) / Delta (K4) ได้ถูกต้องทั้งสองทิศทาง',
            pass: allSdOk,
            detail: allSdOk
                ? 'ผ่าน (FWD/REV + Star Y / Delta Δ ถูกต้องปลอดภัย)'
                : 'ตรวจสายสลับเฟส K1/K2, จุดร่วม Star ที่ K3 และสาย Delta K4 ดึงจาก F2(L1-L3) เข้า TB(W2,U2,V2)'
        });
    } else if (lesson.id === 'star_delta') {
        var pStar = solvePowerCircuit(lesson, powerWires, { K1: true, K3: true, K2: false }, true);
        var pDelta = solvePowerCircuit(lesson, powerWires, { K1: true, K2: true, K3: false }, true);
        var starOk = !pStar.phaseShort && pStar.powerState === 'STAR_3PHASE';
        var deltaOk = !pDelta.phaseShort && pDelta.powerState === 'DELTA_3PHASE';
        checks.push({
            label: 'P2. วงจรกำลัง 3 เฟส: ช่วง Star (K1+K3) ชอร์ตจุดร่วม U2-V2-W2 และช่วง Delta (K1+K2) คร่อมต่างเฟสครบ',
            pass: starOk && deltaOk,
            detail: (starOk && deltaOk)
                ? 'ผ่าน (Star Y และ Delta Δ ถูกต้องปลอดภัย)'
                : (!starOk ? 'ตรวจสาย Star: จัมพ์ K3(L1-L2-L3) เป็นจุดร่วมและต่อ K3(T1-T2-T3) เข้า TB(U2-V2-W2)' : 'ตรวจสาย Delta: K2 ต้องจ่ายเฟสให้ U2-V2-W2 ต่างเฟสกับ U1-V1-W1 (ไม่ชอร์ตเฟสเดียวกัน)')
        });
    } else if (lesson.id === 'sequential' || lesson.id === 'manual_sequential' || lesson.id === 'seq_stop' || lesson.id === 'duty_standby') {
        var pM1 = solvePowerCircuit(lesson, powerWires, { K1: true, K2: false }, true);
        var pBoth = solvePowerCircuit(lesson, powerWires, { K1: true, K2: true }, true);
        var m1Ok = !pM1.phaseShort && pM1.powerState === 'SEQ_M1_3PHASE';
        var bothOk = !pBoth.phaseShort && pBoth.powerState === 'SEQ_BOTH_3PHASE';
        checks.push({
            label: 'P2. วงจรกำลัง 3 เฟส: K1 จ่ายไฟเข้า M1 (U1-V1-W1) และ K2 จ่ายไฟเข้า M2 (U2-V2-W2) ครบ 3 เฟส',
            pass: m1Ok && bothOk,
            detail: (m1Ok && bothOk)
                ? 'ผ่าน (M1 และ M2 ได้รับไฟ 3 เฟสครบถ้วน)'
                : (!m1Ok ? 'ตรวจสาย M1: MCCB → K1 → F2 → TB(U1,V1,W1)' : 'ตรวจสาย M2: K1(L1-L3) → K2(L1-L3) และ K2(T1-T3) → TB(U2,V2,W2)')
        });
    } else {
        var pRun = solvePowerCircuit(lesson, powerWires, { K1: true }, true);
        var runOk = !pRun.phaseShort && (pRun.powerState === 'FWD_3PHASE' || pRun.powerState === 'REV_3PHASE');
        checks.push({
            label: 'P2. วงจรกำลัง 3 เฟส: เมื่อ K1 ทำงาน จ่ายไฟครบ 3 เฟสผ่าน F2 ออก Terminal Block (U, V, W)',
            pass: runOk,
            detail: runOk
                ? 'ผ่าน (มอเตอร์ได้รับไฟ 3 เฟสครบถ้วน)'
                : (pRun.phaseShort ? 'พบการลัดวงจรระหว่างเฟส!' : 'ต่อสาย L1, L2, L3 จาก MCCB → K1(L1-L3/T1-T3) → F2 → TB(U, V, W)')
        });
    }
}

// ==============================================================
// โหมดฝึกซ่อมบำรุง / หาจุดเสีย (Troubleshooting & Fault Injection)
// ==============================================================
var FAULT_SCENARIOS_BY_LESSON = {
    dol: [
        {
            id: 'dol_latch_open',
            type: 'contact_open',
            contactId: 'c_K1_NO',
            title: 'หน้าสัมผัสช่วย K1 (13-14 NO) สกปรก/ไม่ต่อวงจร',
            symptom: 'กดปุ่ม START (S2) แล้วมอเตอร์หมุนและไฟเขียว H1 ติด แต่พอปล่อยมือจากปุ่ม START มอเตอร์ดับทันที',
            probeHint: 'ลองเปิดเบรกเกอร์แล้วกด START สังเกตการทำงานของวงจรล็อกสถานะ (Self-Holding) ที่ขนานกับ S2',
            explanation: 'เมื่อหน้าสัมผัสช่วย K1 (13-14 NO) ไม่ต่อ ไฟจะไหลผ่านได้เฉพาะตอนกด S2 ค้างไว้ พอปล่อยมือวงจรก็ขาดและ K1 หลุดทันที'
        },
        {
            id: 'dol_f2_nc_open',
            type: 'contact_open',
            contactId: 'c_F2',
            title: 'หน้าสัมผัสโอเวอร์โหลด F2 (95-96 NC) ขาดใน',
            symptom: 'เปิดเบรกเกอร์แล้วไฟแดง STOP (H2) ไม่ติด และกดปุ่ม START (S2) เงียบสนิททั้งระบบ',
            probeHint: 'เปิดเบรกเกอร์แล้วคลิกวัดไฟที่ขั้ว F2_95 เทียบกับ F2_96 (ควรมีไฟ 220V ทั้งสองฝั่ง)',
            explanation: 'F2 (95-96 NC) ต่ออนุกรมอยู่หน้าสุดของวงจรควบคุม เมื่อขาดในทำให้ไฟ 220V ไปไม่ถึงทั้งปุ่มกดและหลอดไฟ STOP (H2)'
        },
        {
            id: 'dol_k1_coil_open',
            type: 'coil_open',
            coilId: 'K1',
            title: 'คอยล์แมกเนติก K1 (A1-A2) ขาดใน',
            symptom: 'ไฟแดง H2 ติดปกติ แต่พอกด START (S2) หลอดไฟเขียว H1 ติดชั่วคราวแล้วดับ ส่วนคอยล์ K1 ไม่ดูดและมอเตอร์ไม่หมุน',
            probeHint: 'สังเกตว่าหลอด H1 ที่ต่อขนานกับ K1(A1) ติดได้ตอนกด START แปลว่าไฟมาถึงขั้ว A1 แล้ว แต่ทำไม K1 ไม่ดูด?',
            explanation: 'ไฟ 220V จ่ายมาถึงขั้ว K1(A1) และมีนิวทรัลที่ A2 ครบ (สังเกตจาก H1 ติด) แต่ขดลวดคอยล์ K1 ขาดในจึงไม่เกิดสนามแม่เหล็กดูดหน้าสัมผัส'
        },
        {
            id: 'dol_s1_nc_open',
            type: 'contact_open',
            contactId: 'c_S1',
            title: 'ปุ่มหยุด S1 (1-2 NC) ค้างเปิดวงจร',
            symptom: 'เปิดเบรกเกอร์แล้วไฟแดง STOP (H2) ติดปกติ แต่พอกดปุ่ม START (S2) มอเตอร์ไม่ทำงานและไฟเขียว H1 ไม่ติด',
            probeHint: 'เปิดเบรกเกอร์แล้วคลิกวัดไฟที่ขั้ว S1_1 เทียบกับ S1_2 และ S2_3',
            explanation: 'ไฟผ่าน F2 (95-96) มาถึง H2 และ S1_1 แล้ว แต่หน้าสัมผัส S1 (1-2 NC) เปิดค้างทำให้ไฟไปไม่ถึงปุ่ม START (S2)'
        }
    ],
    fwd_rev: [
        {
            id: 'fr_k1_nc_open',
            type: 'contact_open',
            contactId: 'c_K1_NC',
            title: 'หน้าสัมผัส Interlock K1 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'กดเดินหน้า FWD (S2) มอเตอร์หมุนและล็อกค้างได้ปกติ แต่พอกด STOP แล้วสั่งถอยหลัง REV (S3) มอเตอร์ไม่ทำงาน',
            probeHint: 'ในแขนงคอยล์ K2 (REV) มีหน้าสัมผัส NC ของคอยล์ใดอนุกรมป้องกันการชนกันอยู่?',
            explanation: 'หน้าสัมผัส Interlock K1 (21-22 NC) ที่อนุกรมก่อนเข้าคอยล์ K2 (A1) เปิดขาดใน ทำให้ไม่สามารถสั่งเดินเครื่อง REV ได้แม้ K1 หยุดแล้ว'
        },
        {
            id: 'fr_k2_latch_open',
            type: 'contact_open',
            contactId: 'c_K2_NO',
            title: 'หน้าสัมผัสช่วย K2 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'เดินหน้า FWD ล็อกค้างปกติ แต่พอกดถอยหลัง REV (S3) มอเตอร์หมุนเฉพาะตอนกดค้าง ปล่อยมือแล้วดับทันที',
            probeHint: 'ทดสอบกด REV (S3) แล้วสังเกตว่าทำไม K2 ไม่ล็อกค้างเหมือน K1',
            explanation: 'หน้าสัมผัสช่วย Self-Holding K2 (13-14 NO) ที่ต่อขนานกับปุ่ม S3 ไม่ต่อวงจร ทำให้ K2 หลุดทันทีเมื่อปล่อยปุ่ม REV'
        },
        {
            id: 'fr_k2_coil_open',
            type: 'coil_open',
            coilId: 'K2',
            title: 'คอยล์แมกเนติก K2 (REV) ขาดใน',
            symptom: 'เดินหน้า FWD ได้ปกติ แต่กด REV (S3) แล้วเงียบสนิททั้งที่วัดไฟถึงขั้ว K2_A1 ปกติ',
            probeHint: 'ลองกด REV (S3) และเช็กว่าไฟมาถึงฝั่ง K2 หรือคอยล์ K2 ไม่ทำงาน',
            explanation: 'ขดลวดคอยล์ K2 (A1-A2) ขาดภายใน ทำให้ไม่สามารถดูดหน้าสัมผัสเพื่อหมุนถอยหลังได้'
        }
    ],
    star_delta: [
        {
            id: 'sd_t1_coil_open',
            type: 'coil_open',
            coilId: 'T1',
            title: 'คอยล์ไทเมอร์ T1 (A1-A2) เสีย/ขาดใน',
            symptom: 'กด START แล้วมอเตอร์สตาร์ทแบบ STAR (Y) ได้ปกติ แต่นาฬิกา Timer ไม่ยอมนับเวลาและไม่เปลี่ยนเป็น DELTA (Δ)',
            probeHint: 'กด START แล้วสังเกตสถานะคอยล์ T1 และหน้าจอตัวเลข Timer ว่าเริ่มนับถอยหลังหรือไม่',
            explanation: 'คอยล์ Timer T1 ขาดใน จึงไม่เริ่มนับเวลาหน่วง ส่งผลให้หน้าสัมผัส T1(15-16 NC) ค้างอยู่ที่โหมด STAR ตลอดเวลา'
        },
        {
            id: 'sd_t1_no_open',
            type: 'contact_open',
            contactId: 'c_T1_NO',
            title: 'หน้าสัมผัสหน่วงเวลา T1 (15-18 NO) เสียไม่ต่อ',
            symptom: 'สตาร์ทแบบ STAR และ Timer นับถอยหลังปกติ แต่พอครบเวลา 0.0s แล้ว K3 ตัดแต่ K2 (Delta) ไม่ทำงาน (ค้าง K1 ONLY)',
            probeHint: 'รอจน Timer นับครบ 0.0s แล้วดูว่าทำไมไฟไม่ผ่านจาก T1(15) ออก T1(18) ไปเข้า K2',
            explanation: 'เมื่อครบเวลา T1(15-16 NC) เปิดตัด K3 ตามปกติ แต่หน้าสัมผัส T1(15-18 NO) เสียไม่ยอมปิด ทำให้ไฟไปไม่ถึงคอยล์ K2 (Delta)'
        },
        {
            id: 'sd_k3_coil_open',
            type: 'coil_open',
            coilId: 'K3',
            title: 'คอยล์แมกเนติก K3 (Star - Y) ขาดใน',
            symptom: 'กด START แล้ว K1 และ Timer T1 ทำงาน แต่ไม่เข้าโหมด STAR (ขึ้น K1 ONLY) จนครบเวลาแล้วจึงกระโดดเข้า DELTA ทันที',
            probeHint: 'กด START ช่วง 5 วินาทีแรก สังเกตว่าคอยล์ไหนที่ควรทำงานคู่กับ K1 และ T1 แต่กลับดับอยู่',
            explanation: 'คอยล์ K3 (Star) ขาดใน ทำให้ไม่สามารถปิดจุดร่วม Star ในช่วงออกตัวได้ มอเตอร์จึงรอจนครบเวลาแล้วค่อยเข้า Delta'
        }
    ],
    water_pump: [
        {
            id: 'wp_r2_no_open',
            type: 'contact_open',
            contactId: 'c_R2_NO1',
            title: 'หน้าสัมผัสรีเลย์ลูกลอย R2 (9-5 NO) ไม่ต่อวงจร',
            symptom: 'บิด SE ไปโหมด MAN ปั๊มเดินปกติ แต่บิดเป็น AUTO และจำลองน้ำพร่อง (Float_SW ON) ปั๊มกลับไม่ยอมเริ่มสูบน้ำ',
            probeHint: 'บิดเป็น AUTO + เปิด Float_SW (น้ำพร่อง) แล้วเช็กไฟที่ขั้ว R2_9 เทียบกับ R2_5',
            explanation: 'หน้าสัมผัส R2 (9-5 NO) ที่ทำหน้าที่สั่งปั๊ม K1 เดินเมื่อน้ำพร่องไม่ยอมปิดวงจร ทำให้โหมด AUTO สั่งสูบน้ำไม่ได้'
        },
        {
            id: 'wp_r1_nc_open',
            type: 'contact_open',
            contactId: 'c_R1_NC',
            title: 'หน้าสัมผัสรีเลย์ Flow_SW R1 (9-1 NC) ขาดใน',
            symptom: 'โหมด AUTO น้ำพร่องปั๊มเดินได้ แต่เมื่อจำลองน้ำแห้ง (Flow_SW OFF) ตัวตั้งเวลา T1 ไม่ยอมนับเวลาป้องกันน้ำแห้ง',
            probeHint: 'บิด AUTO + เปิด Float_SW (น้ำพร่อง) + ปิด Flow_SW (น้ำแห้ง) แล้ววัดไฟที่ R1_9 เทียบกับ R1_1',
            explanation: 'แขนงจ่ายไฟให้ Timer T1 ต้องผ่าน R1 (9-1 NC) ขณะไม่มีน้ำไหล เมื่อหน้าสัมผัสนี้ขาดใน T1 จึงไม่ทำงานและไม่ตัดปั๊มเมื่อน้ำแห้ง'
        },
        {
            id: 'wp_t1_no_open',
            type: 'contact_open',
            contactId: 'c_T1_NO',
            title: 'หน้าสัมผัสไทเมอร์ T1 (1-3 NO) เสียไม่ต่อ',
            symptom: 'โหมด AUTO น้ำแห้งครบเวลาแล้ว T1 ตัดปั๊ม K1 ได้ถูกต้อง แต่หลอดไฟแจ้งเตือน H4 (ALARM) ไม่ยอมติด',
            probeHint: 'รอจน Timer T1 นับครบ 0.0s แล้ววัดไฟที่ขั้ว T1_1 เทียบกับ T1_3 และ H4_X1',
            explanation: 'หน้าสัมผัส T1 (1-3 NO) สำหรับจ่ายไฟเข้าหลอด H4 (ALARM) เสียไม่ปิดเมื่อครบเวลา ทำให้ตัดปั๊มได้แต่ไม่มีไฟสัญญาณแจ้งเตือน'
        }
    ],
    jogging: [
        {
            id: 'jog_s3_nc_open',
            type: 'contact_open',
            contactId: 'c_S3_NC',
            title: 'หน้าสัมผัสปุ่ม JOG S3 (1-2 NC) ไม่ต่อวงจร',
            symptom: 'กด JOG (S3) มอเตอร์หมุนแล้วปล่อยหยุดปกติ แต่พอกด RUN (S2) เพื่อเดินต่อเนื่อง ปล่อยมือแล้วมอเตอร์กลับดับเหมือน JOG',
            probeHint: 'ตรวจแขนง Self-Holding ของ K1(13-14) ที่วิ่งผ่านหน้าสัมผัส NC ของปุ่ม S3 (1-2)',
            explanation: 'เมื่อ S3(1-2 NC) เปิดขาดใน แขนงล็อกสถานะ K1(13-14) จะขาดตลอดเวลา ทำให้ปุ่ม RUN ไม่สามารถล็อกค้างได้'
        },
        {
            id: 'jog_s3_no_open',
            type: 'contact_open',
            contactId: 'c_S3_NO',
            title: 'หน้าสัมผัสปุ่ม JOG S3 (3-4 NO) เสียไม่ต่อ',
            symptom: 'กด RUN (S2) เดินต่อเนื่องปกติ แต่พอกดปุ่ม JOG (S3) มอเตอร์ไม่หมุน (เงียบสนิท)',
            probeHint: 'ลองกด S3 (JOG) แล้วตรวจสอบว่าไฟผ่านขั้ว S3_3 ออก S3_4 ไปเข้า K1(A1) หรือไม่',
            explanation: 'หน้าสัมผัส S3(3-4 NO) ที่จ่ายไฟตรงเข้าคอยล์ K1 ตอนกด JOG เสียไม่ปิดวงจร จึงไม่สามารถเดินเครื่องแบบ JOG ได้'
        },
        {
            id: 'jog_k1_coil_open',
            type: 'coil_open',
            coilId: 'K1',
            title: 'คอยล์แมกเนติก K1 (A1-A2) ขาดใน',
            symptom: 'กดได้ทั้ง RUN และ JOG ไฟเขียว H1 ติดชั่วคราว แต่คอยล์ K1 ไม่ดูดและมอเตอร์ไม่หมุนเลย',
            probeHint: 'ไฟมาถึง K1(A1) แล้ว (สังเกตจากหลอด H1 ติดตอนกดปุ่ม) แต่คอยล์ K1 ไม่ทำงาน',
            explanation: 'ขดลวดคอยล์ K1 ขาดภายใน ทำให้ไม่สามารถสร้างแรงดูดแม่เหล็กได้ทั้งโหมด RUN และ JOG'
        }
    ],
    sequential: [
        {
            id: 'seq_t1_coil_open',
            type: 'coil_open',
            coilId: 'T1',
            title: 'คอยล์ไทเมอร์ T1 (A1-A2) เสีย/ขาดใน',
            symptom: 'กด START แล้วมอเตอร์ตัวที่ 1 (K1) เดินและล็อกค้างปกติ แต่ Timer ไม่ยอมนับถอยหลังและมอเตอร์ตัวที่ 2 (K2) ไม่ยอมเดินตาม',
            probeHint: 'กด START แล้วสังเกตสถานะคอยล์ T1 และหน้าจอตัวเลขนับถอยหลัง',
            explanation: 'คอยล์ Timer T1 ขาดใน จึงไม่เริ่มจับเวลาและไม่สั่งปิดหน้าสัมผัส T1(15-18 NO) เพื่อสตาร์ท K2'
        },
        {
            id: 'seq_t1_no_open',
            type: 'contact_open',
            contactId: 'c_T1_NO',
            title: 'หน้าสัมผัสหน่วงเวลา T1 (15-18 NO) เสียไม่ต่อ',
            symptom: 'M1 (K1) เดินปกติและ Timer T1 นับถอยหลังจนครบ 0.0s แต่ M2 (K2) ยังไม่ยอมทำงาน',
            probeHint: 'รอจน Timer นับครบ 0.0s แล้ววัดไฟที่ขั้ว T1_15 เทียบกับ T1_18 และ K2_A1',
            explanation: 'หน้าสัมผัส T1(15-18 NO) เสียไม่ปิดเมื่อครบเวลา ทำให้ไฟ 220V ไม่สามารถจ่ายไปยังคอยล์ K2 (M2) ได้'
        },
        {
            id: 'seq_k2_coil_open',
            type: 'coil_open',
            coilId: 'K2',
            title: 'คอยล์แมกเนติก K2 (M2) ขาดใน',
            symptom: 'M1 เดินและ Timer ครบเวลา 0.0s แล้ว วัดไฟที่ขั้ว K2_A1 ได้ 220 VAC ปกติ แต่ K2 ไม่ยอมดูด',
            probeHint: 'รอครบเวลา 0.0s แล้วจิ้มวัดไฟที่ K2_A1 (ถ้าได้ 220 VAC แต่ K2 ไม่ทำงาน แสดงว่าตัวคอยล์เองเสีย)',
            explanation: 'ขดลวดคอยล์ K2 ขาดภายใน แม้ไฟ 220V จาก T1(18) จะจ่ายมาถึง K2(A1) แล้วก็ตาม'
        }
    ],
    two_station: [
        {
            id: 'ts_s3_nc_open',
            type: 'contact_open',
            contactId: 'c_S3',
            title: 'ปุ่มหยุดจุดที่ 2 S3 (STOP 2: 1-2 NC) ขาดใน',
            symptom: 'ไฟแดง STOP ติดปกติ แต่กด START ทั้งจุดที่ 1 (S2) และจุดที่ 2 (S4) มอเตอร์ไม่ทำงานเลย',
            probeHint: 'เปิดเบรกเกอร์แล้ววัดไฟที่ S1_2, S3_1 เทียบกับ S3_2',
            explanation: 'ปุ่ม STOP ทั้ง 2 จุดต่ออนุกรมกัน เมื่อ S3(1-2 NC) ขาดใน ไฟ 220V จึงไปไม่ถึงทั้ง S2 และ S4'
        },
        {
            id: 'ts_s4_no_open',
            type: 'contact_open',
            contactId: 'c_S4',
            title: 'ปุ่มสตาร์ทจุดที่ 2 S4 (START 2: 3-4 NO) เสียไม่ต่อ',
            symptom: 'กด START 1 (S2) เดินเครื่องและหยุดจากทั้ง 2 จุดได้ปกติ แต่กด START 2 (S4) มอเตอร์ไม่ยอมสตาร์ท',
            probeHint: 'เปรียบเทียบการกด S2 (จุด 1) กับ S4 (จุด 2) ที่ต่อขนานกันอยู่',
            explanation: 'หน้าสัมผัส S4 (3-4 NO) เสียไม่ปิดเมื่อกด ทำให้สั่งสตาร์ทจากจุดที่ 2 ไม่ได้ในขณะที่จุดที่ 1 ยังใช้งานได้ปกติ'
        },
        {
            id: 'ts_k1_latch_open',
            type: 'contact_open',
            contactId: 'c_K1_NO',
            title: 'หน้าสัมผัสช่วย K1 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'กดสตาร์ทได้ทั้งจุดที่ 1 (S2) และจุดที่ 2 (S4) แต่พอปล่อยมือจากปุ่มมอเตอร์ดับทันทีทั้ง 2 จุด',
            probeHint: 'สังเกตว่าทำไมกดค้างแล้วหมุนได้ทั้ง 2 จุด แต่ไม่ยอมล็อกสถานะ (Self-Holding)',
            explanation: 'หน้าสัมผัสช่วย K1 (13-14 NO) ที่ทำหน้าที่ล็อกสถานะร่วมของทั้ง 2 จุดไม่ต่อวงจร จึงไม่สามารถเดินเครื่องต่อเนื่องได้'
        }
    ],
    limit_switch: [
        {
            id: 'ls_ls1_nc_open',
            type: 'contact_open',
            contactId: 'c_LS1',
            title: 'ลิมิตสวิตช์ LS1 (1-2 NC) ค้างเปิดวงจร',
            symptom: 'กดถอยหลัง REV (S3) หมุนได้ปกติ แต่กดเดินหน้า FWD (S2) มอเตอร์ไม่ทำงานเลยแม้ไม่ได้ชนสุดทาง',
            probeHint: 'กด FWD (S2) แล้ววัดไฟที่ขั้ว LS1_1 เทียบกับ LS1_2 (ควรมีไฟ 220V ผ่านได้เมื่อไม่ชนสุดทาง)',
            explanation: 'หน้าสัมผัสลิมิตสวิตช์ LS1 (1-2 NC) ที่อนุกรมอยู่ในแขนงเดินหน้า K1 ค้างเปิด ทำให้สั่งเปิดประตู/เดินหน้าไม่ได้'
        },
        {
            id: 'ls_ls2_nc_open',
            type: 'contact_open',
            contactId: 'c_LS2',
            title: 'ลิมิตสวิตช์ LS2 (1-2 NC) ค้างเปิดวงจร',
            symptom: 'กดเดินหน้า FWD (S2) ทำงานได้ปกติ แต่กดถอยหลัง REV (S3) มอเตอร์ไม่หมุนเลยแม้ไม่ได้ชนสุดทาง',
            probeHint: 'กด REV (S3) แล้ววัดไฟที่ขั้ว LS2_1 เทียบกับ LS2_2 ในแขนงคอยล์ K2',
            explanation: 'หน้าสัมผัสลิมิตสวิตช์ LS2 (1-2 NC) ที่อนุกรมในแขนงถอยหลัง K2 ค้างเปิดวงจร ทำให้ไม่สามารถสั่งปิดประตู/ถอยหลังได้'
        },
        {
            id: 'ls_k2_nc_open',
            type: 'contact_open',
            contactId: 'c_K2_NC',
            title: 'หน้าสัมผัส Interlock K2 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'ถอยหลัง REV (S3) ปกติ แต่เดินหน้า FWD (S2) ไม่ได้ วัดไฟที่ LS1_2 มีไฟ 220V ปกติแต่ไฟไม่ถึง K1_A1',
            probeHint: 'ไฟผ่าน S2 และ LS1 มาถึง K2_21 แล้ว ลองวัดเทียบกับ K2_22 และ K1_A1',
            explanation: 'หน้าสัมผัส Interlock K2 (21-22 NC) ที่อนุกรมก่อนเข้า K1 (A1) ขาดใน ทำให้ไม่สามารถสั่งเดินหน้า FWD ได้'
        }
    ],
    manual_sequential: [
        {
            id: 'msq_k1_no2_open',
            type: 'contact_open',
            contactId: 'c_K1_NO2',
            title: 'หน้าสัมผัสเงื่อนไขลำดับ K1 (43-44 NO) ไม่ต่อวงจร',
            symptom: 'กด START M1 (S2) แล้วมอเตอร์ตัวที่ 1 (K1) เดินปกติ แต่พอกด START M2 (S4) มอเตอร์ตัวที่ 2 (K2) ไม่ยอมทำงานเลย',
            probeHint: 'ให้ K1 เดินก่อนแล้ววัดไฟที่ขั้ว K1_43 เทียบกับ K1_44 และ S4_3',
            explanation: 'หน้าสัมผัสช่วย K1 (43-44 NO) ที่ใช้เป็นเงื่อนไขอนุญาตให้สตาร์ท M2 ไม่ยอมปิดวงจร ทำให้ไฟไปไม่ถึงปุ่ม S4'
        },
        {
            id: 'msq_k2_latch_open',
            type: 'contact_open',
            contactId: 'c_K2_NO',
            title: 'หน้าสัมผัสช่วย K2 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'M1 เดินปกติ พอกด START M2 (S4) ค้างไว้ K2 ทำงาน แต่พอปล่อยมือจาก S4 มอเตอร์ตัวที่ 2 ดับทันที',
            probeHint: 'ทดสอบกด S4 แล้วสังเกตแขนง Self-Holding ของ K2 (13-14 NO)',
            explanation: 'หน้าสัมผัสช่วย K2 (13-14 NO) ที่ขนานกับ S4 ไม่ต่อวงจร ทำให้ K2 ไม่สามารถล็อกค้างได้เมื่อปล่อยปุ่ม'
        },
        {
            id: 'msq_s4_no_open',
            type: 'contact_open',
            contactId: 'c_S4',
            title: 'ปุ่มกด START M2 (S4: 3-4 NO) เสียไม่ต่อ',
            symptom: 'M1 เดินปกติ วัดไฟที่ขั้ว S4_3 ได้ 220 VAC แล้ว แต่พอกดปุ่ม S4 มอเตอร์ตัวที่ 2 (K2) เงียบสนิท',
            probeHint: 'เมื่อ M1 เดินแล้ว ไฟมาถึง S4_3 ปกติ แต่ทำไมกดปุ่ม S4 แล้วไฟไม่ออก S4_4?',
            explanation: 'หน้าสัมผัสปุ่มกด S4 (3-4 NO) เสียไม่ปิดเมื่อกด ทำให้สั่งสตาร์ทมอเตอร์ตัวที่ 2 ไม่ได้'
        }
    ],
    air_compressor: [
        {
            id: 'ac_ps_nc_open',
            type: 'contact_open',
            contactId: 'c_PS',
            title: 'สวิตช์แรงดัน Pressure Switch PS (1-2 NC) ค้างเปิด',
            symptom: 'โหมด MAN กดเดิน/หยุดปั๊มลมได้ปกติ แต่บิดไปโหมด AUTO ทั้งที่แรงดันลมต่ำ ปั๊มลมกลับไม่ยอมทำงาน',
            probeHint: 'บิด SE ไปโหมด AUTO (แรงดันต่ำ) แล้ววัดไฟที่ขั้ว PS_1 เทียบกับ PS_2',
            explanation: 'หน้าสัมผัส Pressure Switch PS (1-2 NC) ค้างเปิดวงจร ทำให้โหมด AUTO ไม่สามารถจ่ายไฟไปสั่งปั๊มลม K1 ได้'
        },
        {
            id: 'ac_se_auto_open',
            type: 'contact_open',
            contactId: 'c_SE_AUTO',
            title: 'สวิตช์เลือกโหมด SE ขั้ว AUTO ขาดใน',
            symptom: 'โหมด MAN ทำงานปกติ แต่บิดเป็น AUTO แล้วเงียบสนิท วัดไฟที่ขั้ว PS_1 ได้ 0 VAC',
            probeHint: 'บิด SE เป็น AUTO แล้ววัดไฟที่ขั้ว SE_C เทียบกับ SE_AUTO',
            explanation: 'หน้าสัมผัสภายในของ Selector Switch ด้าน AUTO ไม่ต่อวงจร ทำให้ไฟจาก SE(C) ไม่จ่ายออกไปยัง Pressure Switch'
        },
        {
            id: 'ac_k1_latch_open',
            type: 'contact_open',
            contactId: 'c_K1_NO',
            title: 'หน้าสัมผัสช่วย K1 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'โหมด AUTO ทำงานอัตโนมัติตามแรงดันได้ปกติ แต่บิดเป็นโหมด MAN กด START แล้วปล่อยมือปั๊มลมดับทันที',
            probeHint: 'ในโหมด MAN ต้องใช้วงจร Self-Holding ผ่านหน้าสัมผัสใดของ K1?',
            explanation: 'หน้าสัมผัสช่วย K1 (13-14 NO) ที่ขนานกับปุ่ม S2 ไม่ต่อวงจร ทำให้โหมด MAN ไม่สามารถล็อกค้างได้'
        }
    ],
    seq_stop: [
        {
            id: 'ss_k2_nc_open',
            type: 'contact_open',
            contactId: 'c_K2_NC',
            title: 'หน้าสัมผัส K2 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'กด START เดินเครื่อง M1+M2 ปกติ แต่พอกด STOP แล้ว M2 หยุดทันที ส่วน M1 ยังเดินค้างตลอดและ Timer T1 ไม่ยอมนับเวลา',
            probeHint: 'กด STOP แล้ววัดไฟที่ขั้ว K2_21 เทียบกับ K2_22 และ T1_A1',
            explanation: 'หน้าสัมผัส K2 (21-22 NC) ที่จ่ายไฟเริ่มนับเวลาให้ T1 เมื่อ K2 หยุดเปิดขาดใน ทำให้ T1 ไม่ทำงานและ M1 ไม่ยอมหยุด'
        },
        {
            id: 'ss_t1_coil_open',
            type: 'coil_open',
            coilId: 'T1',
            title: 'คอยล์ไทเมอร์ T1 (A1-A2) ขาดใน',
            symptom: 'กด STOP แล้ว M2 หยุด แต่วัดไฟที่ขั้ว T1_A1 ได้ 220 VAC ปกติแต่หน้าจอ Timer ไม่นับเวลาและ M1 เดินไม่หยุด',
            probeHint: 'เมื่อมีไฟ 220V มาถึง T1_A1 แล้วแต่ T1 ไม่นับเวลา แปลว่าตัวคอยล์ของอุปกรณ์ใดเสีย?',
            explanation: 'ขดลวดคอยล์ Timer T1 ขาดภายใน จึงไม่นับเวลาหน่วงและไม่สั่งเปิด T1(15-16 NC) เพื่อหยุด M1'
        },
        {
            id: 'ss_k1_latch_open',
            type: 'contact_open',
            contactId: 'c_K1_NO',
            title: 'หน้าสัมผัสช่วย K1 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'กด START แล้วเดินพร้อมกัน M1+M2 ปกติ แต่พอกด STOP ทั้ง M1 และ M2 หยุดทันทีพร้อมกันไม่รอ Timer T1',
            probeHint: 'ตรวจแขนงล็อกค้างของ K1 ที่ขนานกับ K2(43-44 NO) ว่าต่อถึง T1_15 หรือไม่',
            explanation: 'หน้าสัมผัส K1 (13-14 NO) ที่ล็อกค้างให้ M1 เดินต่อหลัง M2 หยุดไม่ต่อวงจร ทำให้ M1 หลุดตาม M2 ทันที'
        }
    ],
    auto_cyclic: [
        {
            id: 'cyc_t1_no_open',
            type: 'contact_open',
            contactId: 'c_T1_NO',
            title: 'หน้าสัมผัสหน่วงเวลา T1 (15-18 NO) ไม่ต่อวงจร',
            symptom: 'กด START แล้วหมุนเดินหน้า (K1) และ T1 นับจนครบเวลา แล้ว K1 ตัดแต่ไม่ยอมสลับไปหมุนถอยหลัง (K2)',
            probeHint: 'รอจน T1 ครบเวลาแล้ววัดไฟที่ขั้ว T1_15 เทียบกับ T1_18',
            explanation: 'เมื่อครบเวลา T1(15-18 NO) เสียไม่ปิดวงจร ทำให้ไฟไม่จ่ายต่อไปยังแขนงหมุนถอยหลัง K2 และ T2'
        },
        {
            id: 'cyc_t2_nc_open',
            type: 'contact_open',
            contactId: 'c_T2_NC',
            title: 'หน้าสัมผัสหน่วงเวลา T2 (15-16 NC) ขาดใน',
            symptom: 'กด START แล้วล็อก R1 และไฟเขียว H1 ติด แต่ T1 ไม่นับเวลาและสลับรอบไปถอยหลังไม่ได้',
            probeHint: 'วัดไฟที่ขั้ว T2_15 เทียบกับ T2_16 และ T1_A1',
            explanation: 'หน้าสัมผัส T2 (15-16 NC) ที่อนุกรมหน้าคอยล์ T1 เปิดค้าง ทำให้ T1 ไม่ได้รับไฟเลี้ยงตั้งแต่เริ่มรอบ'
        },
        {
            id: 'cyc_k2_nc_open',
            type: 'contact_open',
            contactId: 'c_K2_NC',
            title: 'หน้าสัมผัส Interlock K2 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'กด START แล้ว R1 ล็อกและ T1 นับเวลาปกติ แต่ช่วงแรกมอเตอร์ไม่หมุนเดินหน้า (K1 ไม่ดูด)',
            probeHint: 'ตรวจไฟที่ขั้ว K2_21 เทียบกับ K2_22 และ K1_A1 ในแขนงเดินหน้า',
            explanation: 'หน้าสัมผัส Interlock K2 (21-22 NC) ที่อนุกรมหน้าคอยล์ K1 เปิดขาดใน ทำให้ K1 ทำงานไม่ได้'
        }
    ],
    duty_standby: [
        {
            id: 'ds_r1_no_open',
            type: 'contact_open',
            contactId: 'c_R1_NO',
            title: 'หน้าสัมผัสรีเลย์สลับสำรอง R1 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'บิด SE=P1 เดินปั๊ม 1 ปกติ แต่เมื่อจำลอง F2 ทริป ปั๊ม 1 ตัดและไฟ H3 ติด แต่ปั๊ม 2 (K2) ไม่ยอมเดินสำรอง',
            probeHint: 'ตั้ง SE=P1 และทริป F2 แล้ววัดไฟที่ขั้ว R1_13 เทียบกับ R1_14',
            explanation: 'หน้าสัมผัส R1 (13-14 NO) ที่ใช้สลับไฟไปเดินปั๊ม 2 เมื่อ F2 ทริปไม่ยอมปิดวงจร'
        },
        {
            id: 'ds_r2_no_open',
            type: 'contact_open',
            contactId: 'c_R2_NO',
            title: 'หน้าสัมผัสรีเลย์สลับสำรอง R2 (13-14 NO) ไม่ต่อวงจร',
            symptom: 'บิด SE=P2 เดินปั๊ม 2 ปกติ แต่เมื่อจำลอง F3 ทริป ปั๊ม 2 ตัดและไฟ H4 ติด แต่ปั๊ม 1 (K1) ไม่ยอมเดินสำรอง',
            probeHint: 'ตั้ง SE=P2 และทริป F3 แล้ววัดไฟที่ขั้ว R2_13 เทียบกับ R2_14',
            explanation: 'หน้าสัมผัส R2 (13-14 NO) ที่ใช้สลับไฟไปเดินปั๊ม 1 เมื่อ F3 ทริปไม่ยอมปิดวงจร'
        },
        {
            id: 'ds_r1_coil_open',
            type: 'coil_open',
            coilId: 'R1',
            title: 'คอยล์รีเลย์ R1 (ตรวจจับ F2) ขาดใน',
            symptom: 'บิด SE=P1 เดินปั๊ม 1 แล้วจำลอง F2 ทริป ไฟเตือน H3 ติด แต่ปั๊ม 1 ไม่ตัดและไม่สลับไปปั๊ม 2',
            probeHint: 'ไฟ H3 ติดแสดงว่าไฟมาถึง R1_A1 แล้ว แต่ทำไมหน้าสัมผัส R1 ไม่สลับ?',
            explanation: 'ขดลวดคอยล์ R1 ขาดภายใน จึงไม่สามารถตัด R1(21-22 NC) และปิด R1(13-14 NO) เพื่อสลับไปปั๊มสำรองได้'
        }
    ],
    fwd_rev_pb: [
        {
            id: 'frpb_s3_nc_open',
            type: 'contact_open',
            contactId: 'c_S3_NC',
            title: 'หน้าสัมผัสปุ่ม REV S3 (1-2 NC) ไม่ต่อวงจร',
            symptom: 'กด REV (S3) หมุนถอยหลังได้ปกติ แต่กด FWD (S2) แล้วมอเตอร์ไม่ยอมทำงานเลย',
            probeHint: 'กด FWD แล้ววัดไฟที่ขั้ว S3_1 เทียบกับ S3_2 และ S2_3',
            explanation: 'หน้าสัมผัส Pushbutton Interlock S3(1-2 NC) ที่อนุกรมในแขนงเดินหน้า FWD เปิดขาดใน ทำให้ไฟไปไม่ถึงปุ่ม S2'
        },
        {
            id: 'frpb_s2_nc_open',
            type: 'contact_open',
            contactId: 'c_S2_NC',
            title: 'หน้าสัมผัสปุ่ม FWD S2 (1-2 NC) ไม่ต่อวงจร',
            symptom: 'กด FWD (S2) หมุนเดินหน้าได้ปกติ แต่กด REV (S3) แล้วมอเตอร์ไม่ยอมทำงานเลย',
            probeHint: 'กด REV แล้ววัดไฟที่ขั้ว S2_1 เทียบกับ S2_2 และ S3_3',
            explanation: 'หน้าสัมผัส Pushbutton Interlock S2(1-2 NC) ที่อนุกรมในแขนงถอยหลัง REV เปิดขาดใน ทำให้ไฟไปไม่ถึงปุ่ม S3'
        },
        {
            id: 'frpb_k1_nc_open',
            type: 'contact_open',
            contactId: 'c_K1_NC',
            title: 'หน้าสัมผัส Interlock K1 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'เดินหน้า FWD ได้ปกติ แต่วัดไฟถึง K1_21 ตอนกด REV แล้วแต่ไฟไม่ออก K1_22 ไปหา K2_A1',
            probeHint: 'เปรียบเทียบแรงดันที่ K1_21 กับ K1_22 ขณะ K1 หยุดทำงาน',
            explanation: 'หน้าสัมผัส Electrical Interlock K1(21-22 NC) ขาดใน ทำให้สั่งเดิน K2 (REV) ไม่ได้'
        }
    ],
    dc_brake: [
        {
            id: 'brk_s1_no_open',
            type: 'contact_open',
            contactId: 'c_S1_NO',
            title: 'หน้าสัมผัสปุ่มเบรก S1 (3-4 NO) ไม่ต่อวงจร',
            symptom: 'กด START เดินเครื่อง K1 ปกติ แต่พอกด STOP มอเตอร์ตัด K1 แต่ไม่เข้าโหมดเบรก (K2 และ T1 ไม่ทำงาน)',
            probeHint: 'ลองกด STOP แล้ววัดไฟที่ขั้ว S1_3 เทียบกับ S1_4',
            explanation: 'หน้าสัมผัส S1(3-4 NO) ที่ใช้กระตุ้นคอยล์เบรก K2 และ T1 เสียไม่ปิดเมื่อกด STOP'
        },
        {
            id: 'brk_t1_coil_open',
            type: 'coil_open',
            coilId: 'T1',
            title: 'คอยล์ไทเมอร์ T1 (A1-A2) ขาดใน',
            symptom: 'กด STOP แล้วเข้าโหมดเบรก K2 ค้างไม่ยอมตัด และตัวเลข Timer ไม่นับเวลาเลย',
            probeHint: 'วัดไฟที่ T1_A1 ขณะเบรก K2 ทำงาน (ถ้ามี 220V แต่ไม่นับเวลา แสดงว่าคอยล์ T1 ขาด)',
            explanation: 'คอยล์ Timer T1 ขาดใน จึงไม่นับเวลาหน่วงและไม่ตัดเบรก K2 อัตโนมัติ'
        },
        {
            id: 'brk_k2_nc_open',
            type: 'contact_open',
            contactId: 'c_K2_NC',
            title: 'หน้าสัมผัส Interlock K2 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'เปิดเบรกเกอร์แล้วไฟแดง H2 ติดปกติ แต่กด START แล้ว K1 ไม่ยอมทำงานเลย',
            probeHint: 'วัดไฟที่ขั้ว K2_21 เทียบกับ K2_22 และ K1_A1 ขณะกด START',
            explanation: 'หน้าสัมผัส Interlock K2(21-22 NC) ที่อนุกรมก่อนเข้า K1(A1) เปิดขาดใน ทำให้สตาร์ท K1 ไม่ได้'
        }
    ],
    fwd_rev_sd: [
        {
            id: 'frsd_t1_no_open',
            type: 'contact_open',
            contactId: 'c_T1_NO',
            title: 'หน้าสัมผัสหน่วงเวลา T1 (15-18 NO) ไม่ต่อวงจร',
            symptom: 'สตาร์ทแบบ STAR (K3) ได้ทั้ง FWD และ REV แต่พอ T1 ครบเวลาแล้ว K3 ตัดแต่ K4 (Delta) ไม่ยอมทำงาน',
            probeHint: 'รอครบเวลา T1 แล้ววัดไฟที่ T1_15 เทียบกับ T1_18',
            explanation: 'หน้าสัมผัส T1(15-18 NO) เสียไม่ปิดเมื่อครบเวลา ทำให้ไฟไม่เข้าคอยล์ K4 (Delta)'
        },
        {
            id: 'frsd_k3_coil_open',
            type: 'coil_open',
            coilId: 'K3',
            title: 'คอยล์แมกเนติก K3 (Star) ขาดใน',
            symptom: 'กด FWD/REV แล้ว T1 นับเวลาปกติ แต่ขึ้น K1/K2 ONLY (ไม่เข้าโหมด STAR) จนครบเวลาจึงกระโดดเข้า DELTA',
            probeHint: 'ตรวจช่วง 5 วินาทีแรกว่าทำไม K3 ไม่ดูดทั้งที่มีไฟ 220V มาถึง K3_A1',
            explanation: 'ขดลวดคอยล์ K3 (Star) ขาดใน จึงไม่สามารถออกตัวแบบ Star ได้'
        },
        {
            id: 'frsd_k2_nc_open',
            type: 'contact_open',
            contactId: 'c_K2_NC',
            title: 'หน้าสัมผัส Interlock K2 (21-22 NC) ไม่ต่อวงจร',
            symptom: 'หมุนถอยหลัง REV (K2) พร้อม Star-Delta ได้ปกติ แต่กดเดินหน้า FWD (S2) แล้วเงียบสนิท',
            probeHint: 'วัดไฟที่ขั้ว K2_21 เทียบกับ K2_22 ในแขนงเดินหน้า K1',
            explanation: 'หน้าสัมผัส Interlock K2(21-22 NC) ที่อนุกรมก่อนเข้า K1(A1) ขาดใน ทำให้ไม่สามารถสั่ง FWD ได้'
        }
    ]
};

function getFaultScenariosForLesson(lesson) {
    var lid = lesson ? lesson.id : 'dol';
    return FAULT_SCENARIOS_BY_LESSON[lid] || FAULT_SCENARIOS_BY_LESSON.dol;
}

function getFaultById(lesson, faultId) {
    var list = getFaultScenariosForLesson(lesson);
    for (var i = 0; i < list.length; i++) {
        if (list[i].id === faultId) return list[i];
    }
    return list[0] || null;
}

var COMMON_DISTRACTORS = [
    { id: 'dist_neutral_open', title: 'สายนิวทรัล (N) ของคอยล์หรือหลอดไฟหลุด' },
    { id: 'dist_f2_nc_open', title: 'หน้าสัมผัสโอเวอร์โหลด F2 (95-96 NC) ขาดใน' },
    { id: 'dist_s1_nc_open', title: 'ปุ่มหยุด S1 (1-2 NC) ค้างเปิดวงจร' },
    { id: 'dist_supply_loose', title: 'ขั้วจ่ายไฟเมน L (220VAC) หลวม/ไม่มีไฟเข้า' },
    { id: 'dist_s2_no_open', title: 'ปุ่มสตาร์ท S2 (3-4 NO) หน้าสัมผัสสกปรกไม่ต่อ' }
];

// สร้างตัวเลือกคำวินิจฉัย 5 ข้อ (รวมตัวเลือกหลอกและสลับลำดับแบบคงที่ต่อโจทย์เพื่อไม่ให้เดาง่ายเกินไป)
function getDiagnosisOptionsForScenario(lesson, scenario) {
    var list = getFaultScenariosForLesson(lesson).slice();
    var seenTitle = {};
    var seenId = {};
    var pool = [];
    for (var i = 0; i < list.length; i++) {
        if (!seenId[list[i].id]) {
            seenId[list[i].id] = true;
            seenTitle[list[i].title] = true;
            pool.push({ id: list[i].id, title: list[i].title });
        }
    }
    for (var j = 0; j < COMMON_DISTRACTORS.length && pool.length < 5; j++) {
        var d = COMMON_DISTRACTORS[j];
        if (!seenId[d.id] && !seenTitle[d.title]) {
            seenId[d.id] = true;
            seenTitle[d.title] = true;
            pool.push({ id: d.id, title: d.title });
        }
    }
    // Deterministic Fisher-Yates shuffle keyed by scenario.id
    var seedStr = String((scenario && scenario.id) || (lesson && lesson.id) || 'fault');
    var seed = 0;
    for (var s = 0; s < seedStr.length; s++) {
        seed = ((seed * 31) + seedStr.charCodeAt(s)) >>> 0;
    }
    for (var k = pool.length - 1; k > 0; k--) {
        seed = ((seed * 1664525) + 1013904223) >>> 0;
        var idx = seed % (k + 1);
        var tmp = pool[k];
        pool[k] = pool[idx];
        pool[idx] = tmp;
    }
    return pool;
}

function probeTerminalVoltage(sim, termId) {
    if (!sim || !termId) {
        return { termId: termId || '', voltage: '0 VAC', state: 'OFF', detail: 'ยังไม่ได้เลือกจุดวัด' };
    }
    if (!sim.powerOn) {
        return { termId: termId, voltage: '0 VAC', state: 'OFF', detail: 'เบรกเกอร์ปิดอยู่ — เปิดเบรกเกอร์ 220V ก่อนวัดแรงดัน' };
    }
    if (sim.shortCircuit) {
        return { termId: termId, voltage: 'SHORT!', state: 'DANGER', detail: 'ตรวจพบการลัดวงจร L ชน N' };
    }
    if (sim.liveNodes && sim.liveNodes[termId]) {
        return { termId: termId, voltage: '220 VAC', state: 'LIVE', detail: 'มีไฟเลี้ยง (Live 220VAC)' };
    }
    if (sim.neutralNodes && sim.neutralNodes[termId]) {
        return { termId: termId, voltage: '0 VAC', state: 'NEUTRAL', detail: 'ต่อถึงสายนิวทรัล (N · 0V)' };
    }
    return { termId: termId, voltage: '0 VAC', state: 'OPEN', detail: 'ไฟมาไม่ถึง / วงจรเปิด (Open Circuit)' };
}

function checkTroubleshootingDiagnosis(activeFault, chosenFaultId) {
    if (!activeFault) {
        return { correct: false, message: 'ไม่พบโจทย์อาการเสียในบทเรียนนี้' };
    }
    if (!chosenFaultId) {
        return { correct: false, message: 'กรุณาเลือกสาเหตุของจุดเสียก่อนส่งคำวินิจฉัย' };
    }
    if (activeFault.id === chosenFaultId) {
        return {
            correct: true,
            message: 'วินิจฉัยถูกต้อง! ซ่อมจุดเสียเรียบร้อยแล้ว — ลองกดปุ่มควบคุมเพื่อทดสอบว่าวงจรกลับมาทำงานปกติ',
            explanation: activeFault.explanation
        };
    }
    return {
        correct: false,
        message: 'ยังไม่ตรงกับจุดเสียจริง — ' + activeFault.probeHint
    };
}

// ==============================================================
// ระบบหมายเลขสายตามจุดต่อร่วมทางไฟฟ้า (Electrical Net Numbering)
// คำนวณจาก lesson.solutionWires เท่านั้น ไม่รวมหน้าสัมผัส คอยล์ หลอดไฟ หรือสถานะจำลอง
// ==============================================================
function buildReferenceNetMap(lesson) {
    var netMap = {};
    if (!lesson || !Array.isArray(lesson.solutionWires)) return netMap;

    var adj = {};
    var nodeSet = {};
    function addEdge(a, b) {
        if (!adj[a]) adj[a] = [];
        if (!adj[b]) adj[b] = [];
        if (adj[a].indexOf(b) === -1) adj[a].push(b);
        if (adj[b].indexOf(a) === -1) adj[b].push(a);
    }

    for (var i = 0; i < lesson.solutionWires.length; i++) {
        var w = lesson.solutionWires[i];
        if (!w || typeof w.from !== 'string' || typeof w.to !== 'string' || !w.from || !w.to) continue;
        nodeSet[w.from] = true;
        nodeSet[w.to] = true;
        addEdge(w.from, w.to);
    }

    var allNodes = Object.keys(nodeSet).sort();
    var visited = {};
    var components = [];
    for (var n = 0; n < allNodes.length; n++) {
        var start = allNodes[n];
        if (visited[start]) continue;
        var comp = [];
        var queue = [start];
        visited[start] = true;
        while (queue.length > 0) {
            var cur = queue.shift();
            comp.push(cur);
            var neighbors = (adj[cur] || []).slice().sort();
            for (var j = 0; j < neighbors.length; j++) {
                var nxt = neighbors[j];
                if (!visited[nxt]) {
                    visited[nxt] = true;
                    queue.push(nxt);
                }
            }
        }
        comp.sort();
        components.push(comp);
    }

    var nComp = null;
    var otherComps = [];
    for (var c = 0; c < components.length; c++) {
        if (components[c].indexOf('N') !== -1) {
            nComp = components[c];
        } else {
            otherComps.push(components[c]);
        }
    }

    if (nComp) {
        for (var ni = 0; ni < nComp.length; ni++) {
            netMap[nComp[ni]] = 'N';
        }
    }

    var anchorOrder = (lesson.referenceNetAnchors && Array.isArray(lesson.referenceNetAnchors))
        ? lesson.referenceNetAnchors
        : null;

    function compSortKey(comp) {
        if (comp.indexOf('L') !== -1) return { tier: 0, idx: -1, key: '' };
        if (anchorOrder) {
            for (var a = 0; a < anchorOrder.length; a++) {
                if (comp.indexOf(anchorOrder[a]) !== -1) {
                    return { tier: 1, idx: a, key: comp[0] };
                }
            }
        }
        return { tier: 2, idx: 0, key: comp[0] };
    }

    otherComps.sort(function (ca, cb) {
        var ka = compSortKey(ca);
        var kb = compSortKey(cb);
        if (ka.tier !== kb.tier) return ka.tier - kb.tier;
        if (ka.idx !== kb.idx) return ka.idx - kb.idx;
        if (ka.key < kb.key) return -1;
        if (ka.key > kb.key) return 1;
        return 0;
    });

    var num = 1;
    for (var oi = 0; oi < otherComps.length; oi++) {
        var group = otherComps[oi];
        var label = String(num);
        for (var gi = 0; gi < group.length; gi++) {
            netMap[group[gi]] = label;
        }
        num++;
    }

    return netMap;
}

// คืนค่าหมายเลขสาย (netNumber) สำหรับสายไฟ 1 เส้นจาก Reference Net Map
// - อยู่กลุ่มเดียวกัน: คืนหมายเลขกลุ่ม
// - คนละกลุ่ม หรือไม่พบขั้วใดขั้วหนึ่ง: คืน '?' (ระวังไม่ให้ undefined === undefined)
function getWireNetNumber(wire, netMap) {
    if (!wire || !netMap || typeof wire.from !== 'string' || typeof wire.to !== 'string') return '?';
    if (!Object.prototype.hasOwnProperty.call(netMap, wire.from) ||
        !Object.prototype.hasOwnProperty.call(netMap, wire.to)) {
        return '?';
    }
    var na = netMap[wire.from];
    var nb = netMap[wire.to];
    if (na === undefined || nb === undefined || na === null || nb === null) return '?';
    if (na !== nb) return '?';
    return String(na);
}

// ==============================================================
// ระบบไกด์เดินสายทีละขั้น (Guided Wiring Evaluator - Pure Logic)
// แยก Reference Net Map (จากงาน C) ออกจาก Student Wire Graph อย่างชัดเจน
// ไม่รวมหน้าสัมผัส NO/NC คอยล์ หลอดไฟ หรือสถานะจำลองใดๆ
// ==============================================================
function buildStudentWireGraph(wires, filterFn) {
    var adj = {};
    function addEdge(a, b) {
        if (!adj[a]) adj[a] = [];
        if (!adj[b]) adj[b] = [];
        if (adj[a].indexOf(b) === -1) adj[a].push(b);
        if (adj[b].indexOf(a) === -1) adj[b].push(a);
    }
    var list = Array.isArray(wires) ? wires : [];
    for (var i = 0; i < list.length; i++) {
        var w = list[i];
        if (!w || typeof w.from !== 'string' || typeof w.to !== 'string' || !w.from || !w.to) continue;
        if (w.from === w.to) continue;
        if (typeof filterFn === 'function' && !filterFn(w)) continue;
        addEdge(w.from, w.to);
    }
    return adj;
}

function buildSameNetStudentGraph(wires, refNetMap) {
    return buildStudentWireGraph(wires, function (w) {
        return getWireNetNumber(w, refNetMap) !== '?';
    });
}

function areTerminalsConnected(adj, fromId, toId) {
    if (!adj || !fromId || !toId) return false;
    if (!Object.prototype.hasOwnProperty.call(adj, fromId) ||
        !Object.prototype.hasOwnProperty.call(adj, toId)) {
        return false;
    }
    if (fromId === toId) return true;
    var visited = bfsReachable(adj, fromId);
    return Boolean(Object.prototype.hasOwnProperty.call(visited, toId) && visited[toId]);
}

function evaluateWiringSteps(lesson, wires) {
    if (!lesson || !Array.isArray(lesson.wiringSteps) || lesson.wiringSteps.length === 0) {
        return null;
    }
    var refNetMap = buildReferenceNetMap(lesson);
    var studentWires = Array.isArray(wires) ? wires : [];
    var sameNetAdj = buildSameNetStudentGraph(studentWires, refNetMap);

    // รวบรวมสายที่ข้ามกลุ่มอ้างอิงหรือไม่รู้จักขั้ว (ต่างจากแบบอ้างอิง)
    var crossGroupWires = [];
    for (var wi = 0; wi < studentWires.length; wi++) {
        var sw = studentWires[wi];
        if (!sw || typeof sw.from !== 'string' || typeof sw.to !== 'string') continue;
        if (getWireNetNumber(sw, refNetMap) === '?') {
            crossGroupWires.push({ index: wi, from: sw.from, to: sw.to });
        }
    }

    var steps = [];
    var totalConnections = 0;
    var completedConnections = 0;
    var completedSteps = 0;

    for (var si = 0; si < lesson.wiringSteps.length; si++) {
        var st = lesson.wiringSteps[si];
        var reqs = Array.isArray(st.requiredConnections) ? st.requiredConnections : [];
        var stepNetSet = {};
        var stepTermSet = {};
        var connResults = [];
        var stepCompleted = 0;

        for (var ri = 0; ri < reqs.length; ri++) {
            var req = reqs[ri];
            var ok = areTerminalsConnected(sameNetAdj, req.from, req.to);
            if (ok) stepCompleted++;
            connResults.push({
                from: req.from,
                to: req.to,
                completed: ok
            });
            stepTermSet[req.from] = true;
            stepTermSet[req.to] = true;
            if (Object.prototype.hasOwnProperty.call(refNetMap, req.from)) {
                stepNetSet[refNetMap[req.from]] = true;
            }
            if (Object.prototype.hasOwnProperty.call(refNetMap, req.to)) {
                stepNetSet[refNetMap[req.to]] = true;
            }
        }

        // จับคู่สายข้ามกลุ่มที่กระทบกับขั้วหรือกลุ่มอ้างอิงของขั้นนี้
        var warnings = [];
        for (var ci = 0; ci < crossGroupWires.length; ci++) {
            var cw = crossGroupWires[ci];
            var fromInStep = Boolean(stepTermSet[cw.from]);
            var toInStep = Boolean(stepTermSet[cw.to]);
            var fromNetInStep = Object.prototype.hasOwnProperty.call(refNetMap, cw.from) && Boolean(stepNetSet[refNetMap[cw.from]]);
            var toNetInStep = Object.prototype.hasOwnProperty.call(refNetMap, cw.to) && Boolean(stepNetSet[refNetMap[cw.to]]);
            if (fromInStep || toInStep || fromNetInStep || toNetInStep) {
                warnings.push({
                    index: cw.index,
                    from: cw.from,
                    to: cw.to,
                    message: 'ต่างจากแบบอ้างอิง: สาย ' + cw.from + ' ↔ ' + cw.to + ' เชื่อมข้ามกลุ่มอ้างอิง'
                });
            }
        }

        var total = reqs.length;
        var status = 'pending';
        if (warnings.length > 0) {
            status = 'warning';
        } else if (total > 0 && stepCompleted === total) {
            status = 'completed';
            completedSteps++;
        } else if (stepCompleted > 0) {
            status = 'in_progress';
        }

        totalConnections += total;
        completedConnections += stepCompleted;

        steps.push({
            id: st.id,
            stepNo: st.stepNo,
            title: st.title,
            principle: st.principle,
            componentIds: Array.isArray(st.componentIds) ? st.componentIds.slice() : [],
            completed: stepCompleted,
            total: total,
            status: status,
            connections: connResults,
            warnings: warnings
        });
    }

    var globalWarnings = crossGroupWires.map(function (cw) {
        return {
            index: cw.index,
            from: cw.from,
            to: cw.to,
            message: 'ต่างจากแบบอ้างอิง: สาย ' + cw.from + ' ↔ ' + cw.to + ' เชื่อมข้ามกลุ่มอ้างอิง'
        };
    });

    var totalSteps = steps.length;
    return {
        totalSteps: totalSteps,
        completedSteps: completedSteps,
        totalConnections: totalConnections,
        completedConnections: completedConnections,
        progressPercent: totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0,
        hasWarnings: globalWarnings.length > 0,
        globalWarnings: globalWarnings,
        allCompleteClean: totalSteps > 0 && completedSteps === totalSteps && globalWarnings.length === 0,
        steps: steps
    };
}

// สร้างตารางสายตามแบบ (Wire Schedule - Pure Logic) จาก evaluateWiringSteps โดยไม่แก้ไขข้อมูลนำเข้า
function buildWireSchedule(lesson, wires) {
    var evalResult = evaluateWiringSteps(lesson, wires);
    if (!evalResult) return null;

    var refNetMap = buildReferenceNetMap(lesson);
    var studentWires = Array.isArray(wires) ? wires : [];
    var solWires = Array.isArray(lesson.solutionWires) ? lesson.solutionWires : [];

    var kindByPair = {};
    function pairKey(a, b) {
        return a < b ? (a + '|' + b) : (b + '|' + a);
    }
    for (var si = 0; si < solWires.length; si++) {
        var sw = solWires[si];
        if (!sw || typeof sw.from !== 'string' || typeof sw.to !== 'string') continue;
        var pk = pairKey(sw.from, sw.to);
        if (!Object.prototype.hasOwnProperty.call(kindByPair, pk)) {
            kindByPair[pk] = sw.color === 'neutral' ? 'neutral' : 'live';
        }
    }

    var firstDirectIndexByPair = {};
    for (var wi = 0; wi < studentWires.length; wi++) {
        var w = studentWires[wi];
        if (!w || typeof w.from !== 'string' || typeof w.to !== 'string') continue;
        var wpk = pairKey(w.from, w.to);
        if (!Object.prototype.hasOwnProperty.call(firstDirectIndexByPair, wpk)) {
            firstDirectIndexByPair[wpk] = wi;
        }
    }

    var rows = [];
    var matchedPairs = {};
    var rowNo = 1;
    for (var i = 0; i < evalResult.steps.length; i++) {
        var step = evalResult.steps[i];
        var conns = Array.isArray(step.connections) ? step.connections : [];
        for (var j = 0; j < conns.length; j++) {
            var conn = conns[j];
            var key = pairKey(conn.from, conn.to);
            var directIdx = Object.prototype.hasOwnProperty.call(firstDirectIndexByPair, key)
                ? firstDirectIndexByPair[key]
                : -1;
            var status = 'pending';
            var wireIndex = -1;
            if (conn.completed) {
                if (directIdx >= 0) {
                    status = 'direct';
                    wireIndex = directIdx;
                    matchedPairs[key] = true;
                } else {
                    status = 'via';
                }
            }
            var netNumber = getWireNetNumber({ from: conn.from, to: conn.to }, refNetMap);
            var kind = Object.prototype.hasOwnProperty.call(kindByPair, key) ? kindByPair[key] : 'live';
            rows.push({
                no: rowNo++,
                stepNo: step.stepNo,
                stepTitle: step.title,
                from: conn.from,
                to: conn.to,
                netNumber: netNumber,
                kind: kind,
                status: status,
                wireIndex: wireIndex
            });
        }
    }

    var extraWires = [];
    for (var ei = 0; ei < studentWires.length; ei++) {
        var ew = studentWires[ei];
        if (!ew || typeof ew.from !== 'string' || typeof ew.to !== 'string') continue;
        if (Object.prototype.hasOwnProperty.call(matchedPairs, pairKey(ew.from, ew.to))) continue;
        extraWires.push({
            index: ei,
            from: ew.from,
            to: ew.to,
            crossGroup: getWireNetNumber(ew, refNetMap) === '?'
        });
    }

    return {
        rows: rows,
        total: rows.length,
        completed: evalResult.completedConnections,
        extraWires: extraWires
    };
}

// วัดแรงดันไฟฟ้ากระแสสลับ (V~) แบบสองจุดในวงจรควบคุม 220V (pure · ไม่เรียก solveCircuit · ไม่แก้ข้อมูลนำเข้า)
// ลำดับการตรวจ: Trip -> ปิดไฟ -> ลัดวงจร -> หาศักย์แต่ละขั้ว (หยุดแขนงทันทีเมื่อถึงขั้วใน liveNodes/neutralNodes)
function measureTwoPointVoltage(lesson, wires, inputs, sim, redTerm, blackTerm, opts) {
    var red = redTerm ? String(redTerm) : null;
    var black = blackTerm ? String(blackTerm) : null;
    var opt = opts || {};

    if (!red || !black) {
        return {
            status: 'IDLE',
            voltage: null,
            label: 'ยังไม่ได้เลือกขั้วครบ 2 จุด',
            detail: !red ? 'คลิกขั้วแรกเพื่อวางสายวัดแดง (R)' : 'คลิกขั้วที่สองเพื่อวางสายวัดดำ (B)',
            redTerm: red,
            blackTerm: black
        };
    }

    if (opt.tripped) {
        return {
            status: 'TRIPPED',
            voltage: null,
            label: 'เบรกเกอร์ตัดวงจร',
            detail: 'เบรกเกอร์ตัดอัตโนมัติ (Trip) — ไม่สามารถอ่านค่าแรงดันใช้งานได้',
            redTerm: red,
            blackTerm: black
        };
    }

    if (!sim || !sim.powerOn) {
        return {
            status: 'POWER_OFF',
            voltage: null,
            label: 'ปิดไฟ',
            detail: 'เบรกเกอร์ปิดอยู่ — เปิดเบรกเกอร์ 220V เพื่อวัดแรงดัน V~',
            redTerm: red,
            blackTerm: black
        };
    }

    var liveNodes = (sim && sim.liveNodes) || {};
    var neutralNodes = (sim && sim.neutralNodes) || {};
    function hasNode(map, key) {
        return Boolean(map && Object.prototype.hasOwnProperty.call(map, key) && map[key]);
    }

    if (sim.shortCircuit || hasNode(liveNodes, 'N') ||
        (hasNode(liveNodes, red) && hasNode(neutralNodes, red)) ||
        (hasNode(liveNodes, black) && hasNode(neutralNodes, black))) {
        return {
            status: 'SHORT',
            voltage: null,
            label: 'ลัดวงจร L–N',
            detail: 'พบการลัดวงจรระหว่าง L กับ N — หยุดจ่ายไฟและตรวจสอบสาย',
            redTerm: red,
            blackTerm: black
        };
    }

    var placed = Array.isArray(opt.placedComponentIds) ? opt.placedComponentIds : null;
    var activeLesson = placed ? getEffectiveLesson(lesson, placed) : lesson;
    var activeWires = placed ? filterActiveWires(activeLesson, wires) : (wires || []);
    var fault = opt.fault || null;
    var inp = inputs || {};
    var coils = (sim && sim.coils) || {};

    var adj = buildAdjacency(activeLesson, activeWires, inp, coils, fault);
    function addEdge(a, b) {
        if (!a || !b) return;
        if (!Object.prototype.hasOwnProperty.call(adj, a)) adj[a] = [];
        if (!Object.prototype.hasOwnProperty.call(adj, b)) adj[b] = [];
        adj[a].push(b);
        adj[b].push(a);
    }

    var lessonCoils = (activeLesson && Array.isArray(activeLesson.coils)) ? activeLesson.coils : [];
    for (var ki = 0; ki < lessonCoils.length; ki++) {
        var cl = lessonCoils[ki];
        if (!cl) continue;
        if (fault && fault.type === 'coil_open' && fault.coilId === cl.id) continue;
        addEdge(cl.a1, cl.a2);
    }

    var lessonLamps = (activeLesson && Array.isArray(activeLesson.lamps)) ? activeLesson.lamps : [];
    for (var li = 0; li < lessonLamps.length; li++) {
        var lp = lessonLamps[li];
        if (!lp) continue;
        addEdge(lp.x1, lp.x2);
    }

    function findPotential(startTerm) {
        var sLive = hasNode(liveNodes, startTerm);
        var sNeutral = hasNode(neutralNodes, startTerm);
        if (sLive && sNeutral) return 'UNDETERMINED';
        if (sLive) return 'L';
        if (sNeutral) return 'N';

        var visited = {};
        visited[startTerm] = true;
        var queue = [startTerm];
        var foundL = false;
        var foundN = false;

        while (queue.length > 0) {
            var cur = queue.shift();
            var nexts = Object.prototype.hasOwnProperty.call(adj, cur) ? adj[cur] : [];
            for (var i = 0; i < nexts.length; i++) {
                var nb = nexts[i];
                if (Object.prototype.hasOwnProperty.call(visited, nb)) continue;
                visited[nb] = true;
                var nbLive = hasNode(liveNodes, nb);
                var nbNeutral = hasNode(neutralNodes, nb);
                if (nbLive || nbNeutral) {
                    if (nbLive) foundL = true;
                    if (nbNeutral) foundN = true;
                    continue;
                }
                queue.push(nb);
            }
        }

        if (foundL && foundN) return 'UNDETERMINED';
        if (foundL) return 'L';
        if (foundN) return 'N';
        return 'FLOATING';
    }

    var redPot = findPotential(red);
    var blackPot = findPotential(black);

    if (redPot === 'UNDETERMINED' || blackPot === 'UNDETERMINED') {
        return {
            status: 'UNDETERMINED',
            voltage: null,
            label: 'ระบุค่าไม่ได้',
            detail: 'จุดวัดเชื่อมต่อได้ทั้งฝั่ง L และ N ผ่านโหลด (ยังไม่มีโมเดลแบ่งแรงดัน)',
            redTerm: red,
            blackTerm: black
        };
    }

    if (redPot === 'FLOATING' || blackPot === 'FLOATING') {
        return {
            status: 'FLOATING',
            voltage: null,
            label: 'ขั้วลอย',
            detail: 'มีจุดวัดที่ไม่ได้ต่อถึงทั้งฝั่ง L และ N (ขั้วลอย / วงจรเปิด)',
            redTerm: red,
            blackTerm: black
        };
    }

    if (redPot === blackPot) {
        return {
            status: 'VALUE',
            voltage: 0,
            label: '0 VAC',
            detail: 'ศักย์ไฟฟ้าเท่ากัน (' + redPot + '–' + blackPot + ')',
            redTerm: red,
            blackTerm: black
        };
    }

    return {
        status: 'VALUE',
        voltage: 220,
        label: '220 VAC',
        detail: 'มีความต่างศักย์ระหว่าง L กับ N',
        redTerm: red,
        blackTerm: black
    };
}

// <<< src/core/circuit_solver.js <<<

// >>> src/ui/workbench_svg.js >>>
// ==============================================================
// MotorControl_Sim - UI: Pure SVG Wiring Workbench Renderer
// วาดแผงฝึกต่อสายขนาดใหญ่ (1180 x 580) พร้อมขั้วต่อสายคลิกได้ หลอดไฟสัญญาณ สายไฟเรืองแสง และมอเตอร์หมุนจริง
// ==============================================================

function findTerminal(lesson, termId) {
    for (var i = 0; i < lesson.terminals.length; i++) {
        if (lesson.terminals[i].id === termId) return lesson.terminals[i];
    }
    return null;
}

function getVerticalRiserChannels(lesson) {
    var bottomComps = (lesson.components || []).filter(function (c) {
        return c.y >= 300;
    }).slice().sort(function (a, b) {
        return a.x - b.x;
    });

    if (bottomComps.length === 0) return [24, 968];

    var channels = [];
    var first = bottomComps[0];
    if (first.x >= 44) {
        channels.push(first.x - 16);
    } else {
        channels.push(15);
    }

    for (var i = 0; i < bottomComps.length - 1; i++) {
        var rightEdge = bottomComps[i].x + bottomComps[i].w;
        var nextLeft = bottomComps[i + 1].x;
        if (nextLeft - rightEdge >= 14) {
            channels.push(Math.round((rightEdge + nextLeft) / 2));
        }
    }

    var last = bottomComps[bottomComps.length - 1];
    var lastRight = last.x + last.w;
    if (lastRight <= 952) {
        channels.push(lastRight + 16);
    } else {
        channels.push(975);
    }
    return channels;
}

function pickNearestRiserX(lesson, botX, targetX, idx) {
    var channels = getVerticalRiserChannels(lesson);
    var bestX = channels[0];
    var bestCost = Infinity;
    for (var i = 0; i < channels.length; i++) {
        var cx = channels[i];
        var cost = Math.abs(cx - botX) + 0.35 * Math.abs(cx - targetX);
        if (cost < bestCost) {
            bestCost = cost;
            bestX = cx;
        }
    }
    var laneShift = ((idx % 3) - 1) * 3;
    return bestX + laneShift;
}

// คำนวณจุดหักมุมของเส้นทางสายไฟ (single source of truth ใช้ร่วมกันทั้ง buildWirePath และการจัดวางป้ายเลขสาย)
function getWirePoints(a, b, idx, lesson) {
    var isTopA = a.y < 200;
    var isTopB = b.y < 200;
    var isBottomA = a.y > 420;
    var isBottomB = b.y > 420;

    // 1. สายแถวบนด้วยกัน (y=132 <-> y=132) -> ลงเข้าโซนบนของรางสายไฟกลาง (y=194..226)
    if (isTopA && isTopB) {
        var yTop = 194 + (idx % 5) * 8;
        return [{ x: a.x, y: a.y }, { x: a.x, y: yTop }, { x: b.x, y: yTop }, { x: b.x, y: b.y }];
    }

    // 2. สายขั้วบนของอุปกรณ์แถวล่างด้วยกัน (y=335 <-> y=335) -> ขึ้นเข้าโซนล่างของรางสายไฟกลาง (y=252..282)
    if (!isTopA && !isBottomA && !isTopB && !isBottomB) {
        var yMidLow = 252 + (idx % 5) * 7;
        return [{ x: a.x, y: a.y }, { x: a.x, y: yMidLow }, { x: b.x, y: yMidLow }, { x: b.x, y: b.y }];
    }

    // 3. สายแถวล่างสุดด้วยกัน (A1/A2 y=472 <-> y=472) -> ลงเข้าในรางสายไฟล่าง (y=516..544)
    if (isBottomA && isBottomB) {
        var yBot = 516 + (idx % 5) * 7;
        return [{ x: a.x, y: a.y }, { x: a.x, y: yBot }, { x: b.x, y: yBot }, { x: b.x, y: b.y }];
    }

    // 4. สายเชื่อมข้ามระดับผ่านรางสายไฟกลาง (y=216..272)
    var midY = 216 + (idx % 8) * 8;
    var yBotDuct = 516 + (idx % 5) * 7;

    if (isBottomA && !isBottomB) {
        var riserX1 = lesson ? pickNearestRiserX(lesson, a.x, b.x, idx) : (a.x < b.x ? 16 : 972);
        return [
            { x: a.x, y: a.y },
            { x: a.x, y: yBotDuct },
            { x: riserX1, y: yBotDuct },
            { x: riserX1, y: midY },
            { x: b.x, y: midY },
            { x: b.x, y: b.y }
        ];
    }

    if (isBottomB && !isBottomA) {
        var riserX2 = lesson ? pickNearestRiserX(lesson, b.x, a.x, idx) : (b.x < a.x ? 16 : 972);
        return [
            { x: a.x, y: a.y },
            { x: a.x, y: midY },
            { x: riserX2, y: midY },
            { x: riserX2, y: yBotDuct },
            { x: b.x, y: yBotDuct },
            { x: b.x, y: b.y }
        ];
    }

    return [{ x: a.x, y: a.y }, { x: a.x, y: midY }, { x: b.x, y: midY }, { x: b.x, y: b.y }];
}

// คำนวณเส้นทางสายไฟให้วิ่งอยู่ในรางเก็บสาย (Wire Duct Routing) ทั้งแนวนอนและแนวตั้ง โดยไม่พาดทับตัวอุปกรณ์
function buildWirePath(a, b, idx, lesson) {
    var pts = getWirePoints(a, b, idx, lesson);
    var d = 'M ' + pts[0].x + ' ' + pts[0].y;
    for (var i = 1; i < pts.length; i++) {
        d += ' L ' + pts[i].x + ' ' + pts[i].y;
    }
    return d;
}

function rectsOverlap(a, b, pad) {
    var p = pad || 0;
    return (a.x - p) < (b.x + b.w) && (a.x + a.w + p) > b.x &&
        (a.y - p) < (b.y + b.h) && (a.y + a.h + p) > b.y;
}

// สร้างตำแหน่งทางเลือกสำหรับป้ายเลขสายตามช่วงแนวนอน/แนวตั้งจริงของสาย และเลือกตำแหน่งที่ไม่ทับป้ายอื่นหรือขั้วต่อ
function placeWireLabel(pts, pillW, pillH, placedBoxes, terminalBoxes) {
    var candidates = [];
    var ratios = [0.5, 0.35, 0.65, 0.25, 0.75, 0.15, 0.85];
    var hSegs = [];
    var vSegs = [];

    for (var i = 0; i < pts.length - 1; i++) {
        var p1 = pts[i];
        var p2 = pts[i + 1];
        var dx = p2.x - p1.x;
        var dy = p2.y - p1.y;
        var len = Math.abs(dx) + Math.abs(dy);
        if (len < 16) continue;
        if (dy === 0) hSegs.push({ p1: p1, p2: p2, len: len });
        else if (dx === 0) vSegs.push({ p1: p1, p2: p2, len: len });
    }

    hSegs.sort(function (a, b) { return b.len - a.len; });
    vSegs.sort(function (a, b) { return b.len - a.len; });

    function pushSegmentCandidates(seg, offsets, isHoriz) {
        for (var r = 0; r < ratios.length; r++) {
            var t = ratios[r];
            if (seg.len < 50 && t !== 0.5) continue;
            var cx = Math.round(seg.p1.x + (seg.p2.x - seg.p1.x) * t);
            var cy = Math.round(seg.p1.y + (seg.p2.y - seg.p1.y) * t);
            for (var o = 0; o < offsets.length; o++) {
                var off = offsets[o];
                candidates.push({
                    x: isHoriz ? cx : cx + off,
                    y: isHoriz ? cy + off : cy,
                    penalty: (o === 0 ? 0 : 10) + (isHoriz ? 0 : 5) + r
                });
            }
        }
    }

    for (var hi = 0; hi < hSegs.length; hi++) pushSegmentCandidates(hSegs[hi], [0, -18, 18], true);
    for (var vi = 0; vi < vSegs.length; vi++) pushSegmentCandidates(vSegs[vi], [0, -24, 24], false);

    if (candidates.length === 0) {
        var mp = pts[Math.floor(pts.length / 2)];
        candidates.push({ x: mp.x, y: mp.y, penalty: 0 });
    }

    var best = null;
    var bestScore = Infinity;
    for (var ci = 0; ci < candidates.length; ci++) {
        var c = candidates[ci];
        var box = {
            x: Math.max(12, Math.min(978 - pillW, Math.round(c.x - pillW / 2))),
            y: Math.max(12, Math.min(560 - pillH, Math.round(c.y - pillH / 2))),
            w: pillW,
            h: pillH
        };
        var labelHits = 0;
        for (var pb = 0; pb < placedBoxes.length; pb++) {
            if (rectsOverlap(box, placedBoxes[pb], 2)) labelHits++;
        }
        var termHits = 0;
        for (var tb = 0; tb < terminalBoxes.length; tb++) {
            if (rectsOverlap(box, terminalBoxes[tb], 1)) termHits++;
        }
        var score = labelHits * 10000 + termHits * 500 + c.penalty;
        if (score < bestScore) {
            bestScore = score;
            best = { x: box.x + pillW / 2, y: box.y + pillH / 2, box: box };
            if (labelHits === 0 && termHits === 0 && c.penalty === 0) break;
        }
    }

    placedBoxes.push(best.box);
    return best;
}

function renderWorkbenchSvg(lesson, wires, sim, ui) {
    var parts = [];
    var isAssembly = Boolean(ui && ui.labMode === 'assembly');
    var placedMap = null;
    if (isAssembly) {
        placedMap = {};
        var normalizedIds = normalizePlacedComponentIds(lesson, (ui && ui.placedComponentIds) || []);
        for (var p = 0; p < normalizedIds.length; p++) {
            placedMap[normalizedIds[p]] = true;
        }
    }
    function isCompPlaced(compId) {
        return !isAssembly || Boolean(placedMap && placedMap[compId]);
    }

    var selectedTerm = ui && ui.selectedTerminal ? ui.selectedTerminal : null;
    var selectedWireIdx = (ui && typeof ui.selectedWireIndex === 'number' && wires && wires[ui.selectedWireIndex])
        ? ui.selectedWireIndex
        : null;
    var wireFocus = (ui && ui.wireFocus && ui.wireFocus.from && ui.wireFocus.to) ? ui.wireFocus : null;
    var focusIsDirect = Boolean(
        wireFocus && wireFocus.status === 'direct' &&
        typeof wireFocus.wireIndex === 'number' && wireFocus.wireIndex >= 0 &&
        wires && wires[wireFocus.wireIndex]
    );
    // เน้นสายที่โฟกัสเฉพาะตอนปิดไฟและไม่ใช้มิเตอร์ กรณีอื่นใช้วงไกด์ เพื่อไม่ให้บังทิศทางกระแส
    var focusTraceAllowed = !sim.powerOn && !(ui && ui.meterActive) && selectedWireIdx === null;
    var focusDirectWireIdx = (focusIsDirect && focusTraceAllowed) ? wireFocus.wireIndex : null;
    var effectiveTracedIdx = selectedWireIdx !== null ? selectedWireIdx : focusDirectWireIdx;
    var tracedWire = effectiveTracedIdx !== null ? wires[effectiveTracedIdx] : null;
    var showFlow = Boolean(ui && ui.showCurrentFlow && sim.powerOn && !sim.shortCircuit);
    var flow = showFlow ? (ui.currentFlow || null) : null;
    var showNetNumbers = Boolean(ui && ui.showNetNumbers && ui.netMap);
    var netMap = showNetNumbers ? ui.netMap : null;
    var netLabelParts = [];
    var guideHighlightComps = (ui && ui.guideHighlightComps) ? ui.guideHighlightComps : null;
    var guideHighlightTerms = (ui && ui.guideHighlightTerms) ? ui.guideHighlightTerms : null;
    var meterActive = Boolean(ui && ui.meterActive);
    var meterRedTerm = meterActive && ui.meterRedTerm ? ui.meterRedTerm : null;
    var meterBlackTerm = meterActive && ui.meterBlackTerm ? ui.meterBlackTerm : null;
    var focusDimActive = Boolean(
        wireFocus && wireFocus.revealed &&
        (wireFocus.status === 'pending' || wireFocus.status === 'direct') &&
        !sim.powerOn && !meterActive && selectedWireIdx === null
    );
    var focusKeepComps = null;
    var focusKeepTerms = null;
    var focusGuideTerms = null;
    if (wireFocus) {
        focusGuideTerms = {};
        focusGuideTerms[wireFocus.from] = true;
        if (wireFocus.revealed) focusGuideTerms[wireFocus.to] = true;
        if (focusDimActive) {
            focusKeepComps = {};
            focusKeepTerms = {};
            focusKeepTerms[wireFocus.from] = true;
            focusKeepTerms[wireFocus.to] = true;
            var fta = findTerminal(lesson, wireFocus.from);
            var ftb = findTerminal(lesson, wireFocus.to);
            if (fta && fta.comp) focusKeepComps[fta.comp] = true;
            if (ftb && ftb.comp) focusKeepComps[ftb.comp] = true;
            if (selectedTerm) {
                focusKeepTerms[selectedTerm] = true;
                var fts = findTerminal(lesson, selectedTerm);
                if (fts && fts.comp) focusKeepComps[fts.comp] = true;
            }
        }
    }
    var placedLabelBoxes = [];
    var terminalAvoidBoxes = showNetNumbers
        ? (lesson.terminals || []).filter(function (t) { return isCompPlaced(t.comp); }).map(function (t) {
            return { x: t.x - 16, y: t.y - 26, w: 32, h: 42 };
        })
        : [];
    var flowDelayStyle = (ui && ui.flowAnimDelay) ? (' style="animation-delay:' + escapeHtml(ui.flowAnimDelay) + '"') : '';
    var contactFlowMap = {};
    var waitingTermMap = {};
    if (flow) {
        (flow.contactFlows || []).forEach(function (cf) { contactFlowMap[cf.id] = cf; });
        (flow.waitingNodes || []).forEach(function (wn) { waitingTermMap[wn.termId] = true; });
    }

    // สัญลักษณ์หัวลูกศรนิ่ง (ใช้เมื่อผู้ใช้เปิด prefers-reduced-motion หรือช่วยชี้ทิศ L -> โหลด)
    if (showFlow) {
        parts.push('<defs><marker id="wbFlowArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto">' +
            '<path d="M 1 1 L 9 5 L 1 9 z" class="wb-flow-arrow-head"/></marker></defs>');
    }

    // พื้นหลังแผงและรางสายไฟ (DIN Rail + Wire Duct แนวนอนและแนวตั้ง)
    parts.push('<rect x="8" y="8" width="1164" height="564" rx="12" class="wb-board" data-clear-selection="1"/>');
    var riserChannels = getVerticalRiserChannels(lesson);
    riserChannels.forEach(function (rx) {
        var ductW = (rx <= 18 || rx >= 970) ? 10 : 14;
        parts.push('<rect x="' + (rx - ductW / 2) + '" y="285" width="' + ductW + '" height="227" class="wb-duct" data-clear-selection="1"/>');
    });
    parts.push('<rect x="18" y="185" width="958" height="104" rx="6" class="wb-duct" data-clear-selection="1"/>');
    parts.push('<text x="32" y="205" class="wb-duct-label">รางเดินสายไฟควบคุม (Control Wire Duct) — คลิกขั้วต้นทาง → ปลายทางเพื่อต่อสาย · คลิกที่เส้นสายเพื่อไล่ดูต้นทาง–ปลายทาง</text>');
    parts.push('<rect x="18" y="508" width="958" height="52" rx="6" class="wb-duct" data-clear-selection="1"/>');
    parts.push('<text x="32" y="553" class="wb-duct-label">รางสายนิวทรัลและคอยล์ (Coil &amp; Neutral Duct)</text>');

    // วาดกรอบอุปกรณ์ (Components) หรือช่องว่าง (Ghost Slots) ในโหมดจัดแผงเอง
    lesson.components.forEach(function (c) {
        if (!isCompPlaced(c.id)) {
            var scx = c.x + c.w / 2;
            var scy = c.y + c.h / 2;
            var slotHint = c.w >= 130 ? 'ลากหรือคลิกวางอุปกรณ์' : 'ช่องว่าง';
            parts.push('<g class="wb-slot-empty" data-drop-slot="' + escapeHtml(c.id) + '" role="button" tabindex="0" aria-label="ช่องว่าง ' + escapeHtml(c.id) + ' (' + escapeHtml(c.label) + ')">' +
                '<rect x="' + c.x + '" y="' + c.y + '" width="' + c.w + '" height="' + c.h + '" rx="8" class="wb-slot-rect"/>' +
                '<text x="' + scx + '" y="' + (scy - 4) + '" text-anchor="middle" class="wb-slot-id">' + escapeHtml(c.id) + '</text>' +
                '<text x="' + scx + '" y="' + (scy + 14) + '" text-anchor="middle" class="wb-slot-hint">' + escapeHtml(slotHint) + '</text>' +
                '</g>');
            return;
        }

        if (c.kind === 'lamp') {
            var isLampOn = Boolean(sim.lamps && sim.lamps[c.id]);
            var lampColor = c.lampColor || 'green';
            var isLampGuided = Boolean(guideHighlightComps && guideHighlightComps[c.id]);
            var isLampDimmed = Boolean(focusDimActive && (!focusKeepComps || !focusKeepComps[c.id]));
            var lampDimCls = isLampDimmed ? ' is-focus-dimmed' : '';
            var lampBoxCls = 'wb-comp wb-lamp-box' + (isLampOn ? (' is-lamp-' + lampColor) : '') + (isLampGuided ? ' is-guide-highlight' : '') + lampDimCls;
            var cx = c.x + c.w / 2;
            var cy = c.y + 62;

            parts.push('<rect data-comp-id="' + escapeHtml(c.id) + '" x="' + c.x + '" y="' + c.y + '" width="' + c.w + '" height="' + c.h + '" rx="8" class="' + lampBoxCls + '"/>');
            parts.push('<text x="' + cx + '" y="' + (c.y + 20) + '" text-anchor="middle" class="wb-comp-title' + lampDimCls + '">' + escapeHtml(c.label) + '</text>');
            parts.push('<text x="' + cx + '" y="' + (c.y + 34) + '" text-anchor="middle" class="wb-comp-sub' + lampDimCls + '">' + escapeHtml(c.sub) + '</text>');
            if (isLampOn) {
                parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="20" class="wb-lamp-glow color-' + lampColor + lampDimCls + '"/>');
            }
            parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="16" class="wb-lamp-bezel' + lampDimCls + '"/>');
            parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="13" class="wb-lamp-lens color-' + lampColor + (isLampOn ? ' is-on' : '') + lampDimCls + '"/>');
            parts.push('<circle cx="' + (cx - 4) + '" cy="' + (cy - 4) + '" r="3.2" class="wb-lamp-spec' + lampDimCls + '"/>');
            parts.push('<text x="' + cx + '" y="' + (cy + 3.5) + '" text-anchor="middle" class="wb-lamp-state' + (isLampOn ? ' is-on' : '') + lampDimCls + '">' + (isLampOn ? 'ON' : 'OFF') + '</text>');
            return;
        }

        var isRelay = c.kind === 'relay';
        var isCoilOn = isRelay
            ? Boolean(c.sensorKey ? (sim.powerOn && ui && ui[c.sensorKey]) : (sim.coils && sim.coils[c.id]))
            : Boolean(sim.coils && sim.coils[c.id]);
        var isTrip = (c.id === 'F2' && ui.overloadTripped) ||
            (c.id === 'F3' && ui.overload2Tripped) ||
            (c.id === 'LS1' && ui.ls1Tripped) ||
            (c.id === 'LS2' && ui.ls2Tripped) ||
            (c.id === 'PS' && ui.pressureFull);
        var isCompDimmed = Boolean(focusDimActive && (!focusKeepComps || !focusKeepComps[c.id]));
        var compDimCls = isCompDimmed ? ' is-focus-dimmed' : '';
        var boxCls = 'wb-comp';
        if (isTrip) boxCls += ' is-trip';
        else if (isCoilOn) boxCls += (c.id === 'K3' || c.id === 'T1' || isRelay) ? ' is-amber' : ' is-green';
        if (guideHighlightComps && guideHighlightComps[c.id]) boxCls += ' is-guide-highlight';
        if (isCompDimmed) boxCls += ' is-focus-dimmed';

        var isBottomComp = c.kind === 'contactor' || c.kind === 'timer' || isRelay;
        var titleY = isBottomComp ? (c.y + 82) : (c.y + 24);
        var subY = isBottomComp ? (c.y + 99) : (c.y + 40);
        var subText = c.sub;
        if (c.kind === 'selector') {
            var modeNow = (ui && ui.selectorMode) ? ui.selectorMode : 'OFF';
            subText = c.sub + ' · [' + modeNow + ']';
        } else if (c.id === 'LS1') {
            subText = ui.ls1Tripped ? 'ชนสุดทาง! (เปิด)' : 'NC 1-2 ปกติ';
        } else if (c.id === 'LS2') {
            subText = ui.ls2Tripped ? 'ชนสุดทาง! (เปิด)' : 'NC 1-2 ปกติ';
        } else if (c.id === 'PS') {
            subText = ui.pressureFull ? 'แรงดันเต็ม (ตัด)' : 'ลมต่ำ (ต่อ NC)';
        }

        parts.push('<rect data-comp-id="' + escapeHtml(c.id) + '" x="' + c.x + '" y="' + c.y + '" width="' + c.w + '" height="' + c.h + '" rx="8" class="' + boxCls + '"/>');
        parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + titleY + '" text-anchor="middle" class="wb-comp-title' + compDimCls + '">' + escapeHtml(c.label) + '</text>');
        parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + subY + '" text-anchor="middle" class="wb-comp-sub' + compDimCls + '">' + escapeHtml(subText) + '</text>');

        // ป้ายสถานะคอยล์ตรงกลาง Contactor / Relay / Timer
        if (isBottomComp) {
            var pillText = isCoilOn ? 'ENERGIZED (ON)' : 'DE-ENERGIZED (OFF)';
            var pillCls = isCoilOn ? ((c.id === 'K3' || c.id === 'T1' || isRelay) ? 'wb-pill-amber' : 'wb-pill-green') : 'wb-pill-off';
            parts.push('<rect x="' + (c.x + 16) + '" y="' + (c.y + 110) + '" width="' + (c.w - 32) + '" height="26" rx="6" class="' + pillCls + compDimCls + '"/>');
            parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + (c.y + 127) + '" text-anchor="middle" class="wb-pill-text' + compDimCls + '">' + pillText + '</text>');
            if (isRelay && c.sensorKey) {
                parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + (c.y + 162) + '" text-anchor="middle" class="wb-comp-sub' + compDimCls + '">คอยล์ 24VAC (ต่อผ่านหม้อแปลงแล้ว)</text>');
            }
        }
    });

    // วาดสัญลักษณ์หน้าสัมผัสภายในของอุปกรณ์ (Internal Contacts พร้อมขาตั้งและจุดสัมผัสชัดเจน)
    lesson.contacts.forEach(function (ct) {
        var t1 = findTerminal(lesson, ct.from);
        var t2 = findTerminal(lesson, ct.to);
        if (!t1 || !t2) return;
        if (!isCompPlaced(t1.comp) || !isCompPlaced(t2.comp)) return;
        var leftT = t1.x <= t2.x ? t1 : t2;
        var rightT = t1.x <= t2.x ? t2 : t1;
        var closed = isContactClosed(ct, {
            overloadTripped: ui.overloadTripped,
            overload2Tripped: ui.overload2Tripped,
            stopPressed: ui.stopPressed,
            stop2Pressed: ui.stop2Pressed,
            startPressed: ui.startPressed,
            start2Pressed: ui.start2Pressed,
            revPressed: ui.revPressed,
            jogPressed: ui.jogPressed,
            selectorMode: ui.selectorMode,
            ls1Tripped: ui.ls1Tripped,
            ls2Tripped: ui.ls2Tripped,
            pressureFull: ui.pressureFull,
            flowActive: ui.flowActive,
            tankLow: ui.tankLow,
            t1TimedOut: ui.t1TimedOut,
            t2TimedOut: ui.t2TimedOut
        }, sim.coils || {});
        var isTop = leftT.y < 200;
        var stemY = isTop ? (leftT.y - 22) : (leftT.y + 8);
        var cy = isTop ? (leftT.y - 33) : (leftT.y + 22);
        var x1 = leftT.x + 7;
        var x2 = rightT.x - 7;
        var lineCls = 'wb-contact' + (closed ? ' is-closed' : ' is-open');
        var isNcType = ct.type.indexOf('_nc') !== -1;
        var isContactDimmed = Boolean(focusDimActive && (!focusKeepComps || (!focusKeepComps[t1.comp] && !focusKeepComps[t2.comp])));
        var ctDimCls = isContactDimmed ? ' is-focus-dimmed' : '';

        // ขาตั้งเชื่อมจากขั้วต่อแต่ละฝั่งไปยังชุดหน้าสัมผัส
        parts.push('<line x1="' + leftT.x + '" y1="' + stemY + '" x2="' + leftT.x + '" y2="' + cy + '" class="wb-contact-stem' + ctDimCls + '"/>');
        parts.push('<line x1="' + rightT.x + '" y1="' + stemY + '" x2="' + rightT.x + '" y2="' + cy + '" class="wb-contact-stem' + ctDimCls + '"/>');
        parts.push('<circle cx="' + x1 + '" cy="' + cy + '" r="2.2" class="wb-contact-dot' + ctDimCls + '"/>');
        parts.push('<circle cx="' + x2 + '" cy="' + cy + '" r="2.2" class="wb-contact-dot' + ctDimCls + '"/>');

        if (closed) {
            // ถ้าเป็นคอนแทค NC ที่ปิดอยู่ วาดขีดตั้งเล็กๆ ด้านขวาให้รู้ว่าเป็นหน้าสัมผัส NC
            if (isNcType) {
                parts.push('<line x1="' + x2 + '" y1="' + (cy - 5) + '" x2="' + x2 + '" y2="' + (cy + 5) + '" class="wb-contact-stem' + ctDimCls + '"/>');
            }
            parts.push('<line x1="' + x1 + '" y1="' + cy + '" x2="' + x2 + '" y2="' + cy + '" class="' + lineCls + ctDimCls + '"/>');
            var cf = contactFlowMap[ct.id];
            if (showFlow && cf && cf.active) {
                var fromLeft = cf.from === leftT.id;
                var fx1 = fromLeft ? leftT.x : rightT.x;
                var fx2 = fromLeft ? rightT.x : leftT.x;
                var cFlowD = 'M ' + fx1 + ' ' + stemY + ' L ' + fx1 + ' ' + cy + ' L ' + fx2 + ' ' + cy + ' L ' + fx2 + ' ' + stemY;
                parts.push('<path d="' + cFlowD + '" class="wb-contact-flow"' + flowDelayStyle + '/>');
            }
        } else {
            parts.push('<line x1="' + x1 + '" y1="' + cy + '" x2="' + (x2 - 3) + '" y2="' + (cy - 10) + '" class="' + lineCls + ctDimCls + '"/>');
        }
    });

    // วาดสายไฟที่นักเรียนต่อไว้ทั้งหมด (วาดสายที่กำลังไล่ไว้บนสุดเพื่อให้เห็นเส้นทางชัดเจน)
    var wireEntries = (wires || []).map(function (w, idx) {
        return { wire: w, idx: idx };
    });
    if (effectiveTracedIdx !== null) {
        wireEntries.sort(function (a, b) {
            if (a.idx === effectiveTracedIdx) return 1;
            if (b.idx === effectiveTracedIdx) return -1;
            return a.idx - b.idx;
        });
    }

    wireEntries.forEach(function (entry) {
        var w = entry.wire;
        var idx = entry.idx;
        var a = findTerminal(lesson, w.from);
        var b = findTerminal(lesson, w.to);
        if (!a || !b) return;
        if (!isCompPlaced(a.comp) || !isCompPlaced(b.comp)) return;
        var d = buildWirePath(a, b, idx, lesson);
        var isTraced = effectiveTracedIdx === idx;
        var isDimmed = selectedWireIdx !== null && !isTraced;
        var isFocusWireDimmed = Boolean(focusDimActive && !isTraced);
        var isLive = Boolean(sim.powerOn && (sim.liveNodes[w.from] || sim.liveNodes[w.to]));
        var isNeutral = Boolean(
            (sim.powerOn && !isLive && (sim.neutralNodes[w.from] || sim.neutralNodes[w.to])) ||
            (sim.powerOn && !isLive && w.color === 'neutral')
        );
        var isHiddenOnRun = Boolean(sim.powerOn && !isLive && !isNeutral && !isTraced);
        var wf = (flow && flow.wireFlows && flow.wireFlows[idx]) ? flow.wireFlows[idx] : null;
        var hasFlow = Boolean(showFlow && wf && wf.active && !isTraced);
        var cls = 'wb-wire';
        if (sim.shortCircuit && isLive) cls += ' is-short';
        else if (isLive) cls += ' is-live';
        else if (isNeutral) cls += ' is-neutral';
        else if (w.color === 'neutral') cls += ' color-neutral';
        else cls += ' color-live';
        if (isTraced) cls += ' is-traced';
        if (isDimmed) cls += ' is-dimmed';
        if (isHiddenOnRun) cls += showFlow ? ' is-dimmed-run' : ' is-inactive-run';

        var flowOverlay = '';
        if (hasFlow) {
            var flowD = wf.direction === -1 ? buildWirePath(b, a, idx, lesson) : d;
            flowOverlay = '<path d="' + flowD + '" class="wb-wire-flow" marker-mid="url(#wbFlowArrow)"' + flowDelayStyle + '/>';
        }

        // เส้นคลิกกว้าง (hit area) + เส้นแสงรอง (เมื่อเลือกไล่สาย) + เส้นสายไฟจริง + แอนิเมชันทิศทางกระแส
        parts.push('<g class="wb-wire-group' + (isTraced ? ' is-traced' : '') + (isFocusWireDimmed ? ' is-focus-dimmed' : '') + (isHiddenOnRun ? (showFlow ? ' is-dimmed-run' : ' is-inactive-run') : '') + '" data-select-wire="' + idx + '">' +
            '<path d="' + d + '" class="wb-wire-hit"/>' +
            (isTraced ? '<path d="' + d + '" class="wb-wire-halo"/>' : '') +
            '<path d="' + d + '" class="' + cls + '"/>' +
            flowOverlay +
            '<title>คลิกเพื่อไล่สาย ' + escapeHtml(w.from) + ' ↔ ' + escapeHtml(w.to) + '</title>' +
            '</g>');

        if (showNetNumbers) {
            var netNum = getWireNetNumber(w, netMap);
            var isUnknownNet = netNum === '?';
            var pillW = Math.max(20, String(netNum).length * 8 + 10);
            var pillH = 16;
            var lpos = placeWireLabel(getWirePoints(a, b, idx, lesson), pillW, pillH, placedLabelBoxes, terminalAvoidBoxes);
            var labelCls = 'wb-net-label' + (isTraced ? ' is-traced' : '') + (isDimmed ? ' is-dimmed' : '') + (isFocusWireDimmed ? ' is-focus-dimmed' : '') + (isHiddenOnRun ? (showFlow ? ' is-dimmed-run' : ' is-inactive-run') : '');
            var badgeCls = 'wb-net-badge' + (isUnknownNet ? ' is-unknown' : '') + (isTraced ? ' is-traced' : '');
            netLabelParts.push(
                '<g class="' + labelCls + '" data-select-wire="' + idx + '" data-net-wire="' + idx + '" data-net-num="' + escapeHtml(netNum) + '">' +
                    '<rect x="' + (lpos.x - pillW / 2) + '" y="' + (lpos.y - pillH / 2) + '" width="' + pillW + '" height="' + pillH + '" rx="8" class="' + badgeCls + '"/>' +
                    '<text x="' + lpos.x + '" y="' + (lpos.y + 3.5) + '" text-anchor="middle" class="wb-net-text' + (isUnknownNet ? ' is-unknown' : '') + '" pointer-events="none">' + escapeHtml(netNum) + '</text>' +
                    '<title>สาย #' + escapeHtml(String(idx + 1)) + ' (' + escapeHtml(netNum) + '): ' + escapeHtml(w.from) + ' ↔ ' + escapeHtml(w.to) + '</title>' +
                '</g>'
            );
        }
    });

    if (showNetNumbers && netLabelParts.length > 0) {
        parts.push('<g class="wb-net-labels">' + netLabelParts.join('') + '</g>');
    }

    // วาดขั้วต่อสายไฟ (Terminals) ให้คลิกง่าย
    lesson.terminals.forEach(function (t) {
        if (!isCompPlaced(t.comp)) return;
        var isSelected = selectedTerm === t.id;
        var isTraceEnd = Boolean(tracedWire && (tracedWire.from === t.id || tracedWire.to === t.id));
        var isLive = Boolean(sim.powerOn && sim.liveNodes[t.id]);
        var isNeutral = Boolean(sim.powerOn && !isLive && sim.neutralNodes[t.id]);
        var pinCls = 'wb-pin';
        if (isSelected) pinCls += ' is-selected';
        else if (isTraceEnd) pinCls += ' is-traced';
        else if (isLive) pinCls += ' is-live';
        else if (isNeutral) pinCls += ' is-neutral';
        else if (t.role === 'live') pinCls += ' role-live';
        else if (t.role === 'neutral') pinCls += ' role-neutral';

        var isWaiting = Boolean(showFlow && waitingTermMap[t.id]);
        var isGuideTerm = Boolean(
            (guideHighlightTerms && guideHighlightTerms[t.id]) ||
            (focusGuideTerms && focusGuideTerms[t.id] && !isTraceEnd)
        );
        var isTermDimmed = Boolean(focusDimActive && (!focusKeepTerms || !focusKeepTerms[t.id]));
        var isMeterRed = meterActive && meterRedTerm === t.id;
        var isMeterBlack = meterActive && meterBlackTerm === t.id;
        var hasMeterOnTerm = isMeterRed || isMeterBlack;
        var meterRingHtml = isMeterRed
            ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="9" class="wb-pin-meter-ring is-red" pointer-events="none"/>' +
              '<g class="wb-meter-tag is-red" pointer-events="none">' +
                  '<rect x="' + (t.x + 8) + '" y="' + (t.y - 10) + '" width="13" height="13" rx="3" class="wb-meter-tag-bg"/>' +
                  '<text x="' + (t.x + 14.5) + '" y="' + (t.y + 0.2) + '" text-anchor="middle" class="wb-meter-tag-text">R</text>' +
              '</g>'
            : (isMeterBlack
                ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="9" class="wb-pin-meter-ring is-black" pointer-events="none"/>' +
                  '<g class="wb-meter-tag is-black" pointer-events="none">' +
                      '<rect x="' + (t.x + 8) + '" y="' + (t.y - 10) + '" width="13" height="13" rx="3" class="wb-meter-tag-bg"/>' +
                      '<text x="' + (t.x + 14.5) + '" y="' + (t.y + 0.2) + '" text-anchor="middle" class="wb-meter-tag-text">B</text>' +
                  '</g>'
                : '');
        var labelY = t.y - 13;
        parts.push('<g class="wb-term' + (isTermDimmed ? ' is-focus-dimmed' : '') + '" data-term="' + escapeHtml(t.id) + '" role="button" tabindex="0" aria-label="ขั้วต่อ ' + escapeHtml(t.id) + (isMeterRed ? ' (สายแดง R)' : (isMeterBlack ? ' (สายดำ B)' : '')) + '">' +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="15" class="wb-pin-hit"/>' +
            (isGuideTerm && !hasMeterOnTerm ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="9" class="wb-pin-guide-ring" pointer-events="none"/>' : '') +
            (isWaiting ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="12" class="wb-pin-wait-ring"' + flowDelayStyle + '/>' : '') +
            (isSelected ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="13" class="wb-pin-ring"/>' : '') +
            (isTraceEnd ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="14" class="wb-pin-trace-ring"/>' : '') +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="7" class="' + pinCls + '"/>' +
            meterRingHtml +
            '<text x="' + t.x + '" y="' + labelY + '" text-anchor="middle" class="wb-term-label' + (isTraceEnd ? ' is-traced' : '') + '">' + escapeHtml(t.label) + '</text>' +
            (isWaiting ? '<title>ไฟรออยู่ที่ขั้วนี้ (ติดหน้าสัมผัสเปิด)</title>' : '') +
            '</g>');
    });

    // วาดมอเตอร์ 3 เฟสสดๆ ด้านขวาของแผง (x=992..1164)
    var mx = 1078;
    var my = 290;
    var motorCls = 'wb-motor-ring';
    var rotorCls = 'wb-rotor';
    var motorStatus = 'STOPPED';
    var motorSub = 'มอเตอร์หยุดนิ่ง';

    if (sim.motorMode === 'POWER_OFF') {
        motorStatus = 'POWER OFF';
        motorSub = 'เบรกเกอร์ปิด (โหมดต่อสาย)';
    } else if (sim.motorMode === 'SHORT_CIRCUIT') {
        motorCls += ' is-danger';
        motorStatus = 'SHORT CIRCUIT!';
        motorSub = 'ลัดวงจร L ชน N!';
    } else if (sim.motorMode === 'PHASE_SHORT') {
        motorCls += ' is-danger';
        motorStatus = 'PHASE SHORT!';
        motorSub = 'ลัดวงจรเฟส (ขาด Interlock)';
    } else if (sim.motorMode === 'OVERLOAD') {
        motorCls += ' is-danger';
        motorStatus = 'OVERLOAD TRIP';
        motorSub = 'F2 ตัดวงจรป้องกันมอเตอร์';
    } else if (sim.motorMode === 'DRY_RUN_ALARM') {
        motorCls += ' is-danger';
        motorStatus = 'DRY-RUN ALARM!';
        motorSub = 'น้ำแห้งเกินเวลา — T1 ตัดปั๊มแล้ว';
    } else if (sim.motorMode === 'PUMP_RUN') {
        motorCls += ' is-green';
        rotorCls += ' spin-fast';
        motorStatus = 'PUMP RUNNING';
        motorSub = (ui && ui.selectorMode === 'AUTO') ? 'สูบน้ำอัตโนมัติ (AUTO)' : 'สูบน้ำด้วยมือ (MAN)';
    } else if (sim.motorMode === 'COMP_RUN') {
        motorCls += ' is-green';
        rotorCls += ' spin-fast';
        motorStatus = 'COMPRESSOR RUN';
        motorSub = (ui && ui.selectorMode === 'AUTO') ? 'อัดลมอัตโนมัติ (AUTO · ลมต่ำ)' : 'อัดลมด้วยมือ (MAN)';
    } else if (sim.motorMode === 'STAR') {
        motorCls += ' is-amber';
        rotorCls += ' spin-slow';
        motorStatus = 'STAR (Y) START';
        motorSub = 'สตาร์ทลดกระแส 1/3';
    } else if (sim.motorMode === 'JOG') {
        motorCls += ' is-amber';
        rotorCls += ' spin-slow';
        motorStatus = 'JOGGING';
        motorSub = 'หมุนชั่วคราว (ปล่อยหยุด)';
    } else if (sim.motorMode === 'SEQ_M1') {
        motorCls += ' is-amber';
        rotorCls += ' spin-slow';
        motorStatus = 'M1 RUN · WAIT M2';
        motorSub = 'สายพาน 1 เดิน · รอ Timer T1';
    } else if (sim.motorMode === 'SEQ_BOTH') {
        motorCls += ' is-green';
        rotorCls += ' spin-fast';
        motorStatus = 'M1 + M2 RUNNING';
        motorSub = 'สายพานทั้ง 2 ตัวทำงานครบ';
    } else if (sim.motorMode === 'SEQ_STOP_WAIT') {
        motorCls += ' is-amber';
        rotorCls += ' spin-slow';
        motorStatus = 'M2 STOP · M1 WAIT';
        motorSub = 'กำลังรอ Timer T1 เพื่อหยุด M1';
    } else if (sim.motorMode === 'SEQ_M2_ONLY') {
        motorCls += ' is-amber';
        rotorCls += ' spin-slow';
        motorStatus = 'M2 ONLY';
        motorSub = 'M2 ทำงาน · M1 ยังไม่เริ่ม';
    } else if (sim.motorMode === 'PUMP1_RUN') {
        motorCls += ' is-green';
        rotorCls += ' spin-fast';
        motorStatus = 'PUMP 1 RUNNING';
        motorSub = ui && ui.overload2Tripped ? 'สำรองแทน P2 (F3 ทริป!)' : 'ปั๊มน้ำตัวที่ 1 กำลังสูบ';
    } else if (sim.motorMode === 'PUMP2_RUN') {
        motorCls += ' is-cyan';
        rotorCls += ' spin-fast';
        motorStatus = 'PUMP 2 RUNNING';
        motorSub = ui && ui.overloadTripped ? 'สำรองแทน P1 (F2 ทริป!)' : 'ปั๊มน้ำตัวที่ 2 กำลังสูบ';
    } else if (sim.motorMode === 'BRAKING') {
        motorCls += ' is-amber';
        rotorCls += ' spin-rev';
        motorStatus = 'BRAKING (K2)';
        motorSub = 'กำลังเบรกมอเตอร์ · รอ Timer T1 ตัด';
    } else if (sim.motorMode === 'DELTA' || sim.motorMode === 'RUN') {
        motorCls += ' is-green';
        rotorCls += ' spin-fast';
        motorStatus = sim.motorMode === 'DELTA' ? 'DELTA (Δ) RUN' : 'RUNNING (DOL)';
        motorSub = 'เดินเครื่องเต็มพิกัด';
    } else if (sim.motorMode === 'FWD') {
        motorCls += ' is-green';
        rotorCls += ' spin-fast';
        motorStatus = 'FORWARD (CW)';
        motorSub = 'หมุนเดินหน้าตามเข็ม';
    } else if (sim.motorMode === 'REV') {
        motorCls += ' is-cyan';
        rotorCls += ' spin-rev';
        motorStatus = 'REVERSE (CCW)';
        motorSub = 'หมุนถอยหลังทวนเข็ม';
    } else if (sim.motorMode === 'NO_WINDING') {
        motorCls += ' is-amber';
        motorStatus = 'K1 ONLY';
        motorSub = 'ยังไม่มี K3/K2 ปิดปลายขดลวด';
    }

    var motorTitle = lesson.motorTitle || 'มอเตอร์ 3 เฟส';
    var motorSubTitle = lesson.motorSub || '3-Phase Induction Motor';
    parts.push('<rect x="992" y="30" width="172" height="530" rx="10" class="wb-motor-panel"/>');
    parts.push('<text x="' + mx + '" y="62" text-anchor="middle" class="wb-comp-title">' + escapeHtml(motorTitle) + '</text>');
    parts.push('<text x="' + mx + '" y="82" text-anchor="middle" class="wb-comp-sub">' + escapeHtml(motorSubTitle) + '</text>');
    parts.push('<circle cx="' + mx + '" cy="' + my + '" r="60" class="' + motorCls + '"/>');
    parts.push('<g class="' + rotorCls + '">' +
        '<circle cx="' + mx + '" cy="' + my + '" r="44" class="wb-rotor-dashed"/>' +
        '<line x1="' + mx + '" y1="' + (my - 44) + '" x2="' + mx + '" y2="' + (my - 26) + '" class="wb-rotor-mark"/>' +
        '</g>');
    parts.push('<text x="' + mx + '" y="' + (my + 6) + '" text-anchor="middle" class="wb-motor-m">M 3~</text>');
    parts.push('<text x="' + mx + '" y="' + (my + 92) + '" text-anchor="middle" class="wb-motor-status">' + escapeHtml(motorStatus) + '</text>');
    parts.push('<text x="' + mx + '" y="' + (my + 114) + '" text-anchor="middle" class="wb-comp-sub">' + escapeHtml(motorSub) + '</text>');

    return '<svg class="workbench-svg" viewBox="0 0 1180 580" aria-label="แผงฝึกต่อสายวงจรควบคุมมอเตอร์">' + parts.join('') + '</svg>';
}

// <<< src/ui/workbench_svg.js <<<

// >>> src/ui/cabinet_svg.js >>>
// ==============================================================
// MotorControl_Sim - UI: Realistic 2-Side Control Cabinet Renderer (Phase 1)
// แสดงตู้คอนโทรลเสมือนจริง 2 ฝั่ง: แผ่นเพลตด้านในตู้ (DIN Rail 3 แถว) + ด้านหลังฝาตู้
// ใช้รหัสขั้วต่อและตัวจำลองวงจรชุดเดียวกับแผงมาตรฐาน 100%
// ==============================================================

function roundedPolylinePath(pts, radius) {
    if (!pts || pts.length === 0) return '';
    if (pts.length === 1) return 'M ' + pts[0].x + ' ' + pts[0].y;
    var rMax = typeof radius === 'number' ? radius : 9;
    // กรองจุดซ้ำติดกัน
    var clean = [pts[0]];
    for (var i = 1; i < pts.length; i++) {
        var prev = clean[clean.length - 1];
        if (Math.abs(pts[i].x - prev.x) > 0.5 || Math.abs(pts[i].y - prev.y) > 0.5) {
            clean.push(pts[i]);
        }
    }
    if (clean.length < 2) return 'M ' + clean[0].x + ' ' + clean[0].y;
    if (clean.length === 2) {
        return 'M ' + clean[0].x + ' ' + clean[0].y + ' L ' + clean[1].x + ' ' + clean[1].y;
    }

    var d = ['M ' + clean[0].x + ' ' + clean[0].y];
    for (var j = 1; j < clean.length - 1; j++) {
        var p0 = clean[j - 1];
        var p1 = clean[j];
        var p2 = clean[j + 1];
        var dx1 = p1.x - p0.x;
        var dy1 = p1.y - p0.y;
        var dx2 = p2.x - p1.x;
        var dy2 = p2.y - p1.y;
        var len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
        var len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
        if (len1 < 1 || len2 < 1) {
            d.push('L ' + p1.x + ' ' + p1.y);
            continue;
        }
        var r = Math.min(rMax, len1 * 0.45, len2 * 0.45);
        var ax = Math.round((p1.x - (dx1 / len1) * r) * 10) / 10;
        var ay = Math.round((p1.y - (dy1 / len1) * r) * 10) / 10;
        var bx = Math.round((p1.x + (dx2 / len2) * r) * 10) / 10;
        var by = Math.round((p1.y + (dy2 / len2) * r) * 10) / 10;
        d.push('L ' + ax + ' ' + ay);
        d.push('Q ' + p1.x + ' ' + p1.y + ' ' + bx + ' ' + by);
    }
    var last = clean[clean.length - 1];
    d.push('L ' + last.x + ' ' + last.y);
    return d.join(' ');
}

function buildCabinetLayout(lesson) {
    var comps = [];
    var terminals = [];
    var termById = {};
    var powerTerminals = [];
    var powerTermById = {};
    var powerSchema = getPowerSchemaForLesson(lesson);

    function addComp(orig, box, side) {
        var entry = Object.assign({}, orig, {
            cx: box.x,
            cy: box.y,
            cw: box.w,
            ch: box.h,
            side: side
        });
        comps.push(entry);
        return entry;
    }

    function addTerm(orig, x, y, side, zone) {
        var t = Object.assign({}, orig, {
            x: Math.round(x),
            y: Math.round(y),
            side: side,
            zone: zone
        });
        terminals.push(t);
        termById[t.id] = t;
    }

    function addPowerTerm(orig, x, y, zone) {
        var t = Object.assign({}, orig, {
            x: Math.round(x),
            y: Math.round(y),
            side: 'backplate',
            zone: zone,
            isPower: true
        });
        powerTerminals.push(t);
        powerTermById[t.id] = t;
    }

    var byKind = { power: [], overload: [], mid: [], lamps: [], doorCtrl: [] };
    (lesson.components || []).forEach(function (c) {
        if (c.kind === 'power') byKind.power.push(c);
        else if (c.kind === 'overload') byKind.overload.push(c);
        else if (c.kind === 'contactor' || c.kind === 'timer' || c.kind === 'relay') byKind.mid.push(c);
        else if (c.kind === 'lamp') byKind.lamps.push(c);
        else byKind.doorCtrl.push(c);
    });

    function origTermsOf(compId) {
        return (lesson.terminals || []).filter(function (t) { return t.comp === compId; });
    }
    function powerTermsOf(compId, pos) {
        return powerSchema.terminals.filter(function (t) {
            return t.comp === compId && (!pos || t.pos === pos);
        });
    }

    // 1. รางบนแผ่นเพลต: PWR (MCCB 3P+220V) — โล่งสะอาดเหมือนตู้จริง (Overload F2 ย้ายไปเสียบใต้ K1)
    if (byKind.power.length > 0) {
        var pwr = byKind.power[0];
        var pBox = { x: 46, y: 66, w: 118, h: 124 };
        addComp(pwr, pBox, 'backplate');
        // ขั้วควบคุม L, N อยู่ด้านบนของ MCCB
        var pTerms = origTermsOf(pwr.id);
        for (var pi = 0; pi < pTerms.length; pi++) {
            addTerm(pTerms[pi], pBox.x + 34 + pi * 50, pBox.y + 14, 'backplate', 'top');
        }
        // ขั้วกำลัง 3 เฟส P_L1, P_L2, P_L3 อยู่แถบล่างของ MCCB
        var mccbPower = powerTermsOf('PWR');
        for (var mp = 0; mp < mccbPower.length; mp++) {
            addPowerTerm(mccbPower[mp], pBox.x + 24 + mp * 35, pBox.y + pBox.h - 14, 'pwr-top');
        }
    }

    // 2. รางกลางแผ่นเพลต: Contactor (K1-K3 พร้อมคอนแทคช่วยด้านข้าง เข้าบน-ออกล่าง), Relay (R1-R2), Timer (T1)
    var midCount = byKind.mid.length;
    var k1Layout = null;
    if (midCount > 0) {
        var areaLeft = 36;
        var areaWidth = 594;
        var gap = midCount >= 4 ? 10 : 16;
        var maxW = midCount === 1 ? 248 : (midCount === 2 ? 282 : (midCount === 3 ? 186 : 141));
        var itemW = Math.min(maxW, Math.floor((areaWidth - gap * (midCount - 1)) / midCount));
        var totalW = itemW * midCount + gap * (midCount - 1);
        var startX = areaLeft + Math.floor((areaWidth - totalW) / 2);

        for (var mi = 0; mi < midCount; mi++) {
            var mc = byKind.mid[mi];
            var isContactor = mc.kind === 'contactor';
            var mTerms = origTermsOf(mc.id);
            var auxTerms = [];
            var coilTerms = [];
            for (var ti = 0; ti < mTerms.length; ti++) {
                var mt = mTerms[ti];
                if (/_(A1|A2)$/.test(mt.id) || mt.y > 400) coilTerms.push(mt);
                else auxTerms.push(mt);
            }

            // แบ่งความกว้างตัวหลัก (Power L1-L3 + Coil A1/A2) กับแถบคอนแทคช่วยด้านข้าง (Side Aux Block)
            var auxPairCount = Math.ceil(auxTerms.length / 2);
            var auxW = isContactor && auxPairCount > 0
                ? Math.min(Math.floor(itemW * 0.44), Math.max(36, auxPairCount * 24))
                : 0;
            var mainW = itemW - auxW;

            var mBox = { x: startX + mi * (itemW + gap), y: 292, w: itemW, h: 158 };
            var compEntry = addComp(mc, mBox, 'backplate');
            compEntry.mainW = mainW;
            compEntry.auxW = auxW;

            if (isContactor) {
                var kTopP = powerTermsOf(mc.id, 'top');
                var kBotP = powerTermsOf(mc.id, 'bot');
                var pSpan = Math.max(36, mainW - 44);
                var pStep = Math.floor(pSpan / 2);
                var pStartX = mBox.x + 14;
                var pXs = [];
                for (var kt = 0; kt < kTopP.length; kt++) {
                    var px = pStartX + kt * pStep;
                    pXs.push(px);
                    addPowerTerm(kTopP[kt], px, mBox.y + 14, 'pwr-mid-top');
                }
                for (var kb = 0; kb < kBotP.length; kb++) {
                    addPowerTerm(kBotP[kb], pStartX + kb * pStep, mBox.y + mBox.h - 14, 'pwr-mid-bot');
                }
                if (mc.id === 'K1') {
                    k1Layout = { box: mBox, mainW: mainW, pXs: pXs };
                }

                // คอยล์ A1 (บนขวาของตัวหลัก) และ A2 (ล่างขวาของตัวหลัก) — เข้าบน-ออกล่าง
                var coilX = mBox.x + mainW - 14;
                if (coilTerms.length >= 1) addTerm(coilTerms[0], coilX, mBox.y + 14, 'backplate', 'mid-top');
                if (coilTerms.length >= 2) addTerm(coilTerms[1], coilX, mBox.y + mBox.h - 14, 'backplate', 'mid-bot');

                // คอนแทคช่วยด้านข้าง (Side Aux Block): จับคู่ เข้าบน (13,21,31,43) -> ออกล่าง (14,22,32,44)
                if (auxTerms.length > 0 && auxW > 0) {
                    var auxLeft = mBox.x + mainW;
                    var pairStep = auxW / auxPairCount;
                    for (var ap = 0; ap < auxPairCount; ap++) {
                        var ax = auxLeft + pairStep * (ap + 0.5);
                        var topAux = auxTerms[ap * 2];
                        var botAux = auxTerms[ap * 2 + 1];
                        if (topAux) addTerm(topAux, ax, mBox.y + 14, 'backplate', 'mid-top');
                        if (botAux) addTerm(botAux, ax, mBox.y + mBox.h - 14, 'backplate', 'mid-bot');
                    }
                }
            } else {
                // Relay (R1, R2) & Timer (T1): ขั้วคอนแทคบน + ขั้วคอยล์ล่าง
                var topPad = auxTerms.length >= 4 ? 14 : 20;
                var topStep = auxTerms.length > 1 ? (mBox.w - topPad * 2) / (auxTerms.length - 1) : 0;
                for (var tti = 0; tti < auxTerms.length; tti++) {
                    var tx = auxTerms.length === 1 ? (mBox.x + mBox.w / 2) : (mBox.x + topPad + tti * topStep);
                    addTerm(auxTerms[tti], tx, mBox.y + 18, 'backplate', 'mid-top');
                }
                var botPad = Math.min(40, Math.floor(mBox.w * 0.26));
                var botStep = coilTerms.length > 1 ? (mBox.w - botPad * 2) / (coilTerms.length - 1) : 0;
                for (var bti = 0; bti < coilTerms.length; bti++) {
                    var bx = coilTerms.length === 1 ? (mBox.x + mBox.w / 2) : (mBox.x + botPad + bti * botStep);
                    addTerm(coilTerms[bti], bx, mBox.y + mBox.h - 16, 'backplate', 'mid-bot');
                }
            }
        }
    }

    // 2.2 Overload Relay (F2, และ F3 หากมี 2 ตัว) เสียบพ่วงติดใต้ K1 / ถัดไปทางขวา
    for (var oi = 0; oi < byKind.overload.length; oi++) {
        var ol = byKind.overload[oi];
        var olX = oi === 0
            ? (k1Layout ? k1Layout.box.x : 46)
            : ((k1Layout ? k1Layout.box.x + Math.max(k1Layout.box.w, 168) : 234) + 18);
        var olW = oi === 0 && k1Layout ? Math.max(k1Layout.box.w, 168) : 168;
        var olBox = { x: olX, y: 472, w: olW, h: 102 };
        addComp(ol, olBox, 'backplate');

        if (oi === 0) {
            var olTopP = powerTermsOf('F2', 'top');
            var olBotP = powerTermsOf('F2', 'bot');
            for (var op = 0; op < olTopP.length; op++) {
                var opx = (k1Layout && k1Layout.pXs[op]) ? k1Layout.pXs[op] : (olBox.x + 20 + op * 28);
                addPowerTerm(olTopP[op], opx, olBox.y + 12, 'pwr-ol-top');
                if (olBotP[op]) {
                    addPowerTerm(olBotP[op], opx, olBox.y + olBox.h - 12, 'pwr-ol-bot');
                }
            }
        }

        // ขั้วช่วยควบคุม (95, 97 เข้าบนขวา / 96, 98 ออกล่างขวา)
        var olTerms = origTermsOf(ol.id);
        var olAuxLeft = olBox.x + olBox.w - 52;
        if (olTerms.length === 2) {
            addTerm(olTerms[0], olAuxLeft + 17, olBox.y + 12, 'backplate', 'mid-bot');
            addTerm(olTerms[1], olAuxLeft + 17, olBox.y + olBox.h - 12, 'backplate', 'mid-bot');
        } else {
            if (olTerms[0]) addTerm(olTerms[0], olAuxLeft, olBox.y + 12, 'backplate', 'mid-bot');      // 95
            if (olTerms[1]) addTerm(olTerms[1], olAuxLeft, olBox.y + olBox.h - 12, 'backplate', 'mid-bot'); // 96
            if (olTerms[2]) addTerm(olTerms[2], olAuxLeft + 34, olBox.y + 12, 'backplate', 'mid-bot'); // 97
            if (olTerms[3]) addTerm(olTerms[3], olAuxLeft + 34, olBox.y + olBox.h - 12, 'backplate', 'mid-bot'); // 98
        }
    }

    // 2.5 Terminal Block รางล่าง (ขั้วมอเตอร์ 3 เฟส TB_U..W หรือ TB_U1..W2)
    var tbTerms = powerSchema.motorTerminals;
    var tbStartX = tbTerms.length > 3 ? 178 : 230;
    var tbStep = tbTerms.length > 3 ? 52 : 84;
    for (var tbi = 0; tbi < tbTerms.length; tbi++) {
        addPowerTerm(tbTerms[tbi], tbStartX + tbi * tbStep, 712, 'pwr-tb');
    }

    // 3. ฝั่งขวา (ด้านหลังฝาตู้): หลอดไฟสัญญาณ (H1-H4)
    var lampCount = byKind.lamps.length;
    if (lampCount > 0) {
        var lAreaLeft = 716;
        var lAreaWidth = 480;
        var lGap = 16;
        var lW = Math.min(108, Math.floor((lAreaWidth - lGap * (lampCount - 1)) / lampCount));
        var lTotal = lW * lampCount + lGap * (lampCount - 1);
        var lStartX = lAreaLeft + Math.floor((lAreaWidth - lTotal) / 2);

        for (var li = 0; li < lampCount; li++) {
            var lc = byKind.lamps[li];
            var lBox = { x: lStartX + li * (lW + lGap), y: 78, w: lW, h: 124 };
            addComp(lc, lBox, 'door');
            var lTerms = origTermsOf(lc.id);
            for (var lti = 0; lti < lTerms.length; lti++) {
                var lx = lBox.x + lBox.w * (lti === 0 ? 0.3 : 0.7);
                addTerm(lTerms[lti], lx, lBox.y + lBox.h - 14, 'door', 'door-top');
            }
        }
    }

    // 4. ฝั่งขวา (ด้านหลังฝาตู้): ปุ่มกด (S1, S2, S3) และ Selector Switch (SE)
    var ctrlCount = byKind.doorCtrl.length;
    if (ctrlCount > 0) {
        var cAreaLeft = 716;
        var cAreaWidth = 480;
        var cGap = 16;
        var cW = Math.min(132, Math.floor((cAreaWidth - cGap * (ctrlCount - 1)) / ctrlCount));
        var cTotal = cW * ctrlCount + cGap * (ctrlCount - 1);
        var cStartX = cAreaLeft + Math.floor((cAreaWidth - cTotal) / 2);

        for (var ci = 0; ci < ctrlCount; ci++) {
            var cc = byKind.doorCtrl[ci];
            var cBox = { x: cStartX + ci * (cW + cGap), y: 342, w: cW, h: 128 };
            addComp(cc, cBox, 'door');
            var cTerms = origTermsOf(cc.id);
            if (cTerms.length === 2 && cc.kind !== 'selector') {
                // ปุ่มกดจริง: เข้าบน (1 / 3) -> ออกล่าง (2 / 4) เหมือนคอนแทคบล็อกในภาพ
                addTerm(cTerms[0], cBox.x + cBox.w / 2, cBox.y + 42, 'door', 'door-top');
                addTerm(cTerms[1], cBox.x + cBox.w / 2, cBox.y + cBox.h - 14, 'door', 'door-mid');
            } else if (cTerms.length === 4 && cc.kind === 'jog') {
                // ปุ่ม JOG Double-Pole: คู่ NC (1 บน -> 2 ล่าง) และคู่ NO (3 บน -> 4 ล่าง)
                addTerm(cTerms[0], cBox.x + cBox.w * 0.3, cBox.y + 42, 'door', 'door-top');
                addTerm(cTerms[1], cBox.x + cBox.w * 0.3, cBox.y + cBox.h - 14, 'door', 'door-mid');
                addTerm(cTerms[2], cBox.x + cBox.w * 0.7, cBox.y + 42, 'door', 'door-top');
                addTerm(cTerms[3], cBox.x + cBox.w * 0.7, cBox.y + cBox.h - 14, 'door', 'door-mid');
            } else {
                var cPad = cTerms.length >= 3 ? 20 : 28;
                var cStep = cTerms.length > 1 ? (cBox.w - cPad * 2) / (cTerms.length - 1) : 0;
                for (var cti = 0; cti < cTerms.length; cti++) {
                    var cx = cTerms.length === 1 ? (cBox.x + cBox.w / 2) : (cBox.x + cPad + cti * cStep);
                    addTerm(cTerms[cti], cx, cBox.y + cBox.h - 14, 'door', 'door-mid');
                }
            }
        }
    }

    return {
        components: comps,
        terminals: terminals,
        termById: termById,
        powerTerminals: powerTerminals,
        powerTermById: powerTermById
    };
}

function buildCabinetPowerWirePath(a, b, idx) {
    var lane = idx % 6;
    var upperLaneY = 208 + lane * 10;
    var lowerLaneY = 602 + lane * 10;
    var topOverY = 46 + (idx % 3) * 6;
    var leftBusX = 24 + (idx % 3) * 5;

    // เชื่อมขั้วบนด้วยกัน (เช่น K3_L1-L2-L3 Star Point หรือ K1_L1 -> K2_L1)
    if (a.zone === 'pwr-mid-top' && b.zone === 'pwr-mid-top') {
        var midTopY = 296 - (idx % 4) * 9;
        return roundedPolylinePath([
            { x: a.x, y: a.y },
            { x: a.x, y: midTopY },
            { x: b.x, y: midTopY },
            { x: b.x, y: b.y }
        ], 7);
    }

    // MCCB (ล่าง) -> Contactor (บน)
    if ((a.zone === 'pwr-top' && b.zone === 'pwr-mid-top') || (b.zone === 'pwr-top' && a.zone === 'pwr-mid-top')) {
        return roundedPolylinePath([
            { x: a.x, y: a.y },
            { x: a.x, y: upperLaneY },
            { x: b.x, y: upperLaneY },
            { x: b.x, y: b.y }
        ], 8);
    }

    // Contactor (ล่าง) หรือ Overload (ล่าง) -> Terminal Block (ล่าง)
    if ((a.zone === 'pwr-mid-bot' && b.zone === 'pwr-tb') || (b.zone === 'pwr-mid-bot' && a.zone === 'pwr-tb')) {
        return roundedPolylinePath([
            { x: a.x, y: a.y },
            { x: a.x, y: lowerLaneY },
            { x: b.x, y: lowerLaneY },
            { x: b.x, y: b.y }
        ], 8);
    }

    // Contactor (ล่าง) -> Overload (บน) ที่เสียบต่อใต้ K1 โดยตรง!
    if ((a.zone === 'pwr-mid-bot' && b.zone === 'pwr-ol-top') || (b.zone === 'pwr-mid-bot' && a.zone === 'pwr-ol-top')) {
        var cEnd = a.zone === 'pwr-mid-bot' ? a : b;
        var fEnd = a.zone === 'pwr-mid-bot' ? b : a;
        if (Math.abs(cEnd.x - fEnd.x) <= 4) {
            return 'M ' + cEnd.x + ' ' + cEnd.y + ' L ' + fEnd.x + ' ' + fEnd.y;
        }
        var midGapY = 454 + (idx % 3) * 4;
        return roundedPolylinePath([
            { x: cEnd.x, y: cEnd.y },
            { x: cEnd.x, y: midGapY },
            { x: fEnd.x, y: midGapY },
            { x: fEnd.x, y: fEnd.y }
        ], 6);
    }

    // Overload (ล่าง) -> Terminal Block (ล่าง) วิ่งตรงลงรางล่างเข้า Terminal Block!
    if ((a.zone === 'pwr-ol-bot' && b.zone === 'pwr-tb') || (b.zone === 'pwr-ol-bot' && a.zone === 'pwr-tb')) {
        var olEnd = a.zone === 'pwr-ol-bot' ? a : b;
        var tbEnd = a.zone === 'pwr-ol-bot' ? b : a;
        var olToTbY = 612 + (idx % 6) * 10;
        return roundedPolylinePath([
            { x: olEnd.x, y: olEnd.y },
            { x: olEnd.x, y: olToTbY },
            { x: tbEnd.x, y: olToTbY },
            { x: tbEnd.x, y: tbEnd.y }
        ], 8);
    }

    // กรณีทั่วไป
    var fallbackY = (a.y + b.y) / 2;
    return roundedPolylinePath([
        { x: a.x, y: a.y },
        { x: a.x, y: fallbackY },
        { x: b.x, y: fallbackY },
        { x: b.x, y: b.y }
    ], 8);
}

function buildCabinetWirePath(a, b, idx) {
    var topDuctY = 212 + (idx % 7) * 9;
    var botDuctY = 588 + (idx % 6) * 9;
    var doorTopDuctY = 224 + (idx % 8) * 11;
    var doorBotDuctY = 496 + (idx % 7) * 11;
    var leftEdgeX = 24 + (idx % 3) * 4;
    var rightPlateX = 638 - (idx % 3) * 4;

    // 1. ทั้งสองปลายอยู่ฝั่งแผ่นเพลต (ซ้าย)
    if (a.side === 'backplate' && b.side === 'backplate') {
        if (a.zone === 'mid-bot' && b.zone === 'mid-bot') {
            return roundedPolylinePath([
                { x: a.x, y: a.y },
                { x: a.x, y: botDuctY },
                { x: b.x, y: botDuctY },
                { x: b.x, y: b.y }
            ], 8);
        }
        if (a.zone !== 'mid-bot' && b.zone !== 'mid-bot') {
            return roundedPolylinePath([
                { x: a.x, y: a.y },
                { x: a.x, y: topDuctY },
                { x: b.x, y: topDuctY },
                { x: b.x, y: b.y }
            ], 8);
        }
        // ข้ามจากขั้วล่างรางกลาง (A1/A2) ไปด้านบนผ่านขอบซ้ายหรือขวาของแผ่นเพลต
        var botEnd = a.zone === 'mid-bot' ? a : b;
        var topEnd = a.zone === 'mid-bot' ? b : a;
        var riserX = Math.abs(botEnd.x - leftEdgeX) <= Math.abs(botEnd.x - rightPlateX) ? leftEdgeX : rightPlateX;
        return roundedPolylinePath([
            { x: botEnd.x, y: botEnd.y },
            { x: botEnd.x, y: botDuctY },
            { x: riserX, y: botDuctY },
            { x: riserX, y: topDuctY },
            { x: topEnd.x, y: topDuctY },
            { x: topEnd.x, y: topEnd.y }
        ], 9);
    }

    // 2. ทั้งสองปลายอยู่ฝั่งฝาตู้ (ขวา)
    if (a.side === 'door' && b.side === 'door') {
        var dY = (a.zone === 'door-mid' && b.zone === 'door-mid') ? doorBotDuctY : doorTopDuctY;
        return roundedPolylinePath([
            { x: a.x, y: a.y },
            { x: a.x, y: dY },
            { x: b.x, y: dY },
            { x: b.x, y: b.y }
        ], 8);
    }

    // 3. ข้ามฝั่งจากแผ่นเพลต (ซ้าย) ผ่านช่องบานพับ -> ฝาตู้ (ขวา)
    var plateEnd = a.side === 'backplate' ? a : b;
    var doorEnd = a.side === 'door' ? a : b;
    var hingeX = 668;

    if (plateEnd.zone === 'mid-bot') {
        var crossYBot = 588 + (idx % 6) * 9;
        if (doorEnd.zone === 'door-mid') {
            return roundedPolylinePath([
                { x: plateEnd.x, y: plateEnd.y },
                { x: plateEnd.x, y: crossYBot },
                { x: hingeX, y: crossYBot },
                { x: hingeX + 18, y: doorBotDuctY },
                { x: doorEnd.x, y: doorBotDuctY },
                { x: doorEnd.x, y: doorEnd.y }
            ], 9);
        }
        return roundedPolylinePath([
            { x: plateEnd.x, y: plateEnd.y },
            { x: plateEnd.x, y: crossYBot },
            { x: hingeX, y: crossYBot },
            { x: hingeX + 18, y: doorTopDuctY },
            { x: doorEnd.x, y: doorTopDuctY },
            { x: doorEnd.x, y: doorEnd.y }
        ], 9);
    }

    var crossYTop = 224 + (idx % 8) * 10;
    if (doorEnd.zone === 'door-mid') {
        return roundedPolylinePath([
            { x: plateEnd.x, y: plateEnd.y },
            { x: plateEnd.x, y: crossYTop },
            { x: hingeX + 20, y: crossYTop },
            { x: hingeX + 20, y: doorBotDuctY },
            { x: doorEnd.x, y: doorBotDuctY },
            { x: doorEnd.x, y: doorEnd.y }
        ], 9);
    }
    return roundedPolylinePath([
        { x: plateEnd.x, y: plateEnd.y },
        { x: plateEnd.x, y: crossYTop },
        { x: doorEnd.x, y: crossYTop },
        { x: doorEnd.x, y: doorEnd.y }
    ], 9);
}

function renderDinRail(x, y, w) {
    var parts = [];
    parts.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="22" rx="2" class="cab-din-rail"/>');
    parts.push('<line x1="' + x + '" y1="' + (y + 4) + '" x2="' + (x + w) + '" y2="' + (y + 4) + '" class="cab-din-edge"/>');
    parts.push('<line x1="' + x + '" y1="' + (y + 18) + '" x2="' + (x + w) + '" y2="' + (y + 18) + '" class="cab-din-edge"/>');
    for (var sx = x + 14; sx < x + w - 22; sx += 30) {
        parts.push('<rect x="' + sx + '" y="' + (y + 8) + '" width="16" height="6" rx="3" class="cab-din-slot"/>');
    }
    return parts.join('');
}

function renderCabinetComponent(c, sim, ui) {
    var x = c.cx;
    var y = c.cy;
    var w = c.cw;
    var h = c.ch;
    var cx = x + w / 2;
    var out = [];

    // 1. MCCB / แหล่งจ่าย 220VAC (PWR)
    if (c.kind === 'power') {
        var pOn = Boolean(sim.powerOn);
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cab-mccb-body"/>');
        out.push('<rect x="' + (x + 8) + '" y="' + (y + 24) + '" width="' + (w - 16) + '" height="18" rx="3" class="cab-mccb-cap"/>');
        out.push('<text x="' + cx + '" y="' + (y + 36) + '" text-anchor="middle" class="cab-comp-title">MCCB 3P+220V</text>');
        // ก้านโยกเบรกเกอร์
        out.push('<rect x="' + (cx - 18) + '" y="' + (y + 46) + '" width="36" height="40" rx="4" class="cab-mccb-well"/>');
        out.push('<rect x="' + (cx - 13) + '" y="' + (pOn ? (y + 49) : (y + 63)) + '" width="26" height="18" rx="3" class="cab-mccb-toggle' + (pOn ? ' is-on' : '') + '"/>');
        out.push('<text x="' + cx + '" y="' + (pOn ? (y + 61) : (y + 75)) + '" text-anchor="middle" class="cab-toggle-text">' + (pOn ? 'ON' : 'OFF') + '</text>');
        return out.join('');
    }

    // 2. Overload Relay (F2 — เสียบต่อใต้ K1 โดยตรง)
    if (c.kind === 'overload') {
        var isTrip = Boolean(ui && ui.overloadTripped);
        var isTrip = c.id === 'F3' ? Boolean(ui && ui.overload2Tripped) : Boolean(ui && ui.overloadTripped);
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cab-ol-body' + (isTrip ? ' is-trip' : '') + '"/>');
        // ปุ่มปรับกระแสสีฟ้า + ปุ่ม Reset/Test กระชับอยู่ตรงกลางไม่ทับขั้วบน-ล่าง
        out.push('<circle cx="' + (x + 26) + '" cy="' + (y + 52) + '" r="11" class="cab-ol-dial"/>');
        out.push('<line x1="' + (x + 26) + '" y1="' + (y + 44) + '" x2="' + (x + 31) + '" y2="' + (y + 57) + '" class="cab-ol-dial-mark"/>');
        out.push('<rect x="' + (x + 44) + '" y="' + (y + 41) + '" width="36" height="20" rx="3" class="cab-ol-reset"/>');
        out.push('<text x="' + (x + 62) + '" y="' + (y + 54) + '" text-anchor="middle" class="cab-mini-label">RST</text>');
        out.push('<rect x="' + (x + 84) + '" y="' + (y + 41) + '" width="36" height="20" rx="3" class="cab-ol-test' + (isTrip ? ' is-trip' : '') + '"/>');
        out.push('<text x="' + (x + 102) + '" y="' + (y + 54) + '" text-anchor="middle" class="cab-mini-label">' + (isTrip ? 'TRIP' : escapeHtml(c.id)) + '</text>');
        return out.join('');
    }

    // 3. Digital On-Delay Timer (T1 / T2 — นับถอยหลังเรียลไทม์, เว้นระยะเหนือป้ายขั้ว A1/A2 ชัดเจน)
    if (c.kind === 'timer') {
        var tOn = Boolean(sim.coils && sim.coils[c.id]);
        var preset = (ui && typeof ui.presetSeconds === 'number') ? ui.presetSeconds : 5;
        var elapsed = (ui && typeof ui.elapsedSeconds === 'number') ? ui.elapsedSeconds : 0;
        var remaining = tOn ? Math.max(0, preset - elapsed) : preset;
        var dispVal = remaining.toFixed(1);
        var timedOut = Boolean(tOn && (ui && ui.t1TimedOut || remaining <= 0.01));
        var dispIdAttr = c.id === 'T1' ? ' id="cabTimerDisplay"' : '';
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cab-timer-body' + (tOn ? ' is-on' : '') + '"/>');
        out.push('<rect x="' + (x + 10) + '" y="' + (y + 28) + '" width="' + (w - 20) + '" height="38" rx="5" class="cab-timer-screen"/>');
        out.push('<text' + dispIdAttr + ' x="' + cx + '" y="' + (y + 54) + '" text-anchor="middle" class="cab-7seg' + (tOn ? ' is-active' : '') + '">' + escapeHtml(dispVal) + 's</text>');
        for (var b = -1; b <= 1; b++) {
            out.push('<rect x="' + (cx + b * 22 - 7) + '" y="' + (y + 72) + '" width="14" height="11" rx="3" class="cab-timer-btn"/>');
        }
        out.push('<text x="' + cx + '" y="' + (y + 96) + '" text-anchor="middle" class="cab-comp-title">' + escapeHtml(c.label) + '</text>');
        out.push('<text x="' + cx + '" y="' + (y + 110) + '" text-anchor="middle" class="cab-comp-sub">' + (timedOut ? 'TIME UP (0.0s)' : (tOn ? 'COUNTING...' : 'STANDBY')) + '</text>');
        return out.join('');
    }

    // 4. Control Relay ฝาใส (รองรับทั้งรีเลย์เซนเซอร์ 24VAC และรีเลย์ควบคุม 220VAC)
    if (c.kind === 'relay') {
        var rOn = Boolean(c.sensorKey ? (sim.powerOn && ui && ui[c.sensorKey]) : (sim.coils && sim.coils[c.id]));
        var rSub = c.sensorKey ? (rOn ? '24VAC ON' : '24VAC OFF') : (rOn ? '220VAC ON' : '220VAC OFF');
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cab-relay-socket"/>');
        out.push('<rect x="' + (x + 10) + '" y="' + (y + 34) + '" width="' + (w - 20) + '" height="88" rx="5" class="cab-relay-cover' + (rOn ? ' is-on' : '') + '"/>');
        out.push('<rect x="' + (cx - 16) + '" y="' + (y + 44) + '" width="32" height="32" rx="4" class="cab-relay-coil"/>');
        out.push('<circle cx="' + (cx + 20) + '" cy="' + (y + 44) + '" r="4.5" class="cab-relay-led' + (rOn ? ' is-on' : '') + '"/>');
        out.push('<text x="' + cx + '" y="' + (y + 96) + '" text-anchor="middle" class="cab-comp-title is-light">' + escapeHtml(c.label) + '</text>');
        out.push('<text x="' + cx + '" y="' + (y + 111) + '" text-anchor="middle" class="cab-comp-sub is-light">' + rSub + '</text>');
        return out.join('');
    }

    // 5. Magnetic Contactor (K1, K2, K3) — แยกตัวหลัก (ซ้าย) + แถบคอนแทคช่วยด้านข้าง (ขวา)
    if (c.kind === 'contactor') {
        var kOn = Boolean(sim.coils && sim.coils[c.id]);
        var mainW = c.mainW || w;
        var auxW = c.auxW || 0;
        var mainCx = x + mainW / 2;
        // หน้าตาเดียวกันทุกตัว (K1/K2/K3 ทุกบท): ตัวถังสีครีม + ฝาครอบขั้วบน/ล่าง + ช่องแกนดึงสีดำ
        out.push('<rect x="' + x + '" y="' + y + '" width="' + mainW + '" height="' + h + '" rx="6" class="cab-contactor-body' + (kOn ? ' is-on' : '') + '"/>');
        out.push('<rect x="' + (x + 3) + '" y="' + (y + 3) + '" width="' + (mainW - 6) + '" height="26" rx="3" class="cab-contactor-cap"/>');
        out.push('<rect x="' + (x + 3) + '" y="' + (y + h - 29) + '" width="' + (mainW - 6) + '" height="26" rx="3" class="cab-contactor-cap"/>');
        out.push('<rect x="' + (x + 6) + '" y="' + (y + 32) + '" width="' + (mainW - 12) + '" height="' + (h - 64) + '" rx="4" class="cab-contactor-face"/>');
        out.push('<text x="' + mainCx + '" y="' + (y + 50) + '" text-anchor="middle" class="cab-comp-title">' + escapeHtml(c.label) + '</text>');
        // ช่องแกนดึง (armature): แกนสีดำเลื่อนลงเมื่อคอยล์ ON
        var winW = Math.min(46, Math.max(30, mainW * 0.3));
        var winX = mainCx - winW / 2;
        var winY = y + 58;
        out.push('<rect x="' + winX + '" y="' + winY + '" width="' + winW + '" height="34" rx="3" class="cab-contactor-window"/>');
        out.push('<rect x="' + (mainCx - 6) + '" y="' + (winY + 4) + '" width="12" height="20" rx="2" class="cab-contactor-armature' + (kOn ? ' is-on' : '') + '"/>');
        out.push('<rect x="' + (mainCx - 20) + '" y="' + (y + 98) + '" width="40" height="18" rx="4" class="cab-contactor-win' + (kOn ? ' is-on' : '') + '"/>');
        out.push('<text x="' + mainCx + '" y="' + (y + 111) + '" text-anchor="middle" class="cab-mini-label">' + escapeHtml(kOn ? 'ON' : 'OFF') + '</text>');
        if (auxW > 0) {
            var auxX = x + mainW;
            out.push('<rect x="' + auxX + '" y="' + (y + 2) + '" width="' + auxW + '" height="' + (h - 4) + '" rx="4" class="cab-aux-block' + (kOn ? ' is-on' : '') + '"/>');
            out.push('<text x="' + (auxX + auxW / 2) + '" y="' + (y + h / 2 + 4) + '" text-anchor="middle" class="cab-aux-label">' + escapeHtml('AUX') + '</text>');
        }
        return out.join('');
    }

    // 6. ด้านหลังหลอดไฟสัญญาณบนฝาตู้ (H1-H4)
    if (c.kind === 'lamp') {
        var lOn = Boolean(sim.lamps && sim.lamps[c.id]);
        var lColor = c.lampColor || 'green';
        var lcy = y + 54;
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" class="cab-door-plate"/>');
        out.push('<text x="' + cx + '" y="' + (y + 18) + '" text-anchor="middle" class="cab-comp-title">' + escapeHtml(c.label) + '</text>');
        out.push('<circle cx="' + cx + '" cy="' + lcy + '" r="24" class="cab-lamp-nut"/>');
        if (lOn) {
            out.push('<circle cx="' + cx + '" cy="' + lcy + '" r="26" class="wb-lamp-glow color-' + escapeHtml(lColor) + '"/>');
        }
        out.push('<circle cx="' + cx + '" cy="' + lcy + '" r="17" class="wb-lamp-lens color-' + escapeHtml(lColor) + (lOn ? ' is-on' : '') + '"/>');
        out.push('<text x="' + cx + '" y="' + (lcy + 3.5) + '" text-anchor="middle" class="wb-lamp-state' + (lOn ? ' is-on' : '') + '">' + (lOn ? 'ON' : 'OFF') + '</text>');
        return out.join('');
    }

    // 7. ด้านหลังปุ่มกดและสวิตช์บนฝาตู้ (S1, S2, S3, SE, LS, PS)
    var blockColorCls = c.kind === 'stop' ? 'is-nc-red' : (c.kind === 'start' ? 'is-no-green' : (c.kind === 'reverse' ? 'is-no-blue' : 'is-sel-amber'));
    var subText = c.kind === 'selector' ? ('[' + ((ui && ui.selectorMode) || 'OFF') + ']')
        : (c.id === 'LS1' ? (ui && ui.ls1Tripped ? '[ชนสุดทาง]' : 'NC 1-2')
        : (c.id === 'LS2' ? (ui && ui.ls2Tripped ? '[ชนสุดทาง]' : 'NC 1-2')
        : (c.id === 'PS' ? (ui && ui.pressureFull ? '[ลมเต็ม]' : '[ลมต่ำ NC]') : c.sub)));
    out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" class="cab-door-plate"/>');
    out.push('<text x="' + cx + '" y="' + (y + 20) + '" text-anchor="middle" class="cab-comp-title">' + escapeHtml(c.label) + '</text>');
    out.push('<text x="' + cx + '" y="' + (y + 36) + '" text-anchor="middle" class="cab-comp-sub">' + escapeHtml(subText) + '</text>');
    // โมดูลคอนแทคบล็อกด้านหลังปุ่มกด (แถบสีซ้าย/ขวาเหมือนของจริงในภาพ)
    out.push('<rect x="' + (cx - 26) + '" y="' + (y + 42) + '" width="52" height="44" rx="4" class="cab-pb-core"/>');
    out.push('<rect x="' + (cx - 32) + '" y="' + (y + 44) + '" width="10" height="40" rx="2" class="cab-pb-strip ' + blockColorCls + '"/>');
    out.push('<rect x="' + (cx + 22) + '" y="' + (y + 44) + '" width="10" height="40" rx="2" class="cab-pb-strip ' + blockColorCls + '"/>');
    return out.join('');
}

function renderCabinetScrewSlot(x, y) {
    return '<path class="cab-contactor-screw-slot" d="M ' + (x - 3) + ' ' + y + ' h 6 M ' + x + ' ' + (y - 3) + ' v 6" aria-hidden="true"/>';
}

function renderCabinetSvg(lesson, wires, sim, ui) {
    var layout = buildCabinetLayout(lesson);
    var parts = [];
    var contactorIds = {};
    layout.components.forEach(function (lc) {
        if (lc.kind === 'contactor') contactorIds[lc.id] = true;
    });
    var isAssembly = Boolean(ui && ui.labMode === 'assembly');
    var placedMap = null;
    if (isAssembly) {
        placedMap = {};
        var normIds = normalizePlacedComponentIds(lesson, (ui && ui.placedComponentIds) || []);
        for (var p = 0; p < normIds.length; p++) {
            placedMap[normIds[p]] = true;
        }
    }
    function isCompPlaced(compId) {
        if (!isAssembly || compId === 'TB') return true;
        return Boolean(placedMap && placedMap[compId]);
    }

    var powerWires = (ui && Array.isArray(ui.powerWires)) ? ui.powerWires : [];
    var powerSim = (ui && ui.powerSim) || solvePowerCircuit(lesson, powerWires, sim.coils || {}, sim.powerOn);
    var layer = (ui && ui.cabinetLayer) || 'all'; // 'all' | 'power' | 'control'
    var selectedTerm = ui && ui.selectedTerminal ? ui.selectedTerminal : null;
    var selectedPowerTerm = ui && ui.selectedPowerTerminal ? ui.selectedPowerTerminal : null;
    var selectedWireIdx = (ui && typeof ui.selectedWireIndex === 'number' && wires && wires[ui.selectedWireIndex])
        ? ui.selectedWireIndex
        : null;
    var selectedPowerWireIdx = (ui && typeof ui.selectedPowerWireIndex === 'number' && powerWires[ui.selectedPowerWireIndex])
        ? ui.selectedPowerWireIndex
        : null;
    var tracedWire = selectedWireIdx !== null ? wires[selectedWireIdx] : null;
    var tracedPowerWire = selectedPowerWireIdx !== null ? powerWires[selectedPowerWireIdx] : null;

    // พื้นหลังรวม (ขยายความสูงเป็น 820 เพื่อให้ช่องเดินสายกว้างและเห็นสายชัดทุกเส้น)
    parts.push('<rect x="4" y="4" width="1232" height="812" rx="14" class="cab-outer-bg" data-clear-selection="1"/>');

    // ===== ฝั่งซ้าย: แผ่นเพลตด้านในตู้คอนโทรล (Backplate) =====
    parts.push('<rect x="18" y="16" width="630" height="788" rx="8" class="cab-backplate" data-clear-selection="1"/>');
    parts.push('<text x="182" y="38" class="cab-panel-label">ด้านในตู้คอนโทรล (Backplate · 3~ 380V + Control 220V)</text>');
    // ราง DIN Rail 3 ชั้น (รางกลางขยับขึ้นรับชุด K1+F2 ที่เสียบต่อกัน)
    parts.push(renderDinRail(34, 118, 598));
    parts.push(renderDinRail(34, 360, 598));
    parts.push(renderDinRail(34, 712, 598));

    // อุปกรณ์เสริมสมจริงบนรางบน: Voltage Protector (จอ 230V) + Transformer 220/24V (บทปั๊มน้ำ)
    var vpOn = Boolean(sim.powerOn);
    parts.push('<g class="cab-decor">' +
        '<rect x="182" y="74" width="76" height="110" rx="5" class="cab-vp-body"/>' +
        '<rect x="190" y="92" width="60" height="26" rx="3" class="cab-timer-screen"/>' +
        '<text x="220" y="110" text-anchor="middle" class="cab-7seg' + (vpOn ? ' is-active' : '') + '">' + (vpOn ? '230' : '---') + '</text>' +
        '<text x="220" y="138" text-anchor="middle" class="cab-comp-sub">V-Protector</text>' +
        '<circle cx="204" cy="162" r="6" class="cab-timer-btn"/>' +
        '<circle cx="220" cy="162" r="6" class="cab-timer-btn"/>' +
        '<circle cx="236" cy="162" r="6" class="cab-timer-btn"/>' +
    '</g>');

    if (lesson.controls && lesson.controls.sensors) {
        parts.push('<g class="cab-decor">' +
            '<rect x="498" y="72" width="114" height="112" rx="6" class="cab-xfmr-body"/>' +
            '<rect x="518" y="62" width="74" height="132" rx="3" class="cab-xfmr-core"/>' +
            '<text x="555" y="120" text-anchor="middle" class="cab-comp-title">220V/24V</text>' +
            '<text x="555" y="136" text-anchor="middle" class="cab-comp-sub">TRANSFORMER</text>' +
        '</g>');
    }

    // แถบ Terminal Block ทองเหลืองบนรางล่าง (รองรับขั้วกำลังจริง TB_U..W หรือ TB_U1..W2)
    parts.push('<g class="cab-decor">' +
        '<rect x="148" y="690" width="348" height="64" rx="5" class="cab-tb-body"/>' +
        '<text x="322" y="776" text-anchor="middle" class="cab-comp-sub">Terminal Block (ขั้วสายกำลัง 3 เฟสออกสู่มอเตอร์ — คลิกขั้วสกรูสีทองเพื่อต่อสายกำลัง)</text>' +
    '</g>');

    // ===== ช่องบานพับกลาง =====
    parts.push('<rect x="654" y="16" width="30" height="788" rx="4" class="cab-hinge-gap" data-clear-selection="1"/>');
    parts.push('<rect x="658" y="76" width="22" height="36" rx="3" class="cab-hinge"/>');
    parts.push('<rect x="658" y="690" width="22" height="36" rx="3" class="cab-hinge"/>');

    // ===== ฝั่งขวา: ด้านหลังฝาตู้ (Cabinet Door Interior) =====
    parts.push('<rect x="690" y="16" width="532" height="788" rx="8" class="cab-door-panel" data-clear-selection="1"/>');
    parts.push('<rect x="700" y="26" width="512" height="768" rx="6" class="cab-door-inner" data-clear-selection="1"/>');
    parts.push('<text x="716" y="50" class="cab-panel-label">ด้านหลังฝาตู้คอนโทรล (Cabinet Door Interior)</text>');

    // วาดอุปกรณ์ทั้งหมดทั้ง 2 ฝั่ง (หรือช่องว่างราง DIN / รูเจาะฝาตู้ ในโหมดติดตั้งเอง)
    layout.components.forEach(function (c) {
        if (!isCompPlaced(c.id)) {
            var scx = c.cx + c.cw / 2;
            var scy = c.cy + c.ch / 2;
            if (c.side === 'door') {
                parts.push('<g class="wb-slot-empty cab-door-knockout" data-drop-slot="' + escapeHtml(c.id) + '" role="button" tabindex="0" aria-label="รูเจาะฝาตู้สำหรับ ' + escapeHtml(c.label) + '">' +
                    '<rect x="' + c.cx + '" y="' + c.cy + '" width="' + c.cw + '" height="' + c.ch + '" rx="8" class="wb-slot-rect cab-slot-rect"/>' +
                    '<circle cx="' + scx + '" cy="' + (scy - 10) + '" r="22" class="cab-knockout-hole"/>' +
                    '<text x="' + scx + '" y="' + (scy - 6) + '" text-anchor="middle" class="wb-slot-id">' + escapeHtml(c.id) + '</text>' +
                    '<text x="' + scx + '" y="' + (scy + 30) + '" text-anchor="middle" class="wb-slot-hint">รูเจาะฝาตู้</text>' +
                '</g>');
            } else {
                parts.push('<g class="wb-slot-empty cab-din-slot-empty" data-drop-slot="' + escapeHtml(c.id) + '" role="button" tabindex="0" aria-label="ช่องราง DIN สำหรับ ' + escapeHtml(c.label) + '">' +
                    '<rect x="' + c.cx + '" y="' + c.cy + '" width="' + c.cw + '" height="' + c.ch + '" rx="8" class="wb-slot-rect cab-slot-rect"/>' +
                    '<text x="' + scx + '" y="' + (scy - 4) + '" text-anchor="middle" class="wb-slot-id">' + escapeHtml(c.id) + '</text>' +
                    '<text x="' + scx + '" y="' + (scy + 14) + '" text-anchor="middle" class="wb-slot-hint">ติดตั้งลงราง DIN</text>' +
                '</g>');
            }
            return;
        }
        parts.push(renderCabinetComponent(c, sim, ui));
    });

    // วาดสายไฟกำลัง 3 เฟส (Power Wires เส้นหนา)
    var dimPowerLayer = layer === 'control';
    powerWires.forEach(function (pw, idx) {
        var pa = layout.powerTermById[pw.from];
        var pb = layout.powerTermById[pw.to];
        if (!pa || !pb) return;
        if (!isCompPlaced(pa.comp) || !isCompPlaced(pb.comp)) return;
        var pd = buildCabinetPowerWirePath(pa, pb, idx);
        var isTraced = selectedPowerWireIdx === idx;
        var activePhase = powerSim.powerOn ? (powerSim.nodePhases[pw.from] || powerSim.nodePhases[pw.to] || null) : null;
        var phaseCls = 'phase-' + String(activePhase || pw.phase || 'L1').toLowerCase();
        var cls = 'wb-wire cab-pwr-wire ' + phaseCls;
        if (powerSim.phaseShort && activePhase === 'SHORT') cls += ' is-short';
        else if (powerSim.powerOn && activePhase) cls += ' is-energized';
        if (isTraced) cls += ' is-traced';
        if (dimPowerLayer && !isTraced) cls += ' is-layer-dim';

        parts.push('<g class="wb-wire-group' + (isTraced ? ' is-traced' : '') + '" data-select-power-wire="' + idx + '">' +
            '<path d="' + pd + '" class="wb-wire-hit"/>' +
            (isTraced ? '<path d="' + pd + '" class="wb-wire-halo"/>' : '') +
            '<path d="' + pd + '" class="' + cls + '"/>' +
            '<title>สายกำลัง 3~ ' + escapeHtml(pw.from) + ' ↔ ' + escapeHtml(pw.to) + '</title>' +
            '</g>');
    });

    // วาดสายไฟควบคุม (Control Wires) แบบโค้งมนวิ่งผ่านรางและบานพับ
    var dimCtrlLayer = layer === 'power';
    var wireEntries = (wires || []).map(function (w, idx) { return { wire: w, idx: idx }; });
    if (selectedWireIdx !== null) {
        wireEntries.sort(function (a, b) {
            if (a.idx === selectedWireIdx) return 1;
            if (b.idx === selectedWireIdx) return -1;
            return a.idx - b.idx;
        });
    }

    wireEntries.forEach(function (entry) {
        var w = entry.wire;
        var idx = entry.idx;
        var a = layout.termById[w.from];
        var b = layout.termById[w.to];
        if (!a || !b) return;
        if (!isCompPlaced(a.comp) || !isCompPlaced(b.comp)) return;
        var d = buildCabinetWirePath(a, b, idx);
        var isTraced = selectedWireIdx === idx;
        var isDimmed = (selectedWireIdx !== null && !isTraced) || (dimCtrlLayer && !isTraced);
        var isLive = Boolean(sim.powerOn && (sim.liveNodes[w.from] || sim.liveNodes[w.to]));
        var isNeutral = Boolean(
            (sim.powerOn && !isLive && (sim.neutralNodes[w.from] || sim.neutralNodes[w.to])) ||
            (sim.powerOn && !isLive && w.color === 'neutral')
        );
        var isHiddenOnRun = Boolean(sim.powerOn && !isLive && !isNeutral && !isTraced);
        var cls = 'wb-wire cab-ctrl-wire';
        if (sim.shortCircuit && isLive) cls += ' is-short';
        else if (isLive) cls += ' is-live';
        else if (isNeutral) cls += ' is-neutral';
        else if (w.color === 'neutral') cls += ' color-neutral';
        else cls += ' color-live';
        if (isTraced) cls += ' is-traced';
        if (isDimmed) cls += ' is-dimmed';
        if (isHiddenOnRun) cls += ' is-inactive-run';

        parts.push('<g class="wb-wire-group' + (isTraced ? ' is-traced' : '') + (isHiddenOnRun ? ' is-inactive-run' : '') + '" data-select-wire="' + idx + '">' +
            '<path d="' + d + '" class="wb-wire-hit"/>' +
            (isTraced ? '<path d="' + d + '" class="wb-wire-halo"/>' : '') +
            '<path d="' + d + '" class="' + cls + '"/>' +
            '<title>สายควบคุม ' + escapeHtml(w.from) + ' ↔ ' + escapeHtml(w.to) + '</title>' +
            '</g>');
    });

    // วาดหัวสกรูขั้วกำลัง 3 เฟส (Power Terminals — สีทองเหลือง/เฟส)
    layout.powerTerminals.forEach(function (pt) {
        if (!isCompPlaced(pt.comp)) return;
        var isSel = selectedPowerTerm === pt.id;
        var isTraceEnd = Boolean(tracedPowerWire && (tracedPowerWire.from === pt.id || tracedPowerWire.to === pt.id));
        var activePh = powerSim.powerOn ? (powerSim.nodePhases[pt.id] || null) : null;
        var pCls = 'wb-pin cab-power-pin';
        if (isSel) pCls += ' is-selected';
        else if (isTraceEnd) pCls += ' is-traced';
        else if (activePh === 'SHORT') pCls += ' is-short';
        else if (activePh) pCls += ' phase-' + activePh.toLowerCase();
        else if (pt.phase) pCls += ' phase-' + pt.phase.toLowerCase();

        var lblY = pt.zone === 'pwr-tb' ? (pt.y + 24) : (pt.zone === 'pwr-ol-top' ? (pt.y + 16) : (pt.y - 10));
        var pOnDark = pt.comp === 'F2';
        var photoPowerTerm = Boolean(contactorIds[pt.comp]);
        parts.push('<g class="wb-term cab-power-term' + (photoPowerTerm ? ' cab-contactor-terminal' : '') + '" data-power-term="' + escapeHtml(pt.id) + '" role="button" tabindex="0" aria-label="ขั้วกำลัง 3 เฟส ' + escapeHtml(pt.id) + '">' +
            '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="13" class="wb-pin-hit"/>' +
            (isSel ? '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="11.5" class="wb-pin-ring"/>' : '') +
            (isTraceEnd ? '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="12.5" class="wb-pin-trace-ring"/>' : '') +
            '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="6.8" class="' + pCls + '"/>' +
            (photoPowerTerm ? renderCabinetScrewSlot(pt.x, pt.y) : '') +
            '<text x="' + pt.x + '" y="' + lblY + '" text-anchor="middle" class="wb-term-label cab-power-label' + (pt.zone === 'pwr-tb' ? ' is-tb' : '') + (pOnDark ? ' is-on-dark' : '') + '">' + escapeHtml(pt.label) + '</text>' +
            '</g>');
    });

    // วาดหัวสกรูขั้วต่อสายควบคุม (Control Terminals)
    layout.terminals.forEach(function (t) {
        if (!isCompPlaced(t.comp)) return;
        var isSelected = selectedTerm === t.id;
        var isTraceEnd = Boolean(tracedWire && (tracedWire.from === t.id || tracedWire.to === t.id));
        var isLive = Boolean(sim.powerOn && sim.liveNodes[t.id]);
        var isNeutral = Boolean(sim.powerOn && !isLive && sim.neutralNodes[t.id]);
        var pinCls = 'wb-pin cab-screw-pin';
        if (isSelected) pinCls += ' is-selected';
        else if (isTraceEnd) pinCls += ' is-traced';
        else if (isLive) pinCls += ' is-live';
        else if (isNeutral) pinCls += ' is-neutral';
        else if (t.role === 'live') pinCls += ' role-live';
        else if (t.role === 'neutral') pinCls += ' role-neutral';

        var photoControlTerm = Boolean(contactorIds[t.comp]);
        // Stagger the coil label above the adjacent power and auxiliary labels.
        var isOverloadTopCtrl = (t.comp === 'F2' || t.comp === 'F3') && /_(95|97)$/.test(t.id);
        var labelY = isOverloadTopCtrl
            ? (t.y + 18)
            : (t.y - (photoControlTerm && /_A2$/.test(t.id) ? 22 : 10));
        var shortLabel = t.zone === 'mid-top' || photoControlTerm
            ? String(t.label).replace(/\s*\((NO|NC|C)\)/g, '')
            : String(t.label);
        // ปุ่มกดบนฝาตู้: ขั้วบนอยู่ใต้ชื่อ/ป้ายย่อยของปุ่ม จึงวางเลขขั้วไว้ข้างขั้วแทนด้านบนเพื่อไม่ให้ทับตัวอักษร
        var labelX = t.x;
        var labelAnchor = 'middle';
        if (t.zone === 'door-top' && !/^H\d/.test(t.comp)) {
            labelX = t.x + 12;
            labelY = t.y + 11;
            labelAnchor = 'start';
        }
        var tOnDark = t.comp === 'F2' || t.comp === 'F3' || t.comp === 'R1' || t.comp === 'R2';
        var cabMeterActive = Boolean(ui && ui.meterActive);
        var isCabRed = cabMeterActive && ui.meterRedTerm === t.id;
        var isCabBlack = cabMeterActive && ui.meterBlackTerm === t.id;
        var meterRingDarkCls = tOnDark ? ' is-on-dark' : '';
        var cabMeterHtml = isCabRed
            ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="8" class="wb-pin-meter-ring is-red' + meterRingDarkCls + '" pointer-events="none"/>' +
              '<g class="wb-meter-tag is-red" pointer-events="none">' +
                  '<rect x="' + (t.x + 7) + '" y="' + (t.y - 10) + '" width="12" height="12" rx="3" class="wb-meter-tag-bg"/>' +
                  '<text x="' + (t.x + 13) + '" y="' + (t.y - 0.5) + '" text-anchor="middle" class="wb-meter-tag-text">R</text>' +
              '</g>'
            : (isCabBlack
                ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="8" class="wb-pin-meter-ring is-black' + meterRingDarkCls + '" pointer-events="none"/>' +
                  '<g class="wb-meter-tag is-black" pointer-events="none">' +
                      '<rect x="' + (t.x + 7) + '" y="' + (t.y - 10) + '" width="12" height="12" rx="3" class="wb-meter-tag-bg"/>' +
                      '<text x="' + (t.x + 13) + '" y="' + (t.y - 0.5) + '" text-anchor="middle" class="wb-meter-tag-text">B</text>' +
                  '</g>'
                : '');
        parts.push('<g class="wb-term' + (photoControlTerm ? ' cab-contactor-terminal' : '') + '" data-term="' + escapeHtml(t.id) + '" role="button" tabindex="0" aria-label="ขั้วต่อ ' + escapeHtml(t.id) + (isCabRed ? ' (สายแดง R)' : (isCabBlack ? ' (สายดำ B)' : '')) + '">' +
            (photoControlTerm && shortLabel !== t.label ? '<title>' + escapeHtml(t.label) + '</title>' : '') +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="13" class="wb-pin-hit"/>' +
            (isSelected ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="11" class="wb-pin-ring"/>' : '') +
            (isTraceEnd ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="12" class="wb-pin-trace-ring"/>' : '') +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="6" class="' + pinCls + '"/>' +
            cabMeterHtml +
            (photoControlTerm ? renderCabinetScrewSlot(t.x, t.y) : '') +
            '<text x="' + labelX + '" y="' + labelY + '" text-anchor="' + labelAnchor + '" class="wb-term-label cab-term-label' + (tOnDark ? ' is-on-dark' : '') + (isTraceEnd ? ' is-traced' : '') + '">' + escapeHtml(shortLabel) + '</text>' +
            '</g>');
    });

    // มอเตอร์ 3 เฟสขนาดกะทัดรัดด้านล่างขวาของฝาตู้ (แสดงผลร่วมกับวงจรกำลัง 3 เฟสจริง!)
    var mx = 800;
    var my = 690;
    var motorCls = 'wb-motor-ring';
    var rotorCls = 'wb-rotor cab-rotor';
    var motorStatus = 'STOPPED';
    var motorSub = 'มอเตอร์หยุดนิ่ง';
    var pwrLineText = !sim.powerOn
        ? 'วงจรกำลัง 3~: ปิดเบรกเกอร์ (' + powerWires.length + ' เส้น)'
        : (powerSim.phaseShort
            ? '3~ POWER: ลัดวงจรเฟส (PHASE SHORT)!'
            : (powerSim.powerState === 'FWD_3PHASE' || powerSim.powerState === 'REV_3PHASE' || powerSim.powerState === 'STAR_3PHASE' || powerSim.powerState === 'DELTA_3PHASE'
                ? '3~ POWER: จ่ายไฟครบ 3 เฟส (' + powerSim.powerState + ')'
                : (powerSim.powerState === 'PHASE_LOSS'
                    ? '3~ POWER: ขาดเฟส! (ตรวจสาย L1-L2-L3)'
                    : '3~ POWER: ยังไม่มีไฟออก Terminal Block')));

    var ctrlWantsRun = sim.motorMode === 'RUN' || sim.motorMode === 'FWD' || sim.motorMode === 'REV' ||
        sim.motorMode === 'STAR' || sim.motorMode === 'DELTA' || sim.motorMode === 'PUMP_RUN' ||
        sim.motorMode === 'PUMP1_RUN' || sim.motorMode === 'PUMP2_RUN' || sim.motorMode === 'BRAKING' ||
        sim.motorMode === 'COMP_RUN' || sim.motorMode === 'JOG' ||
        sim.motorMode === 'SEQ_M1' || sim.motorMode === 'SEQ_BOTH' || sim.motorMode === 'SEQ_STOP_WAIT' || sim.motorMode === 'SEQ_M2_ONLY';
    var powerReady = powerSim.powerState === 'FWD_3PHASE' || powerSim.powerState === 'REV_3PHASE' ||
        powerSim.powerState === 'STAR_3PHASE' || powerSim.powerState === 'DELTA_3PHASE' ||
        powerSim.powerState === 'SEQ_M1_3PHASE' || powerSim.powerState === 'SEQ_BOTH_3PHASE';

    if (sim.motorMode === 'POWER_OFF') { motorStatus = 'POWER OFF'; motorSub = 'เบรกเกอร์ปิด (โหมดต่อสาย)'; }
    else if (sim.motorMode === 'SHORT_CIRCUIT' || powerSim.phaseShort) { motorCls += ' is-danger'; motorStatus = 'SHORT CIRCUIT!'; motorSub = powerSim.phaseShort ? 'ลัดวงจรระหว่างเฟส 380V!' : 'ลัดวงจร L ชน N!'; }
    else if (sim.motorMode === 'PHASE_SHORT') { motorCls += ' is-danger'; motorStatus = 'PHASE SHORT!'; motorSub = 'ลัดวงจรเฟส (ขาด Interlock)'; }
    else if (sim.motorMode === 'OVERLOAD') { motorCls += ' is-danger'; motorStatus = 'OVERLOAD TRIP'; motorSub = 'F2 ตัดวงจรป้องกันมอเตอร์'; }
    else if (sim.motorMode === 'DRY_RUN_ALARM') { motorCls += ' is-danger'; motorStatus = 'DRY-RUN ALARM!'; motorSub = 'น้ำแห้งเกินเวลา — T1 ตัดปั๊มแล้ว'; }
    else if (ctrlWantsRun && !powerReady) { motorCls += ' is-amber'; motorStatus = 'NO 3~ POWER'; motorSub = 'คอยล์ทำงานแล้ว แต่ยังไม่ได้ต่อสายกำลัง 3 เฟสครบ'; }
    else if (sim.motorMode === 'PUMP_RUN') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = 'PUMP RUNNING'; motorSub = 'ปั๊มน้ำกำลังสูบทำงาน (3~ 380V)'; }
    else if (sim.motorMode === 'COMP_RUN') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = 'COMPRESSOR RUN'; motorSub = 'ปั๊มลมกำลังอัดลม (3~ 380V)'; }
    else if (sim.motorMode === 'STAR') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'STAR (Y) START'; motorSub = 'สตาร์ทลดกระแส 1/3'; }
    else if (sim.motorMode === 'JOG') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'JOGGING'; motorSub = 'หมุนชั่วคราว (ปล่อยหยุด)'; }
    else if (sim.motorMode === 'SEQ_M1') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'M1 RUN · WAIT M2'; motorSub = 'สายพาน 1 เดิน · รอ Timer T1'; }
    else if (sim.motorMode === 'SEQ_BOTH') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = 'M1 + M2 RUNNING'; motorSub = 'สายพานทั้ง 2 ตัวทำงานครบ (3~ 380V)'; }
    else if (sim.motorMode === 'SEQ_STOP_WAIT') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'M2 STOP · M1 WAIT'; motorSub = 'รอ Timer T1 หยุด M1'; }
    else if (sim.motorMode === 'SEQ_M2_ONLY') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'M2 ONLY'; motorSub = 'M2 เดิน · รอ M1'; }
    else if (sim.motorMode === 'PUMP1_RUN') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = 'PUMP 1 RUNNING'; motorSub = 'ปั๊มน้ำ 1 กำลังทำงาน (3~ 380V)'; }
    else if (sim.motorMode === 'PUMP2_RUN') { motorCls += ' is-cyan'; rotorCls += ' spin-fast'; motorStatus = 'PUMP 2 RUNNING'; motorSub = 'ปั๊มน้ำ 2 กำลังทำงาน (3~ 380V)'; }
    else if (sim.motorMode === 'BRAKING') { motorCls += ' is-amber'; rotorCls += ' spin-rev'; motorStatus = 'BRAKING (K2)'; motorSub = 'กำลังเบรกมอเตอร์ · รอ T1'; }
    else if (sim.motorMode === 'DELTA' || sim.motorMode === 'RUN') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = sim.motorMode === 'DELTA' ? 'DELTA (Δ) RUN' : 'RUNNING (DOL)'; motorSub = 'เดินเครื่องเต็มพิกัด (3~ 380V)'; }
    else if (sim.motorMode === 'FWD') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = 'FORWARD (CW)'; motorSub = 'หมุนเดินหน้าตามเข็ม'; }
    else if (sim.motorMode === 'REV') { motorCls += ' is-cyan'; rotorCls += ' spin-rev'; motorStatus = 'REVERSE (CCW)'; motorSub = 'หมุนถอยหลังทวนเข็ม'; }
    else if (sim.motorMode === 'NO_WINDING') { motorCls += ' is-amber'; motorStatus = 'K1 ONLY'; motorSub = 'ยังไม่มี K3/K2 ปิดปลายขดลวด'; }

    parts.push('<rect x="716" y="612" width="480" height="156" rx="10" class="wb-motor-panel"/>');
    parts.push('<circle cx="' + mx + '" cy="' + my + '" r="48" class="' + motorCls + '"/>');
    parts.push('<g class="' + rotorCls + '" style="transform-origin: ' + mx + 'px ' + my + 'px;">' +
        '<circle cx="' + mx + '" cy="' + my + '" r="35" class="wb-rotor-dashed"/>' +
        '<line x1="' + mx + '" y1="' + (my - 35) + '" x2="' + mx + '" y2="' + (my - 20) + '" class="wb-rotor-mark"/>' +
        '</g>');
    parts.push('<text x="' + mx + '" y="' + (my + 6) + '" text-anchor="middle" class="wb-motor-m">M 3~</text>');
    parts.push('<text x="876" y="652" class="wb-comp-title">' + escapeHtml(lesson.motorTitle || 'มอเตอร์ 3 เฟส') + '</text>');
    parts.push('<text x="876" y="678" class="wb-motor-status">' + escapeHtml(motorStatus) + '</text>');
    parts.push('<text x="876" y="700" class="wb-comp-sub">' + escapeHtml(motorSub) + '</text>');
    parts.push('<text x="876" y="724" class="cab-pwr-status">' + escapeHtml(pwrLineText) + '</text>');
    parts.push('<text x="876" y="748" class="cab-comp-sub cab-motor-note">ขั้วสีทอง = สายกำลัง 3~ · ขั้วสีเงิน = สายควบคุม 220V</text>');

    return '<svg class="workbench-svg cabinet-svg" viewBox="0 0 1240 820" aria-label="ตู้คอนโทรลเสมือนจริง 2 ฝั่ง">' + parts.join('') + '</svg>';
}

// <<< src/ui/cabinet_svg.js <<<

// >>> src/ui/diagram_svg.js >>>
// ==============================================================
// MotorControl_Sim - UI: Single Line & Control Diagram SVG Renderer
// วาดแบบวงจรมาตรฐาน (Single-Line Power 3~ + Control Ladder 220VAC)
// เพื่อให้นักเรียนใช้วิเคราะห์รายการอุปกรณ์ก่อนเบิกจากห้องเครื่องมือ
// ==============================================================

function sldLine(x1, y1, x2, y2, cls) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" class="' + (cls || 'sld-wire') + '"/>';
}

function sldDot(x, y) {
    return '<circle cx="' + x + '" cy="' + y + '" r="3.5" class="sld-node"/>';
}

function sldSlash3(x, y) {
    return '<g class="sld-slash3">' +
        '<line x1="' + (x - 7) + '" y1="' + (y + 4) + '" x2="' + (x + 7) + '" y2="' + (y - 4) + '"/>' +
        '<line x1="' + (x - 7) + '" y1="' + (y + 10) + '" x2="' + (x + 7) + '" y2="' + (y + 2) + '"/>' +
        '<line x1="' + (x - 7) + '" y1="' + (y + 16) + '" x2="' + (x + 7) + '" y2="' + (y + 8) + '"/>' +
    '</g>';
}

// หน้าสัมผัสแนวตั้ง NO (ช่วง y-18 ถึง y+18)
function sldVContactNO(x, y, label, pins) {
    return '<g class="sld-sym">' +
        sldLine(x, y - 18, x, y - 8) +
        sldLine(x, y + 8, x, y + 18) +
        '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + (x - 10) + '" y2="' + (y - 7) + '" class="sld-contact-arm"/>' +
        '<text x="' + (x + 12) + '" y="' + (y - 2) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
        (pins ? '<text x="' + (x + 12) + '" y="' + (y + 11) + '" class="sld-pin">' + escapeHtml(pins) + '</text>' : '') +
    '</g>';
}

// หน้าสัมผัสแนวตั้ง NC (ช่วง y-18 ถึง y+18)
function sldVContactNC(x, y, label, pins) {
    return '<g class="sld-sym">' +
        sldLine(x, y - 18, x, y - 8) +
        sldLine(x, y + 8, x, y + 18) +
        '<line x1="' + (x - 6) + '" y1="' + (y - 8) + '" x2="' + (x + 4) + '" y2="' + (y - 8) + '" class="sld-wire"/>' +
        '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + (x - 7) + '" y2="' + (y - 10) + '" class="sld-contact-arm is-nc"/>' +
        '<text x="' + (x + 12) + '" y="' + (y - 2) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
        (pins ? '<text x="' + (x + 12) + '" y="' + (y + 11) + '" class="sld-pin">' + escapeHtml(pins) + '</text>' : '') +
    '</g>';
}

// คอยล์สี่เหลี่ยม IEC (ศูนย์กลางที่ x, y ขนาด 56x32)
function sldCoil(x, y, label, sub) {
    return '<g class="sld-sym">' +
        '<rect x="' + (x - 28) + '" y="' + (y - 16) + '" width="56" height="32" rx="4" class="sld-coil-box"/>' +
        '<text x="' + x + '" y="' + (y + 4) + '" text-anchor="middle" class="sld-coil-text">' + escapeHtml(label) + '</text>' +
        '<text x="' + (x + 6) + '" y="' + (y - 20) + '" class="sld-pin">A1</text>' +
        '<text x="' + (x + 6) + '" y="' + (y + 27) + '" class="sld-pin">A2</text>' +
        (sub ? '<text x="' + (x + 33) + '" y="' + (y + 4) + '" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
    '</g>';
}

// คอยล์ Timer (IEC มีช่อง X ด้านซ้าย)
function sldTimerCoil(x, y, label, sub) {
    return '<g class="sld-sym">' +
        '<rect x="' + (x - 30) + '" y="' + (y - 16) + '" width="60" height="32" rx="4" class="sld-coil-box is-timer"/>' +
        '<line x1="' + (x - 14) + '" y1="' + (y - 16) + '" x2="' + (x - 14) + '" y2="' + (y + 16) + '" class="sld-wire"/>' +
        '<line x1="' + (x - 30) + '" y1="' + (y - 16) + '" x2="' + (x - 14) + '" y2="' + (y + 16) + '" class="sld-wire"/>' +
        '<line x1="' + (x - 14) + '" y1="' + (y - 16) + '" x2="' + (x - 30) + '" y2="' + (y + 16) + '" class="sld-wire"/>' +
        '<text x="' + (x + 8) + '" y="' + (y + 4) + '" text-anchor="middle" class="sld-coil-text">' + escapeHtml(label) + '</text>' +
        '<text x="' + (x + 6) + '" y="' + (y - 20) + '" class="sld-pin">A1</text>' +
        '<text x="' + (x + 6) + '" y="' + (y + 27) + '" class="sld-pin">A2</text>' +
        (sub ? '<text x="' + (x + 35) + '" y="' + (y + 4) + '" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
    '</g>';
}

// หลอดไฟสัญญาณ IEC (วงกลมกากบาท ป้ายชื่ออยู่ด้านขวาไม่ทับเส้นแนวตั้ง)
function sldLamp(x, y, label, color, sub) {
    var r = 16;
    var d = 11;
    return '<g class="sld-sym">' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" class="sld-lamp-circle color-' + escapeHtml(color || 'green') + '"/>' +
        '<line x1="' + (x - d) + '" y1="' + (y - d) + '" x2="' + (x + d) + '" y2="' + (y + d) + '" class="sld-lamp-x"/>' +
        '<line x1="' + (x + d) + '" y1="' + (y - d) + '" x2="' + (x - d) + '" y2="' + (y + d) + '" class="sld-lamp-x"/>' +
        '<text x="' + (x + 21) + '" y="' + (y - 1) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
        (sub ? '<text x="' + (x + 21) + '" y="' + (y + 12) + '" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
    '</g>';
}

// สัญลักษณ์ Overload Relay ใน Single Line Power
function sldPowerOL(x, y, label) {
    return '<g class="sld-sym">' +
        '<rect x="' + (x - 16) + '" y="' + (y - 16) + '" width="32" height="32" rx="4" class="sld-power-box"/>' +
        '<polyline points="' + (x - 8) + ',' + (y - 9) + ' ' + (x - 8) + ',' + (y - 3) + ' ' + (x + 4) + ',' + (y - 3) + ' ' + (x + 4) + ',' + (y + 4) + ' ' + (x - 6) + ',' + (y + 4) + ' ' + (x - 6) + ',' + (y + 10) + '" class="sld-ol-wave"/>' +
        '<text x="' + (x + 24) + '" y="' + (y + 4) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
    '</g>';
}

// สัญลักษณ์มอเตอร์ 3 เฟส
function sldMotor(x, y, title, sub) {
    return '<g class="sld-sym">' +
        '<circle cx="' + x + '" cy="' + y + '" r="28" class="sld-motor-circle"/>' +
        '<text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" class="sld-motor-text">M 3~</text>' +
        '<text x="' + x + '" y="' + (y + 44) + '" text-anchor="middle" class="sld-label">' + escapeHtml(title) + '</text>' +
        (sub ? '<text x="' + x + '" y="' + (y + 57) + '" text-anchor="middle" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
    '</g>';
}

// โครงหลักของ Single Line + Control Frame
function buildDiagramFrame(title, powerContent, controlContent) {
    return '<svg class="sld-svg" viewBox="0 0 1120 560" role="img" aria-label="Single Line Diagram ' + escapeHtml(title) + '">' +
        '<rect x="6" y="6" width="1108" height="548" rx="12" class="sld-board"/>' +
        // โซนซ้าย: Power Single-Line Diagram
        '<rect x="20" y="20" width="290" height="470" rx="8" class="sld-zone"/>' +
        '<text x="165" y="44" text-anchor="middle" class="sld-zone-title">POWER SINGLE-LINE (3~ 380V)</text>' +
        powerContent +
        // โซนขวา: Control Circuit Diagram
        '<rect x="326" y="20" width="774" height="470" rx="8" class="sld-zone"/>' +
        '<text x="713" y="44" text-anchor="middle" class="sld-zone-title">CONTROL CIRCUIT DIAGRAM (220VAC · 1~)</text>' +
        // รางไฟบน L และล่าง N
        sldLine(350, 72, 1076, 72, 'sld-rail-live') +
        '<text x="350" y="65" class="sld-rail-label is-live">L (220VAC)</text>' +
        sldLine(350, 456, 1076, 456, 'sld-rail-neutral') +
        '<text x="350" y="474" class="sld-rail-label is-neutral">N (0V Neutral)</text>' +
        controlContent +
        // แถบคำอธิบายสัญลักษณ์ด้านล่าง
        '<rect x="20" y="502" width="1080" height="40" rx="6" class="sld-legend-bar"/>' +
        '<text x="36" y="526" class="sld-legend-text">' +
            'สัญลักษณ์มาตรฐาน:   /// = สายไฟ 3 เฟส   ·   NO = หน้าสัมผัสปกติเปิด   ·   NC = หน้าสัมผัสปกติปิด   ·   [K] = คอยล์ Magnetic Contactor   ·   [X|T1] = On-Delay Timer   ·   (⊗) = Pilot Lamp (H1 เขียว / H2 แดง / H3 เหลือง / H4 ALARM)' +
        '</text>' +
    '</svg>';
}

function sldStateTag(x, y, text, cls) {
    var w = Math.max(32, String(text).length * 7.4 + 10);
    var h = 16;
    return '<g class="sld-state-tag ' + escapeHtml(cls || '') + '">' +
        '<rect x="' + (x - w / 2) + '" y="' + (y - h / 2) + '" width="' + w + '" height="' + h + '" rx="3.5" class="sld-state-bg"/>' +
        '<text x="' + x + '" y="' + (y + 3.8) + '" text-anchor="middle" class="sld-state-text">' + escapeHtml(text) + '</text>' +
    '</g>';
}

function sldNetBadge(x, y, num) {
    if (num === undefined || num === null || num === '') return '';
    var txt = String(num);
    var w = Math.max(20, txt.length * 8 + 10);
    var h = 18;
    return '<g class="sld-net-badge" data-sld-net="' + escapeHtml(txt) + '">' +
        '<rect x="' + (x - w / 2) + '" y="' + (y - h / 2) + '" width="' + w + '" height="' + h + '" rx="9" class="sld-net-rect"/>' +
        '<text x="' + x + '" y="' + (y + 3.8) + '" text-anchor="middle" class="sld-net-text">' + escapeHtml(txt) + '</text>' +
    '</g>';
}

// หน้าสัมผัสแนวตั้ง NO แบบแสดงสถานะสด (เฉพาะเมื่อส่ง stateObj)
function sldVContactNOLive(x, y, label, pins, id, isClosed) {
    var stateText = isClosed ? 'CLOSED' : 'OPEN';
    var arm = isClosed
        ? '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + x + '" y2="' + (y - 8) + '" class="sld-contact-arm is-closed"/>'
        : '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + (x - 10) + '" y2="' + (y - 7) + '" class="sld-contact-arm is-open"/>';
    return '<g class="sld-sym sld-live-item is-' + (isClosed ? 'closed' : 'open') + '" data-sld-id="' + escapeHtml(id) + '" data-sld-state="' + escapeHtml(stateText) + '">' +
        sldLine(x, y - 18, x, y - 8) +
        sldLine(x, y + 8, x, y + 18) +
        arm +
        '<text x="' + (x + 12) + '" y="' + (y - 7) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
        (pins ? '<text x="' + (x + 12) + '" y="' + (y + 4) + '" class="sld-pin">' + escapeHtml(pins) + '</text>' : '') +
        sldStateTag(x + 40, y + 19, stateText, isClosed ? 'is-closed' : 'is-open') +
    '</g>';
}

// หน้าสัมผัสแนวตั้ง NC แบบแสดงสถานะสด (คงขีด NC ไว้เสมอเพื่อแยก NO กับ NC)
function sldVContactNCLive(x, y, label, pins, id, isClosed) {
    var stateText = isClosed ? 'CLOSED' : 'OPEN';
    var arm = isClosed
        ? '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + x + '" y2="' + (y - 8) + '" class="sld-contact-arm is-nc is-closed"/>'
        : '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + (x - 10) + '" y2="' + (y - 7) + '" class="sld-contact-arm is-nc is-open"/>';
    return '<g class="sld-sym sld-live-item is-' + (isClosed ? 'closed' : 'open') + '" data-sld-id="' + escapeHtml(id) + '" data-sld-state="' + escapeHtml(stateText) + '">' +
        sldLine(x, y - 18, x, y - 8) +
        sldLine(x, y + 8, x, y + 18) +
        '<line x1="' + (x - 6) + '" y1="' + (y - 8) + '" x2="' + (x + 4) + '" y2="' + (y - 8) + '" class="sld-wire"/>' +
        arm +
        '<text x="' + (x + 12) + '" y="' + (y - 7) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
        (pins ? '<text x="' + (x + 12) + '" y="' + (y + 4) + '" class="sld-pin">' + escapeHtml(pins) + '</text>' : '') +
        sldStateTag(x + 40, y + 19, stateText, isClosed ? 'is-closed' : 'is-open') +
    '</g>';
}

function sldCoilLive(x, y, label, sub, id, isOn) {
    var stateText = isOn ? 'ON' : 'OFF';
    return '<g class="sld-sym sld-live-item is-' + (isOn ? 'on' : 'off') + '" data-sld-id="' + escapeHtml(id) + '" data-sld-state="' + escapeHtml(stateText) + '">' +
        '<rect x="' + (x - 28) + '" y="' + (y - 16) + '" width="56" height="32" rx="4" class="sld-coil-box' + (isOn ? ' is-on' : ' is-off') + '"/>' +
        '<text x="' + x + '" y="' + (y + 4) + '" text-anchor="middle" class="sld-coil-text">' + escapeHtml(label) + '</text>' +
        '<text x="' + (x + 6) + '" y="' + (y - 20) + '" class="sld-pin">' + escapeHtml('A1') + '</text>' +
        '<text x="' + (x + 6) + '" y="' + (y + 27) + '" class="sld-pin">' + escapeHtml('A2') + '</text>' +
        (sub ? '<text x="' + (x + 33) + '" y="' + (y + 4) + '" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
        sldStateTag(x - 50, y, stateText, isOn ? 'is-on' : 'is-off') +
    '</g>';
}

function sldLampLive(x, y, label, color, sub, id, isOn) {
    var r = 16;
    var d = 11;
    var stateText = isOn ? 'ON' : 'OFF';
    return '<g class="sld-sym sld-live-item is-' + (isOn ? 'on' : 'off') + '" data-sld-id="' + escapeHtml(id) + '" data-sld-state="' + escapeHtml(stateText) + '">' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" class="sld-lamp-circle color-' + escapeHtml(color || 'green') + (isOn ? ' is-on' : ' is-off') + '"/>' +
        '<line x1="' + (x - d) + '" y1="' + (y - d) + '" x2="' + (x + d) + '" y2="' + (y + d) + '" class="sld-lamp-x"/>' +
        '<line x1="' + (x + d) + '" y1="' + (y - d) + '" x2="' + (x - d) + '" y2="' + (y + d) + '" class="sld-lamp-x"/>' +
        '<text x="' + (x + 21) + '" y="' + (y - 4) + '" class="sld-label">' + escapeHtml(label) + '</text>' +
        (sub ? '<text x="' + (x + 21) + '" y="' + (y + 8) + '" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
        sldStateTag(x + 39, y + 25, stateText, isOn ? 'is-on' : 'is-off') +
    '</g>';
}

function sldMotorLive(x, y, title, sub, powerState) {
    var isRunning = powerState === 'FWD_3PHASE' || powerState === 'REV_3PHASE';
    var isLoss = powerState === 'PHASE_LOSS';
    var isShort = powerState === 'PHASE_SHORT';
    var stateText = isRunning ? 'RUNNING' : (isLoss ? 'PHASE LOSS' : (isShort ? 'PHASE SHORT' : 'STOPPED'));
    var cls = isRunning ? 'is-running' : (isLoss ? 'is-warn' : (isShort ? 'is-danger' : 'is-off'));
    return '<g class="sld-sym sld-live-item ' + cls + '" data-sld-id="MOTOR" data-sld-state="' + escapeHtml(stateText) + '">' +
        '<circle cx="' + x + '" cy="' + y + '" r="28" class="sld-motor-circle ' + cls + '"/>' +
        '<text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" class="sld-motor-text">' + escapeHtml('M 3~') + '</text>' +
        '<text x="' + x + '" y="' + (y + 42) + '" text-anchor="middle" class="sld-label">' + escapeHtml(title) + '</text>' +
        (sub ? '<text x="' + x + '" y="' + (y + 55) + '" text-anchor="middle" class="sld-pin">' + escapeHtml(sub) + '</text>' : '') +
        sldStateTag(x, y + 71, stateText, cls) +
    '</g>';
}

function renderDolDiagram(live) {
    if (!live) {
        var staticPower =
            '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
            sldLine(165, 86, 165, 130, 'sld-power-line') +
            sldSlash3(165, 98) +
            sldVContactNO(165, 148, 'MCCB', 'Q1 3P') +
            sldLine(165, 166, 165, 214, 'sld-power-line') +
            sldVContactNO(165, 232, 'K1 (Main)', '1-2 / 3-4 / 5-6') +
            sldLine(165, 250, 165, 294, 'sld-power-line') +
            sldPowerOL(165, 310, 'F2 (OL)') +
            sldLine(165, 326, 165, 382, 'sld-power-line') +
            sldSlash3(165, 344) +
            sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'DOL Direct On-Line');

        var staticCtrl =
            // แขนงหลัก K1 (x=420) + Self-holding (x=540)
            sldLine(420, 72, 420, 96) +
            sldDot(420, 72) +
            sldVContactNC(420, 114, 'F2 (OL)', '95-96 NC') +
            sldLine(420, 132, 420, 168) +
            sldVContactNC(420, 186, 'S1 (STOP)', '1-2 NC') +
            sldLine(420, 204, 420, 248) +
            sldDot(420, 224) +
            sldVContactNO(420, 266, 'S2 (START)', '3-4 NO') +
            // ขนาน K1 (13-14 NO)
            sldLine(420, 224, 540, 224) +
            sldLine(540, 224, 540, 248) +
            sldVContactNO(540, 266, 'K1', '13-14 NO') +
            sldLine(540, 284, 540, 308) +
            sldLine(420, 308, 540, 308) +
            sldDot(420, 308) +
            // คอยล์ K1
            sldLine(420, 284, 420, 366) +
            sldCoil(420, 382, 'K1', 'Main') +
            sldLine(420, 398, 420, 456) +
            sldDot(420, 456) +

            // แขนง H1 (RUN เขียว) ขนานคอยล์ K1 (x=665)
            sldLine(540, 308, 665, 308) +
            sldDot(540, 308) +
            sldLine(665, 308, 665, 366) +
            sldLamp(665, 382, 'H1 (RUN)', 'green', 'เขียว') +
            sldLine(665, 398, 665, 456) +
            sldDot(665, 456) +

            // แขนง H2 (STOP แดง) ผ่าน K1 NC (x=820)
            sldLine(420, 148, 820, 148) +
            sldDot(420, 148) +
            sldLine(820, 148, 820, 248) +
            sldVContactNC(820, 266, 'K1', '21-22 NC') +
            sldLine(820, 284, 820, 366) +
            sldLamp(820, 382, 'H2 (STOP)', 'red', 'แดง') +
            sldLine(820, 398, 820, 456) +
            sldDot(820, 456) +

            // แขนง H3 (TRIP เหลือง) ผ่าน F2 NO (x=975)
            sldLine(975, 72, 975, 248) +
            sldDot(975, 72) +
            sldVContactNO(975, 266, 'F2 (OL)', '97-98 NO') +
            sldLine(975, 284, 975, 366) +
            sldLamp(975, 382, 'H3 (TRIP)', 'amber', 'เหลือง') +
            sldLine(975, 398, 975, 456) +
            sldDot(975, 456);

        return buildDiagramFrame('DOL Direct On-Line', staticPower, staticCtrl);
    }

    var sim = live.sim || {};
    var coils = sim.coils || {};
    var lamps = sim.lamps || {};
    var contacts = live.contacts || {};
    var powerOn = Boolean(sim.powerOn);
    var k1On = Boolean(coils.K1);
    var isCabinet = live.boardStyle === 'cabinet';
    var powerState = (isCabinet && live.powerSim) ? live.powerSim.powerState : 'POWER_OFF';
    var showNet = Boolean(live.showNetNumbers && live.netMap);
    var netMap = showNet ? live.netMap : {};

    function netOf(termId) {
        if (!showNet || !Object.prototype.hasOwnProperty.call(netMap, termId)) return '';
        return netMap[termId];
    }

    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">' + escapeHtml('3~ 380VAC 50Hz (L1, L2, L3)') + '</text>' +
        sldLine(165, 86, 165, 130, 'sld-power-line') +
        sldSlash3(165, 98) +
        sldVContactNOLive(165, 148, 'MCCB', 'Q1 3P', 'Q1', powerOn) +
        sldLine(165, 166, 165, 214, 'sld-power-line') +
        sldVContactNOLive(165, 232, 'K1 (Main)', '1-2 / 3-4 / 5-6', 'K1_POWER', k1On) +
        sldLine(165, 250, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        (isCabinet
            ? sldMotorLive(165, 410, 'มอเตอร์ 3 เฟส', 'DOL Direct On-Line', powerState)
            : sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'DOL Direct On-Line'));

    var ctrl =
        // ป้ายกำกับว่าเป็นแบบอ้างอิง ไม่ได้วาดจากสายที่ผู้เรียนต่อ
        '<text x="1076" y="62" text-anchor="end" class="sld-ref-badge" data-sld-ref-badge="1">' + escapeHtml('แบบอ้างอิง - ไม่ได้วาดจากสายที่ผู้เรียนต่อ') + '</text>' +
        // แขนงหลัก K1 (x=420) + Self-holding (x=540)
        sldLine(420, 72, 420, 96) +
        sldDot(420, 72) +
        sldVContactNCLive(420, 114, 'F2 (OL)', '95-96 NC', 'c_F2', Boolean(contacts.c_F2)) +
        sldLine(420, 132, 420, 168) +
        sldVContactNCLive(420, 186, 'S1 (STOP)', '1-2 NC', 'c_S1', Boolean(contacts.c_S1)) +
        sldLine(420, 204, 420, 248) +
        sldDot(420, 224) +
        sldVContactNOLive(420, 266, 'S2 (START)', '3-4 NO', 'c_S2', Boolean(contacts.c_S2)) +
        // ขนาน K1 (13-14 NO)
        sldLine(420, 224, 540, 224) +
        sldLine(540, 224, 540, 248) +
        sldVContactNOLive(540, 266, 'K1', '13-14 NO', 'c_K1_NO', Boolean(contacts.c_K1_NO)) +
        sldLine(540, 284, 540, 308) +
        sldLine(420, 308, 540, 308) +
        sldDot(420, 308) +
        // คอยล์ K1
        sldLine(420, 284, 420, 366) +
        sldCoilLive(420, 382, 'K1', 'Main', 'K1', k1On) +
        sldLine(420, 398, 420, 456) +
        sldDot(420, 456) +

        // แขนง H1 (RUN เขียว) ขนานคอยล์ K1 (x=665)
        sldLine(540, 308, 665, 308) +
        sldDot(540, 308) +
        sldLine(665, 308, 665, 366) +
        sldLampLive(665, 382, 'H1 (RUN)', 'green', 'เขียว', 'H1', Boolean(lamps.H1)) +
        sldLine(665, 398, 665, 456) +
        sldDot(665, 456) +

        // แขนง H2 (STOP แดง) ผ่าน K1 NC (x=820)
        sldLine(420, 148, 820, 148) +
        sldDot(420, 148) +
        sldLine(820, 148, 820, 248) +
        sldVContactNCLive(820, 266, 'K1', '21-22 NC', 'c_K1_NC', Boolean(contacts.c_K1_NC)) +
        sldLine(820, 284, 820, 366) +
        sldLampLive(820, 382, 'H2 (STOP)', 'red', 'แดง', 'H2', Boolean(lamps.H2)) +
        sldLine(820, 398, 820, 456) +
        sldDot(820, 456) +

        // แขนง H3 (TRIP เหลือง) ผ่าน F2 NO (x=975)
        sldLine(975, 72, 975, 248) +
        sldDot(975, 72) +
        sldVContactNOLive(975, 266, 'F2 (OL)', '97-98 NO', 'c_F2_NO', Boolean(contacts.c_F2_NO)) +
        sldLine(975, 284, 975, 366) +
        sldLampLive(975, 382, 'H3 (TRIP)', 'amber', 'เหลือง', 'H3', Boolean(lamps.H3)) +
        sldLine(975, 398, 975, 456) +
        sldDot(975, 456);

    if (showNet) {
        ctrl +=
            sldNetBadge(420, 84, netOf('L')) +
            sldNetBadge(975, 160, netOf('F2_97')) +
            sldNetBadge(620, 148, netOf('F2_96')) +
            sldNetBadge(480, 224, netOf('S1_2')) +
            sldNetBadge(602, 308, netOf('S2_4')) +
            sldNetBadge(820, 326, netOf('K1_22')) +
            sldNetBadge(975, 326, netOf('F2_98')) +
            sldNetBadge(542, 456, netOf('N'));
    }

    return buildDiagramFrame('DOL Direct On-Line', power, ctrl);
}

function renderFwdRevDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 182, 'sld-power-line') +
        // แยก 2 แขนง K1 (FWD) และ K2 (REV)
        sldLine(100, 182, 230, 182, 'sld-power-line') +
        sldDot(165, 182) +
        sldLine(100, 182, 100, 206, 'sld-power-line') +
        sldVContactNO(100, 224, 'K1', 'FWD') +
        sldLine(100, 242, 100, 274, 'sld-power-line') +
        sldLine(230, 182, 230, 206, 'sld-power-line') +
        sldVContactNO(230, 224, 'K2', 'REV') +
        sldLine(230, 242, 230, 274, 'sld-power-line') +
        // เส้นประ Interlock
        '<line x1="115" y1="224" x2="215" y2="224" class="sld-interlock"/>' +
        '<text x="165" y="218" text-anchor="middle" class="sld-pin">Interlock</text>' +
        sldLine(100, 274, 230, 274, 'sld-power-line') +
        sldDot(165, 274) +
        sldLine(165, 274, 165, 298, 'sld-power-line') +
        sldPowerOL(165, 314, 'F2 (OL)') +
        sldLine(165, 330, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'สลับเฟส FWD / REV');

    var ctrl =
        // แขนงร่วม F2 -> S1 (x=390)
        sldLine(390, 72, 390, 92) +
        sldDot(390, 72) +
        sldVContactNC(390, 110, 'F2', '95-96') +
        sldLine(390, 128, 390, 152) +
        sldVContactNC(390, 170, 'S1', 'STOP 1-2') +
        sldLine(390, 188, 390, 218) +
        // แขนง FWD (K1): x=390 + ขนาน x=475
        sldDot(390, 202) +
        sldLine(390, 202, 575, 202) +
        sldVContactNO(390, 236, 'S2', 'FWD 3-4') +
        sldLine(475, 202, 475, 218) +
        sldDot(475, 202) +
        sldVContactNO(475, 236, 'K1', '13-14') +
        sldLine(475, 254, 475, 272) +
        sldLine(390, 272, 475, 272) +
        sldDot(390, 272) +
        sldLine(390, 254, 390, 294) +
        sldVContactNC(390, 312, 'K2', '21-22 NC') +
        sldLine(390, 330, 390, 366) +
        sldCoil(390, 382, 'K1', 'FWD') +
        sldLine(390, 398, 390, 456) +
        sldDot(390, 456) +

        // แขนง REV (K2): x=575 + ขนาน x=660
        sldLine(575, 202, 575, 218) +
        sldDot(575, 202) +
        sldLine(575, 202, 660, 202) +
        sldVContactNO(575, 236, 'S3', 'REV 3-4') +
        sldLine(660, 202, 660, 218) +
        sldVContactNO(660, 236, 'K2', '13-14') +
        sldLine(660, 254, 660, 272) +
        sldLine(575, 272, 660, 272) +
        sldDot(575, 272) +
        sldLine(575, 254, 575, 294) +
        sldVContactNC(575, 312, 'K1', '21-22 NC') +
        sldLine(575, 330, 575, 366) +
        sldCoil(575, 382, 'K2', 'REV') +
        sldLine(575, 398, 575, 456) +
        sldDot(575, 456) +

        // แขนง H1 (RUN) ผ่าน K1 NO || K2 NO (x=765, 835)
        sldLine(390, 140, 915, 140) +
        sldDot(390, 140) +
        sldLine(765, 140, 765, 218) +
        sldDot(765, 140) +
        sldVContactNO(765, 236, 'K1', '43-44') +
        sldLine(835, 140, 835, 218) +
        sldDot(835, 140) +
        sldVContactNO(835, 236, 'K2', '43-44') +
        sldLine(765, 254, 765, 280) +
        sldLine(835, 254, 835, 280) +
        sldLine(765, 280, 835, 280) +
        sldLine(765, 280, 765, 366) +
        sldLamp(765, 382, 'H1', 'green', 'RUN') +
        sldLine(765, 398, 765, 456) +
        sldDot(765, 456) +

        // แขนง H2 (STOP) ผ่าน K1 NC + K2 NC อนุกรม (x=915)
        sldLine(915, 140, 915, 200) +
        sldVContactNC(915, 218, 'K1', '31-32') +
        sldLine(915, 236, 915, 270) +
        sldVContactNC(915, 288, 'K2', '31-32') +
        sldLine(915, 306, 915, 366) +
        sldLamp(915, 382, 'H2', 'red', 'STOP') +
        sldLine(915, 398, 915, 456) +
        sldDot(915, 456) +

        // แขนง H3 (TRIP) ผ่าน F2 NO (x=1020)
        sldLine(1020, 72, 1020, 240) +
        sldDot(1020, 72) +
        sldVContactNO(1020, 258, 'F2', '97-98') +
        sldLine(1020, 276, 1020, 366) +
        sldLamp(1020, 382, 'H3', 'amber', 'TRIP') +
        sldLine(1020, 398, 1020, 456) +
        sldDot(1020, 456);

    return buildDiagramFrame('Forward / Reverse', power, ctrl);
}

function renderStarDeltaDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz</text>' +
        sldLine(165, 86, 165, 114, 'sld-power-line') +
        sldSlash3(165, 90) +
        sldVContactNO(165, 132, 'MCCB', 'Q1 3P') +
        sldLine(165, 150, 165, 174, 'sld-power-line') +
        sldVContactNO(165, 192, 'K1 (Main)', 'Line') +
        sldLine(165, 210, 165, 234, 'sld-power-line') +
        sldPowerOL(165, 250, 'F2 (OL)') +
        sldLine(165, 266, 165, 294, 'sld-power-line') +
        sldMotor(165, 322, 'มอเตอร์ 6 ขั้ว', 'U1-V1-W1 / U2-V2-W2') +
        // ขดลวดด้านล่างแยกเข้า K2 (Delta) และ K3 (Star)
        sldLine(110, 384, 220, 384, 'sld-power-line') +
        sldLine(110, 384, 110, 402, 'sld-power-line') +
        sldVContactNO(110, 420, 'K2', 'Delta Δ') +
        sldLine(220, 384, 220, 402, 'sld-power-line') +
        sldVContactNO(220, 420, 'K3', 'Star Y') +
        '<line x1="205" y1="444" x2="235" y2="444" class="sld-power-line"/>' +
        '<text x="220" y="460" text-anchor="middle" class="sld-pin">จุดร่วม Y</text>';

    var ctrl =
        // แขนงหลัก K1 (x=390) + ขนาน K1 13-14 (x=475) + Timer T1 (x=555)
        sldLine(390, 72, 390, 92) +
        sldDot(390, 72) +
        sldVContactNC(390, 110, 'F2', '95-96') +
        sldLine(390, 128, 390, 152) +
        sldVContactNC(390, 170, 'S1', 'STOP') +
        sldLine(390, 188, 390, 218) +
        sldDot(390, 202) +
        sldLine(390, 202, 475, 202) +
        sldVContactNO(390, 236, 'S2', 'START') +
        sldLine(475, 202, 475, 218) +
        sldVContactNO(475, 236, 'K1', '13-14') +
        sldLine(475, 254, 475, 272) +
        sldLine(390, 272, 855, 272) +
        sldDot(390, 272) +
        sldLine(390, 254, 390, 366) +
        sldCoil(390, 382, 'K1', 'Main') +
        sldLine(390, 398, 390, 456) +
        sldDot(390, 456) +

        // Timer T1 ขนานหลัง START (x=520)
        sldLine(520, 272, 520, 366) +
        sldDot(520, 272) +
        sldTimerCoil(520, 382, 'T1', 'Timer') +
        sldLine(520, 398, 520, 456) +
        sldDot(520, 456) +

        // แขนง Star K3: T1 NC (15-16) -> K2 NC -> K3 (x=635)
        sldLine(635, 272, 635, 278) +
        sldDot(635, 272) +
        sldVContactNC(635, 296, 'T1', '15-16 NC') +
        sldLine(635, 314, 635, 326) +
        sldVContactNC(635, 344, 'K2', '21-22 NC') +
        sldLine(635, 362, 635, 366) +
        sldCoil(635, 382, 'K3', 'Star Y') +
        sldLine(635, 398, 635, 456) +
        sldDot(635, 456) +

        // แขนง Delta K2: T1 NO (15-18) -> K3 NC -> K2 (x=755)
        sldLine(755, 272, 755, 278) +
        sldDot(755, 272) +
        sldVContactNO(755, 296, 'T1', '15-18 NO') +
        sldLine(755, 314, 755, 326) +
        sldVContactNC(755, 344, 'K3', '21-22 NC') +
        sldLine(755, 362, 755, 366) +
        sldCoil(755, 382, 'K2', 'Delta Δ') +
        sldLine(755, 398, 755, 456) +
        sldDot(755, 456) +

        // H1 (RUN) ขนาน K1 (x=855)
        sldLine(855, 272, 855, 366) +
        sldLamp(855, 382, 'H1', 'green', 'RUN') +
        sldLine(855, 398, 855, 456) +
        sldDot(855, 456) +

        // H2 (STOP) ผ่าน K1 NC (x=945)
        sldLine(390, 140, 945, 140) +
        sldDot(390, 140) +
        sldLine(945, 140, 945, 240) +
        sldVContactNC(945, 258, 'K1', '21-22') +
        sldLine(945, 276, 945, 366) +
        sldLamp(945, 382, 'H2', 'red', 'STOP') +
        sldLine(945, 398, 945, 456) +
        sldDot(945, 456) +

        // H3 (TRIP) ผ่าน F2 NO (x=1030)
        sldLine(1030, 72, 1030, 240) +
        sldDot(1030, 72) +
        sldVContactNO(1030, 258, 'F2', '97-98') +
        sldLine(1030, 276, 1030, 366) +
        sldLamp(1030, 382, 'H3', 'amber', 'TRIP') +
        sldLine(1030, 398, 1030, 456) +
        sldDot(1030, 456);

    return buildDiagramFrame('Star-Delta (Y-Δ)', power, ctrl);
}

function renderWaterPumpDiagram() {
    var power =
        '<text x="165" y="74" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC + 24VAC Sensors</text>' +
        sldLine(105, 84, 105, 114, 'sld-power-line') +
        sldSlash3(105, 88) +
        sldVContactNO(105, 132, 'MCCB', 'Q1') +
        sldLine(105, 150, 105, 182, 'sld-power-line') +
        sldVContactNO(105, 200, 'K1', 'Pump') +
        sldLine(105, 218, 105, 250, 'sld-power-line') +
        sldPowerOL(105, 266, 'F2 (OL)') +
        sldLine(105, 282, 105, 332, 'sld-power-line') +
        sldMotor(105, 360, 'ปั๊มน้ำ 3 เฟส', 'Water Pump') +
        // ฝั่งเซนเซอร์ 24VAC (x=235)
        '<rect x="192" y="102" width="102" height="44" rx="6" class="sld-power-box"/>' +
        '<text x="243" y="121" text-anchor="middle" class="sld-label">220/24VAC</text>' +
        '<text x="243" y="136" text-anchor="middle" class="sld-pin">Transformer</text>' +
        '<rect x="192" y="176" width="102" height="58" rx="6" class="sld-power-box"/>' +
        '<text x="243" y="198" text-anchor="middle" class="sld-label">Flow_SW (s0)</text>' +
        '<text x="243" y="214" text-anchor="middle" class="sld-pin">→ Relay R1</text>' +
        '<rect x="192" y="256" width="102" height="58" rx="6" class="sld-power-box"/>' +
        '<text x="243" y="278" text-anchor="middle" class="sld-label">Float_SW (s1)</text>' +
        '<text x="243" y="294" text-anchor="middle" class="sld-pin">→ Relay R2</text>';

    var ctrl =
        // Selector SE แยก MAN (x=395) และ AUTO (x=590)
        '<rect x="445" y="86" width="110" height="28" rx="6" class="sld-power-box"/>' +
        '<text x="500" y="104" text-anchor="middle" class="sld-label">SE (MAN-OFF-AUTO)</text>' +
        sldLine(500, 72, 500, 86) +
        sldDot(500, 72) +
        // แขนง MAN (x=395)
        sldLine(445, 100, 395, 100) +
        sldLine(395, 100, 395, 128) +
        sldVContactNC(395, 146, 'S1', 'STOP') +
        sldLine(395, 164, 395, 198) +
        sldDot(395, 182) +
        sldLine(395, 182, 470, 182) +
        sldVContactNO(395, 216, 'S2', 'START') +
        sldLine(470, 182, 470, 198) +
        sldVContactNO(470, 216, 'K1', '13-14') +
        sldLine(470, 234, 470, 254) +
        sldLine(395, 254, 575, 254) +
        sldDot(395, 254) +
        // จุดรวมผ่าน OL (95-96) -> K1 + H1
        sldLine(395, 234, 395, 286) +
        sldVContactNC(395, 304, 'OL (F2)', '95-96') +
        sldLine(395, 322, 395, 366) +
        sldCoil(395, 382, 'K1', 'Pump') +
        sldLine(395, 398, 395, 456) +
        sldDot(395, 456) +
        // H1 RUN ขนาน K1 (x=485)
        sldLine(395, 342, 485, 342) +
        sldDot(395, 342) +
        sldLine(485, 342, 485, 366) +
        sldLamp(485, 382, 'H1', 'green', 'RUN') +
        sldLine(485, 398, 485, 456) +
        sldDot(485, 456) +

        // แขนง AUTO (x=575 และ x=655): (T1 8-5 NC || R1 9-5 NO) -> R2 9-5 NO -> จุดรวม OL
        sldLine(555, 100, 745, 100) +
        sldLine(575, 100, 575, 128) +
        sldDot(575, 100) +
        sldVContactNC(575, 146, 'T1', '8-5 NC') +
        sldLine(655, 100, 655, 128) +
        sldDot(655, 100) +
        sldVContactNO(655, 146, 'R1', 'Flow NO') +
        sldLine(575, 164, 575, 182) +
        sldLine(655, 164, 655, 182) +
        sldLine(575, 182, 655, 182) +
        sldLine(575, 182, 575, 198) +
        sldVContactNO(575, 216, 'R2', 'Tank NO') +
        sldLine(575, 234, 575, 254) +

        // แขนง Dry-Run Timer T1 & H4 ALARM (x=745 & x=835)
        sldLine(745, 100, 745, 128) +
        sldVContactNC(745, 146, 'R1', 'Flow NC') +
        sldLine(745, 164, 745, 198) +
        sldVContactNO(745, 216, 'R2', '12-8 NO') +
        sldLine(745, 234, 745, 366) +
        sldTimerCoil(745, 382, 'T1', 'Dry-Run') +
        sldLine(745, 398, 745, 456) +
        sldDot(745, 456) +
        // H4 ALARM (x=845)
        sldLine(745, 268, 845, 268) +
        sldDot(745, 268) +
        sldLine(845, 268, 845, 286) +
        sldVContactNO(845, 304, 'T1', '1-3 NO') +
        sldLine(845, 322, 845, 366) +
        sldLamp(845, 382, 'H4', 'red', 'ALARM') +
        sldLine(845, 398, 845, 456) +
        sldDot(845, 456) +

        // H2 OFF (x=945) & H3 OL (x=1030)
        sldLine(945, 72, 945, 240) +
        sldDot(945, 72) +
        sldVContactNC(945, 258, 'K1', '21-22') +
        sldLine(945, 276, 945, 366) +
        sldLamp(945, 382, 'H2', 'red', 'OFF') +
        sldLine(945, 398, 945, 456) +
        sldDot(945, 456) +

        sldLine(1030, 72, 1030, 240) +
        sldDot(1030, 72) +
        sldVContactNO(1030, 258, 'OL', '97-98') +
        sldLine(1030, 276, 1030, 366) +
        sldLamp(1030, 382, 'H3', 'amber', 'OL') +
        sldLine(1030, 398, 1030, 456) +
        sldDot(1030, 456);

    return buildDiagramFrame('Water Pump MAN/AUTO + Dry-Run', power, ctrl);
}

function renderJoggingDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 130, 'sld-power-line') +
        sldSlash3(165, 98) +
        sldVContactNO(165, 148, 'MCCB', 'Q1 3P') +
        sldLine(165, 166, 165, 214, 'sld-power-line') +
        sldVContactNO(165, 232, 'K1 (Main)', '1-2 / 3-4 / 5-6') +
        sldLine(165, 250, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'RUN / JOG Control');

    var ctrl =
        // แขนงหลัก F2 -> S1 -> S2 (RUN) (x=410)
        sldLine(410, 72, 410, 92) +
        sldDot(410, 72) +
        sldVContactNC(410, 110, 'F2 (OL)', '95-96 NC') +
        sldLine(410, 128, 410, 152) +
        sldVContactNC(410, 170, 'S1 (STOP)', '1-2 NC') +
        sldLine(410, 188, 410, 218) +
        sldDot(410, 200) +
        sldLine(410, 200, 625, 200) +
        sldVContactNO(410, 236, 'S2 (RUN)', '3-4 NO') +
        // แขนง Self-Holding ผ่าน S3(1-2 NC) (x=515)
        sldLine(515, 200, 515, 218) +
        sldDot(515, 200) +
        sldVContactNO(515, 236, 'K1', '13-14 NO') +
        sldLine(515, 254, 515, 274) +
        sldVContactNC(515, 292, 'S3 (JOG)', '1-2 NC') +
        sldLine(515, 310, 515, 330) +
        // แขนง JOG ตรงผ่าน S3(3-4 NO) (x=625)
        sldLine(625, 200, 625, 218) +
        sldVContactNO(625, 236, 'S3 (JOG)', '3-4 NO') +
        sldLine(625, 254, 625, 330) +
        '<line x1="530" y1="292" x2="612" y2="236" class="sld-interlock"/>' +
        // รวมเข้าคอยล์ K1 และ H1
        sldLine(410, 330, 725, 330) +
        sldDot(410, 330) +
        sldDot(515, 330) +
        sldDot(625, 330) +
        sldLine(410, 254, 410, 366) +
        sldCoil(410, 382, 'K1', 'Main') +
        sldLine(410, 398, 410, 456) +
        sldDot(410, 456) +
        // H1 (RUN)
        sldLine(725, 330, 725, 366) +
        sldLamp(725, 382, 'H1', 'green', 'RUN') +
        sldLine(725, 398, 725, 456) +
        sldDot(725, 456) +
        // H2 (STOP)
        sldLine(410, 140, 860, 140) +
        sldDot(410, 140) +
        sldLine(860, 140, 860, 240) +
        sldVContactNC(860, 258, 'K1', '21-22 NC') +
        sldLine(860, 276, 860, 366) +
        sldLamp(860, 382, 'H2', 'red', 'STOP') +
        sldLine(860, 398, 860, 456) +
        sldDot(860, 456) +
        // H3 (TRIP)
        sldLine(995, 72, 995, 240) +
        sldDot(995, 72) +
        sldVContactNO(995, 258, 'F2', '97-98 NO') +
        sldLine(995, 276, 995, 366) +
        sldLamp(995, 382, 'H3', 'amber', 'TRIP') +
        sldLine(995, 398, 995, 456) +
        sldDot(995, 456);

    return buildDiagramFrame('Jogging / Inching Control', power, ctrl);
}

function renderSequentialDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC (M1 → M2)</text>' +
        sldLine(165, 86, 165, 114, 'sld-power-line') +
        sldSlash3(165, 90) +
        sldVContactNO(165, 132, 'MCCB', 'Q1 3P') +
        sldLine(165, 150, 165, 182, 'sld-power-line') +
        sldLine(100, 182, 230, 182, 'sld-power-line') +
        sldDot(165, 182) +
        // M1 (ซ้าย)
        sldLine(100, 182, 100, 210, 'sld-power-line') +
        sldVContactNO(100, 228, 'K1', 'M1') +
        sldLine(100, 246, 100, 286, 'sld-power-line') +
        sldPowerOL(100, 302, 'F2') +
        sldLine(100, 318, 100, 372, 'sld-power-line') +
        sldMotor(100, 400, 'Motor 1', 'U1-V1-W1') +
        // M2 (ขวา)
        sldLine(230, 182, 230, 210, 'sld-power-line') +
        sldVContactNO(230, 228, 'K2', 'M2') +
        sldLine(230, 246, 230, 372, 'sld-power-line') +
        sldMotor(230, 400, 'Motor 2', 'U2-V2-W2');

    var ctrl =
        // แขนงหลัก M1 (K1) + Self-holding + Timer T1 -> M2 (K2)
        sldLine(395, 72, 395, 92) +
        sldDot(395, 72) +
        sldVContactNC(395, 110, 'F2', '95-96') +
        sldLine(395, 128, 395, 152) +
        sldVContactNC(395, 170, 'S1', 'STOP') +
        sldLine(395, 188, 395, 218) +
        sldDot(395, 202) +
        sldLine(395, 202, 485, 202) +
        sldVContactNO(395, 236, 'S2', 'START') +
        sldLine(485, 202, 485, 218) +
        sldVContactNO(485, 236, 'K1', '13-14') +
        sldLine(485, 254, 485, 274) +
        sldLine(395, 274, 795, 274) +
        sldDot(395, 274) +
        sldLine(395, 254, 395, 366) +
        sldCoil(395, 382, 'K1', 'M1') +
        sldLine(395, 398, 395, 456) +
        sldDot(395, 456) +
        // Timer T1 (x=540)
        sldLine(540, 274, 540, 366) +
        sldDot(540, 274) +
        sldTimerCoil(540, 382, 'T1', 'Delay') +
        sldLine(540, 398, 540, 456) +
        sldDot(540, 456) +
        // M2 (K2) ผ่าน T1 15-18 NO (x=675)
        sldLine(675, 274, 675, 294) +
        sldDot(675, 274) +
        sldVContactNO(675, 312, 'T1', '15-18 NO') +
        sldLine(675, 330, 675, 366) +
        sldCoil(675, 382, 'K2', 'M2') +
        sldLine(675, 398, 675, 456) +
        sldDot(675, 456) +
        // H1 RUN (x=795)
        sldLine(795, 274, 795, 366) +
        sldLamp(795, 382, 'H1', 'green', 'RUN') +
        sldLine(795, 398, 795, 456) +
        sldDot(795, 456) +
        // H2 STOP (x=905)
        sldLine(395, 140, 905, 140) +
        sldDot(395, 140) +
        sldLine(905, 140, 905, 240) +
        sldVContactNC(905, 258, 'K1', '21-22') +
        sldLine(905, 276, 905, 366) +
        sldLamp(905, 382, 'H2', 'red', 'STOP') +
        sldLine(905, 398, 905, 456) +
        sldDot(905, 456) +
        // H3 TRIP (x=1015)
        sldLine(1015, 72, 1015, 240) +
        sldDot(1015, 72) +
        sldVContactNO(1015, 258, 'F2', '97-98') +
        sldLine(1015, 276, 1015, 366) +
        sldLamp(1015, 382, 'H3', 'amber', 'TRIP') +
        sldLine(1015, 398, 1015, 456) +
        sldDot(1015, 456);

    return buildDiagramFrame('Auto Sequential M1 → M2', power, ctrl);
}

function renderTwoStationDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 130, 'sld-power-line') +
        sldSlash3(165, 98) +
        sldVContactNO(165, 148, 'MCCB', 'Q1 3P') +
        sldLine(165, 166, 165, 214, 'sld-power-line') +
        sldVContactNO(165, 232, 'K1 (Main)', '1-2 / 3-4 / 5-6') +
        sldLine(165, 250, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3 เฟส', '2-Station Start/Stop');

    var ctrl =
        // แขนงหลัก F2 -> S1 (STOP 1) -> S3 (STOP 2) อนุกรม (x=400)
        sldLine(400, 72, 400, 88) +
        sldDot(400, 72) +
        sldVContactNC(400, 106, 'F2 (OL)', '95-96 NC') +
        sldLine(400, 124, 400, 140) +
        sldVContactNC(400, 158, 'S1 (STOP 1)', '1-2 NC') +
        sldLine(400, 176, 400, 194) +
        sldVContactNC(400, 212, 'S3 (STOP 2)', '1-2 NC') +
        sldLine(400, 230, 400, 260) +
        // ขนาน 3 แขนง: S2 (START 1) || S4 (START 2) || K1 (13-14 NO)
        sldDot(400, 246) +
        sldLine(400, 246, 610, 246) +
        sldVContactNO(400, 278, 'S2 (ST 1)', '3-4 NO') +
        sldLine(505, 246, 505, 260) +
        sldDot(505, 246) +
        sldVContactNO(505, 278, 'S4 (ST 2)', '3-4 NO') +
        sldLine(610, 246, 610, 260) +
        sldVContactNO(610, 278, 'K1', '13-14 NO') +
        sldLine(505, 296, 505, 320) +
        sldLine(610, 296, 610, 320) +
        sldLine(400, 320, 720, 320) +
        sldDot(400, 320) +
        sldDot(505, 320) +
        sldDot(610, 320) +
        // คอยล์ K1
        sldLine(400, 296, 400, 366) +
        sldCoil(400, 382, 'K1', 'Main') +
        sldLine(400, 398, 400, 456) +
        sldDot(400, 456) +
        // H1 (RUN)
        sldLine(720, 320, 720, 366) +
        sldLamp(720, 382, 'H1', 'green', 'RUN') +
        sldLine(720, 398, 720, 456) +
        sldDot(720, 456) +
        // H2 (STOP)
        sldLine(400, 132, 855, 132) +
        sldDot(400, 132) +
        sldLine(855, 132, 855, 240) +
        sldVContactNC(855, 258, 'K1', '21-22 NC') +
        sldLine(855, 276, 855, 366) +
        sldLamp(855, 382, 'H2', 'red', 'STOP') +
        sldLine(855, 398, 855, 456) +
        sldDot(855, 456) +
        // H3 (TRIP)
        sldLine(990, 72, 990, 240) +
        sldDot(990, 72) +
        sldVContactNO(990, 258, 'F2', '97-98 NO') +
        sldLine(990, 276, 990, 366) +
        sldLamp(990, 382, 'H3', 'amber', 'TRIP') +
        sldLine(990, 398, 990, 456) +
        sldDot(990, 456);

    return buildDiagramFrame('2-Station Start/Stop Control', power, ctrl);
}

function renderLimitSwitchDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(108, 180, 222, 180, 'sld-power-line') +
        sldLine(108, 180, 108, 204, 'sld-power-line') +
        sldLine(222, 180, 222, 204, 'sld-power-line') +
        sldVContactNO(108, 222, 'K1', 'FWD') +
        sldVContactNO(222, 222, 'K2', 'REV (L1↔L3)') +
        sldLine(108, 240, 108, 266, 'sld-power-line') +
        sldLine(222, 240, 222, 266, 'sld-power-line') +
        sldLine(108, 266, 222, 266, 'sld-power-line') +
        sldDot(165, 266) +
        sldLine(165, 266, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'FWD / REV + Limit SW');

    var ctrl =
        // สายเมน F2 -> S1 (STOP)
        sldLine(385, 72, 385, 84) +
        sldDot(385, 72) +
        sldVContactNC(385, 102, 'F2 (OL)', '95-96') +
        sldLine(385, 120, 385, 134) +
        sldDot(385, 126) +
        sldVContactNC(385, 152, 'S1', '1-2 NC') +
        sldLine(385, 170, 385, 186) +
        // บัสจ่ายไฟเข้าแขนง FWD (385/465) และ REV (575/655)
        sldDot(385, 186) +
        sldLine(385, 186, 655, 186) +
        // แขนง FWD: S2 || K1(13-14) -> LS1(1-2 NC) -> K2(21-22 NC) -> K1
        sldLine(385, 186, 385, 198) +
        sldVContactNO(385, 216, 'S2', 'FWD') +
        sldLine(465, 186, 465, 198) +
        sldDot(465, 186) +
        sldVContactNO(465, 216, 'K1', '13-14') +
        sldLine(465, 234, 465, 248) +
        sldLine(385, 248, 465, 248) +
        sldDot(385, 248) +
        sldLine(385, 234, 385, 258) +
        sldVContactNC(385, 276, 'LS1', '1-2 NC') +
        sldLine(385, 294, 385, 310) +
        sldVContactNC(385, 328, 'K2', '21-22') +
        sldLine(385, 346, 385, 372) +
        sldCoil(385, 388, 'K1', 'FWD') +
        sldLine(385, 404, 385, 456) +
        sldDot(385, 456) +
        // แขนง REV: S3 || K2(13-14) -> LS2(1-2 NC) -> K1(21-22 NC) -> K2
        sldLine(575, 186, 575, 198) +
        sldDot(575, 186) +
        sldVContactNO(575, 216, 'S3', 'REV') +
        sldLine(655, 186, 655, 198) +
        sldVContactNO(655, 216, 'K2', '13-14') +
        sldLine(655, 234, 655, 248) +
        sldLine(575, 248, 655, 248) +
        sldDot(575, 248) +
        sldLine(575, 234, 575, 258) +
        sldVContactNC(575, 276, 'LS2', '1-2 NC') +
        sldLine(575, 294, 575, 310) +
        sldVContactNC(575, 328, 'K1', '21-22') +
        sldLine(575, 346, 575, 372) +
        sldCoil(575, 388, 'K2', 'REV') +
        sldLine(575, 404, 575, 456) +
        sldDot(575, 456) +
        // Pilot Lamps: H1 (K1 43-44 || K2 43-44), H2 (K1 31-32 -> K2 31-32), H3 (F2 97-98)
        sldLine(385, 126, 905, 126) +
        sldDot(765, 126) +
        sldLine(765, 126, 765, 224) +
        sldLine(765, 210, 830, 210) +
        sldDot(765, 210) +
        sldLine(830, 210, 830, 224) +
        sldVContactNO(765, 242, 'K1', '43-44') +
        sldVContactNO(830, 242, 'K2', '43-44') +
        sldLine(830, 260, 830, 276) +
        sldLine(765, 276, 830, 276) +
        sldDot(765, 276) +
        sldLine(765, 260, 765, 372) +
        sldLamp(765, 388, 'H1', 'green', 'RUN') +
        sldLine(765, 404, 765, 456) +
        sldDot(765, 456) +
        sldLine(905, 126, 905, 224) +
        sldVContactNC(905, 242, 'K1', '31-32') +
        sldLine(905, 260, 905, 290) +
        sldVContactNC(905, 308, 'K2', '31-32') +
        sldLine(905, 326, 905, 372) +
        sldLamp(905, 388, 'H2', 'red', 'STOP') +
        sldLine(905, 404, 905, 456) +
        sldDot(905, 456) +
        sldLine(1010, 72, 1010, 240) +
        sldDot(1010, 72) +
        sldVContactNO(1010, 258, 'F2', '97-98') +
        sldLine(1010, 276, 1010, 372) +
        sldLamp(1010, 388, 'H3', 'amber', 'TRIP') +
        sldLine(1010, 404, 1010, 456) +
        sldDot(1010, 456);

    return buildDiagramFrame('Forward / Reverse + Limit Switch', power, ctrl);
}

function renderManualSequentialDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (M1 + M2)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(104, 180, 226, 180, 'sld-power-line') +
        sldLine(104, 180, 104, 212, 'sld-power-line') +
        sldLine(226, 180, 226, 212, 'sld-power-line') +
        sldVContactNO(104, 230, 'K1', 'M1') +
        sldVContactNO(226, 230, 'K2', 'M2') +
        sldLine(104, 248, 104, 292, 'sld-power-line') +
        sldPowerOL(104, 308, 'F2') +
        sldLine(104, 324, 104, 380, 'sld-power-line') +
        sldLine(226, 248, 226, 380, 'sld-power-line') +
        sldMotor(104, 410, 'M1', 'เครื่องหลัก') +
        sldMotor(226, 410, 'M2', 'เครื่องรอง');

    var ctrl =
        // แขนงหลัก F2 -> S1 -> S2 || K1(13-14) -> K1
        sldLine(395, 72, 395, 88) +
        sldDot(395, 72) +
        sldVContactNC(395, 106, 'F2 (OL)', '95-96') +
        sldLine(395, 124, 395, 146) +
        sldDot(395, 134) +
        sldVContactNC(395, 164, 'S1 (STOP)', '1-2 NC') +
        sldLine(395, 182, 395, 228) +
        sldDot(395, 204) +
        sldLine(395, 204, 575, 204) +
        sldVContactNO(395, 246, 'S2 (M1)', '3-4 NO') +
        sldLine(485, 204, 485, 228) +
        sldDot(485, 204) +
        sldVContactNO(485, 246, 'K1', '13-14') +
        sldLine(485, 264, 485, 290) +
        sldLine(395, 290, 485, 290) +
        sldDot(395, 290) +
        sldLine(395, 264, 395, 368) +
        sldCoil(395, 384, 'K1', 'M1') +
        sldLine(395, 400, 395, 456) +
        sldDot(395, 456) +
        // แขนง M2: K1(43-44 NO) -> S4 || K2(13-14) -> K2
        sldLine(575, 204, 575, 218) +
        sldVContactNO(575, 236, 'K1', '43-44 NO') +
        sldLine(575, 254, 575, 274) +
        sldDot(575, 266) +
        sldLine(575, 266, 665, 266) +
        sldVContactNO(575, 292, 'S4 (M2)', '3-4 NO') +
        sldLine(665, 266, 665, 274) +
        sldVContactNO(665, 292, 'K2', '13-14') +
        sldLine(665, 310, 665, 330) +
        sldLine(575, 330, 665, 330) +
        sldDot(575, 330) +
        sldLine(575, 310, 575, 368) +
        sldCoil(575, 384, 'K2', 'M2') +
        sldLine(575, 400, 575, 456) +
        sldDot(575, 456) +
        // H1 (RUN)
        sldLine(395, 344, 775, 344) +
        sldDot(395, 344) +
        sldLine(775, 344, 775, 368) +
        sldLamp(775, 384, 'H1', 'green', 'RUN') +
        sldLine(775, 400, 775, 456) +
        sldDot(775, 456) +
        // H2 (STOP)
        sldLine(395, 134, 890, 134) +
        sldLine(890, 134, 890, 240) +
        sldVContactNC(890, 258, 'K1', '21-22 NC') +
        sldLine(890, 276, 890, 368) +
        sldLamp(890, 384, 'H2', 'red', 'STOP') +
        sldLine(890, 400, 890, 456) +
        sldDot(890, 456) +
        // H3 (TRIP)
        sldLine(1005, 72, 1005, 240) +
        sldDot(1005, 72) +
        sldVContactNO(1005, 258, 'F2', '97-98 NO') +
        sldLine(1005, 276, 1005, 368) +
        sldLamp(1005, 384, 'H3', 'amber', 'TRIP') +
        sldLine(1005, 400, 1005, 456) +
        sldDot(1005, 456);

    return buildDiagramFrame('Manual Sequential Control (M1 → M2)', power, ctrl);
}

function renderAirCompressorDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 130, 'sld-power-line') +
        sldSlash3(165, 98) +
        sldVContactNO(165, 148, 'MCCB', 'Q1 3P') +
        sldLine(165, 166, 165, 214, 'sld-power-line') +
        sldVContactNO(165, 232, 'K1 (Comp)', '1-2 / 3-4 / 5-6') +
        sldLine(165, 250, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ปั๊มลม 3~', 'Air Compressor');

    var ctrl =
        // สายเมน F2 -> SE (MAN / AUTO)
        sldLine(410, 72, 410, 88) +
        sldDot(410, 72) +
        sldVContactNC(410, 106, 'F2 (OL)', '95-96 NC') +
        sldLine(410, 124, 410, 146) +
        sldDot(410, 134) +
        sldLine(410, 146, 610, 146) +
        sldDot(410, 146) +
        // แขนง MAN: SE(MAN) -> S1 -> S2 || K1(13-14)
        sldVContactNO(410, 164, 'SE', 'MAN') +
        sldLine(410, 182, 410, 198) +
        sldVContactNC(410, 216, 'S1', '1-2 NC') +
        sldLine(410, 234, 410, 260) +
        sldDot(410, 248) +
        sldLine(410, 248, 505, 248) +
        sldVContactNO(410, 278, 'S2', '3-4 NO') +
        sldLine(505, 248, 505, 260) +
        sldVContactNO(505, 278, 'K1', '13-14 NO') +
        sldLine(505, 296, 505, 324) +
        sldLine(410, 324, 725, 324) +
        sldDot(410, 324) +
        sldDot(505, 324) +
        // แขนง AUTO: SE(AUTO) -> PS(1-2 NC) -> K1(A1)
        sldLine(610, 146, 610, 146) +
        sldVContactNO(610, 164, 'SE', 'AUTO') +
        sldLine(610, 182, 610, 260) +
        sldVContactNC(610, 278, 'PS', '1-2 NC') +
        sldLine(610, 296, 610, 324) +
        sldDot(610, 324) +
        // คอยล์ K1
        sldLine(410, 296, 410, 368) +
        sldCoil(410, 384, 'K1', 'Comp') +
        sldLine(410, 400, 410, 456) +
        sldDot(410, 456) +
        // H1 (RUN)
        sldLine(725, 324, 725, 368) +
        sldLamp(725, 384, 'H1', 'green', 'RUN') +
        sldLine(725, 400, 725, 456) +
        sldDot(725, 456) +
        // H2 (STOP)
        sldLine(410, 134, 860, 134) +
        sldLine(860, 134, 860, 240) +
        sldVContactNC(860, 258, 'K1', '21-22 NC') +
        sldLine(860, 276, 860, 368) +
        sldLamp(860, 384, 'H2', 'red', 'STOP') +
        sldLine(860, 400, 860, 456) +
        sldDot(860, 456) +
        // H3 (TRIP)
        sldLine(995, 72, 995, 240) +
        sldDot(995, 72) +
        sldVContactNO(995, 258, 'F2', '97-98 NO') +
        sldLine(995, 276, 995, 368) +
        sldLamp(995, 384, 'H3', 'amber', 'TRIP') +
        sldLine(995, 400, 995, 456) +
        sldDot(995, 456);

    return buildDiagramFrame('Air Compressor (MAN / AUTO + Pressure Switch)', power, ctrl);
}

function renderSeqStopDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (M1 + M2)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(104, 180, 226, 180, 'sld-power-line') +
        sldLine(104, 180, 104, 212, 'sld-power-line') +
        sldLine(226, 180, 226, 212, 'sld-power-line') +
        sldVContactNO(104, 230, 'K1', 'M1 หลัก') +
        sldVContactNO(226, 230, 'K2', 'M2 ป้อน') +
        sldLine(104, 248, 104, 292, 'sld-power-line') +
        sldPowerOL(104, 308, 'F2') +
        sldLine(104, 324, 104, 380, 'sld-power-line') +
        sldLine(226, 248, 226, 380, 'sld-power-line') +
        sldMotor(104, 410, 'M1', 'หยุดทีหลัง') +
        sldMotor(226, 410, 'M2', 'หยุดก่อน');

    var ctrl =
        // สายเมน F2 -> แขนง K2 (ผ่าน STOP) + แขนง K1/T1 (ตรงจาก F2_96)
        sldLine(385, 72, 385, 86) +
        sldDot(385, 72) +
        sldVContactNC(385, 104, 'F2 (OL)', '95-96') +
        sldLine(385, 122, 385, 138) +
        sldDot(385, 130) +
        sldLine(385, 130, 905, 130) +
        // K2 (M2 หยุดทันที): S1 -> S2 || K2(13-14) -> K2
        sldVContactNC(385, 156, 'S1 (STOP)', '1-2 NC') +
        sldLine(385, 174, 385, 228) +
        sldDot(385, 200) +
        sldLine(385, 200, 470, 200) +
        sldVContactNO(385, 246, 'S2 (START)', '3-4 NO') +
        sldLine(470, 200, 470, 228) +
        sldVContactNO(470, 246, 'K2', '13-14') +
        sldLine(470, 264, 470, 290) +
        sldLine(385, 290, 470, 290) +
        sldDot(385, 290) +
        sldLine(385, 264, 385, 368) +
        sldCoil(385, 384, 'K2', 'M2') +
        sldLine(385, 400, 385, 456) +
        sldDot(385, 456) +
        // K1 (M1 หยุดทีหลัง): K2(43-44) || K1(13-14) -> T1(15-16 NC) -> K1
        sldDot(570, 130) +
        sldLine(570, 130, 570, 194) +
        sldLine(570, 172, 650, 172) +
        sldDot(570, 172) +
        sldLine(650, 172, 650, 194) +
        sldVContactNO(570, 212, 'K2', '43-44') +
        sldVContactNO(650, 212, 'K1', '13-14') +
        sldLine(650, 230, 650, 250) +
        sldLine(570, 250, 650, 250) +
        sldDot(570, 250) +
        sldLine(570, 230, 570, 274) +
        sldVContactNC(570, 292, 'T1', '15-16 NC') +
        sldLine(570, 310, 570, 368) +
        sldCoil(570, 384, 'K1', 'M1') +
        sldLine(570, 400, 570, 456) +
        sldDot(570, 456) +
        // T1 (นับเวลาเมื่อ K1 เดิน && K2 หยุด)
        sldDot(765, 130) +
        sldLine(765, 130, 765, 194) +
        sldVContactNO(765, 212, 'K1', '43-44') +
        sldLine(765, 230, 765, 274) +
        sldVContactNC(765, 292, 'K2', '21-22 NC') +
        sldLine(765, 310, 765, 368) +
        sldTimerCoil(765, 384, 'T1', 'Delay') +
        sldLine(765, 400, 765, 456) +
        sldDot(765, 456) +
        // H1 (RUN), H2 (STOP), H3 (TRIP)
        sldLine(570, 344, 860, 344) +
        sldDot(570, 344) +
        sldLine(860, 344, 860, 368) +
        sldLamp(860, 384, 'H1', 'green', 'RUN') +
        sldLine(860, 400, 860, 456) +
        sldDot(860, 456) +
        sldLine(905, 130, 935, 130) +
        sldLine(935, 130, 935, 240) +
        sldVContactNC(935, 258, 'K1', '21-22') +
        sldLine(935, 276, 935, 368) +
        sldLamp(935, 384, 'H2', 'red', 'STOP') +
        sldLine(935, 400, 935, 456) +
        sldDot(935, 456) +
        sldLine(1015, 72, 1015, 240) +
        sldDot(1015, 72) +
        sldVContactNO(1015, 258, 'F2', '97-98') +
        sldLine(1015, 276, 1015, 368) +
        sldLamp(1015, 384, 'H3', 'amber', 'TRIP') +
        sldLine(1015, 400, 1015, 456) +
        sldDot(1015, 456);

    return buildDiagramFrame('LIFO Stop Sequence (K2 → T1 → K1)', power, ctrl);
}

function renderAutoCyclicDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(108, 180, 222, 180, 'sld-power-line') +
        sldLine(108, 180, 108, 204, 'sld-power-line') +
        sldLine(222, 180, 222, 204, 'sld-power-line') +
        sldVContactNO(108, 222, 'K1', 'FWD') +
        sldVContactNO(222, 222, 'K2', 'REV (L1↔L3)') +
        sldLine(108, 240, 108, 266, 'sld-power-line') +
        sldLine(222, 240, 222, 266, 'sld-power-line') +
        sldLine(108, 266, 222, 266, 'sld-power-line') +
        sldDot(165, 266) +
        sldLine(165, 266, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3~ Cyclic', 'Auto FWD / REV');

    var ctrl =
        // R1 (Run Latch Relay)
        sldLine(380, 72, 380, 86) +
        sldDot(380, 72) +
        sldVContactNC(380, 104, 'F2', '95-96') +
        sldLine(380, 122, 380, 138) +
        sldDot(380, 130) +
        sldVContactNC(380, 156, 'S1', '1-2 NC') +
        sldLine(380, 174, 380, 212) +
        sldDot(380, 194) +
        sldLine(380, 194, 456, 194) +
        sldVContactNO(380, 230, 'S2', '3-4 NO') +
        sldLine(456, 194, 456, 212) +
        sldVContactNO(456, 230, 'R1', '13-14') +
        sldLine(456, 248, 456, 270) +
        sldLine(380, 270, 456, 270) +
        sldDot(380, 270) +
        sldLine(380, 248, 380, 368) +
        sldCoil(380, 384, 'R1', 'RUN') +
        sldLine(380, 400, 380, 456) +
        sldDot(380, 456) +
        // บัส R1_A1 -> T1 (รีเซ็ตด้วย T2 NC), K1 (FWD), K2+T2 (REV)
        sldLine(380, 326, 860, 326) +
        sldDot(380, 326) +
        sldLine(540, 194, 800, 194) +
        sldLine(540, 194, 540, 326) +
        sldDot(540, 326) +
        // T1: T2(15-16 NC) -> T1(A1)
        sldLine(540, 194, 540, 212) +
        sldVContactNC(540, 230, 'T2', '15-16') +
        sldLine(540, 248, 540, 368) +
        sldTimerCoil(540, 384, 'T1', 'FWD') +
        sldLine(540, 400, 540, 456) +
        sldDot(540, 456) +
        // K1 (FWD): T1(15-16 NC) -> K2(21-22 NC) -> K1
        sldLine(640, 194, 640, 212) +
        sldDot(640, 194) +
        sldVContactNC(640, 230, 'T1', '15-16') +
        sldLine(640, 248, 640, 276) +
        sldVContactNC(640, 294, 'K2', '21-22') +
        sldLine(640, 312, 640, 368) +
        sldCoil(640, 384, 'K1', 'FWD') +
        sldLine(640, 400, 640, 456) +
        sldDot(640, 456) +
        // K2 (REV) + T2: T1(15-18 NO) -> K1(21-22 NC) -> K2 || T2
        sldLine(740, 194, 740, 212) +
        sldDot(740, 194) +
        sldVContactNO(740, 230, 'T1', '15-18') +
        sldLine(740, 248, 740, 276) +
        sldVContactNC(740, 294, 'K1', '21-22') +
        sldLine(740, 312, 740, 368) +
        sldCoil(740, 384, 'K2', 'REV') +
        sldLine(740, 400, 740, 456) +
        sldDot(740, 456) +
        sldLine(740, 344, 825, 344) +
        sldDot(740, 344) +
        sldLine(825, 344, 825, 368) +
        sldTimerCoil(825, 384, 'T2', 'REV') +
        sldLine(825, 400, 825, 456) +
        sldDot(825, 456) +
        // H1 (RUN), H2 (STOP), H3 (TRIP)
        sldLine(860, 326, 905, 326) +
        sldLine(905, 326, 905, 368) +
        sldLamp(905, 384, 'H1', 'green', 'RUN') +
        sldLine(905, 400, 905, 456) +
        sldDot(905, 456) +
        sldLine(380, 130, 975, 130) +
        sldLine(975, 130, 975, 240) +
        sldVContactNC(975, 258, 'R1', '21-22') +
        sldLine(975, 276, 975, 368) +
        sldLamp(975, 384, 'H2', 'red', 'STOP') +
        sldLine(975, 400, 975, 456) +
        sldDot(975, 456) +
        sldLine(1035, 72, 1035, 240) +
        sldDot(1035, 72) +
        sldVContactNO(1035, 258, 'F2', '97-98') +
        sldLine(1035, 276, 1035, 368) +
        sldLamp(1035, 384, 'H3', 'amber', 'TRIP') +
        sldLine(1035, 400, 1035, 456) +
        sldDot(1035, 456);

    return buildDiagramFrame('Auto FWD/REV Cyclic (T1 & T2)', power, ctrl);
}

function renderDutyStandbyDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (Pump 1 + 2)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(104, 180, 226, 180, 'sld-power-line') +
        sldLine(104, 180, 104, 212, 'sld-power-line') +
        sldLine(226, 180, 226, 212, 'sld-power-line') +
        sldVContactNO(104, 230, 'K1', 'Pump 1') +
        sldVContactNO(226, 230, 'K2', 'Pump 2') +
        sldLine(104, 248, 104, 292, 'sld-power-line') +
        sldPowerOL(104, 308, 'F2') +
        sldLine(104, 324, 104, 380, 'sld-power-line') +
        sldLine(226, 248, 226, 292, 'sld-power-line') +
        sldPowerOL(226, 308, 'F3') +
        sldLine(226, 324, 226, 380, 'sld-power-line') +
        sldMotor(104, 410, 'P1', 'Pump 1') +
        sldMotor(226, 410, 'P2', 'Pump 2');

    var ctrl =
        // R1 (F2 Trip) & R2 (F3 Trip)
        sldLine(380, 72, 380, 174) +
        sldDot(380, 72) +
        sldVContactNO(380, 192, 'F2', '97-98') +
        sldLine(380, 210, 380, 368) +
        sldCoil(380, 384, 'R1', 'OL1') +
        sldLine(380, 400, 380, 456) +
        sldDot(380, 456) +
        sldLine(465, 72, 465, 174) +
        sldDot(465, 72) +
        sldVContactNO(465, 192, 'F3', '97-98') +
        sldLine(465, 210, 465, 368) +
        sldCoil(465, 384, 'R2', 'OL2') +
        sldLine(465, 400, 465, 456) +
        sldDot(465, 456) +
        // Duty / Standby Selector SE (P1 / OFF / P2)
        sldLine(565, 72, 565, 140) +
        sldDot(565, 72) +
        sldLine(565, 140, 705, 140) +
        sldVContactNO(565, 160, 'SE', 'P1') +
        sldVContactNO(705, 160, 'SE', 'P2') +
        // Cross failover R2(13-14 NO) -> R1(21-22 NC) -> K1
        sldLine(565, 178, 565, 274) +
        sldVContactNC(565, 292, 'R1', '21-22') +
        sldLine(565, 310, 565, 368) +
        sldCoil(565, 384, 'K1', 'Pump 1') +
        sldLine(565, 400, 565, 456) +
        sldDot(565, 456) +
        // Cross failover R1(13-14 NO) -> R2(21-22 NC) -> K2
        sldLine(705, 178, 705, 274) +
        sldVContactNC(705, 292, 'R2', '21-22') +
        sldLine(705, 310, 705, 368) +
        sldCoil(705, 384, 'K2', 'Pump 2') +
        sldLine(705, 400, 705, 456) +
        sldDot(705, 456) +
        // Failover diagonals (simplified orthogonals)
        sldLine(565, 210, 645, 210) +
        sldDot(565, 210) +
        sldVContactNO(645, 228, 'R1', '13-14') +
        sldLine(645, 246, 705, 246) +
        sldDot(705, 246) +
        // Lamps: H1 (RUN), H2 (STOP), H3 (OL1), H4 (OL2)
        sldLine(825, 72, 825, 240) +
        sldDot(825, 72) +
        sldVContactNO(825, 258, 'K1||K2', '43-44') +
        sldLine(825, 276, 825, 368) +
        sldLamp(825, 384, 'H1', 'green', 'RUN') +
        sldLine(825, 400, 825, 456) +
        sldDot(825, 456) +
        sldLine(910, 72, 910, 240) +
        sldDot(910, 72) +
        sldVContactNC(910, 258, 'K1+K2', '21-22') +
        sldLine(910, 276, 910, 368) +
        sldLamp(910, 384, 'H2', 'red', 'STOP') +
        sldLine(910, 400, 910, 456) +
        sldDot(910, 456) +
        sldLine(995, 72, 995, 240) +
        sldDot(995, 72) +
        sldVContactNO(995, 258, 'R1/R2', 'OL1/2') +
        sldLine(995, 276, 995, 368) +
        sldLamp(995, 384, 'H3/H4', 'amber', 'TRIP') +
        sldLine(995, 400, 995, 456) +
        sldDot(995, 456);

    return buildDiagramFrame('Duty / Standby Pump (Auto Failover)', power, ctrl);
}

function renderFwdRevPbDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(108, 180, 222, 180, 'sld-power-line') +
        sldLine(108, 180, 108, 204, 'sld-power-line') +
        sldLine(222, 180, 222, 204, 'sld-power-line') +
        sldVContactNO(108, 222, 'K1', 'FWD') +
        sldVContactNO(222, 222, 'K2', 'REV (L1↔L3)') +
        sldLine(108, 240, 108, 266, 'sld-power-line') +
        sldLine(222, 240, 222, 266, 'sld-power-line') +
        sldLine(108, 266, 222, 266, 'sld-power-line') +
        sldDot(165, 266) +
        sldLine(165, 266, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'PB + Elec Interlock');

    var ctrl =
        sldLine(385, 72, 385, 84) +
        sldDot(385, 72) +
        sldVContactNC(385, 102, 'F2 (OL)', '95-96') +
        sldLine(385, 120, 385, 134) +
        sldDot(385, 126) +
        sldVContactNC(385, 152, 'S1 (STOP)', '1-2 NC') +
        sldLine(385, 170, 385, 186) +
        sldDot(385, 186) +
        sldLine(385, 186, 575, 186) +
        // FWD: S3(1-2 NC) -> S2(3-4 NO)||K1(13-14) -> K2(21-22 NC) -> K1
        sldVContactNC(385, 208, 'S3', '1-2 NC') +
        sldLine(385, 226, 385, 240) +
        sldDot(385, 234) +
        sldLine(385, 234, 465, 234) +
        sldVContactNO(385, 258, 'S2', '3-4 NO') +
        sldLine(465, 234, 465, 240) +
        sldVContactNO(465, 258, 'K1', '13-14') +
        sldLine(465, 276, 465, 290) +
        sldLine(385, 290, 465, 290) +
        sldDot(385, 290) +
        sldLine(385, 276, 385, 310) +
        sldVContactNC(385, 328, 'K2', '21-22') +
        sldLine(385, 346, 385, 372) +
        sldCoil(385, 388, 'K1', 'FWD') +
        sldLine(385, 404, 385, 456) +
        sldDot(385, 456) +
        // REV: S2(1-2 NC) -> S3(3-4 NO)||K2(13-14) -> K1(21-22 NC) -> K2
        sldVContactNC(575, 208, 'S2', '1-2 NC') +
        sldLine(575, 226, 575, 240) +
        sldDot(575, 234) +
        sldLine(575, 234, 655, 234) +
        sldVContactNO(575, 258, 'S3', '3-4 NO') +
        sldLine(655, 234, 655, 240) +
        sldVContactNO(655, 258, 'K2', '13-14') +
        sldLine(655, 276, 655, 290) +
        sldLine(575, 290, 655, 290) +
        sldDot(575, 290) +
        sldLine(575, 276, 575, 310) +
        sldVContactNC(575, 328, 'K1', '21-22') +
        sldLine(575, 346, 575, 372) +
        sldCoil(575, 388, 'K2', 'REV') +
        sldLine(575, 404, 575, 456) +
        sldDot(575, 456) +
        // H1, H2, H3
        sldLine(385, 126, 905, 126) +
        sldDot(765, 126) +
        sldLine(765, 126, 765, 224) +
        sldLine(765, 210, 830, 210) +
        sldDot(765, 210) +
        sldLine(830, 210, 830, 224) +
        sldVContactNO(765, 242, 'K1', '43-44') +
        sldVContactNO(830, 242, 'K2', '43-44') +
        sldLine(830, 260, 830, 276) +
        sldLine(765, 276, 830, 276) +
        sldDot(765, 276) +
        sldLine(765, 260, 765, 372) +
        sldLamp(765, 388, 'H1', 'green', 'RUN') +
        sldLine(765, 404, 765, 456) +
        sldDot(765, 456) +
        sldLine(905, 126, 905, 224) +
        sldVContactNC(905, 242, 'K1', '31-32') +
        sldLine(905, 260, 905, 290) +
        sldVContactNC(905, 308, 'K2', '31-32') +
        sldLine(905, 326, 905, 372) +
        sldLamp(905, 388, 'H2', 'red', 'STOP') +
        sldLine(905, 404, 905, 456) +
        sldDot(905, 456) +
        sldLine(1010, 72, 1010, 240) +
        sldDot(1010, 72) +
        sldVContactNO(1010, 258, 'F2', '97-98') +
        sldLine(1010, 276, 1010, 372) +
        sldLamp(1010, 388, 'H3', 'amber', 'TRIP') +
        sldLine(1010, 404, 1010, 456) +
        sldDot(1010, 456);

    return buildDiagramFrame('Pushbutton + Electrical Interlock FWD/REV', power, ctrl);
}

function renderDcBrakeDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC 50Hz (L1, L2, L3)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 180, 'sld-power-line') +
        sldDot(165, 180) +
        sldLine(108, 180, 222, 180, 'sld-power-line') +
        sldLine(108, 180, 108, 204, 'sld-power-line') +
        sldLine(222, 180, 222, 204, 'sld-power-line') +
        sldVContactNO(108, 222, 'K1', 'RUN') +
        sldVContactNO(222, 222, 'K2', 'BRAKE') +
        sldLine(108, 240, 108, 266, 'sld-power-line') +
        sldLine(222, 240, 222, 266, 'sld-power-line') +
        sldLine(108, 266, 222, 266, 'sld-power-line') +
        sldDot(165, 266) +
        sldLine(165, 266, 165, 294, 'sld-power-line') +
        sldPowerOL(165, 310, 'F2 (OL)') +
        sldLine(165, 326, 165, 382, 'sld-power-line') +
        sldSlash3(165, 344) +
        sldMotor(165, 410, 'มอเตอร์ 3~ + เบรก', 'Timed Braking');

    var ctrl =
        sldLine(385, 72, 385, 86) +
        sldDot(385, 72) +
        sldVContactNC(385, 104, 'F2 (OL)', '95-96') +
        sldLine(385, 122, 385, 138) +
        sldDot(385, 130) +
        sldLine(385, 130, 905, 130) +
        // K1 RUN branch
        sldVContactNC(385, 156, 'S1 (STOP)', '1-2 NC') +
        sldLine(385, 174, 385, 212) +
        sldDot(385, 194) +
        sldLine(385, 194, 465, 194) +
        sldVContactNO(385, 230, 'S2', '3-4 NO') +
        sldLine(465, 194, 465, 212) +
        sldVContactNO(465, 230, 'K1', '13-14') +
        sldLine(465, 248, 465, 270) +
        sldLine(385, 270, 465, 270) +
        sldDot(385, 270) +
        sldLine(385, 248, 385, 300) +
        sldVContactNC(385, 318, 'K2', '21-22') +
        sldLine(385, 336, 385, 368) +
        sldCoil(385, 384, 'K1', 'RUN') +
        sldLine(385, 400, 385, 456) +
        sldDot(385, 456) +
        // K2 BRAKE + T1 branch
        sldDot(575, 130) +
        sldLine(575, 130, 575, 194) +
        sldDot(575, 194) +
        sldLine(575, 194, 655, 194) +
        sldVContactNO(575, 212, 'S1 (BRK)', '3-4 NO') +
        sldVContactNO(655, 212, 'K2', '13-14') +
        sldLine(655, 230, 655, 248) +
        sldLine(575, 248, 655, 248) +
        sldDot(575, 248) +
        sldLine(575, 230, 575, 256) +
        sldVContactNC(575, 274, 'T1', '15-16') +
        sldLine(575, 292, 575, 300) +
        sldVContactNC(575, 318, 'K1', '21-22') +
        sldLine(575, 336, 575, 368) +
        sldCoil(575, 384, 'K2', 'BRK') +
        sldLine(575, 400, 575, 456) +
        sldDot(575, 456) +
        sldLine(575, 348, 685, 348) +
        sldDot(575, 348) +
        sldLine(685, 348, 685, 368) +
        sldTimerCoil(685, 384, 'T1', 'Brake') +
        sldLine(685, 400, 685, 456) +
        sldDot(685, 456) +
        // H1, H2, H3
        sldLine(385, 352, 805, 352) +
        sldDot(385, 352) +
        sldLine(805, 352, 805, 368) +
        sldLamp(805, 384, 'H1', 'green', 'RUN') +
        sldLine(805, 400, 805, 456) +
        sldDot(805, 456) +
        sldLine(905, 130, 905, 224) +
        sldVContactNC(905, 242, 'K1', '31-32') +
        sldLine(905, 260, 905, 290) +
        sldVContactNC(905, 308, 'K2', '31-32') +
        sldLine(905, 326, 905, 368) +
        sldLamp(905, 384, 'H2', 'red', 'STOP') +
        sldLine(905, 400, 905, 456) +
        sldDot(905, 456) +
        sldLine(1010, 72, 1010, 240) +
        sldDot(1010, 72) +
        sldVContactNO(1010, 258, 'F2', '97-98') +
        sldLine(1010, 276, 1010, 368) +
        sldLamp(1010, 384, 'H3', 'amber', 'TRIP') +
        sldLine(1010, 400, 1010, 456) +
        sldDot(1010, 456);

    return buildDiagramFrame('Motor Braking (Timer-Controlled)', power, ctrl);
}

function renderFwdRevSdDiagram() {
    var power =
        '<text x="165" y="76" text-anchor="middle" class="sld-rail-label is-live">3~ 380VAC (FWD/REV + Y-Δ)</text>' +
        sldLine(165, 86, 165, 118, 'sld-power-line') +
        sldSlash3(165, 92) +
        sldVContactNO(165, 136, 'MCCB', 'Q1 3P') +
        sldLine(165, 154, 165, 178, 'sld-power-line') +
        sldDot(165, 178) +
        sldLine(108, 178, 222, 178, 'sld-power-line') +
        sldVContactNO(108, 206, 'K1', 'FWD') +
        sldVContactNO(222, 206, 'K2', 'REV') +
        sldLine(108, 224, 108, 246, 'sld-power-line') +
        sldLine(222, 224, 222, 246, 'sld-power-line') +
        sldLine(108, 246, 222, 246, 'sld-power-line') +
        sldDot(165, 246) +
        sldLine(165, 246, 165, 272, 'sld-power-line') +
        sldPowerOL(165, 288, 'F2') +
        sldLine(165, 304, 165, 382, 'sld-power-line') +
        sldLine(165, 336, 232, 336, 'sld-power-line') +
        sldVContactNO(232, 358, 'K4/K3', 'Δ / Y') +
        sldMotor(165, 410, 'มอเตอร์ 6 ขั้ว', 'FWD/REV + Y-Δ');

    var ctrl =
        // K1/K2 FWD/REV with NC Interlock
        sldLine(380, 72, 380, 84) +
        sldDot(380, 72) +
        sldVContactNC(380, 102, 'F2', '95-96') +
        sldLine(380, 120, 380, 134) +
        sldDot(380, 126) +
        sldLine(380, 126, 940, 126) +
        sldVContactNC(380, 152, 'S1', '1-2 NC') +
        sldLine(380, 170, 380, 186) +
        sldDot(380, 186) +
        sldLine(380, 186, 560, 186) +
        sldVContactNO(380, 220, 'S2', 'FWD') +
        sldLine(445, 186, 445, 202) +
        sldVContactNO(445, 220, 'K1', '13-14') +
        sldLine(445, 238, 445, 254) +
        sldLine(380, 254, 445, 254) +
        sldDot(380, 254) +
        sldLine(380, 238, 380, 300) +
        sldVContactNC(380, 318, 'K2', '21-22') +
        sldLine(380, 336, 380, 368) +
        sldCoil(380, 384, 'K1', 'FWD') +
        sldLine(380, 400, 380, 456) +
        sldDot(380, 456) +
        sldVContactNO(505, 220, 'S3', 'REV') +
        sldLine(560, 186, 560, 202) +
        sldVContactNO(560, 220, 'K2', '13-14') +
        sldLine(560, 238, 560, 254) +
        sldLine(505, 254, 560, 254) +
        sldDot(505, 254) +
        sldLine(505, 186, 505, 202) +
        sldLine(505, 238, 505, 300) +
        sldVContactNC(505, 318, 'K1', '21-22') +
        sldLine(505, 336, 505, 368) +
        sldCoil(505, 384, 'K2', 'REV') +
        sldLine(505, 400, 505, 456) +
        sldDot(505, 456) +
        // K1(43-44)||K2(43-44) -> T1 + K3 (Star) + K4 (Delta)
        sldDot(645, 126) +
        sldLine(645, 126, 645, 162) +
        sldVContactNO(645, 180, 'K1||K2', '43-44') +
        sldLine(645, 198, 645, 368) +
        sldTimerCoil(645, 384, 'T1', 'Y→Δ') +
        sldLine(645, 400, 645, 456) +
        sldDot(645, 456) +
        sldLine(645, 214, 830, 214) +
        sldDot(645, 214) +
        sldLine(740, 214, 740, 240) +
        sldDot(740, 214) +
        sldVContactNC(740, 258, 'T1', '15-16') +
        sldLine(740, 276, 740, 296) +
        sldVContactNC(740, 314, 'K4', '21-22') +
        sldLine(740, 332, 740, 368) +
        sldCoil(740, 384, 'K3', 'Y') +
        sldLine(740, 400, 740, 456) +
        sldDot(740, 456) +
        sldLine(830, 214, 830, 240) +
        sldVContactNO(830, 258, 'T1', '15-18') +
        sldLine(830, 276, 830, 296) +
        sldVContactNC(830, 314, 'K3', '21-22') +
        sldLine(830, 332, 830, 368) +
        sldCoil(830, 384, 'K4', 'Δ') +
        sldLine(830, 400, 830, 456) +
        sldDot(830, 456) +
        // H1, H2, H3
        sldLine(830, 214, 900, 214) +
        sldLine(900, 214, 900, 368) +
        sldLamp(900, 384, 'H1', 'green', 'RUN') +
        sldLine(900, 400, 900, 456) +
        sldDot(900, 456) +
        sldLine(940, 126, 965, 126) +
        sldLine(965, 126, 965, 296) +
        sldVContactNC(965, 314, 'K1+K2', '31-32') +
        sldLine(965, 332, 965, 368) +
        sldLamp(965, 384, 'H2', 'red', 'STOP') +
        sldLine(965, 400, 965, 456) +
        sldDot(965, 456) +
        sldLine(1035, 72, 1035, 296) +
        sldDot(1035, 72) +
        sldVContactNO(1035, 314, 'F2', '97-98') +
        sldLine(1035, 332, 1035, 368) +
        sldLamp(1035, 384, 'H3', 'amber', 'TRIP') +
        sldLine(1035, 400, 1035, 456) +
        sldDot(1035, 456);

    return buildDiagramFrame('FWD/REV + Star-Delta (Y-Δ)', power, ctrl);
}

function renderSingleLineDiagramSvg(lesson, live) {
    if (!lesson) return '';
    if (lesson.id === 'fwd_rev') return renderFwdRevDiagram();
    if (lesson.id === 'star_delta') return renderStarDeltaDiagram();
    if (lesson.id === 'water_pump') return renderWaterPumpDiagram();
    if (lesson.id === 'jogging') return renderJoggingDiagram();
    if (lesson.id === 'sequential') return renderSequentialDiagram();
    if (lesson.id === 'two_station') return renderTwoStationDiagram();
    if (lesson.id === 'limit_switch') return renderLimitSwitchDiagram();
    if (lesson.id === 'manual_sequential') return renderManualSequentialDiagram();
    if (lesson.id === 'air_compressor') return renderAirCompressorDiagram();
    if (lesson.id === 'seq_stop') return renderSeqStopDiagram();
    if (lesson.id === 'auto_cyclic') return renderAutoCyclicDiagram();
    if (lesson.id === 'duty_standby') return renderDutyStandbyDiagram();
    if (lesson.id === 'fwd_rev_pb') return renderFwdRevPbDiagram();
    if (lesson.id === 'dc_brake') return renderDcBrakeDiagram();
    if (lesson.id === 'fwd_rev_sd') return renderFwdRevSdDiagram();
    return renderDolDiagram(live);
}

// <<< src/ui/diagram_svg.js <<<

// >>> src/ui/app.js >>>
// ==============================================================
// MotorControl_Sim - UI: Interactive Desktop Wiring Lab App
// ==============================================================

var STORAGE_KEY = 'motor_control_sim_state_v1';
var STORAGE_SCHEMA_VERSION = 1;

// ค่าเริ่มต้นโหมดครู: ช่วงทดลองใช้ (ครูคนเดียว) เปิดไว้ก่อน
// เมื่อให้นักเรียนใช้งานจริง ให้เปลี่ยนเป็น false (ผู้ที่เคยกดสลับเองแล้วจะใช้ค่าที่เก็บไว้ในเครื่อง)
var TEACHER_MODE_DEFAULT = true;

function createEmptyWiresMap() {
    var map = {};
    for (var i = 0; i < LESSONS.length; i++) {
        map[LESSONS[i].id] = [];
    }
    return map;
}

function createDefaultPlacedMap() {
    var map = {};
    for (var i = 0; i < LESSONS.length; i++) {
        map[LESSONS[i].id] = getFixedComponentIds(LESSONS[i]);
    }
    return map;
}

function createEmptyCartMap() {
    var map = {};
    for (var i = 0; i < LESSONS.length; i++) {
        map[LESSONS[i].id] = {};
    }
    return map;
}

function sanitizePowerWiresForLesson(lesson, rawWires) {
    if (!Array.isArray(rawWires)) return [];
    var schema = getPowerSchemaForLesson(lesson);
    var validTerms = {};
    schema.terminals.forEach(function (t) { validTerms[t.id] = true; });
    var clean = [];
    rawWires.forEach(function (w) {
        if (w && typeof w.from === 'string' && typeof w.to === 'string' &&
            validTerms[w.from] && validTerms[w.to] && w.from !== w.to) {
            var ph = (w.phase === 'L1' || w.phase === 'L2' || w.phase === 'L3' || w.phase === 'STAR')
                ? w.phase
                : inferPowerWirePhase(w.from, w.to);
            clean.push({ from: w.from, to: w.to, phase: ph });
        }
    });
    return clean;
}

function sanitizeWiresForLesson(lesson, rawWires) {
    if (!Array.isArray(rawWires)) return [];
    var validTerms = {};
    (lesson.terminals || []).forEach(function (t) { validTerms[t.id] = true; });
    var clean = [];
    rawWires.forEach(function (w) {
        if (w && typeof w.from === 'string' && typeof w.to === 'string' &&
            validTerms[w.from] && validTerms[w.to] && w.from !== w.to) {
            clean.push({
                from: w.from,
                to: w.to,
                color: w.color === 'neutral' ? 'neutral' : 'live'
            });
        }
    });
    return clean;
}

function serializePersistedState() {
    return JSON.stringify({
        schemaVersion: STORAGE_SCHEMA_VERSION,
        savedAt: Date.now(),
        theme: appState.theme,
        view: appState.view,
        labMode: appState.labMode,
        boardStyle: appState.boardStyle,
        lessonId: appState.lessonId,
        categoryFilter: appState.categoryFilter,
        wiresByLesson: appState.wiresByLesson,
        powerWiresByLesson: appState.powerWiresByLesson,
        placedByLesson: appState.placedByLesson,
        cartByLesson: appState.cartByLesson,
        requisitionApprovedByLesson: appState.requisitionApprovedByLesson,
        passedLessons: appState.passedLessons,
        usedSolutionByLesson: appState.usedSolutionByLesson,
        teacherMode: appState.teacherMode,
        wireColor: appState.wireColor,
        selectorMode: appState.selectorMode,
        presetSeconds: appState.presetSeconds,
        hintStep: appState.hintStep
    });
}

function applyPersistedStateJson(rawJson) {
    if (!rawJson) return false;
    try {
        var data = JSON.parse(rawJson);
        if (!data || typeof data !== 'object') return false;
        if (data.theme === 'dark' || data.theme === 'light') {
            appState.theme = data.theme;
        }
        if (data.view === 'home' || data.view === 'lab') {
            appState.view = data.view;
        }
        if (data.labMode === 'preset' || data.labMode === 'assembly' || data.labMode === 'troubleshoot') {
            appState.labMode = data.labMode;
        }
        if (data.boardStyle === 'schematic' || data.boardStyle === 'cabinet') {
            appState.boardStyle = data.boardStyle;
        }
        if (typeof data.lessonId === 'string' && getLessonById(data.lessonId).id === data.lessonId) {
            appState.lessonId = data.lessonId;
        }
        if (typeof data.categoryFilter === 'string') {
            appState.categoryFilter = data.categoryFilter;
        }
        if (data.wireColor === 'live' || data.wireColor === 'neutral') {
            appState.wireColor = data.wireColor;
        }
        if (data.selectorMode === 'MAN' || data.selectorMode === 'OFF' || data.selectorMode === 'AUTO') {
            appState.selectorMode = data.selectorMode;
        }
        if (typeof data.presetSeconds === 'number' && data.presetSeconds >= 2 && data.presetSeconds <= 12) {
            appState.presetSeconds = data.presetSeconds;
        }
        if (typeof data.hintStep === 'number' && data.hintStep >= 0) {
            appState.hintStep = data.hintStep;
        }
        if (typeof data.teacherMode === 'boolean') {
            appState.teacherMode = data.teacherMode;
        }
        if (data.passedLessons && typeof data.passedLessons === 'object') {
            appState.passedLessons = sanitizePassedMap(LESSONS, data.passedLessons);
        }
        if (data.usedSolutionByLesson && typeof data.usedSolutionByLesson === 'object') {
            appState.usedSolutionByLesson = sanitizeFlagMap(LESSONS, data.usedSolutionByLesson);
        }
        if (data.wiresByLesson && typeof data.wiresByLesson === 'object') {
            var nextWires = createEmptyWiresMap();
            for (var j = 0; j < LESSONS.length; j++) {
                var les = LESSONS[j];
                nextWires[les.id] = sanitizeWiresForLesson(les, data.wiresByLesson[les.id]);
            }
            appState.wiresByLesson = nextWires;
        }
        if (data.powerWiresByLesson && typeof data.powerWiresByLesson === 'object') {
            var nextPW = createEmptyWiresMap();
            for (var jp = 0; jp < LESSONS.length; jp++) {
                var lesPW = LESSONS[jp];
                nextPW[lesPW.id] = sanitizePowerWiresForLesson(lesPW, data.powerWiresByLesson[lesPW.id]);
            }
            appState.powerWiresByLesson = nextPW;
        }
        if (data.placedByLesson && typeof data.placedByLesson === 'object') {
            var nextPlaced = createDefaultPlacedMap();
            for (var k = 0; k < LESSONS.length; k++) {
                var lesP = LESSONS[k];
                nextPlaced[lesP.id] = normalizePlacedComponentIds(lesP, data.placedByLesson[lesP.id]);
            }
            appState.placedByLesson = nextPlaced;
        }
        if (data.cartByLesson && typeof data.cartByLesson === 'object') {
            var nextCarts = createEmptyCartMap();
            for (var m = 0; m < LESSONS.length; m++) {
                var lesC = LESSONS[m];
                nextCarts[lesC.id] = sanitizeCart(data.cartByLesson[lesC.id]);
            }
            appState.cartByLesson = nextCarts;
        }
        if (data.requisitionApprovedByLesson && typeof data.requisitionApprovedByLesson === 'object') {
            var nextApproved = {};
            for (var a = 0; a < LESSONS.length; a++) {
                var lesId = LESSONS[a].id;
                if (data.requisitionApprovedByLesson[lesId]) nextApproved[lesId] = true;
            }
            appState.requisitionApprovedByLesson = nextApproved;
        }
        return true;
    } catch (e) {
        return false;
    }
}

function savePersistedState() {
    if (typeof localStorage === 'undefined') return;
    try {
        localStorage.setItem(STORAGE_KEY, serializePersistedState());
    } catch (e) {
        // ignore quota or private mode errors
    }
}

function loadPersistedState() {
    if (typeof localStorage === 'undefined') return false;
    try {
        return applyPersistedStateJson(localStorage.getItem(STORAGE_KEY));
    } catch (e) {
        return false;
    }
}

var appState = {
    theme: 'dark', // 'dark' | 'light'
    view: 'home', // 'home' | 'lab'
    labMode: 'preset', // 'preset' | 'assembly'
    boardStyle: 'schematic', // 'schematic' | 'cabinet'
    lessonId: LESSONS[0].id,
    categoryFilter: 'ALL',
    wiresByLesson: createEmptyWiresMap(),
    powerWiresByLesson: createEmptyWiresMap(),
    placedByLesson: createDefaultPlacedMap(),
    cartByLesson: createEmptyCartMap(),
    requisitionApprovedByLesson: {},
    requisitionFeedback: null,
    passedLessons: {}, // true = ผ่านด้วยตนเอง, 'assisted' = ผ่านโดยใช้เฉลยช่วย
    usedSolutionByLesson: {}, // บทที่ผู้เรียนกดเฉลยไปแล้ว (รีเซ็ตเมื่อล้างสายทั้งหมด)
    teacherMode: TEACHER_MODE_DEFAULT,
    backupNotice: null, // { type: 'ok' | 'error', text }
    editNotice: null, // ข้อความสถานะการแก้ไขสาย (ล้าง/เลิกทำ/ทำซ้ำ)
    wireColor: 'live', // 'live' | 'neutral'
    cabinetLayer: 'all', // 'all' | 'power' | 'control'
    selectedTerminal: null,
    selectedWireIndex: null,
    selectedPowerTerminal: null,
    selectedPowerWireIndex: null,
    draggingCompId: null,
    showDiagram: false,
    showCurrentFlow: false,
    showNetNumbers: false,
    guideStepIndex: 0,
    guideHintLevel: 1,
    guideExpanded: true,
    guideView: 'steps', // 'steps' | 'wires'
    wireFocusNo: null,
    wireRevealed: {},
    guideLessonId: null,
    homeSearchQuery: '',
    wiringNotice: null,
    breakerTrip: null, // { active: true, reason, trigger, lessonId }
    lastSimTrigger: null,
    faultIndexByLesson: {},
    faultRepaired: false,
    selectedDiagnosisId: null,
    diagnosisResult: null,
    probedTerminal: null,
    meterMode: false,
    meterRedTerm: null,
    meterBlackTerm: null,
    meterNotice: null,
    startHoldActive: false,
    tsProbeMode: 'single',
    powerOn: false, // แนะนำให้ปิดไฟก่อนต่อสาย แล้วค่อยเปิดเบรกเกอร์ทดสอบ
    startPressed: false,
    start2Pressed: false,
    revPressed: false,
    jogPressed: false,
    jogReleasing: false,
    stopPressed: false,
    stop2Pressed: false,
    overloadTripped: false,
    overload2Tripped: false,
    selectorMode: 'OFF', // 'MAN' | 'OFF' | 'AUTO'
    ls1Tripped: false,   // Limit Switch 1 (สุดทาง FWD)
    ls2Tripped: false,   // Limit Switch 2 (สุดทาง REV)
    pressureFull: false, // Pressure Switch (false = แรงดันต่ำ/ต่อ NC, true = แรงดันเต็ม/เปิด)
    tankLow: false,      // s1 (Float_SW -> R2)
    flowActive: false,   // s0 (Flow_SW -> R1)
    presetSeconds: 5,
    elapsedSeconds: 0,
    t1TimedOut: false,
    t2TimedOut: false,
    coils: {},
    hintStep: 0,
    gradeResult: null,
    lastTick: null,
    rafId: null
};

function currentLesson() {
    return getLessonById(appState.lessonId);
}

// ผ่านโดยใช้เฉลยช่วย: กดเฉลยสาย/ใบเบิกไปแล้ว หรือกำลังอยู่ในโหมดซ่อมบำรุงที่โหลดสายเฉลยให้
function isAssistedAttempt(lessonId) {
    return Boolean(appState.usedSolutionByLesson[lessonId]) || appState.labMode === 'troubleshoot';
}

function markSolutionUsed(lessonId) {
    appState.usedSolutionByLesson[lessonId] = true;
}

function currentWires() {
    if (appState.labMode === 'troubleshoot') {
        return currentLesson().solutionWires || [];
    }
    return appState.wiresByLesson[appState.lessonId] || [];
}

// ---------- เลิกทำ / ทำซ้ำ การเดินสาย (เก็บในหน่วยความจำ ไม่บันทึกลง localStorage) ----------
var wiringHistory = createEditHistory();
var undoTxnId = 0;
var lastRecordedTxnId = -1;

// เหตุการณ์ผู้ใช้ 1 ครั้ง (คลิก/กดแป้น) = 1 ธุรกรรม เพื่อให้การล้างสายควบคุม+กำลังพร้อมกันเลิกทำได้ในครั้งเดียว
function beginUndoTxn() {
    undoTxnId++;
    appState.editNotice = null;
}

function currentWiringSnapshot() {
    var id = appState.lessonId;
    return makeWiringSnapshot(appState.wiresByLesson[id], appState.powerWiresByLesson[id], appState.usedSolutionByLesson[id]);
}

function recordUndoSnapshot() {
    if (appState.labMode === 'troubleshoot') return;
    if (lastRecordedTxnId === undoTxnId) return;
    lastRecordedTxnId = undoTxnId;
    historyPush(wiringHistory, appState.lessonId, currentWiringSnapshot());
}

function applyWiringSnapshot(snap) {
    var id = appState.lessonId;
    appState.wiresByLesson[id] = sanitizeWiresForLesson(getLessonById(id), snap.wires);
    appState.powerWiresByLesson[id] = sanitizePowerWiresForLesson(getLessonById(id), snap.powerWires);
    if (snap.usedSolution) appState.usedSolutionByLesson[id] = true;
    else delete appState.usedSolutionByLesson[id];
    appState.selectedTerminal = null;
    appState.selectedWireIndex = null;
    appState.selectedPowerTerminal = null;
    appState.selectedPowerWireIndex = null;
    appState.coils = {};
    appState.elapsedSeconds = 0;
    appState.t1TimedOut = false;
    appState.gradeResult = null;
}

function undoWiring() {
    if (appState.labMode === 'troubleshoot') return false;
    var snap = historyUndo(wiringHistory, appState.lessonId, currentWiringSnapshot());
    if (!snap) return false;
    applyWiringSnapshot(snap);
    appState.editNotice = 'เลิกทำแล้ว';
    return true;
}

function redoWiring() {
    if (appState.labMode === 'troubleshoot') return false;
    var snap = historyRedo(wiringHistory, appState.lessonId, currentWiringSnapshot());
    if (!snap) return false;
    applyWiringSnapshot(snap);
    appState.editNotice = 'ทำซ้ำแล้ว';
    return true;
}

function confirmAction(message) {
    if (typeof window === 'undefined' || typeof window.confirm !== 'function') return true;
    return window.confirm(message);
}

function countCurrentWireEdits() {
    return currentWires().length + currentPowerWires().length;
}

function setCurrentWires(nextWires) {
    recordUndoSnapshot();
    appState.wiresByLesson[appState.lessonId] = nextWires;
}

function currentPowerWires() {
    if (appState.labMode === 'troubleshoot') {
        return getPowerSchemaForLesson(currentLesson()).solutionPowerWires || [];
    }
    return appState.powerWiresByLesson[appState.lessonId] || [];
}

function setCurrentPowerWires(nextPowerWires) {
    recordUndoSnapshot();
    appState.powerWiresByLesson[appState.lessonId] = nextPowerWires;
}

function currentPlacedIds(lesson) {
    var les = lesson || currentLesson();
    if (appState.labMode !== 'assembly') {
        return (les.components || []).map(function (c) { return c.id; });
    }
    if (!isRequisitionApproved(les)) {
        return getFixedComponentIds(les);
    }
    var raw = appState.placedByLesson[les.id] || getFixedComponentIds(les);
    return normalizePlacedComponentIds(les, raw);
}

function setCurrentPlacedIds(nextIds) {
    var les = currentLesson();
    appState.placedByLesson[les.id] = normalizePlacedComponentIds(les, nextIds);
}

function removeWiresForComponent(lesson, compId) {
    var termMap = {};
    (lesson.terminals || []).forEach(function (t) {
        if (t.comp === compId) termMap[t.id] = true;
    });
    var nextWires = currentWires().filter(function (w) {
        return !termMap[w.from] && !termMap[w.to];
    });
    setCurrentWires(nextWires);
    if (appState.selectedTerminal && termMap[appState.selectedTerminal]) {
        appState.selectedTerminal = null;
    }
    appState.selectedWireIndex = null;

    var pSchema = getPowerSchemaForLesson(lesson);
    var pTermMap = {};
    pSchema.terminals.forEach(function (pt) {
        if (pt.comp === compId) pTermMap[pt.id] = true;
    });
    var nextPowerWires = currentPowerWires().filter(function (pw) {
        return !pTermMap[pw.from] && !pTermMap[pw.to];
    });
    setCurrentPowerWires(nextPowerWires);
    if (appState.selectedPowerTerminal && pTermMap[appState.selectedPowerTerminal]) {
        appState.selectedPowerTerminal = null;
    }
    appState.selectedPowerWireIndex = null;
}

function placeComponent(compId) {
    if (appState.powerOn || appState.labMode !== 'assembly') return false;
    var lesson = currentLesson();
    var placed = currentPlacedIds(lesson);
    if (placed.indexOf(compId) !== -1) return false;
    setCurrentPlacedIds(placed.concat([compId]));
    appState.gradeResult = null;
    return true;
}

function togglePlaceComponent(compId) {
    if (appState.powerOn || appState.labMode !== 'assembly') return false;
    var lesson = currentLesson();
    var fixedIds = getFixedComponentIds(lesson);
    if (fixedIds.indexOf(compId) !== -1) return false;
    var placed = currentPlacedIds(lesson);
    if (placed.indexOf(compId) !== -1) {
        var remaining = placed.filter(function (id) { return id !== compId; });
        setCurrentPlacedIds(remaining);
        removeWiresForComponent(lesson, compId);
        appState.coils = {};
        appState.gradeResult = null;
        return true;
    }
    setCurrentPlacedIds(placed.concat([compId]));
    appState.gradeResult = null;
    return true;
}

function placeAllComponents() {
    var lesson = currentLesson();
    var allIds = (lesson.components || []).map(function (c) { return c.id; });
    setCurrentPlacedIds(allIds);
    appState.gradeResult = null;
}

function clearPlacedComponents() {
    if (appState.powerOn) return;
    var lesson = currentLesson();
    setCurrentPlacedIds(getFixedComponentIds(lesson));
    setCurrentWires([]);
    setCurrentPowerWires([]);
    appState.selectedTerminal = null;
    appState.selectedWireIndex = null;
    appState.selectedPowerTerminal = null;
    appState.selectedPowerWireIndex = null;
    appState.coils = {};
    appState.gradeResult = null;
}

function setLabMode(nextMode) {
    if (nextMode !== 'preset' && nextMode !== 'assembly' && nextMode !== 'troubleshoot') return;
    if (appState.labMode === nextMode) return;
    appState.labMode = nextMode;
    appState.powerOn = false;
    appState.breakerTrip = null;
    appState.lastSimTrigger = null;
    appState.guideHintLevel = 1;
    appState.wireFocusNo = null;
    appState.wireRevealed = {};
    appState.selectedTerminal = null;
    appState.selectedWireIndex = null;
    appState.selectedPowerTerminal = null;
    appState.selectedPowerWireIndex = null;
    appState.coils = {};
    appState.elapsedSeconds = 0;
    appState.t1TimedOut = false;
    appState.gradeResult = null;
    appState.requisitionFeedback = null;
    appState.faultRepaired = false;
    appState.selectedDiagnosisId = null;
    appState.diagnosisResult = null;
    appState.probedTerminal = null;
    resetMeterState();
    stopTimerLoop();
}

function isTwoPointMeterAvailable(lesson) {
    var les = lesson || currentLesson();
    if (!les || les.id !== 'dol') return false;
    var isToolRoomPhase = appState.labMode === 'assembly' && !isRequisitionApproved(les);
    return !isToolRoomPhase;
}

function isTwoPointMeterActive(lesson) {
    if (!isTwoPointMeterAvailable(lesson)) return false;
    if (appState.labMode === 'troubleshoot') {
        return appState.tsProbeMode === 'two_point';
    }
    return Boolean(appState.meterMode);
}

function releaseStartHold() {
    if (appState.startHoldActive) {
        appState.startHoldActive = false;
        appState.startPressed = false;
    }
}

function resetMeterState() {
    appState.meterMode = false;
    appState.meterRedTerm = null;
    appState.meterBlackTerm = null;
    appState.meterNotice = null;
    appState.tsProbeMode = 'single';
    releaseStartHold();
}

function currentFaultScenario(lesson) {
    var les = lesson || currentLesson();
    var list = getFaultScenariosForLesson(les);
    if (!list || list.length === 0) return null;
    var idx = Number(appState.faultIndexByLesson[les.id]) || 0;
    return list[((idx % list.length) + list.length) % list.length];
}

function currentActiveFault(lesson) {
    if (appState.labMode !== 'troubleshoot' || appState.faultRepaired) return null;
    return currentFaultScenario(lesson);
}

function selectFaultScenario(randomMode) {
    var lesson = currentLesson();
    var list = getFaultScenariosForLesson(lesson);
    if (!list || list.length === 0) return;
    var cur = Number(appState.faultIndexByLesson[lesson.id]) || 0;
    var next = (cur + 1) % list.length;
    if (randomMode && list.length > 1) {
        var pick = Math.floor(Math.random() * list.length);
        if (pick === cur) pick = (cur + 1) % list.length;
        next = pick;
    }
    appState.faultIndexByLesson[lesson.id] = next;
    appState.faultRepaired = false;
    appState.selectedDiagnosisId = null;
    appState.diagnosisResult = null;
    appState.probedTerminal = null;
    appState.meterRedTerm = null;
    appState.meterBlackTerm = null;
    appState.meterNotice = null;
    releaseStartHold();
    appState.powerOn = false;
    appState.breakerTrip = null;
    appState.lastSimTrigger = null;
    appState.coils = {};
    appState.elapsedSeconds = 0;
    appState.t1TimedOut = false;
    stopTimerLoop();
}

function submitTroubleshootingDiagnosis() {
    var scenario = currentFaultScenario(currentLesson());
    var res = checkTroubleshootingDiagnosis(scenario, appState.selectedDiagnosisId);
    appState.diagnosisResult = res;
    if (res.correct) {
        appState.faultRepaired = true;
    }
    return res;
}

function currentCart(lesson) {
    var les = lesson || currentLesson();
    if (!appState.cartByLesson[les.id]) {
        appState.cartByLesson[les.id] = {};
    }
    return appState.cartByLesson[les.id];
}

function isRequisitionApproved(lesson) {
    var les = lesson || currentLesson();
    if (appState.labMode !== 'assembly') return true;
    return Boolean(appState.requisitionApprovedByLesson[les.id]);
}

function adjustCartItem(sku, delta) {
    var item = getToolRoomItemBySku(sku);
    if (!item) return false;
    var lesson = currentLesson();
    var cart = Object.assign({}, currentCart(lesson));
    var cur = cart[sku] || 0;
    var next = Math.max(0, Math.min(item.maxQty, cur + delta));
    if (next === cur) return false;
    if (next === 0) {
        delete cart[sku];
    } else {
        cart[sku] = next;
    }
    appState.cartByLesson[lesson.id] = cart;
    appState.requisitionFeedback = null;
    return true;
}

function clearCart() {
    var lesson = currentLesson();
    appState.cartByLesson[lesson.id] = {};
    appState.requisitionFeedback = null;
}

function submitRequisition() {
    var lesson = currentLesson();
    var res = validateToolRoomCart(lesson, currentCart(lesson));
    appState.requisitionFeedback = res;
    if (res.ok) {
        appState.requisitionApprovedByLesson[lesson.id] = true;
        if (!appState.placedByLesson[lesson.id] || appState.placedByLesson[lesson.id].length === 0) {
            setCurrentPlacedIds(getFixedComponentIds(lesson));
        }
        appState.gradeResult = null;
    }
    return res;
}

function reopenToolRoom() {
    var lesson = currentLesson();
    appState.requisitionApprovedByLesson[lesson.id] = false;
    appState.requisitionFeedback = null;
    appState.powerOn = false;
    appState.breakerTrip = null;
    appState.lastSimTrigger = null;
    appState.guideHintLevel = 1;
    appState.wireFocusNo = null;
    appState.wireRevealed = {};
    appState.selectedTerminal = null;
    appState.selectedWireIndex = null;
    appState.coils = {};
    appState.elapsedSeconds = 0;
    appState.t1TimedOut = false;
    appState.gradeResult = null;
    resetMeterState();
    stopTimerLoop();
}

function applyTeacherRequisitionSolution() {
    var lesson = currentLesson();
    appState.cartByLesson[lesson.id] = getLessonRequiredCart(lesson);
    appState.requisitionApprovedByLesson[lesson.id] = true;
    appState.requisitionFeedback = validateToolRoomCart(lesson, appState.cartByLesson[lesson.id]);
    placeAllComponents();
    appState.gradeResult = null;
}

function wireExists(wires, a, b) {
    return wires.some(function (w) {
        return (w.from === a && w.to === b) || (w.from === b && w.to === a);
    });
}

function isNeutralTerminalId(termId) {
    if (!termId) return false;
    return termId === 'N' || /_(A2|X2)$/.test(termId);
}

function inferWireColor(fromId, toId, wires) {
    if (isNeutralTerminalId(fromId) || isNeutralTerminalId(toId)) {
        return 'neutral';
    }
    var list = wires || [];
    for (var i = 0; i < list.length; i++) {
        var w = list[i];
        if (w && w.color === 'neutral' &&
            (w.from === fromId || w.to === fromId || w.from === toId || w.to === toId)) {
            return 'neutral';
        }
    }
    return 'live';
}

function getBreakerTripReasonText(reason) {
    if (reason === 'CONTROL_SHORT') return 'วงจรควบคุม L ชน N';
    if (reason === 'CONTACTOR_CONFLICT') return 'คอนแทคเตอร์ทำงานขัดกัน';
    if (reason === 'POWER_PHASE_SHORT') return 'ลัดวงจรระหว่างเฟสในวงจรกำลัง';
    return 'ตรวจพบความผิดปกติทางไฟฟ้า';
}

function getBreakerTripTriggerText(trigger) {
    switch (trigger) {
        case 'POWER_ON': return 'เปิดเบรกเกอร์';
        case 'START': return 'กดปุ่ม START';
        case 'START2': return 'กดปุ่ม START 2';
        case 'REV': return 'กดปุ่ม REV';
        case 'JOG': return 'กดปุ่ม JOG';
        case 'STOP': return 'กดปุ่ม STOP';
        case 'STOP2': return 'กดปุ่ม STOP 2';
        case 'SELECTOR': return 'เปลี่ยนสวิตช์เลือกโหมด';
        case 'SENSOR': return 'เปลี่ยนสถานะเซนเซอร์/สวิตช์';
        case 'TIMER': return 'Timer ครบเวลา';
        case 'OVERLOAD': return 'เปลี่ยนสถานะโอเวอร์โหลด F2';
        case 'OVERLOAD2': return 'เปลี่ยนสถานะโอเวอร์โหลด F3';
        default: return '';
    }
}

function getBreakerTripMessage(trip) {
    if (!trip || !trip.active) return '';
    var reasonText = getBreakerTripReasonText(trip.reason);
    var triggerText = getBreakerTripTriggerText(trip.trigger);
    return 'เบรกเกอร์ตัดอัตโนมัติ: ' + reasonText +
        (triggerText ? ' (หลังเหตุการณ์: ' + triggerText + ')' : '') +
        ' — กรุณาตรวจสอบและแก้ไขสายก่อนเปิดเบรกเกอร์ใหม่';
}

function renderBreakerTripNoticeHtml() {
    if (!appState.breakerTrip || !appState.breakerTrip.active) return '';
    var msg = getBreakerTripMessage(appState.breakerTrip);
    return '<div class="wiring-notice is-danger breaker-trip-notice" role="alert" data-breaker-trip-notice="' + escapeHtml(appState.breakerTrip.reason || '') + '">' +
        '<span class="trip-notice-body">' +
            '<span class="trip-badge">' + escapeHtml('TRIP') + '</span>' +
            '<span>' + escapeHtml(msg) + '</span>' +
        '</span>' +
    '</div>';
}

function currentSimInputs(powerOnOverride) {
    return {
        powerOn: typeof powerOnOverride === 'boolean' ? powerOnOverride : appState.powerOn,
        startPressed: appState.startPressed,
        start2Pressed: appState.start2Pressed,
        revPressed: appState.revPressed,
        jogPressed: appState.jogPressed,
        jogReleasing: appState.jogReleasing,
        stopPressed: appState.stopPressed,
        stop2Pressed: appState.stop2Pressed,
        overloadTripped: appState.overloadTripped,
        overload2Tripped: appState.overload2Tripped,
        selectorMode: appState.selectorMode,
        ls1Tripped: appState.ls1Tripped,
        ls2Tripped: appState.ls2Tripped,
        pressureFull: appState.pressureFull,
        tankLow: appState.tankLow,
        flowActive: appState.flowActive,
        t1TimedOut: appState.t1TimedOut,
        t2TimedOut: appState.t2TimedOut
    };
}

function evaluateNow(triggerHint) {
    var lesson = currentLesson();
    var placedArg = appState.labMode === 'assembly' ? currentPlacedIds(lesson) : null;
    var activeFault = currentActiveFault(lesson);
    var wires = currentWires();
    var trigger = triggerHint || appState.lastSimTrigger || null;
    appState.lastSimTrigger = null;
    var sim = solveCircuit(lesson, wires, currentSimInputs(), appState.coils, placedArg, activeFault);

    if (sim.powerOn) {
        var checkPower = appState.boardStyle === 'cabinet';
        var powerSim = checkPower
            ? solvePowerCircuit(lesson, currentPowerWires(), sim.coils || {}, true)
            : null;
        var tripReason = classifyBreakerTrip(sim, powerSim, checkPower);
        if (tripReason) {
            appState.breakerTrip = {
                active: true,
                reason: tripReason,
                trigger: trigger,
                lessonId: lesson.id
            };
            releaseStartHold();
            appState.powerOn = false;
            appState.coils = {};
            stopTimerLoop();
            appState.elapsedSeconds = 0;
            appState.t1TimedOut = false;
            appState.t2TimedOut = false;
            var offSim = solveCircuit(lesson, wires, currentSimInputs(false), {}, placedArg, activeFault);
            appState.coils = offSim.coils;
            return offSim;
        }
    }

    appState.coils = sim.coils;

    // จัดการ Timer T1 (และ T2 สำหรับวงจรกลับทางหมุนอัตโนมัติ Cyclic)
    var timerRunning = lesson.hasTimer && sim.powerOn && !sim.shortCircuit && (sim.coils.T1 || (lesson.hasCyclicTimers && sim.coils.T2));
    if (timerRunning) {
        startTimerLoop();
    } else {
        stopTimerLoop();
        if (!sim.coils.T1 && !(lesson.hasCyclicTimers && sim.coils.T2)) {
            appState.elapsedSeconds = 0;
            appState.t1TimedOut = false;
            appState.t2TimedOut = false;
        }
    }
    return sim;
}

function startTimerLoop() {
    if (typeof requestAnimationFrame === 'undefined' || appState.rafId !== null) return;
    appState.lastTick = performance.now();
    appState.rafId = requestAnimationFrame(tickTimer);
}

function stopTimerLoop() {
    if (typeof cancelAnimationFrame !== 'undefined' && appState.rafId !== null) {
        cancelAnimationFrame(appState.rafId);
        appState.rafId = null;
    }
    appState.lastTick = null;
}

function tickTimer(now) {
    var lesson = currentLesson();
    var anyTimer = appState.coils.T1 || (lesson.hasCyclicTimers && appState.coils.T2);
    if (!appState.powerOn || !anyTimer) {
        stopTimerLoop();
        return;
    }
    var dt = (now - (appState.lastTick || now)) / 1000;
    appState.lastTick = now;

    if (!appState.t1TimedOut && appState.coils.T1) {
        appState.elapsedSeconds = Math.min(appState.presetSeconds, appState.elapsedSeconds + dt);
        if (appState.elapsedSeconds >= appState.presetSeconds) {
            appState.t1TimedOut = true;
            if (lesson.hasCyclicTimers) {
                appState.elapsedSeconds = 0;
            }
            appState.lastSimTrigger = 'TIMER';
            renderApp();
            return;
        }
        updateTimerDomOnly();
        appState.rafId = requestAnimationFrame(tickTimer);
    } else if (lesson.hasCyclicTimers && appState.t1TimedOut && appState.coils.T2) {
        appState.elapsedSeconds = Math.min(appState.presetSeconds, appState.elapsedSeconds + dt);
        if (appState.elapsedSeconds >= appState.presetSeconds) {
            appState.t1TimedOut = false;
            appState.t2TimedOut = false;
            appState.elapsedSeconds = 0;
            appState.lastSimTrigger = 'TIMER';
            renderApp();
            return;
        }
        updateTimerDomOnly();
        appState.rafId = requestAnimationFrame(tickTimer);
    } else {
        stopTimerLoop();
    }
}

function updateTimerDomOnly() {
    if (typeof document === 'undefined') return;
    var readout = document.getElementById('timerReadout');
    var bar = document.getElementById('timerFill');
    var cabDisp = document.getElementById('cabTimerDisplay');
    var remaining = Math.max(0, appState.presetSeconds - appState.elapsedSeconds);
    if (readout) readout.textContent = appState.elapsedSeconds.toFixed(1) + ' / ' + appState.presetSeconds.toFixed(1) + ' s';
    if (bar) bar.setAttribute('value', String(Math.round((appState.elapsedSeconds / appState.presetSeconds) * 100)));
    if (cabDisp) cabDisp.textContent = remaining.toFixed(1) + 's';
}

function formatTerminalName(lesson, termId) {
    var term = findTerminal(lesson, termId);
    if (!term) return termId;
    var compLabel = term.comp;
    for (var i = 0; i < lesson.components.length; i++) {
        if (lesson.components[i].id === term.comp) {
            compLabel = lesson.components[i].label;
            break;
        }
    }
    return compLabel + ' · ขั้ว ' + term.label;
}

function renderWireInspector(lesson, wires, sim) {
    var idx = appState.selectedWireIndex;
    if (typeof idx !== 'number' || !wires[idx]) return '';
    var w = wires[idx];
    var isLive = Boolean(sim.powerOn && (sim.liveNodes[w.from] || sim.liveNodes[w.to]));
    var isNeutral = Boolean(sim.powerOn && !isLive && (sim.neutralNodes[w.from] || sim.neutralNodes[w.to]));
    var stateText = !sim.powerOn
        ? 'เบรกเกอร์ปิด'
        : (sim.shortCircuit && isLive ? 'ลัดวงจร!' : (isLive ? 'มีไฟ 220V (Live)' : (isNeutral ? 'สายนิวทรัล (N)' : 'ยังไม่มีไฟ')));
    var typeText = w.color === 'neutral' ? 'สายนิวทรัล (N)' : 'สายไฟ (L)';

    return '<div class="wire-inspector" role="region" aria-label="ข้อมูลสายไฟที่เลือก">' +
        '<div class="wire-inspector-info">' +
            '<span class="wire-badge">สายเส้นที่ #' + (idx + 1) + '</span>' +
            '<strong class="wire-route">' + escapeHtml(formatTerminalName(lesson, w.from)) +
            ' <span class="wire-arrow">↔</span> ' +
            escapeHtml(formatTerminalName(lesson, w.to)) + '</strong>' +
            '<span class="wire-meta">' + escapeHtml(typeText) + ' · ' + escapeHtml(stateText) + '</span>' +
        '</div>' +
        '<div class="wire-inspector-actions">' +
            '<button type="button" class="mini-btn danger" data-action="delete-selected-wire">ลบสายนี้ (Del)</button>' +
            '<button type="button" class="mini-btn" data-action="deselect-wire">ปิด (Esc)</button>' +
        '</div>' +
    '</div>';
}

function renderBanner(sim) {
    var text = 'โหมดต่อสาย (เบรกเกอร์ปิด) — คลิกขั้วต่อสายได้เลย';
    var stateAttr = 'OFF';
    if (!sim.powerOn && appState.breakerTrip && appState.breakerTrip.active) {
        stateAttr = 'DANGER';
        text = getDiagramViewMode(currentLesson()) === 'split'
            ? '[TRIP] เบรกเกอร์ตัดวงจร — ดูสาเหตุที่แผง'
            : '[TRIP] ' + getBreakerTripMessage(appState.breakerTrip);
    } else if (sim.powerOn) {
        if (sim.shortCircuit) {
            stateAttr = 'DANGER';
            text = 'ลัดวงจร! L ชน N โดยตรง — กรุณาปิดเบรกเกอร์และตรวจสายใหม่';
        } else if (sim.phaseShort) {
            stateAttr = 'DANGER';
            text = 'อันตราย! คอยล์ทำงานชนกัน (Phase Short) — ตรวจ NC Interlock';
        } else if (sim.motorMode === 'OVERLOAD') {
            stateAttr = 'DANGER';
            text = 'โอเวอร์โหลดทริป (F2 ตัดวงจร) — กด Reset OL ก่อนสตาร์ทใหม่';
        } else if (sim.motorMode === 'DRY_RUN_ALARM') {
            stateAttr = 'DANGER';
            text = 'แจ้งเตือนน้ำแห้ง (DRY-RUN ALARM)! T1 ตัดปั๊มแล้ว — บิด SE ไป OFF เพื่อรีเซ็ต';
        } else if (sim.motorMode === 'STAR') {
            stateAttr = 'STAR';
            text = 'กำลังสตาร์ทแบบ STAR (Y) — K1 + T1 + K3 ทำงาน';
        } else if (sim.motorMode === 'PUMP_RUN') {
            stateAttr = 'RUN';
            text = appState.selectorMode === 'AUTO'
                ? (sim.coils.T1 ? 'ปั๊มน้ำเริ่มสูบ (AUTO) — T1 กำลังจับเวลารอน้ำไหลเข้า Flow_SW' : 'ปั๊มน้ำกำลังสูบปกติ (AUTO · มีน้ำไหลผ่าน Flow_SW)')
                : 'ปั๊มน้ำกำลังทำงานปกติ (โหมด MAN)';
        } else if (sim.motorMode === 'COMP_RUN') {
            stateAttr = 'RUN';
            text = appState.selectorMode === 'AUTO'
                ? 'ปั๊มลมกำลังอัดลมอัตโนมัติ (AUTO · แรงดันต่ำกว่าเกณฑ์ PS ปิด)'
                : 'ปั๊มลมกำลังทำงานปกติ (โหมด MAN)';
        } else if (sim.motorMode === 'SEQ_M1') {
            stateAttr = 'STAR';
            text = currentLesson().hasTimer
                ? 'มอเตอร์ตัวที่ 1 (M1) กำลังเดิน — Timer T1 กำลังนับถอยหลังเตรียมสตาร์ท M2'
                : 'มอเตอร์ตัวที่ 1 (M1) กำลังเดิน — อนุญาตให้กด START M2 (S4) ได้แล้ว';
        } else if (sim.motorMode === 'SEQ_BOTH') {
            stateAttr = 'RUN';
            text = 'มอเตอร์ M1 + M2 ทำงานเรียงลำดับครบทั้ง 2 ตัวแล้ว';
        } else if (sim.motorMode === 'SEQ_STOP_WAIT') {
            stateAttr = 'STAR';
            text = 'M2 หยุดแล้ว — M1 กำลังเดินเคลียร์ของและรอ Timer T1 ตัดหยุดตาม';
        } else if (sim.motorMode === 'SEQ_M2_ONLY') {
            stateAttr = 'STAR';
            text = 'มอเตอร์ตัวที่ 2 (M2) กำลังทำงาน';
        } else if (sim.motorMode === 'PUMP1_RUN') {
            stateAttr = 'RUN';
            text = appState.overload2Tripped
                ? 'ปั๊ม 2 ทริป (F3)! ระบบสลับมาเดินปั๊ม 1 (K1) สำรองอัตโนมัติ'
                : 'ปั๊มน้ำตัวที่ 1 (K1) กำลังทำงานปกติ';
        } else if (sim.motorMode === 'PUMP2_RUN') {
            stateAttr = 'RUN';
            text = appState.overloadTripped
                ? 'ปั๊ม 1 ทริป (F2)! ระบบสลับมาเดินปั๊ม 2 (K2) สำรองอัตโนมัติ'
                : 'ปั๊มน้ำตัวที่ 2 (K2) กำลังทำงานปกติ';
        } else if (sim.motorMode === 'BRAKING') {
            stateAttr = 'STAR';
            text = 'กำลังเบรกมอเตอร์ (K2) — Timer T1 กำลังนับถอยหลังเพื่อตัดเบรกอัตโนมัติ';
        } else if (sim.motorMode === 'JOG') {
            stateAttr = 'STAR';
            text = 'กำลังเดินเครื่องชั่วคราว (JOG / INCHING) — ปล่อยปุ่มเพื่อหยุดทันที';
        } else if (sim.motorMode === 'DELTA' || sim.motorMode === 'RUN' || sim.motorMode === 'FWD' || sim.motorMode === 'REV') {
            stateAttr = 'RUN';
            text = 'มอเตอร์กำลังทำงานปกติ (' + sim.motorMode + ')';
        } else {
            stateAttr = 'READY';
            text = 'เบรกเกอร์เปิด (220VAC พร้อมใช้งาน) — ทดสอบควบคุมวงจรได้';
        }
    }
    return '<div class="status-banner" data-state="' + stateAttr + '" role="status" aria-live="polite">' +
        '<span class="status-dot"></span><span>' + escapeHtml(text) + '</span></div>';
}

var SPLIT_VIEW_MEDIA_QUERY = '(min-width: 1800px)';
var splitViewMql = null;
var splitViewListenerBound = false;

function isSplitViewportWide() {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    try {
        return Boolean(window.matchMedia(SPLIT_VIEW_MEDIA_QUERY).matches);
    } catch (e) {
        return false;
    }
}

// แหล่งความจริงจุดเดียวสำหรับโหมดแสดงแบบวงจร: 'none' | 'replace' | 'split'
function getDiagramViewMode(lesson) {
    if (!appState.showDiagram) return 'none';
    var les = lesson || currentLesson();
    var isToolRoomPhase = appState.labMode === 'assembly' && !isRequisitionApproved(les);
    var canSplit = Boolean(
        les && les.id === 'dol' &&
        appState.boardStyle !== 'cabinet' &&
        appState.labMode !== 'troubleshoot' &&
        !isToolRoomPhase &&
        isSplitViewportWide()
    );
    return canSplit ? 'split' : 'replace';
}

function buildDiagramLiveState(lesson, sim) {
    if (!lesson || lesson.id !== 'dol') return null;
    var dInputs = currentSimInputs(sim.powerOn);
    var dPowerSim = appState.boardStyle === 'cabinet'
        ? solvePowerCircuit(lesson, currentPowerWires(), sim.coils || {}, sim.powerOn)
        : null;
    var dShowNet = Boolean(appState.showNetNumbers);
    return {
        sim: sim,
        contacts: getContactStates(lesson, dInputs, sim.coils || {}),
        powerSim: dPowerSim,
        boardStyle: appState.boardStyle,
        showNetNumbers: dShowNet,
        netMap: dShowNet ? buildReferenceNetMap(lesson) : null,
        breakerTrip: appState.breakerTrip
    };
}

function onSplitMediaChange() {
    if (appState.view === 'lab' && appState.showDiagram) {
        renderApp();
    }
}

function bindSplitMediaListener() {
    if (splitViewListenerBound) return;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    try {
        splitViewMql = window.matchMedia(SPLIT_VIEW_MEDIA_QUERY);
        if (splitViewMql && typeof splitViewMql.addEventListener === 'function') {
            splitViewMql.addEventListener('change', onSplitMediaChange);
            splitViewListenerBound = true;
        } else if (splitViewMql && typeof splitViewMql.addListener === 'function') {
            splitViewMql.addListener(onSplitMediaChange);
            splitViewListenerBound = true;
        }
    } catch (e) {
        // ignore unsupported matchMedia
    }
}

function renderDiagramToggleBtn(lesson) {
    var mode = getDiagramViewMode(lesson);
    var active = mode !== 'none';
    var label = mode === 'split'
        ? 'ปิดแบบวงจร (กลับแผงเต็ม)'
        : (mode === 'replace' ? '← กลับไปหน้าปฏิบัติการ' : 'ดูแบบวงจร (Single Line)');
    return '<button type="button" class="diagram-toggle-btn' + (active ? ' is-active' : '') + '" data-toggle-diagram="1" aria-pressed="' + active + '">' +
        escapeHtml(label) +
    '</button>';
}

function renderCurrentFlowToggleBtn(lesson) {
    if (getDiagramViewMode(lesson) === 'replace' || appState.boardStyle === 'cabinet') return '';
    var active = Boolean(appState.showCurrentFlow);
    return '<button type="button" class="diagram-toggle-btn flow-toggle-btn' + (active ? ' is-active' : '') + '" data-toggle-flow="1" aria-pressed="' + active + '">' +
        (active ? 'กำลังแสดงทิศทางกระแส' : 'แสดงทิศทางกระแส') +
    '</button>';
}

function hasLessonWiringSteps(lesson) {
    return Boolean(lesson && Array.isArray(lesson.wiringSteps) && lesson.wiringSteps.length > 0);
}

function shouldUseGuidedWiring(lesson) {
    var isToolRoomPhase = appState.labMode === 'assembly' && !isRequisitionApproved(lesson);
    var diagramMode = getDiagramViewMode(lesson);
    return Boolean(diagramMode !== 'replace' && !isToolRoomPhase && appState.labMode !== 'troubleshoot' &&
        appState.boardStyle !== 'cabinet' && hasLessonWiringSteps(lesson));
}

function shouldHideLegacyHints(lesson) {
    var isToolRoomPhase = appState.labMode === 'assembly' && !isRequisitionApproved(lesson);
    var diagramMode = getDiagramViewMode(lesson);
    return Boolean(
        shouldUseGuidedWiring(lesson) ||
        appState.labMode === 'troubleshoot' ||
        (isToolRoomPhase && hasLessonWiringSteps(lesson)) ||
        (diagramMode === 'replace' && hasLessonWiringSteps(lesson)) ||
        (appState.boardStyle === 'cabinet' && hasLessonWiringSteps(lesson))
    );
}

function getGuideStepStatusMeta(status) {
    if (status === 'completed') return { icon: '✓', text: 'ต่อครบ' };
    if (status === 'in_progress') return { icon: '●', text: 'กำลังทำ' };
    if (status === 'warning') return { icon: '⚠', text: 'ต่างจากแบบอ้างอิง' };
    return { icon: '○', text: 'ยังไม่เริ่ม' };
}

function getGuideHighlightState(lesson, evalResult) {
    var compMap = {};
    var termMap = {};
    if (!evalResult || appState.labMode === 'troubleshoot' || getDiagramViewMode(lesson) === 'replace' ||
        appState.boardStyle === 'cabinet' || !appState.guideExpanded || appState.guideView === 'wires') {
        return { comps: null, terms: null };
    }
    var idx = Math.max(0, Math.min(evalResult.steps.length - 1, appState.guideStepIndex || 0));
    var step = evalResult.steps[idx];
    if (!step) return { comps: null, terms: null };
    if (appState.guideHintLevel >= 2) {
        for (var c = 0; c < step.componentIds.length; c++) {
            compMap[step.componentIds[c]] = true;
        }
    }
    if (appState.guideHintLevel >= 3) {
        var conns = step.connections || [];
        var hasIncomplete = false;
        for (var i = 0; i < conns.length; i++) {
            if (!conns[i].completed) {
                hasIncomplete = true;
                termMap[conns[i].from] = true;
                termMap[conns[i].to] = true;
            }
        }
        if (!hasIncomplete) {
            for (var j = 0; j < conns.length; j++) {
                termMap[conns[j].from] = true;
                termMap[conns[j].to] = true;
            }
        }
    }
    return {
        comps: appState.guideHintLevel >= 2 ? compMap : null,
        terms: appState.guideHintLevel >= 3 ? termMap : null
    };
}

function getComponentLabelById(lesson, compId) {
    var list = (lesson && lesson.components) || [];
    for (var i = 0; i < list.length; i++) {
        if (list[i].id === compId) return list[i].label || compId;
    }
    return compId;
}

function renderGuidedWiringStrip(lesson, evalResult) {
    if (!evalResult || appState.labMode === 'troubleshoot' || getDiagramViewMode(lesson) === 'replace' || appState.boardStyle === 'cabinet') {
        return '';
    }
    var stepIdx = Math.max(0, Math.min(evalResult.steps.length - 1, appState.guideStepIndex || 0));
    var step = evalResult.steps[stepIdx];
    var curMeta = getGuideStepStatusMeta(step.status);
    var expanded = Boolean(appState.guideExpanded);
    var panelCls = 'guided-panel' + (evalResult.hasWarnings ? ' is-warning' : (evalResult.allCompleteClean ? ' is-complete' : ''));

    var pillsHtml = evalResult.steps.map(function (st, i) {
        var meta = getGuideStepStatusMeta(st.status);
        var active = i === stepIdx;
        var pillAria = 'ขั้นที่ ' + st.stepNo + ': ' + st.title + ' (' + meta.text + ')';
        var pillTitle = 'ขั้นที่ ' + st.stepNo + ' · ' + meta.text;
        return '<button type="button" class="guided-pill status-' + escapeHtml(st.status) + (active ? ' is-active' : '') +
            '" data-guide-step="' + i + '" aria-pressed="' + active + '" aria-label="' + escapeHtml(pillAria) + '" title="' + escapeHtml(pillTitle) + '">' +
            '<span>' + escapeHtml(meta.icon) + '</span><span>' + escapeHtml(String(st.stepNo)) + '</span></button>';
    }).join('');

    var summaryText = evalResult.hasWarnings
        ? '⚠ ต่างจากแบบอ้างอิง (' + evalResult.globalWarnings.length + ')'
        : (evalResult.allCompleteClean ? '✓ ต่อครบตามแบบ' : ('ขั้น ' + step.stepNo + ': ' + curMeta.icon + ' ' + curMeta.text));

    var isWireView = appState.guideView === 'wires';
    var viewBtnCls = 'mini-btn guide-view-toggle-btn' + (isWireView ? ' is-active' : '');

    return '<div class="' + panelCls + '" role="region" aria-label="' + escapeHtml('ไกด์เดินสายทีละขั้น') + '" data-guided-wiring="1" data-guide-complete-steps="' + evalResult.completedSteps + '" data-guide-total-steps="' + evalResult.totalSteps + '" data-guide-has-warnings="' + (evalResult.hasWarnings ? '1' : '0') + '">' +
        '<div class="guided-head">' +
            '<div class="guided-title-group">' +
                '<span class="guided-title">' + escapeHtml('ไกด์เดินสาย') + '</span>' +
                '<span class="guided-progress-pill mono">' + escapeHtml('สำเร็จ ' + evalResult.completedSteps + '/' + evalResult.totalSteps + ' ขั้น (' + evalResult.progressPercent + '%) · ' + evalResult.completedConnections + '/' + evalResult.totalConnections + ' คู่') + '</span>' +
                '<progress class="guided-progress-bar" max="100" value="' + evalResult.progressPercent + '" aria-label="' + escapeHtml('ความคืบหน้าไกด์เดินสาย') + '"></progress>' +
                '<span class="guided-progress-pill">' + escapeHtml(summaryText) + '</span>' +
            '</div>' +
            '<div class="guided-nav-right">' +
                '<div class="guided-pills" role="group" aria-label="' + escapeHtml('เลือกขั้นตอนการเดินสาย') + '">' + pillsHtml + '</div>' +
                '<button type="button" class="' + viewBtnCls + '" data-guide-view-toggle="1" aria-pressed="' + isWireView + '">' + escapeHtml('ตารางสาย') + '</button>' +
                '<button type="button" class="mini-btn" data-guide-toggle="1" aria-expanded="' + expanded + '">' + escapeHtml(expanded ? 'ย่อไกด์' : 'ขยายไกด์') + '</button>' +
            '</div>' +
        '</div>' +
    '</div>';
}

function formatShortTerminal(termId) {
    if (!termId) return '';
    var s = String(termId);
    var idx = s.indexOf('_');
    if (idx === -1) return s;
    return s.slice(0, idx) + ' (' + s.slice(idx + 1) + ')';
}

function isWireRowRevealed(row) {
    if (!row) return false;
    return row.status !== 'pending' ||
        Boolean(appState.wireRevealed && appState.wireRevealed[row.no]) ||
        Boolean(appState.teacherMode);
}

function getWireRowByNo(schedule, rowNo) {
    if (!schedule || !Array.isArray(schedule.rows) || typeof rowNo !== 'number') return null;
    for (var i = 0; i < schedule.rows.length; i++) {
        if (schedule.rows[i].no === rowNo) return schedule.rows[i];
    }
    return null;
}

function getWireFocusSvgState(schedule) {
    if (!schedule || appState.guideView !== 'wires' || !appState.guideExpanded || appState.wireFocusNo === null) {
        return null;
    }
    var row = getWireRowByNo(schedule, appState.wireFocusNo);
    if (!row) return null;
    return {
        from: row.from,
        to: row.to,
        status: row.status,
        revealed: isWireRowRevealed(row),
        wireIndex: row.wireIndex
    };
}

function getStepIndexForRow(lesson, row) {
    if (!lesson || !Array.isArray(lesson.wiringSteps) || !row) return -1;
    for (var i = 0; i < lesson.wiringSteps.length; i++) {
        if (lesson.wiringSteps[i].stepNo === row.stepNo) return i;
    }
    return -1;
}

// อุปกรณ์ของขั้วที่ระบุซึ่งยังไม่ได้ติดตั้ง (โหมดจัดแผงเอง)
function getUnplacedCompIds(lesson, termIds) {
    var placed = currentPlacedIds(lesson);
    var missing = [];
    termIds.forEach(function (termId) {
        var term = findTerminal(lesson, termId);
        if (term && term.comp && placed.indexOf(term.comp) === -1 && missing.indexOf(term.comp) === -1) missing.push(term.comp);
    });
    return missing;
}

function renderWireScheduleSidebar(lesson, schedule) {
    if (!schedule || appState.labMode === 'troubleshoot' || getDiagramViewMode(lesson) === 'replace' ||
        appState.boardStyle === 'cabinet' || !appState.guideExpanded) {
        return '';
    }
    var focusRow = getWireRowByNo(schedule, appState.wireFocusNo);
    var lastStepNo = null;
    var listItemsHtml = schedule.rows.map(function (row) {
        var groupHtml = '';
        if (row.stepNo !== lastStepNo) {
            lastStepNo = row.stepNo;
            groupHtml = '<li class="wire-group-head" role="presentation">' +
                escapeHtml('ขั้นที่ ' + row.stepNo + ': ' + row.stepTitle) +
            '</li>';
        }
        var revealed = isWireRowRevealed(row);
        var isFocused = Boolean(focusRow && focusRow.no === row.no);
        var done = row.status !== 'pending';
        var icon = done ? '✓' : '○';
        var statusText = row.status === 'pending'
            ? 'ยังไม่ต่อ'
            : (row.status === 'direct' ? 'ต่อแล้ว' : 'ต่อถึงกันผ่านสายอื่น');
        var fromLabel = formatShortTerminal(row.from);
        var toLabel = revealed ? formatShortTerminal(row.to) : '?';
        var kindLabel = row.kind === 'neutral' ? 'N' : 'L';
        var metaText = revealed ? ('#' + row.netNumber + ' · ' + kindLabel) : '';
        var rowCls = 'wire-row status-' + escapeHtml(row.status) + (isFocused ? ' is-focused' : '');

        return groupHtml +
            '<li class="wire-row-item">' +
                '<button type="button" class="' + rowCls + '" data-wire-row="' + row.no + '" aria-pressed="' + isFocused + '">' +
                    '<span class="wire-row-icon" aria-hidden="true">' + escapeHtml(icon) + '</span>' +
                    '<span class="wire-row-no mono">' + escapeHtml(String(row.no)) + '</span>' +
                    '<span class="wire-row-route mono">' + escapeHtml(fromLabel + ' → ' + toLabel) + '</span>' +
                    '<span class="wire-row-meta mono">' + escapeHtml(metaText) + '</span>' +
                    '<span class="sr-only">' + escapeHtml(' (' + statusText + ')') + '</span>' +
                '</button>' +
            '</li>';
    }).join('');

    var hasPending = schedule.rows.some(function (r) { return r.status === 'pending'; });
    var focusRevealed = focusRow ? isWireRowRevealed(focusRow) : false;
    var revealDisabled = !focusRow || focusRevealed;

    // ก่อนเปิดเผยปลายทาง ห้ามบอกชื่ออุปกรณ์ปลายทางที่ยังไม่ติดตั้ง
    var missingIds = focusRow && focusRow.status === 'pending'
        ? getUnplacedCompIds(lesson, focusRevealed ? [focusRow.from, focusRow.to] : [focusRow.from])
        : [];
    var statusParts = [];
    if (!focusRow) {
        statusParts.push(hasPending
            ? 'เลือกแถวเพื่อโฟกัสสาย หรือกด "เส้นที่ยังไม่ต่อถัดไป →"'
            : 'ต่อสายครบตามแบบแล้ว');
    } else if (focusRow.status === 'direct') {
        statusParts.push('แถว ' + focusRow.no + ': ต่อสายตรง ' + formatShortTerminal(focusRow.from) + ' → ' + formatShortTerminal(focusRow.to) + ' แล้ว');
    } else if (focusRow.status === 'via') {
        statusParts.push('แถว ' + focusRow.no + ': ต่อถึงกันผ่านสายอื่นในกลุ่ม #' + focusRow.netNumber);
    } else if (missingIds.length > 0) {
        statusParts.push('แถว ' + focusRow.no + ': ติดตั้ง ' + missingIds.join(' และ ') + ' ก่อน แล้ว' + (focusRevealed
            ? ('ต่อ ' + formatShortTerminal(focusRow.from) + ' → ' + formatShortTerminal(focusRow.to))
            : ('เริ่มจากขั้ว ' + formatShortTerminal(focusRow.from))));
    } else if (focusRevealed) {
        statusParts.push('แถว ' + focusRow.no + ': คลิกขั้ว ' + formatShortTerminal(focusRow.from) + ' แล้วต่อไปยัง ' + formatShortTerminal(focusRow.to));
    } else {
        statusParts.push('แถว ' + focusRow.no + ': เริ่มจากขั้ว ' + formatShortTerminal(focusRow.from) + ' (กด "ดูปลายทาง" หากต้องการคำใบ้)');
    }

    var extraCount = schedule.extraWires.length;
    var crossCount = 0;
    for (var ei = 0; ei < extraCount; ei++) {
        if (schedule.extraWires[ei].crossGroup) crossCount++;
    }
    var extraHtml = '';
    if (extraCount > 0) {
        extraHtml += ' · สายอื่นที่อยู่นอกตาราง ' + extraCount + ' เส้น';
    }
    var crossWarnHtml = crossCount > 0
        ? '<div class="guided-warn-box">' + escapeHtml('⚠ พบสายข้ามกลุ่มอ้างอิง ' + crossCount + ' เส้น กรุณาตรวจสอบสาย ?') + '</div>'
        : '';

    return '<div class="guided-body wire-schedule" data-wire-schedule="1">' +
        '<div class="guided-step-row">' +
            '<span class="guided-step-name">' + escapeHtml('ตารางสายตามแบบ') + '</span>' +
            '<span class="guided-step-meta mono">' + escapeHtml('ต่อแล้ว ' + schedule.completed + '/' + schedule.total) + '</span>' +
        '</div>' +
        '<ol class="wire-row-list" data-wire-row-list="1" tabindex="0" aria-label="' + escapeHtml('รายการสายตามแบบ') + '">' +
            listItemsHtml +
        '</ol>' +
        '<div class="wire-schedule-status" role="status">' + escapeHtml(statusParts.join('') + extraHtml) + '</div>' +
        crossWarnHtml +
        '<div class="guided-nav-row">' +
            '<div class="guided-nav-left">' +
                '<button type="button" class="mini-btn" data-wire-next="1"' + (!hasPending ? ' disabled' : '') + '>' + escapeHtml('เส้นที่ยังไม่ต่อถัดไป →') + '</button>' +
            '</div>' +
            '<div class="guided-nav-right">' +
                '<button type="button" class="mini-btn" data-wire-reveal="1"' + (revealDisabled ? ' disabled' : '') + '>' + escapeHtml('ดูปลายทาง') + '</button>' +
            '</div>' +
        '</div>' +
    '</div>';
}

function renderGuidedWiringSidebarDetail(lesson, evalResult) {
    if (!evalResult || appState.labMode === 'troubleshoot' || getDiagramViewMode(lesson) === 'replace' || appState.boardStyle === 'cabinet' || !appState.guideExpanded) {
        return '';
    }
    var stepIdx = Math.max(0, Math.min(evalResult.steps.length - 1, appState.guideStepIndex || 0));
    var step = evalResult.steps[stepIdx];
    var level = Math.max(1, Math.min(3, appState.guideHintLevel || 1));
    var curMeta = getGuideStepStatusMeta(step.status);
    var hintLevelText = level === 1 ? 'ระดับ 1: หลักการ' : (level === 2 ? 'ระดับ 2: อุปกรณ์ที่เกี่ยวข้อง' : 'ระดับ 3: คู่ขั้ว');

    var partsHtml = '';
    if (level >= 2) {
        partsHtml = '<div class="guided-parts-row">' +
            '<strong>' + escapeHtml('อุปกรณ์ที่เกี่ยวข้อง:') + '</strong>' +
            step.componentIds.map(function (cid) {
                return '<span class="guided-part-chip">' + escapeHtml(getComponentLabelById(lesson, cid)) + '</span>';
            }).join('') +
        '</div>';
    }
    var connsHtml = '';
    if (level >= 3) {
        connsHtml = '<ul class="guided-conn-list">' + step.connections.map(function (cn) {
            var cIcon = cn.completed ? '✓' : '○';
            var cState = cn.completed ? 'ต่อถึงกันแล้ว' : 'ยังไม่ครบ';
            return '<li class="guided-conn-item mono' + (cn.completed ? ' is-done' : '') + '">' +
                '<span>' + escapeHtml(cIcon) + '</span>' +
                '<span>' + escapeHtml(cn.from + ' ↔ ' + cn.to) + '</span>' +
                '<span>' + escapeHtml('(' + cState + ')') + '</span></li>';
        }).join('') + '</ul>';
    }
    var warnHtml = '';
    if (step.warnings.length > 0) {
        warnHtml = '<div class="guided-warn-box" role="status">' +
            step.warnings.map(function (w) {
                return '<div>' + escapeHtml('⚠ ' + w.message) + '</div>';
            }).join('') +
        '</div>';
    } else if (evalResult.hasWarnings) {
        warnHtml = '<div class="guided-warn-box" role="status">' +
            '<div>' + escapeHtml('⚠ พบสายต่างจากแบบอ้างอิงในวงจร กรุณาตรวจสอบสายที่มีเครื่องหมาย ?') + '</div></div>';
    }

    var nextHintLabel = level === 1 ? 'ดูอุปกรณ์ที่เกี่ยวข้อง (ระดับ 2)' : (level === 2 ? 'ดูคู่ขั้ว (ระดับ 3)' : 'แสดงครบถึงระดับ 3 แล้ว');
    return '<div class="guided-body" data-guide-hint-level-current="' + level + '">' +
        '<div class="guided-step-row">' +
            '<span class="guided-step-name">' + escapeHtml('ขั้นที่ ' + step.stepNo + ': ' + step.title + ' · ' + curMeta.icon + ' ' + curMeta.text) + '</span>' +
            '<span class="guided-step-meta mono">' + escapeHtml(step.completed + '/' + step.total + ' คู่ · ' + hintLevelText) + '</span>' +
        '</div>' +
        '<p class="guided-hint-text">' + escapeHtml(step.principle) + '</p>' +
        partsHtml +
        connsHtml +
        warnHtml +
        '<div class="guided-nav-row">' +
            '<div class="guided-nav-left">' +
                '<button type="button" class="mini-btn" data-guide-prev="1"' + (stepIdx === 0 ? ' disabled' : '') + '>' + escapeHtml('← ก่อนหน้า') + '</button>' +
                '<button type="button" class="mini-btn" data-guide-next="1"' + (stepIdx >= evalResult.steps.length - 1 ? ' disabled' : '') + '>' + escapeHtml('ถัดไป →') + '</button>' +
            '</div>' +
            '<div class="guided-nav-right">' +
                '<button type="button" class="mini-btn" data-guide-hint-level="' + Math.min(3, level + 1) + '"' + (level >= 3 ? ' disabled' : '') + '>' + escapeHtml(nextHintLabel) + '</button>' +
            '</div>' +
        '</div>' +
    '</div>';
}

function renderNetNumberToggleBtn(lesson) {
    if (!lesson || lesson.id !== 'dol') return '';
    var diagramMode = getDiagramViewMode(lesson);
    if (diagramMode === 'none' && appState.boardStyle === 'cabinet') return '';
    var active = Boolean(appState.showNetNumbers);
    var label = active ? '# เลขสาย: เปิด' : '# เลขสาย';
    var tip = 'เปิด/ปิดหมายเลขสายตามกลุ่มจุดต่อร่วมในแบบอ้างอิง (ไม่เปลี่ยนสายจริงหรือผลตรวจ)';
    return '<button type="button" class="diagram-toggle-btn net-toggle-btn' + (active ? ' is-active' : '') + '" data-toggle-net-numbers="1" aria-pressed="' + active + '" title="' + escapeHtml(tip) + '">' +
        escapeHtml(label) +
    '</button>';
}

function renderSingleLineViewHtml(lesson, live, diagramMode) {
    var isSplit = diagramMode === 'split';
    var isToolRoomPhase = appState.labMode === 'assembly' && !isRequisitionApproved(lesson);
    var backLabel = isSplit
        ? 'ปิดแบบวงจร'
        : (isToolRoomPhase
            ? '← กลับไปห้องเครื่องมือ (เลือกใส่ตะกร้า)'
            : '← กลับไปแผงฝึกต่อสาย');
    var subtitle = (live && lesson && lesson.id === 'dol')
        ? (isToolRoomPhase
            ? 'ใช้วิเคราะห์ชนิดและจำนวนอุปกรณ์ทั้งหมดในวงจรก่อนเบิกจากห้องเครื่องมือ · แบบอ้างอิง - ไม่ได้วาดจากสายที่ผู้เรียนต่อ'
            : 'แบบอ้างอิง - ไม่ได้วาดจากสายที่ผู้เรียนต่อ · แสดงสถานะคอยล์ หน้าสัมผัส และหลอดไฟสดตามการจำลอง')
        : 'ใช้วิเคราะห์ชนิดและจำนวนอุปกรณ์ทั้งหมดในวงจร (เช่น คอยล์ K, ไทเมอร์ T1, รีเลย์ R, ปุ่มกด, โอเวอร์โหลด และหลอดไฟสัญญาณ) ก่อนไปเบิกจากห้องเครื่องมือ';
    return '<div class="sld-view-shell' + (isSplit ? ' is-split' : '') + '" role="region" aria-label="' + escapeHtml('แบบวงจร Single Line Diagram') + '">' +
        '<div class="sld-view-bar">' +
            '<div>' +
                '<strong>' + escapeHtml(isSplit ? 'แบบวงจรอ้างอิง (DOL · แสดงสถานะสด)' : 'แบบวงจร Single-Line (Power 3~) และวงจรควบคุม (Control 220VAC)') + '</strong>' +
                '<p>' + escapeHtml(subtitle) + '</p>' +
            '</div>' +
            '<button type="button" class="primary-btn" data-toggle-diagram="1">' + escapeHtml(backLabel) + '</button>' +
        '</div>' +
        '<div class="svg-wrap">' + renderSingleLineDiagramSvg(lesson, live) + '</div>' +
    '</div>';
}

function renderModeSwitcher() {
    var mode = appState.labMode;
    return '<div class="mode-switcher" role="group" aria-label="เลือกโหมดฝึกปฏิบัติ">' +
        '<button type="button" class="mode-btn" data-lab-mode="preset" aria-pressed="' + (mode === 'preset') + '">อุปกรณ์พร้อม</button>' +
        '<button type="button" class="mode-btn" data-lab-mode="assembly" aria-pressed="' + (mode === 'assembly') + '">ห้องเครื่องมือ + จัดแผง</button>' +
        '<button type="button" class="mode-btn" data-lab-mode="troubleshoot" aria-pressed="' + (mode === 'troubleshoot') + '">ฝึกซ่อมบำรุง</button>' +
    '</div>';
}

function renderTroubleshootPanel(lesson, sim) {
    if (appState.labMode !== 'troubleshoot') return '';
    var list = getFaultScenariosForLesson(lesson);
    var scenario = currentFaultScenario(lesson);
    if (!scenario) return '';
    var curIdx = (Number(appState.faultIndexByLesson[lesson.id]) || 0) % list.length;

    var probeInfo = appState.probedTerminal
        ? probeTerminalVoltage(sim, appState.probedTerminal)
        : null;
    var isDolTs = lesson.id === 'dol';
    var tsModeSwitcherHtml = isDolTs
        ? '<div class="ts-probe-switcher" role="group" aria-label="เลือกเครื่องมือวัด">' +
            '<button type="button" class="mini-btn' + (appState.tsProbeMode !== 'two_point' ? ' is-active' : '') + '" data-ts-probe-mode="single" aria-pressed="' + (appState.tsProbeMode !== 'two_point') + '">โพรบจุดเดียว</button>' +
            '<button type="button" class="mini-btn' + (appState.tsProbeMode === 'two_point' ? ' is-active' : '') + '" data-ts-probe-mode="two_point" aria-pressed="' + (appState.tsProbeMode === 'two_point') + '">มิเตอร์สองจุด (V~)</button>' +
          '</div>'
        : '';
    var probeHtml = (isDolTs && appState.tsProbeMode === 'two_point')
        ? '<div class="ts-probe-readout state-idle">' +
            '<span class="ts-probe-desc">โหมดมิเตอร์สองจุด (V~): คลิกเลือกขั้วแดง (R) และดำ (B) บนแผง แล้วอ่านค่าและกด START ค้างได้ที่การ์ดแหล่งจ่าย</span>' +
          '</div>'
        : (probeInfo
            ? '<div class="ts-probe-readout state-' + escapeHtml(probeInfo.state.toLowerCase()) + '">' +
                '<span class="ts-probe-pin mono">จุดวัด: ' + escapeHtml(formatTerminalName(lesson, probeInfo.termId)) + '</span>' +
                '<strong class="ts-probe-val mono">' + escapeHtml(probeInfo.voltage) + '</strong>' +
                '<span class="ts-probe-desc">' + escapeHtml(probeInfo.detail) + '</span>' +
              '</div>'
            : '<div class="ts-probe-readout state-idle">' +
                '<span class="ts-probe-desc">โหมดวัดไฟ (Voltage Probe): เปิดเบรกเกอร์ 220V แล้วคลิกที่ขั้วต่อใดๆ บนแผง/ตู้ เพื่อวัดแรงดันไล่หาจุดเสีย</span>' +
              '</div>');

    var diagOptions = getDiagnosisOptionsForScenario(lesson, scenario);
    var optionsHtml = diagOptions.map(function (item) {
        var picked = appState.selectedDiagnosisId === item.id;
        return '<button type="button" class="ts-option-btn' + (picked ? ' is-selected' : '') + '" data-pick-diagnosis="' + escapeHtml(item.id) + '" aria-pressed="' + picked + '"' + (appState.faultRepaired ? ' disabled' : '') + '>' +
            '<span class="ts-radio-dot"></span>' +
            '<span>' + escapeHtml(item.title) + '</span>' +
        '</button>';
    }).join('');

    var resultHtml = '';
    if (appState.diagnosisResult) {
        var r = appState.diagnosisResult;
        resultHtml = '<div class="ts-feedback ' + (r.correct ? 'is-pass' : 'is-fail') + '" role="status">' +
            '<strong>' + (r.correct ? '✓ ' : '✗ ') + escapeHtml(r.message) + '</strong>' +
            (r.explanation ? '<p>' + escapeHtml(r.explanation) + '</p>' : '') +
        '</div>';
    }

    return '<div class="ts-panel" role="region" aria-label="ใบแจ้งซ่อมและวินิจฉัยจุดเสีย">' +
        '<div class="ts-head">' +
            '<div class="ts-title-wrap">' +
                '<span class="ts-badge">ใบแจ้งซ่อม · โจทย์ที่ ' + (curIdx + 1) + ' / ' + list.length + '</span>' +
                (appState.faultRepaired ? '<span class="req-ok-badge">✓ ซ่อมแล้ว (วงจรปกติ)</span>' : '<span class="ts-live-tag">พบจุดเสียในวงจร</span>') +
            '</div>' +
            '<div class="toolbox-actions">' +
                '<button type="button" class="mini-btn" data-action="next-fault">โจทย์ถัดไป →</button>' +
                '<button type="button" class="mini-btn" data-action="random-fault">สุ่มโจทย์ใหม่</button>' +
            '</div>' +
        '</div>' +
        '<div class="ts-symptom"><strong>อาการที่ผู้ควบคุมเครื่องแจ้ง:</strong> ' + escapeHtml(scenario.symptom) + '</div>' +
        tsModeSwitcherHtml +
        probeHtml +
        '<div class="ts-diag-box">' +
            '<div class="ts-diag-head">เลือกสาเหตุของจุดเสียที่วินิจฉัยได้:</div>' +
            '<div class="ts-options-grid">' + optionsHtml + '</div>' +
            '<div class="ts-diag-actions">' +
                '<button type="button" class="primary-btn" data-action="submit-diagnosis"' + (appState.faultRepaired ? ' disabled' : '') + '>ส่งคำวินิจฉัยและซ่อมจุดเสีย</button>' +
            '</div>' +
            resultHtml +
        '</div>' +
    '</div>';
}

function renderBoardStyleSwitcher() {
    var isCabinet = appState.boardStyle === 'cabinet';
    return '<div class="mode-switcher style-switcher" role="group" aria-label="เลือกมุมมองแผง">' +
        '<button type="button" class="mode-btn" data-board-style="schematic" aria-pressed="' + (!isCabinet) + '">แผงมาตรฐาน</button>' +
        '<button type="button" class="mode-btn" data-board-style="cabinet" aria-pressed="' + isCabinet + '">ตู้จริง 2 ฝั่ง</button>' +
    '</div>';
}

function renderCabinetLayerBar(lesson, powerWires) {
    if (appState.boardStyle !== 'cabinet') return '';
    var layer = appState.cabinetLayer || 'all';
    var selHint = appState.selectedPowerTerminal
        ? ' · กำลังต่อสายกำลังจาก ' + escapeHtml(appState.selectedPowerTerminal)
        : '';
    return '<div class="cabinet-layer-bar" role="region" aria-label="ตัวกรองสายไฟตู้คอนโทรล">' +
        '<div class="cabinet-layer-left">' +
            '<span class="cab-layer-badge mono">สายกำลัง 3~: ' + powerWires.length + ' เส้น</span>' +
            '<span class="cab-layer-hint">ขั้วสีทอง = วงจรกำลัง 380V (L1/L2/L3 → K → F2 → Terminal Block)' + selHint + '</span>' +
        '</div>' +
        '<div class="cabinet-layer-right">' +
            '<div class="mode-switcher" role="group" aria-label="กรองชั้นสายไฟ">' +
                '<button type="button" class="mode-btn" data-cabinet-layer="all" aria-pressed="' + (layer === 'all') + '">ทั้งหมด</button>' +
                '<button type="button" class="mode-btn" data-cabinet-layer="power" aria-pressed="' + (layer === 'power') + '">เน้นกำลัง 3~</button>' +
                '<button type="button" class="mode-btn" data-cabinet-layer="control" aria-pressed="' + (layer === 'control') + '">เน้นควบคุม</button>' +
            '</div>' +
            (appState.teacherMode ? '<button type="button" class="mini-btn" data-action="autowire-power">เฉลยสายกำลัง 3~</button>' : '') +
        '</div>' +
    '</div>';
}

function renderPowerWireInspector(powerWires, powerSim) {
    var idx = appState.selectedPowerWireIndex;
    if (typeof idx !== 'number' || !powerWires[idx]) return '';
    var pw = powerWires[idx];
    var activePh = powerSim.powerOn ? (powerSim.nodePhases[pw.from] || powerSim.nodePhases[pw.to] || null) : null;
    var stateText = !powerSim.powerOn
        ? 'เบรกเกอร์ปิด'
        : (activePh === 'SHORT' ? 'ลัดวงจรระหว่างเฟส!' : (activePh ? 'มีไฟเฟส ' + activePh + ' (380V)' : 'ยังไม่มีไฟ'));
    return '<div class="wire-inspector is-power" role="region" aria-label="ข้อมูลสายกำลัง 3 เฟสที่เลือก">' +
        '<div class="wire-inspector-info">' +
            '<span class="wire-badge is-power">สายกำลัง #' + (idx + 1) + ' (' + escapeHtml(pw.phase || 'L1') + ')</span>' +
            '<strong class="wire-route">' + escapeHtml(pw.from) + ' <span class="wire-arrow">↔</span> ' + escapeHtml(pw.to) + '</strong>' +
            '<span class="wire-meta">' + escapeHtml(stateText) + '</span>' +
        '</div>' +
        '<div class="wire-inspector-actions">' +
            '<button type="button" class="mini-btn danger" data-action="delete-selected-power-wire">ลบสายนี้ (Del)</button>' +
            '<button type="button" class="mini-btn" data-action="deselect-power-wire">ปิด (Esc)</button>' +
        '</div>' +
    '</div>';
}

function renderApprovedRequisitionBar(lesson) {
    var placeable = getPlaceableComponents(lesson);
    var placedIds = currentPlacedIds(lesson);
    var placedMap = {};
    for (var i = 0; i < placedIds.length; i++) {
        placedMap[placedIds[i]] = true;
    }
    var installedCount = placeable.filter(function (c) { return Boolean(placedMap[c.id]); }).length;
    var locked = Boolean(appState.powerOn);

    if (installedCount === placeable.length) {
        return '<div class="requisition-approved-bar" role="status">' +
            '<div class="requisition-approved-info">' +
                '<span class="req-ok-badge">✓ ติดตั้งครบ ' + installedCount + '/' + placeable.length + ' ชิ้น</span>' +
                '<span>ติดตั้งอุปกรณ์ลงราง DIN Rail และฝาตู้ครบแล้ว — พร้อมเดินสายไฟและทดสอบวงจร</span>' +
            '</div>' +
            '<div class="toolbox-actions">' +
                '<button type="button" class="mini-btn danger" data-action="clear-board"' + (locked ? ' disabled' : '') + '>ถอดอุปกรณ์จัดใหม่</button>' +
                '<button type="button" class="mini-btn" data-action="reopen-toolroom">กลับไปห้องเครื่องมือ</button>' +
            '</div>' +
        '</div>';
    }

    var chipsHtml = placeable.map(function (c) {
        var isPlaced = Boolean(placedMap[c.id]);
        var isDoor = c.kind === 'lamp' || c.kind === 'stop' || c.kind === 'start' || c.kind === 'reverse' || c.kind === 'jog' || c.kind === 'selector' || c.kind === 'limit' || c.kind === 'pressure';
        var zoneTag = isDoor ? 'ฝาตู้' : 'ราง DIN';
        var draggableAttr = (!locked && !isPlaced) ? ' draggable="true"' : '';
        var statusText = isPlaced ? 'ติดตั้งแล้ว · คลิกถอด' : ('คลิกหรือลากลง' + zoneTag);
        return '<button type="button" class="toolbox-chip' + (isPlaced ? ' is-placed' : '') + '" data-place-comp="' + escapeHtml(c.id) + '"' + draggableAttr + (locked ? ' disabled' : '') + ' aria-pressed="' + isPlaced + '">' +
            '<span class="toolbox-chip-top">' +
                '<strong class="toolbox-chip-label">' + escapeHtml(c.label) + '</strong>' +
                '<span class="zone-pill ' + (isDoor ? 'is-door' : 'is-din') + '">' + escapeHtml(zoneTag) + '</span>' +
            '</span>' +
            '<span class="toolbox-chip-sub">' + escapeHtml(c.sub) + '</span>' +
            '<span class="toolbox-chip-state">' + escapeHtml(statusText) + '</span>' +
        '</button>';
    }).join('');

    return '<div class="toolbox-panel issued-tray" role="region" aria-label="ถาดอุปกรณ์ที่เบิกมาแล้วสำหรับติดตั้งลงตู้">' +
        '<div class="toolbox-head">' +
            '<div class="toolbox-title-wrap">' +
                '<span class="req-ok-badge">✓ ผ่านใบเบิกแล้ว</span>' +
                '<strong>ขั้นที่ 2: ติดตั้งอุปกรณ์ที่เบิกมาลงราง DIN Rail และรูเจาะฝาตู้</strong>' +
                '<span class="toolbox-counter mono">ติดตั้งแล้ว ' + installedCount + ' / ' + placeable.length + ' ชิ้น</span>' +
                (locked ? '<span class="toolbox-lock-note">ปิดเบรกเกอร์ก่อนติดตั้งหรือถอดอุปกรณ์</span>' : '') +
            '</div>' +
            '<div class="toolbox-actions">' +
                '<button type="button" class="mini-btn" data-action="place-all"' + (locked ? ' disabled' : '') + '>ติดตั้งครบทั้งหมด</button>' +
                '<button type="button" class="mini-btn danger" data-action="clear-board"' + (locked || installedCount === 0 ? ' disabled' : '') + '>ถอดทั้งหมด</button>' +
                '<button type="button" class="mini-btn" data-action="reopen-toolroom">กลับไปห้องเครื่องมือ</button>' +
            '</div>' +
        '</div>' +
        '<div class="toolbox-grid">' + chipsHtml + '</div>' +
    '</div>';
}

function renderToolRoomHtml(lesson) {
    var cart = sanitizeCart(currentCart(lesson));
    var categories = getToolRoomCategories();
    var totalInCart = 0;
    var cartRows = [];

    for (var i = 0; i < TOOLROOM_CATALOG.length; i++) {
        var it = TOOLROOM_CATALOG[i];
        var qty = cart[it.sku] || 0;
        if (qty > 0) {
            totalInCart += qty;
            cartRows.push(
                '<li class="cart-item">' +
                    '<div class="cart-item-info">' +
                        '<strong>' + escapeHtml(it.name) + '</strong>' +
                        '<span class="cart-item-spec">' + escapeHtml(it.spec) + '</span>' +
                    '</div>' +
                    '<div class="cart-qty-ctrl">' +
                        '<button type="button" class="qty-btn" data-cart-dec="' + escapeHtml(it.sku) + '" aria-label="ลดจำนวน ' + escapeHtml(it.name) + '">−</button>' +
                        '<span class="qty-num mono">' + qty + '</span>' +
                        '<button type="button" class="qty-btn" data-cart-inc="' + escapeHtml(it.sku) + '"' + (qty >= it.maxQty ? ' disabled' : '') + ' aria-label="เพิ่มจำนวน ' + escapeHtml(it.name) + '">+</button>' +
                    '</div>' +
                '</li>'
            );
        }
    }

    var catalogSectionsHtml = categories.map(function (cat) {
        var itemsInCat = TOOLROOM_CATALOG.filter(function (c) { return c.category === cat; });
        var cardsHtml = itemsInCat.map(function (item) {
            var q = cart[item.sku] || 0;
            var inCart = q > 0;
            var lampDot = item.lampColor
                ? '<span class="store-lamp-dot color-' + escapeHtml(item.lampColor) + '"></span>'
                : '';
            var actionHtml = inCart
                ? '<div class="store-qty-ctrl">' +
                    '<button type="button" class="qty-btn" data-cart-dec="' + escapeHtml(item.sku) + '" aria-label="ลดจำนวน ' + escapeHtml(item.name) + '">−</button>' +
                    '<span class="qty-num mono">' + q + '</span>' +
                    '<button type="button" class="qty-btn" data-cart-inc="' + escapeHtml(item.sku) + '"' + (q >= item.maxQty ? ' disabled' : '') + ' aria-label="เพิ่มจำนวน ' + escapeHtml(item.name) + '">+</button>' +
                  '</div>'
                : '<button type="button" class="store-add-btn" data-cart-inc="' + escapeHtml(item.sku) + '">+ ใส่ตะกร้า</button>';

            return '<div class="store-item-card' + (inCart ? ' is-in-cart' : '') + '">' +
                '<div class="store-item-top">' +
                    '<span class="store-badge mono">' + lampDot + escapeHtml(item.badge) + '</span>' +
                    (item.maxQty > 1 ? '<span class="store-max-hint">เบิกได้สูงสุด ' + item.maxQty + ' ตัว</span>' : '') +
                '</div>' +
                '<strong class="store-item-name">' + escapeHtml(item.name) + '</strong>' +
                '<span class="store-item-spec">' + escapeHtml(item.spec) + '</span>' +
                '<div class="store-item-foot">' + actionHtml + '</div>' +
            '</div>';
        }).join('');

        return '<section class="store-cat-section">' +
            '<h4 class="store-cat-title">' + escapeHtml(cat) + '</h4>' +
            '<div class="store-grid">' + cardsHtml + '</div>' +
        '</section>';
    }).join('');

    var feedbackHtml = '';
    if (appState.requisitionFeedback && !appState.requisitionFeedback.ok) {
        var fb = appState.requisitionFeedback;
        var extraListHtml = '';
        if (fb.extraItems && fb.extraItems.length > 0) {
            extraListHtml = '<ul class="req-extra-list">' + fb.extraItems.map(function (ex) {
                var reason = ex.isUnused
                    ? 'ไม่จำเป็นต้องใช้ในวงจรนี้ (×' + ex.extraQty + ')'
                    : 'เบิกเกินจำนวนที่ต้องใช้ (เกิน ' + ex.extraQty + ' ตัว)';
                return '<li><strong>' + escapeHtml(ex.name) + '</strong> — ' + escapeHtml(reason) + '</li>';
            }).join('') + '</ul>';
        }
        feedbackHtml = '<div class="requisition-feedback is-fail" role="alert">' +
            '<strong>ใบเบิกยังไม่ตรงตามแบบวงจร</strong>' +
            '<p>' + escapeHtml(fb.message) + '</p>' +
            extraListHtml +
        '</div>';
    }

    return '<div class="toolroom-shell" role="region" aria-label="ห้องเครื่องมือและตะกร้าเบิกอุปกรณ์">' +
        '<div class="toolroom-intro">' +
            '<div>' +
                '<h3>ขั้นที่ 1: ห้องเครื่องมือ — วิเคราะห์วงจรแล้วเลือกเบิกอุปกรณ์ใส่ตะกร้า</h3>' +
                '<p>เปิดดูแบบวงจร Single Line Diagram แล้วหยิบอุปกรณ์ที่จำเป็นสำหรับต่อวงจรควบคุม 220VAC (แหล่งจ่ายไฟ 220VAC ติดตั้งไว้บนแผงแล้ว)</p>' +
            '</div>' +
            '<button type="button" class="diagram-toggle-btn" data-toggle-diagram="1">ดูแบบวงจร (Single Line) →</button>' +
        '</div>' +
        '<div class="toolroom-layout">' +
            '<div class="toolroom-catalog">' + catalogSectionsHtml + '</div>' +
            '<aside class="toolroom-cart" aria-label="ตะกร้าเบิกอุปกรณ์">' +
                '<div class="cart-head">' +
                    '<h4>ตะกร้าเบิกอุปกรณ์ (ใบเบิก BOM)</h4>' +
                    '<span class="cart-count-pill mono">' + totalInCart + ' ชิ้น</span>' +
                '</div>' +
                (cartRows.length > 0
                    ? '<ul class="cart-list">' + cartRows.join('') + '</ul>'
                    : '<div class="cart-empty">ยังไม่มีอุปกรณ์ในตะกร้า<br><span>กด "+ ใส่ตะกร้า" จากรายการด้านซ้าย</span></div>') +
                feedbackHtml +
                '<div class="cart-actions">' +
                    '<button type="button" class="primary-btn" data-action="submit-requisition">ยืนยันใบเบิกและนำอุปกรณ์ลงแผง →</button>' +
                    '<div class="cart-sub-actions">' +
                        '<button type="button" class="mini-btn danger" data-action="clear-cart"' + (totalInCart === 0 ? ' disabled' : '') + '>ล้างตะกร้า</button>' +
                        (appState.teacherMode
                            ? '<button type="button" class="mini-btn" data-action="teacher-requisition">เฉลยใบเบิก (สำหรับครู)</button>'
                            : '') +
                    '</div>' +
                '</div>' +
            '</aside>' +
        '</div>' +
    '</div>';
}

function renderThemeToggleBtn() {
    var isLight = appState.theme === 'light';
    return '<button type="button" class="theme-toggle-btn" data-toggle-theme="1" aria-label="สลับโหมดสีหน้าจอ" aria-pressed="' + isLight + '">' +
        (isLight ? '🌙 โหมดมืด (Dark)' : '☀ โหมดสว่าง (Light)') +
    '</button>';
}

function renderTeacherToggleBtn() {
    var on = Boolean(appState.teacherMode);
    return '<button type="button" class="theme-toggle-btn teacher-toggle-btn' + (on ? ' is-on' : '') + '" data-toggle-teacher="1" aria-pressed="' + on + '" ' +
        'title="โหมดครู: แสดงปุ่มเฉลยสายและเฉลยใบเบิก (ปิดไว้เมื่อให้นักเรียนใช้งาน)">' +
        (on ? '🎓 โหมดครู: เปิด' : '🎓 โหมดครู: ปิด') +
    '</button>';
}

function renderBackupPanel() {
    var notice = appState.backupNotice;
    var noticeHtml = notice
        ? '<p class="backup-notice ' + (notice.type === 'ok' ? 'is-ok' : 'is-error') + '" role="status">' + escapeHtml(notice.text) + '</p>'
        : '';
    return '<section class="home-backup" aria-label="สำรองและนำเข้าความก้าวหน้า">' +
        '<div class="backup-text">' +
            '<h3>สำรองความก้าวหน้า</h3>' +
            '<p>ความก้าวหน้าถูกเก็บในเบราว์เซอร์เครื่องนี้เท่านั้น ส่งออกเป็นไฟล์ .json เพื่อสำรองหรือย้ายไปเครื่องอื่น แล้วนำเข้ากลับเมื่อต้องการ</p>' +
            noticeHtml +
        '</div>' +
        '<div class="backup-actions">' +
            '<button type="button" class="tool-btn" data-action="export-progress">⬇ ส่งออกความก้าวหน้า (.json)</button>' +
            '<button type="button" class="tool-btn" data-action="import-progress">⬆ นำเข้าจากไฟล์…</button>' +
            '<input type="file" id="importProgressInput" class="visually-hidden" accept=".json,application/json" tabindex="-1" aria-hidden="true" data-import-file="1">' +
        '</div>' +
    '</section>';
}

function renderGuideModalHtml() {
    if (!appState.guideLessonId) return '';
    var lesson = getLessonById(appState.guideLessonId);
    var guide = getLessonGuide(lesson.id);
    if (!guide) return '';

    var partsHtml = (guide.keyParts || []).map(function (pt) {
        return '<div class="guide-part-card">' +
            '<strong>' + escapeHtml(pt.name) + '</strong>' +
            '<p>' + escapeHtml(pt.desc) + '</p>' +
        '</div>';
    }).join('');

    var stepsHtml = (guide.stepByStep || []).map(function (st, idx) {
        return '<li><span class="guide-step-num mono">' + (idx + 1) + '</span><span>' + escapeHtml(st) + '</span></li>';
    }).join('');

    var diffCls = lesson.difficulty === 'ขั้นสูง' ? 'diff-hard' : (lesson.difficulty === 'กลาง' ? 'diff-mid' : 'diff-easy');

    return '<div class="guide-modal-backdrop" data-close-guide="1" role="dialog" aria-modal="true" aria-labelledby="guideModalTitle">' +
        '<div class="guide-modal" data-stop-prop="1">' +
            '<header class="guide-modal-head">' +
                '<div>' +
                    '<div class="home-card-badges">' +
                        '<span class="lesson-num">บทที่ ' + escapeHtml(lesson.number || '') + '</span>' +
                        '<span class="home-cat-tag">' + escapeHtml(lesson.category || '') + '</span>' +
                        '<span class="home-diff-tag ' + diffCls + '">' + escapeHtml(lesson.difficulty || '') + '</span>' +
                    '</div>' +
                    '<h2 id="guideModalTitle">' + escapeHtml(lesson.title) + '</h2>' +
                    '<p class="subtitle">คู่มือพื้นฐานสำหรับผู้เริ่มต้น (ไม่จำเป็นต้องมีพื้นฐานมาก่อน)</p>' +
                '</div>' +
                '<button type="button" class="notice-close-btn guide-close-btn" data-close-guide="1" aria-label="ปิดหน้าต่างความรู้">×</button>' +
            '</header>' +
            '<div class="guide-modal-body">' +
                '<section class="guide-sec">' +
                    '<h3>1. วงจรนี้คืออะไร?</h3>' +
                    '<p>' + escapeHtml(guide.overview) + '</p>' +
                '</section>' +
                '<section class="guide-sec is-why">' +
                    '<h3>2. ทำไมต้องใช้วงจรนี้ในงานจริง?</h3>' +
                    '<p>' + escapeHtml(guide.whyNeeded) + '</p>' +
                    (lesson.realWorldUse ? '<p class="guide-real-use"><strong>ตัวอย่างการใช้งานจริง:</strong> ' + escapeHtml(lesson.realWorldUse) + '</p>' : '') +
                '</section>' +
                '<section class="guide-sec">' +
                    '<h3>3. รู้จักอุปกรณ์สำคัญในวงจร</h3>' +
                    '<div class="guide-parts-grid">' + partsHtml + '</div>' +
                '</section>' +
                '<section class="guide-sec">' +
                    '<h3>4. ลำดับการทำงานทีละขั้นตอน</h3>' +
                    '<ol class="guide-steps-list">' + stepsHtml + '</ol>' +
                '</section>' +
                '<section class="guide-sec is-tip">' +
                    '<h3>ข้อควรระวัง / จุดที่นักเรียนมักต่อผิด</h3>' +
                    '<p>' + escapeHtml(guide.safetyTip) + '</p>' +
                '</section>' +
            '</div>' +
            '<footer class="guide-modal-foot">' +
                '<button type="button" class="tool-btn" data-close-guide="1">ปิดหน้าต่าง</button>' +
                '<button type="button" class="primary-btn" data-open-lesson="' + escapeHtml(lesson.id) + '" data-close-guide="1">เริ่มฝึกต่อสายบทนี้ →</button>' +
            '</footer>' +
        '</div>' +
    '</div>';
}

function renderHomeHtml() {
    var categories = getLessonCategories();
    var passCounts = countPassStates(LESSONS, appState.passedLessons);
    var passedCount = passCounts.own;
    var assistedNote = passCounts.assisted > 0 ? ' + ใช้เฉลย ' + passCounts.assisted : '';
    var progressPct = LESSONS.length > 0 ? Math.round((passedCount / LESSONS.length) * 100) : 0;
    var q = String(appState.homeSearchQuery || '').trim().toLowerCase();
    var visibleLessons = LESSONS.filter(function (l) {
        var catOk = appState.categoryFilter === 'ALL' || l.category === appState.categoryFilter;
        if (!catOk) return false;
        if (!q) return true;
        var hay = (String(l.number || '') + ' ' + l.title + ' ' + l.shortTitle + ' ' + l.description + ' ' + (l.realWorldUse || '')).toLowerCase();
        return hay.indexOf(q) !== -1;
    });
    var activeLesson = currentLesson();

    var categoryPills = '<button type="button" class="cat-pill" data-cat-filter="ALL" aria-pressed="' + (appState.categoryFilter === 'ALL') + '">ทั้งหมด (' + LESSONS.length + ')</button>' +
        categories.map(function (cat) {
            var count = LESSONS.filter(function (l) { return l.category === cat; }).length;
            return '<button type="button" class="cat-pill" data-cat-filter="' + escapeHtml(cat) + '" aria-pressed="' + (appState.categoryFilter === cat) + '">' +
                escapeHtml(cat) + ' (' + count + ')</button>';
        }).join('');

    var cardsHtml = visibleLessons.length === 0
        ? '<div class="home-empty-state">ไม่พบบทเรียนที่ตรงกับคำค้นหา "' + escapeHtml(appState.homeSearchQuery) + '" — ลองล้างคำค้นหรือเลือกหมวดหมู่ทั้งหมด</div>'
        : visibleLessons.map(function (l) {
            var passState = getPassState(appState.passedLessons, l.id);
            var passed = passState === 'own';
            var wireCount = (appState.wiresByLesson[l.id] || []).length;
            var diffCls = l.difficulty === 'ขั้นสูง' ? 'diff-hard' : (l.difficulty === 'กลาง' ? 'diff-mid' : 'diff-easy');
            var statusBadge = passed
                ? '<span class="home-status is-pass">✓ ผ่านด้วยตนเอง</span>'
                : (passState === 'assisted'
                    ? '<span class="home-status is-assisted" title="วงจรผ่านการตรวจ แต่ใช้เฉลยช่วย ล้างสายแล้วต่อเองเพื่อให้นับเป็นผ่านด้วยตนเอง">◐ ใช้เฉลยช่วย</span>'
                    : wireCount > 0
                    ? '<span class="home-status is-wip">กำลังต่อสาย (' + wireCount + ')</span>'
                    : '<span class="home-status">พร้อมฝึก</span>');

            var howText = l.howItWorks || l.description || '';
            var realUseText = l.realWorldUse || '';
            var hasGuide = Boolean(getLessonGuide(l.id));

            return '<article class="home-lesson-card' + (passed ? ' is-passed' : '') + '">' +
                '<div class="home-card-top">' +
                    '<div class="home-card-badges">' +
                        '<span class="lesson-num">บทที่ ' + escapeHtml(l.number || '') + '</span>' +
                        '<span class="home-cat-tag">' + escapeHtml(l.category || '') + '</span>' +
                        '<span class="home-diff-tag ' + diffCls + '">' + escapeHtml(l.difficulty || '') + '</span>' +
                    '</div>' +
                    statusBadge +
                '</div>' +
                '<h3 class="home-card-title">' + escapeHtml(l.title) + '</h3>' +
                '<div class="home-info-stack">' +
                    '<div class="home-info-block is-how">' +
                        '<span class="home-info-label">หลักการทำงานโดยย่อ</span>' +
                        '<p class="home-info-text">' + escapeHtml(howText) + '</p>' +
                    '</div>' +
                    (realUseText
                        ? '<div class="home-info-block is-use">' +
                            '<span class="home-info-label">การนำไปใช้งานจริง</span>' +
                            '<p class="home-info-text">' + escapeHtml(realUseText) + '</p>' +
                          '</div>'
                        : '') +
                '</div>' +
                '<div class="home-card-foot">' +
                    (hasGuide
                        ? '<button type="button" class="tool-btn home-guide-btn" data-open-guide="' + escapeHtml(l.id) + '">อ่านความรู้พื้นฐาน</button>'
                        : '<span></span>') +
                    '<button type="button" class="primary-btn home-enter-btn" data-open-lesson="' + escapeHtml(l.id) + '">' +
                        (wireCount > 0 ? 'ต่อสายต่อ →' : 'เข้าห้องแล็บ →') +
                    '</button>' +
                '</div>' +
            '</article>';
        }).join('');

    return '<header class="top-bar home-top-bar">' +
            '<div class="top-bar-inner home-hero-grid">' +
                '<div class="home-hero-copy">' +
                    '<span class="lab-eyebrow">3-PHASE MOTOR CONTROL WIRING LAB</span>' +
                    '<h1>ห้องปฏิบัติการฝึกต่อสายวงจรควบคุมมอเตอร์ไฟฟ้า</h1>' +
                    '<p class="subtitle">เริ่มเรียนรู้จากศูนย์ได้ครบทั้ง 16 บทเรียน พร้อมคู่มืออธิบายหลักการทำงานทีละขั้น แผงต่อสาย 220VAC แอนิเมชันทิศทางกระแส และระบบตรวจอัตโนมัติ</p>' +
                    '<div class="home-stats-row">' +
                        '<div class="home-stat-chip"><strong class="mono">' + LESSONS.length + '</strong><span>บทเรียนครบหลักสูตร</span></div>' +
                        '<div class="home-stat-chip"><strong class="mono">' + categories.length + '</strong><span>หมวดหมู่ทักษะ</span></div>' +
                        '<div class="home-stat-chip is-pass"><strong class="mono">' + passedCount + '</strong><span>ผ่านด้วยตนเอง' + escapeHtml(assistedNote) + '</span></div>' +
                    '</div>' +
                '</div>' +
                '<div class="home-hero-actions">' +
                    '<div class="home-hero-toggles">' +
                        renderTeacherToggleBtn() +
                        renderThemeToggleBtn() +
                    '</div>' +
                    '<div class="home-progress-card">' +
                        '<div class="home-progress-head"><span>ความก้าวหน้าการฝึก</span><strong class="mono">' + progressPct + '% (' + passedCount + '/' + LESSONS.length + ')</strong></div>' +
                        '<progress class="timer-progress" max="100" value="' + progressPct + '"></progress>' +
                        '<p class="home-progress-sub">ผ่านครบทุกบทด้วยการต่อเองโดยไม่ใช้เฉลย</p>' +
                    '</div>' +
                    '<button type="button" class="primary-btn home-resume-btn" data-open-lesson="' + escapeHtml(activeLesson.id) + '">เข้าบทเรียนล่าสุด (' + escapeHtml(activeLesson.number + '. ' + activeLesson.shortTitle) + ') →</button>' +
                '</div>' +
            '</div>' +
        '</header>' +
        '<main class="home-layout">' +
            '<section class="home-catalog-head">' +
                '<div>' +
                    '<h2>รายการบทเรียนและใบงานฝึกปฏิบัติ (' + visibleLessons.length + ' บทเรียน)</h2>' +
                    '<p class="subtitle">กด <strong>อ่านความรู้พื้นฐาน</strong> ก่อนเริ่มต่อสาย หากยังไม่เคยเรียนวงจรนั้นมาก่อน</p>' +
                '</div>' +
                '<div class="home-filter-controls">' +
                    '<label class="sr-only" for="homeSearchInput">ค้นหาบทเรียน</label>' +
                    '<input id="homeSearchInput" type="search" class="home-search-input" data-home-search="1" placeholder="ค้นหาชื่อวงจร หรือการใช้งานจริง..." value="' + escapeHtml(appState.homeSearchQuery || '') + '">' +
                    '<div class="cat-filter-row" role="group" aria-label="กรองหมวดหมู่บทเรียน">' + categoryPills + '</div>' +
                '</div>' +
            '</section>' +
            '<section class="home-grid" aria-label="รายการบทเรียน">' + cardsHtml + '</section>' +
            renderBackupPanel() +
            '<section class="home-guide-strip">' +
                '<div class="guide-step"><strong>1. อ่านความรู้พื้นฐานก่อนลงมือ</strong><span>ทุกบทมีคู่มือสำหรับผู้เริ่มต้น อธิบายว่าวงจรคืออะไร อุปกรณ์แต่ละชิ้นทำหน้าที่อะไร และทำงานทีละขั้นอย่างไร</span></div>' +
                '<div class="guide-step"><strong>2. ต่อสาย &amp; ดูทิศทางกระแส</strong><span>คลิกขั้วต้นทาง → ปลายทางเพื่อเดินสาย เปิดโหมด "แสดงทิศทางกระแส" เพื่อเห็นไฟวิ่งจาก L และรอที่หน้าสัมผัสเปิด</span></div>' +
                '<div class="guide-step"><strong>3. จำลองจริง &amp; ตรวจอัตโนมัติ</strong><span>รองรับแผงมาตรฐาน ตู้จริง 2 ฝั่ง วงจรกำลัง 3 เฟส และโหมดฝึกซ่อมบำรุง พร้อมระบบตรวจทุกสภาวะอัตโนมัติ</span></div>' +
            '</section>' +
        '</main>';
}

function renderLabHtml() {
    var lesson = currentLesson();
    var wires = currentWires();
    var sim = evaluateNow();
    var controls = lesson.controls || {};

    var categories = getLessonCategories();
    var labPassCounts = countPassStates(LESSONS, appState.passedLessons);
    var passedCount = labPassCounts.own;
    var visibleLessons = LESSONS.filter(function (l) {
        return appState.categoryFilter === 'ALL' || l.category === appState.categoryFilter;
    });

    var categoryPills = '<button type="button" class="cat-pill" data-cat-filter="ALL" aria-pressed="' + (appState.categoryFilter === 'ALL') + '">ทั้งหมด (' + LESSONS.length + ')</button>' +
        categories.map(function (cat) {
            var count = LESSONS.filter(function (l) { return l.category === cat; }).length;
            return '<button type="button" class="cat-pill" data-cat-filter="' + escapeHtml(cat) + '" aria-pressed="' + (appState.categoryFilter === cat) + '">' +
                escapeHtml(cat) + ' (' + count + ')</button>';
        }).join('');

    var lessonTabs = visibleLessons.map(function (l) {
        var tabPass = getPassState(appState.passedLessons, l.id);
        var passed = tabPass === 'own';
        return '<button type="button" class="lesson-tab' + (passed ? ' is-passed' : '') + '" data-lesson="' + escapeHtml(l.id) + '" aria-pressed="' + (l.id === lesson.id) + '">' +
            '<span class="lesson-num">' + escapeHtml(l.number || '') + '</span>' +
            '<span class="lesson-name">' + escapeHtml(l.shortTitle) + '</span>' +
            (passed
                ? '<span class="lesson-pass-mark" title="ผ่านด้วยตนเอง">✓</span>'
                : (tabPass === 'assisted'
                    ? '<span class="lesson-pass-mark is-assisted" title="ผ่านโดยใช้เฉลยช่วย">◐</span>'
                    : '<span class="lesson-diff">' + escapeHtml(l.difficulty || '') + '</span>')) +
            '</button>';
    }).join('');

    var hintText = appState.hintStep > 0
        ? lesson.hints[Math.min(appState.hintStep - 1, lesson.hints.length - 1)]
        : 'คลิกขั้วต่อสายต้นทาง 1 ครั้ง แล้วคลิกขั้วปลายทางเพื่อเดินสายไฟ · ต่อเสร็จแล้วกด "เปิดเบรกเกอร์ (220V)" เพื่อทดสอบ หรือกด "ตรวจวงจรอัตโนมัติ"';

    var selectorHtml = controls.selector
        ? '<div class="sub-box selector-box">' +
            '<div class="sub-box-head"><span>' + escapeHtml(controls.dutySelectorLabels ? 'สวิตช์เลือกปั๊มหลัก SE (P1 / OFF / P2)' : 'สวิตช์เลือกโหมด SE (I-II-III)') + '</span><span class="mono">' +
                escapeHtml(controls.dutySelectorLabels ? (appState.selectorMode === 'MAN' ? 'P1' : (appState.selectorMode === 'AUTO' ? 'P2' : 'OFF')) : appState.selectorMode) + '</span></div>' +
            '<div class="selector-row">' +
                ['MAN', 'OFF', 'AUTO'].map(function (m) {
                    var label = controls.dutySelectorLabels ? (m === 'MAN' ? 'P1' : (m === 'AUTO' ? 'P2' : 'OFF')) : m;
                    return '<button type="button" class="sel-btn" data-selector="' + m + '" aria-pressed="' + (appState.selectorMode === m) + '">' + escapeHtml(label) + '</button>';
                }).join('') +
            '</div>' +
          '</div>'
        : '';

    var sensorsHtml = controls.sensors
        ? '<div class="sub-box sensor-box">' +
            '<div class="sub-box-head"><span>จำลองเซนเซอร์ 24VAC</span><span class="mono">220/24Vac</span></div>' +
            '<div class="sensor-grid">' +
                '<button type="button" class="sensor-btn ' + (appState.tankLow ? 'is-active' : '') + '" data-sensor="tankLow" aria-pressed="' + appState.tankLow + '">' +
                    '<span>Float_SW (s1 → R2)</span>' +
                    '<span class="ctrl-sub">' + (appState.tankLow ? 'น้ำพร่อง (สั่งสูบ · R2 ON)' : 'น้ำเต็มถัง (R2 OFF)') + '</span>' +
                '</button>' +
                '<button type="button" class="sensor-btn ' + (appState.flowActive ? 'is-active' : '') + '" data-sensor="flowActive" aria-pressed="' + appState.flowActive + '">' +
                    '<span>Flow_SW (s0 → R1)</span>' +
                    '<span class="ctrl-sub">' + (appState.flowActive ? 'มีน้ำไหลปกติ (R1 ON)' : 'ไม่มีน้ำไหล/น้ำแห้ง (R1 OFF)') + '</span>' +
                '</button>' +
            '</div>' +
          '</div>'
        : (controls.limitSwitches
            ? '<div class="sub-box sensor-box">' +
                '<div class="sub-box-head"><span>จำลองลิมิตสวิตช์ตัดสุดทาง (Limit Switch)</span><span class="mono">NC 1-2</span></div>' +
                '<div class="sensor-grid">' +
                    '<button type="button" class="sensor-btn ' + (appState.ls1Tripped ? 'is-active' : '') + '" data-sensor="ls1Tripped" aria-pressed="' + appState.ls1Tripped + '">' +
                        '<span>LS1 สุดทาง FWD</span>' +
                        '<span class="ctrl-sub">' + (appState.ls1Tripped ? 'ชนสุดทาง! (เปิดตัด K1)' : 'ปกติ (ปิดต่อ NC)') + '</span>' +
                    '</button>' +
                    '<button type="button" class="sensor-btn ' + (appState.ls2Tripped ? 'is-active' : '') + '" data-sensor="ls2Tripped" aria-pressed="' + appState.ls2Tripped + '">' +
                        '<span>LS2 สุดทาง REV</span>' +
                        '<span class="ctrl-sub">' + (appState.ls2Tripped ? 'ชนสุดทาง! (เปิดตัด K2)' : 'ปกติ (ปิดต่อ NC)') + '</span>' +
                    '</button>' +
                '</div>' +
              '</div>'
            : (controls.pressureSwitch
                ? '<div class="sub-box sensor-box">' +
                    '<div class="sub-box-head"><span>จำลองสวิตช์แรงดันถังลม (Pressure Switch)</span><span class="mono">PS · NC 1-2</span></div>' +
                    '<div class="sensor-grid">' +
                        '<button type="button" class="sensor-btn ' + (appState.pressureFull ? 'is-active' : '') + '" data-sensor="pressureFull" aria-pressed="' + appState.pressureFull + '">' +
                            '<span>PS (แรงดันถังลม)</span>' +
                            '<span class="ctrl-sub">' + (appState.pressureFull ? 'แรงดันเต็ม 8 Bar (เปิดตัดปั๊ม)' : 'แรงดันต่ำ < 5 Bar (ปิดต่อ NC)') + '</span>' +
                        '</button>' +
                    '</div>' +
                  '</div>'
                : ''));

    var timerHtml = (controls.timer || lesson.hasTimer)
        ? '<div class="sub-box">' +
            '<div class="sub-box-head"><span>' + escapeHtml(lesson.timerLabel || 'Timer T1') + '</span><span id="timerReadout" class="mono">' +
                appState.elapsedSeconds.toFixed(1) + ' / ' + appState.presetSeconds.toFixed(1) + ' s</span></div>' +
            '<progress id="timerFill" class="timer-progress" max="100" value="' + Math.round((appState.elapsedSeconds / appState.presetSeconds) * 100) + '"></progress>' +
            '<div class="slider-row"><label for="timerSlider">ตั้งเวลา:</label>' +
                '<input id="timerSlider" type="range" min="2" max="12" step="1" value="' + appState.presetSeconds + '" data-timer-slider="1">' +
                '<span class="mono">' + appState.presetSeconds + ' วินาที</span></div>' +
          '</div>'
        : '';

    var revBtn = (controls.reverse || lesson.hasReverse)
        ? '<button type="button" class="ctrl-btn btn-rev" data-ctrl="rev"' + (!appState.powerOn || appState.overloadTripped ? ' disabled' : '') + '>REV (S3)<span class="ctrl-sub">NO ถอยหลัง</span></button>'
        : (controls.jog
            ? '<button type="button" class="ctrl-btn btn-rev" data-ctrl="jog"' + (!appState.powerOn || appState.overloadTripped ? ' disabled' : '') + '>JOG (S3)<span class="ctrl-sub">กดติด-ปล่อยดับ</span></button>'
            : (controls.twoStation
                ? '<button type="button" class="ctrl-btn btn-start" data-ctrl="start2"' + (!appState.powerOn || appState.overloadTripped ? ' disabled' : '') + '>START 2 (S4)<span class="ctrl-sub">NO จุดที่ 2</span></button>' +
                  '<button type="button" class="ctrl-btn btn-stop" data-ctrl="stop2"' + (!appState.powerOn ? ' disabled' : '') + '>STOP 2 (S3)<span class="ctrl-sub">NC จุดที่ 2</span></button>'
                : (controls.startM2
                    ? '<button type="button" class="ctrl-btn btn-start" data-ctrl="start2"' + (!appState.powerOn || appState.overloadTripped ? ' disabled' : '') + '>START M2 (S4)<span class="ctrl-sub">NO เครื่องที่ 2</span></button>'
                    : '')));

    var diagramMode = getDiagramViewMode(lesson);
    var isSplitView = diagramMode === 'split';
    var gradeHtml = '';
    if (appState.gradeResult) {
        var g = appState.gradeResult;
        var sortedChecks = g.checks.map(function (c, idx) {
            var rank = c.pass ? 2 : (c.blocked ? 1 : 0);
            return { c: c, rank: rank, idx: idx };
        }).sort(function (a, b) {
            return (a.rank - b.rank) || (a.idx - b.idx);
        }).map(function (item) { return item.c; });
        var failCount = 0;
        var waitCount = 0;
        var passCount = 0;
        for (var gi = 0; gi < g.checks.length; gi++) {
            if (g.checks[gi].pass) passCount++;
            else if (g.checks[gi].blocked) waitCount++;
            else failCount++;
        }
        var gradeTitle = g.allPassed
            ? 'ผ่านครบทุกเงื่อนไข! วงจรทำงานถูกต้องปลอดภัย'
            : ('ผลการตรวจวงจร — ต้องแก้ ' + failCount + ' · รอ ' + waitCount + ' · ผ่าน ' + passCount);
        var gradeA11y = isSplitView ? ' tabindex="0" role="region" aria-label="' + escapeHtml('ผลการตรวจวงจร เลื่อนดูได้') + '"' : '';
        gradeHtml = '<section class="grade-box ' + (g.allPassed ? 'is-pass' : 'is-fail') + '"' + gradeA11y + '>' +
            '<h3>' + escapeHtml(gradeTitle) + '</h3>' +
            (g.allPassed && isAssistedAttempt(lesson.id)
                ? '<p class="grade-assist-note">บทนี้ใช้เฉลยช่วย จึงยังไม่นับเป็น “ผ่านด้วยตนเอง” — กด “ล้างสายทั้งหมด” แล้วต่อสายเองอีกครั้งเพื่อรับการนับ</p>'
                : '') +
            '<ul class="grade-list">' + sortedChecks.map(function (c) {
                var liCls = c.pass ? 'pass' : (c.blocked ? 'blocked' : 'fail');
                var liTag = c.pass ? '[ผ่าน] ' : (c.blocked ? '[รอ] ' : '[แก้] ');
                return '<li class="' + liCls + '"><strong>' + liTag + escapeHtml(c.label) + '</strong><span>' + escapeHtml(c.detail) + '</span></li>';
            }).join('') + '</ul></section>';
    }

    var lampCount = (lesson.lamps || []).length;
    var pilotStripHtml = '<div class="pilot-strip cols-' + lampCount + '" aria-label="สถานะหลอดไฟสัญญาณ">' +
        (lesson.lamps || []).map(function (l) {
            var isOn = Boolean(sim.lamps && sim.lamps[l.id]);
            return '<div class="pilot-chip color-' + escapeHtml(l.color) + (isOn ? ' is-on' : '') + '">' +
                '<span class="pilot-dot"></span><span>' + escapeHtml(l.name) + '</span></div>';
        }).join('') +
        '</div>';

    var historyInfo = historyCounts(wiringHistory, lesson.id);
    var wireInspectorHtml = renderWireInspector(lesson, wires, sim);
    var isToolRoomPhase = appState.labMode === 'assembly' && !isRequisitionApproved(lesson);
    var useGuidedWiring = shouldUseGuidedWiring(lesson);
    var guideEval = useGuidedWiring ? evaluateWiringSteps(lesson, wires) : null;
    var wireSchedule = (useGuidedWiring && appState.guideView === 'wires') ? buildWireSchedule(lesson, wires) : null;
    var guideStripHtml = renderGuidedWiringStrip(lesson, guideEval);
    var guideDetailHtml = (useGuidedWiring && appState.guideView === 'wires')
        ? renderWireScheduleSidebar(lesson, wireSchedule)
        : renderGuidedWiringSidebarDetail(lesson, guideEval);
    var hideLegacyHints = shouldHideLegacyHints(lesson);
    var breakerTripNoticeHtml = renderBreakerTripNoticeHtml();
    var meterAvailable = isTwoPointMeterAvailable(lesson);
    var meterActive = isTwoPointMeterActive(lesson);
    var meterPlacedArg = appState.labMode === 'assembly' ? currentPlacedIds(lesson) : null;
    var meterFaultArg = currentActiveFault(lesson);
    var meterHtml = '';
    if (meterAvailable) {
        var meterTripped = Boolean(appState.breakerTrip && appState.breakerTrip.active && appState.breakerTrip.lessonId === lesson.id);
        var meterRes = meterActive
            ? measureTwoPointVoltage(lesson, wires, currentSimInputs(), sim, appState.meterRedTerm, appState.meterBlackTerm, {
                tripped: meterTripped,
                placedComponentIds: meterPlacedArg,
                fault: meterFaultArg
            })
            : null;
        var canHoldStart = Boolean(appState.powerOn && !appState.overloadTripped);
        var redText = appState.meterRedTerm ? (isSplitView ? appState.meterRedTerm : formatTerminalName(lesson, appState.meterRedTerm)) : '—';
        var blackText = appState.meterBlackTerm ? (isSplitView ? appState.meterBlackTerm : formatTerminalName(lesson, appState.meterBlackTerm)) : '—';
        var meterStatusCls = meterRes ? ('status-' + meterRes.status.toLowerCase()) : 'status-off';
        var meterValueText = meterRes ? meterRes.label : 'ปิดโหมดวัด';
        var meterDetailText = meterRes ? meterRes.detail : '';
        meterHtml = '<div class="two-point-meter" data-two-point-meter="1">' +
            '<div class="meter-toolbar">' +
                (appState.labMode === 'troubleshoot'
                    ? '<span class="meter-mode-label">' + escapeHtml(meterActive ? 'มิเตอร์สองจุด (V~) เปิดอยู่' : 'สลับไปมิเตอร์สองจุดในใบแจ้งซ่อม') + '</span>'
                    : '<button type="button" class="mini-btn meter-toggle-btn' + (meterActive ? ' is-active' : '') + '" data-toggle-meter="1" aria-pressed="' + meterActive + '">' + escapeHtml(meterActive ? 'V~ มิเตอร์สองจุด: เปิด' : 'V~ มิเตอร์สองจุด') + '</button>') +
                (meterActive
                    ? '<button type="button" class="mini-btn meter-hold-btn' + (appState.startHoldActive ? ' is-holding' : '') + '" data-toggle-start-hold="1" aria-pressed="' + appState.startHoldActive + '"' + (!canHoldStart && !appState.startHoldActive ? ' disabled' : '') + '>' + escapeHtml(appState.startHoldActive ? 'ปล่อย START ค้าง' : 'กด START ค้าง') + '</button>'
                    : '') +
                (appState.startHoldActive ? '<span class="meter-hold-badge">' + escapeHtml('กำลังค้าง') + '</span>' : '') +
            '</div>' +
            (meterActive
                ? '<div class="meter-readout ' + escapeHtml(meterStatusCls) + '" role="status" aria-live="polite" data-meter-status="' + escapeHtml(meterRes.status) + '">' +
                    '<div class="meter-probes mono">' +
                        '<span class="meter-probe-chip is-red">' + escapeHtml('R: ' + redText) + '</span>' +
                        '<span class="meter-probe-chip is-black">' + escapeHtml('B: ' + blackText) + '</span>' +
                    '</div>' +
                    '<strong class="meter-value mono">' + escapeHtml(meterValueText) + '</strong>' +
                    '<span class="meter-detail">' + escapeHtml(meterDetailText) + '</span>' +
                  '</div>'
                : '') +
            (meterActive && appState.meterNotice
                ? '<div class="meter-notice" role="status" aria-live="polite">' + escapeHtml(appState.meterNotice) + '</div>'
                : '') +
        '</div>';
    }
    var boardBodyHtml = '';
    if (diagramMode === 'replace') {
        var diagramLiveReplace = buildDiagramLiveState(lesson, sim);
        boardBodyHtml = breakerTripNoticeHtml + renderSingleLineViewHtml(lesson, diagramLiveReplace, diagramMode);
    } else if (isToolRoomPhase) {
        boardBodyHtml = breakerTripNoticeHtml + renderToolRoomHtml(lesson);
    } else {
        var approvedBarHtml = appState.labMode === 'assembly' ? renderApprovedRequisitionBar(lesson) : '';
        var troubleshootHtml = renderTroubleshootPanel(lesson, sim);
        var powerWires = currentPowerWires();
        var powerSim = solvePowerCircuit(lesson, powerWires, sim.coils || {}, sim.powerOn);
        var cabinetBarHtml = renderCabinetLayerBar(lesson, powerWires);
        var powerInspectorHtml = appState.boardStyle === 'cabinet' ? renderPowerWireInspector(powerWires, powerSim) : '';
        var placedForFlow = appState.labMode === 'assembly' ? currentPlacedIds(lesson) : null;
        var currentFlow = (appState.showCurrentFlow && appState.boardStyle !== 'cabinet')
            ? computeCurrentFlow(lesson, wires, {
                powerOn: appState.powerOn,
                startPressed: appState.startPressed,
                start2Pressed: appState.start2Pressed,
                revPressed: appState.revPressed,
                jogPressed: appState.jogPressed,
                jogReleasing: appState.jogReleasing,
                stopPressed: appState.stopPressed,
                stop2Pressed: appState.stop2Pressed,
                overloadTripped: appState.overloadTripped,
                overload2Tripped: appState.overload2Tripped,
                selectorMode: appState.selectorMode,
                ls1Tripped: appState.ls1Tripped,
                ls2Tripped: appState.ls2Tripped,
                pressureFull: appState.pressureFull,
                tankLow: appState.tankLow,
                flowActive: appState.flowActive,
                t1TimedOut: appState.t1TimedOut,
                t2TimedOut: appState.t2TimedOut
            }, sim.coils || {}, placedForFlow, currentActiveFault(lesson))
            : null;
        var flowAnimDelay = '-' + ((Date.now() % 1200) / 1000).toFixed(3) + 's';
        var flowNoteHtml = (appState.showCurrentFlow && appState.boardStyle !== 'cabinet')
            ? '<div class="flow-note" role="note">หมายเหตุ: ไฟ AC สลับทิศจริง แต่สมมติทิศ <strong>L → โหลด</strong> เพื่อช่วยในการไล่วงจร (วงส้มกะพริบ = ไฟมารอหน้าสัมผัสเปิด · ไม่แสดงแอนิเมชันสาย N)</div>'
            : '';
        var useNetNumbers = Boolean(appState.showNetNumbers && appState.boardStyle !== 'cabinet' && lesson.id === 'dol');
        var netMap = useNetNumbers ? buildReferenceNetMap(lesson) : null;
        var guideHighlights = getGuideHighlightState(lesson, guideEval);
        var wireFocusSvg = wireSchedule ? getWireFocusSvgState(wireSchedule) : null;
        var svgUi = Object.assign({}, appState, {
            selectedTerminal: appState.labMode === 'troubleshoot' ? (meterActive ? null : appState.probedTerminal) : appState.selectedTerminal,
            placedComponentIds: currentPlacedIds(lesson),
            powerWires: powerWires,
            powerSim: powerSim,
            currentFlow: currentFlow,
            flowAnimDelay: flowAnimDelay,
            showNetNumbers: useNetNumbers,
            netMap: netMap,
            guideHighlightComps: guideHighlights.comps,
            guideHighlightTerms: guideHighlights.terms,
            wireFocus: wireFocusSvg,
            meterActive: meterActive,
            meterRedTerm: meterActive ? appState.meterRedTerm : null,
            meterBlackTerm: meterActive ? appState.meterBlackTerm : null
        });
        var wiringNoticeHtml = appState.wiringNotice
            ? '<div class="wiring-notice is-' + escapeHtml(appState.wiringNotice.type || 'info') + '" role="' + (appState.wiringNotice.type === 'danger' ? 'alert' : 'status') + '">' +
                '<span>' + escapeHtml(appState.wiringNotice.text) + '</span>' +
                '<button type="button" class="notice-close-btn" data-dismiss-wiring-notice="1" aria-label="ปิดข้อความแจ้งเตือน">×</button>' +
              '</div>'
            : '';
        var svgHtml = appState.boardStyle === 'cabinet'
            ? renderCabinetSvg(lesson, wires, sim, svgUi)
            : renderWorkbenchSvg(lesson, wires, sim, svgUi);
        if (isSplitView) {
            var diagramLiveSplit = buildDiagramLiveState(lesson, sim);
            var splitDiagramHtml = renderSingleLineViewHtml(lesson, diagramLiveSplit, diagramMode);
            var splitNoticeHtml = wiringNoticeHtml
                ? '<div class="split-notice-row">' + flowNoteHtml + wiringNoticeHtml + '</div>'
                : flowNoteHtml;
            boardBodyHtml = approvedBarHtml + troubleshootHtml + cabinetBarHtml + powerInspectorHtml + splitNoticeHtml + breakerTripNoticeHtml + guideStripHtml + wireInspectorHtml +
                '<div class="split-view-grid" data-split-view="1">' +
                    '<div class="split-panel-col"><div class="svg-wrap">' + svgHtml + '</div></div>' +
                    '<div class="split-diagram-col">' + splitDiagramHtml + '</div>' +
                '</div>';
        } else {
            boardBodyHtml = approvedBarHtml + troubleshootHtml + cabinetBarHtml + powerInspectorHtml + flowNoteHtml + breakerTripNoticeHtml + wiringNoticeHtml + guideStripHtml + wireInspectorHtml + '<div class="svg-wrap">' + svgHtml + '</div>';
        }
    }

    // ตัวเลือกบทเรียนแบบ Dropdown จัดกลุ่มตามหมวด + ปุ่มก่อนหน้า/ถัดไป (กะทัดรัดบนจอ 1280-1920px+)
    var curLessonIdx = 0;
    for (var li = 0; li < LESSONS.length; li++) {
        if (LESSONS[li].id === lesson.id) { curLessonIdx = li; break; }
    }
    var prevLesson = curLessonIdx > 0 ? LESSONS[curLessonIdx - 1] : null;
    var nextLesson = curLessonIdx < LESSONS.length - 1 ? LESSONS[curLessonIdx + 1] : null;
    var selectGroupsHtml = getLessonCategories().map(function (cat) {
        var opts = LESSONS.filter(function (l) { return l.category === cat; }).map(function (l) {
            var ps = getPassState(appState.passedLessons[l.id]);
            var mark = ps === 'self' ? '✓ ' : (ps === 'assisted' ? '◐ ' : '');
            return '<option value="' + escapeHtml(l.id) + '"' + (l.id === lesson.id ? ' selected' : '') + '>' +
                escapeHtml(mark + l.number + '. ' + l.shortTitle) + '</option>';
        }).join('');
        return '<optgroup label="' + escapeHtml(cat) + '">' + opts + '</optgroup>';
    }).join('');

    return '<header class="top-bar top-bar-compact' + (isSplitView ? ' is-split-view' : '') + '">' +
            '<div class="top-bar-inner">' +
                '<div class="lab-title-row">' +
                    '<button type="button" class="back-home-btn" data-go-home="1">← หน้าโฮม</button>' +
                    '<div><h1>บทที่ ' + escapeHtml(lesson.number || '') + ': ' + escapeHtml(lesson.title) + '</h1>' +
                    '<p class="subtitle">' + escapeHtml(lesson.description) + '</p></div>' +
                '</div>' +
                '<div class="lab-header-right">' +
                    renderBanner(sim) +
                    renderTeacherToggleBtn() +
                    renderThemeToggleBtn() +
                '</div>' +
            '</div>' +
            '<div class="catalog-bar">' +
                '<div class="lesson-picker-row">' +
                    '<button type="button" class="mini-btn" data-lesson="' + escapeHtml(prevLesson ? prevLesson.id : '') + '"' + (!prevLesson ? ' disabled' : '') + ' title="บทก่อนหน้า">← ก่อนหน้า</button>' +
                    '<label class="sr-only" for="lessonSelect">เลือกบทเรียน</label>' +
                    '<select id="lessonSelect" class="lesson-select" data-lesson-select="1">' + selectGroupsHtml + '</select>' +
                    '<button type="button" class="mini-btn" data-lesson="' + escapeHtml(nextLesson ? nextLesson.id : '') + '"' + (!nextLesson ? ' disabled' : '') + ' title="บทถัดไป">ถัดไป →</button>' +
                    '<button type="button" class="mini-btn guide-open-pill" data-open-guide="' + escapeHtml(lesson.id) + '">ความรู้พื้นฐาน</button>' +
                '</div>' +
                '<div class="progress-pill">ผ่านเอง: <strong class="mono">' + passedCount + ' / ' + LESSONS.length + '</strong> บทเรียน' +
                    (labPassCounts.assisted > 0 ? ' <span class="mono">(+ ใช้เฉลย ' + labPassCounts.assisted + ')</span>' : '') + '</div>' +
            '</div>' +
        '</header>' +
        '<main class="lab-layout' + (isSplitView ? ' is-split-view' : '') + '" data-diagram-mode="' + escapeHtml(diagramMode) + '">' +
            '<aside class="side-panel">' +
                '<section class="card">' +
                    '<h2>1. แหล่งจ่ายและแผงควบคุม</h2>' +
                    '<button type="button" class="breaker-btn ' + (appState.powerOn ? 'is-on' : 'is-off') + '" data-toggle-power="1" aria-pressed="' + appState.powerOn + '">' +
                        (appState.powerOn ? 'เบรกเกอร์เปิด: จ่ายไฟ 220VAC (กดเพื่อปิดไฟ)' : 'เบรกเกอร์ปิด: ปลอดภัยสำหรับต่อสาย (กดเพื่อเปิดไฟทดสอบ)') +
                    '</button>' +
                    pilotStripHtml +
                    selectorHtml +
                    '<div class="ctrl-grid">' +
                        (controls.start === false ? '' :
                            '<button type="button" class="ctrl-btn btn-start" data-ctrl="start"' + (!appState.powerOn || appState.overloadTripped ? ' disabled' : '') + '>' +
                                (lesson.hasReverse ? 'FWD (S2)' : (controls.startM2 ? 'START M1 (S2)' : 'START (S2)')) + '<span class="ctrl-sub">NO เดินเครื่อง</span></button>') +
                        revBtn +
                        (controls.stop === false ? '' :
                            '<button type="button" class="ctrl-btn btn-stop" data-ctrl="stop"' + (!appState.powerOn ? ' disabled' : '') + '>STOP (S1)<span class="ctrl-sub">NC หยุดเครื่อง</span></button>') +
                        '<button type="button" class="ctrl-btn btn-ol ' + (appState.overloadTripped ? 'is-trip' : '') + '" data-ctrl="overload">' +
                            (appState.overloadTripped ? 'RESET F2' : 'OVERLOAD F2') + '<span class="ctrl-sub">' + (appState.overloadTripped ? 'ทริป! กดรีเซ็ต' : (controls.overload2 ? 'ปั๊ม 1 ปกติ' : 'ปกติ 95-96')) + '</span></button>' +
                        (controls.overload2
                            ? '<button type="button" class="ctrl-btn btn-ol ' + (appState.overload2Tripped ? 'is-trip' : '') + '" data-ctrl="overload2">' +
                                (appState.overload2Tripped ? 'RESET F3' : 'OVERLOAD F3') + '<span class="ctrl-sub">' + (appState.overload2Tripped ? 'ทริป! กดรีเซ็ต' : 'ปั๊ม 2 ปกติ') + '</span></button>'
                            : '') +
                    '</div>' +
                    sensorsHtml +
                    timerHtml +
                    (typeof meterHtml === 'string' ? meterHtml : '') +
                '</section>' +
                '<section class="card">' +
                    '<h2>2. เครื่องมือเดินสาย (' + wires.length + ' เส้น · บันทึกอัตโนมัติ)</h2>' +
                    '<div class="auto-color-note">' +
                        '<span class="leg-item"><span class="swatch sw-cable-live"></span>สายไฟ (L) เปลี่ยนสีอัตโนมัติ</span>' +
                        '<span class="leg-item"><span class="swatch sw-cable-neutral"></span>สายนิวทรัล (N / A2 / X2)</span>' +
                    '</div>' +
                    (isSplitView ? '<div class="split-tools-layout"><div class="split-tools-left">' : '') +
                    (appState.labMode === 'troubleshoot' ? '' :
                    '<div class="undo-row" role="group" aria-label="เลิกทำและทำซ้ำการเดินสาย">' +
                        '<button type="button" class="mini-btn" data-action="undo-wiring"' + (historyInfo.undo === 0 ? ' disabled' : '') + ' title="เลิกทำ (Ctrl+Z)">↶ เลิกทำ' + (historyInfo.undo > 0 ? ' (' + historyInfo.undo + ')' : '') + '</button>' +
                        '<button type="button" class="mini-btn" data-action="redo-wiring"' + (historyInfo.redo === 0 ? ' disabled' : '') + ' title="ทำซ้ำ (Ctrl+Y)">↷ ทำซ้ำ' + (historyInfo.redo > 0 ? ' (' + historyInfo.redo + ')' : '') + '</button>' +
                    '</div>') +
                    (appState.editNotice ? '<p class="edit-notice" role="status">' + escapeHtml(appState.editNotice) + '</p>' : '') +
                    '<div class="action-stack">' +
                        '<button type="button" class="primary-btn" data-action="grade">ตรวจวงจรอัตโนมัติ (Grade)</button>' +
                        (hideLegacyHints ? '' : '<button type="button" class="tool-btn" data-action="hint">ขอคำใบ้ทีละขั้น (' + appState.hintStep + '/' + lesson.hints.length + ')</button>') +
                        (appState.teacherMode
                            ? '<button type="button" class="tool-btn" data-action="autowire" title="โหมดครู: ใส่สายเฉลย (บทนี้จะไม่นับเป็นผ่านด้วยตนเอง)">เฉลยสายทั้งหมด (Auto-Wire)</button>'
                            : '') +
                        '<button type="button" class="tool-btn danger-outline" data-action="clear">ล้างสายทั้งหมด</button>' +
                    '</div>' +
                    (isSplitView ? gradeHtml + '</div><div class="split-tools-right">' : '') +
                    (useGuidedWiring
                        ? guideDetailHtml
                        : ((appState.boardStyle === 'cabinet' && hasLessonWiringSteps(lesson) && appState.labMode !== 'troubleshoot' && !isToolRoomPhase && diagramMode !== 'replace')
                            ? '<div class="cabinet-guide-note" role="note"><span>' + escapeHtml('คำใบ้ 3 ระดับอยู่ที่แผงมาตรฐาน') + '</span> <button type="button" class="mini-btn" data-board-style="schematic">' + escapeHtml('ไปแผงมาตรฐาน') + '</button></div>'
                            : (hideLegacyHints ? '' : '<div class="hint-box"><strong>คำแนะนำครูช่างไฟฟ้า:</strong><p>' + escapeHtml(hintText) + '</p></div>'))) +
                    (isSplitView ? '</div></div>' : gradeHtml) +
                '</section>' +
            '</aside>' +
            '<section class="board-panel">' +
                '<div class="card">' +
                    '<div class="board-head">' +
                        '<div class="board-head-left">' +
                            '<h2>' + (diagramMode === 'replace'
                                ? 'แบบวงจร Single Line & Control Diagram'
                                : (diagramMode === 'split'
                                    ? ('แผงฝึกต่อสายคู่แบบวงจรอ้างอิง (Split-View)' + (appState.selectedTerminal ? ' · กำลังลอกจากขั้ว ' + escapeHtml(appState.selectedTerminal) : ''))
                                    : (isToolRoomPhase
                                        ? 'ห้องเครื่องมือเบิกอุปกรณ์ (เลือกสินค้าใส่ตะกร้าตามแบบวงจร)'
                                        : ('แผงฝึกต่อสาย (คลิกขั้วต้นทาง → ขั้วปลายทาง' + (appState.selectedTerminal ? ' · กำลังลอกจากขั้ว ' + escapeHtml(appState.selectedTerminal) : '') + ')')))) +
                            '</h2>' +
                            renderModeSwitcher() +
                            (diagramMode === 'replace' || isToolRoomPhase ? '' : renderBoardStyleSwitcher()) +
                            renderDiagramToggleBtn(lesson) +
                            (isToolRoomPhase ? '' : renderCurrentFlowToggleBtn(lesson)) +
                            (isToolRoomPhase ? '' : renderNetNumberToggleBtn(lesson)) +
                        '</div>' +
                        (diagramMode === 'replace' || isToolRoomPhase ? '' :
                        '<div class="legend">' +
                            '<span class="leg-item"><span class="swatch sw-live"></span>ไฟวิ่ง (Live 220V)</span>' +
                            '<span class="leg-item"><span class="swatch sw-neutral"></span>สายนิวทรัล (N แสดงตลอด)</span>' +
                            '<span class="leg-item"><span class="swatch sw-dead"></span>' +
                                (appState.powerOn ? 'ซ่อนสายที่ไม่มีไฟวิ่ง (ปิดเบรกเกอร์เพื่อดูทุกเส้น)' : 'โหมดต่อสาย (แสดงสายครบทุกเส้น)') +
                            '</span>' +
                        '</div>') +
                    '</div>' +
                    boardBodyHtml +
                '</div>' +
            '</section>' +
        '</main>';
}

function renderAppHtml() {
    var inner = appState.view === 'home' ? renderHomeHtml() : renderLabHtml();
    return '<div class="app-theme-shell" data-theme="' + escapeHtml(appState.theme) + '">' + inner + renderGuideModalHtml() + '</div>';
}

function renderApp() {
    if (typeof document === 'undefined') return;
    if (document.documentElement) {
        document.documentElement.setAttribute('data-theme', appState.theme);
    }
    savePersistedState();
    var root = document.getElementById('appRoot');
    if (!root) return;
    var prevList = typeof root.querySelector === 'function' ? root.querySelector('[data-wire-row-list]') : null;
    var prevScrollTop = prevList ? prevList.scrollTop : null;
    root.innerHTML = renderAppHtml();
    if (typeof root.querySelector === 'function') {
        var nextList = root.querySelector('[data-wire-row-list]');
        if (nextList) {
            if (prevScrollTop !== null) {
                nextList.scrollTop = prevScrollTop;
            }
            if (appState.wireFocusNo !== null && typeof nextList.querySelector === 'function') {
                var focusEl = nextList.querySelector('[data-wire-row="' + appState.wireFocusNo + '"]');
                if (focusEl && typeof focusEl.getBoundingClientRect === 'function' && typeof nextList.getBoundingClientRect === 'function') {
                    // วัดเทียบกับกรอบรายการ เพราะ offsetTop อ้างอิงบรรพบุรุษที่มี position ไม่ใช่ตัวรายการ
                    var elTop = focusEl.getBoundingClientRect().top - nextList.getBoundingClientRect().top - nextList.clientTop + nextList.scrollTop;
                    var elBottom = elTop + (focusEl.offsetHeight || 0);
                    var viewTop = nextList.scrollTop;
                    var viewBottom = viewTop + nextList.clientHeight;
                    if (elTop < viewTop) {
                        nextList.scrollTop = elTop;
                    } else if (elBottom > viewBottom) {
                        nextList.scrollTop = Math.max(0, elBottom - nextList.clientHeight);
                    }
                }
            }
        }
    }
}

function handleTerminalClick(termId) {
    if (isTwoPointMeterActive(currentLesson())) {
        appState.meterNotice = null;
        if (!appState.meterRedTerm) {
            appState.meterRedTerm = termId;
            appState.meterBlackTerm = null;
        } else if (!appState.meterBlackTerm) {
            if (appState.meterRedTerm === termId) {
                appState.meterRedTerm = null;
                appState.meterBlackTerm = null;
            } else {
                appState.meterBlackTerm = termId;
            }
        } else {
            appState.meterRedTerm = termId;
            appState.meterBlackTerm = null;
        }
        renderApp();
        return;
    }
    if (appState.labMode === 'troubleshoot') {
        appState.probedTerminal = termId;
        renderApp();
        return;
    }
    appState.selectedWireIndex = null;
    appState.selectedPowerTerminal = null;
    appState.selectedPowerWireIndex = null;
    if (!appState.selectedTerminal) {
        appState.selectedTerminal = termId;
        appState.wireColor = isNeutralTerminalId(termId) ? 'neutral' : 'live';
        renderApp();
        return;
    }
    if (appState.selectedTerminal === termId) {
        appState.selectedTerminal = null;
        appState.wiringNotice = { type: 'info', text: 'ยกเลิกการเลือกขั้ว ' + termId + ' (ไม่สามารถต่อขั้วเข้ากับตัวเองได้)' };
        renderApp();
        return;
    }
    var wires = currentWires().slice();
    if (!wireExists(wires, appState.selectedTerminal, termId)) {
        var autoColor = inferWireColor(appState.selectedTerminal, termId, wires);
        appState.wireColor = autoColor;
        wires.push({ from: appState.selectedTerminal, to: termId, color: autoColor });
        setCurrentWires(wires);
        appState.gradeResult = null;
        appState.wiringNotice = null;
    } else {
        appState.wiringNotice = { type: 'warn', text: 'มีสายไฟเชื่อมระหว่าง ' + appState.selectedTerminal + ' ↔ ' + termId + ' อยู่แล้ว' };
    }
    appState.selectedTerminal = null;
    renderApp();
}

function handlePowerTerminalClick(termId) {
    if (isTwoPointMeterActive(currentLesson())) {
        appState.meterNotice = 'ยังไม่รองรับการวัดขั้ววงจรกำลัง 3 เฟส — กรุณาคลิกขั้ววงจรควบคุม 220V';
        renderApp();
        return;
    }
    appState.selectedTerminal = null;
    appState.selectedWireIndex = null;
    appState.selectedPowerWireIndex = null;
    if (!appState.selectedPowerTerminal) {
        appState.selectedPowerTerminal = termId;
        renderApp();
        return;
    }
    if (appState.selectedPowerTerminal === termId) {
        appState.selectedPowerTerminal = null;
        appState.wiringNotice = { type: 'info', text: 'ยกเลิกการเลือกขั้ว ' + termId + ' (ไม่สามารถต่อขั้วเข้ากับตัวเองได้)' };
        renderApp();
        return;
    }
    var pWires = currentPowerWires().slice();
    if (!wireExists(pWires, appState.selectedPowerTerminal, termId)) {
        pWires.push({
            from: appState.selectedPowerTerminal,
            to: termId,
            phase: inferPowerWirePhase(appState.selectedPowerTerminal, termId)
        });
        setCurrentPowerWires(pWires);
        appState.gradeResult = null;
        appState.wiringNotice = null;
    } else {
        appState.wiringNotice = { type: 'warn', text: 'มีสายกำลังเชื่อมระหว่าง ' + appState.selectedPowerTerminal + ' ↔ ' + termId + ' อยู่แล้ว' };
    }
    appState.selectedPowerTerminal = null;
    renderApp();
}

function deleteSelectedWire() {
    var idx = appState.selectedWireIndex;
    if (typeof idx !== 'number') return;
    var next = currentWires().filter(function (_, i) { return i !== idx; });
    setCurrentWires(next);
    appState.selectedWireIndex = null;
    appState.gradeResult = null;
    renderApp();
}

function deleteSelectedPowerWire() {
    var idx = appState.selectedPowerWireIndex;
    if (typeof idx !== 'number') return;
    var next = currentPowerWires().filter(function (_, i) { return i !== idx; });
    setCurrentPowerWires(next);
    appState.selectedPowerWireIndex = null;
    appState.gradeResult = null;
    renderApp();
}

function switchLesson(nextLessonId) {
    appState.lessonId = nextLessonId;
    appState.view = 'lab';
    appState.backupNotice = null;
    appState.selectedTerminal = null;
    appState.selectedWireIndex = null;
    appState.selectedPowerTerminal = null;
    appState.selectedPowerWireIndex = null;
    appState.startPressed = false;
    appState.wiringNotice = null;
    appState.breakerTrip = null;
    appState.lastSimTrigger = null;
    appState.guideStepIndex = 0;
    appState.guideHintLevel = 1;
    appState.guideExpanded = true;
    appState.guideView = 'steps';
    appState.wireFocusNo = null;
    appState.wireRevealed = {};
    appState.powerOn = false;
    appState.overloadTripped = false;
    appState.overload2Tripped = false;
    appState.selectorMode = 'OFF';
    appState.ls1Tripped = false;
    appState.ls2Tripped = false;
    appState.pressureFull = false;
    appState.tankLow = false;
    appState.flowActive = false;
    appState.coils = {};
    appState.elapsedSeconds = 0;
    appState.t1TimedOut = false;
    appState.t2TimedOut = false;
    appState.hintStep = 0;
    appState.gradeResult = null;
    appState.requisitionFeedback = null;
    appState.faultRepaired = false;
    appState.selectedDiagnosisId = null;
    appState.diagnosisResult = null;
    appState.probedTerminal = null;
    resetMeterState();
    stopTimerLoop();
}

function exportProgress() {
    var nowIso = new Date().toISOString();
    var fileName = formatExportFileName(nowIso);
    try {
        var payload = buildProgressExport(JSON.parse(serializePersistedState()), nowIso);
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        appState.backupNotice = { type: 'ok', text: 'ส่งออกไฟล์ ' + fileName + ' แล้ว (ตรวจในโฟลเดอร์ดาวน์โหลดของเบราว์เซอร์)' };
    } catch (e) {
        appState.backupNotice = { type: 'error', text: 'ส่งออกไม่สำเร็จ: เบราว์เซอร์ไม่อนุญาตให้สร้างไฟล์' };
    }
}

function resetProgressState() {
    wiringHistory = createEditHistory();
    appState.wiresByLesson = createEmptyWiresMap();
    appState.powerWiresByLesson = createEmptyWiresMap();
    appState.placedByLesson = createDefaultPlacedMap();
    appState.cartByLesson = createEmptyCartMap();
    appState.requisitionApprovedByLesson = {};
    appState.passedLessons = {};
    appState.usedSolutionByLesson = {};
    appState.gradeResult = null;
    appState.selectedTerminal = null;
    appState.selectedWireIndex = null;
    appState.selectedPowerTerminal = null;
    appState.selectedPowerWireIndex = null;
    appState.powerOn = false;
    appState.breakerTrip = null;
    appState.lastSimTrigger = null;
    appState.wireFocusNo = null;
    appState.wireRevealed = {};
    appState.coils = {};
    resetMeterState();
}

function importProgressFromText(text, fileName) {
    var parsed = parseProgressImport(text);
    if (!parsed.ok) {
        appState.backupNotice = { type: 'error', text: 'นำเข้าไม่สำเร็จ: ' + parsed.error };
        return;
    }
    var when = parsed.exportedAt ? ' (ส่งออกเมื่อ ' + parsed.exportedAt.slice(0, 10) + ')' : '';
    if (typeof window !== 'undefined' && typeof window.confirm === 'function' &&
        !window.confirm('นำเข้าไฟล์ ' + fileName + when + '\nความก้าวหน้าและสายที่ต่อไว้ในเครื่องนี้จะถูกแทนที่ทั้งหมด ดำเนินการต่อหรือไม่?')) {
        appState.backupNotice = { type: 'error', text: 'ยกเลิกการนำเข้า ข้อมูลเดิมไม่เปลี่ยนแปลง' };
        return;
    }
    var snapshot = serializePersistedState();
    resetProgressState();
    if (!applyPersistedStateJson(JSON.stringify(parsed.state))) {
        applyPersistedStateJson(snapshot);
        appState.backupNotice = { type: 'error', text: 'นำเข้าไม่สำเร็จ: ข้อมูลในไฟล์ไม่ถูกต้อง (ข้อมูลเดิมยังอยู่ครบ)' };
        return;
    }
    appState.view = 'home';
    var counts = countPassStates(LESSONS, appState.passedLessons);
    appState.backupNotice = { type: 'ok', text: 'นำเข้าสำเร็จ: ผ่านเอง ' + counts.own + ' บท, ใช้เฉลย ' + counts.assisted + ' บท' };
}

function onDocChange(event) {
    var input = event.target;
    if (!input || typeof input.matches !== 'function') return;
    if (input.matches('[data-lesson-select]')) {
        var nextId = input.value;
        if (nextId) {
            switchLesson(nextId);
            renderApp();
        }
        return;
    }
    if (!input.matches('[data-import-file]')) return;
    var file = input.files && input.files[0];
    if (!file) return;
    if (file.size > PROGRESS_MAX_IMPORT_CHARS) {
        appState.backupNotice = { type: 'error', text: 'นำเข้าไม่สำเร็จ: ไฟล์ใหญ่เกินไป (สูงสุดประมาณ 2 MB)' };
        renderApp();
        return;
    }
    var reader = new FileReader();
    reader.onload = function () {
        importProgressFromText(String(reader.result || ''), file.name);
        renderApp();
    };
    reader.onerror = function () {
        appState.backupNotice = { type: 'error', text: 'นำเข้าไม่สำเร็จ: อ่านไฟล์ไม่ได้' };
        renderApp();
    };
    reader.readAsText(file);
}

function onDocClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;
    beginUndoTxn();

    if (target.closest('[data-toggle-theme]')) {
        appState.theme = appState.theme === 'light' ? 'dark' : 'light';
        renderApp();
        return;
    }

    if (target.closest('[data-toggle-teacher]')) {
        appState.teacherMode = !appState.teacherMode;
        renderApp();
        return;
    }

    var backupBtn = target.closest('[data-action="export-progress"], [data-action="import-progress"]');
    if (backupBtn) {
        if (backupBtn.getAttribute('data-action') === 'export-progress') {
            exportProgress();
            renderApp();
        } else {
            var fileInput = document.getElementById('importProgressInput');
            if (fileInput) fileInput.click();
        }
        return;
    }

    if (target.closest('[data-toggle-diagram]')) {
        appState.showDiagram = !appState.showDiagram;
        renderApp();
        return;
    }

    if (target.closest('[data-toggle-flow]')) {
        appState.showCurrentFlow = !appState.showCurrentFlow;
        renderApp();
        return;
    }

    if (target.closest('[data-toggle-net-numbers]')) {
        appState.showNetNumbers = !appState.showNetNumbers;
        renderApp();
        return;
    }

    var guideStepBtn = target.closest('[data-guide-step]');
    if (guideStepBtn) {
        var nextStepIdx = Number(guideStepBtn.getAttribute('data-guide-step'));
        if (!isNaN(nextStepIdx) && nextStepIdx >= 0) {
            var stepChanged = nextStepIdx !== appState.guideStepIndex;
            appState.guideStepIndex = nextStepIdx;
            if (stepChanged || appState.guideView !== 'wires') {
                appState.guideHintLevel = 1;
            }
            if (appState.guideView === 'wires') {
                var lesForStep = currentLesson();
                var stepSchedule = buildWireSchedule(lesForStep, currentWires());
                var stepObj = (lesForStep.wiringSteps || [])[nextStepIdx];
                if (stepSchedule && stepObj) {
                    var stepRows = stepSchedule.rows.filter(function (r) { return r.stepNo === stepObj.stepNo; });
                    var firstPending = null;
                    for (var sri = 0; sri < stepRows.length; sri++) {
                        if (stepRows[sri].status === 'pending') { firstPending = stepRows[sri]; break; }
                    }
                    var chosenRow = firstPending || stepRows[0] || null;
                    if (chosenRow) {
                        appState.wireFocusNo = chosenRow.no;
                        appState.selectedWireIndex = null;
                    }
                }
            }
            renderApp();
        }
        return;
    }

    if (target.closest('[data-guide-view-toggle]')) {
        if (appState.guideView === 'wires') {
            appState.guideView = 'steps';
        } else {
            appState.guideView = 'wires';
            appState.guideExpanded = true;
        }
        renderApp();
        return;
    }

    var wireRowBtn = target.closest('[data-wire-row]');
    if (wireRowBtn) {
        var rowNo = Number(wireRowBtn.getAttribute('data-wire-row'));
        if (!isNaN(rowNo) && rowNo >= 1) {
            if (appState.wireFocusNo === rowNo) {
                appState.wireFocusNo = null;
            } else {
                appState.wireFocusNo = rowNo;
                appState.selectedWireIndex = null;
                var rowLes = currentLesson();
                var rowSched = buildWireSchedule(rowLes, currentWires());
                var rowItem = getWireRowByNo(rowSched, rowNo);
                var rowStepIdx = getStepIndexForRow(rowLes, rowItem);
                if (rowStepIdx >= 0 && rowStepIdx !== appState.guideStepIndex) {
                    appState.guideStepIndex = rowStepIdx;
                    appState.guideHintLevel = 1;
                }
            }
            renderApp();
        }
        return;
    }

    if (target.closest('[data-wire-next]')) {
        var nextLes = currentLesson();
        var nextSched = buildWireSchedule(nextLes, currentWires());
        if (nextSched && nextSched.rows.length > 0) {
            var totalRows = nextSched.rows.length;
            var startIdx = 0;
            if (typeof appState.wireFocusNo === 'number') {
                for (var fxi = 0; fxi < totalRows; fxi++) {
                    if (nextSched.rows[fxi].no === appState.wireFocusNo) {
                        startIdx = (fxi + 1) % totalRows;
                        break;
                    }
                }
            }
            var foundRow = null;
            for (var off = 0; off < totalRows; off++) {
                var cand = nextSched.rows[(startIdx + off) % totalRows];
                if (cand.status === 'pending') { foundRow = cand; break; }
            }
            if (foundRow) {
                appState.wireFocusNo = foundRow.no;
                appState.selectedWireIndex = null;
                var nextStepForRow = getStepIndexForRow(nextLes, foundRow);
                if (nextStepForRow >= 0 && nextStepForRow !== appState.guideStepIndex) {
                    appState.guideStepIndex = nextStepForRow;
                    appState.guideHintLevel = 1;
                }
            }
        }
        renderApp();
        return;
    }

    if (target.closest('[data-wire-reveal]')) {
        if (typeof appState.wireFocusNo === 'number') {
            appState.wireRevealed = Object.assign({}, appState.wireRevealed);
            appState.wireRevealed[appState.wireFocusNo] = true;
            renderApp();
        }
        return;
    }

    if (target.closest('[data-guide-prev]')) {
        appState.guideStepIndex = Math.max(0, (appState.guideStepIndex || 0) - 1);
        appState.guideHintLevel = 1;
        renderApp();
        return;
    }

    if (target.closest('[data-guide-next]')) {
        var curSteps = currentLesson().wiringSteps || [];
        var maxIdx = Math.max(0, curSteps.length - 1);
        appState.guideStepIndex = Math.min(maxIdx, (appState.guideStepIndex || 0) + 1);
        appState.guideHintLevel = 1;
        renderApp();
        return;
    }

    var guideHintBtn = target.closest('[data-guide-hint-level]');
    if (guideHintBtn) {
        var nextLevel = Number(guideHintBtn.getAttribute('data-guide-hint-level'));
        if (!isNaN(nextLevel) && nextLevel >= 1 && nextLevel <= 3) {
            appState.guideHintLevel = nextLevel;
            renderApp();
        }
        return;
    }

    if (target.closest('[data-guide-toggle]')) {
        appState.guideExpanded = !appState.guideExpanded;
        renderApp();
        return;
    }

    var modeBtn = target.closest('[data-lab-mode]');
    if (modeBtn) {
        setLabMode(modeBtn.getAttribute('data-lab-mode'));
        renderApp();
        return;
    }

    var styleBtn = target.closest('[data-board-style]');
    if (styleBtn) {
        var nextStyle = styleBtn.getAttribute('data-board-style');
        if (nextStyle === 'schematic' || nextStyle === 'cabinet') {
            appState.boardStyle = nextStyle;
            appState.showDiagram = false;
            appState.selectedTerminal = null;
            appState.selectedWireIndex = null;
            appState.selectedPowerTerminal = null;
            appState.selectedPowerWireIndex = null;
            renderApp();
        }
        return;
    }

    var layerBtn = target.closest('[data-cabinet-layer]');
    if (layerBtn) {
        var nextLayer = layerBtn.getAttribute('data-cabinet-layer');
        if (nextLayer === 'all' || nextLayer === 'power' || nextLayer === 'control') {
            appState.cabinetLayer = nextLayer;
            renderApp();
        }
        return;
    }

    var diagBtn = target.closest('[data-pick-diagnosis]');
    if (diagBtn && !appState.faultRepaired) {
        appState.selectedDiagnosisId = diagBtn.getAttribute('data-pick-diagnosis');
        appState.diagnosisResult = null;
        renderApp();
        return;
    }

    var cartIncBtn = target.closest('[data-cart-inc]');
    if (cartIncBtn) {
        if (adjustCartItem(cartIncBtn.getAttribute('data-cart-inc'), 1)) {
            renderApp();
        }
        return;
    }

    var cartDecBtn = target.closest('[data-cart-dec]');
    if (cartDecBtn) {
        if (adjustCartItem(cartDecBtn.getAttribute('data-cart-dec'), -1)) {
            renderApp();
        }
        return;
    }

    var placeBtn = target.closest('[data-place-comp]');
    if (placeBtn) {
        if (togglePlaceComponent(placeBtn.getAttribute('data-place-comp'))) {
            renderApp();
        }
        return;
    }

    var slotEl = target.closest('[data-drop-slot]');
    if (slotEl) {
        if (placeComponent(slotEl.getAttribute('data-drop-slot'))) {
            renderApp();
        }
        return;
    }

    if (target.closest('[data-go-home]')) {
        appState.view = 'home';
        appState.selectedTerminal = null;
        appState.selectedWireIndex = null;
        appState.powerOn = false;
        releaseStartHold();
        stopTimerLoop();
        renderApp();
        return;
    }

    var openGuideBtn = target.closest('[data-open-guide]');
    if (openGuideBtn) {
        appState.guideLessonId = openGuideBtn.getAttribute('data-open-guide');
        renderApp();
        return;
    }

    if (target.closest('[data-close-guide]') && !target.closest('[data-open-lesson]')) {
        if (target.matches('[data-close-guide]') || target.closest('.guide-close-btn') || target.closest('.guide-modal-foot')) {
            appState.guideLessonId = null;
            renderApp();
            return;
        }
    }

    var openBtn = target.closest('[data-open-lesson]');
    if (openBtn) {
        appState.guideLessonId = null;
        switchLesson(openBtn.getAttribute('data-open-lesson'));
        renderApp();
        return;
    }

    var catBtn = target.closest('[data-cat-filter]');
    if (catBtn) {
        appState.categoryFilter = catBtn.getAttribute('data-cat-filter');
        renderApp();
        return;
    }

    var lessonBtn = target.closest('[data-lesson]');
    if (lessonBtn) {
        switchLesson(lessonBtn.getAttribute('data-lesson'));
        renderApp();
        return;
    }

    var selBtn = target.closest('[data-selector]');
    if (selBtn) {
        appState.selectorMode = selBtn.getAttribute('data-selector');
        appState.lastSimTrigger = 'SELECTOR';
        renderApp();
        return;
    }

    var sensorBtn = target.closest('[data-sensor]');
    if (sensorBtn) {
        var key = sensorBtn.getAttribute('data-sensor');
        if (key === 'tankLow') appState.tankLow = !appState.tankLow;
        else if (key === 'flowActive') appState.flowActive = !appState.flowActive;
        else if (key === 'ls1Tripped') appState.ls1Tripped = !appState.ls1Tripped;
        else if (key === 'ls2Tripped') appState.ls2Tripped = !appState.ls2Tripped;
        else if (key === 'pressureFull') appState.pressureFull = !appState.pressureFull;
        appState.lastSimTrigger = 'SENSOR';
        renderApp();
        return;
    }

    if (target.closest('[data-dismiss-wiring-notice]')) {
        appState.wiringNotice = null;
        renderApp();
        return;
    }

    var tsProbeModeBtn = target.closest('[data-ts-probe-mode]');
    if (tsProbeModeBtn) {
        var nextProbeMode = tsProbeModeBtn.getAttribute('data-ts-probe-mode');
        if (nextProbeMode === 'single' || nextProbeMode === 'two_point') {
            appState.tsProbeMode = nextProbeMode;
            appState.probedTerminal = null;
            appState.meterRedTerm = null;
            appState.meterBlackTerm = null;
            appState.meterNotice = null;
            if (nextProbeMode === 'single') {
                releaseStartHold();
            }
            renderApp();
        }
        return;
    }

    if (target.closest('[data-toggle-meter]')) {
        if (!isTwoPointMeterAvailable(lesson)) return;
        if (!appState.meterMode) {
            appState.meterMode = true;
            appState.selectedTerminal = null;
            appState.selectedWireIndex = null;
            appState.selectedPowerTerminal = null;
            appState.selectedPowerWireIndex = null;
            appState.meterNotice = null;
        } else {
            appState.meterMode = false;
            appState.meterRedTerm = null;
            appState.meterBlackTerm = null;
            appState.meterNotice = null;
            releaseStartHold();
        }
        renderApp();
        return;
    }

    if (target.closest('[data-toggle-start-hold]')) {
        if (!isTwoPointMeterActive(lesson)) return;
        if (appState.startHoldActive) {
            releaseStartHold();
            renderApp();
            return;
        }
        if (appState.powerOn && !appState.overloadTripped) {
            appState.startHoldActive = true;
            appState.startPressed = true;
            appState.lastSimTrigger = 'START';
            renderApp();
        }
        return;
    }

    if (target.closest('[data-toggle-power]')) {
        if (!appState.powerOn) {
            appState.powerOn = true;
            appState.breakerTrip = null;
            appState.wiringNotice = null;
            appState.lastSimTrigger = 'POWER_ON';
        } else {
            releaseStartHold();
            appState.powerOn = false;
            appState.lastSimTrigger = null;
            appState.coils = {};
            appState.elapsedSeconds = 0;
            appState.t1TimedOut = false;
            appState.t2TimedOut = false;
            stopTimerLoop();
        }
        appState.selectedTerminal = null;
        renderApp();
        return;
    }

    var colorBtn = target.closest('[data-wire-color]');
    if (colorBtn) {
        appState.wireColor = colorBtn.getAttribute('data-wire-color');
        renderApp();
        return;
    }

    var actBtn = target.closest('[data-action]');
    if (actBtn) {
        var act = actBtn.getAttribute('data-action');
        var lesson = currentLesson();
        if ((act === 'autowire' || act === 'autowire-power' || act === 'teacher-requisition') && !appState.teacherMode) {
            return;
        }
        if ((act === 'clear' || act === 'clear-board') && countCurrentWireEdits() > 0 &&
            !confirmAction('ล้างสายที่ต่อไว้ทั้งหมด ' + countCurrentWireEdits() + ' เส้นในบทนี้?\n(เลิกทำได้ด้วยปุ่ม “เลิกทำ” หรือ Ctrl+Z)')) {
            return;
        }
        if (act === 'autowire' || act === 'autowire-power') {
            recordUndoSnapshot(); // บันทึกก่อนตั้งธง "ใช้เฉลย" เพื่อให้เลิกทำคืนธงได้ด้วย
        }
        if (act === 'undo-wiring') {
            undoWiring();
        } else if (act === 'redo-wiring') {
            redoWiring();
        } else if (act === 'clear') {
            var clearedCount = countCurrentWireEdits();
            setCurrentWires([]);
            setCurrentPowerWires([]);
            delete appState.usedSolutionByLesson[lesson.id];
            if (clearedCount > 0) {
                appState.editNotice = 'ล้างสาย ' + clearedCount + ' เส้นแล้ว — กด “เลิกทำ” (Ctrl+Z) เพื่อกู้คืน';
            }
            appState.selectedTerminal = null;
            appState.selectedWireIndex = null;
            appState.selectedPowerTerminal = null;
            appState.selectedPowerWireIndex = null;
            appState.coils = {};
            appState.gradeResult = null;
        } else if (act === 'autowire') {
            markSolutionUsed(lesson.id);
            if (appState.labMode === 'assembly') {
                applyTeacherRequisitionSolution();
            }
            setCurrentWires(lesson.solutionWires.map(function (w) { return Object.assign({}, w); }));
            if (appState.boardStyle === 'cabinet') {
                var pSchema = getPowerSchemaForLesson(lesson);
                setCurrentPowerWires(pSchema.solutionPowerWires.map(function (w) { return Object.assign({}, w); }));
            }
            appState.selectedTerminal = null;
            appState.selectedWireIndex = null;
            appState.selectedPowerTerminal = null;
            appState.selectedPowerWireIndex = null;
            appState.gradeResult = null;
        } else if (act === 'autowire-power') {
            markSolutionUsed(lesson.id);
            var pSch = getPowerSchemaForLesson(lesson);
            setCurrentPowerWires(pSch.solutionPowerWires.map(function (w) { return Object.assign({}, w); }));
            appState.selectedPowerTerminal = null;
            appState.selectedPowerWireIndex = null;
            appState.gradeResult = null;
        } else if (act === 'submit-diagnosis') {
            submitTroubleshootingDiagnosis();
        } else if (act === 'next-fault') {
            selectFaultScenario(false);
        } else if (act === 'random-fault') {
            selectFaultScenario(true);
        } else if (act === 'submit-requisition') {
            submitRequisition();
        } else if (act === 'clear-cart') {
            clearCart();
        } else if (act === 'teacher-requisition') {
            markSolutionUsed(lesson.id);
            applyTeacherRequisitionSolution();
        } else if (act === 'reopen-toolroom') {
            reopenToolRoom();
        } else if (act === 'place-all') {
            if (!appState.powerOn) {
                placeAllComponents();
            }
        } else if (act === 'clear-board') {
            clearPlacedComponents();
        } else if (act === 'hint') {
            if (!shouldHideLegacyHints(lesson)) {
                appState.hintStep = (appState.hintStep % lesson.hints.length) + 1;
            }
        } else if (act === 'grade') {
            appState.gradeResult = gradeWiring(lesson, currentWires(), {
                mode: appState.labMode,
                requisitionApproved: isRequisitionApproved(lesson),
                placedComponentIds: currentPlacedIds(lesson),
                boardStyle: appState.boardStyle,
                powerWires: currentPowerWires()
            });
            if (appState.gradeResult.allPassed) {
                appState.passedLessons[lesson.id] = resolvePassOutcome(appState.passedLessons[lesson.id], isAssistedAttempt(lesson.id));
            }
        } else if (act === 'delete-selected-wire') {
            deleteSelectedWire();
            return;
        } else if (act === 'deselect-wire') {
            appState.selectedWireIndex = null;
        } else if (act === 'delete-selected-power-wire') {
            deleteSelectedPowerWire();
            return;
        } else if (act === 'deselect-power-wire') {
            appState.selectedPowerWireIndex = null;
        }
        renderApp();
        return;
    }

    var ctrlBtn = target.closest('[data-ctrl]');
    if (ctrlBtn) {
        var ctrl = ctrlBtn.getAttribute('data-ctrl');
        if (ctrl === 'overload') {
            appState.overloadTripped = !appState.overloadTripped;
            if (appState.overloadTripped) releaseStartHold();
            appState.lastSimTrigger = 'OVERLOAD';
            renderApp();
        } else if (ctrl === 'overload2') {
            appState.overload2Tripped = !appState.overload2Tripped;
            appState.lastSimTrigger = 'OVERLOAD2';
            renderApp();
        } else if (ctrl === 'start' && appState.powerOn && !appState.overloadTripped) {
            appState.startPressed = true;
            appState.lastSimTrigger = 'START';
            renderApp();
            setTimeout(function () {
                if (!appState.startHoldActive) {
                    appState.startPressed = false;
                    renderApp();
                }
            }, 200);
        } else if (ctrl === 'start2' && appState.powerOn && !appState.overloadTripped) {
            appState.start2Pressed = true;
            appState.lastSimTrigger = 'START2';
            renderApp();
            setTimeout(function () { appState.start2Pressed = false; renderApp(); }, 200);
        } else if (ctrl === 'rev' && appState.powerOn && !appState.overloadTripped) {
            appState.revPressed = true;
            appState.lastSimTrigger = 'REV';
            renderApp();
            setTimeout(function () { appState.revPressed = false; renderApp(); }, 200);
        } else if (ctrl === 'jog' && appState.powerOn && !appState.overloadTripped) {
            appState.jogPressed = true;
            appState.jogReleasing = false;
            appState.lastSimTrigger = 'JOG';
            renderApp();
            setTimeout(function () {
                appState.jogPressed = false;
                appState.jogReleasing = true;
                renderApp();
                setTimeout(function () {
                    appState.jogReleasing = false;
                    renderApp();
                }, 60);
            }, 550);
        } else if (ctrl === 'stop' && appState.powerOn) {
            appState.stopPressed = true;
            appState.lastSimTrigger = 'STOP';
            renderApp();
            setTimeout(function () { appState.stopPressed = false; renderApp(); }, 200);
        } else if (ctrl === 'stop2' && appState.powerOn) {
            appState.stop2Pressed = true;
            appState.lastSimTrigger = 'STOP2';
            renderApp();
            setTimeout(function () { appState.stop2Pressed = false; renderApp(); }, 200);
        }
        return;
    }

    var powerTermEl = target.closest('[data-power-term]');
    if (powerTermEl) {
        handlePowerTerminalClick(powerTermEl.getAttribute('data-power-term'));
        return;
    }

    var termEl = target.closest('[data-term]');
    if (termEl) {
        handleTerminalClick(termEl.getAttribute('data-term'));
        return;
    }

    var powerWireEl = target.closest('[data-select-power-wire]');
    if (powerWireEl) {
        if (isTwoPointMeterActive(lesson)) return;
        var pIdx = Number(powerWireEl.getAttribute('data-select-power-wire'));
        appState.selectedTerminal = null;
        appState.selectedWireIndex = null;
        appState.selectedPowerTerminal = null;
        appState.selectedPowerWireIndex = (appState.selectedPowerWireIndex === pIdx) ? null : pIdx;
        renderApp();
        return;
    }

    var wireEl = target.closest('[data-select-wire]');
    if (wireEl) {
        if (isTwoPointMeterActive(lesson)) return;
        var idx = Number(wireEl.getAttribute('data-select-wire'));
        appState.selectedTerminal = null;
        appState.selectedPowerTerminal = null;
        appState.selectedPowerWireIndex = null;
        appState.selectedWireIndex = (appState.selectedWireIndex === idx) ? null : idx;
        renderApp();
        return;
    }

    if (target.closest('[data-clear-selection]')) {
        if (appState.selectedWireIndex !== null || appState.selectedTerminal !== null ||
            appState.selectedPowerWireIndex !== null || appState.selectedPowerTerminal !== null) {
            appState.selectedWireIndex = null;
            appState.selectedTerminal = null;
            appState.selectedPowerWireIndex = null;
            appState.selectedPowerTerminal = null;
            renderApp();
        }
    }
}

function onDocKeyDown(event) {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    beginUndoTxn();
    var lowerKey = typeof event.key === 'string' ? event.key.toLowerCase() : '';
    if ((event.ctrlKey || event.metaKey) && !event.altKey && appState.view === 'lab' &&
        (lowerKey === 'z' || lowerKey === 'y')) {
        event.preventDefault();
        var changed = (lowerKey === 'y' || event.shiftKey) ? redoWiring() : undoWiring();
        if (changed) renderApp();
        return;
    }
    if (event.key === 'Escape') {
        if (appState.guideLessonId) {
            appState.guideLessonId = null;
            renderApp();
            return;
        }
        var curLessonEsc = currentLesson();
        var diagModeEsc = getDiagramViewMode(curLessonEsc);
        if (diagModeEsc !== 'replace' && isTwoPointMeterActive(curLessonEsc) &&
            (appState.meterRedTerm || appState.meterBlackTerm)) {
            appState.meterRedTerm = null;
            appState.meterBlackTerm = null;
            appState.meterNotice = null;
            renderApp();
            return;
        }
        var hasSelection = appState.selectedWireIndex !== null || appState.selectedTerminal !== null ||
            appState.selectedPowerWireIndex !== null || appState.selectedPowerTerminal !== null;
        if (getDiagramViewMode() === 'split' && hasSelection) {
            appState.selectedWireIndex = null;
            appState.selectedTerminal = null;
            appState.selectedPowerWireIndex = null;
            appState.selectedPowerTerminal = null;
            renderApp();
            return;
        }
        if (appState.showDiagram) {
            appState.showDiagram = false;
            renderApp();
            return;
        }
        if (hasSelection) {
            appState.selectedWireIndex = null;
            appState.selectedTerminal = null;
            appState.selectedPowerWireIndex = null;
            appState.selectedPowerTerminal = null;
            renderApp();
        }
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && appState.selectedPowerWireIndex !== null) {
        event.preventDefault();
        deleteSelectedPowerWire();
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && appState.selectedWireIndex !== null) {
        event.preventDefault();
        deleteSelectedWire();
    }
}

function onDocInput(event) {
    var target = event.target;
    if (target && target.getAttribute('data-home-search') !== null) {
        appState.homeSearchQuery = String(target.value || '');
        var curPos = target.selectionStart;
        renderApp();
        if (typeof document !== 'undefined') {
            var nextInput = document.getElementById('homeSearchInput');
            if (nextInput) {
                nextInput.focus();
                if (typeof curPos === 'number') {
                    try { nextInput.setSelectionRange(curPos, curPos); } catch (err) {}
                }
            }
        }
        return;
    }
    if (target && target.getAttribute('data-timer-slider') !== null) {
        appState.presetSeconds = Number(target.value) || 5;
        renderApp();
    }
}

function clearDragOverHighlights() {
    if (typeof document === 'undefined') return;
    var highlighted = document.querySelectorAll('.wb-slot-empty.is-drag-over');
    for (var i = 0; i < highlighted.length; i++) {
        highlighted[i].classList.remove('is-drag-over');
    }
}

function onDocDragStart(event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var chip = target.closest('[data-place-comp]');
    if (!chip || appState.powerOn || appState.labMode !== 'assembly') return;
    var compId = chip.getAttribute('data-place-comp');
    if (!compId) return;
    appState.draggingCompId = compId;
    if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'copyMove';
        event.dataTransfer.setData('text/plain', compId);
    }
}

function onDocDragOver(event) {
    if (appState.labMode !== 'assembly' || appState.powerOn || !appState.draggingCompId) return;
    var target = event.target;
    if (!target || !target.closest) return;
    var slot = target.closest('[data-drop-slot]');
    var board = target.closest('.workbench-svg');
    if (!slot && !board) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    clearDragOverHighlights();
    if (slot) {
        slot.classList.add('is-drag-over');
    } else if (typeof document !== 'undefined') {
        var matchingSlot = document.querySelector('[data-drop-slot="' + appState.draggingCompId + '"]');
        if (matchingSlot) matchingSlot.classList.add('is-drag-over');
    }
}

function onDocDrop(event) {
    if (appState.labMode !== 'assembly' || appState.powerOn) return;
    var target = event.target;
    if (!target || !target.closest) return;
    var slot = target.closest('[data-drop-slot]');
    var board = target.closest('.workbench-svg');
    if (!slot && !board) return;
    event.preventDefault();
    var compId = appState.draggingCompId;
    if (!compId && event.dataTransfer) {
        compId = event.dataTransfer.getData('text/plain');
    }
    clearDragOverHighlights();
    appState.draggingCompId = null;
    if (compId && placeComponent(compId)) {
        renderApp();
    }
}

function onDocDragEnd() {
    clearDragOverHighlights();
    appState.draggingCompId = null;
}

function onWindowStorage(event) {
    if (!event || event.key !== STORAGE_KEY || !event.newValue) return;
    appState.wiringNotice = {
        type: 'warn',
        text: 'พบการแก้ไขข้อมูลจากแท็บอื่นของเบราว์เซอร์ — แนะนำให้รีเฟรชหน้านี้ก่อนบันทึกต่อเพื่อป้องกันข้อมูลทับกัน'
    };
    renderApp();
}

if (typeof document !== 'undefined') {
    loadPersistedState();
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onDocKeyDown);
    document.addEventListener('input', onDocInput);
    document.addEventListener('change', onDocChange);
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('storage', onWindowStorage);
    }
    bindSplitMediaListener();
    document.addEventListener('dragstart', onDocDragStart);
    document.addEventListener('dragover', onDocDragOver);
    document.addEventListener('drop', onDocDrop);
    document.addEventListener('dragend', onDocDragEnd);
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', renderApp);
    } else {
        renderApp();
    }
}

// <<< src/ui/app.js <<<
