const test = require('node:test');
const assert = require('node:assert/strict');
require('../viewer/netlist.js');
require('../viewer/fpga.js');
require('../viewer/screensaver-netlist.js');
require('../viewer/screensaver.js');

const period = 262144 / 50000000;
const position = board => [board.x, board.y];

test('ScreenSaver follows the GHDL bounce trace, including ten-bit wrap', () => {
  // GHDL reference sampled at rising edges of bClk with its divider shortened.
  const trace = [[1, 1, 1023], [2, 2, 0], [3, 3, 1], [307, 307, 305],
                 [308, 308, 304], [440, 440, 172], [441, 439, 171],
                 [612, 268, 0], [613, 267, 1023], [614, 266, 0],
                 [881, 1023, 267], [882, 0, 268], [883, 1, 269]];
  const board = new ScreenSaver();
  board.advance(period / 4);
  assert.deepEqual(position(board), [0, 0]);
  let previous = 0.75;
  for (const [tick, x, y] of trace) {
    board.advance((tick - previous) * period);
    assert.deepEqual(position(board), [x, y]);
    assert.equal(board.color1, 0x0f);
    previous = tick;
  }
});

test('BTN3 resets ScreenSaver, other board inputs and indicators are unconnected', () => {
  const board = new ScreenSaver();
  board.advance(1);
  board.setSwitches(255);
  for (let key = 0; key < 3; key++) board.press(key);
  assert.deepEqual(position(board), [191, 189]);
  assert.equal(board.switches, 0);
  assert.equal(board.leds, 0);
  assert.deepEqual(board.segments, [127, 127, 127, 127]);
  board.press(3);
  assert.deepEqual(position(board), [0, 0]);
  board.advance(1);
  assert.deepEqual(position(board), [191, 189]);
  board.setReset(true);
  board.advance(3);
  assert.deepEqual(position(board), [0, 0]);
  board.setReset(false);
  board.advance(period * 2);
  assert.deepEqual(position(board), [2, 0]);
});

test('both netlists can run independently in one viewer', () => {
  const saver = new ScreenSaver();
  const ves = new FPGA();
  for (let i = 0; i < 120; i++) {
    saver.advance(1 / 60);
    ves.advance(1 / 60);
  }
  assert.deepEqual(position(ves), [400, 398]);
  assert.deepEqual(position(saver), [381, 231]);
  assert.equal(ves.color1, 0x7c);
  assert.equal(saver.color1, 0x0f);
});
