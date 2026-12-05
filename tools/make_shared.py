"""Turn exported documents (one JSON object per line, with "id") into data/shared.json.

Usage: python3 -I tools/make_shared.py <export_dir> data/shared.json
Files read if present: clubs.jsonl gigs.jsonl bands.jsonl meta.jsonl posters.jsonl
Removes anything personal: who added things, group codes, and Mark's own rating notes.
"""
import json, os, re, sys
from datetime import datetime, timedelta, timezone

DROP = {'addedBy', 'by', 'hh', 'byName', 'requested', 'assetId', 'assetUrl', 'fileName', 'contentType'}
PERSONAL = [r'★★? One of your (Must-see|Good) bands[^.]*\.\s*', r'\s*—\s*you rated them ✕ Dud\.?', r'You rated them[^.]*\.\s*']

def key(s):
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', str(s or '').lower()))

def clean(d):
    d = {k: v for k, v in d.items() if k not in DROP and v is not None}
    if isinstance(d.get('note'), str):
        n = d['note']
        for p in PERSONAL:
            n = re.sub(p, '', n)
        d['note'] = n.strip()
    if isinstance(d.get('list'), list):
        d['list'] = [{k: v for k, v in r.items() if k not in DROP and k != 'at'} for r in d['list']]
    return d

def read(path):
    out = {}
    if os.path.exists(path):
        for line in open(path, encoding='utf-8'):
            line = line.strip()
            if line:
                d = json.loads(line)
                i = d.pop('id')
                out[i] = clean(d)
    return out

def main(src, dst):
    data = {c: read(os.path.join(src, c + '.jsonl')) for c in ['clubs', 'gigs', 'bands', 'meta', 'posters']}
    # keep only gigs from yesterday on (Sydney time, roughly), and never Moorebank Sports Club
    since = (datetime.now(timezone(timedelta(hours=10))) - timedelta(days=1)).strftime('%Y-%m-%d')
    data['gigs'] = {i: g for i, g in data['gigs'].items()
                    if str(g.get('date', '')) >= since and not re.search(r'moorebank|sporties', i + ' ' + str(g.get('club', '')) + ' ' + str(g.get('venue', '')), re.I)}
    # safety: never replace the site's data with a broken or empty export
    if len(data['clubs']) < 10 or not data['gigs']:
        sys.exit('Export looks incomplete (%d clubs, %d gigs) - shared.json left unchanged' % (len(data['clubs']), len(data['gigs'])))
    # bands seen in the gigs, when no full band list was exported
    for g in data['gigs'].values():
        k = key(g.get('act'))
        if not k or 'line-up TBC' in g.get('act', ''):
            continue
        b = data['bands'].setdefault(k, {'act': g['act'], 'kind': g.get('kind', ''), 'clubs': [], 'weeksListed': [], 'timesListed': 0})
        if g.get('club') and g['club'] not in b.get('clubs', []):
            b.setdefault('clubs', []).append(g['club'])
        if g.get('weekOf') and g['weekOf'] not in b.get('weeksListed', []):
            b.setdefault('weeksListed', []).append(g['weekOf'])
            b['timesListed'] = b.get('timesListed', 0) + 1
        b['lastListed'] = max(b.get('lastListed', ''), g.get('date', ''))
    # band photos live in the repo (photos/<key>.jpg); keep the list already in shared.json
    old = {}
    if os.path.exists(dst):
        old = json.load(open(dst, encoding='utf-8')).get('photos') or {}
    data.update({'photos': old, 'requests': {}})
    os.makedirs(os.path.dirname(dst) or '.', exist_ok=True)
    json.dump(data, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print({k: len(v) for k, v in data.items()})

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
