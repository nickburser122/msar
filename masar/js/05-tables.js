/* ==================================================================
 * Masar (unified) — tables · The shared table model: every on-screen table registers in S.T (columns +
 * rows), with sorting, pagination and copy hooks. Weekday counts, the
 * top-level findings() list, and the KPI row.
 * ================================================================== */
S.T={};
function tbl(id,cols,rows,o={}){S.T[id]={cols,rows,o};return`<div id="t-${esc(id)}" data-tbl="${esc(id)}">${tblH(id)}</div>`}
const ASC=['rank','name','region','loc','tm','d'];
function sortSel(id,cols,st){return`<div class="srt">${csel('sort-'+id,`data-sortsel="${esc(id)}"`,cols.filter(c=>c.label).map(c=>[c.k,c.label]),st.k,{al:'ترتيب'})}<button class="btn" data-action="sortdir" data-t="${esc(id)}" aria-label="اتجاه الترتيب">${st.d>0?'↑':'↓'}</button></div>`}
function tblH(id){const{cols,rows,o}=S.T[id],st=S.tbl[id]??={k:o.sort??null,d:o.dir??-1,p:0},ps=tblPs(o);let R=rows;if(st.k!=null){const c=cols.find(c=>c.k===st.k);if(c){const g=c.v||(r=>r[c.k]);R=[...rows].sort((a,b)=>{const x=g(a),y=g(b);return(typeof x==='string'?x.localeCompare(y,'ar'):(x??-1e15)-(y??-1e15))*st.d})}}
S.T[id].eff=R;const pages=Math.max(1,Math.ceil(R.length/ps));if(st.p>=pages)st.p=pages-1;const P=R.slice(st.p*ps,st.p*ps+ps);
return`${o.card?sortSel(id,cols,st):''}<div class="tw${o.card?' wc':''}"><table${cols.length>5?' class="stk"':''}><thead><tr>${cols.map(c=>`<th tabindex="0" data-action="sort" data-t="${esc(id)}" data-k="${c.k}">${esc(c.label)}${st.k===c.k?(st.d>0?' ↑':' ↓'):''}</th>`).join('')}</tr></thead><tbody>${P.map(r=>`<tr>${cols.map(c=>`<td>${c.f?c.f(r):esc(r[c.k])}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${cols.length}" class="mut">—</td></tr>`}</tbody></table></div>${o.card?`<div class="cl">${P.map(o.card).join('')||EMP}</div>`:''}${pages>1?`<div class="pg"><button class="btn" data-action="page" data-t="${esc(id)}" data-d="-1">→</button><span dir="ltr">${st.p+1} / ${pages}</span><button class="btn" data-action="page" data-t="${esc(id)}" data-d="1">←</button></div>`:''}`}
const lk=(t,k)=>`<span ${act('go',{t,k})}>${esc(nm(k))}</span>`;
const logTbl=(id,vs)=>tbl(id,logCols(),vs,{sort:'d',dir:-1});
const V={};
const weekdays=vs=>{const c=cnt(vs,v=>new Date(v.d).getUTCDay());return[6,0,1,2,3,4,5].map(d=>({label:WD[d].replace(/^ال/,''),v:c.get(d)||0,full:WD[d],name:WD[d]}))};
const unvisited=()=>A('unv',()=>{const v=new Set(S.f.map(x=>x.site));return[...uniMap().keys()].filter(k=>!v.has(k))});
function kpi(l,v,cur,prev,fm=n0){let d='';if(prev!=null){const df=cur-prev;d=`<i>${df>0?'▲':df<0?'▼':'•'} ${fm(Math.abs(df))}</i>`}return`<div class="kpi"><small>${l}</small><strong>${v}</strong>${d}</div>`}
// Up to RULES.maxFindings findings across the whole data set, each
// carrying a clickable filter payload.
function findings(){const s=A('st',()=>stats(S.f)),o=[],ref=refDate();if(!s.n)return o;
const tmo=topK(s.mem)[0];if(tmo)o.push({t:`${nm(tmo[0])}: أعلى عدد زيارات (${tmo[1]})`,q:{m:[tmo[0]],mm:'any'}});
const last=new Map();S.f.forEach(v=>last.set(v.site,v.d));const ls=[...last].sort((a,b)=>a[1]-b[1])[0],dd=Math.round((ref-ls[1])/DAY);if(dd>0)o.push({t:`${nm(ls[0])}: لم تُزر منذ ${cn(dd,U.day)}`,q:{s:[ls[0]]}});
const pr=topK(A('pairs',()=>pairs(S.f)))[0];if(pr){const[a,b]=pr[0].split('|');o.push({t:`أكثر ثنائي مشترك: ${nm(a)} + ${nm(b)} (${pr[1]})`,q:{m:[a,b],mm:'all'}})}
const wd=weekdays(S.f).sort((a,b)=>b.v-a.v)[0];o.push({t:`${wd.full}: أكثر أيام المرور`,q:{}});
const ms=topK(s.site).find(x=>x[1]>1);if(ms){const g=gaps(S.f.filter(v=>v.site===ms[0]).map(v=>v.d));o.push({t:`${nm(ms[0])}: ${cn(ms[1],U.visit)} بفاصل ${cn(Math.round(g.avg),U.day)}`,q:{s:[ms[0]]}})}
const tr=topK(s.reg)[0];o.push({t:`${nm(tr[0])}: ${Math.round(tr[1]/s.n*100)}% من الزيارات`,q:{r:[tr[0]]}});
if(S.dir.size){const u=unvisited();if(u.length)o.push({t:`${cn(u.length,U.site)} في الدليل بلا زيارات`,q:{go:'sites'}})}
if(S.cost.size){const lc=new Map();S.f.forEach(v=>lc.set(v.loc,(lc.get(v.loc)||0)+v.cost));const t=topK(lc)[0];if(t&&t[1])o.push({t:`أعلى تكلفة: ${nm(t[0])} (${n0(t[1])})`,q:{l:[t[0]]}})}
const a=AN();if(a.plans.length){const P=lastPlan(a);o.unshift({t:`${P.name}: غطّت ${pct(P.cov)}% من الجهات (${P.unc.length} غير مغطاة)`,q:{go:'plans'}});const na=a.tc.crit+a.tc.high;if(na)o.push({t:`${cn(na,U.site)} تحتاج انتباه في الخطة القادمة`,q:{go:'priority'}});const bg=a.ev.filter(e=>big(e,a.gapT)).sort((x,y)=>y.days-x.days)[0];if(bg)o.push({t:`${bg.r.name}: أكبر فجوة ${bg.days} يوم`,q:{s:[bg.k]}})}
const dq=dqData(),dn=dq.ds.length+dq.dm.length;if(dn)o.splice(1,0,{t:`أسماء متشابهة قد تكون مكررة: ${dn}`,q:{go:'quality'}});return o.slice(0,RULES.maxFindings)}
function kpiRow(){const s=A('st',()=>stats(S.f)),p=S.prev?stats(S.prev):null,hc=S.cost.size>0;return`<div class="kpis">${kpi('عدد الزيارات',n0(s.n),s.n,p?.n)}${kpi('أيام المرور',n0(s.days),s.days,p?.days)}${kpi('الأعضاء',n0(s.mem.size),s.mem.size,p?.mem.size)}${kpi('الجهات',n0(s.site.size),s.site.size,p?.site.size)}${kpi('المناطق',n0(s.reg.size),s.reg.size,p?.reg.size)}${kpi('متوسط حجم الفريق',n1(s.team),s.team,p?.team,n1)}${hc?kpi('إجمالي التكلفة',n0(s.cost),s.cost,p?.cost)+kpi('إجمالي المسافة',n0(s.km)+' كم',s.km,p?.km):''}${covK()}</div>`}