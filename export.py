"""Create a single-file, offline preview of all seven computed reports."""

from pathlib import Path
import json

web = Path("static")
html = (web / "index.html").read_text()
data = {p.stem: json.loads(p.read_text()) for p in Path("data").glob("*.json")}
style = (web / "style.css").read_text()
script = (web / "app.js").read_text()
html = html.replace(
    '<link rel="stylesheet" href="style.css">', f"<style>{style}</style>"
)
payload = json.dumps(data).replace("<", r"\u003c")
Path("Fieldwork.html").write_text(
    html.replace(
        '<script src="app.js"></script>',
        f"<script>window.snapshot={payload};\n{script}</script>",
    )
)
