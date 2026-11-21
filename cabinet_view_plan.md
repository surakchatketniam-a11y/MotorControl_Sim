# แผนการพัฒนา: มุมมองตู้คอนโทรลเสมือนจริง 2 ฝั่ง (Realistic Control Cabinet View)

## 1. ภาพรวมและเป้าหมาย
ต่อยอดหน้าแผงฝึกต่อสายของ `MotorControl_Sim` ให้รองรับมุมมอง **ตู้คอนโทรลไฟฟ้าเสมือนจริง 2 ฝั่ง** (แผ่นเพลตด้านในตู้ + ด้านหลังฝาตู้) ตามมาตรฐานงานประกอบตู้คอนโทรลอุตสาหกรรม โดยยังคงใช้ Pure Circuit Graph Solver ([src/core/circuit_solver.js](src/core/circuit_solver.js)) และข้อมูลบทเรียน ([src/core/lessons.js](src/core/lessons.js)) เดิมได้ 100%

---

## 2. แผนแบ่งการพัฒนาออกเป็น 3 เฟส

### เฟส 1: มุมมองตู้คอนโทรลเสมือนจริง 2 ฝั่ง + สวิตช์สลับมุมมอง (ดำเนินการทันที)
- **สวิตช์สลับมุมมองแผง (`boardStyle`)**: สลับได้ทันทีระหว่าง **`แผงมาตรฐาน`** (`schematic`) กับ **`ตู้จริง 2 ฝั่ง`** (`cabinet`) โดยสายไฟที่ต่อค้างไว้และสถานะการทำงานของวงจรเชื่อมกัน 100% และบันทึกลง `localStorage`
- **โมดูลใหม่ [src/ui/cabinet_svg.js](src/ui/cabinet_svg.js)** (`viewBox="0 0 1240 640"`):
  - **ฝั่งซ้าย — แผ่นเพลตด้านในตู้ (Backplate + ราง DIN Rail 3 ชั้น)**:
    - *รางบน*: MCCB / แหล่งจ่าย `220VAC` (ขั้ว `L`, `N`), จอ Voltage Protector `230V` (แสดงไฟเข้าเมื่อเปิดเบรกเกอร์), และหม้อแปลง `220/24VAC` (ในบทปั๊มน้ำ)
    - *รางกลาง*: อุปกรณ์ควบคุมจริงตามบทเรียน — Magnetic Contactor (`K1–K3`) พร้อมช่องดูแกนเหล็กดูด, Overload Relay (`F2`) พร้อมปุ่มปรับแอมป์/Reset, Control Relay ฝาใส (`R1`, `R2`), และ Digital Timer (`T1`) พร้อมจอตัวเลข 7-segment นับเวลาจริง
    - *รางล่าง*: แถบ Terminal Block ทองเหลืองบนราง DIN Rail พร้อมสายกำลัง (Power) เชื่อมจาก MCCB
  - **ช่องบานพับกลางตู้**: บานพับบน-ล่าง และแนวรวบมัดสายไฟ (Harness) ข้ามไปยังฝาตู้
  - **ฝั่งขวา — ด้านหลังฝาตู้ (Cabinet Door Interior)**:
    - ด้านหลังหลอดไฟสัญญาณ (`H1–H4`) พร้อมหลอดเรืองแสงและขั้ว `X1`, `X2`
    - ด้านหลังปุ่มกด (`S1` คอนแทคบล็อกแดง NC, `S2` คอนแทคบล็อกเขียว NO, `S3` น้ำเงิน NO) และ Selector Switch (`SE`)
    - ช่องแสดงสถานะมอเตอร์ 3 เฟสหมุนจริง
  - **ระบบเดินสายโค้งมน (Rounded Cabinet Wire Routing)**:
    - วาดเส้นสายไฟมุมโค้งมน (`Q` curves) วิ่งตามรางและลอดข้ามบานพับจากแผ่นเพลตไปฝาตู้ พร้อมรองรับการคลิกไล่สาย (Wire Trace) และซ่อนสายไม่มีไฟเมื่อเปิดเบรกเกอร์เหมือนเดิม
- **การทดสอบ**: เพิ่ม unit test ตรวจสอบการเรนเดอร์ตู้จริงครบทั้ง 4 บทเรียน, ขั้วต่อครบทุกตัวตรงกับบทเรียน, การสลับมุมมอง และ persistence

### เฟส 2: วงจรกำลัง (Power Wiring) + Terminal Block + อุปกรณ์ป้องกันครบชุด
- เปิดให้ต่อสายไฟกำลัง 3 เฟส (L1, L2, L3 เส้นหนา) จาก MCCB → Main Contactor → Overload → Terminal Block ออกสู่มอเตอร์ได้จริง
- เพิ่มขั้วต่อบน Terminal Block สำหรับต่อสายเซนเซอร์ภายนอก (Flow_SW, Float_SW) และขดลวดมอเตอร์ 6 ขั้วในบท Star-Delta
- ขยาย `circuit_solver.js` ให้ตรวจทั้งวงจรกำลัง (ลำดับเฟส, สลับเฟส FWD/REV, จุดร่วม Star/Delta) และวงจรควบคุมพร้อมกัน

### เฟส 3: ติดตั้งอุปกรณ์ลงราง DIN Rail และฝาตู้เองหลังเบิกจากห้องเครื่องมือ
- เชื่อมต่อจากระบบ **ห้องเครื่องมือ + ตะกร้าเบิกอุปกรณ์**
- เมื่ออนุมัติใบเบิกแล้ว ให้นักเรียนลาก/วางอุปกรณ์จากรายการที่เบิกลงบนราง DIN Rail ฝั่งซ้าย และติดตั้งปุ่มกด/หลอดไฟลงรูเจาะบนฝาตู้ฝั่งขวาเองก่อนเริ่มเดินสาย

---

## 3. รายการไฟล์ที่แก้ไขในเฟส 1
1. **[src/ui/cabinet_svg.js](src/ui/cabinet_svg.js)** *(ไฟล์ใหม่)*: layout builder, realistic SVG components, rounded hinge wire router, และ `renderCabinetSvg(lesson, wires, sim, ui)`
2. **[scripts/build.cjs](scripts/build.cjs)**: เพิ่ม `src/ui/cabinet_svg.js` เข้าใน `sourceFiles`
3. **[src/ui/app.js](src/ui/app.js)**: เพิ่ม `appState.boardStyle`, ปุ่มสลับ `แผงมาตรฐาน | ตู้จริง 2 ฝั่ง`, persistence และเชื่อม `renderCabinetSvg`
4. **[styles/workbench.css](styles/workbench.css)**: เพิ่มสไตล์ตู้คอนโทรล, แผ่นเพลต, ราง DIN Rail, ฝาตู้, สกรู/อุปกรณ์เสมือนจริง และสายไฟตู้คอนโทรล (รองรับ Dark/Light theme และ `prefers-reduced-motion`)
5. **[tests/circuit_solver.test.cjs](tests/circuit_solver.test.cjs)**: เพิ่มเทสต์ตรวจสอบ `renderCabinetSvg` ครบทั้ง 4 บทเรียนและ persistence ของ `boardStyle`
