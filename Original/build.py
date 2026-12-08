#!/usr/bin/env python3
"""바다숲 대시보드: 원본 폴더 src/ 와 배포용 HTML 한 장 사이를 오간다.

HTML은 build.py 옆의 mockup/대시보드_재디자인시안.html(프로젝트 저장소의 dashboard/), 그게 없으면
build.py 옆의 index.html(과목 제출 저장소의 Original/)이다. 아래 명령은 어느 폴더에서 실행해도 된다.

  python3 build.py          합치기: src/ → HTML
  python3 build.py check    합친 결과가 지금 HTML과 같은지만 본다 (아무 파일도 안 바꿈)
  python3 build.py split    나누기: HTML을 직접 고쳤을 때 그 HTML → src/
  python3 build.py fonts    글꼴에 없는 글자가 생겼을 때 글꼴을 다시 줄이고 합친다 (uv 필요)

  --force   src/와 HTML이 둘 다 바뀌어 멈췄을 때 그래도 덮어쓴다 (덮이는 쪽은 .build-backup/에 남김)

fonts 말고는 파이썬 표준 라이브러리만 쓴다. 폴더 구조와 고치는 법은 src/README.md.
"""
import base64
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE / "src"
OUT = HERE / "mockup" / "대시보드_재디자인시안.html"
if not OUT.exists() and (HERE / "index.html").exists():
    OUT = HERE / "index.html"
CMD = "python3 " + os.path.relpath(Path(__file__).resolve())   # how to call this script from here, for the hints
SYNC = SRC / ".last-sync.sha256"   # sha256 of the page the last time src/ and it matched
BACKUP = HERE / ".build-backup"

TEMPLATE = "template.html"
STYLE = "style.css"
VENDOR = "vendor/rock-libs.js"
# the page's second <script>, cut where these lines start (each must appear exactly once, in this order)
JS_PARTS = [
    ("js/01-base.js", None),
    ("js/02-map.js", "/* ---------- Sea control + map"),
    ("js/03-years.js", "/* ---------- Year bar"),
    ("js/04-tank.js", "/* ---------- Reef rock"),
    ("js/05-panels.js", "/* ---------- Panel 1: SST"),
    ("js/06-report-plates.js", "/* ---------- Report plates"),
    ("js/07-main.js", "function render() {"),
]
# data constants (in js/01-base.js) and how each one is written into the page
JSON_FILES = {
    "DATA": ("data/data.json", {"separators": (",", ":"), "ensure_ascii": False}),
    "LAND": ("data/map-korea.json", {}),
    "DEPTH": ("data/map-depth.json", {}),
    "NEIGHBORS": ("data/map-neighbors.json", {}),
}
JSON_STYLE = dict(JSON_FILES.values())
FONT_NAMES = {"400": "Regular", "700": "Bold", "800": "ExtraBold"}
CHARS = "fonts/chars.txt"   # the characters the fonts were cut down to

INCLUDE = re.compile(r"^@@include (\S+)\n", re.M)
INLINE_JSON = re.compile(r'__inline_json__\("([^"]+)"\)')
FONT_URL = re.compile(r"url\((fonts/[\w.-]+\.woff2)\)")
FONT_FACE = re.compile(r"(@font-face \{[^}]*?font-weight: (\d+);[^}]*?url\()data:font/woff2;base64,([A-Za-z0-9+/=]+)(\))")


def read(rel):
    with open(SRC / rel, encoding="utf-8", newline="") as f:
        return f.read()


def write(rel, content):
    p = SRC / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    if isinstance(content, bytes):
        if not p.exists() or p.read_bytes() != content:
            p.write_bytes(content)
        return
    if not p.exists() or read(rel) != content:
        with open(p, "w", encoding="utf-8", newline="") as f:
            f.write(content)


def sha(b):
    return hashlib.sha256(b).hexdigest()


def synced():
    return SYNC.read_text().strip() if SYNC.exists() else None


def mark(page):
    SYNC.write_text(sha(page) + "\n")


def backup(path):
    BACKUP.mkdir(exist_ok=True)
    dst = BACKUP / f"{path.name}.{time.strftime('%Y%m%d-%H%M%S')}"
    (shutil.copytree if path.is_dir() else shutil.copy2)(path, dst)
    return dst


# ---------- 합치기 ----------
def dump_json(rel):
    if rel not in JSON_STYLE:
        sys.exit(f"__inline_json__(\"{rel}\"): build.py의 JSON_FILES에 없는 파일입니다")
    return json.dumps(json.loads(read(rel)), **JSON_STYLE[rel])


def assemble():
    def include(m):
        text = read(m.group(1))
        return text if text.endswith("\n") else text + "\n"
    page = INCLUDE.sub(include, read(TEMPLATE))
    page = FONT_URL.sub(lambda m: "url(data:font/woff2;base64," + base64.b64encode((SRC / m.group(1)).read_bytes()).decode() + ")", page)
    page = INLINE_JSON.sub(lambda m: dump_json(m.group(1)), page)   # last, so the data itself is never scanned
    return page.encode("utf-8")


# ---------- 나누기 ----------
def pretty(o, lvl=0):
    """JSON that reads and diffs line by line: rows of numbers and small records stay on one line."""
    flat = json.dumps(o, ensure_ascii=False, separators=(", ", ": "))
    pad, pad1 = "  " * lvl, "  " * (lvl + 1)
    if isinstance(o, list):
        if not o or (all(not isinstance(v, (list, dict)) for v in o)
                     and (len(flat) <= 100 or not any(isinstance(v, str) for v in o))):
            return flat
        return "[\n" + ",\n".join(pad1 + pretty(v, lvl + 1) for v in o) + "\n" + pad + "]"
    if isinstance(o, dict):
        if not o or (all(not isinstance(v, (list, dict)) for v in o.values()) and len(flat) <= 100):
            return flat
        return "{\n" + ",\n".join(f"{pad1}{json.dumps(k, ensure_ascii=False)}: {pretty(v, lvl + 1)}" for k, v in o.items()) + "\n" + pad + "}"
    return flat


def only(pattern, text, what, flags=re.S):
    found = list(re.finditer(pattern, text, flags))
    if len(found) != 1:
        sys.exit(f"나누기 실패: {what}이(가) {len(found)}번 나옵니다 (1번이어야 함)")
    return found[0]


def split_page(page):
    files = {}
    # style: fonts out to files, the CSS points at them
    st = only(r"<style>\n(.*?)</style>", page, "<style>")
    def font_out(m):
        weight, b64 = m.group(2), m.group(3)
        rel = f"fonts/BadasupSans-{FONT_NAMES[weight]}.woff2"
        data = base64.b64decode(b64)
        assert base64.b64encode(data).decode() == b64, "글꼴 base64 형식이 예상과 다릅니다"
        files[rel] = data
        return m.group(1) + rel + m.group(4)
    css = FONT_FACE.sub(font_out, st.group(1))
    if len([k for k in files if k.endswith(".woff2")]) != 3:
        sys.exit("나누기 실패: @font-face 글꼴 3개를 찾지 못했습니다")
    files[STYLE] = css

    scripts = list(re.finditer(r"<script>\n(.*?)</script>", page, re.S))
    if len(scripts) != 2:
        sys.exit(f"나누기 실패: <script>가 {len(scripts)}개입니다 (라이브러리 1 + 본 코드 1이어야 함)")
    files[VENDOR] = scripts[0].group(1)

    js = scripts[1].group(1)
    for name, (rel, style) in JSON_FILES.items():
        m = only(rf"^const {name} = (.*);$", js, f"const {name}", re.M)
        obj = json.loads(m.group(1))
        if json.dumps(obj, **style) != m.group(1):
            sys.exit(f"나누기 실패: {name} 자료 줄의 JSON 형식이 build.py의 JSON_FILES 설정과 다릅니다")
        files[rel] = pretty(obj) + "\n"
        js = js[:m.start()] + f'const {name} = __inline_json__("{rel}");' + js[m.end():]
    cuts = [0]
    for rel, anchor in JS_PARTS[1:]:
        at = [m.start() for m in re.finditer("^" + re.escape(anchor), js, re.M)]
        if len(at) != 1 or at[0] <= cuts[-1]:
            sys.exit(f"나누기 실패: JS 구역 머리 '{anchor}'가 {len(at)}번 나오거나 순서가 다릅니다 (build.py의 JS_PARTS를 고치세요)")
        cuts.append(at[0])
    cuts.append(len(js))
    for (rel, _), a, b in zip(JS_PARTS, cuts, cuts[1:]):
        files[rel] = js[a:b]

    # the template: the page with each piece replaced by an include line (from the end, so offsets hold)
    tpl = page
    tpl = tpl[:scripts[1].start(1)] + "".join(f"@@include {rel}\n" for rel, _ in JS_PARTS) + tpl[scripts[1].end(1):]
    tpl = tpl[:scripts[0].start(1)] + f"@@include {VENDOR}\n" + tpl[scripts[0].end(1):]
    tpl = tpl[:st.start(1)] + f"@@include {STYLE}\n" + tpl[st.end(1):]
    files[TEMPLATE] = tpl
    return files


# ---------- 글꼴 ----------
def used_chars():
    """every character the page can show, with where it first appears (comments included, to stay on the safe side)"""
    where = {}
    rels = [TEMPLATE, STYLE] + [rel for rel, _ in JS_PARTS] + [rel for rel, _ in JSON_FILES.values()]
    for rel in rels:
        text = read(rel) if not rel.endswith(".json") else json.dumps(json.loads(read(rel)), ensure_ascii=False)
        for n, line in enumerate(text.split("\n"), 1):
            for ch in line:
                if not ch.isspace() and ch not in where:
                    where[ch] = f"{rel}:{n}" if not rel.endswith(".json") else rel
    return where


def warn_missing_chars():
    if not (SRC / CHARS).exists():
        return
    have = set(read(CHARS))
    miss = {ch: at for ch, at in used_chars().items() if ch not in have}
    if miss:
        shown = ", ".join(f"'{ch}'({at})" for ch, at in list(miss.items())[:10])
        print(f"주의: 글꼴에 없는 글자 {len(miss)}개 — 화면에서 다른 글꼴로 보입니다: {shown}{' …' if len(miss) > 10 else ''}")
        print(f"      {CMD} fonts 로 글꼴을 다시 줄이세요")


SUBSET = r'''
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
fonts = Path(sys.argv[1]); chars = (fonts / "chars.txt").read_text(encoding="utf-8")
for w in ("Regular", "Bold", "ExtraBold"):
    # keep Pretendard's own timestamp, so the same characters always give the same bytes
    f = TTFont(fonts / "pretendard" / f"Pretendard-{w}.woff2", recalcTimestamp=False)
    opts = subset.Options(); opts.flavor = "woff2"; opts.layout_features = ["*"]; opts.name_IDs = ["*"]
    sub = subset.Subsetter(opts); sub.populate(text=chars); sub.subset(f)
    # Pretendard is a Reserved Font Name (OFL 1.1): a cut-down copy must not carry it
    for rec in f["name"].names:
        if rec.nameID in (1, 3, 4, 6, 16, 17):
            rec.string = rec.toUnicode().replace("Pretendard", "BadasupSans")
    out = fonts / f"BadasupSans-{w}.woff2"; f.flavor = "woff2"; f.save(out)
    print(" ", out.name, out.stat().st_size, "bytes")
'''


def cmd_fonts(force):
    have = read(CHARS)
    add = "".join(sorted(set(used_chars()) - set(have)))
    if add:
        write(CHARS, have + add)
        print(f"글꼴에 넣을 글자 {len(add)}개 추가: {add}", flush=True)
    if shutil.which("uv") is None:
        sys.exit("uv가 없습니다: brew install uv")
    env = {k: v for k, v in os.environ.items() if k not in ("UV_SYSTEM_PYTHON", "PYTHONPATH")}
    print("글꼴 다시 줄이는 중 (fonttools, brotli)", flush=True)
    subprocess.run(["uv", "run", "--quiet", "--no-project", "--with", "fonttools", "--with", "brotli",
                    "python", "-c", SUBSET, str(SRC / "fonts")], check=True, env=env, cwd=SRC / "fonts")
    return cmd_build(force)


# ---------- 명령 ----------
def cmd_build(force):
    new = assemble()
    cur = OUT.read_bytes() if OUT.exists() else None
    if cur == new:
        mark(new)
        print("HTML이 이미 src/와 같습니다 (바꾼 것 없음)")
    else:
        if cur is not None and sha(cur) != synced():
            if not force:
                print("멈춤: HTML이 src/와 마지막으로 맞춘 뒤 직접 고쳐졌습니다. 덮어쓰면 그 고친 내용이 사라집니다.")
                print(f"  src/는 안 고쳤다면:  {CMD} split   (HTML의 고친 내용을 src/로 가져옴)")
                print("  둘 다 고쳤다면 손으로 합치거나, src/ 쪽을 살리려면 --force (HTML은 .build-backup/에 남김)")
                return 1
            print("덮기 전 HTML 백업:", backup(OUT))
        OUT.write_bytes(new)
        mark(new)
        print(f"썼음: {OUT.relative_to(HERE.parent)} ({len(new):,} bytes, sha256 {sha(new)[:12]})")
    warn_missing_chars()
    return 0


def cmd_check(force):
    new, cur = assemble(), OUT.read_bytes()
    if new == cur:
        print(f"같음: src/를 합치면 지금 HTML과 똑같습니다 (sha256 {sha(cur)[:12]})")
        warn_missing_chars()
        return 0
    a, b = new.decode("utf-8").split("\n"), cur.decode("utf-8").split("\n")
    line = next((i for i, (x, y) in enumerate(zip(a, b), 1) if x != y), min(len(a), len(b)) + 1)
    print(f"다름: 처음 다른 곳은 HTML {line}째 줄")
    print("  HTML이 마지막으로 맞춘 뒤 바뀜:", "예" if sha(cur) != synced() else "아니오")
    print("  src/가 마지막으로 맞춘 뒤 바뀜:", "예" if sha(new) != synced() else "아니오")
    return 1


def cmd_split(force):
    cur = OUT.read_bytes()
    if (SRC / TEMPLATE).exists():
        now = assemble()
        if now == cur:
            mark(cur)
            print("src/가 이미 HTML과 같습니다 (바꾼 것 없음)")
            return 0
        if sha(now) != synced():
            if not force:
                print("멈춤: src/도 HTML과 마지막으로 맞춘 뒤 고쳐졌습니다. 나누면 src/에서 고친 내용이 사라집니다.")
                print(f"  {CMD} check 로 어디가 다른지 보고 손으로 합치거나,")
                print("  HTML 쪽을 살리려면 --force (src/는 .build-backup/에 남김)")
                return 1
            print("덮기 전 src/ 백업:", backup(SRC))
    files = split_page(cur.decode("utf-8"))
    for rel, content in files.items():
        write(rel, content)
    if assemble() != cur:
        sys.exit("나누기 실패: 나눈 것을 다시 합쳤더니 HTML과 다릅니다. build.py를 확인하세요 (HTML은 그대로입니다)")
    mark(cur)
    print(f"나눔: {OUT.relative_to(HERE.parent)} → {SRC.relative_to(HERE.parent)}/ ({len(files)}개 파일), 다시 합치면 똑같음을 확인")
    warn_missing_chars()
    return 0


if __name__ == "__main__":
    args = sys.argv[1:]
    force = "--force" in args
    args = [a for a in args if a != "--force"]
    cmds = {"build": cmd_build, "check": cmd_check, "split": cmd_split, "fonts": cmd_fonts}
    if len(args) > 1 or (args and args[0] not in cmds):
        sys.exit(__doc__)
    sys.exit(cmds[args[0] if args else "build"](force))
