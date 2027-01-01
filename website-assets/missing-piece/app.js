// Old homepage addresses that moved to other pages
(() => { const to = {"#fit-call": "/contact", "#fold-fit": "/contact", "#fold-reach": "/contact", "#reach-fit": "/contact", "#reach-speak": "/contact", "#speaking-inquiry": "/contact", "#fold-speaking": "/contact", "#note": "/contact#about", "#fold-note": "/contact#about", "#fold-record": "/contact#about"}[location.hash]; if (to) location.replace(to); })();
(() => {
  const $ = id => document.getElementById(id), B = document.body;
  const arts = [...document.querySelectorAll('#simple > article')], steps = [...document.querySelectorAll('#steps article')];
  [...arts, ...steps].forEach(a => a.style.setProperty('--c', a.dataset.c));
  document.addEventListener('click', e => { // "Click For More Solutions"
    if (!e.target.closest('.more')) return;
    if (B.classList.contains('live')) go(1); else { $('steps').focus({ preventScroll: true }); $('steps').scrollIntoView(); }
  });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = $('sky');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return; // the simple version is already on the page

  const VS = `
    attribute vec3 aA; attribute vec3 aB; attribute vec3 aD; attribute vec3 aC; attribute vec3 aE; attribute vec3 aR;
    // cloud, first puzzle, second puzzle, colour 1, colour 2, (piece in puzzle 1, random, piece in puzzle 2)
    uniform float uForm, uLevel, uTime, uScale, uDpr, uStarT; uniform vec2 uRot, uView, uMid; uniform vec4 uStar; uniform vec4 uP[7]; uniform vec4 uQ[7];
    varying vec3 vC; varying float vA;
    vec3 turn(vec3 p, vec2 r){
      float c=cos(r.y), s=sin(r.y); p=vec3(c*p.x+s*p.z, p.y, c*p.z-s*p.x);
      c=cos(r.x); s=sin(r.x); return vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z);
    }
    void main(){
      float r=aR.y, t=uTime; vec3 p; vC=aC;
      if(aR.x>8.5){ // shooting star
        float g=uStarT-r*.3; vec2 px=uStar.xy+uStar.zw*g;
        vA=(uStarT>0.&&uStarT<1.)?(1.-r)*(1.-r)*.85*sin(3.14159*uStarT):0.;
        gl_Position=vec4(px/uView*vec2(2.,-2.)+vec2(-1.,1.),0.,1.); gl_PointSize=(2.3-1.3*r)*uDpr; return;
      }
      if(aR.x>7.5){
        p=aA+vec3(sin(t*.07+r*40.)*.3, cos(t*.06+r*70.)*.3, 0.); vA=.16+.3*r;
        vC=mix(vec3(.75,.76,.85), aC, .5);
      } else {
        vec4 st=vec4(0.), su=vec4(0.);
        for(int i=0;i<7;i++){ if(abs(float(i)-aR.x)<.5) st=uP[i]; if(abs(float(i)-aR.z)<.5) su=uQ[i]; }
        vec3 a=turn(aA*(1.+.025*sin(t*.5+r*20.)), vec2(.22*cos(t*.21), .2+.55*sin(t*.27)));
        float m=clamp((uLevel-r*.4)/.6,0.,1.); m=m*m*(3.-2.*m);
        vec3 b=mix(aB+st.xyz, aD+su.xyz, m); float n=sin(m*3.14159); b+=n*vec3(.28*sin(r*60.),.28*cos(r*90.),.5); b.z+=.018*sin(t*.9+r*30.);
        float k=clamp((uForm-r*.45)/.55,0.,1.); k=k*k*(3.-2.*k);
        p=mix(a,b,k); float w=sin(k*3.14159); p+=w*vec3(.45*sin(r*50.),.45*cos(r*80.),.8);
        vec3 col=mix(aC,aE,m);
        vA=mix(aR.x>5.5?0.:.35+.6*fract(r*17.), mix(st.w,su.w,m)*(.7+.3*fract(r*13.)), k);
        vC=mix(mix(vec3(.92,.92,.96), aC, .55), col, k);
      }
      vec3 q=turn(p,uRot); float d=7./(7.-q.z);
      vec2 px=uMid+q.xy*vec2(1.,-1.)*uScale*d;
      gl_Position=vec4(px/uView*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      gl_PointSize=(1.5+1.8*fract(r*29.))*uDpr*d;
    }`;
  const FS = `precision mediump float; varying vec3 vC; varying float vA;
    void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vC, vA*(1.-smoothstep(.3,.5,d))); }`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const U = n => gl.getUniformLocation(pr, n);
  const u = { form: U('uForm'), level: U('uLevel'), star: U('uStar'), starT: U('uStarT'), q: U('uQ'), time: U('uTime'), scale: U('uScale'), dpr: U('uDpr'), rot: U('uRot'), view: U('uView'), mid: U('uMid'), p: U('uP') };
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(.047, .047, .094, 1);

  // ---- puzzle shape: every inside edge has one knob that belongs to one of its two pieces
  const KR = .125, KC = .09; // knob radius and how far its centre sits past the edge
  let W, H, dpr, count = 0, shape = '';
  function outline(c, r, cols, rows, one) {
    const pts = [], cx = one ? 0 : c - (cols - 1) / 2, cy = one ? 0 : (rows - 1) / 2 - r;
    const side = (ax, ay, bx, by, s) => { // s: +1 knob out, -1 knob in, 0 flat
      const dx = bx - ax, dy = by - ay, nx = dy, ny = -dx;
      const add = (t, o) => pts.push([cx + ax + dx * t + nx * o, cy + ay + dy * t + ny * o]);
      if (!s) { for (let i = 0; i < 40; i++) add(i / 40, 0); return; }
      const h = Math.sqrt(KR * KR - KC * KC), a0 = Math.atan2(-KC, -h);
      for (let i = 0; i < 16; i++) add((.5 - h) * i / 16, 0);
      const from = a0, to = -3 * Math.PI - a0; // the long way round
      for (let i = 0; i <= 30; i++) { const a = from + (to - from) * i / 30; add(.5 + KR * Math.cos(a), s * (KC + KR * Math.sin(a))); }
      for (let i = 0; i < 16; i++) add(.5 + h + (.5 - h) * i / 16, 0);
    };
    const v = (c, r) => (c + r) % 2 ? 1 : -1;      // knob direction on the right edge of a cell
    const h = (c, r) => (c + r) % 2 ? -1 : 1;      // knob direction on the bottom edge of a cell
    if (one) { side(-.5, .5, -.5, -.5, -1); side(-.5, -.5, .5, -.5, 1); side(.5, -.5, .5, .5, 1); side(.5, .5, -.5, .5, -1); return { pts, cx, cy }; }
    side(-.5, .5, -.5, -.5, c ? -v(c - 1, r) : 0);            // left, going down
    side(-.5, -.5, .5, -.5, r < rows - 1 ? h(c, r) : 0);      // bottom
    side(.5, -.5, .5, .5, c < cols - 1 ? v(c, r) : 0);        // right, going up
    side(.5, .5, -.5, .5, r ? -h(c, r - 1) : 0);              // top
    return { pts, cx, cy };
  }
  // going round counter-clockwise, (dy,-dx) points out of the piece
  const inside = (pts, x, y) => {
    let k = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [a, b] = pts[i], [c, d] = pts[j];
      if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) k = !k;
    }
    return k;
  };
  function build() {
    const small = W < 721, line = small ? 900 : 1500, fill = small ? 900 : 1700, air = small ? 260 : 620, out = [];
    const rgb = x => [1, 3, 5].map(k => parseInt(x.substr(k, 2), 16) / 255), none = [0, 0, 0];
    const push = (a, b, d, c, e, i, r, j) => out.push(...a, ...b, ...d, ...c, ...e, i, r, j);
    for (let k = 0; k < 90; k++) push(none, none, none, [.95, .97, 1], none, 9, k / 90, 9); // the shooting star, drawn first so it stays behind
    for (let k = 0; k < air; k++) push([(Math.random() - .5) * 11, (Math.random() - .5) * 8, -Math.random() * 4 + .5], none, none, [.6, .75, .8], none, 8, Math.random(), 8);
    const big = outline(0, 0, 1, 1, true).pts, G = 2.05;
    const cloud = () => { // one large piece, with some dots drifting loose
      const k = Math.random(), z = (Math.random() - .5) * .45; let x, y;
      if (k < .36) { const q = big[Math.floor(Math.random() * big.length)]; x = q[0] + (Math.random() - .5) * .03; y = q[1] + (Math.random() - .5) * .03; }
      else do { x = (Math.random() - .5) * 1.5; y = (Math.random() - .5) * 1.5; } while (!inside(big, x, y));
      const f = k > .88 ? 1 + Math.random() * .5 : 1; return [x * G * f, y * G * f, z * (k > .88 ? 4 : 1)];
    };
    const spots = (L, i) => { // dots for one piece: edge first, then the middle
      const o = outline(i % L.cols, Math.floor(i / L.cols), L.cols, L.rows), pts = [], n = o.pts.length, len = []; let T = 0;
      L.cells[i] = { cx: o.cx, cy: o.cy };
      for (let k = 0; k < n; k++) { const a = o.pts[k], b = o.pts[(k + 1) % n]; T += Math.hypot(b[0] - a[0], b[1] - a[1]); len.push(T); }
      const j = () => (Math.random() - .5) * .012, z = () => (Math.random() - .5) * .1;
      for (let k = 0, s = 0; k < line; k++) {
        const d = T * k / line; while (len[s] < d) s++;
        const a = o.pts[s], b = o.pts[(s + 1) % n], f = Math.random();
        pts.push([a[0] + (b[0] - a[0]) * f + j(), a[1] + (b[1] - a[1]) * f + j(), z()]);
      }
      while (pts.length < line + fill) {
        const X = o.cx + (Math.random() - .5) * 1.5, Y = o.cy + (Math.random() - .5) * 1.5;
        if (inside(o.pts, X, Y) && Math.hypot((X - o.cx) / .46, (Y - o.cy) / L.clear) >= 1) pts.push([X, Y, z()]); // keep the label clear
      }
      return pts;
    };
    for (let i = 0; i < 7; i++) {
      const b = i < 6 && spots(LV[0], i), d = spots(LV[1], i), e = rgb(steps[i].dataset.c), c = i < 6 ? rgb(arts[i].dataset.c) : e;
      d.forEach((p, k) => { const v = k < line ? 1 : .8; push(cloud(), b ? b[k] : [4 + Math.random() * 3, 2.5 + Math.random() * 2, Math.random()], p, c.map(x => x * v), e.map(x => x * v), i, Math.random(), i); });
    }
    count = out.length / 18;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
    ['aA', 'aB', 'aD', 'aC', 'aE', 'aR'].forEach((n, k) => { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 72, k * 12); });
  }
  const buf = gl.createBuffer();

  // ---- state: LV[0] is the six-piece puzzle, LV[1] is the seven AI steps
  const mk = (list, clear) => ({ list, clear, n: list.length, cells: [], seen: new Set(), P: list.map(() => ({ x: 0, y: 0, z: 0, a: 0 })) });
  const LV = [mk(arts, .2), mk(steps, .3)];
  const S = { in: false, lv: 0, lk: 0, open: -1, hover: -1, done: false, form: 0, mx: 0, my: 0, rx: 0, ry: 0, scale: 0, x: 0, y: 0, star: null, next: 4 };
  const wait = (f, ms) => setTimeout(f, calm ? 0 : ms);
  LV.forEach((L, v) => L.btns = L.list.map((a, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-expanded', 'false'); b.className = v ? 'off' : '';
    b.innerHTML = `<span>${v ? i + 1 + '. ' : ''}${a.dataset.name}${v ? `<small>${a.dataset.stage}</small>` : ''}</span>`;
    b.onclick = () => open(i); b.onpointerenter = () => S.hover = i; b.onpointerleave = () => S.hover = -1;
    b.onfocus = () => S.hover = i; b.onblur = () => S.hover = -1;
    $('pieces').append(b); return b;
  }));
  const cur = () => LV[S.lv];
  const tally = () => $('count').innerHTML = S.in ? `${cur().seen.size} of ${cur().n} <span class="wide">${S.lv ? 'steps' : 'pieces'} opened</span>` : '';

  function size() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height);
    const tall = H > W && W < 900, key = tall + ' ' + (W < 721);
    if (key === shape) return; shape = key;
    Object.assign(LV[0], tall ? { cols: 2, rows: 3 } : { cols: 3, rows: 2 }); Object.assign(LV[1], tall ? { cols: 2, rows: 4 } : { cols: 4, rows: 2 });
    build();
  }
  function aim() { // where the shape sits, and how big it is
    const small = W < 721, pw = small ? 0 : Math.min(460, W * .42), { cols, rows } = cur();
    if (!S.in) { const top = small && $('intro').offsetTop; return small ? [W * .5, (112 + top) / 2, Math.min(W * .8, top - 112) / 2.95] : [W * .7, H * .47, Math.min(W * .5, H * .8) / 3]; }
    let l = 0, r = W, t = small ? (S.lv ? 160 : 176) : Math.max(120, H * .18), b = H - (small ? 58 : 66);
    if (S.open >= 0) { if (small) { t = 14; b = H * .34 - 6; } else { r = W - pw; t = 90; } }
    if (S.done) { t = small ? 20 : 90; b = H - (small ? 286 : 240); }
    return [(l + r) / 2, (t + b) / 2, Math.min((r - l) / (cols + (S.lv ? .85 : .5)), (b - t) / (rows + .45), 260)];
  }

  function hideDone() { S.done = false; $('done').hidden = true; B.classList.remove('finished'); }
  function open(i) {
    const L = cur(), a = L.list[i]; S.open = i; S.hover = -1; L.seen.add(i); hideDone();
    $('pbody').style.setProperty('--c', a.dataset.c);
    $('pbody').innerHTML = `<p class="name">${S.lv ? `Step ${i + 1} of 7: ${a.dataset.stage}` : a.dataset.name}</p>${a.innerHTML}${S.lv ? '' : '<p class="note">These stories are examples, not client results.</p>'}`;
    const h = $('pbody').querySelector('h2'); h.id = 'ptitle'; h.tabIndex = -1;
    $('panel').hidden = false; $('panel').scrollTop = 0; B.classList.add('open');
    L.btns.forEach((b, k) => { b.setAttribute('aria-expanded', k === i); });
    $('next').textContent = L.seen.size < L.n ? (S.lv ? 'Next step' : 'Next piece') : 'Finish'; tally();
    h.focus({ preventScroll: true });
  }
  function close() { const b = cur().btns[S.open]; S.open = -1; $('panel').hidden = true; B.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); return b; }
  function shut() {
    if (S.open < 0) return; const b = close(), L = cur();
    if (L.seen.size < L.n) return b.focus({ preventScroll: true });
    S.done = true; const d = $('done'), [h, p] = [d.querySelector('h2'), d.querySelector('p')];
    h.textContent = S.lv ? 'Seven steps. One person answerable for every result.' : 'That’s the whole picture. Yours will look different.';
    p.textContent = S.lv ? 'Not sure where to start? We’ll find your first step together.' : 'Bring the piece you’re stuck on. We’ll talk it through.';
    d.hidden = false; B.classList.add('finished'); h.focus({ preventScroll: true });
  }
  function go(v) { // move between the two puzzles
    if (S.open >= 0) close(); hideDone(); S.hover = -1;
    LV[S.lv].btns.forEach(b => b.classList.add('off')); S.lv = v;
    B.classList.toggle('deep', !!v); $('back').hidden = !v; tally();
    $('pick').textContent = v ? 'Seven steps to put AI to work.' : 'Pick the piece that’s giving you trouble.';
    wait(() => { if (S.lv !== v) return; LV[v].btns.forEach(b => b.classList.remove('off')); LV[v].btns[v ? 0 : 3].focus({ preventScroll: true }); }, 1900);
  }
  $('back').onclick = () => go(0);
  $('close').onclick = shut;
  $('next').onclick = () => { const L = cur(); if (L.seen.size === L.n) return shut(); let i = S.open; do i = (i + 1) % L.n; while (L.seen.has(i)); open(i); };
  $('again').onclick = () => { const L = cur(); L.seen.clear(); hideDone(); tally(); L.btns[0].focus({ preventScroll: true }); };

  // ---- music: nothing loads until the visitor asks for it
  let tune = null, on = false;
  const label = p => $('sound').innerHTML = `<span class="wide">Turn music&nbsp;</span><span class="short">Music&nbsp;</span>${p ? 'off' : 'on'}`;
  function music(play) {
    on = play; label(play);
    if (!play) { if (tune) tune.pause(); return; }
    if (!tune) { tune = new Audio('/website-assets/missing-piece/music.m4a'); tune.loop = true; } // the file itself is already mixed down to background level
    tune.play().catch(() => { on = false; label(false); });
  }
  $('sound').onclick = () => music(!on);
  const enter = loud => { S.in = true; B.classList.add('in'); $('sound').hidden = false; music(loud); tally(); wait(() => cur().btns[0].focus({ preventScroll: true }), 2400); };
  $('enter').onclick = () => enter(true); $('quiet').onclick = () => enter(false);
  $('view').hidden = false;
  const live = on => { if (!on) { if (S.open >= 0) close(); music(false); } B.classList.toggle('live', on); B.classList.toggle('simple', !on); $('view').textContent = on ? 'Simple version' : 'Moving version'; scrollTo(0, 0); if (on) { size(); start(); } };
  $('view').onclick = () => live(!B.classList.contains('live'));
  document.querySelector('.skip').onclick = e => { e.preventDefault(); live(false); $('simple').focus(); $('simple').scrollIntoView(); };
  addEventListener('keydown', e => {
    if (S.open < 0) return;
    if (e.key === 'Escape') return shut();
    if (e.key !== 'Tab') return; // keep the keyboard inside the open piece
    const f = [...$('panel').querySelectorAll('button, a[href]')], at = f.indexOf(document.activeElement), n = f.length;
    e.preventDefault(); f[e.shiftKey ? (at <= 0 ? n - 1 : at - 1) : (at + 1) % n].focus();
  });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { S.mx = e.clientX / W - .5; S.my = e.clientY / H - .5; } });
  addEventListener('resize', size);

  // ---- drawing
  let last = 0, going = false;
  const start = () => { if (!going) { going = true; last = 0; requestAnimationFrame(draw); } };
  function draw(now) {
    if (!B.classList.contains('live') || document.hidden) { going = false; return; }
    const gone = last ? Math.min((now - last) / 1000, 1) : .016, dt = Math.min(gone, .05); last = now;
    const ez = k => calm ? 1 : 1 - Math.exp(-dt * k), T = calm ? 0 : now / 1000;
    S.form = calm ? +S.in : Math.max(0, Math.min(1, S.form + (S.in ? dt / 2.4 : -dt)));
    S.lk = calm ? S.lv : Math.max(0, Math.min(1, S.lk + (S.lv ? dt : -dt) / 2.1));
    const [x, y, s] = aim(), k = S.scale ? ez(3.6) : 1;
    S.x += (x - S.x) * k; S.y += (y - S.y) * k; S.scale += (s - S.scale) * k;
    const sway = calm ? 0 : 1;
    S.ry += ((S.mx * .5 + Math.sin(T * .3) * .07) * sway - S.ry) * ez(3); S.rx += ((S.my * .35 + Math.cos(T * .25) * .04) * sway - S.rx) * ez(3);
    const at = LV.map((L, v) => {
      const data = new Float32Array(28), now = v === S.lv;
      L.P.forEach((p, i) => {
        const c = L.cells[i], g = L.seen.has(i) ? 0 : .13, hot = now && (S.hover === i || S.open === i);
        p.x += (c.cx * g - p.x) * ez(5); p.y += (c.cy * g - p.y) * ez(5); p.z += ((hot && !S.done ? .32 : 0) - p.z) * ez(7);
        p.a += ((now && S.open >= 0 ? (S.open === i ? 1 : .3) : hot || S.done ? 1 : L.seen.has(i) ? .95 : .7) - p.a) * ez(6);
        data.set([p.x, p.y, p.z, p.a], i * 4);
        if (!now) return;
        let X = c.cx + p.x, Y = c.cy + p.y, Z = p.z, q = Math.cos(S.ry), r = Math.sin(S.ry);
        [X, Z] = [q * X + r * Z, q * Z - r * X]; q = Math.cos(S.rx); r = Math.sin(S.rx); [Y, Z] = [q * Y - r * Z, r * Y + q * Z];
        const d = 7 / (7 - Z), w = S.scale * .94 * d, b = L.btns[i].style;
        b.width = b.height = w + 'px'; b.transform = `translate(${S.x + X * S.scale * d - w / 2}px,${S.y - Y * S.scale * d - w / 2}px)`;
      });
      return data;
    });
    let sp = -1; // one shooting star every 15 seconds
    if (!calm) {
      S.t = (S.t || 0) + gone;
      if (S.t >= S.next) { S.next += 15; const f = Math.random() < .5 ? 1 : -1, L = Math.min(W * .34, 460); S.star = { t: S.t, v: [W * (.5 - f * (.1 + Math.random() * .34)), H * (.06 + Math.random() * .3), f * L, L * (.32 + Math.random() * .2)] }; }
      if (S.star) { sp = (S.t - S.star.t) / 1.3; gl.uniform4fv(u.star, S.star.v); }
    }
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.form, S.form); gl.uniform1f(u.time, T); gl.uniform1f(u.scale, S.scale); gl.uniform1f(u.dpr, dpr);
    gl.uniform2f(u.rot, S.rx, S.ry); gl.uniform2f(u.view, W, H); gl.uniform2f(u.mid, S.x, S.y); gl.uniform4fv(u.p, at[0]); gl.uniform4fv(u.q, at[1]); gl.uniform1f(u.level, S.lk); gl.uniform1f(u.starT, sp);
    gl.drawArrays(gl.POINTS, 0, count);
    requestAnimationFrame(draw);
  }
  document.addEventListener('visibilitychange', () => { if (tune && on) document.hidden ? tune.pause() : tune.play().catch(() => {}); if (!document.hidden && B.classList.contains('live')) start(); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); live(false); $('view').hidden = true; });
  live(true);
})();
