"""Hoja de contacto de los modelos (sin abrir el juego). Uso: python3 tools/preview.py salida.png [id ...]"""
import json, sys, glob, os, math
import numpy as np
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "RP")
def rot(d):
    x, y, z = [math.radians(v) for v in d]
    X = np.array([[1,0,0],[0,math.cos(x),-math.sin(x)],[0,math.sin(x),math.cos(x)]]); Y = np.array([[math.cos(y),0,math.sin(y)],[0,1,0],[-math.sin(y),0,math.cos(y)]]); Z = np.array([[math.cos(z),-math.sin(z),0],[math.sin(z),math.cos(z),0],[0,0,1]])
    return Z @ Y @ X
def tile(i, N=230, solo=False):
    g = json.load(open(f"{R}/models/entity/{i}.geo.json"))["minecraft:geometry"][0]["bones"]; tex = np.array(Image.open(f"{R}/textures/entity/umbral/{i}.png").convert("RGBA")).astype(float)
    M = {}; quads = []
    for b in g:
        p = np.array(b["pivot"], float); A = np.eye(4); r = b.get("rotation")
        if r: Q = rot([-r[0], r[1], -r[2]]); A[:3,:3] = Q; A[:3,3] = p - Q @ p
        M[b["name"]] = (M[b["parent"]] if "parent" in b else np.eye(4)) @ A
        for c in b["cubes"]:
            o, s = np.array(c["origin"], float), np.array(c["size"], float); v = lambda x, y, z: (M[b["name"]] @ np.append(o + s * [x, y, z], 1))[:3]
            for f, P in dict(north=[(1,1,0),(0,1,0),(1,0,0)], south=[(0,1,1),(1,1,1),(0,0,1)], west=[(0,1,0),(0,1,1),(0,0,0)], east=[(1,1,1),(1,1,0),(1,0,1)], up=[(0,1,0),(1,1,0),(0,1,1)], down=[(0,0,1),(1,0,1),(0,0,0)]).items(): quads.append(([v(*q) for q in P], c["uv"][f]))
    V = rot([-22, 0, 0]) @ rot([0, 148, 0]); pts = np.array([V @ q for P, _ in quads for q in (*P, P[1] + P[2] - P[0])]); lo, hi = pts.min(0), pts.max(0); k = (N - 34) / max(hi[0]-lo[0], hi[1]-lo[1]); mid = (lo + hi) / 2
    img = np.zeros((N, N, 3)) + [58, 60, 74]; zb = np.full((N, N), -1e9)
    for P, uv in quads:
        a, b, c = [(V @ q - mid) * k for q in P]; e1, e2 = b - a, c - a; n = np.cross(e1, e2); L = np.linalg.norm(n)
        if L < 1e-6: continue
        n = n / L; sh = 0.62 + 0.38 * abs(n @ np.array([0.3, 0.8, 0.5])); D = e1[0]*e2[1] - e1[1]*e2[0]
        if abs(D) < 1e-6: continue
        q = np.array([a, b, c, b + c - a]); x0, x1 = int(max(0, q[:,0].min()+N/2)), int(min(N-1, q[:,0].max()+N/2+1)); y0, y1 = int(max(0, N/2-q[:,1].max()-8)), int(min(N-1, N/2-q[:,1].min()-6))
        X, Y = np.meshgrid(np.arange(x0, x1+1), np.arange(y0, y1+1)); dx, dy = X - N/2 - a[0], N/2 - 8 - Y - a[1]; u = (dx*e2[1] - dy*e2[0]) / D; w = (e1[0]*dy - e1[1]*dx) / D; z = a[2] + u*e1[2] + w*e2[2]
        ok = (u >= 0) & (u <= 1) & (w >= 0) & (w <= 1) & (z > zb[Y, X]); T = tex[np.clip((uv["uv"][1] + w*uv["uv_size"][1]), 0, 63).astype(int), np.clip((uv["uv"][0] + u*uv["uv_size"][0]), 0, 63).astype(int)]
        col = T[..., :3] * np.where(T[..., 3:] < 100, 1, sh * 1.35); img[Y[ok], X[ok]] = np.clip(col[ok], 0, 255); zb[Y[ok], X[ok]] = z[ok]
    if solo:
        A = np.dstack([255 * np.clip(img / 255, 0, 1) ** 0.62, np.where(zb > -1e8, 255, 0)]).astype("uint8"); im = Image.fromarray(A, "RGBA"); im = im.crop(im.getchannel("A").getbbox()); q = max(im.size); o = Image.new("RGBA", (q, q)); o.paste(im, ((q - im.width) // 2, (q - im.height) // 2)); return o.resize((64, 64), Image.LANCZOS)
    im = Image.fromarray(img.astype("uint8")); ImageDraw.Draw(im).text((6, 4), i, fill=(235, 220, 255)); return im
if sys.argv[1] == "--retratos":
    os.makedirs(f"{R}/textures/umbral/retratos", exist_ok=True)
    for f in glob.glob(f"{R}/models/entity/*.json"):
        if "bola_" in f: continue
        i = os.path.basename(f)[:-9]; tile(i, 128, True).save(f"{R}/textures/umbral/retratos/{i}.png")
    sys.exit()
ids = sys.argv[2:] or [os.path.basename(f)[:-9] for f in sorted(glob.glob(f"{R}/models/entity/*.json")) if "bola_" not in f]
C = min(10, len(ids)); W = Image.new("RGB", (C*230, math.ceil(len(ids)/C)*230)); [W.paste(tile(i), (n % C * 230, n // C * 230)) for n, i in enumerate(ids)]; W.save(sys.argv[1])
