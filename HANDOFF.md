# HANDOFF — MotorControl_Sim (Wiring Lab)

เอกสารส่งต่องานสำหรับเซสชันใหม่ อ่านคู่กับ [`AGENTS.md`](./AGENTS.md) (กติกาโค้ด) และ [`wp_panel_roadmap.md`](./wp_panel_roadmap.md) (แผนพัฒนาและตัวติดตามความคืบหน้า)
อัปเดตล่าสุด: 2026-12-22

## 1. โปรเจกต์นี้คืออะไร
เว็บจำลองฝึกต่อสายวงจรควบคุมมอเตอร์ 3 เฟส สำหรับนักเรียน ปวช./ปวส. ช่างไฟฟ้ากำลัง ใช้บน Desktop (`1280–1920px+`) เป็นหน้าเว็บ static ไม่มี backend มี **16 บทเรียน** พร้อมคู่มือพื้นฐานครบทุกบท และหลายมุมมอง/โหมด: แผงมาตรฐาน, ห้องเครื่องมือ (BOM Cart), ตู้คอนโทรล 2 ฝั่งพร้อมวงจรกำลัง 3 เฟส, Single Line Diagram, โหมดฝึกซ่อมบำรุง และแอนิเมชันทิศทางกระแส

**ผู้ใช้ตอนนี้:** ครูคนเดียว กำลังทดลองใช้เอง ยังไม่มีนักเรียนใช้งานจริง

## 2. วิธีรันและสถานะล่าสุด
```
node scripts/build.cjs          # สร้าง src/bundle.js (ห้ามแก้ bundle.js ตรงๆ)
node --test "tests/*.test.cjs"  # เทสต์ทั้งหมด (ปัจจุบัน 49/49 ผ่านครบ)
npm run check                   # build + test
npm run serve                   # เซิร์ฟเวอร์ที่พอร์ต 8125
```
- **คอมมิตล่าสุด:** `2498bfb` (`fix: use valid --surface/--surface-2 CSS variables in guide modal and home UI`)
- **ไฟล์ยังไม่ commit:** `wp_panel_roadmap.md`, `.claude/` (และ `HANDOFF.md` หลังอัปเดตนี้)
- **กติกาสำคัญ:** แก้เฉพาะ `src/` และ `styles/` เท่านั้น ไม่ใช้ ES modules ใช้ `var` และ `function` ระดับบนสุด ทุกข้อความใน HTML/SVG ต้องผ่าน `escapeHtml`
- ไฟล์ใหม่ใน `src/` ต้องเพิ่มใน `sourceFiles` ของ `scripts/build.cjs` (ปัจจุบันมี 10 ไฟล์: `formatters → progress_io → edit_history → lessons → lesson_guides → circuit_solver → ui/workbench_svg → ui/cabinet_svg → ui/diagram_svg → ui/app`)
- build บน Windows บางครั้งเขียน `bundle.js` ไม่ได้ชั่วคราวเมื่อเซิร์ฟเวอร์กำลังอ่านไฟล์ รันซ้ำอีกครั้งก็ผ่าน
- ห้าม commit/push จนกว่าเจ้าของโปรเจกต์สั่ง

## 3. สิ่งที่ทำเสร็จแล้ว (อัปเดตถึง `2498bfb`)
- 16 บทเรียนครบทั้งวงจรควบคุม + วงจรกำลัง 3 เฟส + คู่มือพื้นฐาน (`src/core/lesson_guides.js`)
- หน้า Home catalog ใหม่พร้อมค้นหา, ตัวเลือกบทเรียน Dropdown แบบจัดกลุ่ม
- **แอนิเมชันทิศทางกระแสไหล** (L → โหลด, จุดรอหน้าสัมผัสเปิด, Self-Holding, ไม่ทำสาย N)
- แจ้งเตือนลัดวงจรพร้อม auto-trip, แจ้งเตือนต่อสายซ้ำ/ต่อขั้วเดิม
- โหมดซ่อมบำรุง (มีตัวเลือกวินิจฉัย 5 ข้อพร้อมตัวหลอก)
- `schemaVersion: 1` ใน localStorage พร้อมแจ้งเตือนเมื่อแท็บอื่นแก้ข้อมูล และระบบส่งออก/นำเข้า JSON
- `TEACHER_MODE_DEFAULT = true` ใน `src/ui/app.js` (**เปลี่ยนเป็น `false` ก่อนให้นักเรียนใช้งาน**)

## 4. โครงสร้างโค้ด
| ไฟล์ | หน้าที่ |
|---|---|
| `src/core/formatters.js` | `escapeHtml` |
| `src/core/progress_io.js` | สถานะผ่านเอง/ใช้เฉลย, ส่งออก/นำเข้าความก้าวหน้า (pure) |
| `src/core/edit_history.js` | เลิกทำ/ทำซ้ำการเดินสาย (pure) |
| `src/core/lessons.js` | ข้อมูล 16 บทเรียน (`LESSONS`), แคตตาล็อกห้องเครื่องมือ (`TOOLROOM_CATALOG`), ใบเบิก |
| `src/core/lesson_guides.js` | คู่มือพื้นฐานของทั้ง 16 บทเรียน |
| `src/core/circuit_solver.js` | solver วงจร (BFS จาก L และ N), `gradeWiring`, วงจรกำลัง 3 เฟส, โจทย์ซ่อมบำรุง, คำนวณทิศทางกระแส |
| `src/ui/workbench_svg.js` | แผงมาตรฐาน |
| `src/ui/cabinet_svg.js` | ตู้คอนโทรล 2 ฝั่ง |
| `src/ui/diagram_svg.js` | Single Line Diagram |
| `src/ui/app.js` | state (`appState`), event, หน้า Home/แล็บ, localStorage |
| `tests/*.test.cjs` | เทสต์ 49 ตัวด้วย `node --test` (โหลด bundle ผ่าน `tests/load.cjs`) |

## 5. เป้าหมายถัดไป — พัฒนาสู่แนว WP Panel Designer WEB / WP SIM
รายละเอียดทั้งหมดและเช็กลิสต์ติดตามงานอยู่ใน **[`wp_panel_roadmap.md`](./wp_panel_roadmap.md)**
ภาพต้นแบบทั้ง 8 ภาพถูกเก็บไว้ใน **[`docs/references/`](./docs/references/README.md)** (ใช้อ้างอิงตอนออกแบบ UI/SVG)

เมื่อเริ่มเซสชันใหม่ ให้เริ่มที่ **เฟส 1** ของ `wp_panel_roadmap.md` ตามลำดับ:
1. **1.1–1.3 (CAD Studio Split-Screen):** เพิ่มแถบนำทางด้านซ้ายสีน้ำเงินเข้มสไตล์ CAD Studio, ย่อความสูง Header/Toolbar, และทำโหมด **Split-Screen** (ซ้าย: แผง/ตู้เดินสายจริง, ขวา: แท็บอ้างอิง `POWER` / `CIRCUIT` / `SLD` / `TERMINAL`)
2. **1.5–1.8 (IEC Sheet & Title Block):** เพิ่มกรอบกระดาษ A4 (`A–D`, `1–6`), Title Block มุมขวาล่าง, ป้าย `ON` สีเขียวบนอุปกรณ์ที่ทำงาน, ปุ่มมาร์กสาย (`#`), และแถบควบคุม `Play/Pause/Step/Stop` + ซูม
3. **1.12 (ไกด์เดินสายทีละขั้น):** แถบเลขขั้นตอน `POWER 1 2 3...` / `CIRCUIT 1 2 3...` เหนือพื้นที่เดินสาย พร้อมแก้คำใบ้ให้บอกหลักการก่อนค่อยเฉลยขั้ว

**ข้อควรระวังก่อนเริ่มเฟส 2–4:**
- **เฟส 2:** มัลติมิเตอร์เสมือน & แคลมป์มิเตอร์ (ลากสายวัดจิ้มขั้วได้จริง) + แท็บ `TERMINAL`, `ตารางสาย`, `อุปกรณ์ในตู้ (BOM)`
- **เฟส 3:** ภาพจำลองระบบจริง (เริ่มที่บท 04 ปั๊มน้ำ ถังล่าง/บน + ลูกลอย + หน้าตู้จำลอง)
- **เฟส 4:** Freeform Schematic CAD Editor และ 3D Cabinet Viewer (งานใหญ่ ควรแยกเป็นโครงการย่อย)

## 6. การตัดสินใจสำคัญที่ตกลงกันไว้
- **ไม่ทำฐานข้อมูล/บัญชีผู้ใช้ตอนนี้:** ใช้ localStorage + ส่งออก/นำเข้า JSON
- **โหมดครู (`teacherMode`) ไม่มีรหัสผ่าน:** ใช้ซ่อนปุ่มเฉลยเท่านั้น
- **สถานะการผ่าน:** `true` (ผ่านเอง) หรือ `'assisted'` (ใช้เฉลยช่วย) ไม่ลดระดับถ้าผ่านเองแล้ว
- **คอนแทคเตอร์ในตู้:** ใช้ SVG แบบเดียวกันทุกตัว เลิกใช้รูปถ่าย
- **ผลตรวจ:** ข้อที่ไม่ผ่านแต่ข้อความขึ้นว่าผ่าน ถูกทำเป็น `blocked` ผ่าน `normalizeGradeChecks`

## 7. ขั้นตอนแรกสำหรับเซสชันใหม่
1. อ่าน `AGENTS.md`, `HANDOFF.md` และ `wp_panel_roadmap.md`
2. รัน `npm run check` ยืนยันว่า 49/49 เทสต์ยังผ่าน
3. ถามยืนยันหรือเริ่มลงมือทำ **เฟส 1.1–1.3** (CAD Studio Sidebar + Compact Header + Split-Screen) แล้วอัปเดตติ๊ก `[x]` และ Progress Log ใน `wp_panel_roadmap.md` ทุกครั้งที่เสร็จแต่ละข้อ
