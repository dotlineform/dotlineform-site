"""Prepare the selected Projects recording as a hosted M4A listening copy."""

from pathlib import Path
import re
import shutil
import subprocess


def _m4a_copy_duration(source: Path) -> float | None:
    """Read stream headers once. AAC-LC can be copied; Apple Lossless needs encoding."""
    # Inspect audio and real video streams. Embedded cover art can travel with the file.
    result = subprocess.run([
        "ffmpeg", "-hide_banner", "-nostdin", "-nostats", "-f", "mov", "-i", str(source),
        "-map", "0:a", "-map", "0:V?", "-map_metadata", "-1", "-c", "copy",
        "-frames:a", "0", "-frames:v", "0", "-f", "null", "-",
    ], capture_output=True, text=True, errors="replace", check=False)
    if result.returncode:
        detail = result.stderr.strip().splitlines()
        raise ValueError(detail[-1] if detail else "Could not read the M4A audio stream")
    input_info, _, output_info = result.stderr.partition("\nOutput #0, null,")
    streams = re.findall(r"^  Stream #0:\d+[^:\n]*: (Audio|Video): (\w+)(?: \(([^)\n]+)\))?", output_info, re.MULTILINE)
    if streams and all(kind == "Audio" and codec == "alac" for kind, codec, _ in streams):
        return None
    if not streams or any(stream != ("Audio", "aac", "LC") for stream in streams):
        raise ValueError("Choose an audio M4A containing AAC-LC or Apple Lossless")
    duration = re.search(r"^  Duration: (\d+):(\d+):([\d.]+),", input_info, re.MULTILINE)
    if not duration:
        raise ValueError("FFmpeg did not report the M4A duration")
    hours, minutes, seconds = duration.groups()
    return int(hours) * 3600 + int(minutes) * 60 + float(seconds)


def prepare_work_audio(source: Path, destination: Path) -> float:
    """Write the listening file and return its playback duration in seconds."""
    if source.suffix.lower() == ".m4a":
        duration = _m4a_copy_duration(source)
        if duration is not None:
            shutil.copyfile(source, destination)
            return duration
    result = subprocess.run([
        "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(source), "-map", "0:a:0",
        "-map_metadata", "-1", "-map_chapters", "-1", "-c:a", "aac", "-profile:a", "aac_low",
        "-b:a", "256k", "-movflags", "+faststart", "-progress", "pipe:1", str(destination),
    ], capture_output=True, text=True, check=False)
    if result.returncode:
        detail = result.stderr.strip().splitlines()
        raise RuntimeError(detail[-1] if detail else "Audio encoding failed")
    for line in reversed(result.stdout.splitlines()):
        if line.startswith("out_time_us="):
            return int(line.split("=", 1)[1]) / 1_000_000
    raise RuntimeError("FFmpeg did not report a track duration")
