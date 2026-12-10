import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,serverTimestamp,Timestamp,collection,getDocs,updateDoc,addDoc} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {firebaseConfig,TRIAL_DAYS,PAY_LINK,OWNER_WHATSAPP} from './firebase-config.js?v=3';
import {PRICES} from './plans.js?v=3';

const W=window,app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),gate=document.getElementById('gate');
let uid=null,ro=false,timer,isAdm=false,US=[],adminErr='';
const $=id=>document.getElementById(id);
const ERR={'auth/invalid-credential':'Wrong email or password.','auth/email-already-in-use':'This email already has an account. Sign in instead.','auth/weak-password':'Password must be at least 6 characters.','auth/invalid-email':'Enter a valid email address.','auth/too-many-requests':'Too many attempts. Try again in a few minutes.','auth/network-request-failed':'No internet connection.'};
const msg=e=>ERR[e.code]||('Something went wrong ('+(e.code||e.message)+')');

function showGate(note){
  gate.style.display='grid';
  gate.innerHTML='<div class="card" style="width:min(92vw,380px);color:var(--tx)"><h3 style="font-size:20px">\ud83d\ude96 Transport Manager</h3><div class="mu" style="margin-bottom:6px">Sign in, or start your '+TRIAL_DAYS+'-day free trial.</div><label>Email</label><input id="g_em" type="email" autocomplete="email"><label>Password</label><input id="g_pw" type="password" autocomplete="current-password"><div id="g_msg" class="mu" style="color:var(--red);margin-top:8px">'+(note||'')+'</div><button class="btn" id="g_in">Sign in</button><button class="btn s" id="g_up">Start free trial</button><div style="margin-top:10px"><a href="#" id="g_fp" class="mu">Forgot password?</a></div></div>';
  const go=async f=>{$('g_msg').textContent='';try{await f(auth,$('g_em').value.trim(),$('g_pw').value)}catch(e){$('g_msg').textContent=msg(e)}};
  $('g_in').onclick=()=>go(signInWithEmailAndPassword);
  $('g_up').onclick=()=>go(createUserWithEmailAndPassword);
  $('g_fp').onclick=async ev=>{ev.preventDefault();try{await sendPasswordResetEmail(auth,$('g_em').value.trim());$('g_msg').style.color='var(--grn)';$('g_msg').textContent='Password reset email sent.'}catch(e){$('g_msg').textContent=msg(e)}};
}

function setBanner(a){
  let b=$('tb');if(!b){b=document.createElement('div');b.id='tb';b.className='card';b.style.cssText='margin:0 12px 12px;max-width:696px;margin-inline:auto';document.querySelector('main').before(b)}
  const now=Date.now(),te=a.trialEndsAt.toMillis(),pu=a.paidUntil?a.paidUntil.toMillis():0,fmt=t=>new Date(t).toLocaleDateString('en-GB');
  let t,sub=false;ro=false;
  if(isAdm){t='\ud83d\udc51 Admin account (no trial limit)'}else if(pu>now){t='\u2705 Subscribed until '+fmt(pu)}
  else if(te>now){const d=Math.ceil((te-now)/864e5);t='\ud83c\udf81 Free trial: '+d+' day'+(d>1?'s':'')+' left (ends '+fmt(te)+')';sub=d<=3}
  else{ro=true;sub=true;t='\u26d4 Your trial has ended. Your data is safe but read-only. Subscribe to continue.'}
  const link=PAY_LINK||('https://wa.me/'+OWNER_WHATSAPP+'?text='+encodeURIComponent('Hi, I want to subscribe. My account: '+auth.currentUser.email));
  b.innerHTML='<div>'+t+'</div><div class="mu">'+auth.currentUser.email+' · UID: '+auth.currentUser.uid+'</div>'+(adminErr?'<div class="mu" style="color:var(--red)">Admin check failed: '+adminErr+'</div>':'')+(sub?'<a class="btn" target="_blank" rel="noopener" href="'+link+'">Subscribe</a>':'')+'<button class="btn s sm" id="tb_out">Sign out</button>';
  $('tb_out').onclick=()=>signOut(auth).then(()=>{try{localStorage.removeItem('tm1')}catch(e){}location.reload()});
}

let AP=[],payFor='',viewing=null,ownD=null,dataUid=null;
W.PRICES=PRICES;
const fmtD=t=>t?new Date(t.toMillis?t.toMillis():t).toLocaleDateString('en-GB'):'-';
const norm=d=>{d.settings=Object.assign({},W.BRAND,d.settings||{});d.expenses=d.expenses||[];d.bookings=d.bookings||[];d.bookings.forEach(b=>{b.status=b.status||'Confirmed'});return d};
async function loadUsers(){const q=await getDocs(collection(db,'users'));US=q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0))}
async function loadAdmin(){await loadUsers();const q=await getDocs(collection(db,'payments'));AP=q.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.at?.toMillis?.()||0)-(a.at?.toMillis?.()||0))}
function status(u){const now=Date.now(),te=u.trialEndsAt?.toMillis?.()||0,pu=u.paidUntil?.toMillis?.()||0;if(pu>now)return['Paid till '+fmtD(u.paidUntil),'tag'];if(te>now)return['Trial till '+fmtD(u.trialEndsAt),'tag'];return['Expired','tag r']}
function payForm(u){const L={30:'30 days',60:'60 days',365:'1 year (365 days)'};return '<div class="card" style="margin:8px 0"><label>Plan</label><select id="a_plan" onchange="document.getElementById(\'a_amt\').value=PRICES[this.value]||\'\'">'+Object.keys(PRICES).map(k=>'<option value="'+k+'">'+(L[k]||k+' days')+'</option>').join('')+'</select><label>Amount received (\u20b9)</label><input id="a_amt" type="number" value="'+(PRICES[Object.keys(PRICES)[0]]||'')+'"><label>UPI reference / note</label><input id="a_ref"><button class="btn" onclick="confirmPay(\''+u.id+'\')">Confirm payment</button><button class="btn s" onclick="payFor=\'\';render()">Cancel</button></div>'}
W.viewAdm=function(){if(!isAdm)return '';const m=new Date().toISOString().slice(0,7);let tot=0,mon=0,pd=0,tr=0,ex=0;
AP.forEach(p=>{tot+=p.amount||0;if(p.at&&new Date(p.at.toMillis()).toISOString().slice(0,7)==m)mon+=p.amount||0});
US.forEach(u=>{const k=status(u)[0][0];if(k=='P')pd++;else if(k=='T')tr++;else ex++});
let h='<div class="card"><h3>\ud83d\udc51 Admin dashboard</h3><div class="stats"><div>Customers<b>'+US.length+'</b></div><div>Paid<b>'+pd+'</b></div><div>On trial<b>'+tr+'</b></div><div>Expired<b>'+ex+'</b></div><div>Collected this month<b>'+money(mon)+'</b></div><div>Total collected<b>'+money(tot)+'</b></div></div></div><div class="card"><h3>Customers</h3>';
US.forEach(u=>{const st=status(u);h+='<div class="item"><b>'+esc(u.email)+'</b> <span class="'+st[1]+'">'+st[0]+'</span><div class="mu">Joined '+fmtD(u.createdAt)+'</div>'+(payFor==u.id?payForm(u):'<button class="btn sm" onclick="payFor=\''+u.id+'\';render()">Mark paid</button>')+'<button class="btn s sm" onclick="openCustomer(\''+u.id+'\')">Open their data</button><button class="btn s sm" onclick="adminReset(\''+u.id+'\')">Send password reset</button><button class="btn d sm" onclick="adminClear(\''+u.id+'\')">Clear paid</button></div>'});
h+='</div><div class="card"><h3>Recent payments</h3><div class="wrap"><table><tr><th>Date</th><th>Customer</th><th>Plan</th><th>Amount</th><th>Ref</th></tr>'+(AP.length?AP.slice(0,30).map(p=>'<tr><td>'+fmtD(p.at)+'</td><td>'+esc(p.email)+'</td><td>'+p.days+' d</td><td>'+money(p.amount)+'</td><td>'+esc(p.ref||'')+'</td></tr>').join(''):'<tr><td colspan="5" class="empty">No payments yet</td></tr>')+'</table></div></div>';return h};
W.confirmPay=async id=>{const days=+$('a_plan').value,amt=Number($('a_amt').value)||0,u=US.find(x=>x.id==id),base=Math.max(Date.now(),u.paidUntil?.toMillis?.()||0,u.trialEndsAt?.toMillis?.()||0);
try{await updateDoc(doc(db,'users',id),{paidUntil:Timestamp.fromMillis(base+days*864e5)});await addDoc(collection(db,'payments'),{uid:id,email:u.email,days,amount:amt,ref:$('a_ref').value.trim(),at:serverTimestamp(),by:auth.currentUser.email});payFor='';await loadAdmin();W.render();W.alert('Marked paid for '+u.email)}catch(e){W.alert('Failed: '+(e.code||e.message))}};
W.adminClear=async id=>{try{await updateDoc(doc(db,'users',id),{paidUntil:null});await loadAdmin();W.render()}catch(e){W.alert('Failed: '+(e.code||e.message))}};
W.adminReset=async id=>{const u=US.find(x=>x.id==id);try{await sendPasswordResetEmail(auth,u.email);W.alert('Password reset email sent to '+u.email)}catch(e){W.alert('Failed: '+msg(e))}};
function vbanner(){let b=$('vb');if(!viewing){if(b)b.remove();return}if(!b){b=document.createElement('div');b.id='vb';b.className='card';b.style.cssText='margin:0 12px 12px;max-width:696px;margin-inline:auto;border-color:var(--red)';document.querySelector('main').before(b)}b.innerHTML='<div>\ud83d\udd0e Managing <b>'+esc(viewing.email)+'</b>. Changes are saved to their account.</div><button class="btn" id="vb_x">Back to my admin</button>';$('vb_x').onclick=W.closeCustomer}
W.openCustomer=async id=>{try{const u=US.find(x=>x.id==id),ds=await getDoc(doc(db,'users',id,'data','main'));if(!ownD)ownD=W.D;viewing=u;dataUid=id;ro=false;W.D=norm(ds.exists()?JSON.parse(ds.data().json):{cars:[],drivers:[],bookings:[],expenses:[]});W.tab='book';vbanner();W.render()}catch(e){W.alert('Could not open: '+(e.code||e.message))}};
W.closeCustomer=()=>{viewing=null;dataUid=uid;W.D=ownD;ownD=null;vbanner();W.tab='adm';W.render()};
async function push(){try{await setDoc(doc(db,'users',dataUid||uid,'data','main'),{json:JSON.stringify(W.D),updatedAt:serverTimestamp()})}catch(e){W.alert('Could not save to the cloud ('+(e.code||'error')+'). Check your internet or subscription.')}}
W.save=function(){if(!uid)return;if(ro){W.alert('Trial ended. Subscribe to save changes.');return}clearTimeout(timer);timer=setTimeout(push,600)};
W.dlBackup=function(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(W.D)],{type:'application/json'}));a.download='transport-backup-'+W.today()+'.json';document.body.appendChild(a);a.click();a.remove()};

onAuthStateChanged(auth,async u=>{
  if(!u){uid=null;const b=$('tb');if(b)b.remove();showGate();return}
  uid=u.uid;gate.style.display='grid';gate.textContent='Loading your data…';
  try{
    const ur=doc(db,'users',uid);let s=await getDoc(ur);
    if(!s.exists()){await setDoc(ur,{email:u.email,createdAt:serverTimestamp(),trialEndsAt:Timestamp.fromMillis(Date.now()+TRIAL_DAYS*864e5)});s=await getDoc(ur)}
    try{isAdm=(await getDoc(doc(db,'admins',uid))).exists()}catch(e){isAdm=false;adminErr=e.code||e.message}
    if(isAdm){try{await loadAdmin()}catch(e){}dataUid=uid}
    const ds=await getDoc(doc(db,'users',uid,'data','main'));
    const d=ds.exists()?JSON.parse(ds.data().json):{cars:[],drivers:[],bookings:[],expenses:[]};
    d.settings=Object.assign({},W.BRAND,d.settings||{});d.expenses=d.expenses||[];d.bookings.forEach(b=>{b.status=b.status||'Confirmed'});
    W.D=d;setBanner(s.data());if(isAdm&&!W.tabs.some(t=>t[0]=='adm')){W.tabs.push(['adm','\ud83d\udc51','Admin']);W.IC.adm='<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'}
    if(d.settings.name===W.BRAND.name)W.tab='set';
    gate.style.display='none';W.render();
  }catch(e){showGate('Could not load: '+(e.code||e.message))}
});
