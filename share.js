/* Gig Guide (friends' version): sharing and home-screen help, added on top of the app.
   - "Share with a friend" button at the top and a Share tab in the bottom bar, both open the share page.
   - The share page shows a QR code straight away (plain site link, works for anyone, any number of times).
   - After a friend opens the link: steps for THEIR phone and browser, with "Open in Chrome" / "Copy link" when they're
     stuck inside another app (Google sign-in doesn't work inside Facebook, Instagram and similar apps). */
(function(){
  var SITE='https://mark2e.github.io/gig-guide/';
  var ua=navigator.userAgent||'';
  var ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  var android=/Android/.test(ua);
  var inApp=/FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|MicroMessenger|Snapchat|LinkedInApp|GSA\/|; wv\)/.test(ua);
  var samsung=/SamsungBrowser/.test(ua),chromeIos=/CriOS/.test(ua);
  function standalone(){try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}}
  window.ggEnv=function(){return {ios:ios,android:android,inApp:inApp,samsung:samsung,chromeIos:chromeIos,phone:ios||android,standalone:standalone()}};

  /* "Open in Chrome" on Android: an intent link. The page's #part can't ride along, so it travels as ?gg= and is put back here. */
  try{var q=new URLSearchParams(location.search),g=q.get('gg');if(g&&!location.hash)history.replaceState(null,'',location.pathname+'#'+g)}catch(e){}
  function chromeLink(){var h=String(location.hash||'').slice(1);
    return 'intent://'+location.host+location.pathname+(h?'?gg='+encodeURIComponent(h):'')+'#Intent;scheme=https;package=com.android.chrome;end'}
  window.ggChromeLink=chromeLink;

  function copy(t){if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(t).then(function(){return true},function(){return old(t)});return Promise.resolve(old(t));
    function old(t){try{var a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();var ok=document.execCommand('copy');a.remove();return ok}catch(e){return false}}}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function qrInto(box,link){
    var make=window.qrcode?Promise.resolve(window.qrcode):new Promise(function(ok,no){var s=document.createElement('script');s.src='qr.js';s.onload=function(){window.qrcode?ok(window.qrcode):no()};s.onerror=no;document.head.appendChild(s)});
    make.then(function(q){var c=q(0,'M');c.addData(link);c.make();box.innerHTML=c.createSvgTag({cellSize:8,margin:3,scalable:true,alt:'QR code for Gig Guide'})})
      .catch(function(){box.innerHTML='<p>Couldn\'t draw the code (no internet?). Give them this address instead:<br><b>'+esc(link)+'</b></p>'})}

  /* ---------- styles ---------- */
  var css='.ggOv{position:fixed;inset:0;z-index:9000;background:var(--bg,#f4f5f4);color:var(--ink,#16211f);overflow:auto;-webkit-overflow-scrolling:touch;padding:max(16px,env(safe-area-inset-top,0px)) 16px calc(32px + env(safe-area-inset-bottom,0px))}'+
    '.ggOv .ggIn{max-width:520px;margin:0 auto;display:grid;gap:16px}'+
    '.ggOv h2{font:800 30px/1.1 var(--f-display,"Big Shoulders Display",sans-serif);margin:0;text-transform:uppercase}'+
    '.ggOv p{margin:0;font-size:17px;line-height:1.45}.ggOv .ggSm{font-size:15px;color:var(--muted,#5b6663)}'+
    '.ggOv .ggCard{background:var(--surface,#fff);border:1px solid var(--line,#dde2e0);border-radius:14px;padding:16px;display:grid;gap:12px}'+
    '.ggOv .ggQr{background:#fff;border-radius:14px;padding:8px;width:min(300px,100%);justify-self:center;aspect-ratio:1}.ggOv .ggQr svg{width:100%;height:100%;display:block}'+
    '.ggOv .ggBtn{font:700 18px var(--f-body,sans-serif);min-height:56px;border-radius:12px;border:2px solid var(--accent,#d2441e);background:var(--accent,#d2441e);color:#fff;padding:12px 18px;cursor:pointer;text-decoration:none;display:flex;align-items:center;justify-content:center;gap:8px;text-align:center}'+
    '.ggOv .ggBtn.ggPlain{background:var(--surface,#fff);color:var(--ink,#16211f);border-color:var(--line,#c9d0ce)}'+
    '.ggOv .ggBack{font:600 17px var(--f-body,sans-serif);background:none;border:0;color:var(--accent,#d2441e);padding:8px 0;cursor:pointer;justify-self:start}'+
    '.ggOv ol{margin:0;padding-left:26px;display:grid;gap:12px;font-size:17px;line-height:1.45}.ggOv .ggKey{display:inline-block;border:1px solid var(--line,#c9d0ce);background:var(--surface,#fff);border-radius:8px;padding:0 8px;font-weight:800}'+
    '.ggOv .ggMsg{min-height:1.2em;font-size:15px;color:var(--accent,#d2441e)}'+
    '.ggShareTop{font:700 18px var(--f-body,sans-serif);background:var(--accent,#d2441e);color:var(--accent-ink,#fff);border:0;border-radius:12px;padding:12px 16px;min-height:54px;cursor:pointer;width:100%;margin:12px 0 4px;display:flex;align-items:center;justify-content:center;gap:8px}'+
    'body.onbmode .ggShareTop,body.onbmode #tab-share{display:none}'+
    '.tabs.ggFour{grid-template-columns:repeat(4,1fr)}#tab-share .ti{color:var(--accent,#d2441e)}'+
    '.ggGate{background:#3b2a12;border:1px solid #c98a2b;border-radius:12px;padding:14px;text-align:left;display:grid;gap:10px}.ggGate p{color:#fff!important}'+
    '.ggGate a,.ggGate button{font:700 17px Figtree,sans-serif;background:#fff;color:#222;border:0;border-radius:999px;padding:12px 18px;text-align:center;text-decoration:none;cursor:pointer}';
  function addCss(){if(document.getElementById('ggShareCss'))return;var s=document.createElement('style');s.id='ggShareCss';s.textContent=css;document.head.appendChild(s)}

  function overlay(html){addCss();var o=document.getElementById('ggOv');if(o)o.remove();o=document.createElement('div');o.id='ggOv';o.className='ggOv';o.setAttribute('role','dialog');
    o.innerHTML='<div class="ggIn"><button type="button" class="ggBack" data-ggclose>← Back</button>'+html+'</div>';document.body.appendChild(o);
    o.querySelectorAll('[data-ggclose]').forEach(function(b){b.onclick=function(){o.remove()}});
    o.querySelectorAll('[data-ggcopy]').forEach(function(b){b.onclick=function(){copy(b.getAttribute('data-ggcopy')).then(function(ok){var t=b.textContent;b.textContent=ok?'✓ Copied':'Press and hold the address to copy it';setTimeout(function(){b.textContent=t},2500)})}});
    try{window.scrollTo({top:0})}catch(e){}return o}

  /* ---------- the share page ---------- */
  window.ggShare=function(){
    var o=overlay('<h2>Share Gig Guide</h2>'+
      '<div class="ggCard"><p><b>With your friend now?</b> Ask them to point their phone camera at this code, then tap the link that pops up.</p>'+
      '<div class="ggQr" id="ggQr" aria-label="QR code"></div>'+
      '<p class="ggSm">It\'s free. They sign in with Google, pick their area and clubs, and get their own guide. Nothing of yours is shared.</p></div>'+
      '<div class="ggCard"><p><b>Not with them?</b> Send them the link.</p>'+
      (navigator.share?'<button type="button" class="ggBtn" id="ggSend">📤 Send them the link</button>':'')+
      '<button type="button" class="ggBtn ggPlain" data-ggcopy="'+SITE+'">Copy the link</button><a class="ggBtn ggPlain" style="display:block;text-align:center;text-decoration:none;box-sizing:border-box" href="'+SITE+'promo.html" target="_blank" rel="noopener">▶ Watch the 1-minute video</a><p class="ggSm" style="word-break:break-all">'+SITE+'</p></div>'+
      '<div class="ggCard"><p><b>What your friend will see</b></p><ol>'+
      '<li>Gig Guide opens in their phone\'s web browser.</li><li>They tap <b>Sign in with Google</b>.</li>'+
      '<li>They pick their area, then untick any clubs they don\'t go to.</li>'+
      '<li>The app then shows them how to put it on their home screen, with steps for their own phone. On most Android phones it\'s one tap.</li></ol></div>'+
      (document.getElementById('invFriend')?'<button type="button" class="ggBtn ggPlain" id="ggByEmail">Invite by email instead</button>':''));
    qrInto(o.querySelector('#ggQr'),SITE);
    var s=o.querySelector('#ggSend');if(s)s.onclick=function(){navigator.share({title:'Gig Guide',text:'Here\'s the free Gig Guide I use to find live bands at the clubs. See it in action (1-minute video): '+SITE+'promo.html  Then open this link and sign in with Google:',url:SITE}).catch(function(){})};
    var e=o.querySelector('#ggByEmail');if(e)e.onclick=function(){o.remove();try{showTab('settings')}catch(x){}var b=document.getElementById('invFriend');if(b)b.click()};
    try{if(typeof track==='function')track('share_open')}catch(x){}
  };

  /* ---------- home-screen help for this phone ---------- */
  function done(){try{localStorage.setItem('gg_hsDone','1')}catch(e){}try{if(window.renderHsBar)window.renderHsBar()}catch(e){}var o=document.getElementById('ggOv');if(o)o.remove()}
  var COPY_HINT='<button type="button" class="ggBtn ggPlain" data-ggcopy="'+SITE+'">Copy the link</button><a class="ggBtn ggPlain" style="display:block;text-align:center;text-decoration:none;box-sizing:border-box" href="'+SITE+'promo.html" target="_blank" rel="noopener">▶ Watch the 1-minute video</a>';
  window.ggHomeHelp=function(){
    var E=window.ggEnv(),h='<h2>Put it on your home screen</h2>';
    if(E.standalone)h+='<div class="ggCard"><p>✓ You\'re already using Gig Guide from your home screen.</p></div>';
    else if(window.ggCanInstall)h+='<div class="ggCard"><p>One tap and it sits on your home screen like any other app.</p><button type="button" class="ggBtn" id="ggInst">Add it now</button></div>';
    else if(!E.phone)h+='<div class="ggCard"><p>Home screens are for phones. Point your phone camera at this code to open Gig Guide there, then come back to this page on your phone.</p><div class="ggQr" id="ggQr"></div></div>';
    else if(E.android){
      h+=(
        '<div class="ggCard"><p><b>Step 1.</b> Open it in Chrome. (If you\'re already in Chrome, skip to step 2.)</p><a class="ggBtn" href="'+esc(chromeLink())+'">Open in Chrome</a></div>'+
        '<div class="ggCard"><p><b>Step 2.</b> In Chrome:</p><ol><li>If a button says <b>Add it now</b> or <b>Install</b>, tap it. Done.</li>'+
        '<li>Otherwise tap <span class="ggKey">⋮</span> (three dots) at the top right of Chrome (bottom right if your address bar is at the bottom).</li><li>Tap <b>Add to Home screen</b> (or <b>Install app</b>), then <b>Install</b> or <b>Add</b>.</li></ol>'+
        '<p class="ggSm">Chrome is a separate browser, so it asks you to sign in with Google once more.</p></div>'+
        (E.samsung?'<div class="ggCard"><p class="ggSm"><b>Rather stay in Samsung Internet?</b> Tap <span class="ggKey">⋮</span> at the bottom right and look for <b>Add to Home screen</b> or <b>Install</b>. If it only offers Bookmarks, Quick access and Saved pages, use Chrome instead (Step 1).</p></div>':''))+
        '<div class="ggCard"><p class="ggSm">Still stuck? Copy the link, open Chrome yourself, and paste it into the address bar at the top.</p>'+COPY_HINT+'</div>';
    } else {
      if(E.inApp)h+='<div class="ggCard"><p><b>Step 1.</b> You\'re inside another app. Open Gig Guide in Safari: tap <span class="ggKey">•••</span> or the compass, then <b>Open in Safari</b>.</p><p class="ggSm">Can\'t see that? Copy the link, open Safari, and paste it into the address bar.</p>'+COPY_HINT+'</div>';
      h+='<div class="ggCard"><p><b>'+(E.inApp?'Step 2. ':'')+'In '+(E.chromeIos?'Chrome':'Safari')+':</b></p><ol>'+
        '<li>Tap <b>Share</b> <span class="ggKey">⬆</span> (a square with an arrow) '+(E.chromeIos?'at the top right':'at the bottom of the screen')+'.</li>'+
        '<li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>.</li></ol>'+
        (E.inApp?'':'<p class="ggSm">No Share button? You may be inside another app. Copy the link, open Safari, and paste it into the address bar.</p>'+COPY_HINT)+'</div>';
    }
    if(!E.standalone)h+='<button type="button" class="ggBtn ggPlain" id="ggDone">I\'ve done it</button>';
    var o=overlay(h);o.setAttribute('data-gghome','1');
    var i=o.querySelector('#ggInst');if(i)i.onclick=function(){window.ggInstall().then(function(ok){if(ok)done()})};
    var q=o.querySelector('#ggQr');if(q)qrInto(q,SITE);
    var d=o.querySelector('#ggDone');if(d)d.onclick=done;
    try{if(typeof track==='function')track('homescreen_help')}catch(x){}
  };

  /* ---------- buttons on the page ---------- */
  function addButtons(){addCss();
    var mast=document.querySelector('header.mast');
    if(mast&&!document.getElementById('ggShareTop')){var b=document.createElement('button');b.type='button';b.id='ggShareTop';b.className='ggShareTop';b.textContent='📤 Share Gig Guide with a friend';b.onclick=window.ggShare;
      mast.insertAdjacentElement('afterend',b)}
    var nav=document.querySelector('nav.tabs');
    if(nav&&!document.getElementById('tab-share')){var t=document.createElement('button');t.type='button';t.className='tab';t.id='tab-share';t.setAttribute('aria-selected','false');
      t.innerHTML='<span class="ti" aria-hidden="true">📤</span>Share';t.onclick=window.ggShare;nav.appendChild(t);nav.classList.add('ggFour')}
    var qc=document.getElementById('qrCard'),inv=document.getElementById('invFriend');
    if(qc&&inv&&!document.getElementById('ggQrBtn')){var s=document.createElement('button');s.type='button';s.id='ggQrBtn';s.className='btn primary big';s.style.justifySelf='start';s.textContent='📤 Show the QR code';s.onclick=window.ggShare;
      inv.insertAdjacentElement('beforebegin',s);inv.classList.remove('primary');inv.textContent='Invite by email instead'}
    var hc=document.getElementById('hsCardSet');
    if(hc&&!document.getElementById('ggHelpBtn')){var hb=document.createElement('button');hb.type='button';hb.id='ggHelpBtn';hb.className='btn primary big';hb.style.justifySelf='start';hb.textContent='Show me how on this phone';hb.onclick=window.ggHomeHelp;
      var h3=hc.querySelector('h3');if(h3)h3.insertAdjacentElement('afterend',hb);else hc.prepend(hb);
      ['hsAndroid','hsIos'].forEach(function(id){var x=document.getElementById(id);if(x)x.style.display='none'})}
  }
  /* a newcomer on a phone sees the home-screen help once, the first time they reach their gigs */
  function autoHelp(){var E=window.ggEnv();if(!E.phone||E.standalone)return;var n=0;
    try{if(localStorage.getItem('gg_hsDone')==='1'||localStorage.getItem('gg_hsAuto')==='1')return}catch(e){return}
    var t=setInterval(function(){n++;if(n>150){clearInterval(t);return}
      var v=document.getElementById('view-gigs'),bar=document.getElementById('hsBar');
      if(document.body.classList.contains('onbmode')||!v||v.hidden||!bar||bar.hidden||document.getElementById('ggOv')||[].some.call(document.querySelectorAll('[aria-modal="true"]'),function(d){return d.offsetParent!==null})||document.getElementById('fbGate')&&!document.getElementById('fbGate').hidden)return;
      clearInterval(t);try{localStorage.setItem('gg_hsAuto','1')}catch(e){}window.ggHomeHelp()},2000)}
  window.addEventListener('beforeinstallprompt',function(){setTimeout(function(){var o=document.getElementById('ggOv');if(o&&o.getAttribute('data-gghome')&&window.ggCanInstall)window.ggHomeHelp()},0)});
  /* Clubs: there is no Claude in this version, so "Suggest more" opens the Add a club form, and the wording says what really happens next */
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#clubList [data-suggestclubs]');if(!b)return;
    e.preventDefault();e.stopImmediatePropagation();var d=document.querySelector('#view-clubs details.lookup');if(d){d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'});setTimeout(function(){var n=document.getElementById('newName');if(n)n.focus()},400)}},true);
  function clubWords(){
    document.querySelectorAll('#clubList [data-suggestclubs]').forEach(function(b){if(b.textContent!=='＋ Add a club')b.textContent='＋ Add a club'});
    var u=document.getElementById('newUrl');if(u&&!u.dataset.gg){u.dataset.gg='1';u.placeholder='https://… the club\'s website (any page is fine)';var l=u.parentNode;if(l&&l.firstChild&&l.firstChild.nodeType===3)l.firstChild.textContent='Club website (required)'}
    var m=document.getElementById('addMsg');if(m&&/next Tuesday run/.test(m.textContent))m.textContent=m.textContent.replace(/It'll be checked from the next Tuesday run\./,'It\'s on your list now. Mark adds new clubs to the weekly check, and its gigs show from the Tuesday after that.')}
  function start(){addButtons();autoHelp();clubWords();try{new MutationObserver(clubWords).observe(document.body,{childList:true,subtree:true,characterData:true})}catch(e){}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
