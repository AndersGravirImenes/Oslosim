# Draws the app icons in icons/ and for the apps in ios/ and android/: python3 tools/icons/icon.py (needs Pillow)
# The fjord, the land and streets seen from above, with the arrow that shows the player on the map in the game
import os
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(__file__), '../../icons/'); N = 2048
def icon(k):  # k: how large the arrow is. Phones may cut a maskable icon to a circle, 40 % from the middle
    im = Image.new('RGB', (N, N), '#7fa65a'); d = ImageDraw.Draw(im); P = lambda q: [(x * N, y * N) for x, y in q]
    def street(q, w, c='#f4f1ea'):
        q = P(q); d.line(q, fill=c, width=int(w * N), joint='curve')
        for x, y in q: d.ellipse([x - w * N / 2, y - w * N / 2, x + w * N / 2, y + w * N / 2], fill=c)
    shore = [(-.1, .70), (.20, .66), (.36, .76), (.52, .70), (.66, .80), (.84, .76), (1.1, .86)]
    d.polygon(P(shore + [(1.1, 1.1), (-.1, 1.1)]), fill='#2f7f9e'); street(shore, .035, '#d8cdb4')
    for q in ([(-.1, .30), (.40, .20), (1.1, .34)], [(.16, -.1), (.24, .62)], [(.80, -.1), (.74, .74)], [(-.1, .52), (.5, .50), (1.1, .60)]): street(q, .05)
    street([(-.1, .06), (.45, .42), (1.1, .12)], .075, '#ffd23c')
    A = lambda s, dx=0, dy=0: P([(.5 + dx + x * k * s, .5 + dy + y * k * s) for x, y in [(0, -.40), (.30, .34), (0, .19), (-.30, .34)]])
    d.polygon(A(1.0, .012, .03), fill='#3c5a35'); d.line(A(1) + A(1)[:2], fill='#ffffff', width=int(.075 * k * N), joint='curve'); d.polygon(A(1), fill='#e03a2a')
    return im
os.makedirs(OUT, exist_ok=True); a = icon(.86); b = icon(.66)
for n, i, s in (('192', a, 192), ('512', a, 512), ('apple', a, 180), ('mask', b, 512)): i.resize((s, s), Image.LANCZOS).save(OUT + n + '.png', optimize=True)
a.resize((1024, 1024), Image.LANCZOS).save(os.path.join(OUT, '../ios/OsloSim/Assets.xcassets/AppIcon.appiconset/icon.png'), optimize=True)
b.resize((432, 432), Image.LANCZOS).save(os.path.join(OUT, '../android/app/src/main/res/drawable-nodpi/icon_map.png'), optimize=True)
