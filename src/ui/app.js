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
