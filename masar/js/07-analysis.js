/* ==================================================================
 * Masar (unified) — analysis · The analysis core. uniMap() builds the site universe (directory + visited,
 * minus exclusions); AN() computes plans, per-site rows, trail/streak, gap
 * events, the weighted priority score with reason tags, tiers and ranking.
 * Memoized: recomputed only when data or filters change.
 * ================================================================== */
const med=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const pct=x=>Math.round(x*100);
const planName=p=>p===''?'بدون خطة':/^\d+$/.test(p)?'خطة '+p:p;
const planShort=p=>/^\d+$/.test(p)?p:planName(p);
const fl=(k,v)=>k==='p'?planName(v):k==='t'&&v===''?'غير محدد':nm(v);
const fmtS=new Intl.DateTimeFormat('ar-EG-u-nu-latn',{day:'numeric',month:'short',timeZone:'UTC'});
const fs=t=>t==null||!isFinite(t)?'—':fmtS.format(t);
const covC=p=>p>=.85?'ok':p>=.6?'mid':'bad';
const covV={ok:'--ok',mid:'--accent',bad:'--bad'};
const TIERS=[{id:'crit',label:'حرج',min:70},{id:'high',label:'مرتفع',min:45},{id:'mid',label:'متوسط',min:25},{id:'ok',label:'منتظم',min:0}];
const tierOf=s=>TIERS.find(t=>s>=t.min);
const big=(e,T)=>e.days>=T||e.skip>=1;
// The site universe: directory entries plus visited sites, minus exclusions
// and out-of-scope filters. Uncovered sites still count against coverage.
function uniMap(){return A('uni',()=>{const F=S.filters,und=key('غير محدد'),m=new Map(),reg=new Map(),lc=new Map();
grp(S.visits,v=>v.site).forEach((a,k)=>{reg.set(k,topK(cnt(a,v=>v.region))[0][0]);lc.set(k,a[0].loc)});
S.dir.forEach((d,k)=>m.set(k,{k,region:reg.get(k)||d.region||und,loc:lc.get(k)||d.loc||und}));
S.visits.forEach(v=>{if(!m.has(v.site))m.set(v.site,{k:v.site,region:reg.get(v.site),loc:lc.get(v.site)})});
[...m].forEach(([k,o])=>{if(S.excl.has(k)||S.dexcl.has(k)||(F.r.length&&!F.r.includes(o.region))||(F.s.length&&!F.s.includes(k))||(F.l.length&&!F.l.includes(o.loc)))m.delete(k)});
return m})}
// The analysis core: plans (with ongoing detection), per-site rows
// (visits per plan, trail/streak, gap events), the weighted priority
// score with reason tags, tiers and ranking. Memoized under "an".
function AN(){return A('an',()=>{
const UN=uniMap(),vs=S.f,ref=refDate(),gapT=S.opt.gapT,mode=S.opt.ong;
const plans=[...grp(vs,v=>v.plan)].map(([p,a])=>({p,name:planName(p),vs:a,first:a[0].d,last:a[a.length-1].d})).sort((x,y)=>x.first-y.first||x.p.localeCompare(y.p,'ar',{numeric:true}));
const L=plans[plans.length-1],ongoing=!!L&&(mode==='yes'||(mode==='auto'&&(ref-L.first)/DAY<RULES.ongoingDays)),cp=ongoing?plans.slice(0,-1):plans;
const ukeys=[...UN.keys()],uvals=[...UN.values()];
plans.forEach((P,i)=>{P.i=i;P.cur=ongoing&&i===plans.length-1;P.days=new Set(P.vs.map(v=>v.d)).size;P.n=P.vs.length;P.sites=new Map();P.siteD=new Map();
P.vs.forEach(v=>{if(!UN.has(v.site))return;P.sites.set(v.site,(P.sites.get(v.site)||0)+1);(P.siteD.get(v.site)||P.siteD.set(v.site,[]).get(v.site)).push(v.d)});
P.nIn=0;P.sites.forEach(x=>P.nIn+=x);P.cov=UN.size?P.sites.size/UN.size:0;P.rev=P.nIn-P.sites.size;const pw=P.vs.filter(v=>v.m.length).length;P.team=pw?P.vs.reduce((s,v)=>s+v.m.length,0)/pw:0;P.unc=ukeys.filter(k=>!P.sites.has(k))});
plans.forEach((P,i)=>{if(!i)return;const Q=plans[i-1];P.nw=[...P.sites.keys()].filter(k=>!Q.sites.has(k)).length;P.dr=[...Q.sites.keys()].filter(k=>!P.sites.has(k)).length;P.kept=P.sites.size-P.nw;P.dcov=P.cov-Q.cov});
const regTot=cnt(uvals,o=>o.region),regs=[...regTot.keys()].sort((a,b)=>nm(a).localeCompare(nm(b),'ar'));
plans.forEach(P=>{P.reg=regs.map(r=>{const all=uvals.filter(o=>o.region===r).map(o=>o.k),c=all.filter(k=>P.sites.has(k));return{r,tot:all.length,cov:c.length,covK:c,uncK:all.filter(k=>!P.sites.has(k))}})});
const sv=grp(vs,v=>v.site);
const rows=uvals.map(o=>{const k=o.k,a=sv.get(k)||[],byP=plans.map(P=>P.sites.get(k)||0),ds=[...new Set(a.map(v=>v.d))].sort((x,y)=>x-y),g=gaps(ds),last=a.length?a[a.length-1].d:null,first=a.length?a[0].d:null,since=last==null?null:Math.round((ref-last)/DAY),iv=[];
byP.forEach((n,i)=>{if(n)iv.push(i)});
let trail=0;for(let i=cp.length-1;i>=0&&!byP[i];i--)trail++;
let streak=0,run=0;cp.forEach((P,i)=>{if(byP[i])run=0;else if(++run>streak)streak=run});
const gl=[];
for(let q=1;q<iv.length;q++){const i=iv[q-1],j=iv[q],f=plans[i].siteD.get(k),t=plans[j].siteD.get(k),from=f[f.length-1],to=t[0];gl.push({k,from,to,fi:i,ti:j,days:Math.max(0,Math.round((to-from)/DAY)),skip:j-i-1,open:false})}
if(last!=null&&iv.length)gl.push({k,from:last,to:ref,fi:iv[iv.length-1],ti:null,days:Math.max(0,since),skip:trail,open:true});
return{k,name:nm(k),region:o.region,loc:o.loc,vs:a,n:a.length,byP,byT:cnt(a,v=>v.type),ds,g,gl,first,last,since,trail,streak,missed:cp.filter((P,i)=>!byP[i]).length,pcov:byP.filter(Boolean).length,maxGap:g.max,avgGap:g.avg,tm:(a.length&&topK(cnt(a,v=>v.m))[0]||[''])[0]}});
const rm=new Map(rows.map(r=>[r.k,r])),med0=new Map();
grp(rows,r=>r.region).forEach((a,r)=>med0.set(r,med(a.filter(x=>x.n>0).map(x=>x.n))));
const w=S.opt.w;rows.forEach(r=>{const re=[],add=(c,l,p)=>{re.push([c,l,p]);return p};let s=0;
if(!r.n)s=add('nv','لم تُزر قط',w.nv+Math.min(cp.length,4)*w.nvp);
else{
if(r.trail>=1)s+=add('tr',r.trail===1?'غابت عن آخر خطة':'غابت عن '+r.trail+' خطط متتالية',w.tr+w.trs*Math.min(r.trail-1,3));
const sp=r.since>=gapT*1.5?w.sn2:r.since>=gapT?w.sn1:r.since>=RULES.sn0Days?w.sn0:null;if(sp!=null)s+=add('sn',r.since+' يوم منذ آخر زيارة',sp);
if(r.maxGap>=gapT*1.5)s+=add('gp','فجوة سابقة '+r.maxGap+' يوم',w.gp);
const m=med0.get(r.region);if(m>=2&&r.n<=m*RULES.lowVisitShare)s+=add('lw','أقل من نصف وسيط المنطقة',w.lw)}
if(ongoing&&r.n&&!r.byP[plans.length-1])re.push(['rm','لم تُزر في الخطة الجارية']);
r.score=Math.min(100,s);r.tier=tierOf(r.score);r.re=re;r.carry=r.n>0&&r.trail>=1});
const rank=[...rows].sort((x,y)=>y.score-x.score||(y.since??1e9)-(x.since??1e9)||x.n-y.n||x.name.localeCompare(y.name,'ar'));
rank.forEach((r,i)=>r.rank=i+1);
const ev=rows.flatMap(r=>r.gl.map(e=>({...e,r}))),tc=Object.fromEntries(TIERS.map(t=>[t.id,rows.filter(r=>r.tier.id===t.id).length]));
return{UN,plans,cp,ongoing,rows,rm,rank,regs,regTot,ev,tc,never:rows.filter(r=>!r.n).length,carry:rows.filter(r=>r.carry).length,ref,gapT}})}
const defSlots=a=>Math.max(5,Math.round(med((a.cp.length?a.cp:a.plans).map(p=>p.nIn)))||30);
const lastPlan=a=>a.cp.length?a.cp[a.cp.length-1]:a.plans[a.plans.length-1];
