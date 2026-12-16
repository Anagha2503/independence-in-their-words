/* Community contributions module (Supabase REST, public key only).
   All visitor text is rendered with textContent. Styles/colours come from fixed allow-lists. */
(function(){
'use strict';
const cfg=window.SUPABASE_CONFIG||{};
const configured=!!cfg.url&&!!cfg.anonKey&&!/YOUR_/.test(cfg.url+cfg.anonKey);
const API=(cfg.url||'')+'/rest/v1/community_submissions';
const HDR={apikey:cfg.anonKey}; /* public key only; the gateway adds the rest */
const MAXLEN=200,POLL_MS=60000;
const $=(s,r=document)=>r.querySelector(s);
let openedAt=0,lastKey='';

/* ---- allow-lists (must match supabase/migration_001_community_form.sql) ---- */
const STYLES={handwritten:'Handwritten',bold:'Bold',playful:'Playful',minimal:'Minimal'};
const COLORS={'#F5E7CE':['cream','Warm cream'],'#FFCA43':['yellow','Yellow'],'#FF5157':['coral','Coral'],'#4BC3BB':['teal','Teal'],'#B99AFF':['lavender','Lavender']};
const AGE=['Under 18','18–29','30–44','45–59','60–69','70–79','80+','Prefer not to say'];
const GENDER=['Woman','Man','Non-binary','Prefer not to say'];
const REL=['I am 60 or older','I am a family member of an older adult','I am a caregiver or domestic support worker','I work in healthcare or senior care','None of the above'];
const SUP=['I receive support from others','I provide support to someone else','I both receive and provide support','I currently neither receive nor provide support','Prefer not to say'];
const SUPYES=SUP.slice(0,3);
const TYPES=['Mobility and getting around','Household tasks and daily activities','Errands and appointments','Health and medication','Companionship and emotional support','Financial support','Decision-making and coordination','Other'];

window.communityLook=function(x){const s=STYLES[x&&x.font_style]?x.font_style:'handwritten';const c=COLORS[String(x&&x.font_color||'').toUpperCase()];return{fs:s,fc:c?c[0]:'cream'}};

/* ---- reading approved voices (display fields only; demographics are not readable publicly) ---- */
async function fetchApproved(){
 if(!configured)return;
 try{
  const res=await fetch(API+'?select=id,response_text,approved_at,font_style,font_color&status=eq.approved&order=approved_at.desc&limit=120',{headers:HDR,cache:'no-store'});
  if(!res.ok)throw new Error(res.status);
  const rows=(await res.json()).filter(r=>typeof r.response_text==='string');
  const key=rows.map(r=>[r.id,r.font_style,r.font_color].join(':')).join(',');
  if(key!==lastKey){lastKey=key;Community.list=rows;
   if(!document.querySelector('.cm.open')&&!document.querySelector('#panel.open'))renderWall();updateCount()}
 }catch(e){const n=$('#ccount');if(n)n.textContent='Community voices could not be loaded right now.';
  console.warn('Community voices unavailable ('+(e&&e.message||e)+'). Check: Supabase URL/key in the page, project not paused, no ad-blocker/network blocking supabase.co.')}
}
function updateCount(){const n=$('#ccount');if(n)n.textContent=Community.list.length?Community.list.length+' community voice'+(Community.list.length>1?'s':'')+' on the wall.':'No community voices published yet.'}

/* ---- modal helpers ---- */
function modal(id,html){const m=document.createElement('div');m.className='cm';m.id=id;m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.innerHTML='<div class="box">'+html+'</div>';
 m.addEventListener('click',e=>{if(e.target===m)close(m)});document.body.appendChild(m);return m}
function close(m){m.classList.remove('open')}
function open(m,focus){m.classList.add('open');const f=focus||m.querySelector('textarea,button');f&&f.focus()}
addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.cm.open').forEach(close)});

const radios=(name,opts,def)=>opts.map(o=>`<label class="opt"><input type="radio" name="${name}" value="${o}"${o===def?' checked':''}><span>${o}</span></label>`).join('');
const checks=(name,opts)=>opts.map(o=>`<label class="opt"><input type="checkbox" name="${name}" value="${o}"><span>${o}</span></label>`).join('');
const val=(m,name)=>{const e=m.querySelector(`input[name="${name}"]:checked`);return e?e.value:null};

/* ---- submit experience ---- */
function buildSubmitModal(){
 const m=modal('submitModal',`
 <div id="st1"><span class="kick">Add your voice · anyone can answer</span>
  <h3 class="big">What does independence mean to you?</h3>
  <p class="sub">One word, a sentence, a feeling. There is no right or wrong answer.</p>
  <label class="vh" for="sText">Your answer</label><textarea id="sText" maxlength="${MAXLEN}" placeholder="Independence is…"></textarea><div class="cnt" id="sCnt">0 / ${MAXLEN}</div>
  <fieldset><legend>How should it look on the wall?</legend><div class="opts">${Object.entries(STYLES).map(([k,l],i)=>`<label class="opt sty"><input type="radio" name="fs" value="${k}"${i===0?' checked':''}><span class="fs-${k}">Aa<small>${l}</small></span></label>`).join('')}</div></fieldset>
  <fieldset><legend>Colour</legend><div class="opts">${Object.entries(COLORS).map(([hex,[k,l]],i)=>`<label class="sw fc-${k}"><input type="radio" name="fc" value="${hex}"${i===0?' checked':''}><span class="dot"></span><span class="vh">${l}</span></label>`).join('')}</div></fieldset>
  <div class="pvwrap" aria-live="polite"><small>Preview on the wall</small><div class="pv empty fs-handwritten fc-cream" id="pv">Independence is…</div></div>
  <div class="hp" aria-hidden="true"><label>Website<input id="sHp" tabindex="-1" autocomplete="off"></label></div>
  <div class="acts"><button class="go" id="sNext">Continue</button><button class="skip" id="sSkip">Skip</button></div>
  <div class="msg" id="sMsg1" role="status"></div>
  <p class="cnote">Contributions are reviewed before they appear. They are community voices, kept separate from the research and never counted in its findings. Please don’t include names, phone numbers or email addresses.</p></div>
 <div id="st2" hidden><span class="kick">Optional · a little about you</span><h3 class="big" style="font-size:clamp(26px,5vw,40px)">Who is behind the words?</h3>
  <p class="priv">Every question here is optional. Your answers are stored privately for research analysis and are <b>never shown</b> on the wall.</p>
  <fieldset><legend>Which age group do you belong to?</legend><div class="opts">${radios('age',AGE,'Prefer not to say')}</div></fieldset>
  <fieldset><legend>How do you identify?</legend><div class="opts">${radios('gender',GENDER,'Prefer not to say')}</div></fieldset>
  <fieldset><legend>Which best describes you? <button type="button" class="clr" data-clear="rel">clear</button></legend><div class="opts">${radios('rel',REL,null)}</div></fieldset>
  <fieldset><legend>What is your relationship with everyday support?</legend><div class="opts">${radios('sup',SUP,'Prefer not to say')}</div></fieldset>
  <fieldset id="typeSet" hidden><legend>What kind of support is involved? (optional, choose any)</legend><div class="opts">${checks('types',TYPES)}</div></fieldset>
  <div class="acts"><button class="go" id="sGo">Add to the wall</button><button class="alt" id="sBack">Back</button><button class="skip" id="sSkipQ">Skip these questions and add</button></div>
  <div class="msg" id="sMsg2" role="status"></div></div>
 <div id="sDone" hidden><h3 class="big" style="color:var(--yel)">Thank you</h3><p class="sub">Your voice has been added to the collection. Thank you for being part of this wall.</p><p class="cnote">It will appear on the wall once it has been reviewed.</p><div class="acts"><button class="go" id="sClose">Back to the wall</button></div></div>`);
 const ta=$('#sText',m),cnt=$('#sCnt',m),pv=$('#pv',m);
 const refresh=()=>{const t=clean(ta.value);pv.textContent=t||'Independence is…';pv.classList.toggle('empty',!t);
  pv.className='pv fs-'+val(m,'fs')+' fc-'+COLORS[val(m,'fc')][0]+(t?'':' empty');cnt.textContent=ta.value.length+' / '+MAXLEN;cnt.classList.toggle('warn',ta.value.length>=MAXLEN)};
 ta.addEventListener('input',refresh);m.querySelectorAll('input[name=fs],input[name=fc]').forEach(i=>i.addEventListener('change',refresh));
 m.querySelectorAll('input[name=sup]').forEach(i=>i.addEventListener('change',()=>{const show=SUPYES.includes(val(m,'sup'));$('#typeSet',m).hidden=!show;if(!show)m.querySelectorAll('input[name=types]').forEach(c=>c.checked=false)}));
 m.querySelector('[data-clear=rel]').onclick=()=>m.querySelectorAll('input[name=rel]').forEach(r=>r.checked=false);
 $('#sSkip',m).onclick=$('#sClose',m).onclick=()=>close(m);
 $('#sNext',m).onclick=()=>{const t=clean(ta.value),msg=$('#sMsg1',m);
  if(!t)return msg.textContent='Please write something first. A single word is fine.';
  const bad=problem(t);if(bad)return msg.textContent=bad;msg.textContent='';$('#st1',m).hidden=true;$('#st2',m).hidden=false;m.scrollTop=0;$('#st2 input:checked',m).focus()};
 $('#sBack',m).onclick=()=>{$('#st2',m).hidden=true;$('#st1',m).hidden=false;ta.focus()};
 $('#sGo',m).onclick=()=>submit(false);$('#sSkipQ',m).onclick=()=>submit(true);
 m._refresh=refresh;
}
const clean=s=>s.replace(/<[^>]*>/g,' ').replace(/[<>]/g,'').replace(/\s+/g,' ').trim();
function problem(t){
 if(t.length>MAXLEN)return 'Please keep it to '+MAXLEN+' characters.';
 if(/https?:\/\/|www\./i.test(t)||/(.)\1{9,}/.test(t))return 'Links and repeated characters can’t be added.';
 if(/[\w.+-]+@[\w-]+\.[\w.]+/.test(t)||/\+?\d[\d\s().-]{8,}\d/.test(t))return 'Please don’t include email addresses or phone numbers.';
 return '';
}
function openSubmit(){
 const m=$('#submitModal');
 m.querySelectorAll('input[type=checkbox]').forEach(c=>c.checked=false);
 [['fs','handwritten'],['fc','#F5E7CE'],['age','Prefer not to say'],['gender','Prefer not to say'],['sup','Prefer not to say']].forEach(([n,v])=>{const e=m.querySelector(`input[name=${n}][value="${v}"]`);if(e)e.checked=true});
 m.querySelectorAll('input[name=rel]').forEach(r=>r.checked=false);$('#typeSet',m).hidden=true;$('#sText',m).value='';
 $('#st1',m).hidden=false;$('#st2',m).hidden=true;$('#sDone',m).hidden=true;$('#sMsg1',m).textContent=$('#sMsg2',m).textContent='';m._refresh();
 openedAt=Date.now();open(m,$('#sText',m));
 if(!configured)$('#sMsg1',m).textContent='Contributions are not connected yet: the site owner needs to add Supabase details in supabase-config.js.';
}
async function submit(skipQ){
 const m=$('#submitModal'),msg=$('#sMsg2',m),btns=[$('#sGo',m),$('#sSkipQ',m)];
 const fail=t=>{msg.textContent=t};
 if(!configured)return fail('Contributions are not connected yet.');
 const text=clean($('#sText',m).value);if(!text)return fail('Please write something first.');
 const bad=problem(text);if(bad)return fail(bad);
 let last=0;try{last=+localStorage.getItem('iitw_last')||0}catch(e){}
 if(Date.now()-last<45000)return fail('Please wait a moment before adding another voice.');
 if(Date.now()-openedAt<2500)return fail('Take a moment, then press the button again.');
 if($('#sHp',m).value){$('#st2',m).hidden=true;$('#sDone',m).hidden=false;return} // honeypot: pretend success
 const body={response_text:text,status:'pending',font_style:val(m,'fs')||'handwritten',font_color:val(m,'fc')||'#F5E7CE'};
 if(!skipQ){
  const sup=val(m,'sup')||'Prefer not to say';
  Object.assign(body,{age_group:val(m,'age')||'Prefer not to say',gender:val(m,'gender')||'Prefer not to say',relationship_to_care:val(m,'rel')||'Not provided',support_relationship:sup,
   support_types:SUPYES.includes(sup)?[...m.querySelectorAll('input[name=types]:checked')].map(c=>c.value):[]});
 }
 btns.forEach(b=>b.disabled=true);msg.textContent='';
 try{
  const res=await fetch(API,{method:'POST',headers:{...HDR,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(body)});
  if(res.ok){try{localStorage.setItem('iitw_last',Date.now())}catch(e){}$('#st2',m).hidden=true;$('#sDone',m).hidden=false;$('#sClose',m).focus()}
  else{const b=await res.text();
   if(res.status===409||/23505|duplicate/i.test(b))fail('That exact answer is already in the collection.');
   else if(/rate_limited/.test(b)||res.status===429)fail('Please wait a little before adding another voice.');
   else fail('Something went wrong. Please try again in a moment.')}
 }catch(e){fail('Could not reach the server. Please check your connection.')}
 btns.forEach(b=>b.disabled=false);
}

/* ---- reading a community voice ---- */
function buildVoiceModal(){modal('voiceModal',`<span class="kick">Community voice</span><div class="big-quote" id="vText"></div>
 <p class="cnote">A visitor’s answer, reviewed before publication. It is not part of the research findings and is not counted in any statistic here.</p><div class="acts"><button class="go" id="vClose">Close</button></div>`);
 $('#vClose').onclick=()=>close($('#voiceModal'))}
window.openCommunity=function(x){const lk=communityLook(x),v=$('#vText');v.className='big-quote fs-'+lk.fs+' fc-'+lk.fc;v.textContent=x.response_text;open($('#voiceModal'),$('#vClose'))};

/* ---- controls on the existing page ---- */
function buildControls(){
 /* The buttons now live in index.html (so they are visible in the source). Bind them here;
    if an older index.html lacks them, create them so the feature still works. */
 const ctl=document.querySelector('header .ctl');
 if(ctl&&!$('#hdrAdd')){const h=document.createElement('button');h.id='hdrAdd';h.type='button';h.textContent='Add your voice ✎';h.onclick=openSubmit;ctl.prepend(h)}
 const st=$('#qstick');
 if(st&&!$('#invite')){const b=document.createElement('button');b.id='invite';b.type='button';b.innerHTML='Add your voice ✎<small>optional · or just keep scrolling</small>';b.onclick=openSubmit;st.appendChild(b)}
 const tools=$('#tools');
 if(tools&&!$('#voiceTools')){
  const box=document.createElement('div');box.className='tools';box.id='voiceTools';
  box.innerHTML='<div class="seg" role="group" aria-label="Which voices to show"><button type="button" data-mode="research" aria-pressed="false">Original research</button><button type="button" data-mode="community" aria-pressed="false">Community voices</button><button type="button" data-mode="both" aria-pressed="true">Both</button></div><button type="button" class="chip" id="addChip" style="--c:var(--yel)"><i></i>Add your voice</button><p class="cnote" id="voiceNote">Community voices are visitors’ own words, reviewed before publication. They are <b>not research findings</b> and are never counted in the statistics. <span id="ccount"></span></p>';
  tools.after(box);$('#addChip').onclick=openSubmit;
 }
 document.querySelectorAll('#voiceTools [data-mode]').forEach(b=>b.addEventListener('click',()=>{
  Community.mode=b.dataset.mode;document.querySelectorAll('#voiceTools [data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderWall()}));
}
window.openSubmit=openSubmit;
buildSubmitModal();buildVoiceModal();buildControls();
fetchApproved();setInterval(fetchApproved,POLL_MS);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)fetchApproved()});
})();
