const vm = require('node:vm');
const { buildBundle } = require('../scripts/build.cjs');

function loadSim(extraGlobals = {}) {
    const context = vm.createContext({ console, ...extraGlobals });
    vm.runInContext(buildBundle(), context, { filename: 'bundle.js' });
    return context;
}

module.exports = { loadSim };
