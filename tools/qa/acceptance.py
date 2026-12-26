"""ตรวจรับรวม: ใช้งาน DOL ต่อเนื่องแบบนักเรียน + ข้อมูลหลังรีโหลด + ทั้ง 16 บททุกมุมมอง
ใช้: python tools/qa/acceptance.py [--root โฟลเดอร์] [--screen 0-3]   (ไม่ระบุจอ = ครบ 4 จอ)
"""
import argparse, sys, traceback
from playwright.sync_api import sync_playwright
from qa_common import REPO, SCREENS, chrome, server


def run(root, W, H, th):
    F=[];n=0
    def ck(t,c,x=''):
        nonlocal n;n+=1
        if not c:F.append(t);print('  FAIL',t,str(x)[:500])
    print('==',W,H,th)
    with server(root) as url, sync_playwright() as p:
        b=chrome(p)
        try:
            cx=b.new_context(viewport={'width':W,'height':H},accept_downloads=True);pg=cx.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)));pg.on('dialog',lambda d:d.accept());pg.goto(url);ev=pg.evaluate
            cl=lambda q:pg.locator(q).first.click(timeout=4000);term=lambda t:pg.locator(f'[data-term="{t}"] .wb-pin-hit').click(timeout=4000);A=lambda k:ev(f'()=>appState.{k}');wires=lambda:ev('()=>currentWires()');sel=lambda v:pg.locator('[data-lesson-select]').select_option(v)
            mv=lambda:pg.locator('.meter-value').inner_text();act=lambda a:cl(f'[data-action="{a}"]')
            ev("t=>{appState.view='lab';appState.theme=t;switchLesson('dol');appState.boardStyle='schematic';appState.labMode='preset';renderApp()}",th)
            # 1 lesson switching via dropdown
            h0=pg.locator('h1').inner_text();term('L');term('F2_95');sel('fwd_rev');ck('1 switch',A('lessonId')=='fwd_rev' and len(wires())==0 and pg.locator('h1').inner_text()!=h0);sel('dol');ck('1 back keeps wires',len(wires())==1);act('undo-wiring');ck('1 undo',len(wires())==0)
            # 2 daisy: equivalent wiring, different order from the reference
            alt=ev("""()=>{const l=currentLesson(),m={};l.solutionWires.forEach(w=>{const n=getWireNetNumber(w,buildReferenceNetMap(l));(m[n]=m[n]||new Set()).add(w.from);m[n].add(w.to)});const o=[];Object.values(m).forEach(q=>{const a=[...q].sort((x,y)=>x.slice(-2)<y.slice(-2)?-1:1);for(let i=1;i<a.length;i++)o.push([a[i-1],a[i]])});return o}""")
            ref={tuple(sorted((w['from'],w['to']))) for w in ev('()=>currentLesson().solutionWires')};print('  alt wires',len(alt),'differ from ref',sum(tuple(sorted(x)) not in ref for x in alt))
            pts=[]
            for i,(a,c) in enumerate(alt):term(a);term(c)
            ck('2 all wired',len(wires())==len(alt),len(wires()));g=ev('()=>evaluateWiringSteps(currentLesson(),currentWires())');ck('2 guide 5/5','5/5' in pg.locator('.guided-panel').inner_text(),pg.locator('.guided-panel').inner_text())
            act('grade');ck('2 grade',A('gradeResult.allPassed'),A('gradeResult'));ck('2 self pass',ev("()=>getPassState(appState.passedLessons,'dol')"))
            print('  pass state',ev("()=>JSON.stringify(appState.passedLessons)"))
            if ev('()=>!appState.showDiagram') and W>=1800:cl('[data-toggle-diagram]');ck('split',ev('()=>getDiagramViewMode()')=='split')
            # 3 delete via number tag + undo/redo
            cl('[data-toggle-net-numbers]') if pg.locator('[data-toggle-net-numbers]').count() else ev("()=>{appState.showNetNumbers=true;renderApp()}")
            k=len(wires());pg.locator('.wb-net-badge').first.click(timeout=4000);ck('3 selected',A('selectedWireIndex') is not None);pg.keyboard.press('Delete');ck('3 deleted',len(wires())==k-1);pg.keyboard.press('Control+z');ck('3 undo',len(wires())==k);pg.keyboard.press('Control+y');ck('3 redo',len(wires())==k-1);act('undo-wiring')
            # 4 start stop
            cl('[data-toggle-power]');cl('[data-ctrl=start]');pg.wait_for_timeout(300);ck('4 latch',A('coils.K1')and A('startPressed')is False);cl('[data-ctrl=stop]');pg.wait_for_timeout(300);ck('4 stop',not A('coils.K1'));cl('[data-ctrl=start]');pg.wait_for_timeout(300);cl('[data-ctrl=overload]');ck('4 ovl',not A('coils.K1') and A('powerOn') and not A('breakerTrip'));cl('[data-ctrl=overload]');ck('4 no self start',not A('coils.K1'))
            # 5 trip while running, fix, reopen
            cl('[data-toggle-power]');term('S2_4');term('N');cl('[data-toggle-power]');ck('5 standby ok',A('powerOn'));cl('[data-ctrl=start]');pg.wait_for_timeout(300);ck('5 trip',not A('powerOn') and A('breakerTrip.active'));ck('5 notice',pg.locator('[data-breaker-trip-notice]').count()==1);act('undo-wiring');ck('5 fixed wires',len(wires())==k);cl('[data-toggle-power]');cl('[data-ctrl=start]');pg.wait_for_timeout(300);ck('5 runs again',A('coils.K1') and pg.locator('[data-breaker-trip-notice]').count()==0)
            # 6 open circuit by removing coil neutral & measure
            cl('[data-toggle-power]');sv=wires();ev("""()=>{const w=currentWires().filter(x=>x.from!=='K1_A2'&&x.to!=='K1_A2');beginUndoTxn();setCurrentWires(w);renderApp()}""");cl('[data-toggle-meter]');term('K1_A2');term('N');ck('6 off',mv().find('0 VAC')<0,mv());cl('[data-toggle-power]');cl('[data-toggle-start-hold]');pg.wait_for_timeout(300);v=mv();ck('6 value',(v=='220 VAC') ,v+str(alt));ck('6 K1 off',not A('coils.K1'));ck('6 wires same',len(wires())<k)
            cl('[data-toggle-meter]');ck('6 hold released',not A('startPressed'));cl('[data-toggle-power]');act('undo-wiring');ck('6 undo',len(wires())==k)
            # 7 troubleshooting all faults with the meter
            if A('showDiagram'):cl('[data-toggle-diagram]')
            cl('[data-lab-mode=troubleshoot]');M={'dol_latch_open':('K1_13','K1_14','220 VAC',0),'dol_f2_nc_open':('F2_95','F2_96','220 VAC',1),'dol_k1_coil_open':('K1_A1','K1_A2','220 VAC',1),'dol_s1_nc_open':('S1_1','S1_2','220 VAC',1)}
            for i in range(4):
                f=ev('()=>currentActiveFault(currentLesson()).id');a,c,v,hd=M[f]
                if A('tsProbeMode')!='two_point':cl('[data-ts-probe-mode=two_point]')
                cl('[data-toggle-power]');term(a);term(c)
                if hd:cl('[data-toggle-start-hold]')
                ck('7 '+f,mv()==v,mv());cl(f'[data-pick-diagnosis="{f}"]');act('submit-diagnosis');ck('7 repaired '+f,A('faultRepaired'))
                if hd:cl('[data-toggle-start-hold]')
                cl('[data-ctrl=start]');pg.wait_for_timeout(280);ck('7 runs '+f,A('coils.K1'));act('next-fault');ck('7 next',not A('powerOn'))
            # 8 assembly, cabinet
            cl('[data-lab-mode=assembly]');act('teacher-requisition');ck('8 approved',ev('()=>isRequisitionApproved(currentLesson())'));cl('[data-toggle-power]');cl('[data-ctrl=start]');pg.wait_for_timeout(280);ck('8 runs',A('coils.K1'));act('reopen-toolroom');ck('8 off',not A('powerOn'))
            cl('[data-lab-mode=preset]');cl('[data-board-style=cabinet]');act('autowire-power') if pg.locator('[data-action=autowire-power]').count() else act('autowire');act('grade');print('  cabinet grade',A('gradeResult.allPassed'),ev("()=>JSON.stringify([appState.passedLessons,appState.usedSolutionByLesson])"))
            # 9 reload + home
            b4=ev("()=>JSON.stringify([appState.wiresByLesson,appState.powerWiresByLesson,appState.passedLessons])");pg.reload();ck('9 reload',ev("()=>JSON.stringify([appState.wiresByLesson,appState.powerWiresByLesson,appState.passedLessons])")==b4);ck('9 safe',not A('powerOn') and not A('startPressed') and not A('meterMode'));cl('[data-go-home]');ck('9 home',A('view')=='home')
            # 10 all lessons sweep
            pg.emulate_media(reduced_motion='reduce');bad=[];wrap={};cnt=0
            for t in('dark','light'):
              for l in ev('()=>LESSONS.map(l=>l.id)'):
                for nm,js in(('board',''),('cabinet',"appState.boardStyle='cabinet'"),('diagram','appState.showDiagram=true'),('toolroom',"appState.labMode='assembly';appState.requisitionApprovedByLesson={}"),('repair',"appState.labMode='troubleshoot'")):
                  r=ev("""([l,t,js])=>{switchLesson(l);Object.assign(appState,{theme:t,view:'lab',boardStyle:'schematic',labMode:'preset',showDiagram:false,selectorMode:'OFF'});new Function(js)();setCurrentWires&&appState.labMode==='preset'&&setCurrentWires(currentLesson().solutionWires.map(w=>({...w})));appState.powerOn=true;renderApp();const d=document.documentElement;scrollTo(0,1e6);const g=document.querySelector('.board-panel').getBoundingClientRect();const o={hs:d.scrollWidth-d.clientWidth,bot:Math.round(g.bottom-d.clientHeight),wrap:Math.max(0,...[...document.querySelectorAll('.svg-wrap')].map(e=>e.scrollWidth-e.clientWidth)),svg:document.querySelectorAll('.board-panel svg').length,trip:!!appState.breakerTrip,mode:getDiagramViewMode(),bad:/undefined|NaN|\\[object/.test(document.getElementById('appRoot').innerHTML)};scrollTo(0,0);return o}""",[l,t,js]);cnt+=1
                  if r['hs']>0 or r['bot']>0 or r['trip'] or r['bad'] or (r['mode']=='split')!=(l=='dol' and nm=='diagram' and W>=1800):bad.append((l,nm,t,r))
                  if r['wrap']>0:wrap[nm]=max(wrap.get(nm,0),r['wrap'])
            ck('10 sweep',not bad,bad[:4]);print('  sweep views',cnt,'inner scroll px',wrap)
            # 11 each lesson auto-wire + grade by buttons
            for l in ev('()=>LESSONS.map(l=>l.id)'):
                ev("l=>{switchLesson(l);Object.assign(appState,{boardStyle:'schematic',labMode:'preset',showDiagram:false});setCurrentWires([]);renderApp()}",l);act('autowire');act('grade');ck('11 '+l,A('gradeResult.allPassed'))
            ck('js errors',not er,er)
        except Exception as e:
            print('EXC',str(e)[:600],traceback.format_exc()[-300:]);F.append('exc')
        finally:
            b.close()
    print('checks',n,'FAILS',F)
    return F


if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--root',default=REPO);a.add_argument('--screen',type=int,choices=range(4));a=a.parse_args()
    bad=[f for s in (SCREENS if a.screen is None else [SCREENS[a.screen]]) for f in run(a.root,*s)]
    sys.exit(1 if bad else 0)
