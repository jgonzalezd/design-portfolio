"""Build design.jgonzalez.dev into dist/: English at the root, Spanish under es/.

Run with any Python 3.9+ that has jinja2:  python3 build.py
"""
import json
import shutil
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined

import content as C

ROOT = Path(__file__).parent
DIST = ROOT / "dist"
BASE_URL = "https://design.jgonzalez.dev/"
DOMAIN = "design.jgonzalez.dev"

CUBE = ('<svg class="cube" viewBox="0 0 100 100" aria-hidden="true" focusable="false">'
        '<path class="hid" d="M54.5 55.9V9.9M54.5 55.9L13.5 70.9M54.5 55.9L86.5 75.1"/>'
        '<path class="ft" d="M13.5 24.9 54.5 9.9 86.5 29.1 45.5 44.2Z"/>'
        '<path class="fl" d="M13.5 24.9 45.5 44.2 45.5 90.1 13.5 70.9Z"/>'
        '<path class="fr" d="M45.5 44.2 86.5 29.1 86.5 75.1 45.5 90.1Z"/></svg>')
ARROW = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 8 8 2M3.5 2H8v4.5"/></svg>'
SEAT_POS = [(-20, -200), (240, 0), (-20, 200)]  # px from the cube's centre, scaled by --k
SEL = {"en": "Selected, press Ctrl+C or Cmd+C", "es": "Seleccionado: presiona Ctrl+C o Cmd+C"}
GROUP_OF = {"paid": lambda r: "paid candidate" in r, "held": lambda r: r.startswith("Held"),
            "dropped": lambda r: r.startswith(("Dropped", "Merged"))}


def group(route):
    for key, test in GROUP_OF.items():
        if test(route):
            return key
    return "free"


def chart_groups(section, lang):
    rows = json.loads((ROOT / "data/niches.json").read_text())
    text = json.loads((ROOT / "data/niches_text.json").read_text())
    labels = dict(section["groups"])
    out = []
    for key, label in section["groups"]:
        members = []
        for r in rows:
            if group(r["route"]) != key:
                continue
            t = text[r["id"]][lang]
            detail = {"id": r["id"], "group": label, "noise": t["noise"], "situation": t["situation"],
                      "person": t["person"], "reason": t["reason"]}
            members.append({"id": r["id"], "noise": t["noise"], "json": json.dumps(detail, ensure_ascii=False),
                            "scores": {k: r[k] for k, _, _ in section["cols"]}})
        out.append({"key": key, "label": labels[key], "rows": members})
    counts = {g["key"]: len(g["rows"]) for g in out}
    assert counts == {"paid": 6, "free": 10, "held": 4, "dropped": 17}, counts
    return out


def main():
    env = Environment(loader=FileSystemLoader(ROOT / "templates"), autoescape=True,
                      undefined=StrictUndefined, trim_blocks=False, lstrip_blocks=False)
    if DIST.exists():
        shutil.rmtree(DIST)
    (DIST / "es").mkdir(parents=True)
    shutil.copytree(ROOT / "assets", DIST / "assets")

    pages = [("index", None)] + [(slug, slug) for slug in C.CASES]
    for lang in ("en", "es"):
        prefix = "" if lang == "en" else "es/"
        root = "" if lang == "en" else "../"
        for name, slug in pages:
            fname = f"{name}.html"
            en_path = "" if name == "index" else fname
            es_path = "es/" + ("" if name == "index" else fname)
            ctx = dict(
                lang=lang, c=C.COMMON[lang], root=root, base_url=BASE_URL, email=C.EMAIL,
                cube=CUBE, arrow=ARROW, sel_text=SEL[lang], seat_pos=SEAT_POS,
                self_path=en_path if lang == "en" else es_path, en_path=en_path, es_path=es_path,
                other_href=(f"es/{fname}" if lang == "en" else f"../{fname}").replace("index.html", "") or "./",
                home="index.html" if name != "index" else "#top", is_case=bool(slug),
                navhref=(lambda h, n=name: h.replace("index.html", "") if n == "index" else h),
            )
            if ctx["other_href"] in ("es/", "../"):
                ctx["other_href"] = ctx["other_href"] + "index.html"
            if slug is None:
                ctx["page"] = C.INDEX[lang]
                html = env.get_template("index.j2").render(**ctx)
            else:
                page = C.CASE_CONTENT[slug][lang]
                nxt = C.CASES[(C.CASES.index(slug) + 1) % len(C.CASES)]
                ctx["page"] = page
                ctx["next"] = {"slug": nxt, "n": C.CASE_CONTENT[nxt][lang]["n"], "name": C.CASE_CONTENT[nxt][lang]["name"]}
                chart = [s for s in page["sections"] if s["type"] == "chart"]
                ctx["chart_groups"] = chart_groups(chart[0], lang) if chart else []
                html = env.get_template("case.j2").render(**ctx)
            (DIST / prefix / fname).write_text(html)

    (DIST / "CNAME").write_text(DOMAIN + "\n")
    (DIST / ".nojekyll").write_text("")
    (DIST / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {BASE_URL}sitemap.xml\n")
    urls = []
    for name, _ in pages:
        tail = "" if name == "index" else f"{name}.html"
        urls += [BASE_URL + tail, BASE_URL + "es/" + tail]
    (DIST / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{u}</loc></url>\n" for u in urls) + "</urlset>\n")
    print("built", sum(1 for _ in DIST.rglob("*.html")), "pages into", DIST)


if __name__ == "__main__":
    main()
