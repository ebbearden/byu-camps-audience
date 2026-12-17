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
 $('diet').value='';$('diet').disabled=type==='waitlist'
 for(const id of ['standard','waitlist'])$(id).setAttribute('aria-pressed',id===reg)
 $('housing').value='';$('housing').disabled=reg==='waitlist'
 put('hint',reg==='waitlist'?'Housing filters apply only to enrolled campers.':'Housing and camp waitlists are separate.')
 render()
}
function render(){
 if(!catalog.length)return
 const h=val('housing'),id=val('camp'),row=catalog.find(r=>r.id===id)
 const d=val('diet')
 put('dietHint',reg==='waitlist'?'Dietary filters apply only to enrolled campers.':d==='no'?'Includes blank responses. This does not confirm that a camper has no allergies.':d==='yes'?'Includes food allergies and special diets.':'Choose a group to narrow the audience.')
 put('count',reg==='waitlist'?'Waitlist':'Enrolled')
 const group=reg==='waitlist'?'Camp waitlist':({standard:'Enrolled with confirmed housing',waitlist:'Enrolled on the housing waitlist',none:'Enrolled without housing'}[h]||'All enrolled campers')
 put('description',group+(d?' · '+$('diet').selectedOptions[0].textContent:'')+' · '+row.camp)

 const tag=d?'SC:ACTIVE:ENROLLED:'+(h?'CAMP_HOUSING_DIETARY:'+id+':'+h.toUpperCase():'CAMP_DIETARY:'+id)+':'+(d==='yes'?'Y':'N'):reg==='waitlist'?'SC:ACTIVE:WAITLIST:CAMP:'+id:'SC:ACTIVE:ENROLLED:'+(h?'CAMP_HOUSING_TYPE:'+id+':'+h.toUpperCase():'CAMP:'+id)
 const expired=row.finish<new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date())
 put('tag',tag)
 const pending=d&&h&&!combinedLive
 $('copy').disabled=!!(expired||pending)
 put('instructions',expired?'This camp has ended. Choose an active session.':pending?'Preview only. Wait for the first completed housing and dietary sync before using this tag.':'Select this exact tag in the Sports Camps audience. If the tag is missing, check the sync before sending.'+(d&&h?' Use only the combined tag to keep siblings in the correct housing group.':''))
 put('feedback','')
}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('tag').textContent);put('feedback','Tag copied.')}
 catch{const range=document.createRange();range.selectNodeContents($('tag'));const s=getSelection();s.removeAllRanges();s.addRange(range);put('feedback','Tag selected. Use your keyboard to copy it.')}
}
$('season').onchange=sports;$('sport').onchange=camps;$('camp').onchange=change;$('housing').onchange=render;$('diet').onchange=render
for(const k of ['standard','waitlist'])$(k).onclick=()=>statusChange(k)
$('reset').onclick=reset

let catalog=[],combinedLive=false
$('reset').disabled=$('copy').disabled=true
fetch('./catalog.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(list=>{
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Denver'}).format(new Date())
 combinedLive=list.combinedLive===true
 catalog=list.sessions.filter(r=>r.finish>=today)
 if(!catalog.length)throw Error()
 $('reset').disabled=false
 reset()
}).catch(()=>{put('dates','No active sessions loaded. Refresh or check the camp catalog.');document.querySelectorAll('main button,main select').forEach(el=>el.disabled=true)})
