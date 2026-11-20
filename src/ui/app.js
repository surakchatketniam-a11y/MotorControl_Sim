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
        lessonId: appState.lessonId,
        categoryFilter: appState.categoryFilter,
        wiresByLesson: appState.wiresByLesson,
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
    lessonId: LESSONS[0].id,
    categoryFilter: 'ALL',
    wiresByLesson: createEmptyWiresMap(),
    passedLessons: {},
    wireColor: 'live', // 'live' | 'neutral'
    selectedTerminal: null,
    selectedWireIndex: null,
    powerOn: false, // แนะนำให้ปิดไฟก่อนต่อสาย แล้วค่อยเปิดเบรกเกอร์ทดสอบ
    startPressed: false,
    revPressed: false,
    stopPressed: false,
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
    return appState.wiresByLesson[appState.lessonId] || [];
}

function setCurrentWires(nextWires) {
    appState.wiresByLesson[appState.lessonId] = nextWires;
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
    var sim = solveCircuit(lesson, currentWires(), {
        powerOn: appState.powerOn,
        startPressed: appState.startPressed,
        revPressed: appState.revPressed,
        stopPressed: appState.stopPressed,
        overloadTripped: appState.overloadTripped,
        selectorMode: appState.selectorMode,
        tankLow: appState.tankLow,
        flowActive: appState.flowActive,
        t1TimedOut: appState.t1TimedOut
    }, appState.coils);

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
    if (readout) readout.textContent = appState.elapsedSeconds.toFixed(1) + ' / ' + appState.presetSeconds.toFixed(1) + ' s';
    if (bar) bar.setAttribute('value', String(Math.round((appState.elapsedSeconds / appState.presetSeconds) * 100)));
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

        var compChips = (l.components || []).map(function (c) {
            return '<span class="comp-chip">' + escapeHtml(c.label) + '</span>';
        }).join('');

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
            '<p class="home-card-desc">' + escapeHtml(l.description) + '</p>' +
            '<div class="home-comp-list" aria-label="อุปกรณ์ในบทเรียน">' + compChips + '</div>' +
            '<div class="home-card-foot">' +
                '<span class="home-meta mono">จุดต่อสายมาตรฐาน ~' + targetCount + ' เส้น · ' + (l.hints || []).length + ' ขั้นตอน</span>' +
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
        : '';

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
    var svgHtml = renderWorkbenchSvg(lesson, wires, sim, appState);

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
                        '<h2>แผงฝึกต่อสาย (คลิกขั้วต้นทาง → ขั้วปลายทาง' + (appState.selectedTerminal ? ' · กำลังลอกจากขั้ว ' + escapeHtml(appState.selectedTerminal) : '') + ')</h2>' +
                        '<div class="legend">' +
                            '<span class="leg-item"><span class="swatch sw-live"></span>ไฟวิ่ง (Live 220V)</span>' +
                            '<span class="leg-item"><span class="swatch sw-neutral"></span>สายนิวทรัล (N แสดงตลอด)</span>' +
                            '<span class="leg-item"><span class="swatch sw-dead"></span>' +
                                (appState.powerOn ? 'ซ่อนสายที่ไม่มีไฟวิ่ง (ปิดเบรกเกอร์เพื่อดูทุกเส้น)' : 'โหมดต่อสาย (แสดงสายครบทุกเส้น)') +
                            '</span>' +
                        '</div>' +
                    '</div>' +
                    wireInspectorHtml +
                    '<div class="svg-wrap">' + svgHtml + '</div>' +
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
    appState.selectedWireIndex = null;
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

function deleteSelectedWire() {
    var idx = appState.selectedWireIndex;
    if (typeof idx !== 'number') return;
    var next = currentWires().filter(function (_, i) { return i !== idx; });
    setCurrentWires(next);
    appState.selectedWireIndex = null;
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
            appState.selectedTerminal = null;
            appState.selectedWireIndex = null;
            appState.coils = {};
            appState.gradeResult = null;
        } else if (act === 'autowire') {
            setCurrentWires(lesson.solutionWires.map(function (w) { return Object.assign({}, w); }));
            appState.selectedTerminal = null;
            appState.selectedWireIndex = null;
            appState.gradeResult = null;
        } else if (act === 'hint') {
            appState.hintStep = (appState.hintStep % lesson.hints.length) + 1;
        } else if (act === 'grade') {
            appState.gradeResult = gradeWiring(lesson, currentWires());
            if (appState.gradeResult.allPassed) {
                appState.passedLessons[lesson.id] = true;
            }
        } else if (act === 'delete-selected-wire') {
            deleteSelectedWire();
            return;
        } else if (act === 'deselect-wire') {
            appState.selectedWireIndex = null;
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
        } else if (ctrl === 'rev' && appState.powerOn && !appState.overloadTripped) {
            appState.revPressed = true;
            renderApp();
            setTimeout(function () { appState.revPressed = false; renderApp(); }, 200);
        } else if (ctrl === 'stop' && appState.powerOn) {
            appState.stopPressed = true;
            renderApp();
            setTimeout(function () { appState.stopPressed = false; renderApp(); }, 200);
        }
        return;
    }

    var termEl = target.closest('[data-term]');
    if (termEl) {
        handleTerminalClick(termEl.getAttribute('data-term'));
        return;
    }

    var wireEl = target.closest('[data-select-wire]');
    if (wireEl) {
        var idx = Number(wireEl.getAttribute('data-select-wire'));
        appState.selectedTerminal = null;
        appState.selectedWireIndex = (appState.selectedWireIndex === idx) ? null : idx;
        renderApp();
        return;
    }

    if (target.closest('[data-clear-selection]')) {
        if (appState.selectedWireIndex !== null || appState.selectedTerminal !== null) {
            appState.selectedWireIndex = null;
            appState.selectedTerminal = null;
            renderApp();
        }
    }
}

function onDocKeyDown(event) {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    if (event.key === 'Escape') {
        if (appState.selectedWireIndex !== null || appState.selectedTerminal !== null) {
            appState.selectedWireIndex = null;
            appState.selectedTerminal = null;
            renderApp();
        }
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

if (typeof document !== 'undefined') {
    loadPersistedState();
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onDocKeyDown);
    document.addEventListener('input', onDocInput);
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', renderApp);
    } else {
        renderApp();
    }
}
