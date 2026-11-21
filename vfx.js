// Fond WebGL : appareils en verre, anneau lumineux, bloom, distorsion vitreuse (vagues + traînée du curseur).
// Les poses suivent n'importe quel élément [data-pose="hero|aside|left|about|center"] présent dans le DOM.
(function () {
  const POSES = {
    wide: {
      hero: { x: .5, y: -.02, s: 1, ry: -.5, rx: .1, o: 1 },
      aside: { x: .84, y: .15, s: .55, ry: -1.05, rx: .2, o: .26 },
      left: { x: -.86, y: -.3, s: .5, ry: .9, rx: .15, o: .18 },
      about: { x: .5, y: 0, s: .85, ry: -.2, rx: .05, o: 1 },
      center: { x: .45, y: -.05, s: 1.1, ry: -.1, rx: .35, o: .4 }
    },
    narrow: {
      hero: { x: -.06, y: -.52, s: .5, ry: -.35, rx: .1, o: 1 },
      aside: { x: .5, y: .3, s: .42, ry: -1, rx: .2, o: .12 },
      left: { x: -.5, y: -.3, s: .42, ry: .9, rx: .15, o: .1 },
      about: { x: .4, y: .35, s: .42, ry: -.6, rx: .1, o: .14 },
      center: { x: 0, y: -.3, s: .6, ry: 0, rx: .35, o: .22 }
    }
  };
  const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const BLUR = `varying vec2 vUv;uniform sampler2D tIn;uniform vec2 uDir;uniform float uThr;
void main(){vec3 a=vec3(0.);float ws=0.;for(int i=-6;i<=6;i++){float f=float(i);float w=exp(-f*f/18.);
vec3 c=max(texture2D(tIn,vUv+uDir*f).rgb-uThr,0.);a+=c*w;ws+=w;}gl_FragColor=vec4(a/ws,1.);}`;
  const FINAL = `precision highp float;varying vec2 vUv;
uniform sampler2D tScene,tBloom;uniform vec2 uRes;uniform float uTime,uScroll,uK,uSv,uFade;uniform vec3 uAccent;
uniform vec4 uTrail[24];uniform float uTrailT[24];uniform vec3 uClick[6];
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 ground(vec2 uv,float asp){vec2 p=(uv-.5)*vec2(asp,1.);
 vec3 c=mix(vec3(.048,.052,.088),vec3(.086,.094,.149),smoothstep(-.2,1.1,uv.y+uv.x*.2));
 vec2 a=p-vec2(.42*asp,.22);c+=uAccent*exp(-dot(a,a)*2.2)*.04;
 vec2 b=p+vec2(.4*asp,.35);c+=vec3(.25,.3,.6)*exp(-dot(b,b)*1.6)*.06;
 for(int i=0;i<4;i++){float fi=float(i);
  float y=-.3-fi*.035+sin(p.x*(1.6+fi*.35)+uTime*(.25+fi*.07)+fi*1.7+uScroll*.8)*(.07+fi*.012)+sin(p.x*3.7-uTime*.2+fi)*.015;
  c+=uAccent*(.0016/(abs(p.y-y)+.004))*(.32-fi*.06)*uK;}
 return c;}
void main(){float asp=uRes.x/uRes.y;vec2 uv=vUv;vec2 A=vec2(asp,1.);
 // surface de l eau : g = pente de la surface (houle + sillage du curseur + ondes des clics)
 float w=0.;vec2 g=vec2(cos(uv.x*9.+uv.y*4.+uTime*.7),cos(uv.y*11.-uv.x*3.-uTime*.6))*.07*(1.+uSv*4.);
 g+=vec2(cos(uv.x*23.-uTime*1.1+uv.y*6.),cos(uv.y*19.+uTime*.9-uv.x*5.))*.03;
 for(int i=0;i<24;i++){vec2 q=(uv-uTrail[i].xy)*A;float r=length(q)+1e-4;float a=uTrailT[i];float l=clamp(1.-a/1.6,0.,1.);l*=l;
  float c=exp(-r*r*(190.+a*120.))*l;g+=q*c*42.+uTrail[i].zw*c*.7;
  float x=r-(a*.13+.03);float e=exp(-x*x*420.)*l;g+=q/r*cos(x*52.)*e*.55;w+=c+e*.4;}
 for(int i=0;i<6;i++){vec2 q=(uv-uClick[i].xy)*A;float r=length(q)+1e-4;float a=uClick[i].z;float l=clamp(1.-a/3.,0.,1.);l*=l;
  float R=a*.34;float x=r-R;float e=exp(-x*x*85.)*l/(1.+R*1.8);g+=q/r*cos(x*40.)*e*3.4;w+=e;}
 vec2 d=g*.017*uK;d.x/=asp;
 vec2 u=uv+d;float ca=length(d)*1.1+.0006;vec2 dir=normalize(d+vec2(1e-5,0.));
 vec4 s=texture2D(tScene,u);s.r=texture2D(tScene,u+dir*ca).r;s.b=texture2D(tScene,u-dir*ca).b;
 vec3 col=ground(u,asp)*(1.-s.a*uFade)+s.rgb*uFade;
 col+=texture2D(tBloom,u).rgb*1.3*uFade*(.6+.4*uK);
 // reflets cristallins sur les cretes
 vec3 n=normalize(vec3(-g*1.25,1.));vec3 L=normalize(vec3(.4,.55,.73));float nl=max(dot(n,L),0.);
 float ww=min(w,1.2);vec3 ice=vec3(.88,.95,1.);
 col*=1.+clamp(dot(g,vec2(.45,.6))*.2,-.28,.3)*uK;
 col+=ice*smoothstep(.5,1.8,length(g))*.05*uK;
 float sp=pow(nl,140.)*2.6+pow(nl,28.)*.22;
 float sp2=pow(max(dot(n,normalize(vec3(-.55,-.35,.76))),0.),90.);
 col+=(sp*ice+sp2*mix(ice,uAccent,.6)*1.1)*uK*(.45+ww*.9);
 vec2 vg=uv-.5;col*=1.-dot(vg,vg)*.55;
 col+=(hash(gl_FragCoord.xy+uTime)-.5)/128.;
 gl_FragColor=vec4(col,1.);}`;
  const GLASS_V = 'varying vec3 vN;varying vec3 vV;varying vec3 vW;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-mv.xyz;vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*mv;}';
  const GLASS_F = `uniform vec3 uTint;uniform float uTime;varying vec3 vN;varying vec3 vV;varying vec3 vW;
void main(){vec3 n=normalize(vN);vec3 v=normalize(vV);float fr=pow(1.-abs(dot(n,v)),2.2);
float st=pow(sin(vW.x*1.3+vW.y*2.+uTime*.6)*.5+.5,10.);
vec3 col=mix(vec3(.14,.15,.22),uTint,fr*.7)+st*.22;gl_FragColor=vec4(col,.12+fr*.7+st*.14);}`;

  function create(canvas, opts) {
    const T = window.THREE;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let accent = new T.Color(opts.accent || '#E8FF3A'), intensity = opts.intensity == null ? 5 : opts.intensity;
    const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .1, 60); cam.position.z = 10;
    const rtS = new T.WebGLRenderTarget(4, 4, { samples: 4 }), rtA = new T.WebGLRenderTarget(4, 4), rtB = new T.WebGLRenderTarget(4, 4);

    const glassMat = new T.ShaderMaterial({ vertexShader: GLASS_V, fragmentShader: GLASS_F, transparent: true, depthWrite: false, uniforms: { uTint: { value: accent }, uTime: { value: 0 } } });
    const lineMat = new T.LineBasicMaterial({ color: accent, transparent: true, opacity: .45 });
    const glowMat = new T.MeshBasicMaterial({ color: accent });
    function slab(w, h, d, r) {
      const s = new T.Shape(), x = -w / 2, y = -h / 2;
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
      s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 3, curveSegments: 10 });
      g.center();
      const grp = new T.Group(); grp.add(new T.Mesh(g, glassMat));
      const lg = new T.BufferGeometry().setFromPoints(s.getPoints(10));
      [d / 2 + .021, -d / 2 - .021].forEach(z => { const l = new T.LineLoop(lg, lineMat); l.position.z = z; l.scale.setScalar(1.012); grp.add(l); });
      return grp;
    }
    function bar(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
    function drawLaptop(cv) {
      const c = cv.getContext('2d'), A = '#' + accent.getHexString();
      bar(c, 0, 0, 800, 500, '#11131d'); bar(c, 0, 0, 800, 44, '#191b28');
      ['#3f424d', '#3f424d', '#3f424d'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(24 + i * 20, 22, 6, 0, 7); c.fill(); });
      bar(c, 560, 16, 50, 10, '#595d6c'); bar(c, 626, 16, 50, 10, '#595d6c'); bar(c, 700, 11, 76, 22, A);
      bar(c, 48, 110, 330, 30, '#e9e9ed'); bar(c, 48, 154, 240, 30, A); bar(c, 48, 214, 300, 9, '#75798c'); bar(c, 48, 232, 250, 9, '#75798c');
      bar(c, 48, 272, 120, 36, A); c.strokeStyle = '#75798c'; c.lineWidth = 2; c.strokeRect(182, 273, 120, 34);
      bar(c, 450, 96, 302, 220, '#1b1e2c'); for (let i = 0; i < 7; i++) { const h = 40 + ((i * 53) % 110); bar(c, 474 + i * 38, 292 - h, 22, h, i === 4 ? A : '#3f424d'); }
      for (let i = 0; i < 3; i++) { bar(c, 48 + i * 240, 356, 224, 110, '#1b1e2c'); bar(c, 64 + i * 240, 374, 34, 34, i === 0 ? A : '#3f424d'); bar(c, 64 + i * 240, 424, 150, 8, '#9397ab'); bar(c, 64 + i * 240, 440, 100, 8, '#595d6c'); }
    }
    function drawPhone(cv) {
      const c = cv.getContext('2d'), A = '#' + accent.getHexString();
      bar(c, 0, 0, 360, 760, '#11131d'); bar(c, 130, 18, 100, 22, '#1f2230');
      c.fillStyle = A; c.beginPath(); c.arc(56, 104, 26, 0, 7); c.fill(); bar(c, 100, 88, 150, 12, '#e9e9ed'); bar(c, 100, 110, 100, 9, '#75798c');
      bar(c, 30, 170, 300, 170, '#1b1e2c'); bar(c, 50, 192, 170, 16, '#e9e9ed'); bar(c, 50, 220, 120, 16, A); bar(c, 50, 280, 110, 36, A);
      for (let i = 0; i < 4; i++) { bar(c, 30, 366 + i * 88, 300, 74, '#1b1e2c'); bar(c, 46, 382 + i * 88, 42, 42, i === 1 ? A : '#3f424d'); bar(c, 104, 388 + i * 88, 160, 9, '#9397ab'); bar(c, 104, 408 + i * 88, 110, 9, '#595d6c'); }
      bar(c, 120, 732, 120, 6, '#595d6c');
    }
    function screen(w, h, cw, ch, draw) {
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; draw(cv);
      const tx = new T.CanvasTexture(cv); tx.anisotropy = 4;
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: .96 }));
      m.userData = { cv, tx, draw }; return m;
    }
    const rig = new T.Group(); scene.add(rig);
    const laptop = new T.Group(); laptop.position.set(-.5, -.75, 0); rig.add(laptop);
    const base = slab(3.4, 2.2, .09, .14); base.rotation.x = -Math.PI / 2; laptop.add(base);
    const lid = new T.Group(); lid.position.set(0, .07, -1.1); laptop.add(lid);
    const lidSlab = slab(3.4, 2.2, .06, .14); lidSlab.position.y = 1.1; lid.add(lidSlab);
    const lapScreen = screen(3.16, 1.96, 800, 500, drawLaptop); lapScreen.position.set(0, 1.1, .056); lid.add(lapScreen);
    const phone = new T.Group(); phone.position.set(1.95, -.1, .95); phone.rotation.y = -.35; rig.add(phone);
    phone.add(slab(1.05, 2.1, .08, .17));
    const phScreen = screen(.93, 1.98, 360, 760, drawPhone); phScreen.position.z = .066; phone.add(phScreen);
    const ring = new T.Group(); ring.position.set(-.2, .2, -1.4); ring.rotation.set(1.15, .3, 0); rig.add(ring);
    ring.add(new T.Mesh(new T.TorusGeometry(2.75, .011, 8, 160), glowMat));
    const ring2 = new T.Mesh(new T.TorusGeometry(3.3, .005, 6, 160), new T.MeshBasicMaterial({ color: 0x75798c })); ring.add(ring2);
    const orb = new T.Mesh(new T.SphereGeometry(.075, 16, 16), glowMat); ring.add(orb);
    const pg = new T.BufferGeometry(), pp = new Float32Array(160 * 3);
    for (let i = 0; i < 160; i++) { pp[i * 3] = (Math.random() - .5) * 20; pp[i * 3 + 1] = (Math.random() - .5) * 26; pp[i * 3 + 2] = -7 + Math.random() * 9; }
    pg.setAttribute('position', new T.BufferAttribute(pp, 3));
    const pts = new T.Points(pg, new T.PointsMaterial({ color: 0xcfd3e5, size: .035, transparent: true, opacity: .55, depthWrite: false })); scene.add(pts);

    const fsScene = new T.Scene(), fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); fsScene.add(quad);
    const blurMat = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: BLUR, depthTest: false, uniforms: { tIn: { value: null }, uDir: { value: new T.Vector2() }, uThr: { value: 0 } } });
    const trail = []; for (let i = 0; i < 24; i++) trail.push({ v: new T.Vector4(0, 0, 0, 0), born: -99 });
    const clicks = []; for (let i = 0; i < 6; i++) clicks.push(new T.Vector3(0, 0, 99)); const clickBorn = new Array(6).fill(-99); let ci = 0;
    const finalMat = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FINAL, depthTest: false, uniforms: {
      tScene: { value: rtS.texture }, tBloom: { value: rtB.texture }, uRes: { value: new T.Vector2(1, 1) }, uTime: { value: 0 }, uScroll: { value: 0 },
      uK: { value: 1 }, uSv: { value: 0 }, uFade: { value: 0 }, uAccent: { value: accent }, uTrail: { value: trail.map(t => t.v) }, uTrailT: { value: new Array(24).fill(99) }, uClick: { value: clicks } } });

    let W = 0, H = 0, bw = 1, bh = 1, raf = 0, last = 0, t0 = 0, sv = 0, prevTop = null, ti = 0;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, u: .5, v: .5, has: false };
    const cur = { x: .5, y: 0, s: 1, ry: -.5, rx: .1, o: 0 };
    function onMove(e) {
      const u = e.clientX / window.innerWidth, v = 1 - e.clientY / window.innerHeight;
      mouse.tx = u * 2 - 1; mouse.ty = v * 2 - 1;
      if (!reduce && mouse.has) {
        const dx = u - mouse.u, dy = v - mouse.v, l = Math.hypot(dx, dy);
        if (l > .018) { const k = Math.min(1, l * 14) / l; const p = trail[ti = (ti + 1) % 24]; p.v.set(u, v, -dx * k, -dy * k); p.born = performance.now() / 1000; mouse.u = u; mouse.v = v; }
      } else { mouse.u = u; mouse.v = v; mouse.has = true; }
    }
    window.addEventListener('pointermove', onMove, { passive: true });
    function onDown(e) { if (reduce) return; ci = (ci + 1) % 6; clicks[ci].set(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight, 0); clickBorn[ci] = performance.now() / 1000; }
    window.addEventListener('pointerdown', onDown, { passive: true });
    function resize() {
      const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
      if (w === W && h === H) return; W = w; H = h;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      rtS.setSize(Math.round(w * dpr), Math.round(h * dpr)); bw = Math.max(2, Math.round(w / 5)); bh = Math.max(2, Math.round(h / 5));
      rtA.setSize(bw, bh); rtB.setSize(bw, bh); cam.aspect = w / h; cam.updateProjectionMatrix(); finalMat.uniforms.uRes.value.set(w, h);
    }
    function target() {
      const set = POSES[W < 1100 ? 'narrow' : 'wide'], els = document.querySelectorAll('[data-pose]'), vc = H / 2;
      const out = { x: 0, y: 0, s: 0, ry: 0, rx: 0, o: 0 }; let sum = 0, best = null, bd = 1e9, top = 0;
      els.forEach((el, i) => {
        const r = el.getBoundingClientRect(); if (i === 0) top = r.top;
        const d = vc < r.top ? r.top - vc : vc > r.bottom ? vc - r.bottom : 0; let p = set[el.dataset.pose] || set.aside;
        if (W < 1100 && el.dataset.pose === 'hero' && el.firstElementChild) {
          // place les appareils dans l'espace libre sous le texte, mesuré dans le DOM
          const cb = el.firstElementChild.getBoundingClientRect().bottom, gap = Math.max(0, r.bottom - cb), hh = 3.153, hw = hh * cam.aspect;
          const fac = Math.min(1.7, Math.max(1, cam.aspect / .6)), want = Math.max(.12, Math.min(gap / H * 2 * hh / 4.1, 2 * hw / 5.4));
          p = { x: -.04, y: 1 - 2 * (cb + gap * .52) / H, s: want / fac, ry: p.ry, rx: p.rx, o: p.o };
        }
        if (d < bd) { bd = d; best = p; }
        const w = Math.max(0, 1 - d / (H * .45)); if (w > 0) { sum += w; for (const k in out) out[k] += p[k] * w; }
      });
      if (sum > 0) for (const k in out) out[k] /= sum; else Object.assign(out, best || set.hero);
      return { pose: out, top };
    }
    function frame(now) {
      raf = requestAnimationFrame(frame); if (document.hidden) return;
      resize(); const t = now / 1000; if (!t0) t0 = t; const dt = Math.min(.05, t - last || .016); last = t;
      const time = reduce ? 0 : t - t0, { pose, top } = target(), kd = 1 - Math.exp(-dt * 4);
      if (prevTop == null) prevTop = top;
      sv += (Math.min(1, Math.abs(top - prevTop) / dt / 3000) - sv) * .12; prevTop = top;
      for (const k in pose) cur[k] += (pose[k] - cur[k]) * kd;
      mouse.x += (mouse.tx - mouse.x) * kd; mouse.y += (mouse.ty - mouse.y) * kd;
      const hh = Math.tan(17.5 * Math.PI / 180) * 10, hw = hh * cam.aspect, sc = cur.s * (W < 1100 ? Math.min(1.7, Math.max(1, cam.aspect / .6)) : Math.min(1, cam.aspect / 1.5));
      rig.position.set(cur.x * hw, cur.y * hh, 0); rig.scale.setScalar(sc);
      rig.rotation.set(cur.rx + .16 - mouse.y * .09, cur.ry + mouse.x * .2 + (reduce ? 0 : sv * .5), 0);
      const intro = reduce ? 1 : Math.min(1, (t - t0) / 1.8), e = 1 - Math.pow(1 - intro, 3);
      lid.rotation.x = (Math.PI / 2 - .03) * (1 - e) + (-.24) * e;
      phone.position.y = -.1 + Math.sin(time * 1.1) * .07; phone.rotation.z = Math.sin(time * .7) * .035; phone.rotation.y = -.35 + mouse.x * .15;
      ring.rotation.z = time * .12; orb.position.set(Math.cos(time * .5) * 2.75, Math.sin(time * .5) * 2.75, 0);
      pts.position.y = -top / H * .5; pts.rotation.y = time * .01 + mouse.x * .03;
      glassMat.uniforms.uTime.value = time;
      const U = finalMat.uniforms; U.uTime.value = time; U.uScroll.value = -top / H; U.uK.value = intensity / 5; U.uSv.value = sv; U.uFade.value = cur.o * e;
      for (let i = 0; i < 24; i++) U.uTrailT.value[i] = t - trail[i].born;
      for (let i = 0; i < 6; i++) clicks[i].z = t - clickBorn[i];
      renderer.setRenderTarget(rtS); renderer.clear(); renderer.render(scene, cam);
      quad.material = blurMat; const B = blurMat.uniforms;
      B.tIn.value = rtS.texture; B.uDir.value.set(1.6 / bw, 0); B.uThr.value = .5; renderer.setRenderTarget(rtA); renderer.render(fsScene, fsCam);
      B.tIn.value = rtA.texture; B.uDir.value.set(0, 1.6 / bh); B.uThr.value = 0; renderer.setRenderTarget(rtB); renderer.render(fsScene, fsCam);
      quad.material = finalMat; renderer.setRenderTarget(null); renderer.render(fsScene, fsCam);
    }
    raf = requestAnimationFrame(frame);
    return {
      set(o) {
        if (o.intensity != null) intensity = o.intensity;
        if (o.accent && '#' + accent.getHexString() !== String(o.accent).toLowerCase()) {
          accent.set(o.accent); [lapScreen, phScreen].forEach(m => { m.userData.draw(m.userData.cv); m.userData.tx.needsUpdate = true; });
        }
      },
      destroy() { cancelAnimationFrame(raf); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onDown); [rtS, rtA, rtB].forEach(r => r.dispose()); renderer.dispose(); }
    };
  }
  window.TekoVFX = { create };
})();
