"""Encode one HLS package and capture its owned files and playback duration."""

from pathlib import Path
import subprocess


VIDEO_SOURCE_EXTENSIONS = frozenset({".m4v", ".mov", ".mp4"})


def encode_work_video(repo_root: Path, source: Path, package: Path) -> tuple[list[str], float]:
    result = subprocess.run(
        [str(repo_root / "bin/prepare-catalogue-video"), str(source), str(package)],
        capture_output=True, text=True, check=False,
    )
    if result.returncode:
        detail = result.stderr.strip().splitlines()
        raise RuntimeError(detail[-1] if detail else "FFmpeg did not complete")
    files = sorted(path.relative_to(package).as_posix() for path in package.rglob("*") if path.is_file())
    duration = sum(float(line.removeprefix("#EXTINF:").split(",", 1)[0])
                   for line in (package / "720p/index.m3u8").read_text().splitlines()
                   if line.startswith("#EXTINF:"))
    return files, duration
