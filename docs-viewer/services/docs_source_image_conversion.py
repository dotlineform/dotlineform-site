"""Prepare a selected static raster using the shared Studio WebP recipes."""

from pathlib import Path

from docs_image_renditions import ENCODING, PRIMARY, THUMB, rendition_names
from webp_renditions import encode_webp


def prepare_image_renditions(source: Path, identity: str, temporary: Path, *, preserve_resolution: bool,
                             allow_animation: bool = False, image_use: str = "token") -> tuple[dict | None, dict[str, Path]] | None:
    """Return each required identity with its prepared path; equal sizes share one encoding."""
    if image_use not in ("token", "direct", "both"):
        raise ValueError("Select a document image reference or a direct file reference")
    try:
        from PIL import Image, ImageOps
    except ImportError as error:
        raise RuntimeError("Docs image conversion requires Pillow") from error
    temporary.mkdir(parents=True, exist_ok=True)
    try:
        with Image.open(source) as image:
            # A multi-picture JPEG opens on its primary photograph. Auxiliary pictures can include an HDR gain map.
            multi_picture_jpeg = image.format == "MPO"
            if not multi_picture_jpeg and image.format not in {"JPEG", "PNG", "WEBP", "GIF"}:
                raise ValueError("Select a JPEG, PNG, static WebP or single-frame GIF image")
            if not multi_picture_jpeg and getattr(image, "n_frames", 1) != 1:
                if allow_animation:
                    return None
                raise ValueError("Animated images are not supported; select a static image")
            extension = Path(identity).suffix.lower()
            pixels = image
            if multi_picture_jpeg or image.getexif().get(274, 1) in range(2, 9):
                # Hand FFmpeg one upright still, including when the source carries auxiliary pictures.
                pixels = ImageOps.exif_transpose(image)
                if image_use != "direct" or extension == ".webp":
                    source = temporary / "oriented" / "input.png"
                    source.parent.mkdir()
                    if pixels.mode == "CMYK":
                        pixels = pixels.convert("RGB")
                    pixels.save(source, exif=b"")
            width, height = pixels.size
            direct = {}
            if image_use != "token" and extension != ".webp":
                # A migrated logical name can also be an explicit file link.
                output = pixels
                if not preserve_resolution:
                    output.thumbnail((min(PRIMARY["widths"]),) * 2, Image.Resampling.LANCZOS)
                destination = temporary / Path(identity).name
                file_format = Image.registered_extensions()[Path(identity).suffix.lower()]
                if file_format == "JPEG":
                    output = output.convert("RGB")
                output.save(destination, file_format)
                direct[identity] = destination
    except (OSError, SyntaxError, Image.DecompressionBombError) as error:
        raise ValueError(f"Could not read {source.name}") from error

    facts = {"width": width, "height": height, "full": preserve_resolution and width > max(PRIMARY["widths"])}
    primaries, thumb, detail = rendition_names(identity, facts)

    def encode(name: str, variant: str, size: int) -> Path:
        output = temporary / Path(name).name
        encode_webp(source, output, variant, size, ENCODING)
        return output

    smallest = min(primaries)
    if image_use == "direct":
        if not direct:
            direct[identity] = encode(identity, "full" if preserve_resolution else "primary", smallest)
        return None, direct

    files = {**direct, thumb: encode(thumb, "thumb", THUMB["sizes"][0])}
    by_width = {}
    for target, name in primaries.items():
        actual = min(width, target)
        if actual not in by_width:
            by_width[actual] = encode(name, "primary", actual)
        files[name] = by_width[actual]
    if facts["full"]:
        files[detail] = encode(detail, "full", width)
    if image_use == "both" and not direct:
        files[identity] = files[detail if preserve_resolution else primaries[smallest]]
    return facts, files
