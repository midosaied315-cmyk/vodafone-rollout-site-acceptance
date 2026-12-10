const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// Placeholder limits: set these to Vodafone's official acceptance values.
const LIM={rod:{max:5},coll:{max:5},v:{min:198,max:242},vv:{min:342,max:418},n:{max:2}};
const CHK=[
{id:'rod',t:'Lightning rod earth',u:'Ω',l:LIM.rod},
{id:'coll',t:'Collection earth system',u:'Ω',l:LIM.coll},
{id:'buz',t:'Buzzer test'},
{id:'gal',t:'Galvanizing'},
{id:'pow',t:'Power readings',u:'V',l:LIM.v,p:1},
{id:'ret',t:'الراجع (neutral to earth)',u:'V',l:LIM.n},
{id:'cln',t:'Site cleanliness'}];
let M={};let uid=0;
const PF=[['pass','Pass'],['fail','Fail'],['na','N/A']];
const PL=['L1-E','L2-E','L3-E','L1-L2','L2-L3','L3-L1'];
const seg=(n,o,k)=>`<div class="seg"${k?` data-k="${k}"`:''}>`+o.map(([v,t])=>`<label class="o"><input type="radio" name="${n}" value="${v}"><span>${t}</span></label>`).join('')+'</div>';
const lim=l=>(l.min!=null?l.min+' to '+l.max:'up to '+l.max);
const toast=t=>{$('#sum').textContent=t};

CHK.forEach(c=>{
 const d=document.createElement('div');d.className='ck';
 let b;
 if(c.p)b='<div class="g3" id="phs">'+[1,2,3,4,5,6].map(i=>`<label><span>${PL[i-1]} (V)</span><input type="number" inputmode="decimal" step="any" data-k="pow${i}"></label>`).join('')+'</div>';
 else if(c.u)b=`<input type="number" inputmode="decimal" step="any" placeholder="${c.u}" aria-label="${c.t}" data-k="${c.id}">`;
 else b=seg(c.id,PF,c.id);
 d.innerHTML=`<div class="hd"><h3>${c.t}</h3><span class="chip" id="c-${c.id}"></span></div>`+(c.l?`<p class="hint">Limit: ${lim(c.l)} ${c.u}${c.p?' phase to earth, '+lim(LIM.vv)+' V phase to phase':''}</p>`:'')+b+`<div data-m="${c.id}"></div>`;
 $('#chk').append(d);
});

function mbox(el){
 const id=el.dataset.m;M[id]=M[id]||[];
 const L=id==='lay';el.innerHTML='<label class="add">'+(L?'Add layout files':'Add photos or videos')+'<input type="file" accept="'+(L?'image/*,application/pdf':'image/*,video/*')+'" multiple></label><div class="th"></div>';
 $('input',el).onchange=e=>{M[id].push(...e.target.files);e.target.value='';draw(el,id);putM(DB.cur,id)};draw(el,id);
}
function draw(el,id){
 const t=$('.th',el);t.textContent='';
 M[id].forEach((f,i)=>{
  const d=document.createElement('div');
  if(/^image/.test(f.type)||/^video/.test(f.type)){const m=document.createElement(/^image/.test(f.type)?'img':'video');m.src=URL.createObjectURL(f);if(m.tagName==='VIDEO'){m.muted=true;m.preload='metadata'}else m.alt='';d.append(m)}else d.textContent=f.name;
  const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label','Remove');
  x.onclick=()=>{M[id].splice(i,1);draw(el,id);putM(DB.cur,id)};d.append(x);t.append(d);
 });
}

const num=()=>$$('#ants .li').forEach((r,i)=>{$('h3',r).textContent='Antenna '+(i+1);$('.sc',r).placeholder=i+1;$('.t',r).placeholder=i?'Empty = same as the antenna above':'Model / ports'});
function addAnt(a={}){
 const bid=a.b||'a'+Date.now().toString(36)+(++uid);
 const r=document.createElement('div');r.className='li';
 r.innerHTML=`<div class="hd"><h3></h3><button type="button" class="rm">Remove</button></div>
<div class="g2"><label>Sector<input class="sc" type="number" inputmode="numeric" step="1"></label><label>Height (m)<input class="h" type="number" inputmode="decimal" step="any"></label></div>
<label>Antenna<input class="t"></label>
<div class="g2"><label>Mechanical tilt (°)<input class="m" type="number" inputmode="decimal" step="any"></label><label>Azimuth (°)<input class="z" type="number" inputmode="decimal" step="any"></label></div>
<p class="hint" style="margin-top:10px">Match with SF6</p>`+seg('sf'+(++uid),[['yes','Yes'],['no','No']])+`<div data-m="${bid}"></div>`;
 $('.sc',r).value=a.sc||'';$('.t',r).value=a.t||'';$('.h',r).value=a.h||'';$('.z',r).value=a.z||'';$('.m',r).value=a.m||'';r.dataset.b=bid;mbox($('[data-m]',r));
 const s=a.s&&$(`[value="${a.s}"]`,r);if(s)s.checked=true;
 $('.rm',r).onclick=()=>{const b=r.dataset.b;delete M[b];putM(DB.cur,b);r.remove();num();sv()};
 $('#ants').append(r);num();
}
function addCast(c={}){
 const r=document.createElement('div');r.className='li';
 r.innerHTML='<div class="g2"><label>Element<input class="l" placeholder="Foundation"></label><label>Date<input class="d" type="date"></label></div><p><button type="button" class="rm">Remove</button></p>';
 $('.l',r).value=c.l||'';$('.d',r).value=c.d||'';
 $('.rm',r).onclick=()=>{r.remove();sv()};
 $('#cast').append(r);
}

const renum=k=>$$('#'+k+'l .n').forEach((n,i)=>n.textContent=(i+1)+'.');
function addNeed(k,v=''){
 const L=$('#'+k+'l'),r=document.createElement('div');r.className='nd';
 r.innerHTML=`<b class='n'></b><input class='v'><button type='button' class='rm' aria-label='Remove'>×</button>`;
 const i=$('.v',r);i.value=v;i.placeholder=k==='sm'?'Missing material':'Missing certificate';
 i.oninput=()=>{if(!r.nextElementSibling&&i.value.trim())addNeed(k)};
 $('.rm',r).onclick=()=>{r.remove();if(!L.children.length)addNeed(k);renum(k);sv()};
 L.append(r);renum(k);
}
const val=k=>{const e=$(`[data-k="${k}"]`);return !e?'':e.classList.contains('seg')?(($(':checked',e)||{}).value||''):e.type==='checkbox'?e.checked:e.value};
const rd=k=>{const v=val(k);return v===''?null:+v};
const ok=(x,l)=>(l.min==null||x>=l.min)&&(l.max==null||x<=l.max);
function st(c){
 if(c.p){const a=[1,2,3,4,5,6].map(i=>[i,rd('pow'+i)]);return a.some(x=>x[1]===null)?'':a.every(([i,x])=>ok(x,i>3?LIM.vv:c.l))?'pass':'fail'}
 if(c.u){const x=rd(c.id);return x===null?'':ok(x,c.l)?'pass':'fail'}
 return val(c.id);
}
function refresh(){
 $('#pol').hidden=val('pt')!=='Other';
 
 let p=0,f=0,n=0;
 CHK.forEach(c=>{const s=st(c),e=$('#c-'+c.id);e.textContent={pass:'Pass',fail:'Fail',na:'N/A'}[s]||'Pending';e.className='chip '+(s||'pend');s==='fail'?f++:s?p++:n++});
 const m=$('#sum');
 m.textContent=f?f+' failed, '+n+' pending':n?p+' of '+CHK.length+' checks done':'All checks complete, no failures';
 m.className=f?'fail':n?'pend':'pass';
}

function snap(){
 const f={};$$('[data-k]').forEach(e=>f[e.dataset.k]=val(e.dataset.k));
 return{f,a:$$('#ants .li').map(r=>({sc:$('.sc',r).value,t:$('.t',r).value,h:$('.h',r).value,z:$('.z',r).value,m:$('.m',r).value,b:r.dataset.b,s:($(':checked',r)||{}).value||''})),c:$$('#cast .li').map(r=>({l:$('.l',r).value,d:$('.d',r).value})),sm:$$('#sml .v').map(e=>e.value.trim()).filter(Boolean),sc:$$('#scl .v').map(e=>e.value.trim()).filter(Boolean)};
}
function load(s){
 if(s.f&&s.f.type==='Shared'){s.f.shared=true;s.f.type=s.f.sub||''}
 for(const[k,v]of Object.entries(s.f)){const e=$(`[data-k="${k}"]`);if(!e)continue;
  if(e.classList.contains('seg')){const r=v&&$(`[value="${v}"]`,e);if(r)r.checked=true}
  else if(e.type==='checkbox')e.checked=!!v;else e.value=v}
 (s.a||[]).forEach(addAnt);(s.c||[]).forEach(addCast);
 (s.sm||(s.f.sm?s.f.sm.split('\n'):[])).filter(Boolean).forEach(v=>addNeed('sm',v));(s.sc||(s.f.sc?s.f.sc.split('\n'):[])).filter(Boolean).forEach(v=>addNeed('sc',v));
}
const sv=()=>{try{DB.s[DB.cur]=snap();localStorage.setItem('vfsa2',JSON.stringify(DB));const o=$('#sl [value="'+DB.cur+'"]');if(o)o.textContent=lab(DB.cur)}catch(e){}};

const E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nl=a=>(a||[]).map((x,i)=>E((i+1)+'. '+x)).join('<br>')||'-';
const fn=f=>(f.name||'file').replace(/[^\w.-]+/g,'_');
const sn=s=>String(s||'').trim().replace(/[^\w\u0600-\u06FF.-]+/g,'_');
const FOL={site:'Site',tower:'Tower',ptype:'Power type',cast:'Concrete casting',visits:'Handover visits',lay:'Layout',short:'Shortcomings',rod:'Earth - lightning rod',coll:'Earth - collection system',buz:'Buzzer test',gal:'Galvanizing',pow:'Power readings',ret:'Neutral reading',cln:'Cleanliness'};
const pa=(id,i,x)=>[sn(val('pk'))||'No-package',sn(val('site'))||'No-site',FOL[id]||'Antenna '+(1+$$('#ants .li').findIndex(r=>r.dataset.b===id)),`${i+1}-${fn(x)}`].join('/');
const nm=()=>sn(val('site'))||'site';
const thumb=f=>new Promise(res=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{const k=Math.min(1,320/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.7))};i.onerror=()=>{URL.revokeObjectURL(u);res('')};i.src=u});
const lk=id=>(M[id]||[]).map((x,i)=>{const u=x._u||pa(id,i,x);return /^image/.test(x.type)?`<a href="${u}"><img src="${u}" width="140"></a>`:`<a href="${u}">${E(x.name)}</a>`}).join(' ');
async function xpdf(){
 const dl=await dls();if(!dl)return;
 toast('Preparing PDF…');for(const x of Object.values(M).flat())if(/^image/.test(x.type))x._u=(await thumb(x))||undefined;
 const s=snap(),f=s.f,tr=(a,b)=>`<tr><th>${E(a)}</th><td>${E(b)}</td></tr>`;
 const rows=CHK.map(c=>{const r=c.p?rdg(c,f):c.u?(f[c.id]||'-')+' '+c.u:'';return `<tr><th>${E(c.t)}</th><td>${E(r)}</td><td>${st(c)||'pending'}</td><td>${lk(c.id)}</td></tr>`}).join('');
 const h=`<style>#rp table{border-collapse:collapse;width:100%;margin:6px 0 14px}#rp th,#rp td{border:1px solid #999;padding:5px;text-align:left;vertical-align:top;font-size:13px}#rp h1{font-size:20px;margin:0 0 6px}#rp h2{font-size:16px;margin:12px 0 4px}#rp img{margin:2px}</style>
<h1>Site acceptance: ${E(f.site)}</h1><p>${E((f.shared?'Shared ':'')+f.type)}, ${E(f.date)}</p>
<table>${tr('Package',f.pk)}${tr('Evaluator',f.ev)}${tr('Contractor',f.con+' '+f.ph)}${tr('Location','N '+f.lat+', E '+f.lng)}${tr('Tower',[f.tt,f.th&&f.th+' m',f.tm].filter(Boolean).join(', '))}${tr('Power type',f.pt==='Other'?f.po:f.pt)}${tr('Handover visits',[f.vc&&'Civil team',f.vk&&'Consultant'].filter(Boolean).join(', ')||'None')}</table>
<h2>Checks</h2><table>${rows}</table>
<h2>Antennas</h2><table>${s.a.map((a,i)=>`<tr><th>Antenna ${i+1}</th><td>Sector ${E(a.sc||i+1)}, ${E(a.t)}, ${E(a.h)} m, azimuth ${E(a.z)}°, tilt ${E(a.m)}°, SF6 match: ${E(a.s||'-')}</td><td>${lk(a.b)}</td></tr>`).join('')}</table>
<h2>Concrete casting</h2><table>${s.c.map(c=>tr(c.l,c.d)).join('')}</table>
<h2>Shortcomings</h2><table><tr><th>Missing materials</th><td>${nl(s.sm)}</td></tr><tr><th>Missing consultant certificates</th><td>${nl(s.sc)}</td></tr></table><p>${lk('short')}</p>
<h2>Layout</h2><p>${E(f.lay)}</p><p>${lk('lay')}</p><h2>Site media</h2><p>${lk('site')}</p>${['tower','ptype','cast','visits'].map(id=>(M[id]||[]).length?`<h2>${FOL[id]} media</h2><p>${lk(id)}</p>`:'').join('')}`;
 const r=document.createElement('div');r.id='rp';r.style.cssText='position:absolute;left:-10000px;top:0;width:794px;padding:24px;background:#fff;color:#000;font:14px system-ui,Tahoma,sans-serif';
 r.innerHTML=h;document.body.append(r);
 try{
  await Promise.all([window.html2canvas||lib('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'),window.jspdf||lib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')]);
  await Promise.all($$('img',r).map(i=>i.decode().catch(()=>{})));
  const c=await html2canvas(r,{scale:Math.min(2,Math.sqrt(12e6/(r.offsetWidth*r.offsetHeight))),backgroundColor:'#fff'}),p=new jspdf.jsPDF('p','mm','a4'),ph=Math.floor(c.width*297/210);
  for(let y=0,k=0;y<c.height;y+=ph,k++){
   const t=document.createElement('canvas');t.width=c.width;t.height=Math.min(ph,c.height-y);
   const g=t.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,t.width,t.height);g.drawImage(c,0,y,c.width,t.height,0,0,c.width,t.height);
   if(k)p.addPage();
   p.addImage(t.toDataURL('image/jpeg',.9),'JPEG',0,0,210,t.height*210/c.width);
  }
  await dl.save({filename:nm()+'.pdf',data:p.output('blob')});
  toast('PDF ready');
 }catch(e){err(e)}finally{r.remove()}
}

const lib=u=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.onload=res;s.onerror=()=>rej(new Error('Could not load '+u.split('/')[5]));document.head.append(s)});
const MIME={xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',pdf:'application/pdf',zip:'application/zip'};
async function saveFile(name,data){
 const type=MIME[name.split('.').pop()]||'application/octet-stream',blob=data instanceof Blob?data.slice(0,data.size,type):new Blob([data],{type}),f=new File([blob],name,{type});
 if(/iPhone|iPad|iPod/.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},5000);
}
const dls=async()=>({save:({filename,data})=>saveFile(filename,data)});
const err=e=>{const c=e&&e.code;toast(c==='declined'?'Export cancelled':c==='host_unavailable'||c==='unavailable'?'This app cannot save files. Open the page link in Chrome or Safari, or on a computer, then export.':c==='too_large'?'File is too large for this device. Export fewer photos or videos.':'Export failed: '+((e&&e.message)||e))};
const rdg=(c,f)=>c.p?[1,2,3,4,5,6].map(i=>PL[i-1]+' '+(f['pow'+i]||'-')).join(' / ')+' V (3-phase)':c.u?f[c.id]:'';
async function xxls(){
 const dl=await dls();if(!dl)return;
 try{
  toast('Preparing Excel…');
  if(!window.XLSX)await lib('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  const s=snap(),f=s.f,w=XLSX.utils.book_new(),add=(n,a)=>XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(a),n);
  add('Site',[['Site number',f.site],['Package',f.pk],['Site type',(f.shared?'Shared ':'')+f.type],['Date',f.date],['Evaluator',f.ev],['Contractor',f.con],['Contractor phone',f.ph],['N',f.lat],['E',f.lng],['Tower type',f.tt],['Tower height (m)',f.th],['Tower manufacturer',f.tm],['Power type',f.pt==='Other'?f.po:f.pt],['Layout notes',f.lay],['Civil team visit',f.vc?'Yes':'No'],['Consultant visit',f.vk?'Yes':'No']]);
  add('Checks',[['Item','Reading','Limit','Result','Files']].concat(CHK.map(c=>[c.t,rdg(c,f),c.l?lim(c.l)+' '+c.u+(c.p?' phase to earth, '+lim(LIM.vv)+' V phase to phase':''):'',st(c)||'pending',(M[c.id]||[]).length])));
  add('Antennas',[['Sector','Antenna','Height (m)','Mechanical tilt (°)','Azimuth (°)','SF6 match']].concat(s.a.map((a,i)=>[a.sc||i+1,a.t,a.h,a.m,a.z,a.s])));
  add('Shortcomings',[['No.','Type','Item']].concat(s.sm.map((x,i)=>[i+1,'Material',x]),s.sc.map((x,i)=>[i+1,'Consultant certificate',x])));
  add('Concrete casting',[['Element','Date']].concat(s.c.map(c=>[c.l,c.d])));
  await dl.save({filename:nm()+'.xlsx',data:XLSX.write(w,{bookType:'xlsx',type:'array'})});
  toast('Excel ready');
 }catch(e){err(e)}
}
async function xzip(){
 const dl=await dls();if(!dl)return;
 const n=Object.values(M).flat().length;if(!n)return toast('Add photos or videos first.');
 try{
  toast('Zipping '+n+' files…');
  const z=new JSZip();
  Object.entries(M).forEach(([id,a])=>a.forEach((x,i)=>z.file(pa(id,i,x),x)));
  await dl.save({filename:nm()+'-media.zip',data:await z.generateAsync({type:'blob',compression:'STORE'})});
  toast('Zip ready');
 }catch(e){err(e)}
}
const nn=v=>v===''||isNaN(+v)?v:+v;
function mkx(name,R,mg,cw){
 const L=j=>String.fromCharCode(65+j),X=`<?xml version='1.0' encoding='UTF-8' standalone='yes'?>`,N=`xmlns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'`,P='http://schemas.openxmlformats.org/',z=new JSZip();
 const sd=R.map((r,i)=>`<row r='${i+1}'>`+r.map((v,j)=>{const c=`<c r='${L(j)}${i+1}' s='${i===0||j===0?1:2}'`;return typeof v==='number'?`${c}><v>${v}</v></c>`:v?`${c} t='inlineStr'><is><t>${E(v)}</t></is></c>`:`${c}/>`}).join('')+'</row>').join('');
 const b=`<border><left style='thin'/><right style='thin'/><top style='thin'/><bottom style='thin'/><diagonal/></border>`;
 z.file('[Content_Types].xml',X+`<Types xmlns='${P}package/2006/content-types'><Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/><Default Extension='xml' ContentType='application/xml'/><Override PartName='/xl/workbook.xml' ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml'/><Override PartName='/xl/worksheets/sheet1.xml' ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml'/><Override PartName='/xl/styles.xml' ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml'/></Types>`);
 z.file('_rels/.rels',X+`<Relationships xmlns='${P}package/2006/relationships'><Relationship Id='rId1' Type='${P}officeDocument/2006/relationships/officeDocument' Target='xl/workbook.xml'/></Relationships>`);
 z.file('xl/workbook.xml',X+`<workbook ${N} xmlns:r='${P}officeDocument/2006/relationships'><sheets><sheet name='${E(name)}' sheetId='1' r:id='rId1'/></sheets></workbook>`);
 z.file('xl/_rels/workbook.xml.rels',X+`<Relationships xmlns='${P}package/2006/relationships'><Relationship Id='rId1' Type='${P}officeDocument/2006/relationships/worksheet' Target='worksheets/sheet1.xml'/><Relationship Id='rId2' Type='${P}officeDocument/2006/relationships/styles' Target='styles.xml'/></Relationships>`);
 z.file('xl/styles.xml',X+`<styleSheet ${N}><fonts count='2'><font><sz val='11'/><name val='Calibri'/></font><font><b/><sz val='9'/><name val='Calibri'/></font></fonts><fills count='2'><fill><patternFill patternType='none'/></fill><fill><patternFill patternType='gray125'/></fill></fills><borders count='2'><border><left/><right/><top/><bottom/><diagonal/></border>${b}</borders><cellStyleXfs count='1'><xf numFmtId='0' fontId='0' fillId='0' borderId='0'/></cellStyleXfs><cellXfs count='3'><xf numFmtId='0' fontId='0' fillId='0' borderId='0' xfId='0'/><xf numFmtId='0' fontId='1' fillId='0' borderId='1' xfId='0' applyFont='1' applyBorder='1' applyAlignment='1'><alignment vertical='center' wrapText='1'/></xf><xf numFmtId='0' fontId='0' fillId='0' borderId='1' xfId='0' applyBorder='1' applyAlignment='1'><alignment vertical='center' wrapText='1'/></xf></cellXfs><cellStyles count='1'><cellStyle name='Normal' xfId='0' builtinId='0'/></cellStyles></styleSheet>`);
 z.file('xl/worksheets/sheet1.xml',X+`<worksheet ${N}><cols>${cw.map((w,j)=>`<col min='${j+1}' max='${j+1}' width='${w}' customWidth='1'/>`).join('')}</cols><sheetData>${sd}</sheetData>${mg.length?`<mergeCells count='${mg.length}'>${mg.map(m=>`<mergeCell ref='${m}'/>`).join('')}</mergeCells>`:''}</worksheet>`);
 return z.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
async function sf6x(s){
 const A=s.a,f=s.f,R=[['Sector','Antenna','height','Mechanical tilt','azimuth']],mg=[];let h=0;
 A.forEach((a,k)=>{
  const same=k>0&&(!a.t||a.t===A[h].t);
  if(!same)h=k;
  R.push([nn(a.sc||k+1),same?null:a.t,nn(a.h),nn(a.m),nn(a.z)]);
  if(same&&(k+1===A.length||(A[k+1].t&&A[k+1].t!==A[h].t)))mg.push('B'+(h+2)+':B'+(k+2));
 });
 R.push([],['N',nn(f.lat)],['E',nn(f.lng)]);
 return mkx('Sheet1 - الجدول ١',R,mg,[8.9,34.5,8.9,11.4,8.9]);
}
async function xsf6(){
 const dl=await dls();if(!dl)return;
 const s=snap(),f=s.f;
 if(!s.a.length)return toast('Add an antenna first.');
 try{
  toast('Preparing SF6…');
  await dl.save({filename:nm()+'_Revised_sf6.xlsx',data:await sf6x(s)});
  toast('SF6 Excel ready');
 }catch(e){err(e)}
}
let DB={cur:'',ids:[],s:{}},MS={};
try{DB=JSON.parse(localStorage.getItem('vfsa2'))||DB}catch(e){}
const sid=()=>'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
if(!DB.ids.length){let o=null;try{o=JSON.parse(localStorage.getItem('vfsa'))}catch(e){}const n=sid();DB={cur:n,ids:[n],s:{[n]:o}}}
if(!DB.ids.includes(DB.cur))DB.cur=DB.ids[0];
let dbq;
const IDB=(mode,fn)=>(dbq=dbq||new Promise((res,rej)=>{const q=indexedDB.open('vfsa',1);q.onupgradeneeded=()=>q.result.createObjectStore('m');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})).then(d=>new Promise((res,rej)=>{const t=d.transaction('m',mode),r=fn(t.objectStore('m'));t.oncomplete=()=>res(r);t.onerror=t.onabort=()=>rej(t.error)}));
const rng=s=>IDBKeyRange.bound(s+'/',s+'/\uffff');
const putM=(s,b)=>IDB('readwrite',o=>M[b]&&M[b].length?o.put(M[b],s+'/'+b):o.delete(s+'/'+b)).catch(()=>toast('Could not keep media on this device'));
const delS=s=>IDB('readwrite',o=>o.delete(rng(s))).catch(()=>{});
const getS=s=>IDB('readonly',o=>[o.getAllKeys(rng(s)),o.getAll(rng(s))]).then(([k,v])=>{const m={};k.result.forEach((x,i)=>m[x.split('/')[1]]=v.result[i]);return m});
const lab=i=>(DB.s[i]&&DB.s[i].f&&DB.s[i].f.site)||'Untitled site';
const lst=()=>{const s=$('#sl');s.textContent='';DB.ids.forEach(i=>{const o=new Option(lab(i),i);o.selected=i===DB.cur;s.add(o)})};
const dflt=()=>{$('[data-k="date"]').value=new Date().toLocaleDateString('en-CA');addAnt();addCast()};
function clr(){
 $$('[data-k]').forEach(e=>{if(e.classList.contains('seg'))$$('input',e).forEach(r=>r.checked=false);else if(e.type==='checkbox')e.checked=false;else if(e.tagName==='SELECT')e.selectedIndex=0;else e.value=''});
 $('#ants').textContent='';$('#cast').textContent='';$('#sml').textContent='';$('#scl').textContent='';
}
async function go(id,skip){
 const m=MS[id]||await getS(id).catch(()=>({}));
 if(!skip){sv();MS[DB.cur]=M}
 DB.cur=id;M=MS[id]=m;
 clr();DB.s[id]?load(DB.s[id]):dflt();['sm','sc'].forEach(k=>{const L=$('#'+k+'l'),e=L.lastElementChild;if(!e||$('.v',e).value.trim())addNeed(k)});
 
 $$('[data-m]').forEach(mbox);refresh();lst();sv();scrollTo(0,0);
}
go(DB.cur,1);
['input','change'].forEach(t=>document.addEventListener(t,()=>{refresh();sv()}));
$('#aa').onclick=()=>{addAnt();sv()};
$('#ac').onclick=()=>{addCast();sv()};
$('#xp').onclick=xpdf;$('#xx').onclick=xxls;$('#xm').onclick=xzip;$('#xs').onclick=xsf6;
$('#gps').onclick=()=>{const no=()=>toast('Location unavailable here. Type N and E instead.');
 navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{$('[data-k="lat"]').value=p.coords.latitude.toFixed(6);$('[data-k="lng"]').value=p.coords.longitude.toFixed(6);sv()},no):no()};
$('#sl').onchange=e=>go(e.target.value);
$('#nw').onclick=()=>{const n=sid();DB.ids.push(n);DB.s[n]=null;go(n)};
let dt=0;$('#dl').onclick=e=>{
 const b=e.target;
 if(!dt){b.textContent='Tap again to delete';dt=setTimeout(()=>{dt=0;b.textContent='Delete site'},3000);return}
 clearTimeout(dt);dt=0;b.textContent='Delete site';
 const id=DB.cur;DB.ids=DB.ids.filter(x=>x!==id);delete DB.s[id];delete MS[id];delS(id);
 if(!DB.ids.length){const n=sid();DB.ids.push(n);DB.s[n]=null}
 go(DB.ids[0],1);
};
