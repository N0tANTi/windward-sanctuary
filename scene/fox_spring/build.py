"""Bundle a standalone WebGL 2 scene. No assets or network access required."""
from pathlib import Path

src = Path(__file__).resolve().parent
out = src.parents[1] / "output" / "fox_spring"
out.mkdir(parents=True, exist_ok=True)
page = """<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>狐与灵泉</title>
<style>
body{margin:0;background:#182524;color:#fff1cb;font:14px "Microsoft YaHei",sans-serif}
canvas{width:100vw;height:100vh;display:block;touch-action:none}
#dialogue{position:fixed;inset:0;pointer-events:none}
footer{position:fixed;left:0;bottom:0;right:0;padding:44px 3% 20px;background:linear-gradient(transparent,#0d1f24e8);
display:flex;align-items:center;gap:14px;transition:opacity .45s}
footer.quiet:not(:hover){opacity:0} [hidden]{display:none}
strong{font:bold 23px KaiTi,serif;letter-spacing:.14em}span{margin-right:auto}
button{font:inherit;color:inherit;background:#1f292cb3;border:1px solid #ead09599;padding:6px 14px;cursor:pointer}
button:hover{background:#86633f}button:disabled{opacity:.74}
@media(max-width:810px){span{font-size:0}footer{gap:4px}button{padding:6px}}
</style>
<canvas aria-label="狐与灵泉 三维场景"></canvas><canvas id="dialogue"></canvas>
<footer><strong>狐与灵泉</strong><span>WASD 行走　·　拖动环视　·　滚轮缩放　·　空格暂停</span>
<button id="call" hidden></button><button id="pause">暂停</button><button id="again">R 重看</button></footer>
<script>
window.onerror=msg=>{document.body.textContent=msg}
"""
for name in ("mesh", "grove", "gait", "pelt", "fox", "actors", "story", "paint", "render", "play"):
    page += (src / f"{name}.js").read_text(encoding="utf-8") + "\n"
(out / "spring.html").write_text(page + "</script></html>", encoding="utf-8")
