// Interactive diagrams of the two source hierarchies and archived builds.
(() => {
  'use strict';
  const hex = b => b.toString(16).padStart(2,'0').toUpperCase();
  const pair = f => hex(f.color1) + ' ' + hex(f.color2);
  const pos = f => f.x + ', ' + f.y;
  const motion = f => f.leds & 16 ? 'Manual' : 'Auto bounce';
  const color = f => (f.leds >> 6) === 3 ? 'Stripes' : 'Solid';
  // Each row has three blocks. Links connect their centers beneath the buttons.
  const videoBlocks = [
    ['Color LFSR',pair,'lfsr_rng.vhd',69,'An 8-bit shift register generates a new value every clock. The master samples it once a second, alternating between two color registers.'],
    ['Master FSM',motion,'master.vhd',60,'Five states run the show. The master checks button interrupts, reads switches and sends the color pair and mode bits over the bus.'],
    ['System clock','50 MHz','VES_TopLevel.vhd',30,'The onboard oscillator drives the bus and random number generator. A second oscillator on U9 clocks the video output.'],
    ['Switches',f=>'0b'+f.switches.toString(2).padStart(8,'0'),'wb_sw.vhd',81,'SW7 resets the design directly. The master reads the remaining seven switch bits at address 0xC0000000.'],
    ['Wishbone','32-bit bus','wb_intercon.vhd',166,'The top two address bits select one of four peripherals. The bus carries button and switch reads, video settings and display writes.'],
    ['Buttons',f=>'DIR  '+f.direction.toString(2).padStart(2,'0'),'wb_buttons.vhd',51,'A button change requests an interrupt. The master reads the four buttons at 0x40000000 and latches a two-bit direction.'],
    ['7-segment',f=>f.switches&128?'0000':pair(f).replace(' ',''),'wb_7seg_slave.vhd',57,'Writes to 0x80000000 feed two color bytes to four hex digits. The display controller lights one digit at a time.'],
    ['SVGA core',color,'SVGA.vhd',101,'At address 0x00000000 the master writes a 22-bit control word. The core overlays the sprite on 40-pixel stripes or a solid background.'],
    ['Raster timing','40 MHz','SVGA_sync.vhd',65,'A frame lasts 1,056 × 628 pixel clocks. Only the visible 800 × 600 pixels are drawn in the viewer.'],
    ['Sprite ROM','30,625 bytes','smile_175x175.coe',6,'Each byte stores one pixel with three red bits, three green bits and two blue bits. The ROM occupies 15 block RAMs.'],
    ['Sprite mover',pos,'sprite_mover.vhd',77,'The two 10-bit position registers move one pixel per bounce tick. Inside the sprite rectangle the ROM address is row × 175 + column.'],
    ['Clock divider','200 Hz','SVGA.vhd',77,'The 40 MHz pixel clock divided by 200,000 gives 200 motion updates each second.'],
  ];
  const saverBlocks = [
    ['BTN3',f=>f.reset?'Reset':'Released','ScreenSaver.vhd',34,'Pin H13 resets the sprite and clock dividers. This earlier project has no switch bank or seven-segment output.'],
    ['Top level','50 MHz','ScreenSaver.vhd',57,'The Nexys2 oscillator provides 50 MHz. Toggling a register on each rising edge generates the 25 MHz VGA clock.'],
    ['Clock divider','190.73 Hz','bounce_clock.vhd',42,'The 50 MHz system clock divided by 262,144 moves the face nearly 191 times per second.'],
    ['Raster timing','25 MHz','vga_sync.vhd',74,'One frame uses 800 clocks on each of 521 lines. The visible area is 640 × 480 pixels.'],
    ['VGA core',f=>'Blue 0x'+hex(f.color1),'vga.vhd',96,'The background byte is fixed at 0x0F. Inside the sprite, the memory output supplies the VGA color bits.'],
    ['Sprite mover',pos,'vga.vhd',105,'The sprite travels diagonally and reverses at the display boundaries. The archived VHDL calls this process bounce.'],
    ['VGA pins','RGB332','Nexys2_500General.ucf',148,'Eight color signals and two sync signals drive the VGA connector. Select Package pins to inspect their physical locations.'],
    ['Sprite ROM','35,000 bytes','trollface.coe',6,'The 200 × 175 Trollface is stored one byte per pixel in row order. The three channels share eight bits.'],
    ['ROM address','16 bits','vga.vhd',91,'The row offset uses shifts by 7, 6 and 3. Adding the three terms multiplies by 200 without a general multiplier.'],
  ];

  function logicDiagram(host,troll,openSource,video) {
    const blocks = troll ? saverBlocks : videoBlocks;
    const links = troll ? [[0,1],[1,2],[1,3],[2,5],[3,4],[5,4],[4,6],[5,8],[8,7],[7,4]]
      : [[0,1],[2,1],[1,4],[3,4],[4,5],[4,6],[4,7],[8,7],[8,11],[11,10],[9,10],[10,7]];
    host.innerHTML = `
      <div class="diagram">
        <div class="circuit inset">
          <div class="diagram-header"><b>${troll?'ScreenSaver':'VES_TopLevel'}</b><span>Logical connections</span></div>
          <div class="blocks"><svg aria-hidden="true" viewBox="0 0 600 ${blocks.length*40}" preserveAspectRatio="none"></svg></div>
          <div class="diagram-hint">Select a block to inspect its VHDL or memory data.</div>
        </div>
        <aside class="probe">
          <div class="sample inset"><canvas width="320" height="240"></canvas></div>
          <fieldset><legend>Block inspector</legend>
            <h3></h3><p></p>
            <button class="raised"></button>
          </fieldset>
        </aside>
      </div>`;
    const grid=host.querySelector('.blocks');
    const wires=grid.querySelector('svg');
    const connections = links.map(([a,b])=>{
      const x=i=>100+200*(i%3), y=i=>60+120*Math.floor(i/3);
      const p=document.createElementNS('http://www.w3.org/2000/svg','path');
      const mid = (y(a)+y(b))/2;
      p.setAttribute('d',`M${x(a)},${y(a)} V${mid} H${x(b)} V${y(b)}`);
      wires.append(p);
      return p;
    });
    const probe=host.querySelector('.probe');
    const buttons=blocks.map(([name,value],index)=>{
      const button=document.createElement('button');
      button.innerHTML='<b>'+name+'</b><span>'+(typeof value==='string'?value:'')+'</span>';
      button.onclick=()=>select(index);
      grid.append(button);
      return button;
    });
    function select(index) {
      const [name,,file,line,info]=blocks[index];
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
      connections.forEach((p,i)=>p.classList.toggle('selected',links[i].includes(index)));
      probe.querySelector('h3').textContent=name;
      probe.querySelector('p').textContent=info;
      const source=probe.querySelector('button');
      source.textContent=file+'  ↗';
      source.onclick=()=>openSource((troll?'screensaver/':'')+file,line);
    }
    select(troll?5:10);
    const sample=probe.querySelector('canvas').getContext('2d');
    sample.imageSmoothingEnabled=false;
    return (fpga,running)=>{
      grid.classList.toggle('flow',running);
      sample.drawImage(video,0,0,320,240);
      blocks.forEach(([,val],i)=>{
        if (typeof val !== 'function') return;
        const next=val(fpga), el=buttons[i].lastChild;
        if (el.textContent!==next) el.textContent=next;
      });
    };
  }

  // Read Xilinx .bit header fields a through e. Only e is programming data.
  function unpack(data) {
    const raw=atob(data);
    const word=n=>raw.charCodeAt(n)*256+raw.charCodeAt(n+1);
    let offset=4+word(0);
    const header={};
    for (const key of ['a','b','c','d']) {
      if(raw[offset++]!==key) throw Error('Invalid bitstream header');
      const length=word(offset);
      header[key]=raw.slice(offset+2,offset+1+length);
      offset+=2+length;
    }
    const length=word(offset+1)*65536+word(offset+3);
    if(raw[offset]!=='e'||offset+5+length!==raw.length) throw Error('Invalid payload');
    const bytes=raw.slice(offset+5);
    return {header,bytes};
  }

  function programming(host,troll,data) {
    const {header,bytes}=unpack(data);
    const file=troll?'screensaver.bit':'ves_toplevel.bit';
    const stages=[
      ['VHDL sources','Design',troll?'Four VHDL files connect the motion, VGA timing and clock logic. A separate COE file stores the 200 × 175 sprite.':'Fifteen VHDL files describe the design, with a COE file for the sprite. The UCF file connects the ports to pins on the board.'],
      ['Xilinx ISE','Synthesize','Synthesis turns the VHDL processes into registers and combinational logic. The generated ROM connects the sprite bytes to the FPGA’s block RAM.'],
      ['Place & route','Implement',troll?'ISE assigns the circuit to the Spartan-3E and connects its clock, reset and VGA signals to 12 pins.':'The final ISE build used 407 of 4,656 slices and 15 of 20 block RAMs. All 43 external signals were assigned to pins.'],
      ['BitGen','Bitstream','ISE writes the configuration into '+file+'. The first bytes identify the device, design and build date. The remaining payload is shown here in file order.'],
      ['Adept / JTAG','Program','Digilent Adept sends the configuration through JTAG. This browser replay reads the original payload at an illustrative speed. It never connects to hardware.']
    ];
    host.innerHTML=`
      <div class="programming">
        <div class="stages"></div>
        <div class="stage-info inset"></div>
        <div class="program-body">
          <div class="payload inset">
            <div class="diagram-header"><b>${file}</b><span>Payload in file order</span></div>
            <canvas width="512" height="${Math.ceil(bytes.length/512)}" aria-label="Configuration payload, one pixel per byte"></canvas>
            <code></code>
          </div>
          <div class="build-panel">
            <fieldset><legend>Original build</legend>
              <dl><dt>Design</dt><dd>${header.a.split(';')[0]}</dd><dt>Device</dt><dd>${header.b}</dd>
              <dt>Built</dt><dd>${header.c} · ${header.d}</dd><dt>Payload</dt><dd>${bytes.length.toLocaleString('en-US')} bytes</dd></dl>
              <button class="raised" data-action="bit">Save ${file}</button>
            </fieldset>
            <fieldset><legend>Programming replay</legend>
              <div class="bar inset"><i></i></div><div class="build-progress"></div>
              <button class="raised replay">Replay programming</button>
            </fieldset>
            <small>Each pixel shows one byte in file order. Brighter pixels have higher values. This replay runs at an illustrative speed.</small>
          </div>
        </div>
      </div>`;
    const get=q=>host.querySelector(q);
    const canvas=get('canvas'),ctx=canvas.getContext('2d');
    const image=ctx.createImageData(canvas.width,canvas.height);
    for(let i=0;i<bytes.length;i++){
      const value=bytes.charCodeAt(i);
      image.data.set([16+value*.55,39+value*.83,71+value*.7,255],4*i);
    }
    function select(index){
      const info=stages[index][2];
      get('.stage-info').textContent=info;
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',index===i));
    }
    const buttons=stages.map(([title,label],i)=>{
      const b=document.createElement('button');
      b.innerHTML='<span>'+(i+1)+' · '+label+'</span><b>'+title+'</b>';
      b.onclick=()=>select(i);
      get('.stages').append(b);
      return b;
    });
    let frame;
    const replay=get('.replay');
    function show(t){
      const index=Math.floor(t*bytes.length);
      const row=Math.floor(index/canvas.width);
      ctx.fillStyle='#07132a';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.putImageData(image,0,0,0,0,canvas.width,row+1);
      ctx.fillRect(index%canvas.width,row,canvas.width,1);
      if(t<1){
        ctx.fillStyle='#ffdb44';
        ctx.fillRect(0,row,canvas.width,3);
      }
      const cursor=Math.max(0,index-16);
      const chunk=Array.from(bytes.slice(cursor,cursor+16),b=>hex(b.charCodeAt(0))).join(' ');
      get('.payload code').textContent='0x'+cursor.toString(16).padStart(6,'0').toUpperCase()+'  '+chunk;
      get('.bar i').style.width=(t*100)+'%';
      get('.build-progress').textContent=(t===1?'DONE':'JTAG')+'  ·  '+index.toLocaleString('en-US')+' bytes  ·  '+Math.floor(t*100)+'%';
      replay.textContent=t===1?'Replay programming':'Skip to end';
    }
    replay.onclick=()=>{
      if(frame) { cancelAnimationFrame(frame); frame=null; show(1); return; }
      const start=performance.now();
      select(4);
      function run(now){
        if (!canvas.isConnected) return;
        const t=Math.min(1,(now-start)/6000);
        show(t);
        frame=t===1?null:requestAnimationFrame(run);
      }
      frame=requestAnimationFrame(run);
    };
    select(2);
    show(1);
  }
  globalThis.createLogicView = (host,tab,troll,openSource,video,data) =>
    tab==='build' ? programming(host,troll,data) : logicDiagram(host,troll,openSource,video);
})();
