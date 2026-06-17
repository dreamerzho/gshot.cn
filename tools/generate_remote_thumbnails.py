import hashlib
import json
import sqlite3
import sys
from io import BytesIO
from pathlib import Path
from urllib.request import Request, urlopen

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DB_PATH = ROOT / "admin" / "data" / "works.db"
OUT_DIR = ROOT / "assets" / "site" / "thumbs" / "remote"
MANIFEST_PATH = OUT_DIR / "manifest.json"
MAX_SIZE = 720
JPEG_QUALITY = 76


def normalize_url(value):
    value = (value or "").strip()
    if not value.startswith(("http://", "https://")):
        return ""
    return value


def collect_urls():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    urls = set()
    try:
        for row in conn.execute("SELECT thumb_url, poster_url, media_items FROM works WHERE enabled=1"):
            for field in ("thumb_url", "poster_url"):
                url = normalize_url(row[field])
                if url:
                    urls.add(url)
            raw = row["media_items"] or ""
            if raw:
                try:
                    for item in json.loads(raw):
                        if isinstance(item, dict) and item.get("type") == "image":
                            url = normalize_url(item.get("url"))
                            if url:
                                urls.add(url)
                except Exception:
                    pass
    finally:
        conn.close()
    return sorted(urls)


def thumb_name(url):
    digest = hashlib.sha1(url.encode("utf-8")).hexdigest()[:20]
    return f"{digest}.jpg"


def create_thumb(url, out_path):
    req = Request(url, headers={"User-Agent": "Mozilla/5.0 G-SHOT thumbnail generator"})
    with urlopen(req, timeout=20) as response:
        data = response.read(15 * 1024 * 1024)
    image = Image.open(BytesIO(data)).convert("RGB")
    image.thumbnail((MAX_SIZE, MAX_SIZE), Image.Resampling.LANCZOS)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    image.save(out_path, "JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    urls = collect_urls()
    manifest = {}
    created = 0
    reused = 0
    failed = []
    for url in urls:
        name = thumb_name(url)
        out_path = OUT_DIR / name
        if out_path.exists() and out_path.stat().st_size > 0:
            reused += 1
        else:
            try:
                create_thumb(url, out_path)
                created += 1
            except Exception as exc:
                failed.append({"url": url, "error": str(exc)})
                continue
        manifest[url] = f"/assets/site/thumbs/remote/{name}"
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({
        "urls": len(urls),
        "mapped": len(manifest),
        "created": created,
        "reused": reused,
        "failed": len(failed),
        "manifest": str(MANIFEST_PATH.relative_to(ROOT)).replace("\\", "/"),
    }, ensure_ascii=False, indent=2))
    if failed:
        (OUT_DIR / "failed.json").write_text(json.dumps(failed, ensure_ascii=False, indent=2), encoding="utf-8")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
