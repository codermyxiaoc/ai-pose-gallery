"""Mirror the six public PoseWear materials catalogs and build the offline gallery.

Requires Python 3.9+ and Pillow. Use --offline to verify the snapshots and all
image files without network access. Catalog revisions are pinned by filename.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
import time
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "posewear"
IMAGE_DIR = ROOT / "img" / "other-materials"
ORIGIN = "https://posewear.pages.dev/"
IMAGE_ORIGIN = "https://pwimg.0vo.pro/"
COLLECTIONS = {
    "expr": ("表情", "expressions.4d8c9281d0.json"),
    "hair": ("发型", "hair.ed804ff71c.json"),
    "scene": ("场景", "scenes.4cdb0b2a29.json"),
    "light": ("光影", "lights.13b0832a46.json"),
    "prop": ("道具", "props.d704387f9f.json"),
    "furn": ("家具", "furniture.b4c3296b80.json"),
}
FORMATS = {".webp": "WEBP", ".jpg": "JPEG", ".jpeg": "JPEG", ".png": "PNG"}


@dataclass(frozen=True)
class ImageFile:
    url: str
    path: Path


def read_url(url):
    request = Request(url, headers={"User-Agent": "Mozilla/5.0 (PoseWear local catalog sync)"})
    with urlopen(request, timeout=35) as response:
        return response.read()


def write_atomic(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=path.parent, suffix=".part", delete=False) as stream:
        temporary = Path(stream.name)
        try:
            stream.write(content)
        except BaseException:
            stream.close()
            temporary.unlink(missing_ok=True)
            raise
    try:
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def load_snapshot(filename, offline):
    path = DATA / filename
    digest = filename.split(".")[1]
    if path.exists():
        raw = path.read_bytes()
        if sha256(raw).hexdigest().startswith(digest):
            return json.loads(raw)
    if offline:
        raise ValueError(f"Missing or invalid catalog snapshot: {filename}")
    raw = read_url(urljoin(ORIGIN, "assets/" + filename))
    if not sha256(raw).hexdigest().startswith(digest):
        raise ValueError(f"Catalog checksum mismatch: {filename}")
    rows = json.loads(raw)
    write_atomic(path, raw)
    return rows


def image_file(kind, item_id, number, role, address):
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", item_id):
        raise ValueError(f"Invalid item ID: {item_id!r}")
    url = urljoin(IMAGE_ORIGIN, address)
    parts = urlsplit(url)
    suffix = Path(parts.path).suffix.lower()
    if parts.scheme != "https" or parts.hostname not in {"pwimg.0vo.pro", "charadb-2fi.pages.dev"} or suffix not in FORMATS:
        raise ValueError(f"Unexpected image address: {url}")
    return ImageFile(url, IMAGE_DIR / kind / f"{item_id}_{number}_{role}{suffix}")


def prepare(offline):
    entries = []
    files = {}
    ids = set()
    for kind, (label, filename) in COLLECTIONS.items():
        rows = load_snapshot(filename, offline)
        for row in rows:
            material_id = kind + ":" + row["id"]
            if material_id in ids:
                raise ValueError(f"Duplicate material ID: {material_id}")
            ids.add(material_id)
            views = []
            # Some hair/bangs/eye/accessory entries have t/i directly on the row.
            for index, source in enumerate(row.get("angles") or [row]):
                variant = {
                    "label": source["zh"] if source is not row else "默认",
                    "englishLabel": source["en"] if source is not row else "Default",
                    "sourceImage": urljoin(IMAGE_ORIGIN, source.get("i") or source.get("m") or source["o"]),
                }
                # The original is the working high-resolution image on the PoseWear
                # CDN. Hair is hosted by CharaDB and uses i instead of o.
                original_role = "o" if source.get("o") else "i"
                for role in ("t", original_role):
                    file = image_file(kind, row["id"], index, role, source[role])
                    if file.path in files:
                        raise ValueError(f"Duplicate output path: {file.path}")
                    files[file.path] = file
                    variant[role] = "/" + file.path.relative_to(ROOT).as_posix()
                views.append(variant)
            entries.append({
                "id": material_id, "type": kind, "category": label,
                "subcategory": row.get("emo") or row["cat"],
                "name": row["ti"], "englishName": row["en"],
                "prompt": row["zh"], "sourceUrl": urljoin(ORIGIN, "assets/" + filename),
                "angles": views,
            })
    return entries, list(files.values())


def check_image(source, suffix):
    with Image.open(source) as image:
        if image.format != FORMATS[suffix]:
            raise ValueError(f"Expected {FORMATS[suffix]}, received {image.format}")
        image.load()


def ensure_image(file, offline):
    if file.path.is_file():
        try:
            check_image(file.path, file.path.suffix)
            return False
        except (OSError, ValueError, SyntaxError):
            if offline:
                raise
    if offline:
        raise FileNotFoundError(file.path)
    for attempt in range(3):
        try:
            content = read_url(file.url)
            check_image(BytesIO(content), file.path.suffix)
            write_atomic(file.path, content)
            return True
        except (OSError, ValueError, SyntaxError):
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--offline", action="store_true", help="validate existing images and rebuild the manifest without downloading")
    parser.add_argument("--workers", type=int, default=8)
    args = parser.parse_args()
    if args.workers < 1:
        parser.error("--workers must be positive")
    entries, files = prepare(args.offline)
    print(f"{len(entries)} materials, {sum(len(item['angles']) for item in entries)} views, {len(files)} image files", flush=True)
    failed = []
    downloaded = 0
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = {pool.submit(ensure_image, file, args.offline): file for file in files}
        for complete, future in enumerate(as_completed(futures), 1):
            try:
                downloaded += int(future.result())
            except Exception as exc:
                file = futures[future]
                failed.append(f"{file.path.relative_to(ROOT).as_posix()}\t{file.url}\t{exc}")
            if complete % 250 == 0:
                print(f"Checked {complete}/{len(files)}; fetched {downloaded}; failed {len(failed)}", flush=True)
    failures_path = DATA / "download-failed.txt"
    if failed:
        write_atomic(failures_path, ("\n".join(sorted(failed)) + "\n").encode())
        raise SystemExit(f"{len(failed)} images failed validation; see {failures_path}. Manifest not replaced.")
    manifest = {"source": ORIGIN + "#studio", "items": entries}
    target = DATA / "materials.local.json"
    encoded = json.dumps(manifest, ensure_ascii=False, separators=(",", ":")).encode()
    if not target.is_file() or target.read_bytes() != encoded:
        write_atomic(target, encoded)
    failures_path.unlink(missing_ok=True)
    print(f"All {len(files)} images decoded. Fetched {downloaded}; retained {len(files) - downloaded}.")


if __name__ == "__main__":
    main()

