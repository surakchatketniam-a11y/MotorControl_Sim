# แผนการพัฒนา: โหมดเลือกหยิบอุปกรณ์จัดแผงเอง (Component Assembly Mode)

## 1. เป้าหมายและขอบเขต (Scope)
เพิ่มความสามารถให้นักเรียน **เลือกหยิบอุปกรณ์มาวางบนแผงฝึกต่อสายตามบทเรียน** โดยผสานแนวทาง:
- **แบบที่ 1 (Slot / DIN Rail Snap)**: แผงเริ่มต้นมีเฉพาะแหล่งจ่ายไฟ `PWR (220VAC)` นักเรียนเลือกหยิบอุปกรณ์จากถาดอุปกรณ์ (Toolbox) มาวางลงช่องบนราง DIN Rail แถวบน/แถวล่าง (รองรับทั้ง **คลิก** และ **ลากวาง Drag & Drop**)
- **แบบที่ 3 (สลับโหมดได้ในทุกบทเรียน)**:
  - **โหมดอุปกรณ์พร้อม (`preset`)**: พฤติกรรมเหมือนปัจจุบันทุกประการ เหมาะสำหรับฝึกต่อสายพื้นฐาน
  - **โหมดจัดแผงเอง (`assembly`)**: นักเรียนต้องหยิบอุปกรณ์วางลงแผงก่อนแล้วจึงต่อสายและทดสอบวงจร
- **ยังไม่มีตัวหลอก (No Distractors)**: ถาดอุปกรณ์แสดงเฉพาะรายการอุปกรณ์ที่ต้องใช้ในบทเรียนนั้นๆ (ออกแบบโครงสร้างเผื่อรองรับตัวหลอกในอนาคตได้โดยไม่รื้อโค้ด)

> [!NOTE]
> ปฏิบัติตามกติกาใน `AGENTS.md`: ไม่ใช้ ES modules (ใช้ `var` และ `function` ระดับบนสุด), แยก pure logic ไว้ใน `src/core/` เพื่อทดสอบด้วย `node --test`, ผ่าน `escapeHtml` ทุกข้อความที่ render ลง HTML/SVG, รองรับ Desktop 1280px–1920px+ และเคารพ `prefers-reduced-motion`

---

## 2. การออกแบบประสบการณ์ใช้งาน (UX / UI Flow)

```mermaid
flowchart LR
    A["เปิดบทเรียน"] --> B{"เลือกโหมดฝึก"}
    B -->|"โหมดอุปกรณ์พร้อม (preset)"| C["แสดงอุปกรณ์ครบทุกตัว -> ต่อสายทันที"]
    B -->|"โหมดจัดแผงเอง (assembly)"| D["แสดงเฉพาะ PWR + ถาดอุปกรณ์ + ช่องว่าง (Ghost Slots)"]
    D --> E["คลิกหรือลากอุปกรณ์ลงแผง"]
    E --> F["ต่อสายไฟระหว่างขั้วของอุปกรณ์ที่วางแล้ว"]
    F --> G["เปิดเบรกเกอร์ทดสอบ / ตรวจวงจรอัตโนมัติ"]
```

### รายละเอียดการใช้งานหน้า Lab
1. **สวิตช์สลับโหมด (`Mode Switcher`)** บริเวณหัวแผงฝึกต่อสาย (`board-head`):
   - `[อุปกรณ์พร้อม]` / `[จัดแผงเอง]`
   - ค่าเริ่มต้นเป็น `preset` เพื่อไม่กระทบการใช้งานเดิม และบันทึกค่าลง `localStorage`
2. **ถาดอุปกรณ์ (`Component Toolbox`)** แสดงเหนือแผง SVG เฉพาะเมื่ออยู่ในโหมด `assembly`:
   - แสดงอุปกรณ์ที่วางได้ทั้งหมดของบทเรียน (ยกเว้น `PWR` ที่ติดตั้งตายตัวบนแผง)
   - แสดงตัวนับความคืบหน้า เช่น `ติดตั้งอุปกรณ์แล้ว 3 / 7 ชิ้น`
   - **คลิกอุปกรณ์ที่ยังไม่ได้วาง**: วางอุปกรณ์ลงช่องรางอัตโนมัติ (Snap เข้าพิกัดของบทเรียน)
   - **คลิกอุปกรณ์ที่วางแล้ว (เพื่อถอดออก)**: ถอดอุปกรณ์กลับเข้าถาด พร้อมลบสายไฟที่เชื่อมกับขั้วของอุปกรณ์นั้นอัตโนมัติ
   - **ลากวาง (Drag & Drop)**: ลากการ์ดอุปกรณ์จากถาดไปปล่อยที่ช่องว่างบนแผง SVG ได้
   - **ปุ่มช่วยสำหรับครู/ผู้เรียน**:
     - `วางอุปกรณ์ครบตามโจทย์` (Place All)
     - `ถอดอุปกรณ์ทั้งหมด` (Clear Board — เหลือเฉพาะ `PWR` และล้างสาย)
3. **ช่องว่างบนแผง SVG (`Ghost Slots`)**:
   - ในโหมด `assembly` ตำแหน่งที่ยังไม่ได้วางอุปกรณ์ จะวาดเป็นกรอบเส้นประโปร่งแสงพร้อมป้ายชนิดช่อง (เช่น `ช่องว่าง · แถวบน` หรือชื่อช่องย่อ) เพื่อให้นักเรียนเห็นตำแหน่งบนราง DIN Rail ชัดเจน
   - เมื่อเปิดเบรกเกอร์ (`powerOn === true`): ล็อกไม่ให้เพิ่มหรือถอดอุปกรณ์เพื่อความปลอดภัยตามหลักปฏิบัติงานไฟฟ้า (แจ้งเตือนให้ปิดเบรกเกอร์ก่อน)
4. **การทำงานร่วมกับปุ่ม `เฉลยสายทั้งหมด (Auto-Wire)`**:
   - หากกดเฉลยสายในโหมด `assembly` ระบบจะวางอุปกรณ์ให้ครบก่อนโดยอัตโนมัติ แล้วจึงเดินสายเฉลยให้

---

## 3. แผนการปรับแก้โค้ดรายไฟล์

### 3.1 [src/core/lessons.js](src/core/lessons.js)
ไม่ต้องแก้โครงสร้างข้อมูลเดิมของทั้ง 4 บทเรียน (`dol`, `fwd_rev`, `star_delta`, `water_pump`) แต่เพิ่ม pure helper functions:
- `getFixedComponentIds(lesson)`: คืนรายการอุปกรณ์ที่ติดแผงตั้งแต่ต้น (ค่าเริ่มต้น `['PWR']`)
- `getPlaceableComponents(lesson)`: คืนรายการอุปกรณ์ที่นักเรียนต้องหยิบวางเอง (ทุกตัวที่ไม่ใช่ `PWR`)
- `getEffectiveLesson(lesson, placedComponentIds)`:
  - สร้างออบเจ็กต์บทเรียนเฉพาะอุปกรณ์ที่วางอยู่บนแผงจริง (รวม `PWR` เสมอ)
  - กรอง `components`, `terminals`, `contacts`, `coils`, `lamps` เฉพาะที่สังกัดอุปกรณ์ที่วางอยู่แล้ว
  - สำหรับ `contacts` ตรวจสอบทั้ง `from` และ `to` ว่าขั้วอยู่ใน `validTerminals`

### 3.2 [src/core/circuit_solver.js](src/core/circuit_solver.js)
- **คงความเข้ากันได้ย้อนหลัง (Backward Compatible 100%)**:
  - `solveCircuit(lesson, wires, inputs, prevCoils, placedComponentIds)`:
    - หากส่ง `placedComponentIds` (array) เข้ามา ให้แปลงเป็น `activeLesson = getEffectiveLesson(lesson, placedComponentIds)` และกรอง `wires` เฉพาะเส้นที่ขั้วทั้งสองฝั่งมีอยู่จริงก่อนคำนวณ
    - หากไม่ส่ง `placedComponentIds` ทำงานเหมือนเดิมทุกประการ
  - `gradeWiring(lesson, wires, options)`:
    - รับ `options` (optional) เช่น `{ mode: 'assembly', placedComponentIds: [...] }`
    - หาก `mode === 'assembly'`:
      1. ตรวจ **ข้อ 0. การติดตั้งอุปกรณ์บนแผงครบถ้วนตามบทเรียน** — เทียบ `placedComponentIds` กับ `getPlaceableComponents(lesson)` หากขาดให้แสดงรายชื่ออุปกรณ์ที่ยังไม่ได้ติดตั้งใน `detail`
      2. ใช้ `effectiveLesson` ในการรัน `solveCircuit` ทุกเงื่อนไขของ `LESSON_GRADERS`

### 3.3 [src/ui/workbench_svg.js](src/ui/workbench_svg.js)
- อัปเดต `renderWorkbenchSvg(lesson, wires, sim, ui)`:
  - ตรวจสอบ `isAssembly = ui && ui.labMode === 'assembly'` และสร้างชุด `placedMap` จาก `ui.placedComponentIds`
  - **รางสายไฟแนวตั้ง (`getVerticalRiserChannels`)**: ใช้ `lesson.components` ชุดเต็ม เพื่อให้ตำแหน่งรางแนวตั้งคงที่ ไม่ขยับไปมาระหว่างหยิบอุปกรณ์วางทีละชิ้น
  - **กรอบอุปกรณ์**:
    - ถ้าวางแล้ว (หรืออยู่ในโหมด `preset`): วาดอุปกรณ์ตามปกติ
    - ถ้ายังไม่วาง (ในโหมด `assembly`): วาดกรอบเส้นประ `<g class="wb-slot-empty" data-drop-slot="...">` พร้อมข้อความแนะนำสั้นๆ
  - **ขั้วต่อสาย (`terminals`)**: วาดเฉพาะขั้วของอุปกรณ์ที่วางอยู่บนแผงแล้วเท่านั้น เพื่อไม่ให้คลิกต่อสายเข้าช่องว่างได้

### 3.4 [src/ui/app.js](src/ui/app.js)
- **State ใหม่ใน `appState`**:
  - `labMode`: `'preset'` | `'assembly'` (ค่าเริ่มต้น `'preset'`)
  - `placedByLesson`: `{ [lessonId]: ['PWR'] }` (สร้างผ่าน `createDefaultPlacedMap()`)
- **Persistence (`localStorage`)**:
  - เพิ่ม `labMode` และ `placedByLesson` ใน `serializePersistedState()` และ `applyPersistedStateJson()` พร้อม sanitize ตรวจสอบให้มีเฉพาะ `component.id` ที่มีจริงในบทเรียนและมี `'PWR'` เสมอ
- **ฟังก์ชันจัดการอุปกรณ์**:
  - `currentPlacedIds()`: คืนรายการ ID อุปกรณ์ที่วางอยู่ของบทเรียนปัจจุบัน (ถ้า `labMode === 'preset'` คืนครบทุกตัว)
  - `togglePlaceComponent(compId)`: ถ้าเบรกเกอร์เปิดอยู่ให้ไม่ทำรายการ; ถ้ายังไม่ได้วางให้เพิ่มเข้าแผง; ถ้าวางแล้วให้ถอดออกและลบสายไฟที่ต่ออยู่กับขั้วของ `compId` นั้นด้วย
  - `placeAllComponents()` และ `clearPlacedComponents()`
- **UI & Event Handling**:
  - เพิ่ม `renderModeSwitcher()` และ `renderToolboxHtml(lesson)` ใน `renderLabHtml()` (ทุกข้อความผ่าน `escapeHtml`)
  - เชื่อม event คลิก (`data-lab-mode`, `data-place-comp`, `data-action="place-all"`, `data-action="clear-board"`)
  - เชื่อม event Drag & Drop (`dragstart` บนการ์ดในถาด, `dragover`/`drop` บน `[data-drop-slot]` หรือแผง SVG)
  - อัปเดต `evaluateNow()` และปุ่ม `ตรวจวงจรอัตโนมัติ` ให้ส่ง `placedComponentIds` และ `labMode` เข้าสู่ `solveCircuit` / `gradeWiring`
  - อัปเดต `Auto-Wire`: หากอยู่ในโหมด `assembly` ให้เรียก `placeAllComponents()` ก่อนเดินสายเฉลย

### 3.5 [styles/workbench.css](styles/workbench.css)
- เพิ่มสไตล์สำหรับ:
  - `.mode-switcher` และ `.mode-btn[aria-pressed="true"]`
  - `.toolbox-panel`, `.toolbox-head`, `.toolbox-grid`, `.toolbox-chip` (สถานะปกติ / `.is-placed` / `:disabled` เมื่อเปิดเบรกเกอร์)
  - `.wb-slot-empty` (กรอบเส้นประบน SVG) และ `.wb-slot-empty.is-drag-over` (ไฮไลต์ตอนลากอุปกรณ์มาจ่อ)
- รองรับทั้งธีม `dark` และ `light`, หน้าจอ Desktop 1280px–1920px+ และเคารพ `@media (prefers-reduced-motion: reduce)`

---

## 4. แผนการตรวจสอบและทดสอบ (Verification Plan)

### 4.1 Automated Unit Tests (`node --test`)
เพิ่มเคสทดสอบใน [tests/circuit_solver.test.cjs](tests/circuit_solver.test.cjs):
1. **Backward Compatibility**: เทสต์เดิมทั้งหมดต้องผ่าน 100% โดยไม่ต้องแก้ signature เดิม
2. **Effective Lesson Filtering**: ตรวจสอบ `getEffectiveLesson` เมื่อวางเฉพาะ `['PWR', 'F2', 'S1']` ว่าไม่มีขั้ว/คอยล์ของ `K1` หรือหลอดไฟ `H1–H3`
3. **Simulation with Partial Components**: เมื่อต่อสายบางส่วนแต่ยังไม่ได้วาง `K1` การกด START ต้องไม่ทำให้ `coils.K1` เป็น `true`
4. **Grading in Assembly Mode (Incomplete)**: เมื่อวางอุปกรณ์ไม่ครบ `gradeWiring(..., { mode: 'assembly', placedComponentIds })` ต้องไม่ผ่านข้อ 0 และระบุรายชื่ออุปกรณ์ที่ขาด
5. **Grading in Assembly Mode (Complete)**: เมื่อวางอุปกรณ์ครบทุกตัว + ใช้ `solutionWires` ของทั้ง 4 บทเรียน ต้องผ่านครบ 100%
6. **SVG Renderer in Assembly Mode**: ตรวจสอบว่า `renderWorkbenchSvg` แสดง `wb-slot-empty` สำหรับอุปกรณ์ที่ยังไม่วาง และไม่เรนเดอร์ `data-term` ของอุปกรณ์ที่ยังไม่วาง

### 4.2 Build & Manual Verification
1. รัน `node scripts/build.cjs` เพื่อสร้าง `src/bundle.js`
2. รัน `node --test` ให้ผ่านทุกเคส
3. ทดสอบบนเบราว์เซอร์ (Desktop 1280px+ ทั้ง Dark/Light theme):
   - สลับไปมาระหว่างโหมด `อุปกรณ์พร้อม` ↔ `จัดแผงเอง` ในทุกบทเรียน
   - คลิกหยิบวาง / ลากวาง / คลิกถอดอุปกรณ์ และตรวจว่าสายไฟที่ผูกกับอุปกรณ์ที่ถูกถอดหายไปอย่างสะอาด
   - ทดสอบล็อกการเพิ่ม/ถอดอุปกรณ์เมื่อเบรกเกอร์เปิด
   - ทดสอบปุ่ม `ตรวจวงจรอัตโนมัติ` ทั้งตอนวางไม่ครบและวางครบ
   - รีเฟรชหน้าเว็บเพื่อยืนยันว่า `localStorage` จำโหมดและอุปกรณ์ที่วางไว้ถูกต้อง
