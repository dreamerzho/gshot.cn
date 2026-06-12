from __future__ import annotations

import csv
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit, urlunsplit
from urllib.request import Request, urlopen


ROOT = Path(r"D:\projects\index\outputs\site-assets")
META = ROOT / "aliyun-export-metadata" / "data" / "media_urls.tsv"
OUT = ROOT / "aliyun-export-local"
LOG = OUT / "download_report.json"


def safe_name(value: str, fallback: str = "asset") -> str:
    value = re.sub(r"[^\w.\-]+", "_", value, flags=re.UNICODE).strip("._")
    return (value or fallback)[:90]


def encode_url(url: str) -> str:
    parts = urlsplit(url)
    return urlunsplit(
        (
            parts.scheme,
            parts.netloc,
            quote(parts.path),
            parts.query,
            parts.fragment,
        )
    )


def target_for(row: dict[str, str]) -> Path:
    url_path = urlsplit(row["url"]).path
    ext = Path(url_path).suffix or ".bin"
    title = safe_name(row.get("title", "asset"))
    filename = f"{row['table']}_{row['id']}_{row['field']}_{title}{ext}"
    return OUT / "media" / row["kind"] / filename


def download(row: dict[str, str], retries: int = 3) -> dict[str, str | int]:
    dest = target_for(row)
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 0:
        return {**row, "status": "skipped", "local": str(dest), "bytes": dest.stat().st_size}

    url = encode_url(row["url"])
    last_error = ""
    for attempt in range(1, retries + 1):
        tmp = dest.with_suffix(dest.suffix + ".part")
        try:
            req = Request(url, headers={"User-Agent": "Codex-JuXiang-AssetDownloader/1.0"})
            with urlopen(req, timeout=90) as response:
                with tmp.open("wb") as fh:
                    while True:
                        chunk = response.read(1024 * 1024)
                        if not chunk:
                            break
                        fh.write(chunk)
            tmp.replace(dest)
            return {**row, "status": "ok", "local": str(dest), "bytes": dest.stat().st_size}
        except (HTTPError, URLError, TimeoutError, OSError) as exc:
            last_error = f"{type(exc).__name__}: {exc}"
            try:
                tmp.unlink()
            except OSError:
                pass
            time.sleep(attempt * 2)
    return {**row, "status": "failed", "local": str(dest), "error": last_error}


def main() -> int:
    rows = list(csv.DictReader(META.open(encoding="utf-8"), delimiter="\t"))
    rows = [row for row in rows if row["kind"] in {"images", "videos"}]
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "data").mkdir(exist_ok=True)

    for item in (ROOT / "aliyun-export-metadata" / "data").glob("*"):
        if item.is_file():
            target = OUT / "data" / item.name
            if not target.exists():
                target.write_bytes(item.read_bytes())

    print(f"download items: {len(rows)}")
    results = []
    completed = 0
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = [pool.submit(download, row) for row in rows]
        for future in as_completed(futures):
            result = future.result()
            results.append(result)
            completed += 1
            status = result["status"]
            title = result.get("title", "")
            print(f"[{completed}/{len(rows)}] {status} {result['kind']} {result['table']}#{result['id']} {title}")
            if completed % 20 == 0:
                LOG.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")

    LOG.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    failed = [r for r in results if r["status"] == "failed"]
    total_bytes = sum(int(r.get("bytes", 0)) for r in results if r["status"] in {"ok", "skipped"})
    print(f"done: {len(results) - len(failed)}/{len(results)} files, {total_bytes / 1024 / 1024:.1f} MiB")
    if failed:
        print("failed:")
        for row in failed:
            print(f"- {row['kind']} {row['table']}#{row['id']} {row['url']} :: {row.get('error', '')}")
    return 0 if not failed else 2


if __name__ == "__main__":
    raise SystemExit(main())
