/* WISDOM FORUM — homepage: loader, 3D Earth, clay service scenes, gold satellite,
   pixel mosaic, vision orbit, horizontal journey, section bar. Requires three.min.js (r128) + site.js. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const WF = window.WF || {}, reduce = !!WF.reduce;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - Math.pow(1 - t, 3);
const DPR = Math.min(devicePixelRatio || 1, 1.75);
const hasGL = (() => { try { const c = document.createElement('canvas'); return !!(window.THREE && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch { return false; } })();
const vis = new Map(); // element -> visible
const vio = new IntersectionObserver(es => es.forEach(e => vis.set(e.target, e.isIntersecting)), { rootMargin: '120px' });
const watch = el => { vis.set(el, true); vio.observe(el); };
const secProgress = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1); };

/* ================= LOADER ================= */
const loader = $('#loader'), bar = loader && $('.bar i', loader), pct = loader && $('.pct', loader);
let loaded = 0, need = 3, shown = 0; const t0 = performance.now();
const h1 = $('.hero h1'); if (h1) h1.dataset.wait = '1';
function progress() {
  if (!loader) return;
  const target = Math.min(1, (loaded / need) * .85 + Math.min(1, (performance.now() - t0) / 1800) * .15);
  shown = Math.min(target, lerp(shown, target, .12) + .004);
  bar.style.transform = `scaleX(${shown})`; pct.textContent = String(Math.round(shown * 100)).padStart(3, '0');
  if (target >= 1 && shown > .96 && performance.now() - t0 > 1500) return openLoader();
  requestAnimationFrame(progress);
}
function openLoader() {
  pct.textContent = '100'; bar.style.transform = 'scaleX(1)';
  setTimeout(() => {
    loader.classList.add('open');
    setTimeout(() => { if (h1 && WF.scramble) WF.scramble(h1, 1500); $$('.hero .hud>*').forEach((e, i) => { e.style.transition = 'opacity 1s ' + (i * .12) + 's'; e.style.opacity = 1; }); }, 600);
    setTimeout(() => loader.classList.add('done'), 1700);
  }, 200);
}
$$('.hero .hud>*').forEach(e => e.style.opacity = 0);
const done1 = () => { loaded++; };
setTimeout(() => { loaded = need; }, 6000); // never hang
if (loader) requestAnimationFrame(progress);

/* ================= SHARED THREE HELPERS ================= */
let T = null;
if (hasGL) T = THREE;
function mkRenderer(canvas, clear, alpha = false) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  r.setPixelRatio(DPR); if (clear !== null) r.setClearColor(clear, alpha ? 0 : 1);
  r.outputEncoding = T.sRGBEncoding;
  return r;
}
function fit(renderer, cam, canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  if (canvas.width !== Math.round(w * DPR) || canvas.height !== Math.round(h * DPR)) {
    renderer.setSize(w, h, false);
    if (cam.isPerspectiveCamera) { cam.aspect = w / h; } else { const f = cam.userData.frustum, a = w / h; cam.left = -f * a / 2; cam.right = f * a / 2; cam.top = f / 2; cam.bottom = -f / 2; }
    cam.updateProjectionMatrix();
  }
}
const texLoader = hasGL ? new T.TextureLoader() : null;
function tex(url) { return new Promise(res => { if (!texLoader) { done1(); return res(null); } texLoader.load(url, t => { done1(); res(t); }, undefined, () => { done1(); res(null); }); }); }
function ll(lat, lon, R) { const phi = (lon + 180) * Math.PI / 180, th = (90 - lat) * Math.PI / 180; return new T.Vector3(-R * Math.cos(phi) * Math.sin(th), R * Math.cos(th), R * Math.sin(phi) * Math.sin(th)); }
function glowTex(c1 = '255,255,255') { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${c1},1)`); g.addColorStop(.25, `rgba(${c1},.6)`); g.addColorStop(1, `rgba(${c1},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
function stars(n, R) {
  const g = new T.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const v = new T.Vector3().randomDirection ? new T.Vector3().randomDirection() : new T.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); v.multiplyScalar(R * (.7 + Math.random() * .3)); p.set([v.x, v.y, v.z], i * 3); const b = .25 + Math.random() * .75; c.set([b, b, b * 1.05], i * 3); }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3));
  return new T.Points(g, new T.PointsMaterial({ size: .06, vertexColors: true, transparent: true, opacity: .9, depthWrite: false }));
}

/* Earth (shared shader) */
const EARTH_V = `varying vec2 vUv;varying vec3 vN;varying vec3 vW;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const EARTH_F = `uniform sampler2D dayMap;uniform sampler2D nightMap;uniform vec3 sunDir;varying vec2 vUv;varying vec3 vN;varying vec3 vW;
void main(){vec3 n=normalize(vN);vec3 v=normalize(cameraPosition-vW);float d=dot(n,sunDir);
vec3 day=texture2D(dayMap,vUv).rgb;vec3 nite=texture2D(nightMap,vUv).rgb;float lit=smoothstep(-.12,.35,d);
vec3 col=day*(.03+1.25*clamp(d,0.,1.));float ocean=smoothstep(.02,.12,day.b-day.r);
vec3 h=normalize(sunDir+v);col+=vec3(1.,.82,.66)*pow(max(dot(n,h),0.),70.)*ocean*.6*lit;
col=mix(nite*vec3(1.5,1.1,.75),col,lit);col+=vec3(1.,.42,.18)*pow(1.-abs(d),12.)*.3;
float f=pow(1.-max(dot(n,v),0.),3.2);vec3 hz=mix(vec3(.92,.56,.38),vec3(.64,.78,1.),smoothstep(-.1,.5,d));col=mix(col,hz*smoothstep(-.35,.45,d)*.95,f*.5);
float g=dot(col,vec3(.299,.587,.114));col=mix(vec3(g),col,.8);col*=vec3(.95,1.,1.07);gl_FragColor=vec4(col,1.);}`;
const CLOUD_F = `uniform sampler2D map;uniform vec3 sunDir;varying vec2 vUv;varying vec3 vN;varying vec3 vW;
void main(){vec3 n=normalize(vN);float d=dot(n,sunDir);float a=texture2D(map,vUv).a;vec3 c=vec3(.96,.97,1.)*(.03+clamp(d,0.,1.)*1.05)+vec3(1.,.45,.2)*pow(1.-abs(d),10.)*.3;gl_FragColor=vec4(c,a*.85*smoothstep(-.35,.15,d));}`;
const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x);vec3 f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n3(p);p*=2.07;a*=.5;}return v;}`;
const ATM_V = `varying vec3 vN;varying vec3 vWN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vWN=normalize(mat3(modelMatrix)*normal);vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const ATM_F = `uniform vec3 sunDir;uniform float edge;uniform float time;uniform float glow;varying vec3 vN;varying vec3 vWN;varying vec3 vP;${NOISE}
void main(){float d=-dot(vN,vec3(0.,0.,1.));float i=pow(smoothstep(0.,edge,d),2.4);
float w=fbm(vP*5.+vec3(time*.03,time*.02,-time*.025));i*=.55+.9*w;
float s=dot(vWN,sunDir);vec3 c=mix(vec3(.98,.58,.38),vec3(.62,.77,1.),smoothstep(-.1,.5,s));float a=i*smoothstep(-.5,.2,s)*glow;gl_FragColor=vec4(c*a,a);}`;
const HALO_V = `attribute float aAng;attribute float aRad;attribute float aSize;attribute float aSeed;attribute float aFade;uniform float time;uniform float uScale;uniform vec3 sunDir;varying float vA;varying vec3 vC;varying float vRot;
void main(){float ang=aAng+time*(.004+aSeed*.01)*(aSeed>.5?1.:-1.);float r=aRad*(1.+.012*sin(time*.4+aSeed*40.));vec3 lp=vec3(cos(ang)*r,sin(ang)*r,0.);
vec4 wp=modelMatrix*vec4(lp,1.);vec3 dir=normalize(wp.xyz-modelMatrix[3].xyz);float s=dot(dir,sunDir);
vC=mix(vec3(1.,.6,.4),vec3(.68,.8,1.),smoothstep(-.1,.5,s));vA=aFade*smoothstep(-.55,.2,s)*(.55+.45*sin(time*.3+aSeed*90.));vRot=aSeed*6.28+time*.05;
vec4 mv=viewMatrix*wp;gl_PointSize=aSize*uScale/-mv.z;gl_Position=projectionMatrix*mv;}`;
const HALO_F = `uniform sampler2D map;uniform float op;varying float vA;varying vec3 vC;varying float vRot;void main(){vec2 p=gl_PointCoord-.5;float c=cos(vRot),s=sin(vRot);p=mat2(c,-s,s,c)*p+.5;float t=texture2D(map,p).a;float a=t*vA*op;gl_FragColor=vec4(vC*a,a);}`;
let smokeT = null;
function smokeTex() { if (smokeT) return smokeT; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const px = 64 + (Math.random() - .5) * 50, py = 64 + (Math.random() - .5) * 50, r = 14 + Math.random() * 30; const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  const m = x.createRadialGradient(64, 64, 30, 64, 64, 64); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = m; x.fillRect(0, 0, 128, 128);
  return smokeT = new T.CanvasTexture(c); }
function makeEarth(R, maps, sunDir, seg = 96, pw = 4.2) {
  const grp = new T.Group();
  const em = new T.ShaderMaterial({ uniforms: { dayMap: { value: maps.day }, nightMap: { value: maps.night }, sunDir: { value: sunDir } }, vertexShader: EARTH_V, fragmentShader: EARTH_F });
  const earth = new T.Mesh(new T.SphereGeometry(R, seg, seg), em); grp.add(earth);
  let clouds = null;
  if (maps.clouds) { clouds = new T.Mesh(new T.SphereGeometry(R * 1.012, seg, seg), new T.ShaderMaterial({ uniforms: { map: { value: maps.clouds }, sunDir: { value: sunDir } }, vertexShader: EARTH_V, fragmentShader: CLOUD_F, transparent: true, depthWrite: false })); grp.add(clouds); }
  const atm = new T.Group(), k = 1.07;
  const shellU = { glow: { value: .55 }, sunDir: { value: sunDir }, edge: { value: Math.sqrt(1 - 1 / (k * k)) }, time: { value: 0 } };
  const shell = new T.Mesh(new T.SphereGeometry(R * k, seg, seg), new T.ShaderMaterial({ uniforms: shellU, vertexShader: ATM_V, fragmentShader: ATM_F, side: T.BackSide, blending: T.AdditiveBlending, transparent: true, depthWrite: false }));
  atm.add(shell);
  const N = 2400, g = new T.BufferGeometry(), A = new Float32Array(N), Rr = new Float32Array(N), S = new Float32Array(N), Sd = new Float32Array(N), F = new Float32Array(N), P = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { A[i] = Math.random() * Math.PI * 2; const gsn = Math.abs((Math.random() + Math.random() + Math.random() - 1.5) / 1.5); Rr[i] = R * (1.0 + gsn * .055); S[i] = R * (.035 + Math.random() * .075); Sd[i] = Math.random(); F[i] = Math.pow(1 - gsn, 2); }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aAng', new T.BufferAttribute(A, 1)); g.setAttribute('aRad', new T.BufferAttribute(Rr, 1)); g.setAttribute('aSize', new T.BufferAttribute(S, 1)); g.setAttribute('aSeed', new T.BufferAttribute(Sd, 1)); g.setAttribute('aFade', new T.BufferAttribute(F, 1));
  const haloU = { time: { value: 0 }, uScale: { value: 400 }, sunDir: { value: sunDir }, map: { value: smokeTex() }, op: { value: .24 } };
  const halo = new T.Points(g, new T.ShaderMaterial({ uniforms: haloU, vertexShader: HALO_V, fragmentShader: HALO_F, blending: T.AdditiveBlending, transparent: true, depthWrite: false }));
  halo.frustumCulled = false; const bill = new T.Group(); bill.add(halo); atm.add(bill);
  const update = (cam, t, hpx) => { shellU.time.value = t; haloU.time.value = t; haloU.uScale.value = hpx * .5 * cam.projectionMatrix.elements[5]; bill.quaternion.copy(cam.quaternion); };
  return { grp, earth, clouds, atm, update, haloU, shellU };
}

/* ================= HERO EARTH ================= */
const mapsP = hasGL ? Promise.all([tex('earth.jpg'), tex('lights.jpg'), tex('clouds.png')]).then(([day, night, clouds]) => { [day, night].forEach(t => t && (t.encoding = T.sRGBEncoding, t.anisotropy = 4)); return { day, night, clouds }; }) : Promise.resolve(null);
if (!hasGL) loaded = need;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; }, { passive: true });

const hero = $('#s-hero'), ecv = $('#earth');
if (hasGL && ecv) mapsP.then(maps => {
  if (!maps || !maps.day) return;
  const r = mkRenderer(ecv, 0x07090d), scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 200);
  cam.position.set(0, 0, 10);
  const sun = new T.Vector3(-1.1, .55, .75).normalize();
  scene.add(stars(2600, 60));
  const R = 2.35, E = makeEarth(R, maps, sun, 128);
  const tilt = new T.Group(); tilt.rotation.z = .41; tilt.rotation.x = .18; scene.add(tilt);
  const spin = new T.Group(); tilt.add(spin); spin.add(E.grp); scene.add(E.atm);
  // network: cities + arcs + pulses
  const C = { del: [28.6, 77.2], bom: [19.1, 72.9], hyd: [17.4, 78.5], vtz: [17.7, 83.3], blr: [12.97, 77.6], sin: [1.35, 103.8], tyo: [35.7, 139.7], syd: [-33.9, 151.2], dxb: [25.2, 55.3], nbo: [-1.3, 36.8], los: [6.5, 3.4], lon: [51.5, -.1], ber: [52.5, 13.4], nyc: [40.7, -74], sao: [-23.5, -46.6], sfo: [37.8, -122.4], yto: [43.7, -79.4], jnb: [-26.2, 28], sel: [37.6, 127], par: [48.9, 2.35], cai: [30, 31.2], jkt: [-6.2, 106.8], mex: [19.4, -99.1] };
  const routes = [['del', 'lon'], ['del', 'nyc'], ['del', 'tyo'], ['del', 'dxb'], ['hyd', 'sin'], ['hyd', 'syd'], ['vtz', 'sin'], ['vtz', 'jkt'], ['bom', 'nbo'], ['bom', 'jnb'], ['bom', 'ber'], ['blr', 'sfo'], ['blr', 'sel'], ['dxb', 'cai'], ['lon', 'nyc'], ['par', 'los'], ['nyc', 'sao'], ['yto', 'mex'], ['tyo', 'sfo'], ['del', 'par'], ['hyd', 'yto'], ['sin', 'syd']];
  const net = new T.Group(); spin.add(net);
  const dotT = glowTex('255,120,90'), goldT = glowTex('255,214,150');
  for (const k in C) { const s = new T.Sprite(new T.SpriteMaterial({ map: ['del', 'hyd', 'vtz', 'bom', 'blr'].includes(k) ? dotT : goldT, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); s.position.copy(ll(...C[k], R * 1.005)); s.scale.setScalar(['del', 'hyd', 'vtz'].includes(k) ? .22 : .14); net.add(s); }
  const pulses = [];
  routes.forEach(([a, b], i) => {
    const p1 = ll(...C[a], R), p2 = ll(...C[b], R), dist = p1.distanceTo(p2);
    const mid = p1.clone().add(p2).normalize().multiplyScalar(R + dist * .28);
    const curve = new T.QuadraticBezierCurve3(p1, mid, p2);
    const g = new T.BufferGeometry().setFromPoints(curve.getPoints(64));
    net.add(new T.Line(g, new T.LineBasicMaterial({ color: i % 3 ? 0xe8b46a : 0xff6b4f, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false })));
    const s = new T.Sprite(new T.SpriteMaterial({ map: i % 3 ? goldT : dotT, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(.12); net.add(s);
    pulses.push({ curve, s, o: Math.random(), sp: .12 + Math.random() * .1 });
  });
  // orbit ring + tiny satellite
  const orbit = new T.Group(); orbit.rotation.set(1.25, .2, -.35); scene.add(orbit);
  const ringPts = []; for (let i = 0; i <= 200; i++) { const a = i / 200 * Math.PI * 2; ringPts.push(new T.Vector3(Math.cos(a) * R * 1.42, Math.sin(a) * R * 1.42, 0)); }
  orbit.add(new T.Line(new T.BufferGeometry().setFromPoints(ringPts), new T.LineBasicMaterial({ color: 0xd8a67a, transparent: true, opacity: .28 })));
  const msat = new T.Group(); const sm = new T.MeshBasicMaterial({ color: 0xe9e2d6 }); msat.add(new T.Mesh(new T.BoxGeometry(.07, .07, .07), sm)); const pm = new T.MeshBasicMaterial({ color: 0x8aa0c0 }); [-1, 1].forEach(sg => { const p = new T.Mesh(new T.BoxGeometry(.16, .005, .06), pm); p.position.x = sg * .12; msat.add(p); });
  const sg = new T.Sprite(new T.SpriteMaterial({ map: dotT, blending: T.AdditiveBlending, transparent: true, depthWrite: false })); sg.scale.setScalar(.18); msat.add(sg); orbit.add(msat);
  // face India
  const ind = ll(20, 80, 1); spin.rotation.y = Math.atan2(-ind.x, ind.z) - .5;
  const baseRot = spin.rotation.y;
  watch(hero);
  const hud = $('.hero .hud');
  let last = performance.now();
  const loop = now => {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (vis.get(hero) === false) return;
    fit(r, cam, ecv);
    const p = clamp(scrollY / (hero.offsetHeight || innerHeight), 0, 1.2);
    mouse.x = lerp(mouse.x, mouse.tx, .05); mouse.y = lerp(mouse.y, mouse.ty, .05);
    const wide = cam.aspect > 1.1, ox = wide ? 1.35 : 0, oy = wide ? .55 : 1.0;
    spin.rotation.y += reduce ? 0 : dt * .03;
    if (E.clouds) E.clouds.rotation.y += reduce ? 0 : dt * .006;
    const ex = ox - p * ox * .6, ey = oy - p * 3.1, sc = (wide ? .86 : .7) * (1 + p * .75);
    tilt.position.set(ex, ey, 0); tilt.scale.setScalar(sc); E.atm.position.copy(tilt.position); E.atm.scale.setScalar(sc);
    orbit.position.copy(tilt.position); orbit.scale.setScalar(sc);
    msat.position.set(Math.cos(now * .00018) * R * 1.42, Math.sin(now * .00018) * R * 1.42, 0);
    pulses.forEach(q => { const t = (q.o + now / 1000 * q.sp) % 1; q.s.position.copy(q.curve.getPoint(t)); q.s.material.opacity = Math.sin(t * Math.PI); });
    cam.position.x = lerp(cam.position.x, mouse.x * .6, .08); cam.position.y = lerp(cam.position.y, -mouse.y * .4, .08); cam.lookAt(0, 0, 0);
    if (hud) hud.style.transform = `translate3d(0,${-p * 140}px,0)`; if (hud) hud.style.opacity = String(1 - clamp(p * 1.4 - .2, 0, 1));
    E.update(cam, now / 1000, ecv.height);
    r.render(scene, cam);
  };
  requestAnimationFrame(loop);
});

/* ================= VISION: giant text + orbiting satellite ================= */
const vsec = $('#s-vision'), giant = $('#giant'), osat = $('#osat');
function vision() {
  if (!vsec) return; const r = vsec.getBoundingClientRect(); const p = clamp(1 - (r.bottom) / (r.height + innerHeight), 0, 1);
  if (giant) giant.style.transform = `translate3d(${lerp(8, -38, p)}vw,0,0)`;
  if (osat) { const t = -Math.PI * .85 + p * Math.PI * 1.6; const x = 800 + 720 * Math.cos(t), y = 560 + 330 * Math.sin(t); const ang = Math.atan2(330 * Math.cos(t), -720 * Math.sin(t)) * 180 / Math.PI; osat.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})`); }
}

/* ================= MOSAIC (pixel → sharp) ================= */
const msec = $('#s-mosaic'), mcv = $('#mos'), mosv = $('#mosv'), mread = $('.mosaic .read i');
let msrc = null, mlast = -1;
(function buildMosaic() {
  if (!mcv) return;
  const img = new Image(); img.onload = () => {
    const li = new Image(); li.onload = () => {
      // region: lon -25..155, lat -42..62  (Africa, Europe, Asia, Oceania)
      const W = img.width, H = img.height, x0 = (155 / 360) * W, x1 = (335 / 360) * W, y0 = (28 / 180) * H, y1 = (132 / 180) * H;
      const c = document.createElement('canvas'); c.width = 1600; c.height = Math.round(1600 * (y1 - y0) / (x1 - x0)); const x = c.getContext('2d');
      x.filter = 'saturate(.7) contrast(1.08) brightness(.8)'; x.drawImage(img, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height); x.filter = 'none';
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = .3; x.drawImage(li, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      const g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, 'rgba(230,140,90,.18)'); g.addColorStop(.5, 'rgba(20,30,50,0)'); g.addColorStop(1, 'rgba(60,110,180,.2)'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
      const P = (lat, lon) => [(lon + 25) / 180 * c.width, (62 - lat) / 104 * c.height];
      const hub = P(20, 80), pts = [[51.5, -.1], [52.5, 13.4], [25.2, 55.3], [1.35, 103.8], [35.7, 139.7], [-33.9, 151.2], [-1.3, 36.8], [6.5, 3.4], [-26.2, 28], [37.6, 127], [30, 31.2], [-6.2, 106.8], [55.7, 37.6]];
      x.lineWidth = 2.2; pts.forEach(([a, b], i) => { const [px, py] = P(a, b); const mx = (hub[0] + px) / 2, my = Math.min(hub[1], py) - 120; x.strokeStyle = i % 3 ? 'rgba(240,190,120,.75)' : 'rgba(230,80,60,.85)'; x.beginPath(); x.moveTo(hub[0], hub[1]); x.quadraticCurveTo(mx, my, px, py); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 5, 0, 7); x.fill(); });
      x.fillStyle = '#e5503f'; x.beginPath(); x.arc(hub[0], hub[1], 9, 0, 7); x.fill(); x.strokeStyle = 'rgba(229,80,63,.5)'; x.lineWidth = 2; x.beginPath(); x.arc(hub[0], hub[1], 22, 0, 7); x.stroke();
      msrc = c; mlast = -1;
    }; li.src = 'lights.jpg';
  }; img.src = 'earth.jpg';
})();
function mosaic() {
  if (!msec || !mcv || !msrc) return; const r = msec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  const p = secProgress(msec), b = Math.max(1, Math.round(lerp(72, 1, ease(clamp(p * 1.25, 0, 1)))));
  const w = mcv.clientWidth, h = mcv.clientHeight; const cw = Math.round(w * DPR), ch = Math.round(h * DPR);
  if (b === mlast && mcv.width === cw) return; mlast = b;
  mcv.width = cw; mcv.height = ch; const x = mcv.getContext('2d');
  const s = Math.max(cw / msrc.width, ch / msrc.height), dw = msrc.width * s, dh = msrc.height * s, dx = (cw - dw) / 2, dy = (ch - dh) / 2;
  if (b <= 1) { x.imageSmoothingEnabled = true; x.drawImage(msrc, dx, dy, dw, dh); }
  else { const bs = b * DPR, tw = Math.ceil(cw / bs), th = Math.ceil(ch / bs); const t = mosaic.tmp || (mosaic.tmp = document.createElement('canvas')); t.width = tw; t.height = th; const tx = t.getContext('2d'); tx.imageSmoothingEnabled = true; tx.drawImage(msrc, dx / bs, dy / bs, dw / bs, dh / bs); x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, tw * bs, th * bs); }
  if (mosv) mosv.textContent = String(b).padStart(2, '0'); if (mread) mread.style.setProperty('--p', Math.round((1 - (b - 1) / 71) * 100) + '%');
}

/* ================= SERVICES: white clay isometric scenes ================= */
const ssec = $('#s-services'), ccv = $('#clay');
let clay = null;
if (hasGL && ccv) {
  const r = mkRenderer(ccv, 0xe3e4e0); r.outputEncoding = T.LinearEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(); scene.fog = new T.Fog(0xe3e4e0, 26, 40);
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 100); cam.userData.frustum = 10; cam.position.set(13, 11, 13); cam.lookAt(0, .6, 0);
  scene.add(new T.HemisphereLight(0xffffff, 0xb9b6ae, .55));
  const sunL = new T.DirectionalLight(0xfffaf4, .75); sunL.position.set(-6, 14, 8); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); Object.assign(sunL.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 }); sunL.shadow.bias = -.0006; sunL.shadow.radius = 4; scene.add(sunL);
  const fill = new T.DirectionalLight(0xfff2ea, .25); fill.position.set(8, 6, -6); scene.add(fill);
  const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: .16 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.42; floor.receiveShadow = true; scene.add(floor);
  const grid = new T.GridHelper(60, 60, 0xc9cac5, 0xd3d4cf); grid.position.y = -.41; grid.material.transparent = true; grid.material.opacity = .55; scene.add(grid);
  const M = { a: new T.MeshStandardMaterial({ color: 0xe6e4df, roughness: .85 }), b: new T.MeshStandardMaterial({ color: 0xd8d5cf, roughness: .9 }), c: new T.MeshStandardMaterial({ color: 0xc8c5be, roughness: .9 }), red: new T.MeshBasicMaterial({ color: 0xe0442f }), dark: new T.MeshStandardMaterial({ color: 0x9a9893, roughness: .6 }) };
  const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const box = (g, w, h, d, x, y, z, m = M.a, ry = 0) => { const geo = new T.BoxGeometry(w, h, d); geo.translate(0, h / 2, 0); const o = sh(new T.Mesh(geo, m)); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  const cyl = (g, rt, rb, h, x, y, z, m = M.a, seg = 24) => { const geo = new T.CylinderGeometry(rt, rb, h, seg); geo.translate(0, h / 2, 0); const o = sh(new T.Mesh(geo, m)); o.position.set(x, y, z); g.add(o); return o; };
  const ball = (g, rad, x, y, z, m = M.a) => { const geo = new T.SphereGeometry(rad, 20, 14); geo.translate(0, rad, 0); const o = sh(new T.Mesh(geo, m)); o.position.set(x, y, z); g.add(o); return o; };
  const cone = (g, rad, h, x, y, z, m = M.a) => { const geo = new T.ConeGeometry(rad, h, 16); geo.translate(0, h / 2, 0); const o = sh(new T.Mesh(geo, m)); o.position.set(x, y, z); g.add(o); return o; };
  const person = (g, x, y, z, m = M.a) => { cyl(g, .13, .17, .5, x, y, z, m, 14); ball(g, .12, x, y + .52, z, m); };
  const tree = (g, x, y, z, s = 1) => { cyl(g, .05 * s, .06 * s, .3 * s, x, y, z, M.b, 8); ball(g, .28 * s, x, y + .22 * s, z); };
  const brackets = (g, cx, cz, w, d, y) => { const L = .42, t = .05; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const x = cx + sx * w / 2, z = cz + sz * d / 2; const a = new T.Mesh(new T.BoxGeometry(L, .02, t), M.red); a.position.set(x - sx * L / 2, y, z); g.add(a); const b = new T.Mesh(new T.BoxGeometry(t, .02, L), M.red); b.position.set(x, y, z - sz * L / 2); g.add(b); }); };
  const chev = (g, x, z, y, rot) => { const c = new T.Group(); const a = new T.Mesh(new T.BoxGeometry(.32, .02, .05), M.red); a.rotation.y = .7; a.position.x = -.11; const b = a.clone(); b.rotation.y = -.7; b.position.x = .11; a.position.z = b.position.z = 0; c.add(a, b); c.position.set(x, y, z); c.rotation.y = rot; g.add(c); };
  const relay = (g, tx, ty, tz) => { // floating mini satellite + red beam (as in the reference look)
    const s = new T.Group(); s.position.set(-4.2, 3.9, -3.2); g.add(s);
    const core = new T.Mesh(new T.SphereGeometry(.34, 24, 16), M.a); core.castShadow = true; s.add(core);
    [-1, 1].forEach(k => { const p = new T.Mesh(new T.BoxGeometry(.75, .03, .32), M.b); p.position.x = k * .72; p.castShadow = true; s.add(p); });
    const pts = [new T.Vector3(-4.2, 3.6, -3.2), new T.Vector3(-4.2, ty + .02, -3.2), new T.Vector3(tx, ty + .02, -3.2), new T.Vector3(tx, ty + .02, tz)];
    const geo = new T.BufferGeometry().setFromPoints(pts); g.add(new T.Line(geo, new T.LineBasicMaterial({ color: 0xe0442f })));
    const dot = new T.Mesh(new T.CylinderGeometry(.09, .09, .02, 16), M.red); dot.position.set(tx, ty + .02, tz); g.add(dot);
    g.userData.relay = s;
  };
  const base = (g, w, d) => box(g, w, .4, d, 0, -.4, 0, M.b);
  const scenes = [];
  // 0 Advisory network: round-table session
  { const g = new T.Group(); base(g, 9.4, 7.4);
    cyl(g, 1.45, 1.45, .12, 0, .55, 0); cyl(g, .12, .3, .55, 0, 0, 0, M.b);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, x = Math.cos(a) * 2.05, z = Math.sin(a) * 2.05; box(g, .42, .32, .42, x, 0, z, M.b, -a); person(g, x, .32, z); box(g, .34, .03, .24, Math.cos(a) * 1.05, .67, Math.sin(a) * 1.05, M.c, -a); }
    box(g, .9, .04, .6, 0, .67, 0, M.c); ball(g, .22, 0, .71, 0); // centre globe
    box(g, 2.8, 1.6, .1, -2.6, .9, -2.6, M.a, Math.PI / 4); cyl(g, .05, .05, .9, -2.6, 0, -2.6, M.b, 8);
    tree(g, 3.6, 0, -2.8, 1.2); tree(g, 3.9, 0, 2.6, 1); tree(g, -3.8, 0, 2.8, .9);
    brackets(g, 0, 0, 5.4, 5.4, .02); chev(g, 0, 3.05, .03, 0); chev(g, 0, -3.05, .03, Math.PI); chev(g, 3.05, 0, .03, -Math.PI / 2); chev(g, -3.05, 0, .03, Math.PI / 2);
    relay(g, 0, .02, 0); scenes.push(g); }
  // 1 Entrepreneur advisory: startup street + growth bars
  { const g = new T.Group(); base(g, 9.4, 7.4);
    box(g, 9.4, .02, 1.1, 0, 0, .4, M.c); box(g, 1.1, .02, 7.4, -1.2, 0, 0, M.c);
    for (let i = -4; i <= 4; i++) box(g, .4, .025, .08, i, .005, .4, M.a);
    box(g, 1.6, 1.1, 1.3, 1.2, 0, -1.6); box(g, 1.7, .08, .5, 1.2, .8, -.85, M.c); // shop + awning
    box(g, 1.2, 3.2, 1.2, 3.3, 0, -2.2); box(g, 1.0, .5, 1.0, 3.3, 3.2, -2.2, M.b); // office tower
    box(g, 2.2, 1.0, 1.6, -3.1, 0, -2.2); [-3.8, -3.1, -2.4].forEach(x => box(g, .7, .35, 1.6, x, 1.0, -2.2, M.b)); cyl(g, .13, .15, 1.2, -2.2, 1.0, -2.8, M.b, 12); // factory
    box(g, 1, .8, 1, -3.3, 0, 2.2); cone(g, .82, .6, -3.3, .8, 2.2, M.b); box(g, 1, .8, 1, -3.3 + 1.4, 0, 2.2); cone(g, .82, .6, -1.9, .8, 2.2, M.b);
    [[.9, .4], [1.5, .8], [2.1, 1.3], [2.7, 2.0]].forEach(([x, h], i) => box(g, .42, h, .42, x + .4, 0, 2.2, i === 3 ? M.red : M.a));
    tree(g, -.3, 0, -2.8); tree(g, 4.2, 0, .9, .8); tree(g, .2, 0, 3.0, .9);
    brackets(g, 1.2, -1.6, 2.4, 2.2, .03); chev(g, 1.2, -.1, .03, 0);
    relay(g, 1.2, 1.1, -1.6); scenes.push(g); }
  // 2 Partnership summit: stage, audience, MOU table, flags
  { const g = new T.Group(); base(g, 9.4, 7.4);
    box(g, 6.2, .35, 1.8, 0, 0, -2.6, M.b); box(g, 4.4, 2.2, .12, 0, .35, -3.35); box(g, .6, .9, .45, -2.2, .35, -2.3); person(g, -2.2, .35, -2.75);
    for (let rI = 0; rI < 3; rI++) for (let c = -3; c <= 3; c++) { const x = c * .85, z = .3 + rI * 1.0; box(g, .5, .3, .45, x, 0, z, M.b); if ((rI + c) % 3) person(g, x, .3, z); }
    box(g, 2.2, .55, .8, 1.6, .35, -2.2, M.a); person(g, 1.1, .35, -2.75); person(g, 2.1, .35, -2.75); box(g, .5, .02, .35, 1.6, .9, -2.2, M.c);
    [[3.4, 0], [4.0, 0]].forEach(([x], i) => { cyl(g, .03, .03, 1.7, x, .35, -2.9, M.dark, 8); box(g, .6, .38, .03, x + .3, 1.6, -2.9, i ? M.c : M.a); });
    brackets(g, 1.6, -2.2, 2.8, 1.5, .4); chev(g, 1.6, -1.1, .4, 0);
    relay(g, 1.6, .9, -2.2); scenes.push(g); }
  // 3 Technology & innovation: PCB, IoT tower, robot arm, smart farm + drone
  { const g = new T.Group(); base(g, 9.4, 7.4);
    box(g, 3.6, .14, 2.6, -1.8, 0, -1.6, M.a); for (let i = 0; i < 6; i++) box(g, .5, .16, .5, -3.1 + (i % 3) * 1.1, .14, -2.3 + Math.floor(i / 3) * 1.2, i === 1 ? M.c : M.b);
    for (let i = 0; i < 7; i++) box(g, 3.2, .02, .04, -1.8, .14, -2.8 + i * .4, M.c);
    box(g, 1.1, .3, 1.1, -1.8, .14, -1.6, M.c); // CPU
    cyl(g, .08, .16, 3.4, 3.2, 0, -2.6, M.a, 8); [1.2, 2.0, 2.8].forEach(h => cyl(g, .42, .42, .04, 3.2, h, -2.6, M.b, 20)); ball(g, .14, 3.2, 3.4, -2.6, M.red);
    cyl(g, .45, .55, .3, 1.5, 0, .1, M.b); cyl(g, .16, .16, 1.1, 1.5, .3, .1); const arm = box(g, .22, 1.0, .22, 1.5, 1.35, .1); arm.rotation.z = -.9; box(g, .3, .25, .3, 2.25, 1.75, .1, M.c);
    for (let i = 0; i < 6; i++) box(g, 3.8, .16, .26, -1.9, 0, 1.2 + i * .42, M.c); for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) ball(g, .1, -3.5 + k * .55, .16, 1.2 + i * .42, M.a);
    const drone = new T.Group(); drone.position.set(-1.9, 2.4, 2.2); g.add(drone); box(drone, .5, .12, .5, 0, 0, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { box(drone, .5, .03, .05, a * .25, .06, b * .25, M.b, Math.PI / 4); cyl(drone, .18, .18, .02, a * .38, .14, b * .38, M.c); }); g.userData.drone = drone;
    [[3.5, 1.6], [3.5, 2.6]].forEach(([x, z]) => { const p = box(g, 1.4, .05, .8, x, .5, z, M.c); p.rotation.x = -.5; cyl(g, .04, .04, .5, x, 0, z, M.dark, 8); });
    brackets(g, 1.6, .1, 1.9, 1.9, .03); chev(g, 1.6, 1.25, .03, 0);
    relay(g, 1.5, .3, .1); scenes.push(g); }
  scenes.forEach((g, i) => { g.visible = i === 0; scene.add(g); g.traverse(o => { if (o.isMesh) { o.userData.s = o.scale.clone(); o.userData.d = Math.hypot(o.position.x, o.position.z); } }); });
  let cur = 0, anim = { t: 1, from: -1 };
  function show(i) {
    if (i === cur) return; const from = cur; cur = i; anim = { t: 0, from };
    scenes[i].visible = true;
    $$('.svc').forEach(s => s.classList.toggle('on', +s.dataset.i === i));
    $$('.prog button').forEach(b => b.setAttribute('aria-selected', +b.dataset.i === i));
  }
  clay = { show, get cur() { return cur; } };
  watch(ssec);
  let last = performance.now();
  const loop = now => {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (vis.get(ssec) === false) return;
    fit(r, cam, ccv);
    if (anim.t < 1) {
      anim.t = Math.min(1, anim.t + dt / (reduce ? .01 : 1.1));
      scenes.forEach((g, gi) => {
        if (gi !== cur && gi !== anim.from) { g.visible = false; return; }
        g.traverse(o => { if (!o.isMesh || !o.userData.s) return; const s0 = o.userData.s;
          if (gi === cur) { const k = clamp((anim.t * 1.6 - o.userData.d * .06), 0, 1); const e = k === 1 ? 1 : 1 - Math.pow(1 - k, 3) * Math.cos(k * 4); o.scale.set(s0.x, Math.max(.001, s0.y * e), s0.z); }
          else { const k = clamp(anim.t * 2.5, 0, 1); o.scale.set(s0.x, Math.max(.001, s0.y * (1 - ease(k))), s0.z); if (k >= 1) g.visible = false; } });
      });
    }
    mouse.x = lerp(mouse.x, mouse.tx, .05);
    scenes[cur].rotation.y = Math.sin(now / 4000) * .05 + mouse.x * .12;
    const rl = scenes[cur].userData.relay; if (rl) rl.position.y = 3.9 + Math.sin(now / 900) * .12;
    const dr = scenes[cur].userData.drone; if (dr) { dr.position.y = 2.4 + Math.sin(now / 600) * .15; dr.position.x = -1.9 + Math.sin(now / 2200) * 1.2; }
    r.render(scene, cam);
  };
  requestAnimationFrame(loop);
}
$$('.prog button').forEach(b => b.addEventListener('click', () => {
  const i = +b.dataset.i;
  if (innerWidth > 900 && ssec) { const top = ssec.offsetTop + (ssec.offsetHeight - innerHeight) * ((i + .5) / 4); scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' }); }
  if (clay) clay.show(i); else { $$('.svc').forEach(s => s.classList.toggle('on', +s.dataset.i === i)); $$('.prog button').forEach(x => x.setAttribute('aria-selected', x === b)); }
}));
function services() {
  if (!ssec || innerWidth <= 900) return; const p = secProgress(ssec), i = clamp(Math.floor(p * 4), 0, 3);
  $$('.prog button i').forEach((el, k) => el.style.width = (clamp(p * 4 - k, 0, 1) * 100) + '%');
  if (clay && clay.cur !== i) clay.show(i);
}

/* ================= TECH: gold-foil satellite over Earth ================= */
const tsec = $('#s-tech'), scv = $('#sat');
if (hasGL && scv) mapsP.then(maps => {
  const r = mkRenderer(scv, 0x141a24); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 300); cam.position.set(0, 0, 12);
  // environment for metal reflections
  const envScene = new T.Scene(); const ec = document.createElement('canvas'); ec.width = 16; ec.height = 256; const ex = ec.getContext('2d'); const eg = ex.createLinearGradient(0, 0, 0, 256);
  eg.addColorStop(0, '#05070b'); eg.addColorStop(.42, '#1c2a44'); eg.addColorStop(.5, '#f2b089'); eg.addColorStop(.56, '#3b5d93'); eg.addColorStop(1, '#0b1322'); ex.fillStyle = eg; ex.fillRect(0, 0, 16, 256);
  const et = new T.CanvasTexture(ec); et.encoding = T.sRGBEncoding; envScene.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.MeshBasicMaterial({ map: et, side: T.BackSide })));
  const lamp = new T.Mesh(new T.PlaneGeometry(30, 14), new T.MeshBasicMaterial({ color: 0xfff1e2 })); lamp.position.set(40, 14, 10); lamp.lookAt(0, 0, 0); envScene.add(lamp);
  const pm = new T.PMREMGenerator(r); const env = pm.fromScene(envScene, .02).texture; scene.environment = env;
  scene.add(stars(1800, 90));
  scene.add(new T.AmbientLight(0x6a7aa0, .25));
  const key = new T.DirectionalLight(0xffe2c8, 2.4); key.position.set(8, 5, 6); scene.add(key);
  const rim = new T.DirectionalLight(0x7fa6ff, 1.1); rim.position.set(-6, -2, -6); scene.add(rim);
  // earth limb at the bottom
  if (maps && maps.day) { const sun = new T.Vector3(.8, .55, .25).normalize(); const E = makeEarth(16, maps, sun, 128); E.haloU.op.value = .14; E.shellU.glow.value = .38; E.grp.position.set(3, -22.6, -14); E.atm.position.copy(E.grp.position); E.grp.rotation.set(.4, 2.2, 0); scene.add(E.grp, E.atm); scene.userData.E = E; }
  // gold foil texture
  const fc = document.createElement('canvas'); fc.width = fc.height = 512; const fx = fc.getContext('2d'); fx.fillStyle = '#c99d48'; fx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { const x = Math.random() * 512, y = Math.random() * 512, s = 10 + Math.random() * 46; const l = Math.random(); fx.fillStyle = `rgba(${l > .5 ? '255,236,180' : '110,74,20'},${.05 + Math.random() * .12})`; fx.beginPath(); fx.moveTo(x, y); for (let k = 0; k < 4; k++) fx.lineTo(x + (Math.random() - .5) * s * 2, y + (Math.random() - .5) * s * 2); fx.closePath(); fx.fill(); }
  const foil = new T.CanvasTexture(fc); foil.encoding = T.sRGBEncoding; foil.wrapS = foil.wrapT = T.RepeatWrapping;
  const bump = new T.CanvasTexture(fc); bump.wrapS = bump.wrapT = T.RepeatWrapping;
  const gold = new T.MeshStandardMaterial({ color: 0xffffff, map: foil, bumpMap: bump, bumpScale: .025, metalness: 1, roughness: .3, envMapIntensity: 1.4 });
  const silver = new T.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .9, roughness: .35 });
  const darkm = new T.MeshStandardMaterial({ color: 0x15181d, metalness: .5, roughness: .45 });
  const white = new T.MeshStandardMaterial({ color: 0xe9e6df, metalness: .1, roughness: .6 });
  // solar cells
  const pc = document.createElement('canvas'); pc.width = 512; pc.height = 384; const px = pc.getContext('2d'); px.fillStyle = '#9aa2ad'; px.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 8; i++) for (let k = 0; k < 6; k++) { const g = px.createLinearGradient(0, 0, 60, 60); g.addColorStop(0, '#26355a'); g.addColorStop(1, '#0f1729'); px.fillStyle = g; px.fillRect(4 + i * 63.5, 4 + k * 63.5, 59, 59); px.strokeStyle = 'rgba(160,180,220,.18)'; px.beginPath(); px.moveTo(4 + i * 63.5 + 29, 4 + k * 63.5); px.lineTo(4 + i * 63.5 + 29, 4 + k * 63.5 + 59); px.stroke(); }
  const ptex = new T.CanvasTexture(pc); ptex.encoding = T.sRGBEncoding;
  const panelM = new T.MeshStandardMaterial({ map: ptex, metalness: .7, roughness: .28, envMapIntensity: 1.2 });
  const sat = new T.Group(); scene.add(sat);
  const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); sat.add(o); return o; };
  add(new T.BoxGeometry(1.5, 1.8, 1.4), gold);
  add(new T.BoxGeometry(1.56, .12, 1.46), silver, 0, .96, 0); add(new T.BoxGeometry(1.56, .12, 1.46), silver, 0, -.96, 0);
  for (const [x, z] of [[-.78, -.71], [.78, -.71], [-.78, .71], [.78, .71]]) add(new T.CylinderGeometry(.035, .035, 2.0, 8), silver, x, 0, z);
  add(new T.CylinderGeometry(.42, .5, .9, 32, 1, true), darkm, .1, -1.4, .1); add(new T.TorusGeometry(.43, .04, 10, 40), silver, .1, -1.85, .1, Math.PI / 2);
  const lens = add(new T.CircleGeometry(.38, 32), new T.MeshStandardMaterial({ color: 0x0a0f1a, metalness: 1, roughness: .05 }), .1, -1.83, .1, Math.PI / 2); lens.rotation.x = Math.PI / 2;
  const dishG = new T.LatheGeometry(Array.from({ length: 12 }, (_, i) => new T.Vector2(i * .055, (i * .055) ** 2 * 1.3)), 32);
  const dish = add(dishG, white, -.5, 1.55, .3, -.6, 0, .3); dish.material.side = T.DoubleSide; add(new T.CylinderGeometry(.03, .03, .6, 8), silver, -.4, 1.2, .25, 0, 0, .3);
  add(new T.BoxGeometry(.3, .26, .3), white, .5, 1.15, -.4); add(new T.CylinderGeometry(.1, .1, .25, 16), darkm, .5, 1.4, -.4);
  for (const x of [-.4, .4]) add(new T.ConeGeometry(.09, .22, 12), silver, x, -1.1, -.6, Math.PI);
  const redL = add(new T.SphereGeometry(.05, 12, 8), new T.MeshBasicMaterial({ color: 0xff4a36 }), .76, .7, .72);
  [-1, 1].forEach(s => { add(new T.CylinderGeometry(.04, .04, .9, 8), silver, s * 1.2, .1, 0, 0, 0, Math.PI / 2); for (let k = 0; k < 3; k++) { add(new T.BoxGeometry(1.25, .04, 1.6), panelM, s * (2.0 + k * 1.32), .1, 0, 0, 0, s * .05); add(new T.BoxGeometry(1.29, .05, 1.64), silver, s * (2.0 + k * 1.32), .08, 0, 0, 0, s * .05); } });
  sat.scale.setScalar(.72);
  watch(tsec);
  let last = performance.now();
  const loop = now => {
    requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (vis.get(tsec) === false) return; fit(r, cam, scv);
    const p = clamp(1 - tsec.getBoundingClientRect().bottom / (tsec.offsetHeight + innerHeight), 0, 1);
    const wide = cam.aspect > 1.1;
    sat.position.set(wide ? -1.6 : 0, wide ? -.7 + (p - .5) * 1.2 : 2.3, 0); sat.scale.setScalar(wide ? .72 : .4);
    sat.rotation.set(.32 + mouse.ty * .2, -.55 + p * .9 + Math.sin(now * (reduce ? 0 : .00025)) * .12 + mouse.tx * .35, .22);
    redL.visible = Math.floor(now / 700) % 2 === 0;
    if (scene.userData.E) { scene.userData.E.grp.rotation.y += reduce ? 0 : dt * .01; scene.userData.E.update(cam, now / 1000, scv.height); }
    r.render(scene, cam);
  };
  requestAnimationFrame(loop);
});
// accordion
$$('.acc .it').forEach(it => $('button', it).addEventListener('click', () => { $$('.acc .it').forEach(o => { const on = o === it; o.classList.toggle('on', on); $('button', o).setAttribute('aria-expanded', on); }); }));

/* ================= EVENTS (live from database) ================= */
(async () => {
  const feat = $('#hfeat'), list = $('#hnews'); if (!feat || !WF.backend) return;
  const { db } = await WF.backend(); if (!db) return;
  const esc = WF.esc, fd = WF.fmtDate;
  db.collection('events').onSnapshot(s => {
    const today = new Date().toISOString().slice(0, 10);
    const ev = s.docs.map(d => ({ id: d.id, ...d.data() })); const up = ev.filter(e => (e.date || '') >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const past = ev.filter(e => (e.date || '') < today).sort((a, b) => b.date.localeCompare(a.date));
    const f = up[0];
    if (f) feat.innerHTML = `<div class="planet" aria-hidden="true"></div><span class="lbl">${fd(f.date)}${f.time ? ' · ' + esc(f.time) : ''} · ${esc(f.mode || 'Google Meet')}</span><h3>${esc(f.title)}</h3><p>${esc(f.topic || '')}${f.speakers ? ' — ' + esc(f.speakers) : ''}</p><div><a class="btn" href="events.html">Register</a></div>`;
    const rows = [...up.slice(1), ...past].slice(0, 5);
    if (rows.length) list.innerHTML = rows.map((e, i) => `<a href="events.html"><span class="d">${fd(e.date)} · ${esc(e.category || 'Event')}${(e.date || '') >= today ? '' : ' · Previous'}</span>${esc(e.title)}</a>`).join('');
  }, () => {});
})();

/* ================= JOURNEY (horizontal) ================= */
const jsec = $('#s-journey'), jtrack = $('#jtrack'), jc = $('#jc'), wsvg = $('#wsvg'), wpath = $('#wpath'), wsat = $('#wsat');
let wlen = 0, wW = 0;
function buildWave() { if (!wsvg) return; const w = wsvg.clientWidth, h = 60; if (w === wW) return; wW = w; wsvg.setAttribute('viewBox', `0 0 ${w} ${h}`); let d = `M0 ${h / 2}`; const wl = 240; for (let x = 0; x < w; x += wl / 2) { const up = (x / (wl / 2)) % 2 ? 1 : -1; d += ` Q${x + wl / 4} ${h / 2 + up * 26} ${Math.min(w, x + wl / 2)} ${h / 2}`; } wpath.setAttribute('d', d); wlen = wpath.getTotalLength(); }
function journey() {
  if (!jsec || !jtrack) return; buildWave();
  const p = secProgress(jsec), max = Math.max(0, jtrack.scrollWidth - innerWidth);
  jtrack.style.transform = `translate3d(${-p * max}px,0,0)`;
  const items = $$('.jitem', jtrack), i = clamp(Math.round(p * (items.length - 1)), 0, items.length - 1);
  items.forEach((el, k) => { el.classList.toggle('on', k === i); el.classList.toggle('open', k <= i); }); if (jc) jc.textContent = `${String(i + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
  if (wlen && wsat) { const L = p * wlen, a = wpath.getPointAtLength(L), b = wpath.getPointAtLength(Math.min(wlen, L + 1)); wsat.setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI).toFixed(1)}) scale(.8)`); }
}

/* ================= SECTION BAR ================= */
const sbar = $('#secbar'), slinks = sbar ? $$('.nav-l a', sbar) : [], secs = slinks.map(a => $(a.getAttribute('href')));
function secbar() {
  if (!sbar) return; const heroH = hero ? hero.offsetHeight : innerHeight; const foot = $('.foot'), fr = foot ? foot.getBoundingClientRect().top : 1e9;
  sbar.classList.toggle('show', scrollY > heroH * .7 && fr > innerHeight * .6);
  let act = -1; secs.forEach((s, i) => { if (!s) return; const r = s.getBoundingClientRect(); if (r.top < innerHeight * .5 && r.bottom > innerHeight * .5) act = i; });
  slinks.forEach((a, i) => { const on = i === act; if (on && !a.classList.contains('on') && WF.scramble) WF.scramble(a.querySelector('span') || a, 450); a.classList.toggle('on', on); });
  sbar._act = act;
}
if (sbar) $$('button', sbar).forEach(b => b.addEventListener('click', () => { const n = clamp((sbar._act ?? -1) + +b.dataset.dir, 0, secs.length - 1); secs[n]?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }));

/* ================= SCROLL LOOP ================= */
let ticking = false;
const onScroll = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; vision(); mosaic(); services(); journey(); secbar(); }); };
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', () => { wW = 0; mlast = -1; onScroll(); });
setInterval(() => { if (msrc && mlast === -1) mosaic(); }, 400);
onScroll();
}
