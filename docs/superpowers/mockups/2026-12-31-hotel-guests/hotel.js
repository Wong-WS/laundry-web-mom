// THROWAWAY MOCKUP: shows the message, never opens WhatsApp, no tracking.
const $=s=>document.querySelector(s),f=$('#bookForm'),H=36e5;
const S={express:['Express','4 hours',4,'RM15/kg','from RM10/item'],same:['Same day','8 hours',8,'RM10/kg','from RM8/item'],next:['Next day','24 hours',24,'RM7.50/kg','from RM6/item'],two:['2 days','48 hours',48,'RM5/kg','from RM4/item']};
// Dates below hold Penang wall-clock time in their UTC fields.
const now=new Date(Date.now()+8*H),close=d=>[0,19,19,19,19,19,19][d.getUTCDay()];
const day=d=>d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const hr=h=>(h%12||12)+(h<12?'am':'pm'),val=n=>(new FormData(f).get(n)||'').trim();
for(let i=0;i<14;i++){const d=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()+i));if(!close(d)||(i===0&&now.getUTCHours()>=close(d)))continue;f.date.add(new Option((i===0?'Today, ':i===1?'Tomorrow, ':'')+day(d),d.toISOString()))}
function times(){const d=new Date(f.date.value),old=f.time.value;f.time.length=0;for(let h=8;h<=close(d);h++){if(+d+h*H>+now)f.time.add(new Option(hr(h),h))}if([...f.time.options].some(o=>o.value===old))f.time.value=old}
const pickup=()=>new Date(+new Date(f.date.value)+f.time.value*H);
function speeds(){const p=pickup(),c=close(p),iron=val('service')==='Wash & Ironing';for(const k in S){const s=S[k],r=f.querySelector(`[name=speed][value=${k}]`),off=s[2]<24&&p.getUTCHours()+s[2]>c;r.disabled=off;r.parentNode.querySelector('small').textContent=off?`Needs pickup by ${hr(c-s[2])} on this day`:`${s[1]}, ${iron?s[4]:s[3]}`;if(off&&r.checked)f.querySelector('[value=next]').checked=true}
const due=new Date(+p+S[val('speed')][2]*H);let b=due;if(!close(due)||due.getUTCHours()>close(due)){b=new Date(due);do b=new Date(+b+24*H);while(!close(b));b.setUTCHours(8)}
$('#back').textContent=b===due?`Back at your hotel before ${hr(b.getUTCHours())}, ${day(b)}.`:`We don't deliver ${close(due)?'that late':'on Sundays'}, so this comes back on ${day(b)}.`}
function pay(){$('#hang').hidden=val('service')!=='Wash & Ironing';const c=val('payment')==='Cash';$('#cash').hidden=!c;f.pocket.required=c}
f.addEventListener('change',e=>{if(e.target===f.date)times();speeds();pay()});
f.addEventListener('input',e=>e.target.parentNode.querySelector('.err')?.remove());
f.addEventListener('submit',e=>{e.preventDefault();f.querySelectorAll('.err').forEach(x=>x.remove());const bad=[...f.elements].filter(x=>x.required&&!x.value.trim());bad.forEach(x=>{const p=document.createElement('p');p.className='err';p.textContent=x.dataset.err;x.after(p)});if(bad[0])return bad[0].focus();
const s=S[val('speed')],p=pickup(),iron=val('service')==='Wash & Ironing',gt=val('area')==='Georgetown';
$('#msg').textContent=[`Hi! I'd like a laundry pickup. (Ref H-${1000+Math.floor(Math.random()*9000)})`,`Name: ${val('name')}, Room ${val('room')}`,`Hotel: ${val('hotel')}, ${val('area')}`,`Service: ${val('service')}, ${s[0].toLowerCase()} (${iron?s[4]:s[3]})`,iron&&f.hangers.checked&&'Hangers: Yes please (RM1 each)',`Pickup: ${day(p)}, ${hr(p.getUTCHours())}`,`Delivery: ${gt?'RM10':'RM5'} each way`,`Payment: ${val('payment')}${val('payment')==='Cash'?', in the '+val('pocket'):''}`,val('notes')&&'Notes: '+val('notes'),`I'll send a photo once the bag is at reception.`].filter(Boolean).join('\n');
f.hidden=true;$('#done').hidden=false;$('#done h2').focus();$('#done').scrollIntoView({block:'center'})});
$('#again').onclick=()=>{$('#done').hidden=true;f.hidden=false;f.scrollIntoView()};
times();speeds();pay();
