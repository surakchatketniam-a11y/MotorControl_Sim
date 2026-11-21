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
