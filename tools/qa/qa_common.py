"""ส่วนกลางของสคริปต์ตรวจ: เปิดเซิร์ฟเวอร์ของสำเนาที่กำหนด และเปิด Chrome จริงผ่าน Playwright"""
import os, socket, subprocess, sys, time
from contextlib import contextmanager

for _s in (sys.stdout, sys.stderr):
    _s.reconfigure(encoding='utf-8', errors='replace')
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SCREENS = [(1280, 720, 'dark'), (1799, 1080, 'light'), (1800, 1080, 'light'), (1920, 1080, 'dark')]


@contextmanager
def server(root):
    """รัน scripts/serve.cjs ของ root บนพอร์ตว่าง แล้วคืน URL ปิดเฉพาะโปรเซสที่เปิดเอง"""
    script = os.path.join(os.path.abspath(root), 'scripts', 'serve.cjs')
    if not os.path.isfile(script):
        sys.exit('ไม่พบ ' + script)
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        port = s.getsockname()[1]
    proc = subprocess.Popen(['node', script, str(port)], stdout=subprocess.DEVNULL)
    try:
        for _ in range(50):
            if proc.poll() is not None:
                sys.exit('เซิร์ฟเวอร์ปิดตัวก่อนพร้อมใช้งาน')
            try:
                socket.create_connection(('localhost', port), 0.2).close()
                break
            except OSError:
                time.sleep(0.1)
        else:
            sys.exit('เซิร์ฟเวอร์ไม่พร้อมภายในเวลาที่กำหนด')
        yield f'http://localhost:{port}/'
    finally:
        proc.kill()
        proc.wait()


def chrome(p):
    # ต้องแสดงแถบเลื่อนจริง มิฉะนั้น headless จะซ่อนปัญหาหน้าล้น
    return p.chromium.launch(channel='chrome', headless=True, ignore_default_args=['--hide-scrollbars'])
