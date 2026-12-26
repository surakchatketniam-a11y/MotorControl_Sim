"""ตรวจหน้าตาบท DOL: คอนทราสต์ปุ่มกระแส วงมิเตอร์/ไกด์ไม่ทับชื่อขั้ว ไกด์ในตู้ ผลตรวจ และโหมดคู่ไม่ล้นจอ
ใช้: python tools/qa/dol_layout.py [--root โฟลเดอร์] [--screen 0-3] [--shots โฟลเดอร์เก็บภาพ]
ผลที่ทราบอยู่แล้วก่อนรับงาน H ดูใน tools/qa/README.md
"""
import argparse, os, sys
from playwright.sync_api import sync_playwright
from qa_common import REPO, SCREENS, chrome, server

CON="""()=>{const e=document.querySelector('[data-toggle-flow]');const cv=document.createElement('canvas');cv.width=cv.height=1;const x=cv.getContext('2d',{willReadFrequently:true});const ch=[];for(let q=e;q;q=q.parentElement)ch.unshift(getComputedStyle(q).backgroundColor);x.fillStyle='#fff';x.fillRect(0,0,1,1);ch.forEach(c=>{x.fillStyle=c;x.fillRect(0,0,1,1)});const b=[...x.getImageData(0,0,1,1).data];x.fillStyle=getComputedStyle(e).color;x.fillRect(0,0,1,1);const f=[...x.getImageData(0,0,1,1).data];const l=c=>{const[a,g,h]=c.slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*a+.7152*g+.0722*h};const p=l(f),q=l(b);return +((Math.max(p,q)+.05)/(Math.min(p,q)+.05)).toFixed(2)}"""
GEO="""()=>{const out=[];const T=[...document.querySelectorAll('.board-panel g.wb-term')].map(g=>{const t=g.querySelector('text.wb-term-label');const b=t.getBBox();const fs=parseFloat(getComputedStyle(t).fontSize);const base=+t.getAttribute('y');return{id:g.dataset.term,x0:b.x,x1:b.x+b.width,y0:base-fs*.74,y1:base+(/[()]/.test(t.textContent)?fs*.2:0)}});
document.querySelectorAll('.board-panel .wb-pin-meter-ring,.board-panel .wb-pin-guide-ring').forEach(c=>{const x=+c.getAttribute('cx'),y=+c.getAttribute('cy'),r=+c.getAttribute('r')+parseFloat(getComputedStyle(c).strokeWidth)/2;T.forEach(t=>{const dx=Math.max(t.x0-x,0,x-t.x1),dy=Math.max(t.y0-y,0,y-t.y1);const d=Math.hypot(dx,dy);if(d<r-.05)out.push(['ring',c.closest('g.wb-term').dataset.term,t.id,+(r-d).toFixed(1)])})});
document.querySelectorAll('.board-panel .wb-meter-tag-bg').forEach(c=>{const b=c.getBBox();T.forEach(t=>{const ox=Math.min(t.x1,b.x+b.width)-Math.max(t.x0,b.x),oy=Math.min(t.y1,b.y+b.height)-Math.max(t.y0,b.y);if(ox>.3&&oy>.3)out.push(['tag',c.closest('g.wb-term').dataset.term,t.id,+ox.toFixed(1),+oy.toFixed(1)])})});return out}"""


def run(root, I, shots):
    W,H,_=SCREENS[I];F=[]
    def ck(t,c,x=''):
        if not c:F.append(t);print('  FAIL',t,str(x)[:700])
    print('==',W,H)
    with server(root) as url, sync_playwright() as p:
        b=chrome(p)
        try:
            pg=b.new_page(viewport={'width':W,'height':H});er=[];pg.on('pageerror',lambda e:er.append(str(e)));pg.goto(url);ev=pg.evaluate
            def shot(name):
                if shots:
                    os.makedirs(shots,exist_ok=True);pg.locator('.board-panel').screenshot(path=os.path.join(shots,f'{name}_{W}.png'))
            for th in('light','dark'):
                ev("t=>{appState.view='lab';appState.theme=t;switchLesson('dol');Object.assign(appState,{boardStyle:'schematic',labMode:'preset',showDiagram:false,showCurrentFlow:true,meterMode:false});setCurrentWires([]);renderApp()}",th);pg.wait_for_timeout(250);c1=ev(CON);pg.locator('[data-toggle-flow]').hover();pg.wait_for_timeout(300);c2=ev(CON);print('  G1',th,c1,c2);ck('G1 '+th,min(c1,c2)>=4.5)
                # G4
                for st in('schematic','cabinet'):
                    bad={};ids=ev('()=>currentLesson().terminals.map(t=>t.id)')
                    for i,a in enumerate(ids):
                        ev("([s,a,c,k])=>{Object.assign(appState,{boardStyle:s,meterMode:true,meterRedTerm:a,meterBlackTerm:c,guideExpanded:true,guideHintLevel:3,guideStepIndex:k%5});renderApp()}",[st,a,ids[(i+1)%len(ids)],i])
                        for o in ev(GEO):bad[tuple(o)]=1
                    print('  G4',th,st,len(ids),list(bad)[:14]);ck(f'G4 {st}',not bad)
                if th=='light':
                    ev("()=>{Object.assign(appState,{boardStyle:'schematic',meterRedTerm:'K1_13',meterBlackTerm:'F2_95',guideStepIndex:2});renderApp()}");shot('board');ev("()=>{appState.boardStyle='cabinet';renderApp()}");shot('cabinet')
                # G2
                ev("()=>{Object.assign(appState,{meterMode:false,boardStyle:'cabinet'});setCurrentWires(currentLesson().solutionWires.slice(0,3).map(w=>({...w})));renderApp()}");ck('G2',pg.locator('.hint-box').count()==0 and pg.locator('[data-action=hint]').count()==0);n=pg.locator('.cabinet-guide-note');ck('G2 note',n.is_visible());n.locator('button').click();ck('G2 back',ev('()=>appState.boardStyle')=='schematic' and pg.locator('.guided-panel').count()==1 and ev('()=>currentWires().length')==3)
                # G3
                for sd in(False,True):
                  for k in(0,3,8,12,14):
                    ev("([k,sd])=>{appState.showDiagram=sd&&innerWidth>=1800;setCurrentWires(currentLesson().solutionWires.filter((_,i)=>i<k).map(w=>({...w})));renderApp()}",[k,sd]);pg.locator('[data-action=grade]').click();r=ev("()=>{const g=document.querySelector('.grade-box'),l=g.querySelector('li'),a=g.getBoundingClientRect(),q=l.getBoundingClientRect(),d=document.documentElement;return{h:a.height,cls:l.className,vis:q.bottom<=a.bottom+1&&q.top>=a.top,liH:q.height,t:g.querySelector('h3').innerText,mode:getDiagramViewMode(currentLesson()),fail:appState.gradeResult.checks.filter(c=>!c.pass&&!c.blocked).length,hs:d.scrollWidth-d.clientWidth}}")
                    ck(f'G3 first {k}',r['fail']==0 or r['cls']=='fail',r);ck('hs',r['hs']<=0)
                    if r['mode']=='split':ck(f'G3 split {k}',r['h']<=108.5 and r['vis'],r)
                    if k==8:print('  G3',r)
                # tight
                if W>=1800:
                    for trip in(0,1):
                        ev("()=>{appState.showDiagram=true;appState.showNetNumbers=true;appState.showCurrentFlow=true;Object.assign(appState,{meterMode:true,meterRedTerm:'L',meterBlackTerm:'N',guideExpanded:true,guideHintLevel:3});setCurrentWires(currentLesson().solutionWires.slice(0,8).map(w=>({...w})));renderApp()}");pg.locator('[data-action=grade]').click()
                        if trip:ev("()=>{setCurrentWires(currentWires().concat({from:'L',to:'N',color:'live'}));renderApp()}");pg.locator('[data-toggle-power]').first.click()
                        m=0
                        for g in range(5):
                            ev("g=>{appState.guideStepIndex=g;renderApp()}",g);m=max(m,ev("()=>{const d=document.documentElement;return Math.max(d.scrollHeight-d.clientHeight,Math.round(document.querySelector('.board-panel').getBoundingClientRect().bottom-d.clientHeight))}"))
                        print('  tight trip',trip,ev('()=>!!(appState.breakerTrip&&appState.breakerTrip.active)'),'overflow',m);ck('tight',m<=0)
                    ev("()=>{appState.breakerTrip=null;appState.showDiagram=false;appState.showNetNumbers=false}")
                ck('js',not er,er)
        except Exception as e:
            print('EXC',str(e)[:700]);F.append('exc')
        finally:
            b.close()
    print('FAILS',sorted(set(F)))
    return F


if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--root',default=REPO);a.add_argument('--screen',type=int,choices=range(4));a.add_argument('--shots');a=a.parse_args()
    bad=[f for i in (range(4) if a.screen is None else [a.screen]) for f in run(a.root,i,a.shots)]
    sys.exit(1 if bad else 0)
