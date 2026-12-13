/* ==================================================================
 * Masar (unified) — schedule · The proposed next-plan schedule: working days learned from history,
 * sites/day and team size from medians, priority order grouped by location,
 * load-balanced member rotation favoring familiarity, cost estimate.
 * ================================================================== */
const SH=['جهة المرور','المنطقة','الخطة','المرور','التاريخ','القائم بالمرور'];
const schRow=(x,plan,D)=>[x.r.name,nm(x.r.region),plan,'خطة المرور',D(x.d),x.team.map(nm).join(' - ')];
// Proposed schedule: working days learned from history, sites/day and team
// size from medians, priority order grouped by location, and a rotation that
// balances assigned days then favors familiarity with the exact sites.
function sched(a){const o=S.opt.sch,sel=a.rank.filter(r=>r.rank<=SLB(a)),T=new Date(),today=Date.UTC(T.getUTCFullYear(),T.getUTCMonth(),T.getUTCDate());
const wc=cnt(S.visits,v=>new Date(v.d).getUTCDay()),wm=Math.max(0,...wc.values()),dd=[...wc].filter(x=>x[1]>=wm*RULES.weekdayFloor).map(x=>x[0]).sort((x,y)=>x-y);
const days=o.days?o.days.split(',').map(Number):(dd.length?dd:[0,1,2,3,4]);
const per=o.per||Math.max(1,Math.round(med([...cnt(S.f,v=>v.d).values()]))||1),team=o.team||Math.max(1,Math.round(med(S.f.map(v=>v.m.length)))||3);
const nums=a.plans.map(p=>p.p).filter(p=>/^\d+$/.test(p)).map(Number),plan=o.plan!==''?o.plan:(nums.length?String(Math.max(...nums)+1):'');
const start=o.start?parseDate(o.start):Math.max(a.ref,today)+DAY,order=[...grp(sel,r=>r.loc).values()].sort((x,y)=>x[0].rank-y[0].rank).flat();
const rc=a.ref-RULES.familiarityDays*DAY,act=new Map(),tally=v=>v.m.forEach(m=>act.set(m,(act.get(m)||0)+1));S.visits.forEach(v=>{if(v.d>=rc)tally(v)});if(!act.size)S.visits.forEach(tally);
const pool=[...act.keys()],load=new Map(pool.map(m=>[m,0])),out=[],dl=[];let t=start,i=0,g=0,cost=0,km=0;
while(i<order.length&&g++<RULES.schedMaxIter){if(days.includes(new Date(t).getUTCDay())){const rs=order.slice(i,i+per),fam=new Map();i+=rs.length;rs.forEach(r=>r.vs.forEach(v=>v.m.forEach(m=>fam.set(m,(fam.get(m)||0)+1))));
const tm=[...pool].sort((x,y)=>load.get(x)-load.get(y)||(fam.get(y)||0)-(fam.get(x)||0)||act.get(y)-act.get(x)||nm(x).localeCompare(nm(y),'ar')).slice(0,team);tm.forEach(m=>load.set(m,load.get(m)+1));
rs.forEach(r=>{const c=S.cost.get(r.loc);if(c){cost+=c.fare*tm.length;km+=c.km}out.push({d:t,r,team:tm})});dl.push(t)}t+=DAY}
return{out,days,per,team,plan,start,end:dl.length?dl[dl.length-1]:null,nd:dl.length,cost,km,load}}
function schedCards(a){const sc=sched(a);if(!sc.out.length)return'';const sn=n=>`<input class="inp" id="s-${n}" data-sch="${n}" inputmode="numeric" value="${sc[n]}">`;
return card('جدول مقترح للخطة القادمة',ic('calendar'),`<div class="ctl"><label>البداية${dateField('sch','البداية',iso(sc.start),1)}</label><label>جهات في اليوم${sn('per')}</label><label>حجم الفريق${sn('team')}</label><label>رقم الخطة<input class="inp" id="s-plan" data-sch="plan" value="${esc(sc.plan)}"></label></div><div class="ctl" style="margin-top:8px"><span class="mut">أيام المرور</span>${[6,0,1,2,3,4,5].map(d=>`<button class="chip ${sc.days.includes(d)?'on':''}" aria-pressed="${sc.days.includes(d)}" data-action="schd" data-k="${d}">${WD[d]}</button>`).join('')}<span class="sp"></span><button class="btn" data-action="sreset">الافتراضي</button><button class="btn" data-action="scopy">${ic('upload')}نسخ</button><button class="btn p" data-action="scsv">${ic('download')}تنزيل CSV</button></div><p class="mut" style="font-size:12.5px;margin:10px 0">${sc.out.length} جهة على ${cn(sc.nd,U.day)} مرور · ${fd(sc.start)} — ${fd(sc.end)} · ${sc.team} أعضاء لكل يوم${S.cost.size?' · تكلفة تقديرية '+n0(sc.cost)+' · '+n0(sc.km)+' كم':''}. الترتيب يتبع الأولوية مع جمع جهات الموقع الواحد في أيام متتالية، والفريق يُختار بالتناوب حسب عدد الأيام المسندة ثم الخبرة السابقة بالجهة. الملف المصدَّر بأعمدة جدول الزيارات نفسها (${SH.join('، ')}) فيمكن لصقه في أداة الخطط أو هنا مباشرة.</p>`+tbl('sched',schedUiCols(),sc.out,{sort:'d',dir:1,ps:30,card:schedCard}))
+card('أجندة الجدول المقترح',ic('calendar'),agendaHTML(sc))+card('أيام الأعضاء في الجدول',ic('users'),bars(cm(topK(sc.load).filter(x=>x[1]).map(([k,v])=>({label:nm(k),v,a:aM(k)})),'العضو','أيام في الجدول','int')))}