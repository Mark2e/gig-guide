# Our Gig Guide (friends' version)

https://mark2e.github.io/gig-guide/ — the same app as Mark's Claude version, for anyone to use free.
Sign in with Google; each group's ratings, plans and clubs are kept in Firebase (project `our-gig-guide`).

- `index.html` is made from Mark's live app by `tools/build.py` (do not edit by hand).
- `shim.js` stands in for Claude's page tools (sign-in, saving).
- `data/shared.json` is this fortnight's clubs, gigs and bands, copied from Mark's app every Tuesday (after his gig check) by the "Gig guide friends' copy" scheduled task, using `tools/make_shared.py` (keeps gigs from yesterday on, strips personal notes, refuses an incomplete export).
- `stats.html` is Mark's usage page (counts only).
- `firestore.rules` is what's pasted into Firebase › Firestore › Rules. Groups are members-only; friends' additions to shared data stay private to them, with an add-only copy in `suggestions`.
