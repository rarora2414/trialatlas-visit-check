'use strict';
const el=id=>document.getElementById(id), params=new URLSearchParams(location.search);
const launchURL=new URL('launch.html',location.href).href;
el('url').textContent=location.protocol==='file:'?'Start the local server for SMART sign-in. The fictional visit works offline.':launchURL;
const issuer='https://launch.smarthealthit.org';
const validIssuer=s=>typeof s==='string' && s.startsWith(issuer+'/') && new URL(s).origin===issuer;
const reset=()=>{for(const id of ['draft','reason'])el(id).value='';el('log').textContent='';el('history').hidden=true;el('save').disabled=true};
function wipe(){
 reset(); el('visit').hidden=true;
 for(const id of ['patient','identity','chart','pick','mode','status'])el(id).textContent='';
 try{for(const key of ['SMART_KEY',sessionStorage.getItem('visit-key'),'visit-key'])if(key)sessionStorage.removeItem(key)}catch{}
}
function exit(){
 wipe();
 try{sessionStorage.setItem('visit-ended','yes')}catch{}
 location.replace(new URL('index.html',location.href))
}
el('exit').onclick=exit;
window.onpageshow=e=>{if(e.persisted)exit()};
window.onpagehide=()=>{if(!location.pathname.endsWith('/launch.html'))wipe()};
function message(s){wipe();el('intro').hidden=true;el('message').hidden=false;el('message').textContent=s+' Select End session to restart.'}
function usable(o,id){
 const q=o?.valueQuantity,t=o?.effectiveDateTime;
 return o?.resourceType==='Observation' && /^[A-Za-z0-9.-]{1,64}$/.test(o.id||'') &&
 o.subject?.reference==='Patient/'+id && ['final','amended','corrected'].includes(o.status) &&
 o.code?.coding?.some(c=>c.system==='http://loinc.org'&&c.code==='29463-7') &&
 q?.system==='http://unitsofmeasure.org' && q.code==='kg' && (!q.unit||q.unit==='kg') && !q.comparator &&
 Number.isFinite(q.value)&&q.value>0 && /^\d{4}-\d\d-\d\d(T.*)?$/.test(t||'') && Number.isFinite(Date.parse(t)) && new Date(t.slice(0,10)).toISOString().slice(0,10)===t.slice(0,10)
}
function show(patient,bundle,local=false){
 if(!patient.id||patient.resourceType!=='Patient'||bundle.resourceType!=='Bundle'||bundle.type!=='searchset')throw Error();
 const rows=(bundle.entry||[]).map(e=>e.resource).filter(o=>usable(o,patient.id)).sort((a,b)=>Date.parse(b.effectiveDateTime)-Date.parse(a.effectiveDateTime));
 if(!rows.length)return message('No matching results returned on this page. Choose a practice patient with a dated, final weight in kg.');
 el('intro').hidden=true;el('visit').hidden=false;
 el('mode').textContent=local?'● Offline example':'● SMART practice chart';
 const n=patient.name?.[0];
 el('patient').textContent=n?.text||[n?.given?.join(' '),n?.family].filter(Boolean).join(' ')||'Practice patient';
 el('identity').textContent='PATIENT / '+patient.id;
 const pick=el('pick'),draft=el('draft'),reason=el('reason'),save=el('save');
 pick.replaceChildren(...rows.map(o=>new Option(o.effectiveDateTime+'   ·   '+o.id,o.id)));
 const value=()=>rows[pick.selectedIndex].valueQuantity.value;
 function compare(){
  const v=draft.valueAsNumber,ok=Number.isFinite(v)&&v>0,diff=ok&&v!==value();
  el('status').textContent=!ok?'Missing · enter a positive weight':diff?'Review · values differ':'Match · same weight';
  el('status').className=diff?'warn':'';
  el('fix').hidden=!diff;save.disabled=!diff||!reason.value.trim();
 }
 pick.onchange=()=>{reset();draft.disabled=false;el('chart').textContent=value()+' kg';compare()};
 draft.oninput=()=>{reason.value='';compare()};reason.oninput=compare;
 save.onclick=()=>{
  compare();if(save.disabled)return;
  el('log').textContent=pick.selectedOptions[0].text+' · '+draft.value+' kg → '+value()+' kg · '+reason.value.trim();
  draft.value=value();draft.disabled=true;reason.value='';el('history').hidden=false;compare()
 };
 pick.onchange();if(local){draft.value='67';compare()}
}
el('sample').onclick=()=>show({resourceType:'Patient',id:'sample-01',name:[{text:'Jordan Example'}]},
 {resourceType:'Bundle',type:'searchset',entry:[68,66].map((value,i)=>({resource:{resourceType:'Observation',id:'visit-'+(2-i),status:'final',subject:{reference:'Patient/sample-01'},effectiveDateTime:'2026-12-'+(16-i*7).toString().padStart(2,'0'),code:{coding:[{system:'http://loinc.org',code:'29463-7'}]},valueQuantity:{system:'http://unitsofmeasure.org',code:'kg',unit:'kg',value}}}))},true);
async function start(){
 const launch=location.pathname.endsWith('/launch.html');
 if(!launch&&!location.search)return;
 // History entries must not restart or resume a SMART visit.
 if(window.performance?.getEntriesByType?.('navigation')?.[0]?.type==='back_forward')return exit();
 const state=params.get('state');
 const visitIsActive=()=>{
  try{return !!state&&state===sessionStorage.getItem('visit-key')}catch{return false}
 };
 el('intro').hidden=true;
 if(params.has('error'))return message('Sign-in was declined or interrupted.');
 try{
 if(launch){
  wipe();
  if(!validIssuer(params.get('iss'))||!params.get('launch')||[...params.keys()].some(k=>!['iss','launch'].includes(k)||params.getAll(k).length!==1))return message('Use the SMART Health IT practice launcher.');
  // An outside launcher can send us back as an ordinary new page.
  if(sessionStorage.getItem('visit-ended')){
   const notice=el('message'), begin=document.createElement('button');
   notice.hidden=false;notice.textContent='The previous visit ended. ';
   begin.type='button';begin.className='primary';begin.textContent='Start a new practice visit';
   begin.onclick=()=>{
    begin.disabled=true;
    notice.hidden=true;
    sessionStorage.removeItem('visit-ended');
    return start()
   };
   notice.append(begin);
   return
  }
  const key=crypto.randomUUID();sessionStorage.setItem('visit-key',key);
  return await FHIR.oauth2.authorize({clientId:'trialatlas-visit-check',scope:'launch patient/Patient.read patient/Observation.read',redirectUri:'index.html',pkceMode:'required',stateKey:key})
 }
 if(!params.get('code')||!visitIsActive())return message('Unrecognized sign-in return.');
 const client=await FHIR.oauth2.ready();
 if(!visitIsActive()){
  // The library may finish saving the old session after the user ends it.
  try{
   sessionStorage.removeItem(state);
   if(sessionStorage.getItem('SMART_KEY')===state)sessionStorage.removeItem('SMART_KEY')
  }catch{}
  return
 }
 const id=client.patient.id;
 if(!client.state.tokenResponse?.access_token||!validIssuer(client.state.serverUrl)||!id||!/^[A-Za-z0-9.-]{1,64}$/.test(id))return message('No authorized patient was selected.');
 const p=await client.patient.read();
 if(!visitIsActive())return;
 if(p.id!==id)return message('Patient mismatch. No data displayed.');
 const bundle=await client.request('Observation?patient='+encodeURIComponent(id)+'&code=29463-7&_count=100');
 // A reply can arrive after End session or after navigation.
 if(visitIsActive())show(p,bundle)
 }catch{if(launch||visitIsActive())message('Results unavailable. Check sign-in and the practice server.')}
}
start();
