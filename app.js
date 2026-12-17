'use strict'
const $=id=>document.getElementById(id), val=id=>$(id).value, put=(id,v)=>$(id).textContent=v
let reg='standard'
function options(id,list,all){
 const el=$(id);el.replaceChildren()
 if(all)el.add(new Option(all,''))
 for(const [key,label] of list)el.add(new Option(label,key))
}
function distinct(rows,key){
 return [...new Set(rows.map(r=>r[key]))].sort().map(v=>[v,v])
}
function reset(){
 options('season',distinct(catalog,'season'),'All seasons')
 sports()
}
function inSeason(r){return !val('season')||val('season')===r.season}
function sports(){
 options('sport',distinct(catalog.filter(inSeason),'sport'),'All sports')
 camps()
}
function camps(){
 options('camp',new Map(catalog.filter(r=>inSeason(r)&&(!val('sport')||val('sport')===r.sport)).map(r=>[r.id,r.camp+' (#'+r.id+')'])))
 change()
}
function change(){
 const r=catalog.find(r=>r.id===val('camp'))
 const date=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
 put('dates',date(r.start)+(r.start===r.finish?'':' – '+date(r.finish))+'  ·  Camp #'+r.id)
 statusChange('standard')
}
function statusChange(type){
 if(!catalog.length)return
 reg=type
 $('diet').value='';$('diet').disabled=type==='waitlist'||typeof snapshot.combinedLive!=='boolean'
 for(const id of ['standard','waitlist'])$(id).setAttribute('aria-pressed',id===reg)
 $('housing').value='';$('housing').disabled=reg==='waitlist'
 put('hint',reg==='waitlist'?'Housing filters apply only to enrolled campers.':'Housing and camp waitlists are separate.')
 render()
}
function render(){
 if(!catalog.length)return
 const h=val('housing'),id=val('camp'),row=catalog.find(r=>r.id===id)
 const rows=catalog.filter(r=>r.id===id&&r.reg===reg&&(h||'all')===r.housing)
 const d=val('diet'),pending=d&&h&&!snapshot.combinedLive
 const n=rows.reduce((a,r)=>a+r[d?d+'Parents':'parents']*1,0),m=rows.reduce((a,r)=>a+r[d?d+'Campers':'campers']*1,0)
 put('dietHint',reg==='waitlist'?'Dietary filters apply only to enrolled campers.':d==='no'?'Includes blank responses. This does not confirm that a camper has no allergies.':d==='yes'?'Includes food allergies and special diets.':'Choose a group to narrow the audience.')
 put('count',n);put('matches',m);put('dupes',m-n)
 const group=reg==='waitlist'?'Camp waitlist':({standard:'Enrolled with confirmed housing',waitlist:'Enrolled on the housing waitlist',none:'Enrolled without housing'}[h]||'All enrolled campers')
 put('description',group+(d?' · '+$('diet').selectedOptions[0].textContent:'')+' · '+row.camp)
 put('source','Snapshot · '+new Date(snapshot.asOf).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Denver'})+' MT'+(Date.now()-Date.parse(snapshot.asOf)>30*3600000?' · Refresh overdue':''))
 const tag=d?'SC:ACTIVE:ENROLLED:'+(h?'CAMP_HOUSING_DIETARY:'+id+':'+h.toUpperCase():'CAMP_DIETARY:'+id)+':'+(d==='yes'?'Y':'N'):reg==='waitlist'?'SC:ACTIVE:WAITLIST:CAMP:'+id:'SC:ACTIVE:ENROLLED:'+(h?'CAMP_HOUSING_TYPE:'+id+':'+h.toUpperCase():'CAMP:'+id)
 const expired=row.finish<new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date())
 put('tag',tag)
 $('copy').disabled=!!(expired||pending||d&&!n)
 put('instructions',expired?'This camp has ended. Choose an active session.':pending?'Preview only. Wait for the first completed daily tag sync before using this combination.':d&&!n?'No matches in the snapshot. Check again after the next sync.':d?'Use only this tag. A family is counted as reported if any enrolled camper in the selected group has a reported restriction.':(n?'Select this exact tag in the Sports Camps audience.':'No matches in the snapshot. Verify the tag and current registrations before using it.')+(reg==='waitlist'?' Check the Operational preference group before sending.':h?' This tag already includes the camp and enrollment status.':''))
 put('feedback','')
}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('tag').textContent);put('feedback','Tag copied.')}
 catch{const range=document.createRange();range.selectNodeContents($('tag'));const s=getSelection();s.removeAllRanges();s.addRange(range);put('feedback','Tag selected. Use your keyboard to copy it.')}
}
$('season').onchange=sports;$('sport').onchange=camps;$('camp').onchange=change;$('housing').onchange=render;$('diet').onchange=render
for(const k of ['standard','waitlist'])$(k).onclick=()=>statusChange(k)
$('reset').onclick=reset

let catalog=[],snapshot
$('reset').disabled=$('copy').disabled=true
fetch('./catalog.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date())
 snapshot=data
 catalog=data.rows.filter(r=>r.finish>=today)
 if(!catalog.length)throw Error()
 $('reset').disabled=false
 reset()
}).catch(()=>{put('count','—');put('dates','No active sessions loaded. Refresh or check the camp catalog.');document.querySelectorAll('main button,main select').forEach(el=>el.disabled=true)})
