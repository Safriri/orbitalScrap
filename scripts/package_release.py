"""Empaqueta la salida estática de Vite para jugar con doble clic."""
from pathlib import Path
from re import subn
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
dist = root / "dist"
release = root / "release"
page = (dist / "index.html").read_text(encoding="utf-8")


def asset(match):
    return (dist / match[1]).read_text(encoding="utf-8")


page, scripts = subn(
    r'<script type="module" crossorigin src="([^"]+)"></script>',
    lambda match: '<script type="module">' + asset(match).replace('</script', r'<\/script') + '</script>',
    page,
)
page, styles = subn(
    r'<link rel="stylesheet" crossorigin href="([^"]+)"\s*/?>',
    lambda match: '<style>' + asset(match) + '</style>',
    page,
)
if scripts != 1 or styles != 1:
    raise ValueError("El build debe contener un módulo JavaScript y una hoja de estilos.")

release.mkdir(exist_ok=True)
(release / "index.html").write_text(page, encoding="utf-8")
with ZipFile(release / "orbital-scrap-itch.zip", "w", ZIP_DEFLATED) as archive:
    archive.write(release / "index.html", "index.html")
