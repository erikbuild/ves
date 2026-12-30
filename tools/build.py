"""Build the portable index.html using only Python 3's standard library."""
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VIEWER = ROOT / "viewer"


def encode(path):
    return base64.b64encode(path.read_bytes()).decode("ascii")


def collect(names):
    return "\n".join((VIEWER / name).read_text(encoding="utf-8") for name in names.split())


def build():
    # Explicit archive list. Do not walk unrelated coursework or include .git data.
    files = """
    VES_TopLevel.vhd master.vhd SVGA.vhd SVGA_sync.vhd sprite_mover.vhd
    clock_divider.vhd lfsr_rng.vhd lfsr_pkg.vhd wb_intercon.vhd wb_arbiter.vhd
    wb_sw.vhd wb_buttons.vhd wb_7seg_slave.vhd seven_seg_led_control.vhd
    hex2led.vhd Nexys2_500General.ucf smile_175x175.coe README
    screensaver/ScreenSaver.vhd screensaver/vga.vhd screensaver/vga_sync.vhd
    screensaver/bounce_clock.vhd screensaver/Nexys2_500General.ucf screensaver/trollface.coe
    """.split()
    archive = {
        "files": {name: (ROOT / name).read_bytes().decode("cp1252") for name in files},
        "report": encode(ROOT / "Erik_ECE4401_Project_Report.pdf"),
        "bitstream": encode(ROOT / "ves_toplevel.bit"),
        "trollbit": encode(ROOT / "screensaver/screensaver.bit"),
    }
    html = collect("desktop.html").replace("<!-- icons -->", collect("icons.svg"))
    html = re.sub(r'@icon\((\w+)\)', r'<svg class="icon" aria-hidden="true"><use href="#i-\1"/></svg>', html)
    css = collect("board.css desktop.css logic.css pins.css")
    html = html.replace("/* style */", css.replace("hills.png", "data:image/png;base64," + encode(VIEWER / "hills.png")))
    scripts = collect("netlist.js fpga.js screensaver-netlist.js screensaver.js pins.js logic.js ui.js")
    html = html.replace("/* javascript */", scripts)
    html = html.replace("/* archive */", json.dumps(archive).replace("<", r"\u003c"))
    (ROOT / "index.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    build()
