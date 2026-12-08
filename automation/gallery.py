"""Render the homepage carousel. Add approved JPEGs with --add PATH --alt TEXT."""
import argparse
import ctypes
from datetime import datetime, timezone
from html import escape
import json
from pathlib import Path
import struct
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "automation/gallery.json"
PAGE = ROOT / "index.html"
START = "        <!-- gallery photos start -->"
END = "        <!-- gallery photos end -->"


def added_to_folder(path):
    # Finder Date Added (ATTR_CMN_ADDEDTIME), independent of EXIF and file mtime.
    attrs = struct.pack("=HHIIIII", 5, 0, 0x10000000, 0, 0, 0, 0)
    result = ctypes.create_string_buffer(20)
    if ctypes.CDLL(None).getattrlist(bytes(path), attrs, result, len(result), 0):
        raise ValueError("Finder Date Added unavailable. Supply --uploaded-at.")
    length, seconds, nanos = struct.unpack("=Iqq", result.raw)
    if length != 20 or seconds <= 0:
        raise ValueError("Missing Finder Date Added. Supply --uploaded-at.")
    return datetime.fromtimestamp(seconds + nanos / 1e9, timezone.utc).isoformat()


def import_photo(source, alt, stamp):
    dest = ROOT / "assets/photos/gallery" / (source.stem + ".webp")
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as folder:
        image = Path(folder) / "portrait.webp"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(source), "-vf",
                        "scale=900:1150:force_original_aspect_ratio=decrease",
                        "-frames:v", "1", "-map_metadata", "-1", "-c:v", "libwebp",
                        "-quality", "80", str(image)], check=True)
        size = subprocess.check_output(
            ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
             "stream=width,height", "-of", "json", str(image)], text=True)
        dimensions = json.loads(size)["streams"][0]
        image.replace(dest)
    return {"src": "/" + dest.relative_to(ROOT).as_posix(), "uploaded_at": stamp, "alt": alt,
            "width": dimensions["width"], "height": dimensions["height"]}


def instant(stamp):
    value = datetime.fromisoformat(stamp)
    if value.tzinfo is None:
        raise ValueError("Include a timezone offset in uploaded_at.")
    return value


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--add", type=Path)
    parser.add_argument("--alt")
    parser.add_argument("--uploaded-at", help="ISO timestamp, defaults to Finder Date Added on macOS")
    args = parser.parse_args()
    photos = json.loads(CATALOG.read_text())
    page = PAGE.read_text()
    before, rest = page.split(START)
    _, after = rest.split(END)
    if args.add:
        if not args.alt or args.add.suffix.lower() not in {".jpg", ".jpeg"}:
            parser.error("Adding a portrait requires a JPEG and descriptive --alt text.")
        stamp = args.uploaded_at or added_to_folder(args.add)
        instant(stamp)
        src = "/assets/photos/gallery/" + args.add.stem + ".webp"
        if any(photo["src"].casefold() == src.casefold() for photo in photos):
            parser.error("This filename is already in the gallery.")
        photos.append(import_photo(args.add, args.alt, stamp))
    photos.sort(key=lambda p: instant(p["uploaded_at"]), reverse=True)
    cards = []
    for photo in photos:
        if not (ROOT / photo["src"].lstrip("/")).is_file():
            raise FileNotFoundError(photo["src"])
        cards.append('        <li><img loading="lazy" decoding="async" src="{}" alt="{}" width="{}" height="{}" /></li>'
                     .format(escape(photo["src"]), escape(photo["alt"]), photo["width"], photo["height"]))
    CATALOG.write_text(json.dumps(photos, indent=2, ensure_ascii=False) + "\n")
    PAGE.write_text(before + START + "\n" + "\n".join(cards) + "\n" + END + after)


if __name__ == "__main__":
    main()
