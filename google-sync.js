import {validateSheetRecord} from './sheet-choices.js';
import {attendance,amounts,number} from './core.js';
export function buildSyncPayload(state,day,sourceId,nonce){
 const records=state.records.filter(r=>r.day===day&&r.state==='完了'),events=state.work[day]||[],w=attendance(events);
 if(!w.start||!w.end||w.active||w.invalid)throw Error('出勤・退勤と休憩終了を確認してください。');
 if(day.slice(0,7)!=='2026-12')throw Error('現在のExcel連携先は2026年12月です。別の月は連携先の変更が必要です。');
 if(records.length>10)throw Error('Excelの案内明細は1日10件までです。');
 let total=0,card=0;
 for(const r of records){const f=r.fields,a=amounts(f);validateSheetRecord(f);if(r.billingPending||!number(f.base)||number(f.discount)>number(f.base))throw Error('料金を確定してから反映してください。');if(a.incoming||a.outgoing||f.type==='パス渡し'||number(f.cars)!==1)throw Error('パス・タンデム・複数台の配分確認が必要な記録があります。');if(Number(f.rate)!==.5)throw Error('連携先のGoogle表は歩合50%です。異なる歩合の照合が必要です。');if(number(f.personalDiscount)||number(f.expense))throw Error('自腹割引・その他経費の計算ルールの照合が必要です。');total+=a.gross;card+=a.card;}
 const draft=state.settings.salesDrafts?.[day];if(draft&&(Number(String(draft.total).replace(/,/g,''))!==total||Number(String(draft.card).replace(/,/g,''))!==card))throw Error('salesの手修正と営業記録の金額が異なります。精算の「営業記録から反映」で確認してください。');
 return {version:2,sourceId,nonce,day,records:records.map(r=>({id:r.id,day:r.day,state:r.state,billingPending:r.billingPending,fields:r.fields})),events};
}
export function mountGoogleSync({getState,getDay,save,toast}){
 const $=id=>document.getElementById(id);let popup=null,pendingNonce='',pendingDay='';
 const panel=document.createElement('article');panel.innerHTML='<h2>Google連携</h2><p class="hint">mstblack25@gmail.com で接続します。日次の営業記録を、案内明細のExcelとGoogleの売上管理表に反映します。</p><label for="googleSyncUrl">Google連携URL<input type="url" id="googleSyncUrl" placeholder="https://script.google.com/macros/s/…/exec"></label><button id="googleSyncSave">接続先を保存</button> <button id="googleSyncCheck">Googleで接続を確認</button><p class="hint" id="googleSyncSetupStatus"></p>';$('settings').append(panel);
 const syncBox=document.createElement('article');syncBox.innerHTML='<h2>日次データの反映</h2><p class="hint">営業記録・勤怠を確認後、Googleの確認画面から両ファイルに反映します。入力欄だけに反映します。表・数式・書式・プルダウンは変更しません。既存の手入力行は上書きしません。</p><button id="googleSyncSend" class="primary wide">この営業日を両方に反映</button><p class="hint" id="googleSyncStatus"></p>';$('settle').append(syncBox);
 function validUrl(raw){let u;try{u=new URL(raw)}catch{throw Error('Google連携URLを入力してください。')}if(u.origin!=='https://script.google.com'||!/^\/macros\/s\/[\w-]+\/exec$/.test(u.pathname))throw Error('Google Apps Scriptの連携URLを入力してください。');return u.href;}
 function render(){const s=getState();if(document.activeElement!==$('googleSyncUrl'))$('googleSyncUrl').value=s.settings.googleSyncUrl||'';$('googleSyncSetupStatus').textContent=s.settings.googleSyncUrl?'接続先を保存済み。初回はGoogleでアクセス許可を確認してください。':'初回のGoogle連携設定が必要です。';const last=s.settings.googleSyncResults?.[getDay()];$('googleSyncStatus').textContent=last?last.message:'まだ両ファイルへの反映は確認されていません。';}
 $('googleSyncSave').onclick=async()=>{try{getState().settings.googleSyncUrl=validUrl($('googleSyncUrl').value.trim());await save();render();toast('接続先を保存しました')}catch(e){toast(e.message)}};
 $('googleSyncCheck').onclick=()=>{try{window.open(validUrl($('googleSyncUrl').value.trim()),'_blank','noopener')}catch(e){toast(e.message)}};
 $('googleSyncSend').onclick=async()=>{let payload,url;try{const state=getState();url=validUrl(state.settings.googleSyncUrl||'');state.settings.googleSyncSourceId??=crypto.randomUUID();pendingNonce=crypto.randomUUID();pendingDay=getDay();payload=buildSyncPayload(state,getDay(),state.settings.googleSyncSourceId,pendingNonce);popup=window.open('about:blank','hody-google-sync');if(!popup)throw Error('Googleの確認画面を開けません。ポップアップを許可してください。');await save();const form=document.createElement('form');form.method='POST';form.action=url;form.target='hody-google-sync';const input=document.createElement('input');input.type='hidden';input.name='payload';input.value=JSON.stringify(payload);form.append(input);document.body.append(form);form.submit();form.remove();$('googleSyncStatus').textContent='Googleの画面で反映内容を確認してください。まだ反映完了ではありません。';}catch(e){toast(e.message)}};
 window.addEventListener('message',async e=>{if(e.origin!==location.origin||e.source!==popup||e.data?.type!=='hody-google-sync-result'||e.data.nonce!==pendingNonce)return;const s=getState();s.settings.googleSyncResults??={};s.settings.googleSyncResults[pendingDay]={ok:e.data.ok===true,message:String(e.data.message||''),at:new Date().toISOString()};await save();render();toast(e.data.message);pendingNonce='';});
 const prefix='#hody-sync-result=';if(location.hash.startsWith(prefix)){try{const result=JSON.parse(decodeURIComponent(location.hash.slice(prefix.length)));if(window.opener){window.opener.postMessage({type:'hody-google-sync-result',...result},location.origin);window.close();}history.replaceState(null,'',location.pathname+location.search);}catch{}}
 return render;
}
