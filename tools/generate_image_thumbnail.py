import argparse
import json
from pathlib import Path

from PIL import Image, ImageSequence


ROOT = Path(__file__).resolve().parents[1]
MAX_SIZE = 720
JPEG_QUALITY = 76
PATTERNS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}


def thumb_path(source):
    source = source.resolve()
    try:
        relative = source.relative_to(ROOT).as_posix()
    except ValueError:
        return None
    if "/thumbs/" in relative or relative.startswith("assets/site/thumbs/"):
        return None
    if relative.startswith("assets/site/"):
        return ROOT / "assets" / "site" / "thumbs" / relative[len("assets/site/"):]
    if relative.startswith("admin/uploads/"):
        return ROOT / "admin" / "uploads" / "thumbs" / relative[len("admin/uploads/"):]
    if relative.startswith("outputs/site-assets/"):
        return ROOT / "outputs" / "site-assets" / "thumbs" / relative[len("outputs/site-assets/"):]
    return None


def create_thumb(source):
    out_path = thumb_path(source)
    if not out_path:
        return None
    out_path = Path(str(out_path) + ".jpg")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as image:
        frame = next(ImageSequence.Iterator(image)).convert("RGB")
        frame.thumbnail((MAX_SIZE, MAX_SIZE), Image.Resampling.LANCZOS)
        frame.save(out_path, "JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)
    return out_path


def iter_sources():
    roots = [
        ROOT / "assets" / "site",
        ROOT / "admin" / "uploads",
        ROOT / "outputs" / "site-assets" / "cases",
    ]
    for root in roots:
        if not root.exists():
            continue
        for path in root.rglob("*"):
            if path.is_file() and path.suffix.lower() in PATTERNS and "/thumbs/" not in path.as_posix():
                yield path


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", default="")
    parser.add_argument("--all", action="store_true")
    args = parser.parse_args()

    sources = []
    if args.source:
        sources = [Path(args.source)]
    elif args.all:
        sources = list(iter_sources())
    else:
        parser.error("use --source PATH or --all")

    created = []
    failed = []
    skipped = 0
    for source in sources:
        try:
            if not source.exists() or source.suffix.lower() not in PATTERNS:
                skipped += 1
                continue
            out_path = create_thumb(source)
            if out_path:
                created.append(out_path.relative_to(ROOT).as_posix())
            else:
                skipped += 1
        except Exception as exc:
            failed.append({"source": str(source), "error": str(exc)})

    print(json.dumps({
        "created": len(created),
        "skipped": skipped,
        "failed": len(failed),
        "files": created[:20],
    }, ensure_ascii=False, indent=2))
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
