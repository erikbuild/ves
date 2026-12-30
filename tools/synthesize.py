"""Rebuild both viewer netlists with Python 3, GHDL 6.1 and Yosys 0.72 (or yowasp-yosys).

GHDL elaborates the top level. Yosys exposes the registers the viewer needs,
cuts out pixel scanout and divider chains, and maps the remaining design to
ANDs, inverters and D flip-flops. All compatibility edits are temporary.
"""
import json
import shutil
import subprocess
import tempfile
from itertools import count
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCES = """clock_divider hex2led seven_seg_led_control lfsr_pkg lfsr_rng master
             wb_arbiter wb_intercon wb_buttons wb_sw wb_7seg_slave SVGA_sync
             sprite_mover SVGA VES_TopLevel""".split()

# The original generated Xilinx block RAM is absent. The browser reads its COE
# contents directly, so no ROM output is needed for the synthesized controls.
ROM = """library ieee;
use ieee.std_logic_1164.all;
entity {name} is
  port (ADDRA: in std_logic_vector({high} downto 0); CLKA: in std_logic;
        DOUTA: out std_logic_vector(7 downto 0));
end {name};
architecture stub of {name} is
begin
  DOUTA <= (others => '0');
end stub;
"""

CLOCKS = {"rng": "u1.urng.clk", "bounce": "u2.bounce_clk",
          "color": "u1.color_clk", "bus": "clk50"}
TAPS = {"ack": "ack_m", "state": "u1.state", "random": "u1.randnum",
        "color1": "u2.background1", "color2": "u2.background2",
        "x": "u2.uspritemover.startx", "y": "u2.uspritemover.starty",
        "dx": "u2.uspritemover.bounce_dx", "dy": "u2.uspritemover.bounce_dy",
        **{f"seg{i}": f"u4.seven_seg.led{i}" for i in range(4)}}


def synthesize(tmp, root, modules, rom, clocks, inputs, taps):
    top = modules[-1]
    (tmp / "rom.vhd").write_text(ROM.format(name=rom[0], high=rom[1]))
    sources = [name + ".vhd" for name in modules]
    for name in sources:
        text = (root / name).read_text()
        if name == "SVGA.vhd":
            # hCount is a 10-bit std_logic_vector, not an integer.
            text = text.replace("hCount = 0", 'hCount = "0000000000"')
        if name == "vga.vhd":
            # ScreenSaver's 11-bit counters feed 10-bit local coordinates.
            text = text.replace("hCount - startX", "hCount(9 downto 0) - startX")
            text = text.replace("vCount - startY", "vCount(9 downto 0) - startY")
        if name in ("sprite_mover.vhd", "vga.vhd"):
            # Zero-extend the 10-bit offset to the declared 17-bit address.
            text = text.replace('"00000000" & xPixels', '"0000000" & xPixels')
        (tmp / name).write_text(text)

    with (tmp / "full.v").open("w") as out:
        subprocess.run(["ghdl", "--synth", "--latches", "--std=08", "-fsynopsys",
                        "--out=verilog", "rom.vhd", *sources,
                        "-e", top], cwd=tmp, stdout=out, check=True)
    # Cut internal clocks and the active-video signal where the browser
    # drives them. Existing external pins need no change.
    drives = " ".join("*/w:" + s for s in [*clocks.values(), *inputs.values()] if "." in s)
    probes = " ".join("*/w:" + name for name in taps.values())
    (tmp / "build.ys").write_text(f"""
read_verilog full.v
hierarchy -top {top}
proc
flatten
delete -output */w:an */w:seg */w:vga* */w:*sync
expose -input {drives}
expose {probes}
setundef -undriven -zero
opt_clean
opt
async2sync
opt
dffunmap
techmap
opt -noff
abc -g AND
opt_clean
write_json net.json
""")
    subprocess.run([shutil.which("yosys") or "yowasp-yosys", "-q", "-s", "build.ys"],
                   cwd=tmp, check=True)
    module = json.loads((tmp / "net.json").read_text())["modules"][top]
    return pack(module, clocks, inputs, taps)


def pack(module, domains, inputs, taps):
    """Pack the netlist in evaluation order. Each signal has two indices, one
    for its value and one for its complement. Signals 0 and 1 are constants."""
    ports = {k: v["bits"] for k, v in module["ports"].items()}
    clock_names = {ports[p][0]: k for k, p in domains.items()}
    registers = {name: [] for name in domains}
    gates = {}
    wires = {"0": 0, "1": 1}
    indices = count(2, 2)
    for port in inputs.values():
        for bit in ports[port]:
            wires[bit] = next(indices)
    for cell in module["cells"].values():
        if cell["type"] == "$scopeinfo":
            continue
        pins = {pin: bits[0] for pin, bits in cell["connections"].items()}
        if cell["type"] == "$_DFF_P_":
            wires[pins["Q"]] = next(indices)
            registers[clock_names[pins["C"]]].append((pins["Q"], pins["D"]))
        elif cell["type"] in ("$_AND_", "$_NOT_"):
            gates[pins["Y"]] = pins
        else:
            raise ValueError(f"Unmapped cell {cell['type']}")

    base = next(indices)
    pairs = []

    def literal(bit):
        if bit not in wires:
            pins = gates[bit]
            a = literal(pins["A"])
            if "B" in pins:
                b = literal(pins["B"])
                wires[bit] = base + len(pairs)
                pairs.extend([a, b])
            else:
                wires[bit] = a ^ 1
        return wires[bit]

    # Put the two high-frequency clock domains first. During a burst we can
    # stop evaluation as soon as all inputs for that domain are available.
    clocks = {}
    for name in domains:
        flip_flops = [[literal(q), literal(d)] for q, d in registers[name]]
        clocks[name] = dict(registers=flip_flops, limit=len(pairs))
    initial = [literal(bit) for net in module["netnames"].values()
               if "init" in net["attributes"]
               for bit, value in zip(net["bits"], reversed(net["attributes"]["init"]))
               if value == "1"]
    names = {**inputs, **taps}
    io = {name: list(map(literal, ports[p])) for name, p in names.items()}
    return dict(base=base, initial=initial, io=io, clocks=clocks, gates=pairs)


def write_netlist(filename, variable, data, notice=""):
    header = ("// Generated by tools/synthesize.py from Erik's 2010 VHDL.\n"
              "// See README and the original sources for credits and licensing.\n")
    if notice:
        header += "/*\n" + notice.rstrip() + "\n*/\n"
    (ROOT / "viewer" / filename).write_text(
        header + f"globalThis.{variable} = " + json.dumps(data, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as directory:
        ves = synthesize(Path(directory), ROOT, SOURCES, ("smile_sprite", 14),
                         CLOCKS, {"btn": "btn", "sw": "sw"}, {"leds": "led", **TAPS})
        saver = synthesize(Path(directory), ROOT / "screensaver",
                           ["bounce_clock", "vga_sync", "vga", "ScreenSaver"],
                           ("sprite", 15), {"bounce": "uvga.bclk"},
                           {"rst": "rst", "active": "uvga.dovideo"},
                           {"x": "uvga.startx", "y": "uvga.starty", "color": "uvga.background"})
    notice = (ROOT / "lfsr_rng.vhd").read_text().split("library ieee;")[0]
    write_netlist("netlist.js", "VES_NETLIST", ves, notice)
    write_netlist("screensaver-netlist.js", "SCREENSAVER_NETLIST", saver)
