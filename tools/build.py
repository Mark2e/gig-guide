"""Make the friends' version (index.html) from a copy of Mark's live Claude app.

Usage: python3 -I tools/build.py <live.html> index.html
Each change below must match exactly once, so a changed live app fails loudly instead of quietly.
"""
import sys

SITE = 'https://mark2e.github.io/gig-guide/'
OLD_LINK = 'https://claude.ai/artifact/BTGrq7pyoPLPi6h649Vg8K'

FB = '10.12.2'
HEADTAGS = ('<link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="apple-touch-icon.png">'
            '<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#d2441e">'
            '<meta property="og:title" content="Gig Guide"><meta property="og:description" content="Free. Every live band at your clubs, night by night. Rate the bands, never miss a good one."><meta property="og:image" content="https://mark2e.github.io/gig-guide/og-image.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:url" content="https://mark2e.github.io/gig-guide/"><meta name="twitter:card" content="summary_large_image">')
HEAD = (f'<script src="https://www.gstatic.com/firebasejs/{FB}/firebase-app-compat.js"></script>'
        f'<script src="https://www.gstatic.com/firebasejs/{FB}/firebase-auth-compat.js"></script>'
        f'<script src="https://www.gstatic.com/firebasejs/{FB}/firebase-firestore-compat.js"></script>'
        '<script src="shim.js"></script><script src="share.js"></script>'

        '<meta name="apple-mobile-web-app-title" content="Gig Guide">')

WELCOME_OLD_START = "Getting started (about 5 minutes):"
WELCOME_OLD_END = "A free account is all you need to start.\n"
WELCOME_NEW = """Getting started (about 2 minutes):
1. Open this link: ${link}
2. Tap "Sign in with Google". No new account or password needed.
3. Our Gig Guide opens. ${join?`You're in, with our clubs and ratings already set up.`:`Pick your area, untick any clubs you don't go to, and rate a few bands you know.`}
4. Put it on your home screen (the app shows you how) so it opens like any other app.

See it in action (1-minute video): https://mark2e.github.io/gig-guide/promo.html
"""

CHANGES = [
    # load Firebase and the stand-in for Claude's page tools before the app's own script
    ('<meta name="claude:viewport-fit-sides" content="cover">', '<meta name="claude:viewport-fit-sides" content="cover">' + HEAD),
    # links point at the friends' site
    (f'value="{OLD_LINK}#icon"', f'value="{SITE}#icon"'),
    (f'const u="{OLD_LINK}#icon";', f'const u="{SITE}#icon";'),
    (f"const APP_LINK='{OLD_LINK}';", f"const APP_LINK='{SITE}';"),
    # sign-in wording
    ("<strong>Sign in to claude.ai to see the gig guide.</strong>Ask Mark for access if you can't open it.",
     "<strong>Sign in with Google to see the gig guide.</strong>Reload the page if the sign-in button doesn't show."),
    ("msg('Our Gig Guide couldn\\'t save for you. Ask Mark to add the email you use for Claude in the app\\'s Share box, set to Can edit, then open your invite link again.')",
     "msg('Our Gig Guide couldn\\'t save just now. Check your connection and try again.')"),
    # invites: no Share box step
    ("`<div class=\"notice\">Mark also has to add ${em} in Claude's Share box, set to <b>Can edit</b>, or the link won't open for them.</div>`", "``"),
    # privacy line (Mark: a one-line note; emails held, never used)
    ("Mark, who runs it, can see who has opened it and how often. The app never shows him your ratings or plans.",
     "You sign in with Google so your guide is safe on any phone; your email is never used for anything else. Mark, who runs it, only sees total counts, never names, ratings or plans."),
    ("First set up a FREE Claude account at claude.ai with ${W.email} (must be that email) if you haven't got one, then open ${link}.",
     "Open ${link} and sign in with Google."),
    # icon + manifest must be in <head>, or Chrome ignores them ("This app cannot be installed", grey G icon)
    ('</style></head><body>', '</style><title>Gig Guide</title>' + HEADTAGS + '<meta name="apple-mobile-web-app-title" content="Gig Guide"></head><body>'),
    # Mark: the name under the home-screen icon is just "Gig Guide"
    ('<title>Our Gig Guide</title>', '<title>Gig Guide</title>'),
    ('<h1>Our <span>Gig Guide</span></h1>', '<h1>Gig <span>Guide</span></h1>'),
    # home screen: one-tap install where the phone offers it (shim.js sets window.ggCanInstall / ggInstall)
    ("""<button class="hsgo" id="hsGo">Show me how</button>""", """<button class="hsgo" id="hsGo">'+(window.ggCanInstall?'Add it now':'Show me how')+'</button>"""),
    ("""<h3>Put Our Gig Guide on your home screen</h3>""", """<h3>Put Gig Guide on your home screen</h3>"""),
    # tour: sharing and home-screen pages match share.js
    ("""<section class="hcard"><span class="lab">Invite someone</span><span class="btn primary big hl">＋ Invite someone</span></section>""", """<section class="hcard"><span class="lab">Share</span><span class="btn primary big hl">📤 Share Gig Guide with a friend</span><span class="msg">A QR code shows straight away for your friend to scan.</span></section>"""),
    ("""['household','Invite your friends','Tap Invite a friend in Settings. Each friend gets their own gig guide for their own area, with their own clubs and bands. Your ratings and plans stay private.',['Invite a friend',()=>{H.invWiz={step:1,email:'',kind:null};openPage('household')}]],""", """['household','Share with your friends','Tap Share at the bottom of the screen, or Share Gig Guide with a friend at the top. A QR code shows straight away: your friend points their phone camera at it and taps the link. Not with them? Send them the link instead. Each friend gets their own guide for their own area, and your ratings and plans stay private.',['Share now',()=>{if(window.ggShare)window.ggShare();else{H.invWiz={step:1,email:'',kind:null};openPage('household')}}]],"""),
    ("""['home','Put it on your home screen','Tap Show me how on the green card, or Settings › Add to home screen, so Our Gig Guide opens with one tap like any other app.',['Open Settings',()=>showTab('settings')]]""", """['home','Put it on your home screen','Tap Show me how on the green card. It gives the steps for your own phone. On Android, tap Open in Chrome, then Add it now. On iPhone, use Safari: tap Share, then Add to Home Screen. Then Gig Guide opens with one tap like any other app.',['Show me how',()=>{if(window.ggHomeHelp)window.ggHomeHelp();else showTab('settings')}]]"""),
    ("""['welcome','Welcome to Our Gig Guide',""", """['welcome','Welcome to Gig Guide',"""),
    # Sunday afternoon gigs always show (afternoon filter is for Fri/Sat only)
    ("""const isAfternoon=g=>{const m=mins(g.time);return m!==null&&m<17*60};""", """const isAfternoon=g=>{const m=mins(g.time);return m!==null&&m<17*60};
/* Sunday music is nearly all afternoon, so the afternoon filter only hides Friday and Saturday afternoon acts */
const aftHidden=g=>isAfternoon(g)&&dow(g.date)!==0;"""),
    ("""if(!S.afternoons) out=out.filter(g=>!isAfternoon(g)||level(g.act)!==0);""", """if(!S.afternoons) out=out.filter(g=>!aftHidden(g)||level(g.act)!==0);"""),
    # band photos: a rated band with no photo of its own shows a shared one (e.g. photos/<key>.jpg in the repo)
    ("""return r.photo?{src:r.photo,r}:null};""", """if(r.photo)return {src:r.photo,r};const sp=sharedFor(ratedKey(act))[0];return sp?{src:sp.url,r:sp}:null};"""),
    ("""$('hsGo').onclick=()=>{track('homescreen_open');showTab('settings');""", """$('hsGo').onclick=async()=>{track('homescreen_open');if(window.ggCanInstall&&window.ggInstall){if(await window.ggInstall())markHome();else renderHsBar();return}if(window.ggHomeHelp){window.ggHomeHelp();return}showTab('settings');"""),
    # invite SMS links the 1-minute promo video (the email's link is in WELCOME_NEW)
    ("and sign in with Google. I've emailed you the details.", "and sign in with Google. 1-minute video: https://mark2e.github.io/gig-guide/promo.html I've emailed you the details."),
]


# wording that mentions Claude where the friends' version has no Claude (replace every copy, none required)
SOFT = [
    ('isAfternoon(g)&&level(g.act)===0', 'aftHidden(g)&&level(g.act)===0'),
    ('Ask Claude for more clubs nearby', 'Find more clubs nearby'),
    ("Claude will look for clubs near you in Tuesday\\'s check.", "The Tuesday check will look for clubs near you."),
    ("Claude isn\\'t available here to find that town. Pick an area below.", "Couldn\\'t find that town. Pick an area below, or add your clubs on the Clubs tab."),
    ("Your location isn\\'t available inside Claude on this device.", "Your location isn\\'t available on this device."),
    ('Ask Claude below, or add your own on the Clubs tab.', 'Add your own on the Clubs tab.'),
    ('Start it, and Claude suggests the clubs near you with live music.', 'Start it, and the Tuesday check finds the clubs near you with live music.'),
    ('works in some phone browsers but not inside the Claude app.', 'works in some phone browsers.'),
    ('>ask Claude to suggest clubs</button>', '>suggest clubs</button>'),
    ('"Poster uploaded; reading it now (a few minutes)…"', '"Poster uploaded. Tuesday\'s check reads it and adds its gigs."'),
    ("""<p><b>Ask Mark</b> (or whoever invited you) to add the email address you use for Claude in the app's <b>Share</b> box, set to <b>Can edit</b>. Then open your invite link again.</p></section>
    <p class="msg">Mark: also check Share › General access isn't set to Anyone with the link. With a public link, friends can look but can't save.</p></div>""",
     """<p>Reload the page and try again. If it still says this, sign out at the bottom of Settings, sign back in with Google, and let Mark know.</p></section></div>"""),
]


def main(src, dst):
    s = open(src, encoding='utf-8').read()
    for old, new in CHANGES:
        n = s.count(old)
        if n != 1:
            sys.exit(f'Expected 1 match, found {n}: {old[:80]}')
        s = s.replace(old, new)
    for old, new in SOFT:
        s = s.replace(old, new)
    a = s.find(WELCOME_OLD_START)
    b = s.find(WELCOME_OLD_END)
    if a < 0 or b < 0 or b < a:
        sys.exit('Welcome message text not found')
    s = s[:a] + WELCOME_NEW + s[b + len(WELCOME_OLD_END):]
    # "Sign out" beside the version line in Settings
    old = '$("ver").textContent="Our Gig Guide "+APP_VERSION;'
    if s.count(old) != 1:
        sys.exit('Version line not found')
    s = s.replace(old, old + '(()=>{const v=$("ver");if(v&&window.ggSignOut){const b=document.createElement("button");b.className="btn link";b.textContent="Sign out";b.style.marginLeft="8px";b.onclick=()=>window.ggSignOut();v.after(b)}})();')
    open(dst, 'w', encoding='utf-8').write(s)
    print('Built', dst, len(s), 'bytes')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
