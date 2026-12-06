import {migrate,salesPayload} from './core.js';
if(window.parent===window){
 const p=new URLSearchParams(location.search),d=new Date(),localDay=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,day=/^\d{4}-\d{2}-\d{2}$/.test(p.get('day'))?p.get('day'):localDay;
 const req=indexedDB.open('hody-management',1);req.onupgradeneeded=()=>req.result.createObjectStore('data');let db;
 req.onsuccess=()=>{db=req.result;const get=db.transaction('data').objectStore('data').get('state');get.onsuccess=()=>{const state=migrate(get.result||{});window.postMessage({type:'hody-import',day,payload:salesPayload(state,day),draft:state.settings.salesDrafts?.[day]},location.origin)};};
 window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==window||e.data?.type!=='sales-draft'||e.data.day!==day||!db)return;const draft=e.data.draft;const t=db.transaction('data','readwrite'),store=t.objectStore('data'),g=store.get('state');g.onsuccess=()=>{const state=migrate(g.result||{});state.settings.salesDrafts??={};state.settings.salesDrafts[day]=draft;store.put(state,'state')};});
 req.onerror=()=>{document.getElementById('hody-import-status').textContent='端末の営業記録を読み込めません。手入力で利用できます。'};
}
