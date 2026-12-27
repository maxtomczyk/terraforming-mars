import * as THREE from 'three';
import { buildScene, CLOUD_LAYER, PLANET_RADIUS } from './scene.js';
import { TILES } from './tiles.js';

export { TILES };

const SQ3 = Math.sqrt(3);
const BONUS_KEYS = { plant: 'p', steel: 's', titanium: 't', card: 'c' };
const DIRS = [0, 1, 2, 3, 4, 5].map((k) => [Math.cos((k * Math.PI) / 3), Math.sin((k * Math.PI) / 3)]);

/** Final look. Change these to retune the picture; geometry is not affected. */
export const LOOK = {
  exposure: 0.78,
  bloomThreshold: 1.3,
  bloomStrength: 0.5,
  rimEarly: [1, 0.66, 0.46],
  rimLate: [0.6, 0.84, 1],
};

export const QUALITY = {
  high: { samples: 48, shadowMap: 3072, terrainRings: 620, terrainSegments: 1100, tileDetail: 64, foliageDetail: 2 },
  medium: { samples: 32, shadowMap: 2048, terrainRings: 380, terrainSegments: 700, tileDetail: 40, foliageDetail: 1 },
  low: { samples: 16, shadowMap: 1024, terrainRings: 260, terrainSegments: 480, tileDetail: 28, foliageDetail: 0 },
};

/** Samples that a new view needs before it replaces the enlarged old picture. Fewer would show grain. */
const QUIET_SAMPLES = 8;

/** Resolution of the red-to-green transition of the whole planet. */
export const TERRAFORM_STEPS = 10;

/** Default stage of plain cities. Depends on game progress only, never on neighbours. */
export const cityStageFor = (terraform) => (terraform < 1 / 3 ? 1 : terraform < 2 / 3 ? 2 : 3);

/** Converts public `spaces` into the internal cell list used by scene.js. */
export function toCells(spaces) {
  const count = {};
  spaces.forEach((s) => (count[s.row] = Math.max(count[s.row] || 0, s.col + 1)));
  const mid = Math.max(...spaces.map((s) => s.row)) / 2;
  const cells = spaces.map((s, i) => {
    const def = s.tile ? TILES[s.tile] : null;
    if (s.tile && !def) throw new Error(`Unknown tile: ${s.tile}`);
    if (def && def.board === 'moon') throw new Error(`${s.tile} belongs to the Moon board`);
    const plain = def && def.model.length === 1;
    return {
      id: s.id ?? i,
      r: s.row,
      i: s.col,
      sd: i,
      x: (s.col - (count[s.row] - 1) / 2) * SQ3,
      z: (s.row - mid) * 1.5,
      kind: !def ? 'E' : plain ? def.model : 'X',
      sp: def && !plain ? def.model : undefined,
      owner: s.owner || null,
      bonus: def ? [] : (s.bonuses || []).map((b) => BONUS_KEYS[b] || b),
      oc: !def && s.reserved === 'ocean',
      vol: !def && s.reserved === 'volcanic',
      noc: !def && s.reserved === 'noctis',
    };
  });
  cells.D = DIRS;
  cells.mid = mid;
  cells.forEach((c) => {
    c.nb = DIRS.map((d) => cells.find((o) => Math.hypot(o.x - c.x - d[0] * SQ3, o.z - c.z - d[1] * SQ3) < 0.1) || null);
  });
  return cells;
}

const sameView = (a, b) => a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.scale === b.scale);

/** The fixed camera, in radians and hex sides. */
const ELEVATION = (47 * Math.PI) / 180, DISTANCE = 23;

const VERT = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

export class Board3D {
  /**
   * @param {object} o
   * @param {HTMLElement} o.container element that the canvas fills; its CSS background shows through as the sky
   * @param {{x:number,y:number,scale:number}} [o.view] CSS px: where the board centre lands, and px per hex side
   */
  constructor({ container, view, quality = 'medium', bonusIcons, onReady, onShow } = {}) {
    this.container = container;
    this.view = view;
    this.quality = typeof quality === 'string' ? QUALITY[quality] : quality;
    this.bonusIcons = bonusIcons;
    this.onReady = onReady;
    this.onShow = onShow;
    this.cache = new Map();
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' }));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NoToneMapping;
    r.setClearColor(0, 0);
    Object.assign(r.domElement.style, { display: 'block', position: 'relative', width: '100%', height: '100%', transformOrigin: '0 0' });
    container.appendChild(r.domElement);
    this.camera = new THREE.PerspectiveCamera(20, 1, 1, 200);
    this._initPasses();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(container);
    this._tick = this._tick.bind(this);
    this.resize();
  }

  /** Rebuilds the scene. state: {spaces, terraform: 0..1, cityStage?: 1|2|3} */
  update(state) {
    this._disposeScene();
    // every new value regenerates the planet surface, so it moves in steps
    const t = Math.round(Math.min(1, Math.max(0, state.terraform ?? 0)) * TERRAFORM_STEPS) / TERRAFORM_STEPS;
    const used = new Set();
    this.terraform = t;
    this.built = buildScene({
      renderer: this.renderer,
      cells: toCells(state.spaces),
      terraform: t,
      cityStage: state.cityStage ?? cityStageFor(t),
      quality: this.quality,
      bonusIcons: this.bonusIcons,
      cache: this.cache,
      used,
    });
    for (const [key, geometry] of this.cache) {
      if (used.has(key)) continue;
      geometry.dispose();
      this.cache.delete(key);
    }
    if (this._highlight) this.setHighlight(...this._highlight);
    this.invalidate();
  }

  /** Outlines and tints spaces, e.g. the legal placements. Pass [] to clear. */
  setHighlight(ids, color = '#ffffff') {
    this._highlight = [ids, color];
    if (!this.built) return;
    const { root, cells, frame, topAt } = this.built;
    if (this._hl) {
      root.remove(this._hl);
      this._hl.traverse((m) => (m.geometry?.dispose(), m.material?.dispose()));
    }
    this._hl = new THREE.Group();
    const set = new Set(ids);
    for (const c of cells) {
      if (!set.has(c.id)) continue;
      for (const [r0, r1, opacity] of [[0, 0.9, 0.22], [0.86, 0.97, 0.95]]) {
        const pos = [], idx = [], rings = 8, n = 48;
        for (let i = 0; i <= rings; i++) {
          for (let j = 0; j <= n; j++) {
            const a = (j / n) * 2 * Math.PI;
            const edge = SQ3 / 2 / Math.cos(((a + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6);
            const q = (r0 + ((r1 - r0) * i) / rings) * edge, x = c.x + q * Math.cos(a), z = c.z + q * Math.sin(a);
            pos.push(...frame(x, z, Math.max(topAt(c, x, z), -0.03) + 0.05).p);
            if (i && j) {
              const k = i * (n + 1) + j, u = k - n - 1;
              idx.push(u - 1, u, k - 1, u, k, k - 1);
            }
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        this._hl.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })));
      }
    }
    root.add(this._hl);
    this.invalidate();
  }

  /** Space id under a pointer position (clientX/clientY), or null. */
  pick(clientX, clientY) {
    if (!this.built) return null;
    const b = this.container.getBoundingClientRect();
    this._place(0, 0);
    const ndc = new THREE.Vector2(((clientX - b.left) / b.width) * 2 - 1, 1 - ((clientY - b.top) / b.height) * 2);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const p = ray.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(0, -PLANET_RADIUS, 0), PLANET_RADIUS), new THREE.Vector3());
    if (!p) return null;
    const q = Math.hypot(p.x, p.z) || 1e-9, a = Math.atan2(q, p.y + PLANET_RADIUS) * PLANET_RADIUS;
    return this.built.nearest((p.x / q) * a, (p.z / q) * a)?.id ?? null;
  }

  /** CSS px position of a space inside the container, for HTML overlays and tooltips. */
  project(id, height = 0.1) {
    const c = this.built?.cells.find((k) => k.id === id);
    if (!c) return null;
    this._place(0, 0);
    const v = new THREE.Vector3(...this.built.frame(c.x, c.z, height).p).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.width, y: ((1 - v.y) / 2) * this.height };
  }

  /**
   * Draws the clouds on `canvas` instead of in the picture, so that they can move without a new picture. Together, the
   * two look almost exactly like the picture with clouds. `margin` is how far the clouds may move, in hex sides: the canvas gets that
   * much more on the left and on the right. Pass undefined to have the clouds in the picture again.
   *
   * The canvas is empty (width 0) without clouds. Clouds near the horizon always stay in the picture.
   */
  setCloudCanvas(canvas, margin = 0) {
    this.cloudCanvas = canvas;
    this.cloudMargin = margin;
    if (!this.built?.clouds || !this.shown) return;
    if (this.split && sameView(this.shown, this.sampled) && sameView(this.shown, this.view)) {
      this._presentClouds();
      this.present();
      return;
    }
    this.invalidate();
    this.quiet = true;
  }

  setView(view) {
    this.view = view;
    this.invalidate();
    this.quiet = false;
  }

  /**
   * Shows `view` at once by moving and scaling the last picture. The camera is fixed, so only the sharpness is
   * missing. `settle` draws it.
   */
  moveView(view) {
    this.view = view;
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._fit();
  }

  /** Draws the view of the last `moveView`. The old picture stays until the new one has no grain. */
  settle() {
    if (sameView(this.view, this.sampled)) {
      if (this.frame >= this.quality.samples) this.onReady?.();
      else if (!this._raf) this._raf = requestAnimationFrame(this._tick);
    } else this.invalidate();
  }

  /** Copies the last picture, if it shows `view`. Returns whether it did. */
  copyPicture(canvas, view) {
    if (!this.built || !sameView(view, this.shown) || !sameView(view, this.sampled) || !sameView(view, this.view)) return false;
    canvas.width = this.W;
    canvas.height = this.H;
    this.present();
    canvas.getContext('2d')?.drawImage(this.renderer.domElement, 0, 0);
    return true;
  }

  resize() {
    this.width = Math.max(1, this.container.clientWidth);
    this.height = Math.max(1, this.container.clientHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);
    const W = Math.round(this.width * this.dpr), H = Math.round(this.height * this.dpr);
    this.W = W;
    this.H = H;
    this.rt.sample.setSize(W, H);
    this.rt.sum.setSize(W, H);
    this.rt.sum2.setSize(W, H);
    this.rt.bloom.setSize(Math.ceil(W / 4), Math.ceil(H / 4));
    this.rt.bloom2.setSize(Math.ceil(W / 4), Math.ceil(H / 4));
    this.invalidate();
    this.quiet = false; // the canvas is empty now
    if (this.cloudCanvas) this.cloudCanvas.width = 0;
  }

  /** Restarts progressive rendering. The loop stops by itself once `samples` is reached. */
  invalidate() {
    this.frame = 0;
    if (this.shown && !sameView(this.view, this.shown)) this.quiet = true;
    if (!this._raf) this._raf = requestAnimationFrame(this._tick);
  }

  dispose() {
    cancelAnimationFrame(this._raf);
    this._ro.disconnect();
    this._disposeScene();
    this.cache.forEach((g) => g.dispose());
    Object.values(this.rt).forEach((t) => t.dispose());
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // ---------------------------------------------------------------- internals

  /** Moves the canvas so that the picture of `shown` is where `view` wants it. */
  _fit() {
    const from = this.shown, to = this.view, k = from && to ? to.scale / from.scale : 1;
    this.renderer.domElement.style.transform = !from || sameView(from, to) ? '' : `translate(${to.x - from.x * k}px, ${to.y - from.y * k}px) scale(${k})`;
  }

  _disposeScene() {
    if (!this.built) return;
    const seen = new Set();
    this.built.scene.traverse((o) => {
      if (!o.geometry?.userData.cached) o.geometry?.dispose();
      for (const m of [].concat(o.material || [])) {
        if (seen.has(m)) continue;
        seen.add(m);
        for (const k of ['map', 'emissiveMap']) m[k]?.dispose();
        m.dispose();
      }
      o.isInstancedMesh && o.dispose();
      o.shadow?.dispose?.();
    });
    this.built.envTarget?.dispose();
    this.built = null;
    this._hl = null;
  }

  /** Fixed camera: 47 degrees above the board, 23 units away. jx/jy = sub-pixel jitter. */
  _place(jx, jy, margin = 0) {
    const v = this.view || { x: this.width / 2, y: this.height / 2, scale: Math.min(this.width / 16, this.height / 12) };
    const el = ELEVATION, d = DISTANCE, c = this.camera;
    c.position.set(0, d * Math.sin(el), d * Math.cos(el));
    c.lookAt(0, 0, 0);
    this.focal = v.scale * d;
    c.fov = (2 * Math.atan(this.height / 2 / this.focal) * 180) / Math.PI;
    c.aspect = this.W / this.H;
    c.setViewOffset(this.W, this.H, (this.width / 2 - v.x) * this.dpr + jx - margin, (this.height / 2 - v.y) * this.dpr + jy, this.W + 2 * margin, this.H);
    c.updateMatrixWorld();
  }

  _initPasses() {
    const hf = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    const T = (depthBuffer) => new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer });
    this.rt = { sample: T(true), sum: T(false), sum2: T(false), bloom: T(false), bloom2: T(false), cloud: T(false), clouds: T(false), clouds2: T(false) };
    const pass = (uniforms, fragmentShader) =>
      new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    this.pass = {
      // running average keeps half-float precision and needs no float blending
      mean: pass(
        { a: { value: null }, b: { value: null }, k: { value: 1 } },
        'uniform sampler2D a,b;uniform float k;varying vec2 v;void main(){vec4 s=texture2D(b,v);s.rgb=min(s.rgb,vec3(12.));gl_FragColor=mix(texture2D(a,v),s,k);}',
      ),
      blur: pass(
        { t: { value: null }, d: { value: new THREE.Vector2() }, cut: { value: 0 } },
        `uniform sampler2D t;uniform vec2 d;uniform float cut;varying vec2 v;
        void main(){vec3 c=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/9.);c+=max(texture2D(t,v+d*float(i)).rgb-cut,0.)*g;w+=g;}gl_FragColor=vec4(c/w,1.);}`,
      ),
      // the clouds `c`, which are `m` px wider on both sides, above the picture `t`
      over: pass(
        { t: { value: null }, c: { value: null }, m: { value: 0 } },
        `uniform sampler2D t,c;uniform float m;varying vec2 v;
        void main(){float w=float(textureSize(c,0).x);vec4 s=texture2D(c,vec2((v.x*(w-2.*m)+m)/w,v.y));gl_FragColor=s+texture2D(t,v)*(1.-s.a);}`,
      ),
      // tone mapping, bloom and the thin atmosphere along the horizon; output is premultiplied sRGB
      final: pass(
        {
          t: { value: null }, bl: { value: null }, inv: { value: new THREE.Matrix4() }, world: { value: new THREE.Matrix4() },
          eye: { value: new THREE.Vector3() }, rim: { value: new THREE.Color() }, focal: { value: 1 }, size: { value: new THREE.Vector2() },
          cx: { value: 0 }, exposure: { value: LOOK.exposure }, bloom: { value: LOOK.bloomStrength },
          part: { value: 0 }, c: { value: null }, m: { value: 0 }, dx: { value: 0 }, side: { value: 1 },
        },
        `uniform int part;uniform sampler2D c;uniform float m,dx,side;uniform sampler2D t,bl;uniform mat4 inv,world;uniform vec3 eye,rim;uniform float focal,cx,exposure,bloom;uniform vec2 size;varying vec2 v;
        vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
        vec4 look(vec4 s,vec2 v,float d){float a=clamp(s.a,0.,1.);
          vec3 c=pow(aces((s.rgb+texture2D(bl,v).rgb*bloom)*exposure),vec3(1./2.2));
          float lit=clamp(.85-.55*(v.x*size.x-cx)/1300.,.2,1.);
          float i=(exp(min(d,0.)/9.)*.55+exp(min(d,0.)/55.)*.3)*lit,o=(exp(-max(d,0.)/7.)*.65+exp(-max(d,0.)/34.)*.32)*lit;
          c=c*(1.-i*a)+rim*i*a;c+=rim*o*(1.-a);a+=(1.-a)*o;return vec4(min(c,vec3(a)),a);}
        // part 0: the picture t. Part 1: t with the clouds c that stay. Part 2: the clouds that move, for a place dx to the right.
        void main(){vec2 u=vec2(v.x+dx,v.y);vec4 p=inv*vec4(u*2.-1.,.5,1.);vec3 dir=normalize((world*vec4(p.xyz/p.w,0.)).xyz);
          vec3 oc=vec3(0.,-${PLANET_RADIUS.toFixed(1)},0.)-eye;float D=length(oc);
          float ang=acos(clamp(dot(dir,oc/D),-1.,1.))-asin(${PLANET_RADIUS.toFixed(1)}/D);
          float d=ang*focal*1.12;
          vec4 s=texture2D(t,u);if(part==0){gl_FragColor=look(s,u,d);return;}
          float w=float(textureSize(c,0).x),far=smoothstep(.6,3.,-d/side);vec4 k=texture2D(c,vec2((u.x*(w-2.*m)+m)/w,u.y)),still=k*(1.-far);
          vec4 g=look(still+s*(1.-still.a),u,d);if(part==1){gl_FragColor=g;return;}
          // The own color of the cloud, with the opacity that comes closest to the whole picture. The exact color would
          // have a trace of the ground below, which shows when the cloud moves on.
          if(k.a*far<1e-3){gl_FragColor=vec4(0.);return;}
          vec3 all=look(k+s*(1.-k.a),u,d).rgb,own=look(vec4(k.rgb/k.a,1.),u,d).rgb,way=own-g.rgb;
          float a=clamp(dot(all-g.rgb,way)/max(dot(way,way),1e-4),0.,1.);gl_FragColor=vec4(own*a,a);}`,
      ),
    };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pass.mean);
    this.quad.frustumCulled = false;
    this.quadScene = new THREE.Scene().add(this.quad);
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  _run(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCam);
  }

  /** One sample per animation frame: jittered pixel, sun disc and sky direction, averaged into rt.sum. */
  _tick() {
    this._raf = 0;
    if (!this.built) return;
    // One sample at a time: on a slow graphics card, a queue of them would block the whole screen when the player moves.
    const gl = this.renderer.getContext();
    if (this.fence && gl.clientWaitSync(this.fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
      this._raf = requestAnimationFrame(this._tick);
      return;
    }
    gl.deleteSync(this.fence);
    this.renderSample();
    if (!this.quiet || this.frame >= Math.min(QUIET_SAMPLES, this.quality.samples)) {
      // Copying the clouds for every sample would be slow, and their shapes hardly change.
      if (this.quiet || [1, QUIET_SAMPLES, this.quality.samples].includes(this.frame)) this._presentClouds();
      this.quiet = false;
      this.present();
      this.shown = this.view;
      this._fit();
      this.onShow?.();
    }
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (this.frame < this.quality.samples) this._raf = requestAnimationFrame(this._tick);
    else this.onReady?.();
  }

  renderSample() {
    const h = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
    this.sampled = this.view;
    const n = ++this.frame, a = h(n, 2), b = h(n, 3), c = h(n, 5), d = h(n, 7);
    const { scene, sun, sky, sunDir, sunSpread, clouds } = this.built, r = this.renderer;
    if (n === 1) this._startSplit(!!clouds && !!this.cloudCanvas);
    this._place(a - 0.5, b - 0.5);
    const ph = c * 2 * Math.PI, sr = sunSpread * Math.sqrt(d);
    const s = sunDir.clone().add(new THREE.Vector3(Math.cos(ph) * sr, 0, Math.sin(ph) * sr)).normalize();
    sun.position.copy(sun.target.position).addScaledVector(s, 30);
    // the first frame uses a near-vertical sky so it already looks close to the final picture
    const p2 = a * 2 * Math.PI, s2 = n === 1 ? 0.25 : Math.sqrt(b * 0.92);
    sky.position.copy(sky.target.position).addScaledVector(new THREE.Vector3(s2 * Math.cos(p2), Math.sqrt(1 - s2 * s2), s2 * Math.sin(p2)), 30);
    r.setRenderTarget(this.rt.sample);
    r.clear();
    this.camera.layers.set(0);
    if (!this.split) this.camera.layers.enable(CLOUD_LAYER);
    r.render(scene, this.camera);
    this._mean('sample', 'sum', 'sum2');
    if (!this.split) return;
    // The same light and shadows, but only the clouds.
    this._place(a - 0.5, b - 0.5, this.split.margin);
    this.camera.layers.set(CLOUD_LAYER);
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rt.cloud);
    r.clear();
    r.render(scene, this.camera);
    r.shadowMap.autoUpdate = true;
    this._mean('cloud', 'clouds', 'clouds2');
  }

  /** Adds the last sample to a running average. */
  _mean(sample, sum, next) {
    const m = this.pass.mean.uniforms;
    m.a.value = this.rt[sum].texture;
    m.b.value = this.rt[sample].texture;
    m.k.value = 1 / this.frame;
    this._run(this.pass.mean, this.rt[next]);
    [this.rt[sum], this.rt[next]] = [this.rt[next], this.rt[sum]];
  }

  /** Decides for the next samples whether the clouds are apart. `split` has their margin in px. */
  _startSplit(isSplit) {
    if (!isSplit) {
      this.split = undefined;
      if (this.cloudCanvas) this.cloudCanvas.width = 0;
      for (const k of ['cloud', 'clouds', 'clouds2']) this.rt[k].setSize(1, 1);
      return;
    }
    this._place(0, 0);
    const v = this.view, y = v ? v.y : this.height / 2, side = this.focal / DISTANCE;
    // The front of the board is closer to the camera, where the same way is longer.
    const nearest = 1 + Math.max(0, this.height - y) / (this.focal * Math.tan(ELEVATION));
    const margin = Math.ceil(this.cloudMargin * side * nearest * this.dpr) + 2;
    this.split = { margin };
    for (const k of ['cloud', 'clouds', 'clouds2']) this.rt[k].setSize(this.W + 2 * margin, this.H);
  }

  /** Draws the clouds that can move on the canvas of `setCloudCanvas`. The picture has to be drawn again after this. */
  _presentClouds() {
    const canvas = this.cloudCanvas;
    if (!this.split || !canvas) return;
    const { margin } = this.split, f = this.pass.final.uniforms, width = this.W + 2 * margin;
    this.present(2, -margin / this.W);
    canvas.width = width;
    canvas.height = this.H;
    Object.assign(canvas.style, { left: `${-margin / this.dpr}px`, width: `${width / this.dpr}px`, height: `${this.height}px` });
    const g = canvas.getContext('2d');
    g?.drawImage(this.renderer.domElement, 0, 0);
    // The canvas of WebGL is too narrow for both sides at once.
    f.dx.value = margin / this.W;
    this._run(this.pass.final, null);
    g?.drawImage(this.renderer.domElement, this.W - 2 * margin, 0, 2 * margin, this.H, this.W, 0, 2 * margin, this.H);
  }

  /** `part` is for `_presentClouds`: 2 draws the clouds that move, `dx` widths of the picture to the right. */
  present(part = this.split && this.cloudCanvas ? 1 : 0, dx = 0) {
    const { blur, final, over } = this.pass, u = blur.uniforms, f = final.uniforms;
    let whole = this.rt.sum;
    if (this.split) {
      over.uniforms.t.value = this.rt.sum.texture;
      over.uniforms.c.value = this.rt.clouds.texture;
      over.uniforms.m.value = this.split.margin;
      this._run(over, (whole = this.rt.sample));
    }
    u.t.value = whole.texture;
    u.cut.value = LOOK.bloomThreshold;
    u.d.value.set(1.1 * this.dpr / this.W, 0);
    this._run(blur, this.rt.bloom);
    u.t.value = this.rt.bloom.texture;
    u.cut.value = 0;
    u.d.value.set(0, 1.1 * this.dpr / this.H);
    this._run(blur, this.rt.bloom2);
    this._place(0, 0);
    f.t.value = part ? this.rt.sum.texture : whole.texture;
    f.c.value = part ? this.rt.clouds.texture : null;
    f.m.value = this.split?.margin ?? 0;
    f.part.value = part;
    f.dx.value = dx;
    f.side.value = this.focal / DISTANCE;
    f.bl.value = this.rt.bloom2.texture;
    f.inv.value.copy(this.camera.projectionMatrixInverse);
    f.world.value.copy(this.camera.matrixWorld);
    f.eye.value.copy(this.camera.position);
    const mix = (i) => LOOK.rimEarly[i] + (LOOK.rimLate[i] - LOOK.rimEarly[i]) * this.terraform;
    f.rim.value.setRGB(mix(0), mix(1), mix(2), THREE.LinearSRGBColorSpace);
    f.focal.value = this.focal;
    f.size.value.set(this.width, this.height);
    f.cx.value = this.view ? this.view.x : this.width / 2;
    this._run(final, null);
  }
}
