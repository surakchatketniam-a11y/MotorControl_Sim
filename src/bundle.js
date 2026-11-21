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
        howItWorks: 'กดปุ่ม START เพื่อจ่ายไฟให้แมกเนติกทำงานและล็อกสถานะเดินเครื่องต่อเนื่องเอง (Self-Holding) จนกว่าจะกดปุ่ม STOP หรือเกิดกระแสเกินจนโอเวอร์โหลดตัดวงจร พร้อมไฟสัญญาณบอกสถานะ RUN / STOP / TRIP',
        realWorldUse: 'ปั๊มน้ำขนาดเล็ก-กลาง (≤ 5 HP), พัดลมระบายอากาศโรงงาน, เครื่องเป่าลม (Blower) และเครื่องจักรทั่วไปที่ไม่ต้องลดกระแสสตาร์ท',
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
        name: 'Overload Relay (F2 / OL)',
        spec: 'หน้าสัมผัส NC 95-96 / NO 97-98 ป้องกันกระแสเกิน',
        badge: 'OL',
        maxQty: 1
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
        name: 'ปุ่มกด JOG (Double-Pole NO/NC)',
        spec: 'ปุ่มกดติด-ปล่อยดับ มีทั้ง NC 1-2 และ NO 3-4 ในตัว',
        badge: 'JOG',
        maxQty: 1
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
        sku: 'contactor',
        category: 'คอยล์ รีเลย์ และตัวตั้งเวลา',
        name: 'Magnetic Contactor (K)',
        spec: 'คอยล์ 220VAC พร้อมหน้าสัมผัสช่วย NO/NC (เลือกจำนวนตามวงจร)',
        badge: 'K',
        maxQty: 3
    },
    {
        sku: 'timer',
        category: 'คอยล์ รีเลย์ และตัวตั้งเวลา',
        name: 'On-Delay Timer (T1)',
        spec: 'ไทเมอร์หน่วงเวลา 220VAC พร้อมคอนแทคหน่วงเวลา NO/NC',
        badge: 'T1',
        maxQty: 1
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
        case 'stop2_nc': return !inputs.stop2Pressed;
        case 'start_no': return Boolean(inputs.startPressed);
        case 'start2_no': return Boolean(inputs.start2Pressed);
        case 'rev_no': return Boolean(inputs.revPressed);
        case 'jog_no': return Boolean(inputs.jogPressed);
        case 'jog_nc': return !inputs.jogPressed && !inputs.jogReleasing;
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
    var standbyOk = !s0.shortCircuit && !s0.phaseShort && s0.motorMode === 'STOPPED';
    checks.push({
        label: '1. สถานะสแตนด์บายปลอดภัย (ไม่ลัดวงจรและมอเตอร์ยังไม่หมุนเอง)',
        pass: standbyOk,
        detail: s0.shortCircuit ? 'พบการลัดวงจร L ชน N โดยตรง!' : (standbyOk ? 'ผ่าน' : 'มอเตอร์ทำงานเองก่อนสั่งเดินเครื่อง')
    });

    var grader = LESSON_GRADERS[lesson.id];
    if (grader) grader(activeLesson, activeWires, s0, checks);

    // ตรวจวงจรกำลัง 3 เฟส (Power Wiring) เมื่ออยู่ในโหมดตู้จริง 2 ฝั่งและส่ง powerWires มาด้วย
    if (opts.boardStyle === 'cabinet' && Array.isArray(opts.powerWires)) {
        appendPowerWiringChecks(checks, lesson, opts.powerWires);
    }

    var allPassed = checks.every(function (c) { return c.pass; });
    return { allPassed: allPassed, checks: checks };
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
    } else if (lid === 'sequential') {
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
    } else if (lid === 'fwd_rev') {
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
    if (lesson.id === 'star_delta') {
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
    } else if (lesson.id === 'sequential') {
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

    if (lesson.id === 'fwd_rev') {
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
    } else if (lesson.id === 'sequential') {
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
        if (!isCompPlaced(t1.comp) || !isCompPlaced(t2.comp)) return;
        var leftT = t1.x <= t2.x ? t1 : t2;
        var rightT = t1.x <= t2.x ? t2 : t1;
        var closed = isContactClosed(ct, {
            overloadTripped: ui.overloadTripped,
            stopPressed: ui.stopPressed,
            stop2Pressed: ui.stop2Pressed,
            startPressed: ui.startPressed,
            start2Pressed: ui.start2Pressed,
            revPressed: ui.revPressed,
            jogPressed: ui.jogPressed,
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
        if (!isCompPlaced(a.comp) || !isCompPlaced(b.comp)) return;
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

    // 2.2 Overload Relay (F2) เสียบพ่วงติดใต้ K1 โดยตรง (เข้าบนจาก K1 -> ออกล่างไป Terminal Block!)
    if (byKind.overload.length > 0) {
        var ol = byKind.overload[0];
        var olX = k1Layout ? k1Layout.box.x : 46;
        var olW = k1Layout ? Math.max(k1Layout.box.w, 168) : 188;
        var olBox = { x: olX, y: 472, w: olW, h: 102 };
        addComp(ol, olBox, 'backplate');

        var olTopP = powerTermsOf('F2', 'top');
        var olBotP = powerTermsOf('F2', 'bot');
        for (var op = 0; op < olTopP.length; op++) {
            var opx = (k1Layout && k1Layout.pXs[op]) ? k1Layout.pXs[op] : (olBox.x + 20 + op * 28);
            addPowerTerm(olTopP[op], opx, olBox.y + 12, 'pwr-ol-top');
            if (olBotP[op]) {
                addPowerTerm(olBotP[op], opx, olBox.y + olBox.h - 12, 'pwr-ol-bot');
            }
        }

        // ขั้วช่วยควบคุม F2 (95, 97 เข้าบนขวา / 96, 98 ออกล่างขวา)
        var olTerms = origTermsOf(ol.id);
        var olAuxLeft = olBox.x + olBox.w - 52;
        if (olTerms[0]) addTerm(olTerms[0], olAuxLeft, olBox.y + 12, 'backplate', 'mid-bot');      // 95
        if (olTerms[1]) addTerm(olTerms[1], olAuxLeft, olBox.y + olBox.h - 12, 'backplate', 'mid-bot'); // 96
        if (olTerms[2]) addTerm(olTerms[2], olAuxLeft + 34, olBox.y + 12, 'backplate', 'mid-bot'); // 97
        if (olTerms[3]) addTerm(olTerms[3], olAuxLeft + 34, olBox.y + olBox.h - 12, 'backplate', 'mid-bot'); // 98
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
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cab-ol-body' + (isTrip ? ' is-trip' : '') + '"/>');
        // ปุ่มปรับกระแสสีฟ้า + ปุ่ม Reset/Test กระชับอยู่ตรงกลางไม่ทับขั้วบน-ล่าง
        out.push('<circle cx="' + (x + 26) + '" cy="' + (y + 52) + '" r="11" class="cab-ol-dial"/>');
        out.push('<line x1="' + (x + 26) + '" y1="' + (y + 44) + '" x2="' + (x + 31) + '" y2="' + (y + 57) + '" class="cab-ol-dial-mark"/>');
        out.push('<rect x="' + (x + 44) + '" y="' + (y + 41) + '" width="36" height="20" rx="3" class="cab-ol-reset"/>');
        out.push('<text x="' + (x + 62) + '" y="' + (y + 54) + '" text-anchor="middle" class="cab-mini-label">RST</text>');
        out.push('<rect x="' + (x + 84) + '" y="' + (y + 41) + '" width="36" height="20" rx="3" class="cab-ol-test' + (isTrip ? ' is-trip' : '') + '"/>');
        out.push('<text x="' + (x + 102) + '" y="' + (y + 54) + '" text-anchor="middle" class="cab-mini-label">' + (isTrip ? 'TRIP' : 'F2') + '</text>');
        return out.join('');
    }

    // 3. Digital On-Delay Timer (T1 — นับถอยหลังเรียลไทม์ 5.0 -> 0.0s)
    if (c.kind === 'timer') {
        var tOn = Boolean(sim.coils && sim.coils[c.id]);
        var preset = (ui && typeof ui.presetSeconds === 'number') ? ui.presetSeconds : 5;
        var elapsed = (ui && typeof ui.elapsedSeconds === 'number') ? ui.elapsedSeconds : 0;
        var remaining = tOn ? Math.max(0, preset - elapsed) : preset;
        var dispVal = remaining.toFixed(1);
        var timedOut = Boolean(tOn && (ui && ui.t1TimedOut || remaining <= 0.01));
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cab-timer-body' + (tOn ? ' is-on' : '') + '"/>');
        out.push('<rect x="' + (x + 10) + '" y="' + (y + 34) + '" width="' + (w - 20) + '" height="42" rx="5" class="cab-timer-screen"/>');
        out.push('<text id="cabTimerDisplay" x="' + cx + '" y="' + (y + 62) + '" text-anchor="middle" class="cab-7seg' + (tOn ? ' is-active' : '') + '">' + escapeHtml(dispVal) + 's</text>');
        for (var b = -1; b <= 1; b++) {
            out.push('<rect x="' + (cx + b * 22 - 7) + '" y="' + (y + 82) + '" width="14" height="12" rx="3" class="cab-timer-btn"/>');
        }
        out.push('<text x="' + cx + '" y="' + (y + 112) + '" text-anchor="middle" class="cab-comp-title">' + escapeHtml(c.label) + '</text>');
        out.push('<text x="' + cx + '" y="' + (y + 126) + '" text-anchor="middle" class="cab-comp-sub">' + (timedOut ? 'TIME UP (0.0s)' : (tOn ? 'COUNTING...' : 'STANDBY')) + '</text>');
        return out.join('');
    }

    // 4. Control Relay ฝาใส (R1, R2)
    if (c.kind === 'relay') {
        var rOn = Boolean(sim.powerOn && c.sensorKey && ui && ui[c.sensorKey]);
        out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" class="cab-relay-socket"/>');
        out.push('<rect x="' + (x + 10) + '" y="' + (y + 34) + '" width="' + (w - 20) + '" height="88" rx="5" class="cab-relay-cover' + (rOn ? ' is-on' : '') + '"/>');
        out.push('<rect x="' + (cx - 16) + '" y="' + (y + 44) + '" width="32" height="32" rx="4" class="cab-relay-coil"/>');
        out.push('<circle cx="' + (cx + 20) + '" cy="' + (y + 44) + '" r="4.5" class="cab-relay-led' + (rOn ? ' is-on' : '') + '"/>');
        out.push('<text x="' + cx + '" y="' + (y + 96) + '" text-anchor="middle" class="cab-comp-title is-light">' + escapeHtml(c.label) + '</text>');
        out.push('<text x="' + cx + '" y="' + (y + 111) + '" text-anchor="middle" class="cab-comp-sub is-light">' + (rOn ? '24VAC ON' : '24VAC OFF') + '</text>');
        return out.join('');
    }

    // 5. Magnetic Contactor (K1, K2, K3) — แยกตัวหลัก (ซ้าย) + แถบคอนแทคช่วยด้านข้าง (ขวา)
    if (c.kind === 'contactor') {
        var kOn = Boolean(sim.coils && sim.coils[c.id]);
        var mainW = c.mainW || w;
        var auxW = c.auxW || 0;
        var mainCx = x + mainW / 2;
        out.push('<rect x="' + x + '" y="' + y + '" width="' + mainW + '" height="' + h + '" rx="6" class="cab-contactor-body' + (kOn ? ' is-on' : '') + '"/>');
        out.push('<rect x="' + (x + 6) + '" y="' + (y + 32) + '" width="' + (mainW - 12) + '" height="' + (h - 64) + '" rx="4" class="cab-contactor-face"/>');
        out.push('<rect x="' + (mainCx - 22) + '" y="' + (y + 42) + '" width="44" height="20" rx="4" class="cab-contactor-win' + (kOn ? ' is-on' : '') + '"/>');
        out.push('<text x="' + mainCx + '" y="' + (y + 55) + '" text-anchor="middle" class="cab-mini-label">' + (kOn ? 'ON' : 'OFF') + '</text>');
        out.push('<text x="' + mainCx + '" y="' + (y + 84) + '" text-anchor="middle" class="cab-comp-title">' + escapeHtml(c.label) + '</text>');
        out.push('<text x="' + mainCx + '" y="' + (y + 100) + '" text-anchor="middle" class="cab-comp-sub">3P + Coil</text>');
        if (auxW > 0) {
            var auxX = x + mainW;
            out.push('<rect x="' + auxX + '" y="' + (y + 2) + '" width="' + auxW + '" height="' + (h - 4) + '" rx="4" class="cab-aux-block' + (kOn ? ' is-on' : '') + '"/>');
            out.push('<text x="' + (auxX + auxW / 2) + '" y="' + (y + h / 2 + 3) + '" text-anchor="middle" class="cab-aux-label">AUX</text>');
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

    // 7. ด้านหลังปุ่มกดและสวิตช์บนฝาตู้ (S1, S2, S3, SE)
    var blockColorCls = c.kind === 'stop' ? 'is-nc-red' : (c.kind === 'start' ? 'is-no-green' : (c.kind === 'reverse' ? 'is-no-blue' : 'is-sel-amber'));
    var subText = c.kind === 'selector' ? ('[' + ((ui && ui.selectorMode) || 'OFF') + ']') : c.sub;
    out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" class="cab-door-plate"/>');
    out.push('<text x="' + cx + '" y="' + (y + 20) + '" text-anchor="middle" class="cab-comp-title">' + escapeHtml(c.label) + '</text>');
    out.push('<text x="' + cx + '" y="' + (y + 34) + '" text-anchor="middle" class="cab-comp-sub">' + escapeHtml(subText) + '</text>');
    // โมดูลคอนแทคบล็อกด้านหลังปุ่มกด (แถบสีซ้าย/ขวาเหมือนของจริงในภาพ)
    out.push('<rect x="' + (cx - 26) + '" y="' + (y + 42) + '" width="52" height="44" rx="4" class="cab-pb-core"/>');
    out.push('<rect x="' + (cx - 32) + '" y="' + (y + 44) + '" width="10" height="40" rx="2" class="cab-pb-strip ' + blockColorCls + '"/>');
    out.push('<rect x="' + (cx + 22) + '" y="' + (y + 44) + '" width="10" height="40" rx="2" class="cab-pb-strip ' + blockColorCls + '"/>');
    return out.join('');
}

function renderCabinetSvg(lesson, wires, sim, ui) {
    var layout = buildCabinetLayout(lesson);
    var parts = [];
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
        parts.push('<g class="wb-term cab-power-term" data-power-term="' + escapeHtml(pt.id) + '" role="button" tabindex="0" aria-label="ขั้วกำลัง 3 เฟส ' + escapeHtml(pt.id) + '">' +
            '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="13" class="wb-pin-hit"/>' +
            (isSel ? '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="11.5" class="wb-pin-ring"/>' : '') +
            (isTraceEnd ? '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="12.5" class="wb-pin-trace-ring"/>' : '') +
            '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="6.8" class="' + pCls + '"/>' +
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

        var labelY = t.y - 10;
        var shortLabel = t.zone === 'mid-top' ? String(t.label).replace(/\s*\((NO|NC|C)\)/g, '') : String(t.label);
        var tOnDark = t.comp === 'F2' || t.comp === 'R1' || t.comp === 'R2';
        parts.push('<g class="wb-term" data-term="' + escapeHtml(t.id) + '" role="button" tabindex="0" aria-label="ขั้วต่อ ' + escapeHtml(t.id) + '">' +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="13" class="wb-pin-hit"/>' +
            (isSelected ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="11" class="wb-pin-ring"/>' : '') +
            (isTraceEnd ? '<circle cx="' + t.x + '" cy="' + t.y + '" r="12" class="wb-pin-trace-ring"/>' : '') +
            '<circle cx="' + t.x + '" cy="' + t.y + '" r="6" class="' + pinCls + '"/>' +
            '<text x="' + t.x + '" y="' + labelY + '" text-anchor="middle" class="wb-term-label cab-term-label' + (tOnDark ? ' is-on-dark' : '') + (isTraceEnd ? ' is-traced' : '') + '">' + escapeHtml(shortLabel) + '</text>' +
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
        sim.motorMode === 'JOG' || sim.motorMode === 'SEQ_M1' || sim.motorMode === 'SEQ_BOTH';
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
    else if (sim.motorMode === 'STAR') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'STAR (Y) START'; motorSub = 'สตาร์ทลดกระแส 1/3'; }
    else if (sim.motorMode === 'JOG') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'JOGGING'; motorSub = 'หมุนชั่วคราว (ปล่อยหยุด)'; }
    else if (sim.motorMode === 'SEQ_M1') { motorCls += ' is-amber'; rotorCls += ' spin-slow'; motorStatus = 'M1 RUN · WAIT M2'; motorSub = 'สายพาน 1 เดิน · รอ Timer T1'; }
    else if (sim.motorMode === 'SEQ_BOTH') { motorCls += ' is-green'; rotorCls += ' spin-fast'; motorStatus = 'M1 + M2 RUNNING'; motorSub = 'สายพานทั้ง 2 ตัวทำงานครบ (3~ 380V)'; }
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
    parts.push('<text x="876" y="748" class="cab-comp-sub">ขั้วสีทอง = สายกำลัง 3~ · ขั้วสีเงิน = สายควบคุม 220V</text>');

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

function renderDolDiagram() {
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
        sldMotor(165, 410, 'มอเตอร์ 3 เฟส', 'DOL Direct On-Line');

    var ctrl =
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

function renderSingleLineDiagramSvg(lesson) {
    if (!lesson) return '';
    if (lesson.id === 'fwd_rev') return renderFwdRevDiagram();
    if (lesson.id === 'star_delta') return renderStarDeltaDiagram();
    if (lesson.id === 'water_pump') return renderWaterPumpDiagram();
    if (lesson.id === 'jogging') return renderJoggingDiagram();
    if (lesson.id === 'sequential') return renderSequentialDiagram();
    if (lesson.id === 'two_station') return renderTwoStationDiagram();
    return renderDolDiagram();
}

// <<< src/ui/diagram_svg.js <<<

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

// <<< src/ui/app.js <<<
