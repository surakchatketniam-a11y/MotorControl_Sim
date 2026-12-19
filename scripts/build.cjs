// ==============================================================
// MotorControl_Sim - Static asset bundler
// ==============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const baseDir = path.join(__dirname, '..');

const sourceFiles = [
    'src/core/formatters.js',
    'src/core/progress_io.js',
    'src/core/edit_history.js',
    'src/core/lessons.js',
    'src/core/lesson_guides.js',
    'src/core/circuit_solver.js',
    'src/ui/workbench_svg.js',
    'src/ui/cabinet_svg.js',
    'src/ui/diagram_svg.js',
    'src/ui/app.js'
];

function normalizeEol(text) {
    return text.replace(/\r\n/g, '\n');
}

function buildBundle() {
    const chunks = [
        '// ==============================================================',
        '// MotorControl_Sim - Unified Application Bundle',
        '// Generated automatically by scripts/build.cjs - do not edit',
        '// ==============================================================\n'
    ];
    for (const relPath of sourceFiles) {
        const fullPath = path.join(baseDir, relPath);
        if (!fs.existsSync(fullPath)) throw new Error('Module file not found: ' + fullPath);
        chunks.push('// >>> ' + relPath + ' >>>');
        chunks.push(normalizeEol(fs.readFileSync(fullPath, 'utf8')));
        chunks.push('// <<< ' + relPath + ' <<<\n');
    }
    const content = chunks.join('\n');
    new vm.Script(content);
    return content;
}

function build() {
    console.log('[BUILD] Bundling ' + sourceFiles.length + ' modules...');
    const bundle = buildBundle();
    const outPath = path.join(baseDir, 'src/bundle.js');
    fs.writeFileSync(outPath, bundle, 'utf8');
    console.log('[BUILD] Created ' + outPath + ' (' + bundle.length + ' bytes)');
}

if (require.main === module) {
    build();
}

module.exports = { build, buildBundle, normalizeEol, sourceFiles };
