# Writes the list the apps use to fetch new game files from oslosim.no: python3 tools/files.py files.txt
# It is made when the page is published and when an app is built, and is not kept in git.
#   line 1: oslosim and the number of the oldest app that can run this game. Raise NEEDS, and SHELL in both apps, when the game needs something new from the app itself
#   line 2: the commits it is made from, newest first. An app takes a new version only if its own commit is among them, so it never loses what it already has
#   then: checksum, size and name of every file
import hashlib, os, re, subprocess, sys
NEEDS = 1
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
GAME = re.compile(r'^([\w-]+\.js|index\.html|privacy\.html|manifest\.webmanifest|THIRD_PARTY\.md|(data|fonts|icons)/\w[\w./-]*)$')
def names():
    for top in ('', 'data', 'fonts', 'icons'):
        for d, _, F in os.walk(os.path.join(ROOT, top)):
            for f in F:
                n = os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, '/')
                if GAME.match(n) and n != 'sw.js': yield n
            if not top: break
log = subprocess.run(['git', '-C', ROOT, 'log', '-2000', '--format=%H'], capture_output=True, text=True, check=True).stdout.split()
out = ['oslosim %d' % NEEDS, ' '.join(c[:12] for c in log)]
for n in sorted(names()):
    b = open(os.path.join(ROOT, n), 'rb').read(); out.append('%s %d %s' % (hashlib.sha256(b).hexdigest(), len(b), n))
open(sys.argv[1], 'w', encoding='utf8', newline='\n').write('\n'.join(out) + '\n')
