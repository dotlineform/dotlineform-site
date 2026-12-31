"""Encode a single caller-selected WebP rendition using the supplied pipeline policy."""

from pathlib import Path
import subprocess


def validate_thumbnail_crop(crop: object) -> None:
    """Pan is a fraction of the available travel on each axis. Side is relative to the shorter edge."""
    if crop is None:
        return
    if (not isinstance(crop, dict) or set(crop) != {"x", "y", "side"}
            or any(type(v) not in (int, float) or not 0 <= v <= 1 for v in crop.values())
            or crop["side"] < 0.125):
        raise ValueError("Choose a thumbnail position between 0 and 1 and zoom between 1× and 8×")


def encode_webp(source: Path, destination: Path, variant: str, size: int, encoding: dict, *,
                thumbnail_crop: dict | None = None) -> None:
    command = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
               "-i", str(source), "-map_metadata", "-1"]
    if variant == "thumb" and thumbnail_crop is not None:
        # FFmpeg applies orientation before the filters. Crop before scaling to keep fine detail.
        crop = (f"crop=w='max(1,round(min(iw,ih)*{thumbnail_crop['side']}))':h=ow:"
                f"x='round((iw-ow)*{thumbnail_crop['x']})':y='round((ih-oh)*{thumbnail_crop['y']})':exact=1")
        command.extend(["-vf", f"{crop},scale={size}:{size}:flags=lanczos+accurate_rnd,format=yuv420p|yuva420p"])
    elif variant == "thumb":
        scale = f"scale='if(gt(iw,ih),-1,{size})':'if(gt(iw,ih),{size},-1)':flags=lanczos+accurate_rnd"
        command.extend(["-vf", f"{scale},format=yuv420p|yuva420p,crop={size}:{size}"])
    elif variant == "primary":
        command.extend(["-vf", f"scale=w='min(iw,{size})':h=-2:flags=lanczos"])
    elif variant != "full":
        raise ValueError(f"Unknown WebP rendition: {variant}")
    quality = encoding["thumb_quality" if variant == "thumb" else "primary_quality"]
    command.extend(["-c:v", encoding["codec"], "-preset", encoding["preset"], "-q:v", str(quality),
                    "-compression_level", str(encoding["compression_level"]), str(destination)])
    try:
        result = subprocess.run(command, capture_output=True, text=True)
    except FileNotFoundError as error:
        raise RuntimeError("Image preparation requires FFmpeg") from error
    if result.returncode or not destination.is_file() or not destination.stat().st_size:
        raise RuntimeError(f"Could not prepare {destination.name}: {result.stderr.strip() or 'empty rendition'}")


def primary_names(stem: str, primary: dict, extension: str) -> dict[int, str]:
    return {width: f"{stem}-{primary['suffix']}-{width}.{extension}" for width in sorted(primary["widths"])}


def primary_candidates(names: dict[int, str], source_width: int) -> dict[int, str]:
    """Advertise each actual width once, using the smallest matching Studio target."""
    candidates = {}
    for target, name in names.items():
        candidates.setdefault(min(target, source_width), name)
    return candidates
