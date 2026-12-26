"""วัดโหมดคู่ของ DOL ในกรณีแน่นที่สุด (งาน H): ทุกอย่างเปิดพร้อมกัน + Trip จาก L ชน N
ใช้: python tools/qa/split_fit.py [--root โฟลเดอร์]
แต่ละแถว: ระยะห่างจากขอบล่าง (ค่าลบ = ล้น), ส่วนที่ต้องเลื่อนแนวตั้ง, แนวนอน  เกณฑ์: ห่างอย่างน้อย 8px และไม่มีการเลื่อน
"""
import argparse, sys
from playwright.sync_api import sync_playwright
from qa_common import REPO, chrome, server

a=argparse.ArgumentParser();a.add_argument('--root',default=REPO);a=a.parse_args();bad=0
SETUP="""([t,k])=>{appState.view='lab';appState.theme=t;switchLesson('dol');appState.breakerTrip=null;appState.gradeResult=null;Object.assign(appState,{powerOn:false,boardStyle:'schematic',labMode:'preset',showDiagram:true,showNetNumbers:true,showCurrentFlow:true,meterMode:true,meterRedTerm:'L',meterBlackTerm:'N',guideExpanded:true,guideHintLevel:3,guideStepIndex:k});setCurrentWires(currentLesson().solutionWires.slice(0,8).concat({from:'L',to:'N',color:'live'}));renderApp()}"""
MEASURE="""()=>{const d=document.documentElement,g=document.querySelector('.grade-box'),q=g.querySelector('li').getBoundingClientRect(),b=g.getBoundingClientRect();return{gap:Math.round(d.clientHeight-document.querySelector('.board-panel').getBoundingClientRect().bottom),v:d.scrollHeight-d.clientHeight,h:d.scrollWidth-d.clientWidth,first:q.bottom<=b.bottom+1,trip:!!(appState.breakerTrip&&appState.breakerTrip.active),mode:getDiagramViewMode(currentLesson())}}"""
with server(a.root) as url, sync_playwright() as p:
    b=chrome(p)
    for W in (1800,1920):
        pg=b.new_page(viewport={'width':W,'height':1080});pg.goto(url)
        for th in ('light','dark'):
            for k in range(5):
                for sel in (False,True):
                    pg.evaluate(SETUP,[th,k]);pg.locator('[data-toggle-power]').first.click();pg.locator('[data-action=grade]').click()
                    if sel:pg.evaluate("()=>{appState.selectedWireIndex=2;renderApp()}")
                    r=pg.evaluate(MEASURE)
                    if not r['trip'] or r['mode']!='split':sys.exit(f'ตั้งสถานะทดสอบไม่สำเร็จ {r}')
                    ok=r['gap']>=8 and r['v']<=0 and r['h']<=0 and r['first'];bad+=not ok
                    print('ok  ' if ok else 'FAIL',W,th,'ขั้น',k+1,'เลือกสาย' if sel else 'ไม่เลือกสาย','ห่าง',r['gap'],'เลื่อนตั้ง',r['v'],'เลื่อนนอน',r['h'],'เห็นข้อแรก',r['first'])
        pg.close()
    b.close()
print('FAILS',bad)
sys.exit(1 if bad else 0)
