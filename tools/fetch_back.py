"""Fetch what Mark did in the friends' app, for his old Claude app.

Usage: python3 -I tools/fetch_back.py <mirror_id> <out_dir>
Writes:
  <out_dir>/mirror.json   Mark's ratings and plans ({at, ratings:{id:{act,level,listen,dance,link}}, plans:{id:{...}}})
  <out_dir>/posters.json  club posters uploaded in the last 21 days: [{id, club, uploaded, file}]
  <out_dir>/posters/...   the poster files themselves (images or PDFs)
Reads only public Firestore documents (mirror/<id>, suggestions, uploads/<id>). Changes nothing.
"""
import base64, json, os, sys, time, urllib.request

BASE = 'https://firestore.googleapis.com/v1/projects/our-gig-guide/databases/(default)/documents/'
EXT = {'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'application/pdf': 'pdf'}

def get(path):
    with urllib.request.urlopen(BASE + path, timeout=60) as r:
        return json.load(r)

def val(v):
    if 'stringValue' in v: return v['stringValue']
    if 'integerValue' in v: return int(v['integerValue'])
    if 'doubleValue' in v: return v['doubleValue']
    if 'booleanValue' in v: return v['booleanValue']
    if 'nullValue' in v: return None
    if 'mapValue' in v: return {k: val(x) for k, x in v['mapValue'].get('fields', {}).items()}
    if 'arrayValue' in v: return [val(x) for x in v['arrayValue'].get('values', [])]
    return None

def fields(doc):
    return {k: val(x) for k, x in doc.get('fields', {}).items()}

def main(mid, out):
    os.makedirs(os.path.join(out, 'posters'), exist_ok=True)
    try:
        m = fields(get('mirror/' + mid))
    except Exception as e:
        m = {'error': str(e)}
    json.dump(m, open(os.path.join(out, 'mirror.json'), 'w'), ensure_ascii=False, indent=1)
    since = (time.time() - 21 * 86400) * 1000
    posters, token = {}, ''
    while True:
        j = get('suggestions?pageSize=300' + ('&pageToken=' + token if token else ''))
        for d in j.get('documents', []):
            f = fields(d)
            if f.get('col') != 'posters' or (f.get('at') or 0) < since:
                continue
            if f.get('deleted'):
                posters.pop(f.get('id'), None)
                continue
            posters[f.get('id')] = f.get('data') or {}
        token = j.get('nextPageToken')
        if not token:
            break
    rows = []
    for pid, p in sorted(posters.items()):
        aid = str(p.get('assetId') or '')
        if not aid.startswith('fb_'):
            continue
        try:
            meta = fields(get('uploads/' + aid[3:]))
            data = ''.join(fields(get('uploads/%s/c/%d' % (aid[3:], i)))['d'] for i in range(int(meta['n'])))
            fn = os.path.join(out, 'posters', pid + '.' + EXT.get(meta.get('type'), 'bin'))
            open(fn, 'wb').write(base64.b64decode(data))
            rows.append({'id': pid, 'club': p.get('club'), 'uploaded': p.get('uploaded'), 'file': fn})
        except Exception as e:
            rows.append({'id': pid, 'club': p.get('club'), 'uploaded': p.get('uploaded'), 'error': str(e)})
    json.dump(rows, open(os.path.join(out, 'posters.json'), 'w'), ensure_ascii=False, indent=1)
    print('mirror:', 'error' if 'error' in m else '%d ratings, %d plans (saved %s)' % (len(m.get('ratings') or {}), len(m.get('plans') or {}), m.get('at')))
    print('posters:', len(rows))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
