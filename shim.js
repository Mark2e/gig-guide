/* Our Gig Guide (friends' version): stands in for Claude's page tools.
   - Sign-in: Google, through Firebase.
   - Private data (groups, ratings, plans, invites, usage counts): Firestore.
   - Shared gig data (clubs, gigs, bands, ...): data/shared.json, copied from Mark's app each week.
     Anything a friend adds to shared data (a new club, a new area) is saved in their own private space
     (only they see it) and copied to "suggestions" for Mark's weekly check. Nobody can change what others see. */
(function(){
  var CFG={apiKey:"AIzaSyD8JHAzNDxUyN1cc9tPITQCWy-3Mq3olhU",authDomain:"our-gig-guide.firebaseapp.com",projectId:"our-gig-guide",
    storageBucket:"our-gig-guide.firebasestorage.app",messagingSenderId:"76576510595",appId:"1:76576510595:web:bec564079e51b8c39101b6"};
  var SHARED=/^(clubs|gigs|bands|photos|posters|requests|meta)$/;
  var fb=window.firebase;
  if(!fb){window.claude={use:function(){return Promise.resolve(null)}};return}
  fb.initializeApp(CFG);
  var auth=fb.auth(),fs=fb.firestore();
  try{fs.settings({ignoreUndefinedProperties:true,merge:true})}catch(e){}
  try{fs.enablePersistence({synchronizeTabs:true}).catch(function(){})}catch(e){}

  /* ---------- errors in the shape the app expects ---------- */
  function err(e){var c=e&&e.code||'';var code=/permission-denied|invalid-argument|not-found|failed-precondition/.test(c)?'invalid_argument':/resource-exhausted/.test(c)?'resource_exhausted':'unavailable';
    return {code:code,message:(e&&e.message)||String(e)}}
  function wrapP(p){return p.catch(function(e){throw err(e)})}

  /* ---------- paths: the app's names -> Firestore ---------- */
  /* data/users/<id>/<doc>  -> users/<id>/p/<doc>   (keeps documents at an even depth) */
  function userPath(p){var s=p.split('/');if(s[0]==='data'&&s[1]==='users'){return ['users',s[2],'p'].concat(s.slice(3)).join('/')}return p}

  /* ---------- the weekly copy of shared data ---------- */
  var staticData=null,staticP=null,overlay={},overlayReady=null,listeners=[];
  function loadStatic(){if(staticP)return staticP;
    staticP=fetch('data/shared.json?h='+Math.floor(Date.now()/36e5),{cache:'no-cache'}).then(function(r){return r.ok?r.json():{}}).catch(function(){return {}}).then(function(j){staticData=j||{};return staticData});return staticP}
  /* a person's own additions to shared data: only they see them; a copy goes to "suggestions" for Mark's weekly check */
  function mine(){return fs.collection('users').doc(me.uid).collection('shared')}
  function startOverlay(){if(overlayReady)return overlayReady;
    overlayReady=new Promise(function(res){var first=true;
      mine().onSnapshot(function(q){var o={};q.docs.forEach(function(d){var x=d.data()||{};if(x.col&&x.id)o[x.col+'/'+x.id]=x});overlay=o;if(first){first=false;res()}listeners.forEach(function(f){try{f()}catch(e){}})},
        function(){if(first){first=false;res()}})});return overlayReady}
  function saveShared(col,id,body){var at=Date.now(),doc=Object.assign({col:col,id:id,at:at},body);
    fs.collection('suggestions').add(doc).catch(function(){});
    overlay[col+'/'+id]=doc;listeners.forEach(function(f){try{f()}catch(e){}});
    return wrapP(mine().doc(col+'~'+id).set(doc))}
  function merged(col){var base=(staticData&&staticData[col])||{},out={};for(var k in base)out[k]=base[k];
    for(var key in overlay){var x=overlay[key];if(x.col!==col)continue;if(x.deleted)delete out[x.id];else{out[x.id]=Object.assign({},out[x.id]||{},x.data||{});
      var b0=base[x.id];if(col==='posters'&&b0&&b0.status&&b0.status!=='new')Object.assign(out[x.id],{status:b0.status,summary:b0.summary||'',found:b0.found||0})}}return out}
  function fakeDoc(id,data){return {id:id,exists:data!==undefined&&data!==null,data:function(){return data?JSON.parse(JSON.stringify(data)):undefined},metadata:{fromCache:false,hasPendingWrites:false}}}
  function fakeQuery(col,filters,order,lim){var m=merged(col),docs=Object.keys(m).sort().map(function(k){return fakeDoc(k,m[k])});
    (filters||[]).forEach(function(f){docs=docs.filter(function(d){var v=(d.data()||{})[f[0]],w=f[2];switch(f[1]){case'==':return v===w;case'!=':return v!==w;case'<':return v<w;case'<=':return v<=w;case'>':return v>w;case'>=':return v>=w;case'in':return (w||[]).indexOf(v)>=0;case'not-in':return (w||[]).indexOf(v)<0;case'array-contains':return Array.isArray(v)&&v.indexOf(w)>=0}return true})});
    if(order){docs.sort(function(a,b){var x=(a.data()||{})[order[0]],y=(b.data()||{})[order[0]];if(x===y)return 0;if(x===undefined)return 1;if(y===undefined)return -1;return (x<y?-1:1)*(order[1]==='desc'?-1:1)})}
    if(lim)docs=docs.slice(0,lim);
    return {docs:docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false,hasPendingWrites:false},docChanges:function(){return docs.map(function(d,i){return {type:'added',doc:d,oldIndex:-1,newIndex:i}})}}}
  function ready(){return Promise.all([loadStatic(),startOverlay()])}
  function clean(o){o=JSON.parse(JSON.stringify(o||{}));delete o.addedBy;delete o.by;delete o.hh;return o}
  function sharedDoc(col,id){var ref={id:id,path:col+'/'+id,
    get:function(){return ready().then(function(){return fakeDoc(id,merged(col)[id])})},
    set:function(d){return saveShared(col,id,{data:clean(d)})},
    update:function(d){return ready().then(function(){var cur=merged(col)[id];if(!cur)throw {code:'invalid_argument',message:'missing'};
      return saveShared(col,id,{data:clean(Object.assign({},cur,d))})})},
    delete:function(){return saveShared(col,id,{deleted:true})},
    onSnapshot:function(next,error){var live=true,fire=function(){if(live)next(fakeDoc(id,merged(col)[id]))};ready().then(function(){fire();listeners.push(fire)});
      return function(){live=false;listeners=listeners.filter(function(f){return f!==fire})}},
    collection:function(){throw new TypeError('not supported')},acquire:function(){return Promise.resolve({acquired:true})}};return ref}
  function sharedCol(col,filters,order,lim){var q={path:col,
    where:function(f,op,v){return sharedCol(col,(filters||[]).concat([[f,op,v]]),order,lim)},
    orderBy:function(f,dir){return sharedCol(col,filters,[f,dir||'asc'],lim)},
    limit:function(n){return sharedCol(col,filters,order,n)},
    get:function(){return ready().then(function(){return fakeQuery(col,filters,order,lim)})},
    onSnapshot:function(next){var live=true,fire=function(){if(live)next(fakeQuery(col,filters,order,lim))};ready().then(function(){fire();listeners.push(fire)});
      return function(){live=false;listeners=listeners.filter(function(f){return f!==fire})}},
    doc:function(id){return sharedDoc(col,id||Math.random().toString(36).slice(2,12))},
    add:function(d){var r=sharedDoc(col,Math.random().toString(36).slice(2,12));return r.set(d).then(function(){return r})}};return q}

  /* ---------- Firestore, wrapped to match the app's calls ---------- */
  function wrapDocRef(r){return {id:r.id,path:r.path,
    get:function(){return wrapP(r.get())},
    set:function(d){return wrapP(r.set(d))},
    update:function(d){return wrapP(r.set(d,{merge:true}))},
    delete:function(){return wrapP(r.delete())},
    onSnapshot:function(next,error){return r.onSnapshot(next,function(e){if(error)error(err(e))})},
    collection:function(p){return wrapQuery(r.collection(p))},
    acquire:function(){return Promise.resolve({acquired:true})}}}
  function wrapQuery(q){var o={path:q.path,
    where:function(a,b,c){return wrapQuery(q.where(a,b,c))},orderBy:function(a,b){return wrapQuery(q.orderBy(a,b||'asc'))},limit:function(n){return wrapQuery(q.limit(n))},
    get:function(){return wrapP(q.get())},
    onSnapshot:function(next,error){return q.onSnapshot(next,function(e){if(error)error(err(e))})}};
    if(q.doc){o.doc=function(id){return wrapDocRef(id?q.doc(id):q.doc())};o.add=function(d){var r=q.doc();return wrapP(r.set(d)).then(function(){return wrapDocRef(r)})}}
    return o}
  var db={
    doc:function(p){var s=String(p).split('/');if(s.length%2)throw new TypeError('A document path needs an even number of segments: '+p);
      if(s.length===2&&SHARED.test(s[0]))return sharedDoc(s[0],s[1]);return wrapDocRef(fs.doc(userPath(p)))},
    collection:function(p){var s=String(p).split('/');if(!(s.length%2))throw new TypeError('A collection path needs an odd number of segments: '+p);
      if(s.length===1&&SHARED.test(s[0]))return sharedCol(s[0]);return wrapQuery(fs.collection(userPath(p)))}};

  /* ---------- who is signed in ---------- */
  var me=null,names={};
  var user={
    id:function(){return Promise.resolve(me?me.uid:null)},
    me:function(){return Promise.resolve({id:me?me.uid:null,name:me&&me.displayName||''})},
    isOwner:function(){return Promise.resolve(false)},
    canEdit:function(){return Promise.resolve(false)},
    can:function(){return Promise.resolve(true)},
    profiles:function(ids){return Promise.all((ids||[]).map(function(id){
      if(me&&id===me.uid)return [id,{id:id,name:me.displayName||''}];
      if(names[id])return [id,names[id]];
      return fs.collection('names').doc(id).get().then(function(x){var p={id:id,name:(x.exists&&x.data().name)||''};names[id]=p;return [id,p]}).catch(function(){return [id,{id:id,name:''}]})
    })).then(function(rows){var o={};rows.forEach(function(r){o[r[0]]=r[1]});return o})},
    search:function(){return Promise.resolve([])}};

  /* ---------- the sign-in screen ---------- */
  var signedIn=new Promise(function(res){
    auth.onAuthStateChanged(function(u){if(u){me=u;hideGate();
      var first=String(u.displayName||'').trim().split(/\s+/)[0]||'';
      fs.collection('names').doc(u.uid).set({name:first}).catch(function(){});
      res(u)}else showGate()})});
  function gate(){var g=document.getElementById('fbGate');if(g)return g;
    g=document.createElement('div');g.id='fbGate';
    g.innerHTML='<div class="fbBox"><div class="fbMark">♫</div><h1>Gig Guide</h1>'+
      '<p>Live bands at the clubs near you every weekend, with the ones worth going to picked out for you. Free.</p>'+
      '<button id="fbGo" type="button"><span class="g">G</span> Sign in with Google</button>'+
      '<p class="fbMsg" id="fbMsg" aria-live="polite"></p>'+
      '<p class="fbSmall">Signing in keeps your clubs and ratings safe, on any phone. Your email is never used for anything else, and Mark, who runs the app, only ever sees total counts.</p></div>';
    var st=document.createElement('style');st.textContent='#fbGate{position:fixed;inset:0;z-index:9999;background:#14110f;color:#fff;display:grid;place-items:center;padding:24px;font:16px/1.5 Figtree,-apple-system,sans-serif}'+
      '#fbGate .fbBox{max-width:380px;text-align:center;display:grid;gap:14px}#fbGate h1{font:800 40px/1.05 "Big Shoulders Display",sans-serif;margin:0;letter-spacing:.5px}'+
      '#fbGate .fbMark{font-size:44px}#fbGate p{margin:0;color:#e9e3dc}#fbGate .fbSmall{font-size:13px;color:#b9b0a6}#fbGate .fbMsg{color:#ffb4a2;min-height:1.2em}'+
      '#fbGo{font:600 17px Figtree,sans-serif;background:#fff;color:#222;border:0;border-radius:999px;padding:14px 22px;min-height:52px;cursor:pointer;display:inline-flex;gap:10px;align-items:center;justify-content:center}'+
      '#fbGo .g{font-weight:800;color:#4285f4}';
    document.head.appendChild(st);document.body.appendChild(g);
    /* opened inside Facebook, Instagram etc.: Google blocks sign-in there, so send them to Chrome / Safari first */
    var E=window.ggEnv&&window.ggEnv();if(E&&E.inApp){var w=document.createElement('div');w.className='ggGate';
      w.innerHTML=E.android?'<p><b>First, open this in Chrome.</b> Google sign-in doesn\'t work inside this app.</p><a href="'+window.ggChromeLink()+'">Open in Chrome</a>':
        '<p><b>First, open this in Safari.</b> Google sign-in doesn\'t work inside this app. Tap <b>•••</b> or the compass, then <b>Open in Safari</b>. Or copy the link and paste it into Safari.</p><button type="button" id="ggGateCopy">Copy the link</button>';
      var bx=g.querySelector('.fbBox');bx.insertBefore(w,document.getElementById('fbGo'));
      var cb=document.getElementById('ggGateCopy');if(cb)cb.onclick=function(){try{navigator.clipboard.writeText(location.href.split('#')[0]).then(function(){cb.textContent='✓ Copied. Now open Safari and paste it.'})}catch(x){}}}
    document.getElementById('fbGo').onclick=function(){var p=new fb.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});var m=document.getElementById('fbMsg');m.textContent='';
      auth.signInWithPopup(p).catch(function(e){var c=e&&e.code||'';
        if(/popup-blocked|operation-not-supported|web-storage-unsupported/.test(c))return auth.signInWithRedirect(p);
        if(/popup-closed|cancelled-popup/.test(c))return;
        m.textContent='Couldn\'t sign in ('+(c||'error')+'). Check your connection and try again.'})};
    return g}
  function showGate(){if(document.body)gate().hidden=false;else document.addEventListener('DOMContentLoaded',function(){gate().hidden=false})}
  function hideGate(){var g=document.getElementById('fbGate');if(g)g.hidden=true}
  /* Mark only: a copy of his group's ratings and plans for his weekly band search in the old app.
     Runs only if users/<uid>/p/mirror names a copy (set once by move.html); at most every 10 minutes. */
  var mirT=0;
  function mirror(){if(!me||Date.now()-mirT<6e5)return Promise.resolve();mirT=Date.now();var uid=me.uid,mid,code;
    return fs.doc('users/'+uid+'/p/mirror').get().then(function(x){mid=x.exists&&x.data().id;if(!mid)throw 0;
      return fs.doc('users/'+uid+'/p/membership').get()}).then(function(m){code=m.exists&&m.data().hh;if(!code)throw 0;
      return Promise.all([fs.collection('hh/'+code+'/ratings').get(),fs.collection('hh/'+code+'/plans').get()])}).then(function(r){
      var rt={},pl={};
      r[0].forEach(function(d){var v=d.data();if(v.level===undefined||v.level===null||v.level===0)return;rt[d.id]={act:v.act||'',level:v.level,listen:!!v.listen,dance:!!v.dance,link:v.link||''}});
      r[1].forEach(function(d){var v=d.data();pl[d.id]={act:v.act||'',club:v.club||'',date:v.date||'',gig:v.gig||d.id,status:v.status||''}});
      return fs.doc('mirror/'+mid).set({at:new Date().toISOString(),ratings:rt,plans:pl})}).catch(function(){})}
  window.ggMirror=function(){mirT=0;return mirror()};
  signedIn.then(function(){setTimeout(mirror,8000)});
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')mirror()});
  /* Club posters: stored in Firestore in pieces (uploads/<id> + uploads/<id>/c/<n>), since free Firebase has no file storage.
     Mark's Tuesday task reads them from there. Big photos are shrunk first so the text stays readable. */
  var CHUNK=700000,MAXN=8;
  function toB64(blob){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(String(r.result).split(',')[1]||'')};r.onerror=rej;r.readAsDataURL(blob)})}
  function shrink(blob,px,q){return createImageBitmap(blob).then(function(im){var k=Math.min(1,px/Math.max(im.width,im.height)),c=document.createElement('canvas');
    c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    return new Promise(function(res){c.toBlob(function(b){res(b||blob)},'image/jpeg',q)})})}
  var assets={upload:function(blob){var type=blob.type||'application/octet-stream';
    var ready=(/^image\//.test(type)&&blob.size>CHUNK*0.74)?shrink(blob,2400,0.82).then(function(b){return b.size>CHUNK*0.74*MAXN?shrink(b,1800,0.7):b}).catch(function(){return blob}):Promise.resolve(blob);
    return ready.then(function(b){return toB64(b).then(function(d){var n=Math.ceil(d.length/CHUNK);
      if(n>MAXN)throw {code:'invalid_argument',message:'That file is too big. Try a photo or screenshot of the poster instead.',plain:true};
      var ref=fs.collection('uploads').doc(),t=b.type||type;
      return wrapP(ref.set({type:t,n:n,by:me.uid,at:new Date().toISOString()}).then(function(){var ps=[];
        for(var i=0;i<n;i++)ps.push(ref.collection('c').doc(String(i)).set({d:d.slice(i*CHUNK,(i+1)*CHUNK)}));return Promise.all(ps)})).then(function(){
        return {id:'fb_'+ref.id,url:'',contentType:t}})})})}};
  /* Home screen: where the phone allows it (Android Chrome, Samsung Internet), one tap installs the app with its proper icon. */
  var instEv=null;
  function setBtn(){var c=document.getElementById('hsCardSet');if(!c)return;var b=document.getElementById('ggInstallBtn');
    if(!window.ggCanInstall){if(b)b.remove();return}
    if(b)return;b=document.createElement('button');b.id='ggInstallBtn';b.type='button';b.className='btn primary big';b.style.justifySelf='start';b.textContent='Add to home screen now';
    b.onclick=function(){window.ggInstall()};var h=c.querySelector('h3');if(h)h.insertAdjacentElement('afterend',b);else c.prepend(b)}
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();instEv=e;window.ggCanInstall=true;
    try{if(window.renderHsBar)window.renderHsBar()}catch(x){}setBtn()});
  window.ggInstall=function(){if(!instEv)return Promise.resolve(false);var ev=instEv;instEv=null;window.ggCanInstall=false;setBtn();
    try{ev.prompt()}catch(x){return Promise.resolve(false)}
    return ev.userChoice.then(function(c){return !!c&&c.outcome==='accepted'}).catch(function(){return false})};
  window.addEventListener('appinstalled',function(){try{localStorage.setItem('gg_hsDone','1')}catch(x){}try{if(window.renderHsBar)window.renderHsBar()}catch(x){}});
  /* Mark only: a "Usage" link in Settings to the counts page, shown when this Google account is the one that claimed config/owner */
  var isOwn=false;
  function usageCard(){if(!isOwn)return;var s=document.getElementById('view-settings');if(!s||document.getElementById('ggUsage'))return;
    var c=document.createElement('div');c.className='setcard';c.id='ggUsage';
    c.innerHTML='<h3>Usage (only you see this)</h3><p class="note">How many people use the app and which features, as total counts. No names, ratings or plans.</p><a class="btn primary big" style="justify-self:start" href="stats.html">Open usage counts</a>';
    var q=document.getElementById('qrCard');if(q)q.insertAdjacentElement('afterend',c);else s.appendChild(c)}
  signedIn.then(function(u){return fs.doc('config/owner').get().then(function(x){isOwn=!!(x.exists&&x.data().uid===u.uid);
    if(isOwn){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',usageCard);else usageCard()}})}).catch(function(){});
  /* Footer: show which Google account is signed in, so it's clear when a phone and a computer use different accounts */
  signedIn.then(function(u){function put(){var v=document.getElementById('ver');if(!v||document.getElementById('ggWho'))return;
    var s=document.createElement('div');s.id='ggWho';s.className='note';s.style.marginTop='4px';s.textContent='Signed in as '+(u.email||u.displayName||'your Google account');v.parentNode.appendChild(s)}
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',put);else put()});
  try{if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(function(){})}catch(e){}
  window.ggSignOut=function(){auth.signOut().then(function(){location.reload()})};

  window.claude={use:function(name){
    if(name==='db')return signedIn.then(function(){return db});
    if(name==='assets')return signedIn.then(function(){return assets});
    if(name==='user')return signedIn.then(function(){return user});
    return Promise.resolve(null)}};
})();
