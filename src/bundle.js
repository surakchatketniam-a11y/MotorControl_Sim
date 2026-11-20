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

// >>> src/core/lessons.js >>>
// ==============================================================
// MotorControl_Sim - Lessons Catalog (ระบบบทเรียนแบบขยายได้หลายบทเรียน)
// 1. DOL (Direct On-Line + Self-Holding + Pilot Lamps)
// 2. Forward / Reverse (กลับทางหมุน + Interlock + Pilot Lamps)
// 3. Star-Delta (Y-Δ) พร้อม Timer T1, Interlock และ Pilot Lamps
// 4. Auto/Manual Water Pump พร้อม Dry-Run Protection (Flow_SW + Float_SW + Timer T1 + ALARM)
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
        hasReverse: false,
        hasTimer: false,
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
        hasReverse: false,
        hasTimer: true,
        timerLabel: 'Timer T1 (หน่วงเปลี่ยน Y → Δ)',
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

// <<< src/core/lessons.js <<<

// >>> src/core/circuit_solver.js >>>
// ==============================================================
// MotorControl_Sim - Core: Pure Circuit Graph Solver & Grader
// จำลองการไหลของกระแสไฟ 220VAC ตรวจลัดวงจร (L-N Short), Self-holding, Interlock และตรวจงานอัตโนมัติ
// ==============================================================

function isContactClosed(contact, inputs, coils) {
    switch (contact.type) {
        case 'overload_nc': return !inputs.overloadTripped;
        case 'overload_no': return Boolean(inputs.overloadTripped);
        case 'stop_nc': return !inputs.stopPressed;
        case 'start_no': return Boolean(inputs.startPressed);
        case 'rev_no': return Boolean(inputs.revPressed);
        case 'selector_man': return inputs.selectorMode === 'MAN';
        case 'selector_auto': return inputs.selectorMode === 'AUTO';
        case 'flow_no': return Boolean(inputs.flowActive);
        case 'flow_nc': return !inputs.flowActive;
        case 'float_no': return Boolean(inputs.tankLow);
        case 'float_nc': return !inputs.tankLow;
        case 'coil_no': return Boolean(coils[contact.coil]);
        case 'coil_nc': return !coils[contact.coil];
        case 'timer_nc': return !inputs.t1TimedOut;
        case 'timer_no': return Boolean(inputs.t1TimedOut);
        default: return false;
    }
}

function buildAdjacency(lesson, wires, inputs, coils) {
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

// คำนวณสถานะวงจรจริงจากสายที่นักเรียนต่อ + ปุ่มกด + สถานะคอยล์เดิม
function solveCircuit(lesson, wires, inputs, prevCoils) {
    var inp = inputs || {};
    var powerOn = inp.powerOn !== false;
    var coils = Object.assign({}, prevCoils || {});
    (lesson.coils || []).forEach(function (c) {
        if (coils[c.id] === undefined) coils[c.id] = false;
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
        var adj = buildAdjacency(lesson, wires, inp, coils);
        liveNodes = bfsReachable(adj, 'L');
        neutralNodes = bfsReachable(adj, 'N');

        if (liveNodes['N']) {
            shortCircuit = true;
            (lesson.coils || []).forEach(function (c) { coils[c.id] = false; });
            break;
        }

        var nextCoils = {};
        var changed = false;
        (lesson.coils || []).forEach(function (c) {
            var on = Boolean((liveNodes[c.a1] && neutralNodes[c.a2]) || (liveNodes[c.a2] && neutralNodes[c.a1]));
            nextCoils[c.id] = on;
            if (nextCoils[c.id] !== coils[c.id]) changed = true;
        });
        coils = nextCoils;
        if (!changed) break;
    }

    var lamps = {};
    (lesson.lamps || []).forEach(function (l) {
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
    }
};

function resolveMotorMode(lesson, coils, inp, shortCircuit, lamps) {
    if (shortCircuit) return { phaseShort: false, motorMode: 'SHORT_CIRCUIT' };
    if (inp.overloadTripped) return { phaseShort: false, motorMode: 'OVERLOAD' };
    var fn = MOTOR_MODE_RESOLVERS[lesson.id];
    if (fn) return fn(coils, inp, lamps);
    return { phaseShort: false, motorMode: coils.K1 ? 'RUN' : 'STOPPED' };
}

function pushPilotLampChecks(checks, lessonId, standbyState, runStates, olState) {
    var allRunH1 = runStates.every(function (st) { return Boolean(st.lamps && st.lamps.H1); });
    var allRunH2Off = runStates.every(function (st) { return !(st.lamps && st.lamps.H2); });
    var allRunH3Off = runStates.every(function (st) { return !(st.lamps && st.lamps.H3); });

    var h1Ok = !(standbyState.lamps && standbyState.lamps.H1) && allRunH1 && !(olState.lamps && olState.lamps.H1);
    var h2Ok = Boolean(standbyState.lamps && standbyState.lamps.H2) && allRunH2Off;
    var h3Ok = !(standbyState.lamps && standbyState.lamps.H3) && allRunH3Off && Boolean(olState.lamps && olState.lamps.H3);

    var h1Hint = lessonId === 'fwd_rev'
        ? 'ต่อขนาน K1(43-44 NO) และ K2(43-44 NO) จาก F2(96) → H1(X1) และ H1(X2) → N'
        : 'ต่อ K1(A1) → H1(X1) และ H1(X2) → N เพื่อให้ไฟเขียวติดเฉพาะตอนมอเตอร์ทำงาน';
    var h2Hint = lessonId === 'fwd_rev'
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
    }
};

// ตรวจวงจรที่นักเรียนต่ออัตโนมัติทีละเงื่อนไขจริง (ไม่ต้องต่อสายเรียงตามเฉลยเป๊ะ ขอแค่ทำงานถูกต้องปลอดภัย!)
function gradeWiring(lesson, wires) {
    var checks = [];

    // 1. Standby (เปิดไฟ ยังไม่กดปุ่ม)
    var standbyInputs = lesson.controls && lesson.controls.selector
        ? { powerOn: true, selectorMode: 'OFF' }
        : { powerOn: true };
    var s0 = solveCircuit(lesson, wires, standbyInputs, {});
    var standbyOk = !s0.shortCircuit && !s0.phaseShort && s0.motorMode === 'STOPPED';
    checks.push({
        label: '1. สถานะสแตนด์บายปลอดภัย (ไม่ลัดวงจรและมอเตอร์ยังไม่หมุนเอง)',
        pass: standbyOk,
        detail: s0.shortCircuit ? 'พบการลัดวงจร L ชน N โดยตรง!' : (standbyOk ? 'ผ่าน' : 'มอเตอร์ทำงานเองก่อนสั่งเดินเครื่อง')
    });

    var grader = LESSON_GRADERS[lesson.id];
    if (grader) grader(lesson, wires, s0, checks);

    var allPassed = checks.every(function (c) { return c.pass; });
    return { allPassed: allPassed, checks: checks };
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

// คำนวณเส้นทางสายไฟให้วิ่งอยู่ในรางเก็บสาย (Wire Duct Routing) ทั้งแนวนอนและแนวตั้ง โดยไม่พาดทับตัวอุปกรณ์
function buildWirePath(a, b, idx, lesson) {
    var isTopA = a.y < 200;
    var isTopB = b.y < 200;
    var isBottomA = a.y > 420;
    var isBottomB = b.y > 420;

    // 1. สายแถวบนด้วยกัน (y=132 <-> y=132) -> ลงเข้าโซนบนของรางสายไฟกลาง (y=194..226)
    if (isTopA && isTopB) {
        var yTop = 194 + (idx % 5) * 8;
        return 'M ' + a.x + ' ' + a.y + ' L ' + a.x + ' ' + yTop + ' L ' + b.x + ' ' + yTop + ' L ' + b.x + ' ' + b.y;
    }

    // 2. สายขั้วบนของอุปกรณ์แถวล่างด้วยกัน (y=335 <-> y=335) -> ขึ้นเข้าโซนล่างของรางสายไฟกลาง (y=252..282)
    if (!isTopA && !isBottomA && !isTopB && !isBottomB) {
        var yMidLow = 252 + (idx % 5) * 7;
        return 'M ' + a.x + ' ' + a.y + ' L ' + a.x + ' ' + yMidLow + ' L ' + b.x + ' ' + yMidLow + ' L ' + b.x + ' ' + b.y;
    }

    // 3. สายแถวล่างสุดด้วยกัน (A1/A2 y=472 <-> y=472) -> ลงเข้าในรางสายไฟล่าง (y=516..544)
    if (isBottomA && isBottomB) {
        var yBot = 516 + (idx % 5) * 7;
        return 'M ' + a.x + ' ' + a.y + ' L ' + a.x + ' ' + yBot + ' L ' + b.x + ' ' + yBot + ' L ' + b.x + ' ' + b.y;
    }

    // 4. สายเชื่อมข้ามระดับผ่านรางสายไฟกลาง (y=216..272)
    var midY = 216 + (idx % 8) * 8;
    var yBotDuct = 516 + (idx % 5) * 7;

    // ถ้าปลาย A อยู่ขั้วล่าง (A1/A2) -> ลงรางล่าง -> วิ่งออกช่องรางแนวตั้งระหว่างอุปกรณ์ -> ขึ้นรางกลาง -> เข้าปลาย B
    if (isBottomA && !isBottomB) {
        var riserX1 = lesson ? pickNearestRiserX(lesson, a.x, b.x, idx) : (a.x < b.x ? 16 : 972);
        return 'M ' + a.x + ' ' + a.y +
            ' L ' + a.x + ' ' + yBotDuct +
            ' L ' + riserX1 + ' ' + yBotDuct +
            ' L ' + riserX1 + ' ' + midY +
            ' L ' + b.x + ' ' + midY +
            ' L ' + b.x + ' ' + b.y;
    }

    // ถ้าปลาย B อยู่ขั้วล่าง (A1/A2) -> จาก A เข้ารางกลาง -> ลงช่องรางแนวตั้งระหว่างอุปกรณ์ -> เข้ารางล่าง -> ขึ้นเข้าขั้ว B
    if (isBottomB && !isBottomA) {
        var riserX2 = lesson ? pickNearestRiserX(lesson, b.x, a.x, idx) : (b.x < a.x ? 16 : 972);
        return 'M ' + a.x + ' ' + a.y +
            ' L ' + a.x + ' ' + midY +
            ' L ' + riserX2 + ' ' + midY +
            ' L ' + riserX2 + ' ' + yBotDuct +
            ' L ' + b.x + ' ' + yBotDuct +
            ' L ' + b.x + ' ' + b.y;
    }

    return 'M ' + a.x + ' ' + a.y + ' L ' + a.x + ' ' + midY + ' L ' + b.x + ' ' + midY + ' L ' + b.x + ' ' + b.y;
}

function renderWorkbenchSvg(lesson, wires, sim, ui) {
    var parts = [];
    var selectedTerm = ui && ui.selectedTerminal ? ui.selectedTerminal : null;
    var selectedWireIdx = (ui && typeof ui.selectedWireIndex === 'number' && wires && wires[ui.selectedWireIndex])
        ? ui.selectedWireIndex
        : null;
    var tracedWire = selectedWireIdx !== null ? wires[selectedWireIdx] : null;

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

    // วาดกรอบอุปกรณ์ (Components)
    lesson.components.forEach(function (c) {
        if (c.kind === 'lamp') {
            var isLampOn = Boolean(sim.lamps && sim.lamps[c.id]);
            var lampColor = c.lampColor || 'green';
            var lampBoxCls = 'wb-comp wb-lamp-box' + (isLampOn ? (' is-lamp-' + lampColor) : '');
            var cx = c.x + c.w / 2;
            var cy = c.y + 62;

            parts.push('<rect x="' + c.x + '" y="' + c.y + '" width="' + c.w + '" height="' + c.h + '" rx="8" class="' + lampBoxCls + '"/>');
            parts.push('<text x="' + cx + '" y="' + (c.y + 20) + '" text-anchor="middle" class="wb-comp-title">' + escapeHtml(c.label) + '</text>');
            parts.push('<text x="' + cx + '" y="' + (c.y + 34) + '" text-anchor="middle" class="wb-comp-sub">' + escapeHtml(c.sub) + '</text>');
            if (isLampOn) {
                parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="20" class="wb-lamp-glow color-' + lampColor + '"/>');
            }
            parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="16" class="wb-lamp-bezel"/>');
            parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="13" class="wb-lamp-lens color-' + lampColor + (isLampOn ? ' is-on' : '') + '"/>');
            parts.push('<circle cx="' + (cx - 4) + '" cy="' + (cy - 4) + '" r="3.2" class="wb-lamp-spec"/>');
            parts.push('<text x="' + cx + '" y="' + (cy + 3.5) + '" text-anchor="middle" class="wb-lamp-state' + (isLampOn ? ' is-on' : '') + '">' + (isLampOn ? 'ON' : 'OFF') + '</text>');
            return;
        }

        var isRelay = c.kind === 'relay';
        var isCoilOn = isRelay
            ? Boolean(sim.powerOn && c.sensorKey && ui && ui[c.sensorKey])
            : Boolean(sim.coils && sim.coils[c.id]);
        var isTrip = (c.id === 'F2' && ui.overloadTripped);
        var boxCls = 'wb-comp';
        if (isTrip) boxCls += ' is-trip';
        else if (isCoilOn) boxCls += (c.id === 'K3' || c.id === 'T1' || isRelay) ? ' is-amber' : ' is-green';

        var isBottomComp = c.kind === 'contactor' || c.kind === 'timer' || isRelay;
        var titleY = isBottomComp ? (c.y + 82) : (c.y + 24);
        var subY = isBottomComp ? (c.y + 99) : (c.y + 40);
        var subText = c.sub;
        if (c.kind === 'selector') {
            var modeNow = (ui && ui.selectorMode) ? ui.selectorMode : 'OFF';
            subText = c.sub + ' · [' + modeNow + ']';
        }

        parts.push('<rect x="' + c.x + '" y="' + c.y + '" width="' + c.w + '" height="' + c.h + '" rx="8" class="' + boxCls + '"/>');
        parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + titleY + '" text-anchor="middle" class="wb-comp-title">' + escapeHtml(c.label) + '</text>');
        parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + subY + '" text-anchor="middle" class="wb-comp-sub">' + escapeHtml(subText) + '</text>');

        // ป้ายสถานะคอยล์ตรงกลาง Contactor / Relay / Timer
        if (isBottomComp) {
            var pillText = isCoilOn ? 'ENERGIZED (ON)' : 'DE-ENERGIZED (OFF)';
            var pillCls = isCoilOn ? ((c.id === 'K3' || c.id === 'T1' || isRelay) ? 'wb-pill-amber' : 'wb-pill-green') : 'wb-pill-off';
            parts.push('<rect x="' + (c.x + 16) + '" y="' + (c.y + 110) + '" width="' + (c.w - 32) + '" height="26" rx="6" class="' + pillCls + '"/>');
            parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + (c.y + 127) + '" text-anchor="middle" class="wb-pill-text">' + pillText + '</text>');
            if (isRelay) {
                parts.push('<text x="' + (c.x + c.w / 2) + '" y="' + (c.y + 162) + '" text-anchor="middle" class="wb-comp-sub">คอยล์ 24VAC (ต่อผ่านหม้อแปลงแล้ว)</text>');
            }
        }
    });

    // วาดสัญลักษณ์หน้าสัมผัสภายในของอุปกรณ์ (Internal Contacts พร้อมขาตั้งและจุดสัมผัสชัดเจน)
    lesson.contacts.forEach(function (ct) {
        var t1 = findTerminal(lesson, ct.from);
        var t2 = findTerminal(lesson, ct.to);
        if (!t1 || !t2) return;
        var leftT = t1.x <= t2.x ? t1 : t2;
        var rightT = t1.x <= t2.x ? t2 : t1;
        var closed = isContactClosed(ct, {
            overloadTripped: ui.overloadTripped,
            stopPressed: ui.stopPressed,
            startPressed: ui.startPressed,
            revPressed: ui.revPressed,
            selectorMode: ui.selectorMode,
            flowActive: ui.flowActive,
            tankLow: ui.tankLow,
            t1TimedOut: ui.t1TimedOut
        }, sim.coils || {});
        var isTop = leftT.y < 200;
        var stemY = isTop ? (leftT.y - 22) : (leftT.y + 8);
        var cy = isTop ? (leftT.y - 33) : (leftT.y + 22);
        var x1 = leftT.x + 7;
        var x2 = rightT.x - 7;
        var lineCls = 'wb-contact' + (closed ? ' is-closed' : ' is-open');
        var isNcType = ct.type.indexOf('_nc') !== -1;

        // ขาตั้งเชื่อมจากขั้วต่อแต่ละฝั่งไปยังชุดหน้าสัมผัส
        parts.push('<line x1="' + leftT.x + '" y1="' + stemY + '" x2="' + leftT.x + '" y2="' + cy + '" class="wb-contact-stem"/>');
        parts.push('<line x1="' + rightT.x + '" y1="' + stemY + '" x2="' + rightT.x + '" y2="' + cy + '" class="wb-contact-stem"/>');
        parts.push('<circle cx="' + x1 + '" cy="' + cy + '" r="2.2" class="wb-contact-dot"/>');
        parts.push('<circle cx="' + x2 + '" cy="' + cy + '" r="2.2" class="wb-contact-dot"/>');

        if (closed) {
            // ถ้าเป็นคอนแทค NC ที่ปิดอยู่ วาดขีดตั้งเล็กๆ ด้านขวาให้รู้ว่าเป็นหน้าสัมผัส NC
            if (isNcType) {
                parts.push('<line x1="' + x2 + '" y1="' + (cy - 5) + '" x2="' + x2 + '" y2="' + (cy + 5) + '" class="wb-contact-stem"/>');
            }
            parts.push('<line x1="' + x1 + '" y1="' + cy + '" x2="' + x2 + '" y2="' + cy + '" class="' + lineCls + '"/>');
        } else {
            parts.push('<line x1="' + x1 + '" y1="' + cy + '" x2="' + (x2 - 3) + '" y2="' + (cy - 10) + '" class="' + lineCls + '"/>');
        }
    });

    // วาดสายไฟที่นักเรียนต่อไว้ทั้งหมด (วาดสายที่กำลังไล่ไว้บนสุดเพื่อให้เห็นเส้นทางชัดเจน)
    var wireEntries = (wires || []).map(function (w, idx) {
        return { wire: w, idx: idx };
    });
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
        var a = findTerminal(lesson, w.from);
        var b = findTerminal(lesson, w.to);
        if (!a || !b) return;
        var d = buildWirePath(a, b, idx, lesson);
        var isTraced = selectedWireIdx === idx;
        var isDimmed = selectedWireIdx !== null && !isTraced;
        var isLive = Boolean(sim.powerOn && (sim.liveNodes[w.from] || sim.liveNodes[w.to]));
        var isNeutral = Boolean(
            (sim.powerOn && !isLive && (sim.neutralNodes[w.from] || sim.neutralNodes[w.to])) ||
            (sim.powerOn && !isLive && w.color === 'neutral')
        );
        var isHiddenOnRun = Boolean(sim.powerOn && !isLive && !isNeutral && !isTraced);
        var cls = 'wb-wire';
        if (sim.shortCircuit && isLive) cls += ' is-short';
        else if (isLive) cls += ' is-live';
        else if (isNeutral) cls += ' is-neutral';
        else if (w.color === 'neutral') cls += ' color-neutral';
        else cls += ' color-live';
        if (isTraced) cls += ' is-traced';
        if (isDimmed) cls += ' is-dimmed';
        if (isHiddenOnRun) cls += ' is-inactive-run';

        // เส้นคลิกกว้าง (hit area) + เส้นแสงรอง (เมื่อเลือกไล่สาย) + เส้นสายไฟจริง
        parts.push('<g class="wb-wire-group' + (isTraced ? ' is-traced' : '') + (isHiddenOnRun ? ' is-inactive-run' : '') + '" data-select-wire="' + idx + '">' +
            '<path d="' + d + '" class="wb-wire-hit"/>' +
            (isTraced ? '<path d="' + d + '" class="wb-wire-halo"/>' : '') +
            '<path d="' + d + '" class="' + cls + '"/>' +
            '<title>คลิกเพื่อไล่สาย ' + escapeHtml(w.from) + ' ↔ ' + escapeHtml(w.to) + '</title>' +
            '</g>');
    });

    // วาดขั้วต่อสายไฟ (Terminals) ให้คลิกง่าย
    lesson.terminals.forEach(function (t) {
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

        var labelY = t.y - 13;
        parts.push('<g class="wb-term" data-term="' + escapeHtml(t.id) + '" role="button" tabindex="0" aria-label="ขั้วต่อ ' + escapeHtml(t.id) + '">' +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="15" class="wb-pin-hit"/>' +
            (isSelected ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="13" class="wb-pin-ring"/>' : '') +
            (isTraceEnd ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="14" class="wb-pin-trace-ring"/>' : '') +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="7" class="' + pinCls + '"/>' +
            '<text x="' + t.x + '" y="' + labelY + '" text-anchor="middle" class="wb-term-label' + (isTraceEnd ? ' is-traced' : '') + '">' + escapeHtml(t.label) + '</text>' +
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
    } else if (sim.motorMode === 'STAR') {
        motorCls += ' is-amber';
        rotorCls += ' spin-slow';
        motorStatus = 'STAR (Y) START';
        motorSub = 'สตาร์ทลดกระแส 1/3';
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

// >>> src/ui/app.js >>>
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

// <<< src/ui/app.js <<<
