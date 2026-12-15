import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,serverTimestamp,Timestamp,collection,getDocs,updateDoc,addDoc,query,where} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {firebaseConfig,TRIAL_DAYS,PAY_LINK,OWNER_WHATSAPP} from './firebase-config.js?v=7';
import {PRICES} from './plans.js?v=7';

const W=window,app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),gate=document.getElementById('gate');
const $=id=>document.getElementById(id);
let uid=null,dataUid=null,ro=false,timer,isAdm=false,adminErr='',ACCT=null,CFG={},MYREQ=[],US=[],AP=[],REQ=[],payFor='',viewing=null,ownD=null,pick=30,payOpen=false,lastBr='';
const ERR={'auth/invalid-credential':'Wrong email or password.','auth/email-already-in-use':'This email already has an account. Sign in instead.','auth/weak-password':'Password must be at least 6 characters.','auth/invalid-email':'Enter a valid email address.','auth/too-many-requests':'Too many attempts. Try again in a few minutes.','auth/network-request-failed':'No internet connection.'};
const msg=e=>ERR[e.code]||('Something went wrong ('+(e.code||e.message)+')');
const fmtD=t=>t?new Date(t.toMillis?t.toMillis():t).toLocaleDateString('en-GB'):'-';
const prices=()=>Object.assign({},PRICES,CFG.prices||{});
const PL={30:'30 days',60:'60 days',365:'1 year'};
const norm=d=>{d.settings=Object.assign({},W.BRAND,d.settings||{});d.expenses=d.expenses||[];d.bookings=d.bookings||[];d.cars=d.cars||[];d.drivers=d.drivers||[];d.bookings.forEach(b=>{b.status=b.status||'Confirmed'});return d};

/* ---------- login screen ---------- */
function gateCss(){if($('lg_css'))return;const st=document.createElement('style');st.id='lg_css';st.textContent=`
#gate{background:linear-gradient(160deg,#0b1220 0%,#1d4ed8 62%,#06b6d4 100%)!important;place-items:center!important;overflow:auto;padding:24px 0}
.lg{width:min(92vw,380px);text-align:center;color:#fff;margin:auto}
.lg-logo{width:88px;height:88px;margin:0 auto 14px;border-radius:50%;background:rgba(255,255,255,.18);display:grid;place-items:center;box-shadow:0 14px 34px rgba(0,0,0,.28);overflow:hidden;border:1px solid rgba(255,255,255,.35)}
.lg-logo svg{width:48px;height:48px;stroke:#fff;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.lg-logo img{width:100%;height:100%;object-fit:cover;border-radius:50%;background:#fff;box-sizing:border-box}
.lg h1{margin:0;font-size:27px;font-weight:800;line-height:1.2;word-break:break-word}
.lg-sub{opacity:.85;margin:6px 0 20px;font-size:14px}
.lg-card{background:#fff;color:#0f1b33;border-radius:22px;padding:18px 18px 16px;text-align:left;box-shadow:0 22px 50px rgba(2,8,23,.38)}
.lg-card label{display:block;font-size:12px;font-weight:600;color:#5b6b85;margin:12px 0 5px}
.lg-card input{width:100%;box-sizing:border-box;padding:13px 14px;border:1.5px solid #dfe6f2;border-radius:12px;font-size:16px;background:#f8fafc;color:#0f1b33}
.lg-card input:focus{outline:none;border-color:#2563eb;background:#fff}
.lg-pw{position:relative}.lg-pw input{padding-right:46px}.lg-pw button{position:absolute;right:4px;top:50%;transform:translateY(-50%);border:0;background:none;font-size:18px;padding:8px;cursor:pointer}
.lg-btn{width:100%;margin-top:16px;border:0;border-radius:12px;padding:14px;font-size:16px;font-weight:700;color:#fff;background:linear-gradient(135deg,#2563eb,#4f46e5);box-shadow:0 8px 18px rgba(37,99,235,.35);cursor:pointer}
.lg-msg{min-height:18px;margin-top:8px;font-size:13px;color:#e11d48}
.lg-link{display:block;text-align:center;margin-top:12px;font-size:13px;color:#2563eb;text-decoration:none}
.lg-new{margin-top:18px;font-size:13px;opacity:.9}.lg-new a{color:#fff;font-weight:700;text-decoration:underline}
.lg-credit{margin-top:22px;font-size:11px;opacity:.7}`;document.head.appendChild(st)}
function showGate(note,mode){
  gateCss();mode=mode||'in';
  let br=null;try{br=JSON.parse(localStorage.getItem('tm_brand')||'null')}catch(e){}
  const name=(br&&br.n&&br.n!==W.BRAND.name)?br.n:'Transport Manager',lg=br&&br.lg&&String(br.lg).indexOf('data:image/')==0?br.lg:'';
  gate.style.display='grid';
  gate.innerHTML='<div class="lg"><div class="lg-logo">'+(lg?'<img src="'+lg+'" alt="">':svg(CAR))+'</div><h1>'+esc(name)+'</h1><div class="lg-sub">'+(mode=='up'?'Create your account':'Sign in to continue')+'</div><div class="lg-card"><label>Email</label><input id="g_em" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com"><label>Password</label><div class="lg-pw"><input id="g_pw" type="password" autocomplete="'+(mode=='up'?'new-password':'current-password')+'" placeholder="Password"><button type="button" id="g_eye" aria-label="Show password">\ud83d\udc41</button></div><div id="g_msg" class="lg-msg">'+esc(note||'')+'</div><button class="lg-btn" id="g_go">'+(mode=='up'?'Create account':'Sign in')+'</button>'+(mode=='up'?'':'<a href="#" id="g_fp" class="lg-link">Forgot password?</a>')+'</div><div class="lg-new">'+(mode=='up'?'Already have an account? <a href="#" id="g_sw">Sign in</a>':'New here? <a href="#" id="g_sw">Create an account</a>')+'</div><div class="lg-credit">Designed &amp; developed by Ira Education &amp; IT Solutions Pvt. Ltd.</div></div>';
  const go=async()=>{$('g_msg').textContent='';$('g_msg').style.color='#e11d48';const b=$('g_go');b.disabled=true;try{await (mode=='up'?createUserWithEmailAndPassword:signInWithEmailAndPassword)(auth,$('g_em').value.trim(),$('g_pw').value)}catch(e){$('g_msg').textContent=msg(e);b.disabled=false}};
  $('g_go').onclick=go;$('g_pw').onkeydown=e=>{if(e.key=='Enter')go()};
  $('g_eye').onclick=()=>{const p=$('g_pw');p.type=p.type=='password'?'text':'password'};
  $('g_sw').onclick=ev=>{ev.preventDefault();showGate('',mode=='up'?'in':'up')};
  const fp=$('g_fp');if(fp)fp.onclick=async ev=>{ev.preventDefault();try{await sendPasswordResetEmail(auth,$('g_em').value.trim());$('g_msg').style.color='#059669';$('g_msg').textContent='Password reset email sent. Check your inbox and spam.'}catch(e){$('g_msg').style.color='#e11d48';$('g_msg').textContent=msg(e)}};
}

/* ---------- account state, thin warning strip, Settings account card ---------- */
function acctState(a){const now=Date.now(),te=a.trialEndsAt?.toMillis?.()||0,pu=a.paidUntil?.toMillis?.()||0;
  if(isAdm)return{k:'admin',t:'\ud83d\udc51 Admin account (no limits)'};
  if(pu>now)return{k:'paid',t:'\u2705 Subscribed until '+fmtD(pu),left:pu-now};
  if(te>now){const d=Math.ceil((te-now)/864e5);return{k:'trial',d,t:'\ud83c\udf81 Free trial: '+d+' day'+(d>1?'s':'')+' left (ends '+fmtD(te)+')'}}
  return{k:'expired',t:'\u26d4 Trial ended. Your data is safe but read-only. Choose a plan below to continue.'}}
function updStrip(){const s=ACCT?acctState(ACCT):null;ro=!!s&&s.k=='expired';let b=$('tb');
  const show=s&&(s.k=='expired'||(s.k=='trial'&&s.d<=3));
  if(!show){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='tb';b.className='card';b.style.cssText='margin:0 12px 10px;max-width:696px;margin-inline:auto;padding:8px 12px;font-size:13px;display:flex;gap:8px;align-items:center;justify-content:space-between';document.querySelector('main').before(b)}
  b.innerHTML='<span>'+(s.k=='expired'?'\u26d4 Trial ended \u2013 read-only.':'\u23f3 Trial ends in '+s.d+' day'+(s.d>1?'s':'')+'.')+'</span><button class="btn sm" style="margin:0" onclick="go(\'set\')">Subscribe</button>'}
function acctHtml(){if(!ACCT||viewing)return '';const s=acctState(ACCT),pr=prices();
  let h='<div class="card"><h3>Account &amp; subscription</h3><div>'+s.t+'</div><div class="mu">'+esc(auth.currentUser.email)+'</div>';
  if(!isAdm){
    const op=payOpen||s.k=='expired'||(s.k=='trial'&&s.d<=7)||(s.k=='paid'&&s.left<7*864e5);
    h+='<details'+(op?' open':'')+' style="margin-top:8px"><summary style="cursor:pointer;font-weight:600">Choose a plan &amp; pay</summary><div style="margin-top:8px">';
    h+=Object.keys(pr).map(k=>'<button class="btn '+(k==pick?'':'s')+' sm" onclick="pickPlan('+k+')">'+(PL[k]||k+' days')+' \u00b7 '+money(pr[k])+'</button>').join('');
    if(CFG.qr&&String(CFG.qr).indexOf('data:image/')==0){
      h+='<div style="text-align:center;margin:10px 0"><div class="mu">Scan &amp; pay <b>'+money(pr[pick])+'</b> for '+(PL[pick]||pick+' days')+'</div><img src="'+CFG.qr+'" alt="UPI QR" style="width:220px;max-width:70%;border-radius:12px;background:#fff;padding:6px;margin-top:6px">'+(CFG.upi?'<div class="mu">UPI ID: <b>'+esc(CFG.upi)+'</b></div>':'')+'</div><label>UPI reference / UTR number (after paying)</label><input id="r_ref"><button class="btn" onclick="sendPayReq()">I have paid \u2013 notify admin</button><div class="mu">Your plan starts once the admin confirms your payment.</div>'}
    else h+='<div class="mu" style="margin-top:8px">Payment details are not set up yet. <a style="color:var(--pr)" target="_blank" rel="noopener" href="https://wa.me/'+OWNER_WHATSAPP+'">Contact us on WhatsApp</a>.</div>';
    h+='</div></details>';
    if(MYREQ.length)h+='<div style="margin-top:8px"><b>Your payment requests</b>'+MYREQ.slice(0,5).map(r=>'<div class="mu">'+fmtD(r.at)+' \u00b7 '+(PL[r.days]||r.days+' days')+' \u00b7 '+money(r.amount)+' \u00b7 <span class="tag'+(r.status=='rejected'?' r':'')+'">'+esc(r.status)+'</span></div>').join('')+'</div>';
    if(adminErr)h+='<div class="mu" style="color:var(--red)">Admin check failed: '+esc(adminErr)+'</div>';
  }
  return h+'<div class="mu" style="margin-top:6px">Your ID: '+uid+'</div><button class="btn s sm" onclick="acctRefresh()">Refresh status</button><button class="btn s sm" onclick="doSignOut()">Sign out</button></div>'}
async function loadMine(){const q=await getDocs(query(collection(db,'payRequests'),where('uid','==',uid)));MYREQ=q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.at?.toMillis?.()||0)-(a.at?.toMillis?.()||0))}
W.pickPlan=k=>{pick=k;payOpen=true;W.render()};
W.sendPayReq=async()=>{const ref=$('r_ref').value.trim();if(!ref){W.alert('Enter the UPI reference / UTR number');return}
  try{await addDoc(collection(db,'payRequests'),{uid,email:auth.currentUser.email,days:+pick,amount:+prices()[pick]||0,ref,at:serverTimestamp(),status:'pending'});await loadMine();payOpen=true;W.alert('Request sent. You will be activated after the admin confirms.');W.render()}catch(e){W.alert('Could not send: '+(e.code||e.message))}};
W.acctRefresh=async()=>{try{ACCT=(await getDoc(doc(db,'users',uid))).data();if(!isAdm)await loadMine();updStrip();W.render();W.alert('Status updated')}catch(e){W.alert('Could not refresh: '+(e.code||e.message))}};
W.doSignOut=()=>signOut(auth).then(()=>{try{localStorage.removeItem('tm1')}catch(e){}location.reload()});
const _vs=W.viewSet;W.viewSet=()=>acctHtml()+_vs();

/* ---------- admin portal ---------- */
async function loadUsers(){const q=await getDocs(collection(db,'users'));US=q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0))}
async function loadAdmin(){await loadUsers();
  const p=await getDocs(collection(db,'payments'));AP=p.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.at?.toMillis?.()||0)-(a.at?.toMillis?.()||0));
  const r=await getDocs(collection(db,'payRequests'));REQ=r.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.at?.toMillis?.()||0)-(a.at?.toMillis?.()||0))}
function ustatus(u){const now=Date.now(),te=u.trialEndsAt?.toMillis?.()||0,pu=u.paidUntil?.toMillis?.()||0;if(pu>now)return['Paid till '+fmtD(pu),'tag'];if(te>now)return['Trial till '+fmtD(te),'tag'];return['Expired','tag r']}
function payForm(u){const pr=prices(),ks=Object.keys(pr);return '<div class="card" style="margin:8px 0"><label>Plan</label><select id="a_plan" onchange="document.getElementById(\'a_amt\').value=PRICES[this.value]||\'\'">'+ks.map(k=>'<option value="'+k+'">'+(PL[k]||k+' days')+'</option>').join('')+'</select><label>Amount received (\u20b9)</label><input id="a_amt" type="number" value="'+(pr[ks[0]]||'')+'"><label>UPI reference / note</label><input id="a_ref"><button class="btn" onclick="confirmPay(\''+u.id+'\')">Confirm payment</button><button class="btn s" onclick="admCancel()">Cancel</button></div>'}
W.admPay=id=>{payFor=id;W.render()};W.admCancel=()=>{payFor='';W.render()};
W.viewAdm=function(){if(!isAdm)return '';const m=new Date().toISOString().slice(0,7);let tot=0,mon=0,pd=0,tr=0,ex=0;
  AP.forEach(p=>{tot+=p.amount||0;if(p.at&&new Date(p.at.toMillis()).toISOString().slice(0,7)==m)mon+=p.amount||0});
  US.forEach(u=>{const k=ustatus(u)[0][0];if(k=='P')pd++;else if(k=='T')tr++;else ex++});
  const pend=REQ.filter(r=>r.status=='pending'),pr=prices();let h='';
  h+='<div class="card"><h3>\ud83d\udc51 Admin dashboard</h3><div class="stats"><div>Customers<b>'+US.length+'</b></div><div>Paid<b>'+pd+'</b></div><div>On trial<b>'+tr+'</b></div><div>Expired<b>'+ex+'</b></div><div>Collected this month<b>'+money(mon)+'</b></div><div>Total collected<b>'+money(tot)+'</b></div></div></div>';
  h+='<div class="card"><h3>Payment requests ('+pend.length+')</h3>'+(pend.length?pend.map(r=>'<div class="item"><b>'+esc(r.email)+'</b><div class="mu">'+fmtD(r.at)+' \u00b7 '+(PL[r.days]||r.days+' days')+' \u00b7 '+money(r.amount)+' \u00b7 Ref: '+esc(r.ref)+'</div><button class="btn sm" onclick="approveReq(\''+r.id+'\')">Approve &amp; activate</button><button class="btn d sm" onclick="rejectReq(\''+r.id+'\')">Reject</button></div>').join(''):'<div class="empty">No pending requests</div>')+'<div class="mu">Check your UPI app for the matching amount and reference before approving.</div></div>';
  h+='<div class="card"><h3>Payment settings</h3><label>Your UPI ID</label><input id="p_upi" value="'+esc(CFG.upi||'')+'"><label>UPI QR image</label><input type="file" accept="image/*" onchange="admQR(this)">'+(CFG.qr?'<img src="'+CFG.qr+'" alt="QR" style="width:140px;border-radius:10px;background:#fff;padding:4px;margin-top:6px;display:block">':'')+'<div class="row"><div><label>30 days \u20b9</label><input id="p_30" type="number" value="'+(pr[30]||'')+'"></div><div><label>60 days \u20b9</label><input id="p_60" type="number" value="'+(pr[60]||'')+'"></div></div><label>1 year \u20b9</label><input id="p_365" type="number" value="'+(pr[365]||'')+'"><button class="btn" onclick="saveCfgBtn()">Save payment settings</button></div>';
  h+='<div class="card"><h3>Customers</h3>';
  US.forEach(u=>{const st=ustatus(u);h+='<div class="item"><b>'+esc(u.email)+'</b> <span class="'+st[1]+'">'+st[0]+'</span><div class="mu">Joined '+fmtD(u.createdAt)+'</div>'+(payFor==u.id?payForm(u):'<button class="btn sm" onclick="admPay(\''+u.id+'\')">Mark paid</button>')+'<button class="btn s sm" onclick="openCustomer(\''+u.id+'\')">Open their data</button><button class="btn s sm" onclick="adminReset(\''+u.id+'\')">Send password reset</button><button class="btn d sm" onclick="adminClear(\''+u.id+'\')">Clear paid</button></div>'});
  h+='</div><div class="card"><h3>Recent payments</h3><div class="wrap"><table><tr><th>Date</th><th>Customer</th><th>Plan</th><th>Amount</th><th>Ref</th></tr>'+(AP.length?AP.slice(0,30).map(p=>'<tr><td>'+fmtD(p.at)+'</td><td>'+esc(p.email)+'</td><td>'+p.days+' d</td><td>'+money(p.amount)+'</td><td>'+esc(p.ref||'')+'</td></tr>').join(''):'<tr><td colspan="5" class="empty">No payments yet</td></tr>')+'</table></div></div>';
  return h};
async function grant(id,days,amt,ref,email){const u=US.find(x=>x.id==id)||{},base=Math.max(Date.now(),u.paidUntil?.toMillis?.()||0,u.trialEndsAt?.toMillis?.()||0);
  await updateDoc(doc(db,'users',id),{paidUntil:Timestamp.fromMillis(base+days*864e5)});
  await addDoc(collection(db,'payments'),{uid:id,email,days,amount:amt,ref,at:serverTimestamp(),by:auth.currentUser.email})}
W.confirmPay=async id=>{const u=US.find(x=>x.id==id);try{await grant(id,+$('a_plan').value,Number($('a_amt').value)||0,$('a_ref').value.trim(),u.email);payFor='';await loadAdmin();W.render();W.alert('Marked paid for '+u.email)}catch(e){W.alert('Failed: '+(e.code||e.message))}};
W.approveReq=async rid=>{const r=REQ.find(x=>x.id==rid);try{await grant(r.uid,r.days,r.amount,r.ref,r.email);await updateDoc(doc(db,'payRequests',rid),{status:'approved'});await loadAdmin();W.render();W.alert('Approved. '+r.email+' is active.')}catch(e){W.alert('Failed: '+(e.code||e.message))}};
W.rejectReq=async rid=>{try{await updateDoc(doc(db,'payRequests',rid),{status:'rejected'});await loadAdmin();W.render()}catch(e){W.alert('Failed: '+(e.code||e.message))}};
W.adminClear=async id=>{try{await updateDoc(doc(db,'users',id),{paidUntil:null});await loadAdmin();W.render()}catch(e){W.alert('Failed: '+(e.code||e.message))}};
W.adminReset=async id=>{const u=US.find(x=>x.id==id);try{await sendPasswordResetEmail(auth,u.email);W.alert('Password reset email sent to '+u.email)}catch(e){W.alert('Failed: '+msg(e))}};
async function saveCfg(){const u=$('p_upi');if(u){CFG.upi=u.value.trim();CFG.prices={30:+$('p_30').value||0,60:+$('p_60').value||0,365:+$('p_365').value||0}}
  try{await setDoc(doc(db,'config','payment'),CFG)}catch(e){W.alert('Could not save: '+(e.code||e.message))}}
W.saveCfgBtn=async()=>{await saveCfg();W.render();W.alert('Payment settings saved')};
W.admQR=i=>{const f=i.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=async()=>{const k=Math.min(1,500/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);CFG.qr=c.toDataURL('image/png');await saveCfg();W.render();W.alert('QR saved')};im.onerror=()=>W.alert('That image could not be read');im.src=r.result};r.readAsDataURL(f)};
function vbanner(){let b=$('vb');if(!viewing){if(b)b.remove();return}if(!b){b=document.createElement('div');b.id='vb';b.className='card';b.style.cssText='margin:0 12px 12px;max-width:696px;margin-inline:auto;border-color:var(--red)';document.querySelector('main').before(b)}b.innerHTML='<div>\ud83d\udd0e Managing <b>'+esc(viewing.email)+'</b>. Changes are saved to their account.</div><button class="btn" id="vb_x">Back to my admin</button>';$('vb_x').onclick=W.closeCustomer}
W.openCustomer=async id=>{try{const u=US.find(x=>x.id==id),ds=await getDoc(doc(db,'users',id,'data','main'));if(!ownD)ownD=W.D;viewing=u;dataUid=id;ro=false;W.D=norm(ds.exists()?JSON.parse(ds.data().json):{cars:[],drivers:[],bookings:[],expenses:[]});W.tab='cal';vbanner();W.render()}catch(e){W.alert('Could not open: '+(e.code||e.message))}};
W.closeCustomer=()=>{viewing=null;dataUid=uid;W.D=ownD;ownD=null;vbanner();W.tab='adm';W.render()};

/* ---------- saving, backup ---------- */
async function push(){try{await setDoc(doc(db,'users',dataUid||uid,'data','main'),{json:JSON.stringify(W.D),updatedAt:serverTimestamp()})}catch(e){W.alert('Could not save to the cloud ('+(e.code||'error')+'). Check your internet or subscription.')}}
W.save=function(){if(!uid)return;if(ro){W.alert('Trial ended. Subscribe to save changes.');return}clearTimeout(timer);timer=setTimeout(push,600);if(W.__afterSave)W.__afterSave()};
W.dlBackup=function(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(W.D)],{type:'application/json'}));a.download='transport-backup-'+W.today()+'.json';document.body.appendChild(a);a.click();a.remove()};

/* ---------- home-screen name and icon follow the business name ---------- */
function mkIcon(n,sz,lg){return new Promise(res=>{const c=document.createElement('canvas');c.width=c.height=sz;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,sz,sz);g.addColorStop(0,'#0f172a');g.addColorStop(.6,'#1d4ed8');g.addColorStop(1,'#06b6d4');x.fillStyle=g;x.fillRect(0,0,sz,sz);
  const fin=()=>res(c.toDataURL('image/png')),txt=()=>{x.fillStyle='#fff';x.font='bold '+Math.round(sz*.5)+'px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText((n.trim()[0]||'T').toUpperCase(),sz/2,sz*.53);fin()};
  if(lg&&String(lg).indexOf('data:image/')==0){const im=new Image();im.onload=()=>{x.save();x.beginPath();x.arc(sz/2,sz/2,sz*.4,0,Math.PI*2);x.clip();x.fillStyle='#fff';x.fillRect(0,0,sz,sz);const k=Math.max(sz*.8/im.width,sz*.8/im.height);x.drawImage(im,(sz-im.width*k)/2,(sz-im.height*k)/2,im.width*k,im.height*k);x.restore();fin()};im.onerror=txt;im.src=lg}else txt()})}
let brTries=0;
async function brand(){if(!uid||viewing)return;const n=W.bn(),lg=(W.S()||{}).logo||'',k=n+'|'+lg.length;if(k===lastBr)return;lastBr=k;try{localStorage.setItem('tm_brand',JSON.stringify({n,lg:lg.length<80000?lg:''}))}catch(e){}
  document.title=n;let m=document.querySelector('meta[name="apple-mobile-web-app-title"]');if(!m){m=document.createElement('meta');m.name='apple-mobile-web-app-title';document.head.appendChild(m)}m.content=n.slice(0,24);
  /* Android install name/icon: keep the static manifest unless a custom one is served by our service worker AND verified */
  try{
    if(!('serviceWorker' in navigator)||!W.caches){return}
    await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller){lastBr='';return}
    const [i1,i2]=await Promise.all([mkIcon(n,192,lg),mkIcon(n,512,lg)]);
    const c=await caches.open('tm-brand'),U=f=>new URL(f,location.href).href,blob=async d=>(await fetch(d)).blob();
    await c.put(U('brand-192.png'),new Response(await blob(i1),{headers:{'Content-Type':'image/png'}}));
    await c.put(U('brand-512.png'),new Response(await blob(i2),{headers:{'Content-Type':'image/png'}}));
    const base=new URL('./',location.href).href;
    const mf={name:n,short_name:n.slice(0,12),id:base,start_url:base,scope:base,display:'standalone',background_color:'#0f172a',theme_color:'#1d4ed8',icons:[{src:'brand-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'brand-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'brand-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]};
    await c.put(U('brand-manifest.json'),new Response(JSON.stringify(mf),{headers:{'Content-Type':'application/manifest+json'}}));
    const t=await fetch('brand-manifest.json?v='+Date.now());const j=await t.json();const ic=await fetch('brand-192.png?v='+Date.now());
    if(j.name!==n||!t.ok||!ic.ok)throw 0;
    const l=document.querySelector('link[rel="manifest"]');if(l)l.href='brand-manifest.json?v='+Date.now();
    document.querySelectorAll('link[rel="apple-touch-icon"],link[rel="icon"]').forEach(x=>x.href=i1)
  }catch(e){if(++brTries<3)lastBr=''}}
const _r=W.render;W.render=function(){_r();brand()};

/* ---------- sign-in flow ---------- */
onAuthStateChanged(auth,async u=>{
  if(!u){uid=null;ACCT=null;isAdm=false;viewing=null;['tb','vb'].forEach(i=>{const b=$(i);if(b)b.remove()});showGate();return}
  uid=u.uid;dataUid=uid;gate.style.display='grid';gate.textContent='Loading your data\u2026';
  try{
    const ur=doc(db,'users',uid);let s=await getDoc(ur);
    if(!s.exists()){await setDoc(ur,{email:u.email,createdAt:serverTimestamp(),trialEndsAt:Timestamp.fromMillis(Date.now()+TRIAL_DAYS*864e5)});s=await getDoc(ur)}
    ACCT=s.data();adminErr='';
    try{isAdm=(await getDoc(doc(db,'admins',uid))).exists()}catch(e){isAdm=false;adminErr=e.code||e.message}
    try{const c=await getDoc(doc(db,'config','payment'));CFG=c.exists()?c.data():{}}catch(e){CFG={}}
    if(isAdm){try{await loadAdmin()}catch(e){adminErr=adminErr||('admin data: '+(e.code||e.message))}}else{try{await loadMine()}catch(e){}}
    const ds=await getDoc(doc(db,'users',uid,'data','main'));
    const d=norm(ds.exists()?JSON.parse(ds.data().json):{cars:[],drivers:[],bookings:[],expenses:[]});
    W.D=d;
    if(isAdm&&!W.tabs.some(t=>t[0]=='adm')){W.tabs.push(['adm','\ud83d\udc51','Admin']);W.IC.adm='<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'}
    updStrip();
    W.tab=d.settings.name===W.BRAND.name?'set':'cal';
    gate.style.display='none';W.render();setTimeout(()=>{if(!viewing&&W.dailyPopup)W.dailyPopup()},500);
  }catch(e){showGate('Could not load: '+(e.code||e.message))}
});
