// Two-state, rising-edge simulation of the synthesized project. The pixel
// renderer consumes the resulting position, mode and palette registers.
(() => {
  'use strict';

  globalThis.FPGACircuit = class FPGACircuit {
    // Even indices hold a signal, odd indices its inverse. 0 and 1 are constants.
    constructor({ base, gates, initial }) {
      this.base = base;
      this.gates = gates;
      this.values = new Uint8Array(base + gates.length);
      this.pending = new Uint8Array(base);
      for (let i = 1; i < base; i += 2) this.values[i] = 1;
      for (const wire of initial) this.set(wire, 1);
    }

    set(wire, bit) {
      this.values[wire] = bit;
      this.values[wire ^ 1] = bit ^ 1;
    }

    settle(limit = this.gates.length) {
      const { base, gates, values: v } = this;
      for (let i = 0; i < limit; i += 2) {
        const bit = v[gates[i]] & v[gates[i + 1]];
        v[base + i] = bit;
        v[base + i + 1] = bit ^ 1;
      }
    }

    read(port) {
      let value = 0;
      for (let i = 0; i < port.length; i++) value |= this.values[port[i]] << i;
      return value;
    }

    drive(port, value) {
      for (let i = 0; i < port.length; i++) this.set(port[i], (value >> i) & 1);
      this.settle();
    }

    tick({ registers, limit }, count = 1) {
      for (let edge = 1; edge <= count; edge++) {
        // Read all D inputs before updating any Q, including feedback paths.
        for (let i = 0; i < registers.length; i++) this.pending[i] = this.values[registers[i][1]];
        for (let i = 0; i < registers.length; i++) this.set(registers[i][0], this.pending[i]);
        // Other clock domains need fresh signals only at the end of a burst.
        this.settle(edge === count ? this.gates.length : limit);
      }
    }
  };

  const { io, clocks } = globalThis.VES_NETLIST;

  globalThis.FPGA = class FPGA {
    #circuit = new FPGACircuit(globalThis.VES_NETLIST);
    #time = 0;
    #origin = 0;
    #rngCycle = 0;

    constructor() {
      this.setSwitches(128);
      this.setSwitches(0);
    }

    get switches() { return this.#circuit.read(io.sw); }
    get leds() { return this.#circuit.read(io.leds); }
    get direction() { return this.leds & 3; }
    get x() { return this.#circuit.read(io.x); }
    get y() { return this.#circuit.read(io.y); }
    get dx() { return this.#circuit.read(io.dx) === 1 ? 1 : -1; }
    get dy() { return this.#circuit.read(io.dy) === 1 ? 1 : -1; }
    get color1() { return this.#circuit.read(io.color1); }
    get color2() { return this.#circuit.read(io.color2); }
    get segments() {
      return [io.seg3, io.seg2, io.seg1, io.seg0].map(port => this.#circuit.read(port));
    }

    // Batch a full Wishbone poll. Stop just before the acknowledged set7seg
    // write, so the next button edge reaches its one-cycle IRQ as idle starts.
    #poll() {
      const c = this.#circuit;
      for (let i = 0; i < 64; i++) {
        c.tick(clocks.bus);
        if (c.read(io.state) === 4 && c.read(io.ack)) return;
      }
      throw new Error('Wishbone master did not reach set7seg');
    }

    #update() {
      // Consecutive polls can send alternating mode and "no change" codes.
      // Run through the next actual write to each peripheral.
      this.#poll();
      this.#poll();
      this.#poll();
    }

    setSwitches(byte) {
      const c = this.#circuit;
      c.drive(io.sw, byte);
      if (this.switches & 128) {
        this.#origin = this.#time;
        c.tick(clocks.bus);
        c.tick(clocks.color);
        c.tick(clocks.bounce);
      } else {
        this.#update();
      }
    }

    press(index) {
      if ((this.switches & 128) || !Number.isInteger(index) || index < 0 || index > 3) return;
      this.#circuit.drive(io.btn, 1 << index);
      this.#poll();
      this.#circuit.drive(io.btn, 0);
      this.#update();
    }

    advance(seconds) {
      if (!Number.isFinite(seconds) || seconds <= 0) return;
      const start = this.#time - this.#origin;
      this.#time += seconds;
      if (this.switches & 128) {
        this.#origin = this.#time;
        return;
      }
      const end = this.#time - this.#origin;
      // The divided clocks first rise after half a period. Motion and
      // palette are independent between external input changes.
      const edges = (t, hz) => Math.floor(t * hz + 0.5 + 1e-9);
      this.#circuit.tick(clocks.bounce, edges(end, 200) - edges(start, 200));
      for (let i = edges(start, 1); i < edges(end, 1); i++) {
        // The LFSR runs even during reset. Only its samples at color_clk
        // edges matter. Skip whole 255-state periods at 50 MHz.
        const cycle = Math.round((this.#origin + i + 0.5) * 50000000);
        this.#circuit.tick(clocks.rng, (cycle - this.#rngCycle) % 255);
        this.#rngCycle = cycle;
        this.#circuit.tick(clocks.color);
        this.#update();
      }
    }
  };
})();
