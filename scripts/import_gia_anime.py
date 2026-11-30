"""从固定快照重建ギア动漫元数据；不下载或镜像图片。"""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ANIME_ORIGIN = "https://ai-costume-anime-gallery.pages.dev/"


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    snapshot = ROOT / "data/gia-anime/costume-anime.json"
    provenance = json.loads((ROOT / "data/gia-anime/source.json").read_text(encoding="utf-8"))
    if sha(snapshot) != provenance["snapshot_sha256"]:
        raise ValueError("快照哈希不符，请先审核上游修订")
    base = {r["id"]: r for r in json.loads((ROOT / "data/costume-zh.json").read_text(encoding="utf-8"))}
    rows = json.loads(snapshot.read_text(encoding="utf-8"))
    if len(rows) != provenance["count"] or len({r["id"] for r in rows}) != len(rows):
        raise ValueError("动漫快照数量不符或存在重复 ID")
    anime = []
    for row in rows:
        rid = row["id"]
        local = base[rid]
        item = dict(local, id=f"gia-anime-{rid}", source="gia-anime", 一级分类="二次元",
                    来源="ギア · 动漫服装", 来源地址=ANIME_ORIGIN)
        for field, original, prefix, ext in [("缩略图", "サムネ", "thumbs", "webp"), ("预览图", "画像", "img", "webp"), ("原图", "原寸", "png", "png")]:
            expected = f"{prefix}/{rid}.{ext}"
            if row[original] != expected:
                raise ValueError(f"意外图片路径: {rid}")
            item[field] = ANIME_ORIGIN + expected
        item["检索"] += f" gia-anime {rid} ギア 动漫"
        anime.append(item)
    write_json(ROOT / "data/costume-gia-anime-zh.json", anime)
    print(f"anime={len(anime)}; images=remote-only")


if __name__ == "__main__":
    main()
