# Lists the app's files with their fingerprints. The APK compares this list with its own files and fetches only what changed.
import hashlib, json, os, sys
S = sys.argv[1]; F = {}
for d, _, n in os.walk(S):
    for f in n:
        p = os.path.relpath(os.path.join(d, f), S).replace(os.sep, '/')
        if p.endswith(('.pdf', '.apk')) or p in ('CNAME', '.nojekyll', 'files.json', 'apk.json', 'LICENSE') or p.endswith('version.txt') or p.endswith('sw.js'): continue
        F[p] = hashlib.sha256(open(os.path.join(S, p), 'rb').read()).hexdigest()
o = {'v': open(os.path.join(S, 'version.txt')).read().strip(), 'files': dict(sorted(F.items()))}
if os.path.exists(os.path.join(S, 'apk.json')): o['apk'] = json.load(open(os.path.join(S, 'apk.json')))
json.dump(o, open(os.path.join(S, 'files.json'), 'w'), indent=1); print(len(F), 'files listed')
