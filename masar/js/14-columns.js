/* ==================================================================
 * Masar (unified) — columns · Column builders shared by tabs, report and exports (plans/prio/sites/
 * gaps/locations/pairs...), the report section models secModel(), and the
 * 25-section list SECS.
 * ================================================================== */
const logCols=()=>[{k:'d',label:'التاريخ',type:'date',f:r=>fd(r.d)},{k:'site',label:'الجهة',v:r=>nm(r.site),f:r=>lk('sites',r.site)},{k:'region',label:'المنطقة',v:r=>nm(r.region),f:r=>lk('regions',r.region)},{k:'team',label:'الفريق',type:'list',v:r=>r.m.length,t:r=>r.m.map(nm),f:r=>r.m.map(x=>lk('members',x)).join('، ')}];
const transRows=a=>a.plans.slice(1).map(P=>{const Q=a.plans[P.i-1];return{i:P.i,P,Q,kept:P.kept,nw:P.nw,dr:P.dr,none:a.UN.size-new Set([...P.sites.keys(),...Q.sites.keys()]).size,ov:Q.sites.size?P.kept/Q.sites.size:0}});
const prioCtx=a=>({sl:SLB(a),last6:a.plans.map((P,i)=>i).slice(-6),mx:Math.max(1,...a.rows.flatMap(r=>r.byP))});
const sitesTypes=a=>[...new Set(a.rows.flatMap(r=>[...r.byT.keys()]))].filter(x=>x!=='');
const overdueRows=a=>a.rows.filter(r=>r.n>0&&r.since!=null&&r.since>=a.gapT).sort((x,y)=>nm(x.region).localeCompare(nm(y.region),'ar')||y.since-x.since||x.name.localeCompare(y.name,'ar'));
const overdueCols=()=>[{k:'region',label:'المنطقة',v:r=>nm(r.region),f:r=>lk('regions',r.region)},{k:'name',label:'الجهة',f:r=>lk('sites',r.k)},{k:'loc',label:'الموقع',v:r=>nm(r.loc),f:r=>esc(nm(r.loc))},{k:'last',label:'آخر زيارة',type:'date',f:r=>fd(r.last)},{k:'since',label:'منذ (يوم)',type:'days',f:r=>sinceC(r.since)}];
const curPlan=a=>a.plans.length?a.plans[a.plans.length-1]:null;
const uncurRows=a=>{const P=curPlan(a);return P?P.unc.map(k=>a.rm.get(k)).filter(Boolean).sort((x,y)=>nm(x.region).localeCompare(nm(y.region),'ar')||x.name.localeCompare(y.name,'ar')):[]};
const uncurCols=()=>[{k:'region',label:'المنطقة',v:r=>nm(r.region),f:r=>lk('regions',r.region)},{k:'name',label:'الجهة',f:r=>lk('sites',r.k)},{k:'loc',label:'الموقع',v:r=>nm(r.loc),f:r=>esc(nm(r.loc))},{k:'last',label:'آخر زيارة',type:'date',f:r=>r.last==null?'—':fd(r.last)},{k:'since',label:'منذ (يوم)',type:'days',f:r=>r.since==null?'—':sinceC(r.since)}];
function plsumRows(a){return a.plans.map(P=>{const big0=a.ev.filter(e=>big(e,a.gapT)&&!e.open&&e.ti===P.i).length,op=P.i===a.plans.length-1?a.ev.filter(e=>big(e,a.gapT)&&e.open).length:0,
s=[`غطّت ${pct(P.cov)}% من الجهات (${P.sites.size} من ${a.UN.size})`,`${P.unc.length} غير مغطاة`,`${cn(P.n,U.visit)} في ${cn(P.days,U.day)} مرور`];
if(P.i)s.push(`جديدة عن الخطة السابقة ${P.nw} وسقطت ${P.dr}`);
if(big0)s.push(`فجوات كبيرة انتهت فيها: ${big0}`);if(op)s.push(`فجوات مفتوحة حتى الآن: ${op}`);
return[P.name+(P.cur?' (جارية)':'')+' · '+fd(P.first)+' — '+fd(P.last),s.join('، ')+'.']})}
function mmonData(){const ms=memberRows().slice(0,15),mo=monthly(S.f).slice(-12),ym=t=>{const d=new Date(t);return d.getUTCFullYear()*12+d.getUTCMonth()},cm=new Map(ms.map(r=>[r.k,cnt(S.f.filter(v=>v.m.includes(r.k)),v=>ym(v.d))]));return{rows:ms.map(r=>({k:r.k,label:r.name})),cols:mo.map(p=>({k:p.t,label:p.x})),val:(r,c)=>cm.get(r.k).get(ym(c.k))||0}}
function mregData(){const ms=memberRows().slice(0,15),rg=regRows().slice(0,14),cm=new Map(ms.map(r=>[r.k,cnt(S.f.filter(v=>v.m.includes(r.k)),v=>v.region)]));return{rows:ms.map(r=>({k:r.k,label:r.name})),cols:rg.map(r=>({k:r.k,label:r.name})),val:(r,c)=>cm.get(r.k).get(c.k)||0}}
const mxModel=(title,d)=>{const V=d.rows.map(r=>d.cols.map(c=>d.val(r,c)));return cpRaw(title,[['العضو'],...d.cols.map(c=>[c.label,'int'])],d.rows.map((r,i)=>[r.label,...V[i]]),{chart:()=>matrix(d.rows,d.cols,d.val)})};
const agendaCols=()=>[{k:'d',label:'التاريخ',type:'date',f:x=>fd(x.d)},{k:'name',label:'الجهة',v:x=>x.r.name,f:x=>lk('sites',x.r.k)},{k:'region',label:'المنطقة',v:x=>nm(x.r.region),f:x=>lk('regions',x.r.region)},{k:'loc',label:'الموقع',v:x=>nm(x.r.loc),f:x=>esc(nm(x.r.loc))},{k:'team',label:'الفريق',type:'list',v:x=>x.team.length,t:x=>x.team.map(nm),f:x=>x.team.map(m=>lk('members',m)).join('، ')}];
function agendaHTML(sc){const days=[...grp(sc.out,x=>x.d)];return`<div data-sec="agenda">${days.map(([d,xs])=>`<div style="padding:8px 0;border-bottom:1px solid var(--line)"><b>${esc(WD[new Date(d).getUTCDay()])} · ${esc(fd(d))}</b><div class="mut" style="font-size:13px;margin-top:2px">${xs.map((x,i)=>`${i+1}. ${esc(x.r.name)} — ${esc(nm(x.r.region))}`).join('<br>')}</div><div style="font-size:12.5px;margin-top:4px">${esc(xs[0].team.map(nm).join('، '))}</div></div>`).join('')}</div>`}
function plsumHTML(rows){return`<div data-sec="plsum">${rows.map(([h,p])=>`<div style="padding:8px 0;border-bottom:1px solid var(--line)"><b>${esc(h)}</b><div class="mut" style="font-size:13px;margin-top:2px">${esc(p)}</div></div>`).join('')}</div>`}
function secModel(id){const s=A('st',()=>stats(S.f)),hc=S.cost.size>0;switch(id){
case'sum':{const r=[['عدد الزيارات',s.n],['أيام المرور',s.days],['الأعضاء',s.mem.size],['الجهات',s.site.size],['المناطق',s.reg.size],['متوسط حجم الفريق',+s.team.toFixed(1)]];if(hc)r.push(['إجمالي التكلفة',Math.round(s.cost)],['إجمالي المسافة',+s.km.toFixed(1)]);findings().forEach(f=>r.push(['مؤشر',f.t]));return cpRaw('الملخص والمؤشرات',['البند','القيمة'],r,{kv:true})}
case'cal':return cpRaw('التقويم',[['التاريخ','date'],['الزيارات','int']],[...cnt(S.f,v=>v.d)].sort((a,b)=>a[0]-b[0]),{chart:()=>heatCalendar(S.f.map(v=>v.d))});
case'trend':return cpRaw('الاتجاه الشهري',[['الشهر','date','month'],['الزيارات','int']],monthly(S.f).map(p=>[p.t,p.y]),{chart:()=>line(monthly(S.f))});
case'mem':return cpRaw('الأعضاء',[['العضو'],['الزيارات','int'],['النسبة %','pct'],['جهات','int'],['مناطق','int'],['آخر زيارة','date'],['أطول انقطاع','days'],['متوسط الفاصل','dec'],...(hc?[['مسافة','dec'],['تكلفة','dec']]:[])],memberRows().map(r=>[r.name,r.n,Math.round(r.share*100),r.sites,r.regs,r.last,r.max,r.avg,...(hc?[r.km,r.cost]:[])]),{chart:()=>bars(memberRows().slice(0,15).map(r=>({label:r.name,v:r.n})))});
case'mdet':{const ks=(S.rep.mem||memberRows().map(r=>r.k)).filter(k=>S.f.some(v=>v.m.includes(k)));return cpRaw('تفاصيل كل عضو',[['العضو'],['التاريخ','date'],['الجهة'],['المنطقة'],['الفريق','list']],ks.flatMap(k=>S.f.filter(v=>v.m.includes(k)).map(v=>[nm(k),v.d,nm(v.site),nm(v.region),v.m.map(nm)])),{members:ks})}
case'pairs':{const p=topK(A('pairs',()=>pairs(S.f)));return cpRaw('الشراكات',[['العضو'],['الشريك'],['زيارات مشتركة','int']],p.map(([k,n])=>{const[a,b]=k.split('|');return[nm(a),nm(b),n]}),{chart:()=>{const t=memberRows().slice(0,12).map(r=>({k:r.k,label:r.name})),pm=A('pairs',()=>pairs(S.f));return matrix(t,t,(r,c)=>r.k===c.k?0:pm.get([r.k,c.k].sort().join('|')))}})}
case'plans':{const a=AN();return cpModel('الخطط: الأرقام والتغطية',plansCols(a),a.plans,{chart:()=>bars(a.plans.map(p=>({label:p.name,v:pct(p.cov),vs:pct(p.cov)+'%'})),{max:100})})}
case'trans':{const a=AN();return cpModel('الانتقال بين الخطط',transCols(),transRows(a))}
case'plsum':{const a=AN();return cpRaw('ملخص الخطط بالكلمات',['الخطة','الملخص'],plsumRows(a),{para:true})}
case'ptree':{const a=AN();return cpRaw('شجرة التغطية لكل خطة',[['الخطة'],['المنطقة'],['إجمالي الجهات','int'],['مغطاة','int'],['غير مغطاة','int'],['التغطية %','pct'],['الجهات غير المغطاة','list']],a.plans.flatMap(p=>p.reg.filter(g=>g.tot).map(g=>[p.name+(p.cur?' (جارية)':''),nm(g.r),g.tot,g.cov,g.uncK.length,pct(g.cov/g.tot),g.uncK.map(nm)])))}
case'cov':{const a=AN(),m=cpCovModel(a);m.chart=()=>covMatrix(a);return m}
case'gaps':{const a=AN();return cpModel('الفجوات الكبيرة بين الخطط',gapsCols(a,a.gapT),a.ev.filter(e=>big(e,a.gapT)).sort((x,y)=>y.days-x.days))}
case'overdue':{const a=AN();return cpModel('جهات متأخرة عن الزيارة',overdueCols(),overdueRows(a),{group:0})}
case'uncur':{const a=AN(),P=curPlan(a);return cpModel(P?'غير مغطاة في '+P.name:'غير مغطاة في الخطة الحالية',uncurCols(),uncurRows(a),{group:0})}
case'prio':{const a=AN(),c=prioCtx(a);return cpModel('أولويات الخطة القادمة',prioCols(a,c.sl,c.last6,c.mx),a.rank)}
case'agenda':{const sc=sched(AN());return cpModel('الأجندة الأسبوعية المقترحة',agendaCols(),sc.out,{group:0})}
case'sites':{const a=AN(),mx=Math.max(1,...a.rows.flatMap(r=>r.byP));return cpModel('عدد الزيارات لكل جهة',sitesCols(a,mx,sitesTypes(a)),[...a.rows].sort((x,y)=>y.n-x.n||x.name.localeCompare(y.name,'ar')))}
case'pfac':{const a=AN(),rs=[...a.rows].sort((x,y)=>nm(x.region).localeCompare(nm(y.region),'ar')||x.name.localeCompare(y.name,'ar'));return cpRaw('تفصيل الجهات في كل خطة',[['الخطة'],['المنطقة'],['الجهة'],['الحالة'],['الزيارات','int'],['تواريخ الزيارة','list','dates'],['آخر زيارة سابقة','date']],a.plans.flatMap(p=>rs.map(r=>{const d=p.siteD.get(r.k)||[],b=r.ds.filter(x=>x<p.first),lb=b.length?b[b.length-1]:null;return[p.name,nm(r.region),r.name,d.length?'مغطاة':'غير مغطاة',d.length,d,lb]})))}
case'regions':return cpRaw('المناطق',[['المنطقة'],['الزيارات','int'],['الجهات','int'],['الأعضاء','int'],['النسبة %','pct']],regRows().map(r=>[r.name,r.n,r.sites,r.mem,Math.round(r.share*100)]),{chart:()=>donut(regRows().map(r=>({label:r.name,v:r.n})))});
case'locs':return cpModel('المواقع والتكلفة',locsCols(),locRows(),{chart:()=>bars(locRows().map(r=>({label:r.name,v:S.cost.size?r.tcost:r.n})).sort((a,b)=>b.v-a.v).slice(0,14))});
case'mmon':return mxModel('الأعضاء × الشهور',mmonData());
case'mreg':return mxModel('الأعضاء × المناطق',mregData());
case'dq':{const q=dqData();return cpRaw('جودة البيانات',['النوع','البند','التفاصيل'],[...q.ds.map(o=>['جهات متشابهة',nm(o.a)+' / '+nm(o.b),o.na+' / '+o.nb+' زيارة']),...q.dm.map(o=>['أعضاء متشابهون',nm(o.a)+' / '+nm(o.b),o.na+' / '+o.nb+' زيارة']),...q.nd.map(o=>['خارج الدليل',nm(o.k),o.best?'أقرب اسم: '+nm(o.best):'']),...S.q.bad.map(b=>['تاريخ غير صالح','صف '+b.row,b.val+' · '+b.site]),...S.q.dup.map(o=>['زيارة مكررة',nm(o.s),iso(o.d)+' × '+o.n]),...S.q.reg.map(o=>['مناطق متعارضة',nm(o.s),o.rs.map(nm).join('، ')+(o.dr?' · الدليل: '+nm(o.dr):'')])])}
case'sched':{const sc=sched(AN());return cpRaw('الجدول المقترح',[['جهة المرور'],['المنطقة'],['الخطة'],['المرور'],['التاريخ','date'],['القائم بالمرور']],sc.out.map(x=>[x.r.name,nm(x.r.region),sc.plan,'خطة المرور',x.d,x.team.map(nm).join(' - ')]))}
case'log':return cpModel('سجل الزيارات الكامل',logCols(),S.f)}}

const plansCols=a=>[
{k:'i',label:'الخطة',t:r=>r.name+(r.cur?' (جارية)':''),f:r=>esc(r.name)+(r.cur?' '+tag('cur','جارية'):'')},
{k:'first',label:'من',type:'date',f:r=>fd(r.first)},{k:'last',label:'إلى',type:'date',f:r=>fd(r.last)},
{k:'n',label:'الزيارات',type:'int'},{k:'days',label:'أيام المرور',type:'int'},
{k:'cs',label:'جهات مغطاة',v:r=>r.sites.size,f:r=>`${r.sites.size} / ${a.UN.size}`,cp:[{label:'جهات مغطاة',type:'int',t:r=>r.sites.size},{label:'إجمالي الجهات',type:'int',t:()=>a.UN.size}]},
{k:'cov',label:'التغطية',type:'pct',t:r=>pct(r.cov),f:r=>`<div class="sc">${prog(r.cov)}<b class="${covC(r.cov)}">${pct(r.cov)}%</b></div>`},
{k:'unc',label:'غير مغطاة',type:'int',v:r=>r.unc.length,f:r=>`<span class="${r.unc.length?'bad':'ok'}">${r.unc.length}</span>`},
{k:'rev',label:'زيارات مكررة',type:'int'},
{k:'nw',label:'جديدة عن السابقة',type:'int',t:r=>r.i?r.nw:null,f:r=>r.i?'+'+r.nw:'—'},{k:'dr',label:'سقطت عن السابقة',type:'int',t:r=>r.i?r.dr:null,f:r=>r.i?'−'+r.dr:'—'},
{k:'team',label:'متوسط الفريق',type:'dec',f:r=>n1(r.team)}];
const transCols=()=>[
{k:'i',label:'الانتقال',t:r=>r.Q.name+' ← '+r.P.name,f:r=>esc(r.Q.name)+' ← '+esc(r.P.name)},
{k:'q',label:'مغطاة سابقاً',type:'int',v:r=>r.Q.sites.size,f:r=>r.Q.sites.size},{k:'p',label:'مغطاة لاحقاً',type:'int',v:r=>r.P.sites.size,f:r=>r.P.sites.size},
{k:'kept',label:'تكررت في الخطتين',type:'int'},{k:'nw',label:'جديدة',type:'int',f:r=>'+'+r.nw},{k:'dr',label:'سقطت',type:'int',f:r=>`<span class="${r.dr?'bad':''}">−${r.dr}</span>`},{k:'none',label:'غابت عن الخطتين',type:'int',f:r=>`<span class="${r.none?'bad':''}">${r.none}</span>`},
{k:'ov',label:'نسبة الاستمرار',type:'pct',t:r=>pct(r.ov),f:r=>`<div class="sc">${prog(r.ov)}<b>${pct(r.ov)}%</b></div>`}];
const gapsCols=(a,T)=>[
{k:'name',label:'الجهة',v:e=>e.r.name,f:e=>lk('sites',e.k)},{k:'region',label:'المنطقة',v:e=>nm(e.r.region),f:e=>lk('regions',e.r.region)},
{k:'from',label:'من',f:e=>fd(e.from)+' · '+esc(a.plans[e.fi].name),cp:[{label:'من',type:'date',t:e=>e.from},{label:'خطة البداية',t:e=>a.plans[e.fi].name}]},
{k:'to',label:'إلى',f:e=>e.open?`<span class="bad">حتى الآن · ${fd(e.to)}</span>`:fd(e.to)+' · '+esc(a.plans[e.ti].name),cp:[{label:'إلى',type:'date',t:e=>e.to},{label:'خطة النهاية',t:e=>e.open?'حتى الآن':a.plans[e.ti].name}]},
{k:'days',label:'الفجوة (يوم)',type:'days',f:e=>`<b class="${e.days>=T*1.5?'bad':'mid'}">${e.days}</b>`},
{k:'skip',label:'خطط متخطاة',type:'int',f:e=>e.skip?`<span class="bad">${e.skip}</span>`:'—'}];
const prioCols=(a,sl,last6,mx)=>[
{k:'rank',label:'الترتيب',type:'int',f:r=>r.rank<=sl?`<b class="ok">${r.rank}</b>`:`<span class="mut">${r.rank}</span>`},
{k:'name',label:'الجهة',f:r=>lk('sites',r.k)},{k:'region',label:'المنطقة',v:r=>nm(r.region),f:r=>lk('regions',r.region)},
{k:'score',label:'الأولوية',f:r=>tierTag(r.tier)+' <span class="mut">'+r.score+'</span>',cp:[{label:'الأولوية',t:r=>r.tier.label},{label:'الدرجة',type:'int',t:r=>r.score}]},
{k:'re',label:'الأسباب',type:'list',v:r=>r.re.length,t:r=>r.re.map(x=>x[1]),f:rsT},
{k:'last',label:'آخر زيارة',type:'date',f:r=>r.last==null?'—':fd(r.last)},{k:'since',label:'منذ (يوم)',type:'days',f:r=>r.since==null?'—':sinceC(r.since)},{k:'n',label:'الزيارات',type:'int'},
{k:'hist',label:'آخر الخطط',v:r=>r.pcov,f:r=>last6.map(i=>hcell(r.byP[i],mx,i<a.cp.length&&r.n>0)).join(' '),cp:last6.map(i=>({label:a.plans[i].name,type:'int',t:r=>r.byP[i]}))}];
const sitesCols=(a,mx,types)=>[{k:'name',label:'الجهة',f:r=>lk('sites',r.k)},{k:'region',label:'المنطقة',v:r=>nm(r.region),f:r=>lk('regions',r.region)},{k:'loc',label:'الموقع',v:r=>nm(r.loc),f:r=>esc(nm(r.loc))},{k:'n',label:'الزيارات',type:'int',f:r=>`<b>${r.n}</b>`},
...a.plans.map((P,i)=>({k:'p'+i,label:P.name,type:'int',v:r=>r.byP[i],f:r=>hcell(r.byP[i],mx,i<a.cp.length&&r.n>0)})),
...(types.length>1?types.map((t,i)=>({k:'ty'+i,label:nm(t),type:'int',v:r=>r.byT.get(t)||0,f:r=>r.byT.get(t)||'<span class="mut">—</span>'})):[]),
{k:'pcov',label:'خطط مغطاة',type:'int',f:r=>`${r.pcov}/${a.plans.length}`},{k:'first',label:'أول زيارة',type:'date',f:r=>r.first==null?'—':fd(r.first)},{k:'last',label:'آخر زيارة',type:'date',f:r=>r.last==null?'—':fd(r.last)},
{k:'since',label:'منذ (يوم)',type:'days',f:r=>r.since==null?'—':sinceC(r.since)},{k:'avgGap',label:'متوسط الفاصل',type:'dec',t:r=>r.g.list.length?r.avgGap:null,f:r=>r.g.list.length?n1(r.avgGap):'—'},{k:'maxGap',label:'أطول فاصل',type:'days',t:r=>r.g.list.length?r.maxGap:null,f:r=>r.g.list.length?r.maxGap:'—'},
{k:'tm',label:'أكثر عضو',v:r=>nm(r.tm),t:r=>r.tm?nm(r.tm):null,f:r=>r.tm?lk('members',r.tm):'—'},{k:'score',label:'الأولوية',t:r=>r.tier.label,f:r=>tierTag(r.tier)},
{k:'x',label:'',copy:false,v:r=>0,f:r=>`<button class="lnk mut" data-action="excl" data-k="${esc(r.k)}" ${tipA('استبعاد من حساب التغطية')} aria-label="استبعاد">${ic('x')}</button>`}];
const locsCols=()=>[{k:'name',label:'الموقع',f:r=>`<span ${act('fset',{q:JSON.stringify({l:[r.k]})})}>${esc(r.name)}</span>`},{k:'n',label:'الزيارات',type:'int'},{k:'sites',label:'الجهات',type:'int'},{k:'km',label:'المسافة',type:'dec',f:r=>r.km==null?'—':n1(r.km)},{k:'fare',label:'السعر',type:'dec',f:r=>r.fare==null?'—':n1(r.fare)},{k:'allow',label:'بدل سفر',v:r=>+!!r.allow,t:r=>r.allow==null?null:r.allow?'نعم':'لا',f:r=>r.allow==null?'—':r.allow?'نعم':'لا'},{k:'tcost',label:'إجمالي التكلفة',type:'dec',f:r=>n0(r.tcost)},{k:'tkm',label:'إجمالي المسافة',type:'dec',f:r=>n1(r.tkm)}];
const schedUiCols=()=>[{k:'d',label:'التاريخ',type:'date',f:x=>WD[new Date(x.d).getUTCDay()]+' · '+fd(x.d)},{k:'name',label:'الجهة',v:x=>x.r.name,f:x=>lk('sites',x.r.k)},{k:'region',label:'المنطقة',v:x=>nm(x.r.region),f:x=>lk('regions',x.r.region)},{k:'loc',label:'الموقع',v:x=>nm(x.r.loc),f:x=>esc(nm(x.r.loc))},{k:'score',label:'الأولوية',t:x=>x.r.tier.label,v:x=>x.r.score,f:x=>tierTag(x.r.tier)},{k:'team',label:'الفريق',type:'list',v:x=>x.team.length,t:x=>x.team.map(nm),f:x=>x.team.map(m=>lk('members',m)).join('، ')}];
const pairCols=(t,sb)=>[{k:'a',label:'الاسم المقترح',v:o=>nm(o.a),f:o=>`${esc(nm(o.a))} <span class="mut">${o.na}${t==='s'&&S.dir.has(o.a)?' · في الدليل':''}</span>`,cp:[{label:'الاسم المقترح',t:o=>nm(o.a)},{label:'زيارات الاسم المقترح',type:'int',t:o=>o.na}]},
{k:'b',label:'الاسم المشابه',v:o=>nm(o.b),f:o=>`${esc(nm(o.b))} <span class="mut">${o.nb}${t==='s'&&S.dir.has(o.b)?' · في الدليل':''}</span>`,cp:[{label:'الاسم المشابه',t:o=>nm(o.b)},{label:'زيارات الاسم المشابه',type:'int',t:o=>o.nb}]},
{k:'s',label:'التشابه',type:'pct',t:o=>pct(o.s),f:o=>pct(o.s)+'%'},
{k:'x',label:'',v:()=>0,f:o=>`<button class="btn" ${sb} data-action="merge" data-t="${t}" data-f="${esc(o.b)}" data-k="${esc(o.a)}">توحيد باسم «${esc(nm(o.a))}»</button> <button class="btn" ${sb} data-action="merge" data-t="${t}" data-f="${esc(o.a)}" data-k="${esc(o.b)}">باسم «${esc(nm(o.b))}»</button> <button class="lnk mut" data-action="notdup" data-k="${esc(pkey(t,o.a,o.b))}">ليست مكررة</button>`}];
const prioModel=a=>cpRaw('أولويات الخطة القادمة',[['الترتيب','int'],['الجهة'],['المنطقة'],['الموقع'],['الأولوية'],['الدرجة','int'],['الأسباب','list'],['آخر زيارة','date'],['منذ (يوم)','days'],['الزيارات','int']],a.rank.filter(r=>r.rank<=SLB(a)).map(r=>[r.rank,r.name,nm(r.region),nm(r.loc),r.tier.label,r.score,r.re.map(x=>x[1]),r.last,r.since,r.n]));
const uncurCard=a=>{const P=curPlan(a);if(!P)return'';const rows=uncurRows(a);return card('غير مغطاة في '+P.name+(P.cur?' (جارية)':''),ic('flag'),rows.length?tbl('uncur',uncurCols(),rows,{ps:30}):'<p class="mut">كل الجهات مغطاة في هذه الخطة.</p>')};
const overdueCard=a=>{const rows=overdueRows(a);return card('جهات متأخرة عن الزيارة',ic('calendar'),`<p class="mut" style="font-size:12.5px;margin:0 0 10px">${cn(rows.length,U.site)} مرّ على آخر زيارة لها ${a.gapT} يوماً أو أكثر، مرتبة حسب المنطقة.</p>`+(rows.length?tbl('overdue',overdueCols(),rows,{ps:30}):EMP))};
const SECS=[['sum','الملخص والمؤشرات'],['plans','الخطط: الأرقام والتغطية'],['plsum','ملخص الخطط بالكلمات'],['trans','الانتقال بين الخطط'],['ptree','شجرة التغطية لكل خطة'],['cov','تغطية المناطق عبر الخطط'],['gaps','الفجوات الكبيرة بين الخطط'],['overdue','جهات متأخرة عن الزيارة'],['uncur','غير مغطاة في الخطة الحالية'],['prio','أولويات الخطة القادمة'],['agenda','الأجندة الأسبوعية المقترحة'],['sites','عدد الزيارات لكل جهة'],['pfac','تفصيل الجهات في كل خطة'],['regions','المناطق'],['locs','المواقع والتكلفة'],['mem','الأعضاء'],['mdet','تفاصيل كل عضو'],['mmon','الأعضاء × الشهور'],['mreg','الأعضاء × المناطق'],['pairs','الشراكات'],['cal','التقويم'],['trend','الاتجاه الشهري'],['dq','جودة البيانات'],['sched','الجدول المقترح'],['log','سجل الزيارات الكامل']];
S.rep={order:SECS.map(s=>s[0]),on:new Set(['sum','plans','ptree','cov','gaps','prio','sites','regions','mem']),mem:null,title:'تقرير المرور',author:'',charts:true,pages:true,fmt:'pdf'};
const logRows=(vs,D)=>vs.map(v=>[D(v.d),nm(v.site),nm(v.region),v.m.map(nm).join(' - ')]);
const LOGH=['التاريخ','الجهة','المنطقة','الفريق'],LOGC=[{type:'date'},{type:'text'},{type:'text'},{type:'list'}];
const activeSecs=()=>S.rep.order.filter(id=>S.rep.on.has(id)&&(id!=='locs'||S.hasLoc));
const secName=id=>SECS.find(s=>s[0]===id)[1];
const pcc=(c,i)=>{const t=c&&c[i]?c[i].type:'text';return t==='list'?'pcw':t==='text'?'':'pcn'};
const ptable=(h,r,c)=>`<table class="${[h.length>14?'sm':'',h.length<=3?'nr':''].filter(Boolean).join(' ')}"><thead><tr>${h.map((x,i)=>`<th class="${pcc(c,i)}">${esc(x)}</th>`).join('')}</tr></thead><tbody>${r.map(x=>`<tr>${x.map((v,i)=>`<td class="${pcc(c,i)}">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;