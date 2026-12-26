// เทียบผล solver, มิเตอร์สองจุด และ gradeWiring ระหว่างสองเวอร์ชันด้วยวงจรสุ่ม (seed คงที่)
// ใช้: node tools/qa/compare_core.cjs <สำเนาเก่า> [สำเนาใหม่]
// ทั้งสองเวอร์ชันต้องมี measureTwoPointVoltage (ตั้งแต่ commit dcddbcc)
const path=require('path');
const oldDir=process.argv[2],newDir=process.argv[3]||path.join(__dirname,'..','..');
if(!oldDir){console.error('ใช้: node tools/qa/compare_core.cjs <สำเนาเก่า> [สำเนาใหม่]');process.exit(2)}
const L=d=>require(path.resolve(d,'tests','load.cjs')).loadSim();const A=L(oldDir),B=L(newDir);
const J=x=>JSON.parse(JSON.stringify(x));let s=5;const R=n=>(s=(s*1103515245+12345)&0x7fffffff)%n;
let n=0,bad=0,st={};for(const l0 of A.LESSONS){const l=J(l0),T=l.terminals.map(t=>t.id),F=[null,...(A.getFaultsForLesson?J(A.getFaultsForLesson(l)):[])];
 const cf=[null,...l.contacts.map(c=>({type:'contact_open',contactId:c.id})),...l.coils.map(c=>({type:'coil_open',coilId:c.id}))];
 for(let i=0;i<1500;i++){let w=J(l.solutionWires).filter(()=>R(10)>1);for(let k=R(3);k--;)w.push({from:T[R(T.length)],to:T[R(T.length)]});w=w.filter(x=>x.from!==x.to);const inp={powerOn:R(9)>0,startPressed:!!R(2),stopPressed:!R(5),overloadTripped:!R(6),selectorMode:['MAN','OFF','AUTO'][R(3)]};const f=cf[R(cf.length)];
 const o={fault:f,tripped:!R(15)};if(!R(3))o.placedComponentIds=l.components.map(c=>c.id).filter(()=>R(6)>0);
 const sa=A.solveCircuit(l,w,inp,{},o.placedComponentIds||null,f),sb=B.solveCircuit(l,w,inp,{},o.placedComponentIds||null,f);if(JSON.stringify(sa)!==JSON.stringify(sb))bad++;
 for(let k=0;k<4;k++){const r=T[R(T.length)],b=T[R(T.length)];const x=JSON.stringify(A.measureTwoPointVoltage(l,w,inp,sa,r,b,o)),y=JSON.stringify(B.measureTwoPointVoltage(l,w,inp,sb,r,b,o));n++;const q=JSON.parse(x);st[q.status+(q.voltage??'')]=(st[q.status+(q.voltage??'')]||0)+1;if(x!==y&&bad++<3)console.log(l.id,x,y)}}}
console.log('meter old/new',n,'bad',bad,JSON.stringify(st));let g=0;for(const l of A.LESSONS)for(let i=0;i<40;i++){const w=J(l.solutionWires).filter(()=>i===0||R(8)>0);if(JSON.stringify(A.gradeWiring(l,w))!==JSON.stringify(B.gradeWiring(l,w)))g++}console.log('grade diff',g);
process.exitCode=bad||g?1:0;
