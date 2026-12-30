(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const icon = name => '<svg aria-hidden="true" class="icon"><use href="#i-' + name + '"/></svg>';
  const html = (tag, attrs, text) => {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const archive = JSON.parse($('archive').textContent);
  $('archive').remove();
  const hex = value => value.toString(16).padStart(2, '0').toUpperCase();
  const colors = Array.from({length:256}, (_,i) =>
    [Math.round((i >> 5) * 255/7), Math.round((i >> 2 & 7) * 255/7), (i & 3) * 85]);
  const cssColors = colors.map(c => 'rgb(' + c.join(',') + ')');
  const video = $('video'), ctx = video.getContext('2d', {alpha:false});
  let troll = false, fpga, running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last, lastBoard, lastCoords, lastUpdate = 0, logicUpdate, tab = 'design';
  let active, z = 1, frontMenu, sound = true, audio, reportURL;
  const panes = Array.from(document.querySelectorAll('.window'));
  const renderDirection = f => [f.dy<0?'↑':'↓',f.dy<0?'↓':'↑',f.dx>0?'←':'→',f.dx>0?'→':'←'];

  // The ROM coefficients are RGB332, row-major, including the white corners.
  function loadSprite(id, file, width) {
    const data = archive.files[file].split('memory_initialization_vector=')[1].match(/[a-f0-9]{2}/ig);
    if (data.length !== width * 175) throw Error('Invalid ROM length for ' + file);
    const sprite = document.querySelector('.' + id + '-icon');
    const g = sprite.getContext('2d');
    const img = g.createImageData(width,175);
    data.forEach((byte, i) => {
      const [r,g,b] = colors[parseInt(byte,16)];
      img.data.set([r,g,b,255], i*4);
    });
    g.putImageData(img,0,0);
    return sprite;
  }
  const smile = loadSprite('smile','smile_175x175.coe',175);
  const face = loadSprite('troll','screensaver/trollface.coe',200);

  function drawBoard() {
    // The fine traces are decorative. FPGA View contains the actual assignments.
    let lines = '';
    for (let n=0; n<28; n++) {
      const x = 10 + n*11, bend = n%5 * 3, right = (n%2 ? -1 : 1) * 20;
      lines += '<path d="M'+x+' 0v'+(38+bend)+'l'+right+' 20v30l'+(-right)+' 20v85l'+right+' 20v72"/>';
      lines += '<circle cx="'+x+'" cy="'+(110+bend)+'" r="2"/>';
    }
    $('board').insertAdjacentHTML('afterbegin','<svg class="traces" aria-hidden="true" viewBox="0 0 320 280" preserveAspectRatio="none" fill="none" stroke="#6bd18f" opacity=".23" stroke-width="1.25">' + lines + '</svg>');
    const segments = ['M4 1h16l-3 3H7Z','M21 2v15l-3 2V5Z','M21 38V23l-3-2v14Z','M4 39h16l-3-3H7Z',
      'M3 38V23l3-2v14Z','M3 2v15l3 2V5Z','M4 20l3-1.7h10l3 1.7-3 1.7H7Z'];
    $('display').innerHTML = ('<svg viewBox="0 0 24 40">' + segments.map(d=>'<path d="'+d+'"/>').join('')+'</svg>').repeat(4);
    for (let i=7; i>=0; i--) {
      const desc = ['Unused','Manual motion','Solid color','Unused','Unused','Unused','Unused','Hold reset'][i];
      const sw = html('button',{role:'switch','aria-label':'SW'+i+' · '+desc,title:'SW'+i+' · '+desc});
      sw.innerHTML = '<i class="indicator"></i><span class="slide"></span>SW'+i;
      sw.onclick = () => setSwitches(fpga.switches ^ (1<<i));
      $('bank').append(sw);
    }
    for (let i=3; i>=0; i--) {
      const btn = html('button',{'aria-label':'BTN'+i});
      btn.innerHTML = '<span class="keycap"><b></b></span>BTN'+i;
      btn.onclick = () => press(i);
      $('buttons').append(btn);
    }
  }

  function refreshBoard(reset) {
    const key = [troll,fpga.switches,fpga.leds,fpga.color1,fpga.color2,fpga.dx,fpga.dy,reset].join(':');
    if (key === lastBoard) return;
    lastBoard = key;
    const masks = fpga.segments;
    Array.from($('display').children).forEach((digit,i)=>{
      Array.from(digit.children).forEach((bar,j)=>bar.classList.toggle('on', !(masks[i] & (1<<j))));
    });
    const word = reset ? '0000' : hex(fpga.color1) + hex(fpga.color2);
    $('display').title = troll ? 'Display disconnected' : 'Color register pair · ' + word;
    $('display').setAttribute('aria-label', $('display').title);
    Array.from($('bank').children).forEach((sw,i)=>{
      sw.disabled = troll;
      sw.setAttribute('aria-checked', Boolean(fpga.switches & (128>>i)));
      sw.firstChild.classList.toggle('lit', Boolean(fpga.leds & (128>>i)));
    });
    const arrows = renderDirection(fpga);
    Array.from($('buttons').children).forEach((btn,i)=>{
      btn.disabled = troll ? !!i : reset;
      btn.querySelector('b').textContent = troll ? (i?'–':'↺') : arrows[i];
      btn.title = 'BTN'+(3-i)+' · '+(troll ? (i?'Disconnected':'Reset') : 'Steer '+arrows[i]+' (manual)');
      btn.setAttribute('aria-label',btn.title);
    });
    $('pattern').disabled = $('motion').disabled = reset || troll;
    $('pattern').value = troll ? 'blue' : String(fpga.switches>>2 & 1);
    $('motion').value = String(fpga.switches>>1 & 1);
  }

  function render(now = performance.now(), force = true) {
    const reset = !!(fpga.switches & 128);
    ctx.fillStyle = reset ? 'black' : cssColors[fpga.color1];
    ctx.fillRect(0,0,video.width,video.height);
    if (!reset) {
      if (!troll && (fpga.leds >> 6) === 3) {
        ctx.fillStyle = cssColors[fpga.color2];
        for (let x=0; x<800; x+=80) ctx.fillRect(x,0,40,600);
      }
      // A negative step wraps to 1023 for a single bounce clock at the edge.
      // Hold the edge pixel on screen, leaving the real counters in FPGA View.
      const edge = a => a === 1023 ? 0 : a;
      ctx.drawImage(troll ? face : smile, edge(fpga.x),edge(fpga.y));
    }
    if (!force && now-lastUpdate < 50) return;
    lastUpdate = now;
    refreshBoard(reset);
    const coords = 'X: '+String(fpga.x).padStart(3,'0')+'   Y: '+String(fpga.y).padStart(3,'0');
    if (coords !== lastCoords) $('coords').textContent = lastCoords = coords;
    if (!$('logic').hidden && logicUpdate) logicUpdate(fpga,running && !reset);
  }

  function updatePlayback() {
    const reset = !!(fpga.switches & 128);
    $('state').firstChild.className = reset ? 'reset' : running ? '' : 'paused';
    $('state').lastChild.textContent = reset ? 'In reset' : running ? 'Running' : 'Paused';
    for (const id of ['play','logic-play']) $(id).innerHTML = running ? icon('pause')+'Pause' : icon('play')+'Play';
    last = performance.now();
    render();
  }
  function setSwitches(value) {
    fpga.setSwitches(value);
    updatePlayback();
  }
  function press(index) {
    if (!troll && !(fpga.switches & 128)) fpga.setSwitches(fpga.switches | 2);
    fpga.press(index);
    const key = $('buttons').children[3-index];
    key.classList.add('down');
    setTimeout(()=>key.classList.remove('down'),125);
    render();
  }
  function step() {
    running = false;
    fpga.advance(troll ? 800*521/25e6 : 1056*628/40e6);
    updatePlayback();
  }
  function loadProgram(name, demo=true) {
    troll = name === 'troll';
    fpga = troll ? new ScreenSaver() : new FPGA();
    // Open on an actual frame with the sprite in view and both colors loaded.
    // Reset always returns to the first clock of a fresh circuit.
    if (demo) fpga.advance(troll ? 1 : 126.55);
    video.width = troll ? 640 : 800;
    video.height = troll ? 480 : 600;
    $('geometry').textContent = video.width+' × '+video.height+' @ 60 Hz';
    video.setAttribute('aria-label',troll?'Trollface screensaver VGA output':'Smiley SVGA output');
    $('program').value = name;
    lastBoard = null;
    // A minimized inspector can be reopened from its taskbar button.
    if (!$('task-logic').hidden) setTab(tab);
    updatePlayback();
  }
  function animate(now) {
    if (running && (!$('simulator').hidden || !$('logic').hidden)) {
      fpga.advance(Math.min(0.25,(now-last)/1000)*Number($('speed').value));
      render(now,false);
    }
    last = now;
    requestAnimationFrame(animate);
  }
  document.addEventListener('visibilitychange',()=>last=performance.now());
  $('program').onchange = e=>loadProgram(e.target.value);
  $('pattern').onchange = e=>setSwitches((fpga.switches & ~4) | Number(e.target.value)<<2);
  $('motion').onchange = e=>setSwitches((fpga.switches & ~2) | Number(e.target.value)<<1);
  $('scanlines').onchange = ()=>$('glass').classList.toggle('scanlines',$('scanlines').checked);
  // Give focus back to the simulator after choosing a mode with the mouse.
  document.querySelectorAll('#simulator select').forEach(select=>{
    select.addEventListener('change',()=>{ if (!select.matches(':focus-visible')) select.blur(); });
  });
  $('video').ondblclick = () => fullscreen();
  async function fullscreen() {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (document.body.classList.contains('fullview')) return document.body.classList.remove('fullview');
    try { await $('glass').requestFullscreen(); }
    catch { document.body.classList.add('fullview'); }
  }
  $('glass').onclick = () => {
    if (document.body.classList.contains('fullview')) fullscreen();
  };

  // Classic overlapping desktop windows. Maximizing and minimizing preserve state.
  function activate(win) {
    if (!win) return;
    active = win;
    if (z>170) {
      z=1;
      panes.sort((a,b)=>Number(a.style.zIndex)-Number(b.style.zIndex)).forEach(p=>p.style.zIndex=++z);
    }
    win.style.zIndex = ++z;
    win.hidden = $('task-'+win.id).hidden = false;
    for (const p of panes) {
      p.classList.toggle('active',p===win);
      $('task-'+p.id).classList.toggle('pressed',p===win);
    }
  }
  function hide(win,close=false) {
    win.hidden = true;
    $('task-'+win.id).classList.remove('pressed');
    if (close) $('task-'+win.id).hidden = true;
    active = null;
    activate(panes.filter(p=>!p.hidden).sort((a,b)=>b.style.zIndex-a.style.zIndex)[0]);
  }
  function maximize(win) {
    if (innerWidth<=724 || win.id==='notes') return;
    win.classList.toggle('maximized');
    win.querySelector('.max').setAttribute('aria-label',win.classList.contains('maximized')?'Restore':'Maximize');
  }
  function prepareWindow(win) {
    const task = html('button',{id:'task-'+win.id,class:'raised'});
    task.innerHTML = icon(win.id)+'<span>'+win.querySelector('h1').textContent.split(' —')[0]+'</span>';
    task.hidden = win.hidden;
    task.onclick = ()=>{
      if (active===win) return hide(win);
      activate(win);
      if (win.id==='logic') render();
    };
    $('tasks').append(task);
    const title = win.querySelector('.title');
    const ctl = html('div',{class:'winctl'});
    const actions = {min:['Minimize',()=>hide(win)],max:['Maximize',()=>maximize(win)],close:['Close',()=>hide(win,true)]};
    for (const [key,[label,run]] of Object.entries(actions)) {
      if (key==='max' && win.id==='notes') continue;
      const button = html('button',{class:'raised '+key,'aria-label':label,title:label});
      button.onclick = run;
      ctl.append(button);
    }
    title.append(ctl);
    win.addEventListener('pointerdown',()=>{ if (win!==active) activate(win); });
    title.ondblclick = e=>{ if (!e.target.closest('button')) maximize(win); };
    title.onpointerdown = e=>{
      if (innerWidth<=724 || e.target.closest('button') || win.classList.contains('maximized') || e.button) return;
      const r=win.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
      title.setPointerCapture(e.pointerId);
      title.onpointermove = move=>{
        win.style.transform = 'none';
        win.style.left = Math.max(0,Math.min(innerWidth-r.width,move.clientX-x))+'px';
        win.style.top = Math.max(0,Math.min($('desktop').clientHeight-r.height,move.clientY-y))+'px';
      };
      title.onlostpointercapture = ()=>title.onpointermove=null;
    };
  }
  window.addEventListener('resize',()=>{
    for(const p of panes) p.style.transform = p.style.left = p.style.top = '';
    closeMenu();
  });

  // File browser. Insert source as text so markup in comments stays inert.
  let currentFile;
  const names = Object.keys(archive.files);
  for (const alternate of [false,true]) {
    const group = alternate ? 'Trollface' : 'Video Effects';
    const label = html('b',{});
    label.innerHTML = icon('source')+group;
    $('tree').append(label);
    const optgroup = html('optgroup',{label:group});
    $('files').append(optgroup);
    for (const name of names.filter(n=>n.includes('/')===alternate)) {
      const file = name.split('/').pop();
      const button = html('button',{'data-file':name});
      button.innerHTML = icon('notes')+file;
      button.onclick = ()=>openSource(name);
      $('tree').append(button);
      optgroup.append(new Option(file,name));
    }
  }
  function openSource(name,lineNo=0) {
    name ||= troll?'screensaver/ScreenSaver.vhd':'VES_TopLevel.vhd';
    currentFile = $('files').value = name;
    const contents = archive.files[name].replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n');
    const vhdl = name.endsWith('.vhd'), ucf = name.endsWith('.ucf');
    const token = /(--.*)|("[^"]*"|'[01]'|\b\d+\b)|\b(library|use|entity|end|is|architecture|of|signal|constant|variable|if|then|else|elsif|process|begin|case|when|others|downto|to|in|out|inout|component|port|map|generic|rising_edge|not|and|or|xor|type|range|function|return|package|body|all)\b/gi;
    const pre = $('code').firstChild;
    const fragment = document.createDocumentFragment();
    contents.forEach((line,i)=>{
      const span = html('span',{class:'line'+(i+1===lineNo?' highlight':'')});
      if(vhdl || ucf) {
        let pos=0;
        for (const m of line.matchAll(vhdl ? token : /(#.*)|("[^"]*")|\b(NET|LOC)\b/g)) {
          span.append(line.slice(pos,m.index),html('span',{class:m[1]?'comment':m[2]?'literal':'keyword'},m[0]));
          pos = m.index + m[0].length;
        }
        span.append(line.slice(pos));
      } else span.textContent = line;
      fragment.append(span);
    });
    pre.replaceChildren(fragment);
    $('tree').querySelectorAll('button').forEach(b=>b.setAttribute('aria-current',b.dataset.file===name));
    $('file-details').textContent = (name.includes('/')?'Trollface':'Video Effects')+'  /  '+name.split('/').pop();
    $('line-count').textContent = contents.length+' lines';
    activate($('source'));
    $('code').scrollTo(0,0);
    if (lineNo) pre.children[lineNo-1]?.scrollIntoView({block:'center'});
    $('tree').querySelector('[aria-current=true]').scrollIntoView({block:'nearest'});
  }
  $('files').onchange = e=>openSource(e.target.value);
  $('copy').onclick = async ()=>{
    try {
      await navigator.clipboard.writeText(archive.files[currentFile]);
    } catch {
      const field = html('textarea',{});
      field.value = archive.files[currentFile];
      document.body.append(field);
      field.select();
      const copied = document.execCommand('copy');
      field.remove();
      if (!copied) { getSelection().selectAllChildren($('code').firstChild); return; }
    }
    $('copy').textContent = 'Copied';
    setTimeout(()=>$('copy').textContent='Copy',1100);
  };
  function download(blob,filename) {
    const url=URL.createObjectURL(blob), link=html('a',{href:url,download:filename});
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  $('save').onclick = ()=>{
    // The two Xilinx constraint files contain a Windows-1252 ellipsis.
    const text = archive.files[currentFile];
    const data = currentFile.endsWith('.ucf')
      ? Uint8Array.from(text, c=>c==='…' ? 0x85 : c.charCodeAt(0)) : text;
    download(new Blob([data],{type:'text/plain'}),currentFile.split('/').pop());
  };
  function binary(data,type) {
    const raw=atob(data);
    const bytes=new Uint8Array(raw.length);
    for(let i=0;i<bytes.length;i++) bytes[i]=raw.charCodeAt(i);
    return new Blob([bytes],{type});
  }
  function report() {
    reportURL ||= URL.createObjectURL(binary(archive.report,'application/pdf'));
    const link = html('a',{href:reportURL,target:'_blank',rel:'noopener'});
    link.click();
  }
  function setTab(name) {
    tab=name;
    for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed',b.dataset.tab===tab);
    const host=$('schematic');
    host.replaceChildren();
    host.scrollTop=0;
    logicUpdate = tab==='pins' ? createPinView(host,troll,openSource)
      : createLogicView(host,tab,troll,openSource,video,troll ? archive.trollbit : archive.bitstream);
    render();
  }
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));

  function clickSound() {
    if (!sound || !window.AudioContext) return;
    audio ||= new AudioContext();
    const osc=audio.createOscillator(), vol=audio.createGain(), t=audio.currentTime;
    osc.type='triangle';
    osc.frequency.setValueAtTime(680,t);
    osc.frequency.exponentialRampToValueAtTime(180,t+.025);
    vol.gain.setValueAtTime(.065,t);
    vol.gain.exponentialRampToValueAtTime(.0001,t+.03);
    osc.connect(vol).connect(audio.destination);
    osc.start(t); osc.stop(t+.032);
  }
  const actions = {
    play:()=>{ running=!running; updatePlayback(); },
    step, reset:()=>loadProgram(troll?'troll':'smile',false), fullscreen,
    simulator:()=>activate($('simulator')),
    smile:()=>{ if(troll) loadProgram('smile'); activate($('simulator')); },
    troll:()=>{ if(!troll) loadProgram('troll'); activate($('simulator')); },
    source:()=>openSource(), report,
    notes:()=>activate($('notes')),
    logic:()=>{ activate($('logic')); setTab(tab); },
    dismiss:()=>hide(active,true),
    scanlines:()=>$('scanlines').click(),
    sound:()=>{
      sound=!sound;
      $('sound').innerHTML=icon(sound?'volume':'silent');
      $('sound').setAttribute('aria-pressed',sound);
      $('sound').title=(sound?'Mute':'Enable')+' button sounds';
      clickSound();
    },
    bit:()=>download(binary(troll ? archive.trollbit : archive.bitstream,'application/octet-stream'),troll ? 'screensaver.bit' : 'ves_toplevel.bit'),
    pdf:()=>download(binary(archive.report,'application/pdf'),'Erik_ECE4401_Project_Report.pdf')
  };
  function menuItems() {
    return {
      start:[['smile','Video Effects Simulator','simulator'],['troll','Trollface','troll'],null,['source','Source Code','source'],['logic','FPGA View','logic'],['report','Project Report','report'],['notes','Read Me','notes']],
      file:[['source','Source Code','source','C'],['report','Project Report','report'],['pdf','Save Report…'],['bit','Save Bitstream…'],null,['dismiss','Close']],
      view:[['logic','FPGA View','logic','V'],['scanlines','Scanlines',$('scanlines').checked?'check':''],['fullscreen','Full Screen','screen','F']],
      simulation:[['play',running?'Pause':'Play',running?'pause':'play','Space'],['step','Step Frame','step','.'],['reset','Reset','reset','R'],null,
        ['smile','Video Effects',troll?'':'check'],['troll','Trollface',troll?'check':'']],
      help:[['notes','About & Controls','help'],['report','Project Report','report']]
    };
  }
  function closeMenu() {
    frontMenu?.classList.remove('pressed');
    frontMenu?.setAttribute('aria-expanded','false');
    frontMenu=null;
    $('menu').hidden=true;
  }
  function showMenu(b) {
    const previous=frontMenu;
    closeMenu();
    if (previous===b) return;
    const type=b.dataset.menu, menu=$('menu');
    frontMenu=b;
    b.classList.add('pressed');
    b.setAttribute('aria-expanded','true');
    menu.replaceChildren();
    menu.dataset.type=type;
    for (const row of menuItems()[type]) {
      if (!row) { menu.append(html('hr',{})); continue; }
      const [id,label,img,key]=row;
      const item=html('button',{'data-action':id});
      if (img==='troll') {
        const pic=face.cloneNode();
        pic.getContext('2d').drawImage(face,0,0);
        item.append(pic);
      } else if (img && img!=='check') item.innerHTML=icon(img);
      else item.append(html('span',{class:'mark'},img?'✓':''));
      item.append(label,html('span',{class:'key'},key || ''));
      menu.append(item);
    }
    menu.hidden=false;
    const r=b.getBoundingClientRect();
    menu.style.left=Math.max(0,Math.min(innerWidth-menu.offsetWidth,r.left))+'px';
    menu.style.top=Math.max(0, type==='start'?r.top-menu.offsetHeight:Math.min(r.bottom,innerHeight-menu.offsetHeight-42))+'px';
  }
  document.addEventListener('pointerdown',e=>{
    if (!e.target.closest('#menu,[data-menu]')) closeMenu();
    if (e.target.closest('button:not(:disabled),select') && !e.target.closest('#sound')) clickSound();
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if (!b) return;
    if (b.dataset.menu) showMenu(b);
    if (b.dataset.action) { closeMenu(); actions[b.dataset.action](); }
    if (e.detail) b.blur();
  });
  document.addEventListener('keydown',e=>{
    if (e.ctrlKey||e.metaKey||e.altKey) return;
    if (e.key==='Escape') {
      if (frontMenu) return closeMenu();
      if (document.body.classList.contains('fullview')) return fullscreen();
      if (active && active!==$('simulator')) hide(active,true);
      return;
    }
    if (e.defaultPrevented || e.target.matches('select,input') || (e.key===' ' && e.target.closest('button:focus-visible'))) return;
    if (frontMenu || (active!==$('simulator') && active!==$('logic'))) return;
    const map = {' ':'play','.':'step',r:'reset',c:'source',v:'logic',f:'fullscreen'};
    const action = map[e.key.toLowerCase()];
    if (action) {
      if ((document.fullscreenElement || document.body.classList.contains('fullview')) && ['logic','source'].includes(action)) return;
      e.preventDefault();
      if (!e.repeat || action==='step') actions[action]();
    }
    if (troll || (fpga.switches&128)) return;
    const dirs={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'};
    if (Object.hasOwn(dirs,e.key)) {
      e.preventDefault();
      if (!e.repeat) press(3-renderDirection(fpga).indexOf(dirs[e.key]));
    }
  });
  function clock() {
    const now = new Date();
    $('clock').textContent=now.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
    $('clock').title=now.toLocaleDateString(undefined,{dateStyle:'full'});
  }
  clock();
  setInterval(clock,10000);
  panes.forEach(prepareWindow);
  activate($('simulator'));
  drawBoard();
  loadProgram('smile');
  requestAnimationFrame(animate);
})();
