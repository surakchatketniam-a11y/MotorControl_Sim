// ==============================================================
// MotorControl_Sim - UI: Interactive Desktop Wiring Lab App
// ==============================================================

var STORAGE_KEY = 'motor_control_sim_state_v1';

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
        if (data.passedLessons && typeof data.passedLessons === 'object') {
            var nextPassed = {};
            for (var i = 0; i < LESSONS.length; i++) {
                var lid = LESSONS[i].id;
                if (data.passedLessons[lid]) nextPassed[lid] = true;
            }
            appState.passedLessons = nextPassed;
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
    passedLessons: {},
    wireColor: 'live', // 'live' | 'neutral'
    cabinetLayer: 'all', // 'all' | 'power' | 'control'
    selectedTerminal: null,
    selectedWireIndex: null,
    selectedPowerTerminal: null,
    selectedPowerWireIndex: null,
    draggingCompId: null,
    showDiagram: false,
    faultIndexByLesson: {},
    faultRepaired: false,
    selectedDiagnosisId: null,
    diagnosisResult: null,
    probedTerminal: null,
    powerOn: false, // แนะนำให้ปิดไฟก่อนต่อสาย แล้วค่อยเปิดเบรกเกอร์ทดสอบ
    startPressed: false,
    start2Pressed: false,
    revPressed: false,
    jogPressed: false,
    jogReleasing: false,
    stopPressed: false,
    stop2Pressed: false,
    overloadTripped: false,
    selectorMode: 'OFF', // 'MAN' | 'OFF' | 'AUTO'
    tankLow: false,      // s1 (Float_SW -> R2)
    flowActive: false,   // s0 (Flow_SW -> R1)
    presetSeconds: 5,
    elapsedSeconds: 0,
    t1TimedOut: false,
    coils: {},
    hintStep: 0,
    gradeResult: null,
    lastTick: null,
    rafId: null
};

function currentLesson() {
    return getLessonById(appState.lessonId);
}

function currentWires() {
    if (appState.labMode === 'troubleshoot') {
        return currentLesson().solutionWires || [];
    }
    return appState.wiresByLesson[appState.lessonId] || [];
}

function setCurrentWires(nextWires) {
    appState.wiresByLesson[appState.lessonId] = nextWires;
}

function currentPowerWires() {
    if (appState.labMode === 'troubleshoot') {
        return getPowerSchemaForLesson(currentLesson()).solutionPowerWires || [];
    }
    return appState.powerWiresByLesson[appState.lessonId] || [];
}

function setCurrentPowerWires(nextPowerWires) {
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
    stopTimerLoop();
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
    appState.powerOn = false;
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
    appState.selectedTerminal = null;
    appState.selectedWireIndex = null;
    appState.coils = {};
    appState.elapsedSeconds = 0;
    appState.t1TimedOut = false;
    appState.gradeResult = null;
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

function evaluateNow() {
    var lesson = currentLesson();
    var placedArg = appState.labMode === 'assembly' ? currentPlacedIds(lesson) : null;
    var activeFault = currentActiveFault(lesson);
    var sim = solveCircuit(lesson, currentWires(), {
        powerOn: appState.powerOn,
        startPressed: appState.startPressed,
        start2Pressed: appState.start2Pressed,
        revPressed: appState.revPressed,
        jogPressed: appState.jogPressed,
        jogReleasing: appState.jogReleasing,
        stopPressed: appState.stopPressed,
        stop2Pressed: appState.stop2Pressed,
        overloadTripped: appState.overloadTripped,
        selectorMode: appState.selectorMode,
        tankLow: appState.tankLow,
        flowActive: appState.flowActive,
        t1TimedOut: appState.t1TimedOut
    }, appState.coils, placedArg, activeFault);

    appState.coils = sim.coils;

    // จัดการ Timer T1 สำหรับ Star-Delta
    if (lesson.hasTimer && sim.powerOn && !sim.shortCircuit && sim.coils.T1) {
        startTimerLoop();
    } else {
        stopTimerLoop();
        if (!sim.coils.T1) {
            appState.elapsedSeconds = 0;
            appState.t1TimedOut = false;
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
    if (!appState.powerOn || !appState.coils.T1) {
        stopTimerLoop();
        return;
    }
    var dt = (now - (appState.lastTick || now)) / 1000;
    appState.lastTick = now;

    if (!appState.t1TimedOut) {
        appState.elapsedSeconds = Math.min(appState.presetSeconds, appState.elapsedSeconds + dt);
        if (appState.elapsedSeconds >= appState.presetSeconds) {
            appState.t1TimedOut = true;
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
    if (sim.powerOn) {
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
        } else if (sim.motorMode === 'SEQ_M1') {
            stateAttr = 'STAR';
            text = 'มอเตอร์ตัวที่ 1 (M1) กำลังเดิน — Timer T1 กำลังนับถอยหลังเตรียมสตาร์ท M2';
        } else if (sim.motorMode === 'SEQ_BOTH') {
            stateAttr = 'RUN';
            text = 'มอเตอร์ M1 + M2 ทำงานเรียงลำดับครบทั้ง 2 ตัวแล้ว';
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

function renderDiagramToggleBtn() {
    var active = Boolean(appState.showDiagram);
    return '<button type="button" class="diagram-toggle-btn' + (active ? ' is-active' : '') + '" data-toggle-diagram="1" aria-pressed="' + active + '">' +
        (active ? '← กลับไปหน้าปฏิบัติการ' : 'ดูแบบวงจร (Single Line)') +
    '</button>';
}

function renderSingleLineViewHtml(lesson) {
    var backLabel = (appState.labMode === 'assembly' && !isRequisitionApproved(lesson))
        ? '← กลับไปห้องเครื่องมือ (เลือกใส่ตะกร้า)'
        : '← กลับไปแผงฝึกต่อสาย';
    return '<div class="sld-view-shell" role="region" aria-label="แบบวงจร Single Line Diagram">' +
        '<div class="sld-view-bar">' +
            '<div>' +
                '<strong>แบบวงจร Single-Line (Power 3~) และวงจรควบคุม (Control 220VAC)</strong>' +
                '<p>ใช้วิเคราะห์ชนิดและจำนวนอุปกรณ์ทั้งหมดในวงจร (เช่น คอยล์ K, ไทเมอร์ T1, รีเลย์ R, ปุ่มกด, โอเวอร์โหลด และหลอดไฟสัญญาณ) ก่อนไปเบิกจากห้องเครื่องมือ</p>' +
            '</div>' +
            '<button type="button" class="primary-btn" data-toggle-diagram="1">' + escapeHtml(backLabel) + '</button>' +
        '</div>' +
        '<div class="svg-wrap">' + renderSingleLineDiagramSvg(lesson) + '</div>' +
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
    var probeHtml = probeInfo
        ? '<div class="ts-probe-readout state-' + escapeHtml(probeInfo.state.toLowerCase()) + '">' +
            '<span class="ts-probe-pin mono">จุดวัด: ' + escapeHtml(formatTerminalName(lesson, probeInfo.termId)) + '</span>' +
            '<strong class="ts-probe-val mono">' + escapeHtml(probeInfo.voltage) + '</strong>' +
            '<span class="ts-probe-desc">' + escapeHtml(probeInfo.detail) + '</span>' +
          '</div>'
        : '<div class="ts-probe-readout state-idle">' +
            '<span class="ts-probe-desc">โหมดวัดไฟ (Voltage Probe): เปิดเบรกเกอร์ 220V แล้วคลิกที่ขั้วต่อใดๆ บนแผง/ตู้ เพื่อวัดแรงดันไล่หาจุดเสีย</span>' +
          '</div>';

    var optionsHtml = list.map(function (item) {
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
            '<button type="button" class="mini-btn" data-action="autowire-power">เฉลยสายกำลัง 3~</button>' +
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
        var isDoor = c.kind === 'lamp' || c.kind === 'stop' || c.kind === 'start' || c.kind === 'reverse' || c.kind === 'jog' || c.kind === 'selector';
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
                        '<button type="button" class="mini-btn" data-action="teacher-requisition">เฉลยใบเบิก (สำหรับครู)</button>' +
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

function renderHomeHtml() {
    var categories = getLessonCategories();
    var passedCount = LESSONS.filter(function (l) { return Boolean(appState.passedLessons[l.id]); }).length;
    var progressPct = LESSONS.length > 0 ? Math.round((passedCount / LESSONS.length) * 100) : 0;
    var visibleLessons = LESSONS.filter(function (l) {
        return appState.categoryFilter === 'ALL' || l.category === appState.categoryFilter;
    });
    var activeLesson = currentLesson();

    var categoryPills = '<button type="button" class="cat-pill" data-cat-filter="ALL" aria-pressed="' + (appState.categoryFilter === 'ALL') + '">ทั้งหมด (' + LESSONS.length + ')</button>' +
        categories.map(function (cat) {
            var count = LESSONS.filter(function (l) { return l.category === cat; }).length;
            return '<button type="button" class="cat-pill" data-cat-filter="' + escapeHtml(cat) + '" aria-pressed="' + (appState.categoryFilter === cat) + '">' +
                escapeHtml(cat) + ' (' + count + ')</button>';
        }).join('');

    var cardsHtml = visibleLessons.map(function (l) {
        var passed = Boolean(appState.passedLessons[l.id]);
        var wireCount = (appState.wiresByLesson[l.id] || []).length;
        var targetCount = (l.solutionWires || []).length;
        var diffCls = l.difficulty === 'ขั้นสูง' ? 'diff-hard' : (l.difficulty === 'กลาง' ? 'diff-mid' : 'diff-easy');
        var statusBadge = passed
            ? '<span class="home-status is-pass">✓ ผ่านการตรวจแล้ว</span>'
            : (wireCount > 0
                ? '<span class="home-status is-wip">กำลังต่อสาย (' + wireCount + ' เส้น)</span>'
                : '<span class="home-status">พร้อมฝึกปฏิบัติ</span>');

        var howText = l.howItWorks || l.description || '';
        var realUseText = l.realWorldUse || '';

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
                    '<span class="home-info-label">หลักการทำงานของวงจร</span>' +
                    '<p class="home-info-text">' + escapeHtml(howText) + '</p>' +
                '</div>' +
                (realUseText
                    ? '<div class="home-info-block is-use">' +
                        '<span class="home-info-label">การนำไปปฏิบัติงานจริง</span>' +
                        '<p class="home-info-text">' + escapeHtml(realUseText) + '</p>' +
                      '</div>'
                    : '') +
            '</div>' +
            '<div class="home-card-foot">' +
                '<span class="home-meta mono">รองรับ: แผงมาตรฐาน · ตู้จริง 2 ฝั่ง · ห้องเครื่องมือ · ซ่อมบำรุง</span>' +
                '<button type="button" class="primary-btn home-enter-btn" data-open-lesson="' + escapeHtml(l.id) + '">' +
                    (wireCount > 0 ? 'กลับไปต่อสายต่อ →' : 'เข้าห้องปฏิบัติการ →') +
                '</button>' +
            '</div>' +
        '</article>';
    }).join('');

    return '<header class="top-bar home-top-bar">' +
            '<div class="top-bar-inner">' +
                '<div>' +
                    '<span class="lab-eyebrow">3-PHASE MOTOR CONTROL WIRING LAB</span>' +
                    '<h1>ห้องปฏิบัติการฝึกต่อสายวงจรควบคุมมอเตอร์ไฟฟ้า</h1>' +
                    '<p class="subtitle">เลือกใบงานบทเรียนเพื่อเข้าสู่แผงฝึกต่อสายจำลอง 220VAC พร้อมระบบไล่สายไฟ ตรวจลัดวงจร และตรวจให้คะแนนอัตโนมัติ</p>' +
                '</div>' +
                '<div class="home-hero-actions">' +
                    renderThemeToggleBtn() +
                    '<div class="home-progress-card">' +
                        '<div class="home-progress-head"><span>ความก้าวหน้าการฝึก</span><strong class="mono">' + passedCount + ' / ' + LESSONS.length + ' บทเรียน (' + progressPct + '%)</strong></div>' +
                        '<progress class="timer-progress" max="100" value="' + progressPct + '"></progress>' +
                    '</div>' +
                    '<button type="button" class="primary-btn" data-open-lesson="' + escapeHtml(activeLesson.id) + '">เข้าบทเรียนล่าสุด (' + escapeHtml(activeLesson.shortTitle) + ') →</button>' +
                '</div>' +
            '</div>' +
        '</header>' +
        '<main class="home-layout">' +
            '<section class="home-catalog-head">' +
                '<div>' +
                    '<h2>รายการบทเรียนและใบงานฝึกปฏิบัติ (' + visibleLessons.length + ' บทเรียน)</h2>' +
                    '<p class="subtitle">เรียงตามลำดับทักษะตั้งแต่พื้นฐานสตาร์ททางตรง (DOL) ไปจนถึงระบบควบคุมปั๊มน้ำอัตโนมัติ</p>' +
                '</div>' +
                '<div class="cat-filter-row" role="group" aria-label="กรองหมวดหมู่บทเรียน">' + categoryPills + '</div>' +
            '</section>' +
            '<section class="home-grid" aria-label="รายการบทเรียน">' + cardsHtml + '</section>' +
            '<section class="home-guide-strip">' +
                '<div class="guide-step"><strong>1. ต่อสายและไล่สายง่าย</strong><span>คลิกขั้วต้นทาง → ขั้วปลายทางเพื่อเดินสาย หรือคลิกที่เส้นสายไฟเพื่อไฮไลต์ไล่ดูต้นทาง–ปลายทาง</span></div>' +
                '<div class="guide-step"><strong>2. จำลองไฟจริง 220VAC &amp; 24VAC</strong><span>เปิดเบรกเกอร์เพื่อกดปุ่ม START/STOP, บิดสวิตช์ MAN/AUTO, จำลองลูกลอย/Flow Switch และโอเวอร์โหลด</span></div>' +
                '<div class="guide-step"><strong>3. ตรวจงานอัตโนมัติทันที</strong><span>ระบบจำลองกราฟวงจรตรวจทุกสภาวะการทำงานจริง ไม่บังคับลำดับการลากสาย ขอให้วงจรทำงานถูกต้องปลอดภัย</span></div>' +
            '</section>' +
        '</main>';
}

function renderLabHtml() {
    var lesson = currentLesson();
    var wires = currentWires();
    var sim = evaluateNow();
    var controls = lesson.controls || {};

    var categories = getLessonCategories();
    var passedCount = LESSONS.filter(function (l) { return Boolean(appState.passedLessons[l.id]); }).length;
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
        var passed = Boolean(appState.passedLessons[l.id]);
        return '<button type="button" class="lesson-tab' + (passed ? ' is-passed' : '') + '" data-lesson="' + escapeHtml(l.id) + '" aria-pressed="' + (l.id === lesson.id) + '">' +
            '<span class="lesson-num">' + escapeHtml(l.number || '') + '</span>' +
            '<span class="lesson-name">' + escapeHtml(l.shortTitle) + '</span>' +
            (passed ? '<span class="lesson-pass-mark" title="ผ่านแล้ว">✓</span>' : '<span class="lesson-diff">' + escapeHtml(l.difficulty || '') + '</span>') +
            '</button>';
    }).join('');

    var hintText = appState.hintStep > 0
        ? lesson.hints[Math.min(appState.hintStep - 1, lesson.hints.length - 1)]
        : 'คลิกขั้วต่อสายต้นทาง 1 ครั้ง แล้วคลิกขั้วปลายทางเพื่อเดินสายไฟ · ต่อเสร็จแล้วกด "เปิดเบรกเกอร์ (220V)" เพื่อทดสอบ หรือกด "ตรวจวงจรอัตโนมัติ"';

    var selectorHtml = controls.selector
        ? '<div class="sub-box selector-box">' +
            '<div class="sub-box-head"><span>สวิตช์เลือกโหมด SE (I-II-III)</span><span class="mono">' + escapeHtml(appState.selectorMode) + '</span></div>' +
            '<div class="selector-row">' +
                ['MAN', 'OFF', 'AUTO'].map(function (m) {
                    return '<button type="button" class="sel-btn" data-selector="' + m + '" aria-pressed="' + (appState.selectorMode === m) + '">' + m + '</button>';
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
        : '';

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
                : ''));

    var gradeHtml = '';
    if (appState.gradeResult) {
        var g = appState.gradeResult;
        gradeHtml = '<section class="grade-box ' + (g.allPassed ? 'is-pass' : 'is-fail') + '">' +
            '<h3>' + (g.allPassed ? 'ผ่านครบทุกเงื่อนไข! วงจรทำงานถูกต้องปลอดภัย' : 'ผลการตรวจวงจร (ยังมีจุดที่ต้องแก้ไข)') + '</h3>' +
            '<ul class="grade-list">' + g.checks.map(function (c) {
                return '<li class="' + (c.pass ? 'pass' : 'fail') + '"><strong>' + (c.pass ? '[ผ่าน] ' : '[แก้] ') + escapeHtml(c.label) + '</strong><span>' + escapeHtml(c.detail) + '</span></li>';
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

    var wireInspectorHtml = renderWireInspector(lesson, wires, sim);
    var isToolRoomPhase = appState.labMode === 'assembly' && !isRequisitionApproved(lesson);
    var boardBodyHtml = '';
    if (appState.showDiagram) {
        boardBodyHtml = renderSingleLineViewHtml(lesson);
    } else if (isToolRoomPhase) {
        boardBodyHtml = renderToolRoomHtml(lesson);
    } else {
        var approvedBarHtml = appState.labMode === 'assembly' ? renderApprovedRequisitionBar(lesson) : '';
        var troubleshootHtml = renderTroubleshootPanel(lesson, sim);
        var powerWires = currentPowerWires();
        var powerSim = solvePowerCircuit(lesson, powerWires, sim.coils || {}, sim.powerOn);
        var cabinetBarHtml = renderCabinetLayerBar(lesson, powerWires);
        var powerInspectorHtml = appState.boardStyle === 'cabinet' ? renderPowerWireInspector(powerWires, powerSim) : '';
        var svgUi = Object.assign({}, appState, {
            selectedTerminal: appState.labMode === 'troubleshoot' ? appState.probedTerminal : appState.selectedTerminal,
            placedComponentIds: currentPlacedIds(lesson),
            powerWires: powerWires,
            powerSim: powerSim
        });
        var svgHtml = appState.boardStyle === 'cabinet'
            ? renderCabinetSvg(lesson, wires, sim, svgUi)
            : renderWorkbenchSvg(lesson, wires, sim, svgUi);
        boardBodyHtml = approvedBarHtml + troubleshootHtml + cabinetBarHtml + powerInspectorHtml + wireInspectorHtml + '<div class="svg-wrap">' + svgHtml + '</div>';
    }

    return '<header class="top-bar">' +
            '<div class="top-bar-inner">' +
                '<div class="lab-title-row">' +
                    '<button type="button" class="back-home-btn" data-go-home="1">← หน้าโฮมเลือกบทเรียน</button>' +
                    '<div><h1>บทที่ ' + escapeHtml(lesson.number || '') + ': ' + escapeHtml(lesson.title) + '</h1>' +
                    '<p class="subtitle">' + escapeHtml(lesson.description) + '</p></div>' +
                '</div>' +
                '<div class="lab-header-right">' +
                    renderBanner(sim) +
                    renderThemeToggleBtn() +
                '</div>' +
            '</div>' +
            '<div class="catalog-bar">' +
                '<div class="cat-filter-row" role="group" aria-label="หมวดหมู่บทเรียน">' + categoryPills + '</div>' +
                '<div class="progress-pill">ความก้าวหน้า: <strong class="mono">' + passedCount + ' / ' + LESSONS.length + '</strong> บทเรียน</div>' +
            '</div>' +
            '<nav class="lesson-nav" aria-label="เลือกบทเรียน">' + lessonTabs + '</nav>' +
        '</header>' +
        '<main class="lab-layout">' +
            '<aside class="side-panel">' +
                '<section class="card">' +
                    '<h2>1. แหล่งจ่ายและแผงควบคุม</h2>' +
                    '<button type="button" class="breaker-btn ' + (appState.powerOn ? 'is-on' : 'is-off') + '" data-toggle-power="1" aria-pressed="' + appState.powerOn + '">' +
                        (appState.powerOn ? 'เบรกเกอร์เปิด: จ่ายไฟ 220VAC (กดเพื่อปิดไฟ)' : 'เบรกเกอร์ปิด: ปลอดภัยสำหรับต่อสาย (กดเพื่อเปิดไฟทดสอบ)') +
                    '</button>' +
                    pilotStripHtml +
                    selectorHtml +
                    '<div class="ctrl-grid">' +
                        '<button type="button" class="ctrl-btn btn-start" data-ctrl="start"' + (!appState.powerOn || appState.overloadTripped ? ' disabled' : '') + '>' +
                            (lesson.hasReverse ? 'FWD (S2)' : 'START (S2)') + '<span class="ctrl-sub">NO เดินเครื่อง</span></button>' +
                        revBtn +
                        '<button type="button" class="ctrl-btn btn-stop" data-ctrl="stop"' + (!appState.powerOn ? ' disabled' : '') + '>STOP (S1)<span class="ctrl-sub">NC หยุดเครื่อง</span></button>' +
                        '<button type="button" class="ctrl-btn btn-ol ' + (appState.overloadTripped ? 'is-trip' : '') + '" data-ctrl="overload">' +
                            (appState.overloadTripped ? 'RESET F2' : 'OVERLOAD F2') + '<span class="ctrl-sub">' + (appState.overloadTripped ? 'ทริป! กดรีเซ็ต' : 'ปกติ 95-96') + '</span></button>' +
                    '</div>' +
                    sensorsHtml +
                    timerHtml +
                '</section>' +
                '<section class="card">' +
                    '<h2>2. เครื่องมือเดินสาย (' + wires.length + ' เส้น · บันทึกอัตโนมัติ)</h2>' +
                    '<div class="auto-color-note">' +
                        '<span class="leg-item"><span class="swatch sw-cable-live"></span>สายไฟ (L) เปลี่ยนสีอัตโนมัติ</span>' +
                        '<span class="leg-item"><span class="swatch sw-cable-neutral"></span>สายนิวทรัล (N / A2 / X2)</span>' +
                    '</div>' +
                    '<div class="action-stack">' +
                        '<button type="button" class="primary-btn" data-action="grade">ตรวจวงจรอัตโนมัติ (Grade)</button>' +
                        '<button type="button" class="tool-btn" data-action="hint">ขอคำใบ้ทีละขั้น (' + appState.hintStep + '/' + lesson.hints.length + ')</button>' +
                        '<button type="button" class="tool-btn" data-action="autowire">เฉลยสายทั้งหมด (Auto-Wire)</button>' +
                        '<button type="button" class="tool-btn danger-outline" data-action="clear">ล้างสายทั้งหมด</button>' +
                    '</div>' +
                    '<div class="hint-box"><strong>คำแนะนำครูช่างไฟฟ้า:</strong><p>' + escapeHtml(hintText) + '</p></div>' +
                    gradeHtml +
                '</section>' +
            '</aside>' +
            '<section class="board-panel">' +
                '<div class="card">' +
                    '<div class="board-head">' +
                        '<div class="board-head-left">' +
                            '<h2>' + (appState.showDiagram
                                ? 'แบบวงจร Single Line & Control Diagram'
                                : (isToolRoomPhase
                                    ? 'ห้องเครื่องมือเบิกอุปกรณ์ (เลือกสินค้าใส่ตะกร้าตามแบบวงจร)'
                                    : ('แผงฝึกต่อสาย (คลิกขั้วต้นทาง → ขั้วปลายทาง' + (appState.selectedTerminal ? ' · กำลังลอกจากขั้ว ' + escapeHtml(appState.selectedTerminal) : '') + ')'))) +
                            '</h2>' +
                            renderModeSwitcher() +
                            (appState.showDiagram || isToolRoomPhase ? '' : renderBoardStyleSwitcher()) +
                            renderDiagramToggleBtn() +
                        '</div>' +
                        (appState.showDiagram || isToolRoomPhase ? '' :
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
    return '<div class="app-theme-shell" data-theme="' + escapeHtml(appState.theme) + '">' + inner + '</div>';
}

function renderApp() {
    if (typeof document === 'undefined') return;
    if (document.documentElement) {
        document.documentElement.setAttribute('data-theme', appState.theme);
    }
    savePersistedState();
    var root = document.getElementById('appRoot');
    if (root) root.innerHTML = renderAppHtml();
}

function handleTerminalClick(termId) {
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
    }
    appState.selectedTerminal = null;
    renderApp();
}

function handlePowerTerminalClick(termId) {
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
    appState.selectedTerminal = null;
    appState.selectedWireIndex = null;
    appState.powerOn = false;
    appState.overloadTripped = false;
    appState.selectorMode = 'OFF';
    appState.tankLow = false;
    appState.flowActive = false;
    appState.coils = {};
    appState.elapsedSeconds = 0;
    appState.t1TimedOut = false;
    appState.hintStep = 0;
    appState.gradeResult = null;
    appState.requisitionFeedback = null;
    appState.faultRepaired = false;
    appState.selectedDiagnosisId = null;
    appState.diagnosisResult = null;
    appState.probedTerminal = null;
    stopTimerLoop();
}

function onDocClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;

    if (target.closest('[data-toggle-theme]')) {
        appState.theme = appState.theme === 'light' ? 'dark' : 'light';
        renderApp();
        return;
    }

    if (target.closest('[data-toggle-diagram]')) {
        appState.showDiagram = !appState.showDiagram;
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
        stopTimerLoop();
        renderApp();
        return;
    }

    var openBtn = target.closest('[data-open-lesson]');
    if (openBtn) {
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
        renderApp();
        return;
    }

    var sensorBtn = target.closest('[data-sensor]');
    if (sensorBtn) {
        var key = sensorBtn.getAttribute('data-sensor');
        if (key === 'tankLow') appState.tankLow = !appState.tankLow;
        else if (key === 'flowActive') appState.flowActive = !appState.flowActive;
        renderApp();
        return;
    }

    if (target.closest('[data-toggle-power]')) {
        appState.powerOn = !appState.powerOn;
        appState.selectedTerminal = null;
        if (!appState.powerOn) {
            appState.coils = {};
            appState.elapsedSeconds = 0;
            appState.t1TimedOut = false;
            stopTimerLoop();
        }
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
        if (act === 'clear') {
            setCurrentWires([]);
            setCurrentPowerWires([]);
            appState.selectedTerminal = null;
            appState.selectedWireIndex = null;
            appState.selectedPowerTerminal = null;
            appState.selectedPowerWireIndex = null;
            appState.coils = {};
            appState.gradeResult = null;
        } else if (act === 'autowire') {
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
            appState.hintStep = (appState.hintStep % lesson.hints.length) + 1;
        } else if (act === 'grade') {
            appState.gradeResult = gradeWiring(lesson, currentWires(), {
                mode: appState.labMode,
                requisitionApproved: isRequisitionApproved(lesson),
                placedComponentIds: currentPlacedIds(lesson),
                boardStyle: appState.boardStyle,
                powerWires: currentPowerWires()
            });
            if (appState.gradeResult.allPassed) {
                appState.passedLessons[lesson.id] = true;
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
            renderApp();
        } else if (ctrl === 'start' && appState.powerOn && !appState.overloadTripped) {
            appState.startPressed = true;
            renderApp();
            setTimeout(function () { appState.startPressed = false; renderApp(); }, 200);
        } else if (ctrl === 'start2' && appState.powerOn && !appState.overloadTripped) {
            appState.start2Pressed = true;
            renderApp();
            setTimeout(function () { appState.start2Pressed = false; renderApp(); }, 200);
        } else if (ctrl === 'rev' && appState.powerOn && !appState.overloadTripped) {
            appState.revPressed = true;
            renderApp();
            setTimeout(function () { appState.revPressed = false; renderApp(); }, 200);
        } else if (ctrl === 'jog' && appState.powerOn && !appState.overloadTripped) {
            appState.jogPressed = true;
            appState.jogReleasing = false;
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
            renderApp();
            setTimeout(function () { appState.stopPressed = false; renderApp(); }, 200);
        } else if (ctrl === 'stop2' && appState.powerOn) {
            appState.stop2Pressed = true;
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
    if (event.key === 'Escape') {
        if (appState.showDiagram) {
            appState.showDiagram = false;
            renderApp();
            return;
        }
        if (appState.selectedWireIndex !== null || appState.selectedTerminal !== null ||
            appState.selectedPowerWireIndex !== null || appState.selectedPowerTerminal !== null) {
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

if (typeof document !== 'undefined') {
    loadPersistedState();
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onDocKeyDown);
    document.addEventListener('input', onDocInput);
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
