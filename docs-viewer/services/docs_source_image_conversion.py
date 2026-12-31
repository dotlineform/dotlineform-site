"""Prepare a selected static raster using the shared Studio WebP recipes."""

from pathlib import Path

from docs_image_renditions import ENCODING, PRIMARY, THUMB, rendition_names
from webp_renditions import encode_webp


TIFF_SUFFIXES = {".tif", ".tiff"}


def prepare_image_renditions(
    source: Path, identity: str, temporary: Path, *, preserve_resolution: bool,
    thumbnail_crop: dict | None = None, thumbnail_only: bool = False,
) -> tuple[dict, dict[str, Path]]:
    """Return the catalogue renditions, sharing one encoding across equal widths."""
    try:
        from PIL import Image, ImageOps, TiffImagePlugin
    except ImportError as error:
        raise RuntimeError("Docs image conversion requires Pillow") from error
    temporary.mkdir(parents=True, exist_ok=True)
    tiff = source.suffix.lower() in TIFF_SUFFIXES
    try:
        with Image.open(source, formats=("TIFF",) if tiff else None) as image:
            # A multi-picture JPEG opens on its primary photograph. Auxiliary pictures can include an HDR gain map.
            multi_picture_jpeg = image.format == "MPO"
            associated_alpha = False
            if tiff:
                if image.is_animated:
                    raise ValueError("Multi-page TIFFs are not supported. Export a single image.")
                bits = image.tag_v2.get(TiffImagePlugin.BITSPERSAMPLE, (1,))
                if image.mode not in {"RGB", "RGBA", "L", "LA", "I;16", "I;16B"} or bits[0] not in {8, 16}:
                    raise ValueError("Export an 8-bit or 16-bit RGB or greyscale TIFF. For colour images, use sRGB.")
                associated_alpha = image.tag_v2.get(TiffImagePlugin.EXTRASAMPLES) == (1,)
            elif not multi_picture_jpeg and image.format not in {"JPEG", "PNG", "WEBP", "GIF"}:
                raise ValueError("Select a JPEG, PNG, static WebP, single-frame GIF or single-image TIFF")
            elif not multi_picture_jpeg and getattr(image, "n_frames", 1) != 1:
                raise ValueError("Animated images are not supported. Select a static image.")
            pixels = image
            if multi_picture_jpeg or associated_alpha or image.getexif().get(274, 1) in range(2, 9):
                # Pillow supplies one upright still and converts premultiplied TIFF colour to straight alpha.
                pixels = ImageOps.exif_transpose(image)
                source = temporary / "oriented" / "input.png"
                source.parent.mkdir()
                if pixels.mode == "CMYK":
                    pixels = pixels.convert("RGB")
                pixels.save(source, exif=b"")
            width, height = pixels.size
    except (OSError, SyntaxError, Image.DecompressionBombError) as error:
        if tiff:
            raise ValueError("Could not read this TIFF. Try exporting a single RGB image with LZW or ZIP compression.") from error
        raise ValueError(f"Could not read {source.name}") from error

    facts = {"width": width, "height": height, "full": preserve_resolution and width > max(PRIMARY["widths"])}
    primaries, thumb, detail = rendition_names(identity, facts)

    def encode(name: str, variant: str, size: int) -> Path:
        output = temporary / Path(name).name
        encode_webp(source, output, variant, size, ENCODING, thumbnail_crop=thumbnail_crop)
        return output

    files = {thumb: encode(thumb, "thumb", THUMB["sizes"][0])}
    if thumbnail_only:
        return facts, files
    by_width = {}
    for target, name in primaries.items():
        actual = min(width, target)
        if actual not in by_width:
            by_width[actual] = encode(name, "primary", actual)
        files[name] = by_width[actual]
    if facts["full"]:
        files[detail] = encode(detail, "full", width)
    return facts, files
