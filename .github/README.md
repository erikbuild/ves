# Video Effects Simulator

[Launch the simulator](https://ves.erik.build/) · [Download the offline HTML](https://raw.githubusercontent.com/erikbuild/ves/main/index.html) · [Read the 2010 report](../Erik_ECE4401_Project_Report.pdf)

**Erik · University of Connecticut · ECE 4401 · Fall 2010**

The original plan was a video upscaler. The Nexys2 had 45 KB of block RAM, and one 800 × 600 frame needed 480 KB. Even the smiley took 15 of the FPGA’s 20 memory blocks. The project became a video effects demo that draws stripes during scanout and reads just the sprite from memory.

[![Video Effects Simulator with the original smiley, live seven-segment display and virtual Nexys2 switches](simulator.png)](https://ves.erik.build/)

## Try it

- Use **Program** to switch between Video Effects and the recovered **Trollface** screensaver from a week earlier.
- Press **Space** to pause, **.** to advance one frame, or **R** to reset. In Video Effects, use the arrow keys to steer and **SW2** to change the background.
- Press **V** for **FPGA View**. Select a logic block to open its source, inspect the 320 package pins, or replay the original configuration bytes in **Programming**.

## Explore the project

The [top-level VHDL](../VES_TopLevel.vhd), [Wishbone master](../master.vhd), [SVGA core](../SVGA.vhd), [sprite mover](../sprite_mover.vhd), constraints, ROM data and bitstream are at the repository root. The earlier [screensaver](../screensaver/) has its own sources and bitstream.

The [browser viewer](../viewer/) runs logic synthesized with GHDL and Yosys. It batches clock cycles and draws visible pixels from the original RGB332 sprite bytes. The programming replay shows bytes in file order at an illustrative speed. It never accesses hardware.

Open the downloaded HTML file in a browser to run everything offline. See the [project notes](../README) for build instructions, simulation details and the original license. Individual modules retain their own credits and notices.
