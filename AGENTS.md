# กติกาการพัฒนา MotorControl_Sim (Wiring Lab)

- แก้ซอร์สโค้ดใน `src/` และ `styles/` เท่านั้น แล้วรัน `node scripts/build.cjs` เพื่อสร้าง `src/bundle.js`
- ไม่ใช้ ES modules: ไฟล์ใน `src/` ต่อกันเป็นสคริปต์ธรรมดา ใช้ `var` และ `function` ระดับบนสุด
- แยก pure circuit solver (`src/core/circuit_solver.js`) และข้อมูลบทเรียน (`src/core/lessons.js`) ออกจาก DOM เพื่อทดสอบด้วย `node --test` ได้ครบทุกกรณี
- ทุกข้อความที่แสดงใน HTML/SVG ต้องผ่าน `escapeHtml`
- รองรับการเรียนบน Desktop หน้าจอใหญ่ (1280px–1920px+) และเคารพ `prefers-reduced-motion`
- ไม่ commit หรือ push จนกว่าผู้ใช้จะสั่ง
