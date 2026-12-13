/* ==================================================================
 * Masar (unified) — init · Bootstrap: restore saved data from masar.v1 (or migrate the lite rebuild's
 * masar.v4 on first run), apply theme and hash, build and render.
 * ================================================================== */
(function init(){$('#logo').innerHTML=LOGO+'<span>مَسار</span>';$('#bdata').innerHTML=ic('db')+'<span>البيانات</span>';$('#brep').innerHTML=ic('download')+'<span>تقرير</span>';$('#bcp').innerHTML=ic('copy')+'<span>نسخ التبويب</span>';
let st=null;try{st=JSON.parse(localStorage.getItem('masar.v1'))}catch(e){}
if(st&&st.raw){S.raw={a:'',b:'',c:'',...st.raw};applyCfg(st)}else{let L4=null;try{L4=JSON.parse(localStorage.getItem('masar.v4'))}catch(e){}S.raw=L4&&typeof L4.a==='string'&&L4.a.trim()?{a:L4.a,b:L4.b||'',c:L4.c||''}:{a:SA,b:SB,c:SC}};
applyTheme(document.documentElement.dataset.pref||'system');syncTop();if(document.fonts){document.fonts.ready.then(()=>{syncTop();fitDock();placeBlob(true);scrollTab();markScroll()});document.fonts.addEventListener('loadingdone',()=>{syncTop();fitDock();placeBlob(true);scrollTab();markScroll()})}if(window.ResizeObserver)new ResizeObserver(()=>{if(performance.now()-swAt>450)placeBlob(true)}).observe($('#dock'));readHash();build();save();refresh()})();