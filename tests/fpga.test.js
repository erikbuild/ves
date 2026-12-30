// Run with node --test tests/fpga.test.js. No packages, browser or HDL tools needed.
const test = require('node:test');
const assert = require('node:assert/strict');
require('../viewer/netlist.js');
require('../viewer/fpga.js');

const position = board => [board.x, board.y];
const colors = board => board.color1 << 8 | board.color2;

// Reference values from GHDL, starting with the power-on LFSR value 1.
// The reduced 110-cycle clock divisor in the reference run has the same
// phase as 50,000,000 modulo 255, including the first half period.
test('color clock, Wishbone writes and active-low cathodes', () => {
  const board = new FPGA();
  const masks = [0x40, 0x79, 0x24, 0x30, 0x19, 0x12, 0x02, 0x78,
                 0x00, 0x18, 0x08, 0x03, 0x46, 0x21, 0x06, 0x0e];
  const trace = [0x00ee, 0x7cee, 0x7c55, 0xf555, 0xf599, 0x0d99, 0x0d6c,
                 0x0a6c, 0x0a47, 0x6d47, 0x6d69, 0xe669, 0xe662, 0x5c62,
                 0x5c88, 0x3188, 0x317f, 0xf17f, 0xf116, 0x8916];
  board.advance(0.499);
  assert.equal(colors(board), 0);
  for (const expected of trace) {
    board.advance(0.001);
    assert.equal(colors(board), expected);
    assert.deepEqual(board.segments, [12, 8, 4, 0].map(n => masks[expected >> n & 15]));
    board.advance(0.999);
    assert.equal(colors(board), expected);
  }
});

test('the 200 Hz motion clock preserves the source’s unsigned ten-bit wrap', () => {
  const board = new FPGA();
  board.advance(0.0024);
  assert.deepEqual(position(board), [0, 0]);
  board.advance(0.0001);
  let previous = 1;
  for (const [tick, x, y] of [[1, 1, 1023], [2, 2, 0], [3, 3, 1], [427, 427, 425],
                              [428, 428, 424], [625, 625, 227], [626, 624, 226]]) {
    board.advance((tick - previous) / 200);
    assert.deepEqual(position(board), [x, y]);
    previous = tick;
  }
});

test('manual input latches a relative direction and LEDs reflect both modes', () => {
  const board = new FPGA();
  assert.equal(board.leds, 0xe0);
  board.advance(750 / 200);
  assert.deepEqual(position(board), [500, 102]);
  assert.deepEqual([board.dx, board.dy], [-1, -1]);
  board.setSwitches(2);
  for (const [button, x, y] of [[3, 500, 92], [2, 500, 102], [1, 510, 102], [0, 500, 102]]) {
    board.press(button);
    board.advance(10 / 200);
    assert.deepEqual(position(board), [x, y]);
    assert.equal(board.direction, 3 - button);
    assert.equal(board.leds, 0xd0 | (3 - button));
  }
  board.setSwitches(6);
  assert.equal(board.leds, 0x93);
  board.setSwitches(4);
  assert.equal(board.leds, 0xa3);
  board.advance(1 / 200);
  assert.deepEqual(position(board), [499, 101]);
  board.setSwitches(0x7f);
  assert.equal(board.switches, 0x7f);
  assert.equal(board.leds, 0x93);
});

test('SW7 holds reset, clears the display and leaves the free-running LFSR alone', () => {
  const board = new FPGA();
  board.advance(1.5);
  board.press(1);
  board.setSwitches(128);
  board.advance(0.5);
  board.press(0);
  assert.deepEqual(position(board), [0, 0]);
  assert.deepEqual(board.segments, [64, 64, 64, 64]);
  board.setSwitches(0);
  assert.equal(board.leds, 0xe0);
  assert.equal(colors(board), 0);
  board.advance(0.5);
  assert.equal(colors(board), 0x0055);
});

test('batched simulation and frame-by-frame execution agree', () => {
  const slow = new FPGA();
  const fast = new FPGA();
  fast.advance(126.55);
  for (let i = 0; i < 12655; i++) slow.advance(0.01);
  const snapshot = board => [...position(board), colors(board), ...board.segments];
  assert.deepEqual(snapshot(fast), [270, 250, 0x23e7, 0x24, 0x30, 0x06, 0x78]);
  assert.deepEqual(snapshot(slow), snapshot(fast));
});
