// MotorControl_Sim - Deploy output: คัดเฉพาะไฟล์เว็บลง public/
const fs = require('fs');
const path = require('path');

const baseDir = path.join(__dirname, '..');
const deployEntries = [
    'index.html',
    'favicon.svg',
    'styles',
    'src/bundle.js'
];

function makePublic(outDir) {
    const target = path.resolve(baseDir, outDir || 'public');
    fs.rmSync(target, { recursive: true, force: true });
    fs.mkdirSync(target, { recursive: true });
    for (const entry of deployEntries) {
        const from = path.join(baseDir, entry);
        if (!fs.existsSync(from)) throw new Error('Missing deploy entry: ' + entry);
        const to = path.join(target, entry);
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.cpSync(from, to, { recursive: true });
    }
    console.log('[DEPLOY] Wrote ' + deployEntries.length + ' entries to ' + target);
    return target;
}

if (require.main === module) makePublic(process.argv[2]);
module.exports = { makePublic, deployEntries };
