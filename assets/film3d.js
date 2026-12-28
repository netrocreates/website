/* Netro Creates — curved 3D 35mm film ribbon for the "Where are you right now?" section.
   One continuous mesh (no library): the strip runs diagonally, the active frame bends forward toward the
   viewer with rounded folds on both sides, and the fold glides 01 → 02 → 03 with scroll.
   The film itself is drawn into two textures (dark and crimson-lit) from the page's own text, so every
   language works. Used on desktop only; phones and reduced motion keep the CSS strip. */
(function () {
  'use strict';
  var CELLS = 7, FR0 = 2;                         // 2 blank cells, frames 01–03, 2 blank cells
  var TW = 512, TH = 352;                         // texture pixels per cell
  var SEG = 280;                                  // mesh slices along the ribbon

  function shader(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  var VS = [
    'attribute vec3 aPos; attribute vec2 aUv; attribute float aW; attribute float aBend;',
    'uniform vec2 uHalf; uniform float uD; uniform mat3 uRot;',
    'varying vec2 vUv; varying float vW; varying float vBend; varying float vDepth;',
    'void main(){',
    '  vec3 p = uRot * aPos;',
    '  float k = uD / (uD - p.z);',
    '  gl_Position = vec4(p.x * k / uHalf.x, p.y * k / uHalf.y, -p.z / 4000.0, 1.0);',
    '  vUv = aUv; vW = aW; vBend = aBend; vDepth = p.z;',
    '}'].join('\n');

  var FS = [
    'precision mediump float;',
    'uniform sampler2D uDark; uniform sampler2D uRed; uniform float uAlpha;',
    'varying vec2 vUv; varying float vW; varying float vBend; varying float vDepth;',
    'void main(){',
    '  vec4 d = texture2D(uDark, vUv); vec4 r = texture2D(uRed, vUv);',
    '  vec4 c = mix(d, r, vW);',
    '  float edge = smoothstep(0.035, 0.0, vUv.y) + smoothstep(0.965, 1.0, vUv.y);',
    // specular highlight where the film bends (folds catch the light), crimson when lit
    '  vec3 spec = mix(vec3(0.55,0.10,0.10), vec3(1.0,0.16,0.16), vW) * vBend * (0.55 + 0.45 * edge);',
    '  c.rgb += spec * 0.9 + vec3(0.85,0.12,0.12) * edge * (0.10 + 0.55 * vW);',
    // receding parts of the strip fall slightly into the dark
    '  c.rgb *= clamp(0.78 + vDepth / 260.0, 0.55, 1.08);',
    '  gl_FragColor = vec4(c.rgb, c.a * uAlpha);',
    '}'].join('\n');

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function wrap(ctx, text, maxW) {
    var words = text.split(/\s+/), lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = words[i]; } else line = t;
    }
    if (line) lines.push(line); return lines;
  }

  // Draw the flat film (all 7 cells) in either the dark or the crimson-lit look.
  function paint(frames, lit) {
    var c = document.createElement('canvas'); c.width = TW * CELLS; c.height = TH;
    var x = c.getContext('2d');
    var band = 52, hw = 22, hh = 26, pitch = 46, pad = 14;
    // film body
    var g = x.createLinearGradient(0, 0, 0, TH);
    if (lit) { g.addColorStop(0, '#FF2A2A'); g.addColorStop(0.035, '#8B0000'); g.addColorStop(0.16, '#2A0608'); g.addColorStop(0.5, '#160304'); g.addColorStop(0.84, '#2A0608'); g.addColorStop(0.965, '#8B0000'); g.addColorStop(1, '#FF2A2A'); }
    else { g.addColorStop(0, '#5A5A5A'); g.addColorStop(0.03, '#2C2C2C'); g.addColorStop(0.5, '#151515'); g.addColorStop(0.97, '#2C2C2C'); g.addColorStop(1, '#5A5A5A'); }
    x.fillStyle = g; x.fillRect(0, 0, c.width, TH);
    // sprocket holes, constant pitch along the whole ribbon
    for (var hx = 12; hx < c.width; hx += pitch) {
      for (var row = 0; row < 2; row++) {
        var hy = row ? TH - band / 2 - hh / 2 : band / 2 - hh / 2;
        rr(x, hx, hy, hw, hh, 5); x.fillStyle = lit ? '#0B0102' : '#050505'; x.fill();
        x.lineWidth = lit ? 2 : 1.2; x.strokeStyle = lit ? 'rgba(255,60,60,0.95)' : 'rgba(255,255,255,0.20)'; x.stroke();
      }
    }
    for (var i = 0; i < CELLS; i++) {
      var x0 = i * TW, fx = x0 + pad, fy = band, fw = TW - pad * 2, fh = TH - band * 2;
      // frame window
      rr(x, fx, fy, fw, fh, 8);
      x.fillStyle = lit ? '#120304' : '#0D0D0D'; x.fill();
      if (lit) {
        var ig = x.createRadialGradient(fx + fw / 2, fy + fh / 2, 10, fx + fw / 2, fy + fh / 2, fw * 0.7);
        ig.addColorStop(0, 'rgba(120,10,14,0.35)'); ig.addColorStop(1, 'rgba(220,38,38,0.22)');
        x.fillStyle = ig; x.fill();
      }
      x.lineWidth = lit ? 2 : 1.2; x.strokeStyle = lit ? 'rgba(255,60,60,0.85)' : 'rgba(255,255,255,0.12)'; x.stroke();
      // frame divider line between cells
      x.fillStyle = lit ? 'rgba(255,60,60,0.25)' : 'rgba(255,255,255,0.05)'; x.fillRect(x0, band, 1.5, fh);
      var f = frames[i - FR0];
      if (!f) continue;
      var cx = fx + fw / 2, ty = fy + fh * 0.43;
      // icon
      x.save(); x.translate(cx - 18, fy + fh * 0.16); x.scale(1.5, 1.5);
      x.strokeStyle = lit ? '#FF5A5A' : '#B8B2AA'; x.lineWidth = 1.3; x.lineCap = 'round'; x.lineJoin = 'round';
      for (var p = 0; p < f.icon.length; p++) x.stroke(new Path2D(f.icon[p]));
      x.restore();
      // "01 / Title"
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      x.font = '400 40px Newsreader, Georgia, serif';
      var num = f.n + ' / ', title = f.t;
      var w1 = x.measureText(num).width, w2 = x.measureText(title).width;
      var tsize = 40; if (w1 + w2 > fw - 40) { tsize = Math.floor(40 * (fw - 40) / (w1 + w2)); x.font = '400 ' + tsize + 'px Newsreader, Georgia, serif'; w1 = x.measureText(num).width; w2 = x.measureText(title).width; }
      var sx = cx - (w1 + w2) / 2;
      x.fillStyle = lit ? '#FF4D4D' : '#8E8A85'; x.fillText(num, sx, ty);
      x.fillStyle = lit ? '#FFFFFF' : '#E6E1DA'; x.fillText(title, sx + w1, ty);
      // copy
      x.font = '400 21px Inter, system-ui, sans-serif'; x.textAlign = 'center';
      x.fillStyle = lit ? '#F6DEDB' : '#A9A39B';
      var lines = wrap(x, f.p, fw - 70);
      for (var l = 0; l < lines.length && l < 4; l++) x.fillText(lines[l], cx, ty + 44 + l * 30);
    }
    return c;
  }

  function Film(host, getFrames) {
    var cv = document.createElement('canvas');
    cv.className = 'jf-gl'; cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv);
    var gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
    if (!gl) { cv.remove(); throw new Error('no webgl'); }
    var pr = gl.createProgram();
    gl.attachShader(pr, shader(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(pr, shader(gl, gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(pr);
    var loc = function (n) { return gl.getAttribLocation(pr, n); }, uni = function (n) { return gl.getUniformLocation(pr, n); };
    var nV = (SEG + 1) * 2;
    var pos = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), wv = new Float32Array(nV), bv = new Float32Array(nV);
    var idx = new Uint16Array(SEG * 6);
    for (var i = 0; i <= SEG; i++) { var u = i / SEG; uv[i * 4] = u; uv[i * 4 + 1] = 0; uv[i * 4 + 2] = u; uv[i * 4 + 3] = 1; }
    for (var s = 0; s < SEG; s++) { var a = s * 2; idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], s * 6); }
    function buf(data, attr, size, dyn) {
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      var l = loc(attr); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); return b;
    }
    var bPos = buf(pos, 'aPos', 3, true); buf(uv, 'aUv', 2); var bW = buf(wv, 'aW', 1, true); var bB = buf(bv, 'aBend', 1, true);
    var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    function tex(unit, canvas) {
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    var key = '';
    function textures() {
      var fr = getFrames(); var k = JSON.stringify(fr);
      if (k === key) return; key = k;
      tex(0, paint(fr, false)); tex(1, paint(fr, true));
      gl.uniform1i(uni('uDark'), 0); gl.uniform1i(uni('uRed'), 1);
    }
    textures();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { key = ''; textures(); last = null; });

    // view: ribbon tilted down to the right, receding slightly (rotateY −10°, rotateX 6°)
    var ry = -14 * Math.PI / 180, rx = 8 * Math.PI / 180;
    var cY = Math.cos(ry), sY = Math.sin(ry), cX = Math.cos(rx), sX = Math.sin(rx);
    // column-major mat3 = Rx * Ry
    gl.uniformMatrix3fv(uni('uRot'), false, new Float32Array([cY, sX * sY, -cX * sY, 0, cX, sX, sY, -sX * cY, cX * cY]));
    gl.uniform1f(uni('uD'), 1400);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    var W = 0, H = 0, dpr = 1;
    function size() {
      var r = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(uni('uHalf'), W / 2, H / 2);
      last = null;
    }
    var last = null;
    // c: active position 0..2 (frame 01..03, continuous), e: entry 0..1, amp: how far the fold comes forward
    function draw(c, e) {
      var k = c.toFixed(4) + '|' + e.toFixed(4) + '|' + W + 'x' + H;
      if (k === last) return; last = k;
      textures();
      var cw = Math.max(260, Math.min(370, W * 0.25));            // one cell on screen, px
      var L = cw * CELLS, ch = cw * TH / TW;
      var tilt = Math.tan(6 * Math.PI / 180);
      var amp = 150 * e, half = cw * 0.5, R = cw * 0.26;           // fold radius ≈ a third of a cell
      var uc = (FR0 + 0.5 + c) / CELLS;                           // where the fold sits along the ribbon
      var glide = (1 - e) * L * 0.35 - (c - 1) * cw * 0.55, yOff = H * 0.06;   // keep the active fold near the centre                              // entry: slides in along its own axis
      // Integrate along the ribbon so the forward part straightens toward the viewer and stays connected.
      var px = -L / 2 + glide, py = L / 2 * tilt - glide * tilt, step = L / SEG, prevZ = 0;
      for (var i = 0; i <= SEG; i++) {
        var u = i / SEG, xs = (u - uc) * L;
        var dd = Math.abs(xs) - half;                              // distance outside the active frame
        var t = dd <= 0 ? 1 : (dd >= R ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * dd / R));
        var z = -30 + (amp + 30 * e) * t;
        var slope = tilt * (1 - 0.75 * t);                         // the forward frame turns almost level
        if (i > 0) { px += step * Math.sqrt(Math.max(0.2, 1 - Math.pow((z - prevZ) / step, 2) * 0.5)); py -= step * slope; }
        var bend = i > 0 ? Math.min(1, Math.abs(z - prevZ) / step * 1.6) : 0;
        prevZ = z;
        var o = i * 6;
        pos[o] = px; pos[o + 1] = py + ch / 2 - yOff; pos[o + 2] = z;
        pos[o + 3] = px; pos[o + 4] = py - ch / 2 - yOff; pos[o + 5] = z;
        wv[i * 2] = wv[i * 2 + 1] = t * e;
        bv[i * 2] = bv[i * 2 + 1] = bend;
      }
      // centre the active frame vertically a little above the middle
      gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
      gl.bindBuffer(gl.ARRAY_BUFFER, bW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, wv);
      gl.bindBuffer(gl.ARRAY_BUFFER, bB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bv);
      gl.uniform1f(uni('uAlpha'), 0.15 + 0.85 * e);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
    size();
    var ro = 'ResizeObserver' in window ? new ResizeObserver(size) : null; if (ro) ro.observe(host); else window.addEventListener('resize', size);
    return { draw: draw, el: cv };
  }

  window.NCFilm = { create: function (host, getFrames) { try { return Film(host, getFrames); } catch (e) { return null; } } };
})();
