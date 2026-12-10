"""Encode a single caller-selected WebP rendition using the supplied pipeline policy."""

from pathlib import Path
import subprocess


def encode_webp(source: Path, destination: Path, variant: str, size: int, encoding: dict) -> None:
    command = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
               "-i", str(source), "-map_metadata", "-1"]
    if variant == "thumb":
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
