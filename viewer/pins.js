// FG320 package, top view. Physical sites from Xilinx ISE's 2010
// VES_TopLevel_pad.csv. Each row lists the bank numbers then the pin names
// in columns 1–18. A dash marks an absent bank or a missing ball.
(() => {
  'use strict';

  const sites = `
A --000000000-0000-- GND TDI IP IO_L24P_0 IP_L22P_0 IO_L20N_0 IP IO VCCO_0 IO_L12N_0/GCLK7 IO NC IO_L05P_0 IO_L04N_0 IP_L02N_0 IO_L01N_0 TCK GND
B --0000-0000-0000-1 PROG_B GND IO_L25N_0/HSWAP IO_L24N_0 IP_L22N_0 IO_L20P_0 VCCAUX IP_L13P_0/GCLK8 IP_L13N_0/GCLK9 IO_L12P_0/GCLK6 IO/VREF_0 VCCAUX IO_L05N_0/VREF_0 IO_L04P_0 IP_L02P_0 IO_L01P_0 GND IP
C 330000000-00000-11 IO_L01P_3 IO_L01N_3 IO_L25P_0 IO IO_L23P_0 VCCO_0 IO_L18P_0 IP_L16P_0 IO_L14P_0/GCLK10 GND IO_L09P_0 IP_L07P_0 VCCO_0 IO_L03N_0/VREF_0 IP TDO IO_L24N_1/LDC2 IO_L24P_1/LDC1
D 333-0-00000000-111 IO_L02P_3 IO_L02N_3/VREF_3 IP NC IO_L23N_0/VREF_0 NC IO_L18N_0/VREF_0 IP_L16N_0 IO_L14N_0/GCLK11 IO_L11P_0/GCLK4 IO_L09N_0 IP_L07N_0 IP IO_L03P_0 TMS IO_L23N_1/LDC0 IO_L23P_1/HDC IP/VREF_1
E 33----0000000---11 IO_L03N_3 IO_L03P_3 NC NC VCCINT NC IO_L19N_0/VREF_0 IO_L17P_0 IO_L15P_0 IO_L11N_0/GCLK5 IO_L08P_0 IO_L06N_0 IO VCCINT NC NC IO IP
F 33333-000000-11111 IO_L05P_3 IO_L05N_3 VCCO_3 IO IP VCCINT IO_L19P_0 IO_L17N_0 IO_L15N_0 IP_L10P_0 IO_L08N_0 IO_L06P_0 VCCINT IO_L21N_1 IO_L21P_1 VCCO_1 IO_L19N_1 IO_L19P_1
G 3-3333-0000-1111-1 IP VCCAUX IO_L06P_3 IO_L06N_3/VREF_3 IO_L07N_3 IO_L07P_3 GND VCCO_0 IO IP_L10N_0 VCCO_0 GND IO_L20N_1 IO_L20P_1 IO_L18P_1 IO_L18N_1 VCCAUX IP
H 3333333----1111111 IO_L10N_3 IO_L10P_3 IO_L09N_3 IO_L09P_3 IO_L08N_3 IO_L08P_3 VCCO_3 GND GND GND GND VCCO_1 IP IO_L17P_1 IO_L17N_1 IO_L16P_1 IO_L16N_1/A0 IP/VREF_1
J 33-3333----1111111 IO_L12P_3/LHCLK2 IO_L12N_3/LHCLK3/IRDY2 GND IO_L11N_3/LHCLK1 IO_L11P_3/LHCLK0 IP/VREF_3 IP GND - - GND IO_L15P_1/A2 IO_L15N_1/A1 IO_L14N_1/A3/RHCLK7 IO_L14P_1/A4/RHCLK6 IO_L13N_1/A5/RHCLK5 IO_L13P_1/A6/RHCLK4/IRDY1 VCCO_1
K 3333333----1111-11 VCCO_3 IP IO_L13P_3/LHCLK4/TRDY2 IO_L13N_3/LHCLK5 IO_L14N_3/LHCLK7 IO_L14P_3/LHCLK6 IP GND - - GND IO_L11N_1/A9/RHCLK1 IO_L11P_1/A10/RHCLK0 IO_L12N_1/A7/RHCLK3/TRDY1 IO_L12P_1/A8/RHCLK2 GND IP IP
L 3333333----1111111 IO_L15P_3 IO_L15N_3 IO_L16P_3 IO_L16N_3 IO_L17N_3/VREF_3 IO_L17P_3 VCCO_3 GND GND GND GND VCCO_1 IP IP IO_L09N_1/A11 IO_L09P_1/A12 IO_L10N_1/VREF_1 IO_L10P_1
M 3-3333-2222-1111-1 IP VCCAUX IO_L18N_3 IO_L18P_3 IO_L19P_3 IO_L19N_3 GND VCCO_2 IO_L12N_2/D6/GCLK13 IO_L16P_2/M0 VCCO_2 GND IO_L05N_1/VREF_1 IO_L05P_1 IO_L07P_1 IO_L07N_1 VCCAUX IO_L08N_1
N 33333-22222----111 IP IP VCCO_3 IO_L20P_3 IO_L20N_3 VCCINT IO_L07P_2 IO_L09N_2 IO_L12P_2/D7/GCLK12 IO_L16N_2/DIN/D0 IO_L18N_2 NC VCCINT NC NC VCCO_1 IP IO_L08P_1
P 33---222222-2-1-11 IO_L21N_3 IO_L21P_3 NC NC VCCINT IO_L05N_2 IO_L07N_2 IO_L09P_2 IO IO_L15N_2/D1/GCLK3 IO_L18P_2 NC IO_L22P_2/A23 VCCINT IO NC IO_L06P_1 IO_L06N_1
R 333322222222221111 IP IO_L23N_3 IO_L23P_3 IO/VREF_3 IO_L04P_2 IO_L05P_2 IP_L08N_2 IO_L10P_2 IO/D5 IO_L15P_2/D2/GCLK2 IO IO_L20N_2 IO_L22N_2/A22 IO_L24N_2/A20 IO_L03P_1 IO_L03N_1/VREF_1 IP IO_L02P_1/A14
T 33222222-222222211 IO_L24N_3 IO_L24P_3 IO_L01N_2/INIT_B IO_L03N_2/MOSI/CSI_B IO_L04N_2 VCCO_2 IP_L08P_2 IO_L10N_2 GND IP_L14N_2/M2/GCLK1 IP_L17P_2 IO_L20P_2 VCCO_2 IO_L24P_2/A21 IO/VREF_2 IO_L26P_2/VS0/A17 IO_L01N_1/A15 IO_L02N_1/A13
U 3-2222-2222-2222-1 IP GND IO_L01P_2/CSO_B IO_L03P_2/DOUT/BUSY IO/VREF_2 IP VCCAUX IP_L11P_2 IO_L13P_2/D4/GCLK14 IP_L14P_2/RDWR_B/GCLK0 IP_L17N_2 VCCAUX IP IP_L23N_2 IO_L25N_2/VS1/A18 IO_L26N_2/CCLK GND IO_L01P_1/A16
V -222---222222222-- GND IP IP_L02N_2 IP_L02P_2 NC NC NC IP_L11N_2/VREF_2 IO_L13N_2/D3/GCLK15 VCCO_2 IO/M1 IO_L19P_2 IO_L19N_2/VREF_2 IP_L23P_2 IO_L25P_2/VS2/A19 IP DONE GND
`.trim().split('\n');

  const groups = {
    clock: ['Clock', '#ffdb44'],
    input: ['Switch / button', '#53e6ff'],
    led: ['LED', '#7dfb66'],
    digit: ['7-segment', '#ff8976'],
    vga: ['VGA', '#d79bff'],
    supply: ['Power', '#bf6689'],
    gnd: ['Ground', '#a6b5c8'],
    config: ['Configuration', '#efa861'],
    nc: ['No connection', '#344262'],
    free: ['Unused I/O', '#536e92']
  };

  function packageRole(site) {
    if (site === 'GND') return 'gnd';
    if (site === 'NC') return 'nc';
    if (site.startsWith('VCC')) return 'supply';
    return /^I[OP]/.test(site) ? 'free' : 'config';
  }

  // The active NET statements in each Nexys2_500General.ucf. Within a
  // vector the LOCs run from its least significant bit, one per line.
  function constraints(troll) {
    const nets = new Map();
    function add(role, label, line, pads, firstBit = 0) {
      pads.split(' ').forEach((pad, i, list) => {
        const bit = firstBit + i;
        const name = list.length === 1 ? label : `${label}<${bit}>`;
        nets.set(pad, { role, label, name, bit, line: line + i });
      });
    }
    if (troll) {
      add('clock', 'clk', 12, 'B8');
      add('input', 'rst', 145, 'H13');
    } else {
      add('clock', 'clk50', 12, 'B8');
      add('clock', 'clk40', 13, 'U9');
      add('digit', 'seg', 101, 'L18 F18 D17 D16 G14 J17 H14');
      add('digit', 'an', 110, 'F17 H17 C18 F15');
      add('led', 'Led', 116, 'J14 J15 K15 K14 E17 P15 F4 R4');
      add('input', 'sw', 130, 'G18 H18 K18 K17 L14 L13 N17 R17');
      add('input', 'btn', 141, 'B18 D18 E18 H13');
    }
    const red = troll ? 148 : 147;
    add('vga', 'vgaRed', red, 'R9 T8 R8', 1);
    add('vga', 'vgaGreen', red + 3, 'N8 P8 P6', 1);
    add('vga', 'vgaBlue', red + 6, 'U5 U4', 2);
    add('vga', 'Hsync', red + 9, 'T4');
    add('vga', 'Vsync', red + 10, 'U3');
    return nets;
  }

  // Describe multiplexed pins across a full scan instead of implying that
  // a browser frame samples the instantaneous voltage on a 40 MHz output.
  function readout({ label, bit, role }, fpga) {
    const level = value => value ? '1  High' : '0  Low';
    switch (label) {
      case 'clk': case 'clk50': return '50 MHz system clock';
      case 'clk40': return '40 MHz pixel clock';
      case 'sw': return level((fpga.switches >> bit) & 1);
      case 'Led': return level((fpga.leds >> bit) & 1);
      case 'rst': return level(fpga.reset);
      case 'btn': return 'Momentary input';
      case 'an': return `Digit ${bit} · active low`;
      case 'seg': return 'Digits 3–0  ' + fpga.segments.map(mask => (mask >> bit) & 1).join(' ');
      case 'Hsync': return 'Horizontal sync';
      case 'Vsync': return 'Vertical sync';
      case 'vgaRed': case 'vgaGreen': case 'vgaBlue': {
        const shift = { vgaRed: 4, vgaGreen: 1, vgaBlue: -2 }[label] + bit;
        const color = c => (c >> shift) & 1;
        return (fpga.leds >> 6) === 3
          ? `Stripes  ${color(fpga.color2)} / ${color(fpga.color1)}`
          : 'Background  ' + color(fpga.color1);
      }
      default: return groups[role][0];
    }
  }

  globalThis.createPinView = function createPinView(container, troll, openSource) {
    const nets = constraints(troll);
    const path = (troll ? 'screensaver/' : '') + 'Nexys2_500General.ucf';
    container.innerHTML = `
      <div class="pv-view">
        <div class="pv-layout">
          <div class="pv-plot inset">
            <div class="pv-grid" role="group" aria-label="FG320 top view. Use the arrow keys to select a pin."></div>
          </div>
          <div class="pv-sidebar">
            <div class="pv-head"><b>XC3S500E</b><span>FG320 · Top view</span></div>
            <fieldset class="pv-probe">
              <legend>Pin inspector</legend>
              <div class="combo"><select aria-label="Selected pin"></select></div>
              <dl class="inset">
                <dt>Pin</dt><dd class="pv-pad"></dd>
                <dt>Site</dt><dd class="pv-site"></dd>
                <dt>Signal</dt><dd class="pv-name"></dd>
                <dt>Status</dt><dd class="pv-value"></dd>
              </dl>
              <button type="button" class="raised pv-source"></button>
            </fieldset>
            <fieldset class="pv-key">
              <legend>Package pins · ${nets.size} assigned</legend>
              <div></div>
            </fieldset>
          </div>
        </div>
      </div>`;
    const get = selector => container.querySelector('.pv-' + selector);
    const grid = get('grid'), field = get('probe').querySelector('select');
    const pad = get('pad'), siteName = get('site'), signal = get('name');
    const status = get('value'), source = get('source');
    const counts = {}, pins = new Map(), cells = [];
    let selected, displayed, device;

    function update(fpga) {
      device = fpga;
      if (!fpga) return;
      const text = readout(displayed, fpga);
      if (status.textContent !== text) status.textContent = text;
    }

    function inspect(pin) {
      if (displayed === pin) return;
      displayed = pin;
      const bank = pin.bank === '-' ? '' : ' · Bank ' + pin.bank;
      const direction = pin.line ? (['clock', 'input'].includes(pin.role) ? ' · Input' : ' · Output') : '';
      pad.textContent = pin.id + bank + direction;
      siteName.textContent = pin.site;
      signal.textContent = pin.name || '—';
      source.disabled = !pin.line;
      source.textContent = pin.line ? 'Open constraint at line ' + pin.line : 'No assigned constraint';
      update(device);
    }

    function select(pin) {
      if (selected) {
        selected.button.tabIndex = -1;
        selected.button.setAttribute('aria-pressed', 'false');
      }
      selected = pin;
      pin.button.tabIndex = 0;
      pin.button.setAttribute('aria-pressed', 'true');
      field.value = pin.id;
      inspect(pin);
    }

    const axis = text => {
      const label = document.createElement('span');
      label.textContent = text;
      grid.append(label);
    };
    axis('◢');
    for (let i = 1; i <= 18; i++) axis(i);
    for (const row of sites) {
      const [letter, banks, ...names] = row.split(' ');
      axis(letter);
      names.forEach((site, column) => {
        if (site === '-') {
          axis('');
          cells.push(null);
          return;
        }
        const id = letter + (column + 1);
        const button = document.createElement('button');
        const pin = { id, site, bank: banks[column], button, role: packageRole(site), ...nets.get(id) };
        counts[pin.role] = (counts[pin.role] || 0) + 1;
        button.type = 'button';
        button.className = pin.line ? 'pv-net' : 'pv-ball';
        button.style.setProperty('--pin', groups[pin.role][1]);
        button.tabIndex = -1;
        button.title = id + ' · ' + (pin.name || site);
        button.setAttribute('aria-label', button.title);
        button.setAttribute('aria-pressed', 'false');
        button.dataset.index = cells.length;
        button.onpointerenter = () => inspect(pin);
        button.onclick = () => select(pin);
        grid.append(button);
        cells.push(pin);
        pins.set(id, pin);
      });
    }

    grid.onpointerleave = () => inspect(selected);
    grid.onkeydown = event => {
      const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -18, ArrowDown: 18 }[event.key];
      if (!delta) return;
      event.preventDefault();
      event.stopPropagation();
      const from = Number(event.target.dataset.index);
      let i = from + delta;
      while (cells[i] === null) i += delta;
      if (!cells[i] || (Math.abs(delta) === 1 && Math.floor(from / 18) !== Math.floor(i / 18))) return;
      select(cells[i]);
      selected.button.focus();
    };

    for (const [group, ids] of [['Assigned signals', nets.keys()], ['Other pins', [...pins.keys()].filter(id => !nets.has(id))]]) {
      const options = document.createElement('optgroup');
      options.label = group;
      for (const id of ids) {
        const pin = pins.get(id);
        options.append(new Option(id + '  –  ' + (pin.name || pin.site), id));
      }
      field.append(options);
    }
    field.onchange = () => select(pins.get(field.value));
    source.onclick = () => openSource(path, selected.line);
    const key = get('key').querySelector('div');
    for (const [role, [label, color]] of Object.entries(groups)) {
      if (!counts[role]) continue;
      const item = document.createElement('span');
      item.style.setProperty('--pin', color);
      item.innerHTML = `<i></i>${label}<b>${counts[role]}</b>`;
      key.append(item);
    }
    select(pins.get(troll ? 'H13' : 'K18'));
    return update;
  };
})();
