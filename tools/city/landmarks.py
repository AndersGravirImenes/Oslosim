# Builds Oslo City Hall (Rådhuset), the Royal Palace (Slottet) and MUNCH (Lambda) in data/homes.json.
# Run: python3 tools/city/landmarks.py
import json, math, random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HOMES_PATH = ROOT / "data" / "homes.json"
r = lambda v: round(v, 3)

class Builder:
    def __init__(self, tile, centroid, origin, angle_deg, palette, gone=(), low=0.0):
        self.t = tile
        self.c = [round(centroid[0], 2), round(centroid[1], 2)]
        self.o = [r(origin[0]), r(origin[1])]
        self.a = r(angle_deg)
        self.pal = list(palette.values())
        self.names = list(palette.keys())
        self.gone = [[round(x, 2), round(y, 2)] for x, y in gone]
        self.low = low
        self.parts = []

    def ci(self, name):
        return self.names.index(name)

    def box(self, col, u0, u1, v0, v1, z0, z1, m=23):
        u0, u1 = sorted((r(u0), r(u1)))
        v0, v1 = sorted((r(v0), r(v1)))
        z0, z1 = sorted((r(z0), r(z1)))
        self.parts.append([self.ci(col), m, u0, u1, v0, v1, z0, z1])

    def poly(self, col, pts, m=23):
        self.parts.append([self.ci(col), m, [[r(x), r(y), r(z)] for x, y, z in pts]])

    def quad(self, col, p0, p1, p2, p3, m=23):
        self.poly(col, [p0, p1, p2, p3], m)

    def tube(self, col, a, b, ra, rb, n=12, m=23, flute=0, sq=1):
        p = ['C', self.ci(col), m, [r(x) for x in a], [r(x) for x in b], r(ra), r(rb), n]
        if flute or sq != 1:
            p += [r(flute), r(sq)]
        self.parts.append(p)

    def solid(self, pts):
        self.parts.append(['S', [[r(u), r(v)] for u, v in pts]])

    def hip_roof(self, col, u0, u1, v0, v1, z0, z1, ridge_inset=10.0, m=21):
        ri = min(ridge_inset, (u1 - u0) * 0.45)
        vm = (v0 + v1) / 2.0
        ra, rb = u0 + ri, u1 - ri
        self.quad(col, (u0, v0, z0), (u1, v0, z0), (rb, vm, z1), (ra, vm, z1), m)
        self.quad(col, (u1, v1, z0), (u0, v1, z0), (ra, vm, z1), (rb, vm, z1), m)
        self.poly(col, [(u0, v1, z0), (u0, v0, z0), (ra, vm, z1)], m)
        self.poly(col, [(u1, v0, z0), (u1, v1, z0), (rb, vm, z1)], m)

    def out(self):
        d = {"t": self.t, "c": self.c, "o": self.o, "a": self.a, "low": self.low, "pal": self.pal, "parts": self.parts}
        if self.gone:
            d["gone"] = self.gone
        return d


def build_city_hall():
    # Seaside south front runs from (-957.9, 203.6) to (-902.8, 178.1): width 60.72 m, depth 50.0 m towards NNE.
    dx, dy = -902.8 - (-957.9), 178.1 - 203.6
    ang = math.degrees(math.atan2(dy, dx))
    pal = {
        "brick": "#7c3025", "brick2": "#68261d", "rib": "#8d3a2d", "gran": "#8b8780",
        "stone": "#bfb8ab", "copper": "#465d56", "roof": "#3b4046", "glass": "#1e2b36",
        "warm": "#ffd584", "dial": "#162a4a", "gold": "#eab949", "bell": "#8c7248", "water": "#2d5f7a"
    }
    gone = [
        (-881.0, 240.88), (-923.82, 260.8), (-906.67, 241.6), (-918.62, 216.18),
        (-877.17, 249.35), (-874.85, 254.35), (-883.95, 260.89), (-907.32, 271.65)
    ]
    B = Builder("6_8", (-919.8, 213.53), (-957.9, 203.6), ang, pal, gone=gone, low=2.5)
    random.seed(21)

    # Granite plinth & main Ceremonial Hall block overlooking Pipervika (u: 0..60.7, v: 0..50.0)
    W, D = 60.7, 50.0
    B.box("gran", -0.3, W + 0.3, -0.3, D + 0.3, 2.5, 6.4, 30)
    B.box("brick", 0.0, W, 0.0, 38.5, 6.4, 30.8, 44)
    B.box("roof", 0.4, W - 0.4, 0.4, 38.1, 30.8, 31.3, 30)
    B.box("copper", 8.5, W - 8.5, 7.5, 31.5, 31.3, 34.4, 21)
    # Central bridge block between the twin towers
    B.box("brick", 14.5, W - 14.5, 35.0, 48.5, 6.4, 40.5, 44)
    B.box("roof", 14.8, W - 14.8, 35.3, 48.2, 40.5, 41.0, 30)

    # Seaside ground arcade & monumental hall windows (south facade v = 0)
    for i in range(11):
        u = 5.4 + i * 4.99
        B.box("brick2", u - 1.55, u + 1.55, -0.15, 0.4, 3.6, 8.8, 44)
        B.quad("warm" if i in (2, 5, 8) else "glass", (u - 1.3, -0.18, 3.7), (u + 1.3, -0.18, 3.7), (u + 1.3, -0.18, 8.5), (u - 1.3, -0.18, 8.5), 40 if i in (2, 5, 8) else 24)
        # Tall ceremonial hall windows above
        lit = i in (3, 4, 5, 6, 7)
        B.quad("warm" if lit else "glass", (u - 1.35, -0.12, 11.2), (u + 1.35, -0.12, 11.2), (u + 1.35, -0.12, 23.8), (u - 1.35, -0.12, 11.2 + 12.6), 40 if lit else 24)
        B.box("stone", u - 1.5, u + 1.5, -0.22, 0.1, 10.85, 11.2, 30)
        for row_z in (25.6, 28.0):
            wlit = random.random() < 0.28
            B.quad("warm" if wlit else "glass", (u - 1.05, -0.12, row_z), (u + 1.05, -0.12, row_z), (u + 1.05, -0.12, row_z + 1.6), (u - 1.05, -0.12, row_z + 1.6), 40 if wlit else 24)

    # Side facade windows (west u=0 and east u=W)
    for side, u_face, n_dir in ((0, -0.12, -1), (1, W + 0.12, 1)):
        for j in range(7):
            v = 4.5 + j * 4.8
            for z in (10.5, 15.0, 19.5, 24.0, 27.6):
                lit = random.random() < 0.24
                pts = [(u_face, v - 1.0, z), (u_face, v + 1.0, z), (u_face, v + 1.0, z + 2.3), (u_face, v - 1.0, z + 2.3)]
                B.poly("warm" if lit else "glass", pts if side else pts[::-1], 40 if lit else 24)

    # Twin Towers: West Tower (u: 0..16.2, v: 36.5..68.8, top 69.5) and East Tower (u: 44.5..60.7, v: 36.5..68.8, top 72.5)
    for east, u0, u1, ztop in ((False, 0.0, 16.2, 69.5), (True, 44.5, 60.7, 72.5)):
        v0, v1 = 36.5, 68.8
        B.box("gran", u0 - 0.2, u1 + 0.2, v0 - 0.2, v1 + 0.2, 3.5, 8.0, 30)
        B.box("brick", u0, u1, v0, v1, 8.0, ztop, 44)
        B.box("roof", u0 + 0.3, u1 - 0.3, v0 + 0.3, v1 - 0.3, ztop, ztop + 0.45, 30)
        B.solid([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
        # Vertical monumental brick ribs on south & north faces
        for k in range(7):
            ur = u0 + 1.5 + k * ((u1 - u0 - 3.0) / 6.0)
            B.box("rib", ur - 0.28, ur + 0.28, v0 - 0.24, v1 + 0.24, 9.0, ztop - 1.2, 44)
            if k < 6:
                uw = ur + (u1 - u0 - 3.0) / 12.0
                for fl in range(13):
                    zf = 11.0 + fl * 4.1
                    if east and zf > 51.5 and fl >= 10:
                        continue
                    for vf, rev in ((v0 - 0.08, False), (v1 + 0.08, True)):
                        if not rev and zf < 32.0:
                            continue
                        lit = random.random() < 0.22
                        q = [(uw - 0.55, vf, zf), (uw + 0.55, vf, zf), (uw + 0.55, vf, zf + 2.2), (uw - 0.55, vf, zf + 2.2)]
                        B.poly("warm" if lit else "glass", q if not rev else q[::-1], 40 if lit else 24)
        # Ribs along outer/inner flanks of towers
        for k in range(10):
            vr = v0 + 2.0 + k * ((v1 - v0 - 4.0) / 9.0)
            B.box("rib", u0 - 0.22, u1 + 0.22, vr - 0.28, vr + 0.28, 9.0, ztop - 1.2, 44)

    # Iconic Oslo City Hall Clock on the south (seaside) face of the East Tower (u center 52.6, v = 36.22, z center 58.5)
    cu, cv, cz, rad = 52.6, 36.20, 58.5, 4.3
    nseg = 24
    for i in range(nseg):
        a0, a1 = 2 * math.pi * i / nseg, 2 * math.pi * (i + 1) / nseg
        B.poly("gold", [(cu, cv - 0.04, cz), (cu + math.cos(a0) * (rad + 0.42), cv - 0.04, cz + math.sin(a0) * (rad + 0.42)), (cu + math.cos(a1) * (rad + 0.42), cv - 0.04, cz + math.sin(a1) * (rad + 0.42))], 41)
        B.poly("dial", [(cu, cv - 0.10, cz), (cu + math.cos(a0) * rad, cv - 0.10, cz + math.sin(a0) * rad), (cu + math.cos(a1) * rad, cv - 0.10, cz + math.sin(a1) * rad)], 23)
    for h in range(12):
        ah = 2 * math.pi * h / 12.0
        ca, sa = math.cos(ah), math.sin(ah)
        B.tube("gold", (cu + ca * (rad * 0.76), cv - 0.15, cz + sa * (rad * 0.76)), (cu + ca * (rad * 0.94), cv - 0.15, cz + sa * (rad * 0.94)), 0.16, 0.16, 6, 41)
    # Golden hands (pointing to 10:10)
    for ang_deg, length, w in ((145, rad * 0.56, 0.22), (35, rad * 0.82, 0.16)):
        ar = math.radians(ang_deg)
        B.tube("gold", (cu, cv - 0.19, cz), (cu + math.cos(ar) * length, cv - 0.19, cz + math.sin(ar) * length), w, w * 0.5, 6, 41)

    # Open carillon belfry crowning the East Tower
    for pu in (46.5, 50.5, 54.7, 58.7):
        B.box("stone", pu - 0.35, pu + 0.35, 37.3, 38.1, 72.5, 76.4, 30)
    B.box("stone", 46.1, 59.1, 37.2, 38.2, 76.4, 76.9, 30)
    for bu, br in ((48.5, 0.75), (52.6, 1.05), (56.7, 0.75)):
        B.tube("bell", (bu, 37.7, 76.3), (bu, 37.7, 74.5), 0.28, br, 10, 31)

    # North entrance courtyard colonnades framing Fridtjof Nansens plass (v: 50..82)
    for u0, u1 in ((15.4, 18.2), (42.5, 45.3)):
        B.box("brick", u0, u1, 48.5, 81.5, 11.2, 14.6, 44)
        B.box("copper", u0 - 0.15, u1 + 0.15, 48.3, 81.7, 14.6, 15.0, 21)
        for k in range(8):
            vp = 50.5 + k * 4.3
            B.box("gran", u0 + 0.25, u1 - 0.25, vp - 0.45, vp + 0.45, 5.0, 11.2, 30)
    # Courtyard Swan Fountain basin
    B.tube("gran", (30.35, 64.0, 5.8), (30.35, 64.0, 7.1), 4.2, 4.4, 16, 30)
    B.tube("water", (30.35, 64.0, 7.1), (30.35, 64.0, 7.16), 3.8, 3.8, 16, 42)
    B.tube("copper", (30.35, 64.0, 7.1), (30.35, 64.0, 9.4), 0.55, 0.18, 10, 21)
    return B.out()


def build_royal_palace():
    # Front runs from (-1269.8, 741.7) to (-1219.6, 828.7): width 100.45 m, facing ESE down Karl Johans gate (v <= 0 is front!).
    dx, dy = -1219.6 - (-1269.8), 828.7 - 741.7
    ang = math.degrees(math.atan2(dy, dx))
    pal = {
        "wall": "#e6d5a8", "base": "#d8ceb8", "white": "#f3efe2", "trim": "#dfd5be",
        "roof": "#465653", "glass": "#1e2a34", "warm": "#ffe09a", "gold": "#e6b840",
        "red": "#ba1c2c", "blue": "#182c5e", "gran": "#8f8a82"
    }
    gone = [(-1247.0, 786.47), (-1305.7, 771.08), (-1261.81, 795.04), (-1262.87, 845.1)]
    B = Builder("5_8", (-1266.81, 797.97), (-1269.8, 741.7), ang, pal, gone=gone, low=33.5)
    random.seed(1849)

    W, D = 100.4, 25.3
    Z0, Z1, ZTOP = 33.8, 41.2, 57.4
    # Rusticated ground floor & main neoclassical corps de logis (u: 0..100.4, v: 0..25.3)
    B.box("gran", -0.35, W + 0.35, -0.35, D + 0.35, Z0, 35.8, 30)
    B.box("base", 0.0, W, 0.0, D, 35.8, Z1, 23)
    B.box("white", -0.2, W + 0.2, -0.2, D + 0.2, Z1, Z1 + 0.45, 30)
    B.box("wall", 0.0, W, 0.0, D, Z1 + 0.45, ZTOP - 1.1, 23)
    B.box("white", -0.45, W + 0.45, -0.45, D + 0.45, ZTOP - 1.1, ZTOP, 30)
    B.hip_roof("roof", -0.3, W + 0.3, -0.3, D + 0.3, ZTOP, 61.6, ridge_inset=11.5, m=21)
    B.solid([(0, 0), (W, 0), (W, D), (0, D)])

    # Two rear garden wings extending towards Slottsparken (v: 25.3..66.5, width 15.2 m)
    for u0, u1 in ((0.0, 15.2), (W - 15.2, W)):
        B.box("gran", u0 - 0.25, u1 + 0.25, D, 66.5, Z0, 35.8, 30)
        B.box("base", u0, u1, D, 66.3, 35.8, Z1, 23)
        B.box("wall", u0, u1, D, 66.3, Z1, 50.4, 23)
        B.box("white", u0 - 0.3, u1 + 0.3, D - 0.2, 66.6, 50.4, 51.1, 30)
        B.hip_roof("roof", u0 - 0.2, u1 + 0.2, D, 66.4, 51.1, 54.0, ridge_inset=6.0, m=21)
        B.solid([(u0, D), (u1, D), (u1, 66.3), (u0, 66.3)])
        for k in range(8):
            vw = D + 4.2 + k * 7.2
            for zf, h in ((36.7, 3.0), (42.4, 3.4), (46.8, 2.6)):
                for uf, rev in ((u0 - 0.08, True), (u1 + 0.08, False)):
                    lit = random.random() < 0.22
                    q = [(uf, vw - 0.85, zf), (uf, vw + 0.85, zf), (uf, vw + 0.85, zf + h), (uf, vw - 0.85, zf + h)]
                    B.poly("warm" if lit else "glass", q if not rev else q[::-1], 40 if lit else 24)

    # Front & garden windows and white classical pilasters along the 100.4 m corps de logis
    nbays = 23
    for i in range(nbays):
        u = 3.8 + i * ((W - 7.6) / (nbays - 1))
        in_portico = 37.5 < u < 62.9
        # Pilasters between central bays
        if i % 2 == 0:
            B.box("white", u - 2.15, u - 1.55, -0.18, D + 0.18, Z1 + 0.45, ZTOP - 1.1, 30)
        for front in (True, False):
            vf = -0.09 if front else D + 0.09
            for zf, wh in ((36.6, 3.1), (42.5, 4.3), (48.4, 3.6), (53.1, 2.4)):
                if front and in_portico and zf < 41.0 and i == 11:
                    # Grand central palace portal
                    B.quad("warm", (u - 1.4, vf, 35.9), (u + 1.4, vf, 35.9), (u + 1.4, vf, 40.4), (u - 1.4, vf, 40.4), 40)
                    continue
                lit = random.random() < (0.34 if zf == 42.5 else 0.18)
                q = [(u - 0.92, vf, zf), (u + 0.92, vf, zf), (u + 0.92, vf, zf + wh), (u - 0.92, vf, zf + wh)]
                B.poly("warm" if lit else "glass", q if front else q[::-1], 40 if lit else 24)
                if zf == 42.5:
                    B.box("white", u - 1.18, u + 1.18, vf - 0.14 if front else D, vf if front else D + 0.14, zf + wh, zf + wh + 0.35, 30)

    # Monumental Hexastyle Classical Portico projecting towards Karl Johans gate (u: 37.5..62.9, v: -11.2..0)
    pu0, pu1, pv = 37.5, 62.9, -11.2
    B.box("gran", pu0 - 0.4, pu1 + 0.4, pv - 0.4, 0.2, Z0, 35.85, 30)
    # 6 monumental fluted white columns along the front colonnade + 2 side return columns
    col_us = [pu0 + 1.5 + i * ((pu1 - pu0 - 3.0) / 5.0) for i in range(6)]
    for cu in col_us:
        B.box("white", cu - 1.05, cu + 1.05, pv + 0.15, pv + 2.25, 35.85, 36.6, 30)
        B.tube("white", (cu, pv + 1.2, 36.6), (cu, pv + 1.2, 53.8), 0.86, 0.74, 16, 30, flute=0.06)
        B.box("white", cu - 1.02, cu + 1.02, pv + 0.18, pv + 2.22, 53.8, 54.45, 30)
    for cu in (col_us[0], col_us[-1]):
        B.tube("white", (cu, pv + 6.0, 36.6), (cu, pv + 6.0, 53.8), 0.84, 0.72, 16, 30, flute=0.06)
    # Entablature & classical triangular pediment facing Karl Johans gate
    B.box("white", pu0 - 0.3, pu1 + 0.3, pv - 0.1, 0.4, 54.45, 56.6, 30)
    pm, ppeak = (pu0 + pu1) / 2.0, 61.1
    B.poly("wall", [(pu0 + 0.4, pv - 0.05, 56.6), (pu1 - 0.4, pv - 0.05, 56.6), (pm, pv - 0.05, ppeak - 0.35)], 23)
    B.poly("white", [(pu0 - 0.5, pv - 0.25, 56.5), (pm, pv - 0.25, ppeak + 0.2), (pm, pv - 0.25, ppeak - 0.25), (pu0 + 0.3, pv - 0.25, 56.5)], 30)
    B.poly("white", [(pm, pv - 0.25, ppeak + 0.2), (pu1 + 0.5, pv - 0.25, 56.5), (pu1 - 0.3, pv - 0.25, 56.5), (pm, pv - 0.25, ppeak - 0.25)], 30)
    B.quad("roof", (pu0 - 0.3, pv - 0.1, 56.6), (pm, pv - 0.1, ppeak + 0.1), (pm, 2.0, ppeak + 0.1), (pu0 - 0.3, 2.0, 56.6), 21)
    B.quad("roof", (pm, pv - 0.1, ppeak + 0.1), (pu1 + 0.3, pv - 0.1, 56.6), (pu1 + 0.3, 2.0, 56.6), (pm, 2.0, ppeak + 0.1), 21)

    # Rooftop belvedere pavilion & Norwegian Royal Standard on central flagpole
    B.box("white", pm - 5.5, pm + 5.5, 9.0, 16.3, 60.5, 62.6, 30)
    B.tube("white", (pm, 12.6, 62.6), (pm, 12.6, 73.5), 0.14, 0.07, 8, 31)
    B.tube("gold", (pm, 12.6, 73.5), (pm, 12.6, 73.9), 0.22, 0.02, 8, 41)
    B.box("red", pm, pm + 3.6, 12.54, 12.66, 71.1, 73.3, 23)
    B.box("gold", pm + 1.1, pm + 2.0, 12.51, 12.69, 71.6, 72.8, 41)

    # Two Royal Guard sentry boxes flanking Slottsplassen entrance
    for su in (28.0, 72.4):
        B.box("blue", su - 0.75, su + 0.75, -6.4, -4.9, 34.6, 37.2, 23)
        B.hip_roof("red", su - 0.9, su + 0.9, -6.55, -4.75, 37.2, 38.0, ridge_inset=0.85, m=23)
    return B.out()


def build_munch_museum():
    # MUNCH (Lambda) at Paulsenkaia, tile 7_7. Tower base: (273.9,-516.6) -> (295.7,-526.9) [width 24.1 m]
    # and depth along (302.8-273.9, -457 - -516.6) = (28.9, 59.6) [depth 66.2 m].
    # Top 21 metres bow forward (-u direction, towards the Opera House and fjord!).
    dx, dy = 295.7 - 273.9, -526.9 - (-516.6)
    ang = math.degrees(math.atan2(dy, dx))
    pal = {
        "alu": "#b8c1ca", "alu2": "#9aa4af", "dark": "#27313b", "podium": "#9fa7ae",
        "glass": "#1e3040", "warm": "#ffd27d", "kranen": "#ff9e44", "roof": "#7e8790"
    }
    gone = [(290.99, -483.86), (294.75, -489.9), (292.3, -488.7)]
    B = Builder("7_7", (299.13, -491.95), (273.9, -516.6), ang, pal, gone=gone, low=-1.5)
    random.seed(2021)

    W, D = 24.1, 66.2
    # Three-storey waterfront podium (u: -16.5..32.0, v: -3.0..71.0, z: -1.2..13.6)
    B.box("podium", -16.5, 31.5, -2.0, 69.5, -1.2, 13.4, 31)
    B.box("roof", -16.2, 31.2, -1.7, 69.2, 13.4, 13.8, 30)
    B.solid([(-16.5, -2.0), (31.5, -2.0), (31.5, 69.5), (-16.5, 69.5)])
    # Glazed lobby entrance ribbon facing the Opera House & harbour promenade
    for k in range(10):
        vp = 2.0 + k * 6.5
        B.quad("warm" if k % 2 == 0 else "glass", (-16.58, vp, 1.4), (-16.58, vp + 4.8, 1.4), (-16.58, vp + 4.8, 7.6), (-16.58, vp, 7.6), 40 if k % 2 == 0 else 24)

    # Vertical tower shaft + iconic 20° forward-leaning Lambda crown (13 tiers from z=13.4 to z=60.8)
    tiers = 13
    z_start, z_bend, z_top = 13.4, 40.2, 60.8
    lean = -8.2  # metres bowing West-Southwest towards Operaen
    prof = []
    for i in range(tiers + 1):
        z = z_start + (z_top - z_start) * i / tiers
        shift = 0.0 if z <= z_bend else lean * ((z - z_bend) / (z_top - z_bend))
        prof.append((z, shift, W + shift * 0.92))

    for i in range(tiers):
        z0, u0a, u1a = prof[i]
        z1, u0b, u1b = prof[i + 1]
        zm = z0 + (z1 - z0) * 0.62
        u0m = u0a + (u0b - u0a) * 0.62
        u1m = u1a + (u1b - u1a) * 0.62
        top_bar = i == tiers - 1
        col_main = "alu" if i % 2 == 0 else "alu2"
        # Solid/perforated aluminium lower band of tier
        for p0, p1, p2, p3 in (
            ((u0a, 0, z0), (u1a, 0, z0), (u1m, 0, zm), (u0m, 0, zm)),
            ((u1a, 0, z0), (u1a, D, z0), (u1m, D, zm), (u1m, 0, zm)),
            ((u1a, D, z0), (u0a, D, z0), (u0m, D, zm), (u1m, D, zm)),
            ((u0a, D, z0), (u0a, 0, z0), (u0m, 0, zm), (u0m, D, zm)),
        ):
            B.quad(col_main, p0, p1, p2, p3, 31)
        # Glazed / glowing horizontal ribbon in upper 38% of each tier (with Kranen skybar at the top!)
        gcol = "kranen" if top_bar else ("warm" if i in (3, 6, 9, 11) else "glass")
        gmat = 40 if gcol != "glass" else 24
        for p0, p1, p2, p3 in (
            ((u0m, 0, zm), (u1m, 0, zm), (u1b, 0, z1), (u0b, 0, z1)),
            ((u1m, 0, zm), (u1m, D, zm), (u1b, D, z1), (u1b, 0, z1)),
            ((u1m, D, zm), (u0m, D, zm), (u0b, D, z1), (u1b, D, z1)),
            ((u0m, D, zm), (u0m, 0, zm), (u0b, 0, z1), (u0b, D, z1)),
        ):
            B.quad(gcol, p0, p1, p2, p3, gmat)
        # Underside soffit where the cantilever overhangs
        if u0b < u0a - 0.05:
            B.quad("alu2", (u0a, 0, z0), (u0a, D, z0), (u0b, D, z1), (u0b, 0, z1), 31)

    # Sloped top roof cap of Lambda
    _, u0t, u1t = prof[-1]
    B.quad("roof", (u0t, 0, z_top), (u1t, 0, z_top - 1.4), (u1t, D, z_top - 1.4), (u0t, D, z_top), 31)
    B.quad("alu", (u0t, 0, z_top - 0.5), (u1t, 0, z_top - 1.4), (u1t, 0, z_top - 0.5), (u0t, 0, z_top), 31)
    return B.out()


def main():
    homes = json.loads(HOMES_PATH.read_text())
    built = [build_city_hall(), build_royal_palace(), build_munch_museum()]
    targets = {tuple(h["c"]) for h in built}
    homes = [h for h in homes if tuple(h.get("c", ())) not in targets]
    homes.extend(built)
    HOMES_PATH.write_text(json.dumps(homes, separators=(",", ":")))
    print(f"Updated {HOMES_PATH.name}: {len(homes)} landmarks total ({', '.join(str(sum(len(x) for x in [h['parts']])) + ' parts' for h in built)})")

if __name__ == "__main__":
    main()
