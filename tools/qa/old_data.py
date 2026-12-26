"""ตรวจข้อมูลเดิม: บันทึก/ส่งออกจากเวอร์ชันเก่า แล้วโหลดและนำเข้าในเวอร์ชันใหม่ (origin เดียวกัน)
ใช้: python tools/qa/old_data.py --old สำเนาเวอร์ชันเก่า [--new โฟลเดอร์]
"""
import argparse, json, sys
from playwright.sync_api import sync_playwright
from qa_common import REPO, chrome, server

a=argparse.ArgumentParser();a.add_argument('--old',required=True);a.add_argument('--new',default=REPO);a=a.parse_args()
F=[]
def ck(t,c,x=''):
    print('  ','ok' if c else 'FAIL',t,'' if c else str(x)[:300]);c or F.append(t)
with sync_playwright() as p:
    b=chrome(p);cx=b.new_context(viewport={'width':1920,'height':1080});pg=cx.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)));pg.on('dialog',lambda d:d.accept());ev=pg.evaluate
    with server(a.old) as url:
        pg.goto(url);ev("""()=>{LESSONS.forEach((l,i)=>{appState.wiresByLesson[l.id]=l.solutionWires.slice(0,i%3?undefined:4).map(w=>({...w}));if(i%2)appState.passedLessons[l.id]=true;if(i%4==0)appState.usedSolutionByLesson[l.id]=true});appState.passedLessons.dol=true;appState.lessonId='dol';appState.view='lab';appState.hintStep=5;savePersistedState()}""")
        K=ev("()=>localStorage.getItem('motor_control_sim_state_v1')");exp=ev("()=>JSON.stringify(buildProgressExport(JSON.parse(serializePersistedState()),new Date().toISOString()))")
    with server(a.new) as url2:
        # localStorage ผูกกับพอร์ต จึงคัดลอกค่าที่เวอร์ชันเก่าบันทึกไว้ไปยัง origin ใหม่ก่อนโหลดแอป
        pg.goto(url2);ev("k=>localStorage.setItem('motor_control_sim_state_v1',k)",K);url=url2
        pg.goto(url);cur=json.loads(ev("()=>serializePersistedState()"));o=json.loads(K)
        for k in('wiresByLesson','powerWiresByLesson','placedByLesson','cartByLesson','passedLessons','usedSolutionByLesson','lessonId','theme','hintStep'):ck('load '+k,cur.get(k)==o.get(k),(cur.get(k),o.get(k)))
        ck('guide 4 wires',ev("()=>evaluateWiringSteps(currentLesson(),currentWires()).steps.length")==5);ck('no legacy hint',pg.locator('.hint-box').count()==0)
        ev("()=>{resetProgressState();savePersistedState()}");ck('reset',ev("()=>Object.keys(appState.passedLessons).length")==0)
        ev("t=>{importProgressFromText(t,'old.json');renderApp()}",exp);cur=json.loads(ev("()=>serializePersistedState()"))
        for k in('wiresByLesson','passedLessons','usedSolutionByLesson'):ck('import '+k,cur[k]==o[k])
        e2=ev("()=>JSON.stringify(buildProgressExport(JSON.parse(serializePersistedState()),new Date().toISOString()))");ev("()=>resetProgressState()");ev("t=>importProgressFromText(t,'n.json')",e2);cur=json.loads(ev("()=>serializePersistedState()"));ck('round trip',all(cur[k]==o[k] for k in('wiresByLesson','passedLessons')))
        ev("()=>importProgressFromText('{bad','x.json')");ck('bad file keeps data',json.loads(ev("()=>serializePersistedState()"))['wiresByLesson']==o['wiresByLesson'])
        ck('js',not er,er)
    b.close()
print('FAILS',F)
sys.exit(1 if F else 0)
