// The earlier ScreenSaver top level drives VGA only. Its sole input besides
// the board clock is the reset push button, BTN3 on pin H13.
(() => {
  'use strict';

  const { io, clocks } = globalThis.SCREENSAVER_NETLIST;
  const bounceHz = 50000000 / 262144; // bounce_clock.vhd

  globalThis.ScreenSaver = class ScreenSaver {
    #circuit = new FPGACircuit(globalThis.SCREENSAVER_NETLIST);
    #phase = 0.5;

    constructor() {
      this.#circuit.drive(io.active, 1); // Sample the visible portion of VGA.
      this.press(3);
    }

    get x() { return this.#circuit.read(io.x); }
    get y() { return this.#circuit.read(io.y); }
    get color1() { return this.#circuit.read(io.color); }
    get color2() { return this.color1; }
    get reset() { return Boolean(this.#circuit.read(io.rst)); }

    // Keep unconnected controls and indicators inactive in the shared viewer.
    get switches() { return 0; }
    get leds() { return 0; }
    get segments() { return [127, 127, 127, 127]; }
    setSwitches() {}

    setReset(held) {
      this.#circuit.drive(io.rst, held ? 1 : 0);
      if (held) {
        this.#circuit.tick(clocks.bounce);
        this.#phase = 0.5; // First rising edge is half a period after release.
      }
    }

    press(index) {
      if (index !== 3 || this.reset) return;
      this.setReset(true);
      this.setReset(false);
    }

    advance(seconds) {
      if (this.reset || !Number.isFinite(seconds) || seconds <= 0) return;
      this.#phase += seconds * bounceHz;
      const edges = Math.floor(this.#phase + 1e-9);
      this.#phase -= edges;
      this.#circuit.tick(clocks.bounce, edges);
    }
  };
})();
