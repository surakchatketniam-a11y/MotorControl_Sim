const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadSim } = require('./load.cjs');

function luminance(hex) {
    const [r, g, b] = hex.slice(1).match(/../g).map((x) => {
        const v = parseInt(x, 16) / 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
    const l1 = luminance(fg);
    const l2 = luminance(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function makeHarness() {
    const root = { innerHTML: '' };
    const saved = {};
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
        matchMedia() {
            return { matches: false, addEventListener() {}, removeEventListener() {} };
        }
    };
    const sim = loadSim({
        document: fakeDocument,
        localStorage: fakeStorage,
        window: fakeWindow,
        setTimeout: () => 1,
        clearTimeout: () => {}
    });
    return { sim, root };
}

test('HC-1: styles/workbench.css มีกฎครบข้อ 1–4 และคอนทราสต์ >= 4.5:1', () => {
    const cssPath = path.join(__dirname, '..', 'styles', 'workbench.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    // ข้อ 1: ธีมมืด ป้ายบนพื้นสว่างใช้ #0f172a
    assert.match(css, /\.app-theme-shell\[data-theme="dark"\]\s+\.cab-term-label:not\(\.is-on-dark\):not\(\.is-traced\)/);
    assert.match(css, /\.app-theme-shell\[data-theme="dark"\]\s+\.cab-power-label:not\(\.is-on-dark\):not\(\.is-tb\)/);
    assert.ok(contrastRatio('#0f172a', '#ffffff') >= 4.5);

    // ข้อ 2: ป้ายบนพื้นเข้ม ทั้งสองธีม
    const onDarkMatch = css.match(/\.cab-term-label\.is-on-dark\s*\{([^}]*)\}/);
    assert.ok(onDarkMatch, 'ต้องพบกฎ .cab-term-label.is-on-dark');
    assert.match(onDarkMatch[1], /fill:\s*#f8fafc/);
    assert.match(onDarkMatch[1], /stroke:\s*#334155/);
    assert.match(onDarkMatch[1], /stroke-width:\s*3px/);
    assert.match(onDarkMatch[1], /stroke-linejoin:\s*round/);
    assert.match(onDarkMatch[1], /paint-order:\s*stroke/);
    assert.ok(contrastRatio('#f8fafc', '#334155') >= 4.5);

    const onDarkTracedMatch = css.match(/\.cabinet-svg\s+\.cab-term-label\.is-on-dark\.is-traced\s*\{([^}]*)\}/);
    assert.ok(onDarkTracedMatch, 'ต้องพบกฎ .cabinet-svg .cab-term-label.is-on-dark.is-traced');
    assert.match(onDarkTracedMatch[1], /fill:\s*#7dd3fc/);
    assert.ok(contrastRatio('#7dd3fc', '#334155') >= 4.5);

    // ข้อ 3: ป้ายบนพื้นสว่างของสายที่เลือก ทั้งสองธีม
    const lightTracedMatch = css.match(/\.cabinet-svg\s+\.cab-term-label\.is-traced:not\(\.is-on-dark\)\s*\{([^}]*)\}/);
    assert.ok(lightTracedMatch, 'ต้องพบกฎ .cabinet-svg .cab-term-label.is-traced:not(.is-on-dark)');
    assert.match(lightTracedMatch[1], /fill:\s*#155e75/);
    assert.match(lightTracedMatch[1], /stroke:\s*#f8fafc/);
    assert.match(lightTracedMatch[1], /stroke-width:\s*2px/);
    assert.match(lightTracedMatch[1], /stroke-linejoin:\s*round/);
    assert.match(lightTracedMatch[1], /paint-order:\s*stroke/);
    assert.ok(contrastRatio('#155e75', '#f8fafc') >= 4.5);

    // ข้อ 4: ข้อความ cab-motor-note ในธีมมืดใช้ #cbd5e1
    const motorNoteMatch = css.match(/\.app-theme-shell\[data-theme="dark"\]\s+\.cab-motor-note\s*\{([^}]*)\}/);
    assert.ok(motorNoteMatch, 'ต้องพบกฎ .app-theme-shell[data-theme="dark"] .cab-motor-note');
    assert.match(motorNoteMatch[1], /fill:\s*#cbd5e1/);
    assert.ok(contrastRatio('#cbd5e1', '#111a2e') >= 4.5);
});

test('HC-2: ตู้ เลือกสายที่ต่อกับ F2_95 แล้วป้ายมีทั้ง is-on-dark และ is-traced', () => {
    const h = makeHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.boardStyle = 'cabinet';
    h.sim.appState.wiresByLesson.dol = [{ from: 'L', to: 'F2_95', color: 'live' }];
    h.sim.appState.selectedWireIndex = 0;
    h.sim.renderApp();

    const m = h.root.innerHTML.match(/data-term="F2_95"[\s\S]*?<text[^>]*class="([^"]*)"/);
    assert.ok(m, 'ต้องพบป้ายขั้ว F2_95');
    assert.match(m[1], /\bis-on-dark\b/);
    assert.match(m[1], /\bis-traced\b/);
});

test('HC-3: ตู้ ป้าย H1_X1 ไม่มี is-on-dark', () => {
    const h = makeHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.boardStyle = 'cabinet';
    h.sim.renderApp();

    const m = h.root.innerHTML.match(/data-term="H1_X1"[\s\S]*?<text[^>]*class="([^"]*)"/);
    assert.ok(m, 'ต้องพบป้ายขั้ว H1_X1');
    assert.doesNotMatch(m[1], /\bis-on-dark\b/);
});

test('HC-4: ตู้ ข้อความคำอธิบายใต้สถานะมอเตอร์มีคลาส cab-motor-note', () => {
    const h = makeHarness();
    h.sim.switchLesson('dol');
    h.sim.appState.boardStyle = 'cabinet';
    h.sim.renderApp();

    assert.match(
        h.root.innerHTML,
        /<text[^>]*class="cab-comp-sub cab-motor-note"[^>]*>ขั้วสีทอง = สายกำลัง 3~ · ขั้วสีเงิน = สายควบคุม 220V<\/text>/
    );
});
