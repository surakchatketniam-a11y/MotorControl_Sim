# เครื่องมือตรวจงาน (QA)

ใช้ตรวจงานในเบราว์เซอร์จริงและเทียบกับเวอร์ชันก่อน ไม่ได้รวมใน bundle และไม่ถูกเรียกจาก `npm run check`

ต้องมี Node.js, Google Chrome และ Python ที่ติดตั้ง Playwright (`python -m pip install playwright`) ทุกคำสั่งรันจากโฟลเดอร์โปรเจกต์ สคริปต์เลือกพอร์ตว่างเองและปิดเซิร์ฟเวอร์ที่เปิดเมื่อจบ จบด้วย exit code 0 เมื่อผ่านทุกข้อ

| คำสั่ง | ตรวจอะไร |
|---|---|
| `python tools/qa/acceptance.py` | ใช้งาน DOL ต่อเนื่องและครบ 16 บทใน 4 ขนาดจอ |
| `python tools/qa/dol_layout.py` | คอนทราสต์ปุ่มกระแส วงมิเตอร์/ไกด์ ผลตรวจ และโหมดคู่ |
| `python tools/qa/split_fit.py` | โหมดคู่ไม่ล้นจอเมื่อเปิดทุกอย่างพร้อม Trip (H-01 บางส่วน, H-02, H-03) |
| `python tools/qa/old_data.py --old <สำเนาเก่า>` | ข้อมูลที่บันทึกและส่งออกจากเวอร์ชันเก่ายังใช้ได้ |
| `node tools/qa/compare_core.cjs <สำเนาเก่า>` | ตัวจำลอง มิเตอร์ และผลตรวจให้ผลเท่าเดิม |

`acceptance.py` และ `dol_layout.py` รับ `--screen 0-3` เพื่อตรวจจอเดียว (1280×720, 1799×1080, 1800×1080, 1920×1080) สคริปต์ Python รับ `--root <โฟลเดอร์>` เพื่อตรวจสำเนาอื่น ยกเว้น `old_data.py` ที่ใช้ `--new`

## สร้างสำเนาเวอร์ชันเก่า

```powershell
git worktree add --detach ../MotorControl_old dcddbcc
```

ใช้ `dcddbcc` กับ `compare_core.cjs` และ `09e34be` (ก่อนงาน A) กับ `old_data.py` เสร็จแล้วลบสำเนาด้วย

```powershell
git worktree remove ../MotorControl_old
```

## ผลที่ทราบอยู่แล้วก่อนรับงาน H

- `split_fit.py` ไม่ผ่าน 40/40 กรณี
- `dol_layout.py` ไม่ผ่านข้อ `tight` ที่จอ 1800 และ 1920 (G-N01)
- `dol_layout.py` ไม่ผ่านข้อ `G3 split` ที่จอ 1800 เพราะข้อ [แก้] แรกเลยขอบกล่องผลตรวจ 9px ข้อความยังอ่านได้แต่ชิดขอบล่าง

ทุกข้อต้องผ่านหลังแก้งาน H ต้นแบบที่ทดลองไว้ผ่านทั้งสองสคริปต์แล้ว
