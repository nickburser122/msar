/* ==================================================================
 * Masar (unified) — build · The data model: build() parses the three fields into S.visits / S.dir /
 * S.cost and flags data-quality issues; match()/applyFilters() define the
 * scope (S.f, S.fNoM, S.prev); stats/gaps/monthly/pairs feed every view.
 * ================================================================== */
function build(){S.D=new Map();S.visits=[];S.dir=new Map();S.cost=new Map();S.err={};S.nt={};S.cnt={a:0,b:0,c:0};S.un=[];S.tbl={};S.dexcl=new Set();S.q={bad:[],dup:[],reg:[],nom:[],skip:0};S.dqc={};
const C=parseTable(S.raw.c);if(C){const i=[hIdx(C.h,'loc'),hIdx(C.h,'allow'),hIdx(C.h,'fare'),hIdx(C.h,'km')];if(i[0]<0)S.err.c='عمود الموقع غير موجود';else C.rows.forEach(r=>{const k=key(r[i[0]]);if(!k)return;S.cost.set(k,{allow:yes(r[i[1]]),fare:num(r[i[2]]),km:num(r[i[3]])});S.cnt.c++})}
const B=parseTable(S.raw.b);if(B){const i=[hIdx(B.h,'site'),hIdx(B.h,'region'),hIdx(B.h,'loc'),col(B.h,'استبعاد','مستبعد')];if(i[0]<0)S.err.b='عمود الجهة غير موجود';else B.rows.forEach(r=>{const k=ali('s',key(r[i[0]]));if(!k)return;S.cnt.b++;if(i[3]>=0&&yes(r[i[3]]))S.dexcl.add(k);if(S.dir.has(k))return;S.dir.set(k,{region:i[1]>=0?key(r[i[1]]):'',loc:i[2]>=0?key(r[i[2]]):''})})}
const Ta=parseTable(S.raw.a);if(Ta){const i={s:hIdx(Ta.h,'site'),r:hIdx(Ta.h,'region'),p:hIdx(Ta.h,'plan'),t:hIdx(Ta.h,'type'),d:hIdx(Ta.h,'date'),m:hIdx(Ta.h,'mem'),l:hIdx(Ta.h,'loc')};
if(i.s<0||i.d<0)S.err.a='الأعمدة المطلوبة: جهة المرور، التاريخ';else{let bad=0;const locs=new Set([...S.dir.values()].map(x=>x.loc)),un=new Set(),und=key('غير محدد');
Ta.rows.forEach((r,ri)=>{const rs=String(r[i.s]??'').trim(),rd=r[i.d];if(!rs&&String(rd??'').trim()==='')return;const d=parseDate(rd);if(d==null){bad++;S.q.bad.push({row:ri+Ta.hi+2,val:String(rd??'').trim(),site:rs});return}const site=ali('s',key(rs));if(!site){S.q.skip++;return}const m=i.m>=0?[...new Set(String(r[i.m]??'').split(MSEP).map(x=>ali('m',key(x))).filter(Boolean))]:[];
const rl=i.l>=0&&String(r[i.l]??'').trim()?key(r[i.l]):'';let loc=S.dir.get(site)?.loc||rl||(S.cost.has(site)||locs.has(site)?site:'');if(!loc){loc=und;if(B||C)un.add(site)}
const region=i.r>=0&&String(r[i.r]??'').trim()?key(r[i.r]):(S.dir.get(site)?.region||und);
const c=S.cost.get(loc);S.visits.push({site,region,loc,plan:i.p>=0?String(r[i.p]??'').trim().replace(/^(\d+)\.0+$/,'$1'):'',type:i.t>=0?key(r[i.t]):'',d,m,km:c?c.km:0,cost:c?c.fare*m.length:0})});
S.un=[...un];if(bad)S.err.a=cn(bad,U.row)+' بتاريخ غير صالح'}}
S.visits.sort((a,b)=>a.d-b.d);S.visits.forEach((v,i)=>v.i=i);S.cnt.a=S.visits.length;S.hasLoc=!!(B||C)&&S.visits.length>0;
S.q.nom=S.visits.filter(v=>!v.m.length).map(v=>({s:v.site,d:v.d}));
const nt=[];if(S.q.skip)nt.push(cn(S.q.skip,U.row)+' بلا اسم جهة لم تُحتسب');if(S.q.nom.length)nt.push(cn(S.q.nom.length,U.visit)+' بلا أسماء أعضاء: تدخل في التغطية وتخرج من تحليل الأعضاء');if(nt.length)S.nt.a=nt;
S.q.dup=[...cnt(S.visits,v=>v.site+'|'+v.d)].filter(x=>x[1]>1).map(([k,n])=>{const[s,d]=k.split('|');return{s,d:+d,n}});
S.q.reg=[...grp(S.visits,v=>v.site)].map(([s,a])=>({s,rs:[...new Set(a.map(v=>v.region))],dr:S.dir.get(s)?.region||''})).filter(o=>o.rs.length>1||(o.dr&&!o.rs.includes(o.dr)))}
const F0=()=>({from:'',to:'',pr:'all',m:[],mm:'any',r:[],s:[],l:[],t:[],p:[]});S.filters=F0();
function match(v,F,fr,to,noM,skip){if(fr!=null&&v.d<fr)return false;if(to!=null&&v.d>to)return false;if(F.r.length&&!F.r.includes(v.region))return false;if(F.s.length&&!F.s.includes(v.site))return false;if(F.l.length&&!F.l.includes(v.loc))return false;if(skip!=='t'&&F.t.length&&!F.t.includes(v.type))return false;if(skip!=='p'&&F.p.length&&!F.p.includes(v.plan))return false;
if(!noM&&F.m.length){if(F.mm==='all'?!F.m.every(x=>v.m.includes(x)):!F.m.some(x=>v.m.includes(x)))return false}return true}
// Scope: every number on screen and in reports respects these filters.
// S.prev holds the previous period of the same length for KPI deltas.
function applyFilters(){const F=S.filters,fr=F.from?parseDate(F.from):null,to=F.to?parseDate(F.to):null;S.f=S.visits.filter(v=>match(v,F,fr,to));S.fNoM=S.visits.filter(v=>match(v,F,fr,to,1));S.prev=null;
if(fr!=null&&to!=null){const len=to-fr+DAY;S.prev=S.visits.filter(v=>match(v,F,fr-len,fr-DAY))}S.memo={}}
const refDate=()=>S.filters.to?parseDate(S.filters.to):(S.visits.length?S.visits[S.visits.length-1].d:Date.now());
const topK=m=>[...m].sort((a,b)=>b[1]-a[1]);
const cnt=(vs,f)=>{const m=new Map();vs.forEach(v=>[].concat(f(v)).forEach(k=>m.set(k,(m.get(k)||0)+1)));return m};
function stats(vs){const mem=new Map(),site=new Map(),reg=new Map(),loc=new Map(),days=new Set();let team=0,wm=0,cost=0,km=0;vs.forEach(v=>{days.add(v.d);team+=v.m.length;if(v.m.length)wm++;cost+=v.cost;km+=v.km;v.m.forEach(m=>mem.set(m,(mem.get(m)||0)+1));site.set(v.site,(site.get(v.site)||0)+1);reg.set(v.region,(reg.get(v.region)||0)+1);loc.set(v.loc,(loc.get(v.loc)||0)+1)});return{n:vs.length,days:days.size,mem,site,reg,loc,team:wm?team/wm:0,cost,km}}
function gaps(ds){const u=[...new Set(ds)].sort((a,b)=>a-b),g=u.slice(1).map((d,i)=>Math.round((d-u[i])/DAY));return{max:g.length?Math.max(...g):0,avg:g.length?g.reduce((s,x)=>s+x,0)/g.length:0,list:g}}
function monthly(vs,range){const r=range||S.f;if(!r.length)return[];const a=new Date(r[0].d),b=new Date(r[r.length-1].d),map=cnt(vs,v=>{const d=new Date(v.d);return d.getUTCFullYear()*12+d.getUTCMonth()}),out=[];let y=a.getUTCFullYear(),m=a.getUTCMonth();const e=b.getUTCFullYear()*12+b.getUTCMonth();while(y*12+m<=e){const t=Date.UTC(y,m,1);out.push({t,x:ML.format(t),y:map.get(y*12+m)||0});if(++m>11){m=0;y++}}return out}
function pairs(vs){const m=new Map();vs.forEach(v=>{const s=[...v.m].sort();for(let i=0;i<s.length;i++)for(let j=i+1;j<s.length;j++){const k=s[i]+'|'+s[j];m.set(k,(m.get(k)||0)+1)}});return m}