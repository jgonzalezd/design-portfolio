/* design.jgonzalez.dev: header, menu, strand field, hero rays, reveal, copy email, audience matrix. No dependencies. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mm = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var reduce = mm('(prefers-reduced-motion: reduce)');
  var page = $('#page');
  var hero = $('[data-hero]');
  function wide() { return mm('(min-width: 960px)'); }

  /* ---------- header, nav, atmosphere ---------- */
  var hdr = $('#hdr'), atmo = $('.atmo'), ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY || 0, h = hero ? hero.offsetHeight : 800;
      hdr.classList.toggle('solid', y > 24);
      if (atmo) atmo.style.setProperty('--atmo', Math.max(0, Math.min(1, (y - h * .35) / (h * .8))).toFixed(3));
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var menu = $('#menu'), nav = $('#nav');
  function closeMenu() { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); }
  menu.addEventListener('click', function () {
    var open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open);
  });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menu.focus(); } });

  /* ---------- strand field (WebGL, Canvas 2D fallback), from the Ember proposal ---------- */
  function makeField(canvas, host, V) {
    var gl = null;
    try { gl = canvas.getContext('webgl', { antialias: false, alpha: !!V, premultipliedAlpha: false, powerPreference: 'low-power' }); } catch (err) { gl = null; }
    var W = 0, H = 0, dpr = 1, running = false, visible = true, start = performance.now();
    var mouse = { x: .66, y: .42, tx: .66, ty: .42 };
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = Math.max(1, Math.round(canvas.clientWidth * dpr)); H = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; return true; }
      return false;
    }
    if (!gl) {
      var c2 = canvas.getContext('2d');
      var flat = function () {
        size(); if (!c2) return;
        c2.clearRect(0, 0, W, H); if (!V) { c2.fillStyle = '#0B0908'; c2.fillRect(0, 0, W, H); }
        var n = Math.round(W / 1.4);
        for (var i = 0; i < n; i++) {
          var x = Math.random() * W, y = H, xr = x / W;
          var ridge = H * (1 - (.2 + .36 * Math.min(1, Math.max(0, (xr - .12) / .83))));
          c2.beginPath(); c2.moveTo(x, y);
          for (var k = 0; k < 80 && y > 0; k++) {
            var d = (y - ridge) / H;
            x += Math.sin(y * .006 + xr * 6) * 1.1 + Math.exp(-d * d * 60) * 6;
            y -= H / 70; c2.lineTo(x, y);
          }
          var b = .25 + .75 * xr;
          c2.strokeStyle = 'rgba(' + Math.round(140 + 115 * b) + ',' + Math.round(40 + 70 * b) + ',20,' + (.05 + .12 * Math.random()) + ')';
          c2.lineWidth = 1; c2.stroke();
        }
      };
      flat();
      window.addEventListener('resize', flat);
      return { intro: function () {} };
    }
    var deriv = !!gl.getExtension('OES_standard_derivatives');
    var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    var FS = (deriv ? '#extension GL_OES_standard_derivatives : enable\n#define DERIV 1\n' : '') + [
      'precision highp float;',
      'uniform vec2 R;uniform float T;uniform vec2 M;uniform float A;uniform float V;',
      'float hs(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}',
      'float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),u.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),u.x),u.y);}',
      'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(11.7,3.1);a*=.5;}return s;}',
      'vec3 ramp(float x){x=clamp(x,0.,1.25);',
      ' vec3 c=mix(vec3(.03,.012,.008),vec3(.17,.04,.014),smoothstep(0.,.22,x));',
      ' c=mix(c,vec3(.48,.105,.024),smoothstep(.18,.48,x));',
      ' c=mix(c,vec3(.86,.29,.06),smoothstep(.44,.80,x));',
      ' c=mix(c,vec3(1.,.56,.28),smoothstep(.78,1.2,x));return c;}',
      'void main(){',
      ' vec2 uv=gl_FragCoord.xy/R;if(V>.5)uv.x=1.-uv.x;float asp=R.x/R.y;vec2 p=vec2(uv.x*asp,uv.y);float t=T*.03;float xr=uv.x;',
      ' float ridge=.20+.36*smoothstep(.12,.95,xr)+.06*sin(xr*7.+t*2.2)+.035*sin(xr*15.-t*3.1)+.10*(fbm(vec2(xr*2.5,t*.7))-.5);',
      ' float dy=uv.y-ridge;',
      ' float warp=.48*(fbm(vec2(p.x*.5+t*.5,p.y*.4-t))-.5)+.022*sin(p.y*5.+p.x*2.+t*4.)+.26*exp(-dy*dy*52.)*(.6+.4*sin(p.x*3.+t));',
      ' vec2 m=vec2(M.x*asp,M.y);vec2 d=p-m;float md=exp(-dot(d,d)*14.);warp+=.11*md*d.x/(abs(d.x)+.06);',
      ' float s=p.x+warp;',
      ' float f1=vn(vec2(s*150.,p.y*1.3-t*2.));float f2=vn(vec2(s*430.,p.y*2.8+7.));float f3=vn(vec2(s*1100.,p.y*5.+3.));',
      ' float aa=1.;',
      '#ifdef DERIV',
      ' aa=1.-clamp(fwidth(s*1100.)*.9-.2,0.,1.);',
      '#endif',
      ' float fib=.40*f1+.35*f2+.25*mix(.5,f3,aa);fib=smoothstep(.22,.86,fib);',
      ' float below=smoothstep(.03,-.13,dy);float crest=exp(-dy*dy*120.);float right=smoothstep(.05,.85,xr);',
      ' float lum=.06+.2*fib;',
      ' lum+=below*(.16+.52*right)*(.35+.85*fib);',
      ' lum+=crest*(.30+.62*right)*(.45+.8*fib);',
      ' float sheen=abs(dy)*exp(-dy*dy*60.)*9.;lum+=.22*sheen*right*(.4+.8*fib);',
      ' lum+=.10*smoothstep(0.,.6,dy)*fib*(1.-xr*.5);',
      ' lum*=.80+.35*vn(vec2(s*6.,p.y*.8+t));',
      ' lum*=A*(1.+.1*V);',
      ' gl_FragColor=vec4(ramp(lum),V>.5?clamp(lum*2.3,0.,1.):1.);',
      '}'].join('\n');
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { canvas.style.background = 'radial-gradient(80% 70% at 75% 80%, #8A1E0A, #0B0908)'; return { intro: function () {} }; }
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), uM = gl.getUniformLocation(pr, 'M'), uA = gl.getUniformLocation(pr, 'A'), uV = gl.getUniformLocation(pr, 'V');
    var introAt = performance.now(), introDur = (reduce || V) ? 0 : 1300;
    function draw(now) {
      size(); gl.viewport(0, 0, W, H);
      mouse.x += (mouse.tx - mouse.x) * .045; mouse.y += (mouse.ty - mouse.y) * .045;
      var t = (now - start) / 1000;
      var a = introDur ? Math.min(1, (now - introAt) / introDur) : 1; a = 1 - Math.pow(1 - a, 3);
      gl.uniform2f(uR, W, H); gl.uniform1f(uT, 24 + (reduce ? 0 : t)); gl.uniform2f(uM, V ? 1 - mouse.x : mouse.x, mouse.y); gl.uniform1f(uA, a); gl.uniform1f(uV, V ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function loop(now) { if (!running) return; draw(now); requestAnimationFrame(loop); }
    function play() { if (running || reduce || !visible || document.hidden) return; running = true; requestAnimationFrame(loop); }
    function pause() { running = false; }
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); pause(); });
    if (reduce) { draw(performance.now()); window.addEventListener('resize', function () { draw(performance.now()); }); }
    else {
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) play(); else pause(); }).observe(host);
      document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else play(); });
      host.addEventListener('pointermove', function (e) {
        var r = host.getBoundingClientRect();
        mouse.tx = (e.clientX - r.left) / r.width; mouse.ty = 1 - (e.clientY - r.top) / r.height;
      });
      play();
    }
    return { intro: function () { introAt = performance.now(); } };
  }
  var field = hero && $('#strands') ? makeField($('#strands'), hero, 0) : { intro: function () {} };
  var endCanvas = $('#strands-end');
  if (endCanvas) makeField(endCanvas, $('#contact'), 1);

  /* ---------- landing hero: rays from the cube to the 3 case studies ---------- */
  var rays = $('#rays'), core = $('#core'), seatItems = $$('#seats li');
  function layoutRays() {
    if (!rays || !core) return;
    if (!wide()) { rays.innerHTML = ''; return; }
    var hr = hero.getBoundingClientRect(), cr = core.getBoundingClientRect();
    var cx = cr.left + cr.width / 2 - hr.left, cy = cr.top + cr.height / 2 - hr.top, rad = cr.width * .4;
    rays.setAttribute('viewBox', '0 0 ' + hr.width + ' ' + hr.height);
    var out = '';
    seatItems.forEach(function (li, i) {
      var r = li.querySelector('a').getBoundingClientRect();
      var px = Math.max(r.left, Math.min(cx + hr.left, r.right)) - hr.left;
      var py = Math.max(r.top, Math.min(cy + hr.top, r.bottom)) - hr.top;
      var dx = px - cx, dy = py - cy, len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len;
      var x0 = cx + ux * rad, y0 = cy + uy * rad, x1 = px - ux * 7, y1 = py - uy * 7;
      var L = Math.max(0, len - rad - 7);
      var ax = x1 - ux * 7, ay = y1 - uy * 7, nx = -uy * 3.2, ny = ux * 3.2;
      out += '<path class="ray" style="--L:' + L.toFixed(1) + '" stroke-dasharray="' + L.toFixed(1) + '" d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'L' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '"/>';
      out += '<path class="tip" d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + (ax + nx).toFixed(1) + ' ' + (ay + ny).toFixed(1) + 'L' + (ax - nx).toFixed(1) + ' ' + (ay - ny).toFixed(1) + 'Z"/>';
      out += '<circle class="st" cx="' + x0.toFixed(1) + '" cy="' + y0.toFixed(1) + '" r="2.2"/>';
    });
    rays.innerHTML = out;
  }
  layoutRays();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutRays);
  var rzT; window.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(layoutRays, 120); });
  if (core && !reduce) {
    hero.addEventListener('pointermove', function (e) {
      if (!wide()) return;
      var r = hero.getBoundingClientRect();
      core.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 22).toFixed(2) + 'deg');
      core.style.setProperty('--rx', (-((e.clientY - r.top) / r.height - .5) * 16).toFixed(2) + 'deg');
    });
  }
  (function intro() {
    if (reduce || !document.body.animate || !hero) return;
    var ease = 'cubic-bezier(.2,.7,.1,1)';
    field.intro();
    var h1 = $('h1', hero);
    if (h1) h1.animate([{ opacity: .3, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 950, delay: 100, easing: ease, fill: 'backwards' });
    if (!core) return;
    var cx = $('.cross .cx'), cyl = $('.cross .cy');
    if (cx) cx.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, easing: ease, fill: 'backwards' });
    if (cyl) cyl.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 900, easing: ease, fill: 'backwards' });
    core.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.7)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 800, delay: 200, easing: ease, fill: 'backwards' });
    $$('.ray', rays).forEach(function (p, i) {
      var L = parseFloat(p.style.getPropertyValue('--L')) || 200;
      p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 560, delay: 480 + i * 90, easing: ease, fill: 'backwards' });
    });
    $$('.tip, .st', rays).forEach(function (p) { p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 900, fill: 'backwards' }); });
    if (wide()) seatItems.forEach(function (li, i) { li.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 500, delay: 760 + i * 90, easing: ease, fill: 'backwards' }); });
  })();

  /* ---------- headings blur in as they reach the viewport ---------- */
  var pending = [];
  if (!reduce) {
    var vh0 = window.innerHeight || 800;
    $$('.reveal').forEach(function (h) { if (h.getBoundingClientRect().top > vh0 * .9) { h.classList.add('pre'); pending.push(h); } });
  }
  function scrollFx() {
    if (!pending.length) return;
    var vh = window.innerHeight || 800;
    pending = pending.filter(function (h) { if (h.getBoundingClientRect().top < vh * .88) { h.classList.remove('pre'); return false; } return true; });
  }
  var fxTick = false;
  window.addEventListener('scroll', function () { if (fxTick) return; fxTick = true; requestAnimationFrame(function () { fxTick = false; scrollFx(); }); }, { passive: true });
  window.addEventListener('resize', scrollFx);
  window.addEventListener('hashchange', function () { setTimeout(scrollFx, 50); });
  scrollFx();

  /* ---------- copy email ---------- */
  var status = $('#status');
  $$('[data-copy]').forEach(function (btn) {
    var lbl = $('.lbl', btn), label = lbl.textContent;
    btn.addEventListener('click', function () {
      var addr = btn.closest('[data-copyscope]').querySelector('.addr'), text = addr.textContent.trim();
      function done(ok) {
        lbl.textContent = ok ? btn.getAttribute('data-done') : btn.getAttribute('data-sel');
        btn.classList.toggle('done', ok);
        status.textContent = ok ? btn.getAttribute('data-status') : '';
        setTimeout(function () { lbl.textContent = label; btn.classList.remove('done'); }, 2200);
      }
      function fallback() {
        var r = document.createRange(); r.selectNodeContents(addr);
        var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        var ok = false; try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        done(ok);
      }
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, fallback); else fallback(); } catch (err) { fallback(); }
    });
  });

  /* ---------- audience matrix: select a row to read its detail ---------- */
  /* Wide screens show the detail in the side panel; narrow screens show it in a row under the one tapped. */
  var mx = $('#mx'), aside = $('#mx-detail');
  if (mx && aside) {
    var rows = $$('tr.row', mx), tpl = $('#mx-tpl'), box = $('.sticky', aside), cur = null, inline = null;
    var cols = mx.tHead.rows[0].cells.length;
    var place = function () {
      if (!cur) return;
      if (wide()) {
        if (inline) { inline.remove(); inline = null; }
        if (box.parentNode !== aside) aside.appendChild(box);
        aside.hidden = false;
      } else {
        if (!inline) { inline = document.createElement('tr'); inline.className = 'dx'; var td = document.createElement('td'); td.colSpan = cols; td.setAttribute('aria-live', 'polite'); inline.appendChild(td); }
        inline.firstChild.appendChild(box);
        cur.parentNode.insertBefore(inline, cur.nextSibling);
        aside.hidden = true;
      }
    };
    var select = function (row, animate) {
      cur = row;
      rows.forEach(function (r) { var on = r === row; r.setAttribute('data-on', on ? 'true' : 'false'); $('.rowbtn', r).setAttribute('aria-pressed', on ? 'true' : 'false'); });
      var d = JSON.parse(row.getAttribute('data-d'));
      var node = tpl.content.cloneNode(true);
      ['id', 'route', 'noise', 'situation', 'person', 'reason'].forEach(function (k) { var f = $('[data-f=' + k + ']', node); if (f) f.textContent = k === 'route' ? d.group : d[k]; });
      box.textContent = ''; box.appendChild(node);
      place();
      if (animate && !reduce) { box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap'); }
    };
    rows.forEach(function (r, i) {
      r.addEventListener('click', function () { select(r, true); });
      $('.rowbtn', r).addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowDown') n = Math.min(rows.length - 1, i + 1);
        else if (e.key === 'ArrowUp') n = Math.max(0, i - 1);
        if (n !== null) { e.preventDefault(); select(rows[n], true); $('.rowbtn', rows[n]).focus(); }
      });
    });
    var mxT; window.addEventListener('resize', function () { clearTimeout(mxT); mxT = setTimeout(place, 120); });
    if (rows[0]) select(rows[0], false);
  }
  if (page) page.classList.add('ready');
})();
