import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Material,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  RingGeometry,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import {MapMood} from '@/client/components/desktop/map3d/MapMood';
import {MapProjection} from '@/client/components/desktop/map3d/MapProjection';
import {PlanetSurface} from '@/client/components/desktop/map3d/PlanetSurface';
import {QualityTrial} from '@/client/components/desktop/map3d/QualityTrial';
import {Part, Shape, Surface, TileModels} from '@/client/components/desktop/map3d/TileModels';
import {SpaceModel} from '@/common/models/SpaceModel';
import {TileType} from '@/common/TileType';
import {SpaceId} from '@/common/Types';

/** A space, and its position on the board relative to the middle of the planet. */
export type SceneField = {
  space: SpaceModel;
  x: number;
  y: number;
};

export type SceneEvents = {
  /** The map is on screen for the first time. */
  onReady: () => void;
  /** The browser took the graphics card away. The scene can't draw any more. */
  onLost: () => void;
};

/** A body in the scene. */
type PlacedPart = {
  part: Part;
  spaceId: SpaceId;
  isTile: boolean;
  /** Turns lengths and directions of the space into those of the scene. */
  frame: Matrix4;
};

const PHOTO_URL = 'assets/board/mars-large.png';
/** Time between frames while only clouds and water move, in ms. That is 30 frames per second. */
const IDLE_FRAME = 1000 / 30;
/** Screens don't refresh at exact times, in ms. */
const TOLERANCE = 3;
/** Time for a new tile to rise, in ms. */
const RISE = 600;
/** Time for the mood to follow the terraforming level, in ms. As long as on the flat map. */
const MOOD_CHANGE = 1200;
const MAX_PIXELS = 4_000_000;
/** From the upper right, and a bit from behind the planet, so that shadows fall towards the viewer. */
const SUN_DIRECTION = new Vector3(.75, 1.1, -.35).normalize();

/** Surfaces that throw shadows. */
const SOLID: ReadonlySet<Surface> = new Set(['matte']);
/** Surfaces that shadows fall on. */
const SHADED: ReadonlySet<Surface> = new Set(['matte', 'water', 'shade', 'deep']);
/** What is see-through is drawn last, in this order. The sky of `PlanetSurface` is at 5. */
const RENDER_ORDER: Readonly<Record<Surface, number>> = {
  matte: 0, water: 0, glow: 0, shade: 1, deep: 1, line: 2, halo: 3, glass: 4,
};

/** The WebGL scene of the 3D map. Draws only when something changes, or moves. */
export class Map3dScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera: PerspectiveCamera;
  private readonly planet: PlanetSurface;
  private readonly sun = new DirectionalLight();
  private readonly skyLight = new HemisphereLight();
  private readonly shapes = shapeGeometries();
  /** In seconds. */
  private readonly time = {value: 0};
  private readonly surfaces = surfaceMaterials(this.time);
  private readonly trial = new QualityTrial();

  private groups: Array<{mesh: InstancedMesh, parts: ReadonlyArray<PlacedPart>}> = [];
  private fields: ReadonlyArray<SceneField> = [];
  private tilesHidden = false;
  /** Describes what `groups` shows. `undefined` before the first build. */
  private contents: string | undefined;
  /** When each new tile started to rise. */
  private readonly risingSince = new Map<SpaceId, number>();

  private mood: {from: number, to: number, since: number} | undefined;
  private isAnimated: boolean;
  private isVisible = true;
  private isDisposed = false;
  private isPhotoSettled = false;
  private isReady = false;
  private isDirty = true;
  private frame: number | undefined;
  private lastFrame: number | undefined;
  private scale = 0;

  /**
   * Starts to draw on `canvas`.
   *
   * Throws an error when the browser can't use WebGL 2.
   */
  public constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly projection: MapProjection,
    private readonly events: SceneEvents,
    isAnimated: boolean) {
    this.isAnimated = isAnimated;
    this.renderer = new WebGLRenderer({canvas, alpha: true, antialias: true});
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    canvas.addEventListener('webglcontextlost', this.onContextLost);

    const {position, target, fieldOfView} = projection.camera;
    const distance = new Vector3(...position).distanceTo(new Vector3(...target));
    this.camera = new PerspectiveCamera(fieldOfView, 1, distance - 2 * projection.radius, distance + 2 * projection.radius);
    this.camera.position.set(...position);
    this.camera.lookAt(...target);

    this.planet = new PlanetSurface(projection);
    this.scene.add(this.planet.ground, this.planet.sky, this.planet.air, this.sun, this.skyLight);
    this.setUpShadows();
    this.applyMood(0);
    this.loadPhoto();
  }

  /** Shows `fields`. Tiles that are new since the last call rise from the ground. */
  public setFields(fields: ReadonlyArray<SceneField>, tilesHidden: boolean): void {
    // Every answer of the server has new objects, but most of them are the same as before.
    const contents = JSON.stringify([tilesHidden, fields.map(({space, x, y}) =>
      [space.id, x, y, space.spaceType, space.highlight ?? '', space.tileType ?? ''])]);
    if (contents === this.contents) {
      return;
    }
    if (this.contents !== undefined && this.isAnimated && !tilesHidden && !this.tilesHidden) {
      const oldTiles = new Map<SpaceId, TileType | undefined>(this.fields.map(({space}) => [space.id, space.tileType]));
      for (const {space} of fields) {
        if (space.tileType !== undefined && space.tileType !== oldTiles.get(space.id)) {
          this.risingSince.set(space.id, performance.now());
        }
      }
    }
    this.contents = contents;
    this.fields = fields;
    this.tilesHidden = tilesHidden;
    this.build();
    this.invalidate();
  }

  /** Changes light, air and ground to those of a terraforming level, from 0 to 1. */
  public setTerraformingLevel(level: number): void {
    if (level === this.mood?.to) {
      return;
    }
    const now = performance.now();
    const from = this.mood === undefined || !this.isAnimated ? level : this.levelAt(now);
    this.mood = {from, to: level, since: now};
    this.invalidate();
  }

  /** Sets how many CSS pixels a unit of `BoardLayout` has on screen. At 0, nothing is drawn. */
  public setScale(scale: number): void {
    if (scale !== this.scale) {
      this.scale = scale;
      this.resize();
    }
  }

  public setAnimated(isAnimated: boolean): void {
    this.isAnimated = isAnimated;
    this.invalidate();
  }

  /** Stops all drawing while the canvas is out of sight. */
  public setVisible(isVisible: boolean): void {
    this.isVisible = isVisible;
    this.invalidate();
  }

  /** Frees the graphics card. The scene and its canvas can't be used again. */
  public dispose(): void {
    this.isDisposed = true;
    if (this.frame !== undefined) {
      window.cancelAnimationFrame(this.frame);
    }
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.clearGroups();
    this.planet.dispose();
    this.sun.shadow.dispose();
    for (const resource of [...Object.values(this.shapes), ...Object.values(this.surfaces)]) {
      resource.dispose();
    }
    this.renderer.dispose();
    // Browsers allow only a few contexts at a time, and would otherwise keep this one until they collect garbage.
    this.renderer.forceContextLoss();
  }

  private readonly onContextLost = () => {
    this.isVisible = false;
    this.events.onLost();
  };

  private setUpShadows(): void {
    const {radius} = this.projection;
    this.sun.position.copy(SUN_DIRECTION).multiplyScalar(2 * radius);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -.0004;
    this.sun.shadow.normalBias = .6;
    const {camera} = this.sun.shadow;
    camera.left = -1.1 * radius;
    camera.bottom = -1.1 * radius;
    camera.right = 1.1 * radius;
    camera.top = 1.1 * radius;
    camera.near = .5 * radius;
    camera.far = 3.5 * radius;
    camera.updateProjectionMatrix();
  }

  private async loadPhoto(): Promise<void> {
    try {
      const photo = await new TextureLoader().loadAsync(PHOTO_URL);
      if (this.isDisposed) {
        photo.dispose();
        return;
      }
      photo.colorSpace = SRGBColorSpace;
      photo.anisotropy = 4;
      this.planet.setPhoto(photo);
    } catch {
      // The planet has a plain color then, which is enough to play.
      console.warn('Cannot load the photo of Mars.');
    }
    this.isPhotoSettled = true;
    this.invalidate();
  }

  private resize(): void {
    const ratio = this.trial.quality === 'high' ? Math.min(window.devicePixelRatio, 2) : 1;
    const wanted = this.projection.canvas.size * this.scale * ratio;
    const size = Math.round(Math.min(wanted, Math.sqrt(MAX_PIXELS)));
    if (size > 0) {
      this.renderer.setSize(size, size, false);
    }
    this.invalidate();
  }

  /** Makes the bodies for `fields`. Those with the same shape and surface are drawn together. */
  private build(): void {
    this.clearGroups();
    const groups = new Map<string, Array<PlacedPart>>();
    for (const field of this.fields) {
      const {space} = field;
      const tile = this.tilesHidden ? [] : TileModels.forTile(space);
      const isTile = tile.length > 0;
      const frame = this.frameOf(field);
      for (const part of isTile ? tile : TileModels.forEmptySpace(space)) {
        const key = `${part.shape} ${part.surface}`;
        const parts = groups.get(key) ?? [];
        parts.push({part, spaceId: space.id, isTile, frame});
        groups.set(key, parts);
      }
    }

    const color = new Color();
    for (const parts of groups.values()) {
      const {shape, surface} = parts[0].part;
      const mesh = new InstancedMesh<BufferGeometry, Material>(this.shapes[shape], this.surfaces[surface], parts.length);
      parts.forEach(({part}, i) => mesh.setColorAt(i, color.set(part.color)));
      mesh.castShadow = SOLID.has(surface);
      mesh.receiveShadow = SHADED.has(surface);
      mesh.renderOrder = RENDER_ORDER[surface];
      mesh.frustumCulled = false;
      mesh.visible = surface !== 'halo' || this.trial.quality === 'high';
      this.groups.push({mesh, parts});
      this.scene.add(mesh);
    }
    this.placeParts(performance.now());
  }

  private clearGroups(): void {
    for (const {mesh} of this.groups) {
      this.scene.remove(mesh);
      // The geometry and the material are shared, and stay.
      mesh.dispose();
    }
    this.groups = [];
  }

  private frameOf({x, y}: SceneField): Matrix4 {
    const up = new Vector3(...this.projection.normal(x, y));
    const right = new Vector3(...this.projection.surface(x + 1, y))
      .sub(new Vector3(...this.projection.surface(x - 1, y)))
      .normalize();
    const towards = new Vector3().crossVectors(right, up).normalize();
    right.crossVectors(up, towards);
    return new Matrix4().makeBasis(right, up, towards).setPosition(...this.projection.surface(x, y));
  }

  /** Puts every body in its place. Tiles that are still rising are flatter. */
  private placeParts(now: number): void {
    const upwards = new Vector3(0, 1, 0);
    const matrix = new Matrix4();
    const rise = new Matrix4();
    for (const {mesh, parts} of this.groups) {
      parts.forEach(({part, spaceId, isTile, frame}, i) => {
        matrix.compose(new Vector3(...part.at), new Quaternion().setFromAxisAngle(upwards, part.turn ?? 0), new Vector3(...part.size));
        const since = isTile ? this.risingSince.get(spaceId) : undefined;
        if (since !== undefined) {
          matrix.premultiply(rise.makeScale(1, Math.max(.02, ease((now - since) / RISE)), 1));
        }
        mesh.setMatrixAt(i, matrix.premultiply(frame));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  private levelAt(now: number): number {
    if (this.mood === undefined) {
      return 0;
    }
    const {from, to, since} = this.mood;
    // Exactly `to` at the end, because that is what stops the drawing.
    return now - since >= MOOD_CHANGE ? to : from + (to - from) * ease((now - since) / MOOD_CHANGE);
  }

  /** True while there is more to draw, even if nothing moves by itself. */
  private isChanging(now: number): boolean {
    return this.isDirty ||
      this.trial.isRunning ||
      this.risingSince.size > 0 ||
      (this.mood !== undefined && this.levelAt(now) !== this.mood.to);
  }

  private applyMood(level: number): void {
    const mood = MapMood.at(level);
    const [red, green, blue] = mood.tint;
    const tint = new Color(red, green, blue);
    this.sun.color.setRGB(...mood.sun).multiply(tint);
    this.sun.intensity = mood.sunIntensity;
    this.skyLight.color.setRGB(...mood.sky).multiply(tint);
    this.skyLight.groundColor.setRGB(...mood.ground).multiply(tint);
    this.skyLight.intensity = mood.skyIntensity;
    this.planet.setMood(mood, level);
    this.surfaces.glow.color.setScalar(.7 + .7 * mood.glow);
    this.surfaces.halo.opacity = .4 * mood.glow;
    // The browser grades the finished picture. That is faster than a second pass here, and leaves the elements above the canvas alone.
    this.canvas.style.filter = `saturate(${mood.saturation.toFixed(3)}) contrast(${mood.contrast.toFixed(3)})`;
  }

  /** Asks for a new picture. */
  private invalidate(): void {
    this.isDirty = true;
    this.requestFrame();
  }

  private requestFrame(): void {
    // Without a size, or before the photo, there would only be an unfinished picture.
    if (this.frame === undefined && this.isVisible && !this.isDisposed && this.scale > 0 && this.isPhotoSettled) {
      this.frame = window.requestAnimationFrame(this.onFrame);
    }
  }

  private readonly onFrame = (now: number) => {
    this.frame = undefined;
    const elapsed = this.lastFrame === undefined ? undefined : now - this.lastFrame;
    const isIdleFrameDue = this.isAnimated && (elapsed === undefined || elapsed >= IDLE_FRAME - TOLERANCE);
    if (this.isChanging(now) || isIdleFrameDue) {
      this.draw(now, elapsed);
    }
    if (this.isAnimated || this.isChanging(now)) {
      this.requestFrame();
    }
  };

  private draw(now: number, elapsed: number | undefined): void {
    this.isDirty = false;
    this.lastFrame = now;
    this.applyMood(this.levelAt(now));
    if (this.isAnimated) {
      this.time.value = now / 1000;
      this.planet.setTime(now / 1000);
    }
    if (this.risingSince.size > 0) {
      for (const [spaceId, since] of this.risingSince) {
        if (now - since >= RISE) {
          this.risingSince.delete(spaceId);
        }
      }
      this.placeParts(now);
    }

    this.renderer.render(this.scene, this.camera);

    if (!this.isReady) {
      this.isReady = true;
      this.events.onReady();
    }
    if (this.trial.isRunning && elapsed !== undefined) {
      this.trial.add(elapsed);
      if (!this.trial.isRunning) {
        this.finishTrial();
      }
    }
  }

  private finishTrial(): void {
    const {quality, medianTime} = this.trial;
    const {calls, triangles} = this.renderer.info.render;
    // For measurements with the tools of the browser.
    Object.assign(this.canvas.dataset, {quality, frameTime: medianTime.toFixed(1), calls: String(calls), triangles: String(triangles)});
    if (quality === 'low') {
      this.sun.castShadow = false;
      for (const {mesh, parts} of this.groups) {
        mesh.visible = parts[0].part.surface !== 'halo';
      }
      this.resize();
    }
  }
}

/** Starts fast and ends slowly. Stays between 0 and 1. */
function ease(part: number): number {
  const rest = 1 - Math.min(1, Math.max(0, part));
  return 1 - rest * rest * rest;
}

function shapeGeometries(): Readonly<Record<Shape, BufferGeometry>> {
  // The first corner of a flat hex. With it, two corners point to the top and the bottom of the map.
  const corner = Math.PI / 2;
  const flat = -Math.PI / 2;
  const halo = new CircleGeometry(.5, 24).rotateX(flat);
  // Bright in the middle, and nothing at the edge.
  const brightness = Array.from({length: halo.getAttribute('position').count}, (_, i) => i === 0 ? 1 : 0);
  halo.setAttribute('color', new Float32BufferAttribute(brightness.flatMap((value) => [value, value, value]), 3));
  return {
    box: new BoxGeometry(1, 1, 1).translate(0, .5, 0),
    cone: new ConeGeometry(.5, 1, 7, 1, true).translate(0, .5, 0),
    trunk: new CylinderGeometry(.4, .5, 1, 5, 1, true).translate(0, .5, 0),
    crown: new IcosahedronGeometry(.5, 0).translate(0, .5, 0),
    dome: new SphereGeometry(.5, 18, 6, 0, 2 * Math.PI, 0, Math.PI / 2).scale(1, 2, 1),
    hex: new CylinderGeometry(.5, .5, 1, 6).translate(0, .5, 0),
    rim: new LatheGeometry([new Vector2(.5, 0), new Vector2(.488, 1), new Vector2(.448, 1), new Vector2(.435, 0)], 6),
    outline: new RingGeometry(.46, .5, 6, 1, corner).rotateX(flat),
    plate: new CircleGeometry(.5, 6, corner).rotateX(flat),
    halo,
  };
}

/** `time` moves the water. It is in seconds. */
function surfaceMaterials(time: {value: number}) {
  const seeThrough = {transparent: true, depthWrite: false};
  // Water is flat, so the sun is reflected by whole tiles. A stronger reflection would make them white.
  const water = new MeshPhongMaterial({flatShading: true, shininess: 40, specular: 0x202a30});
  water.onBeforeCompile = (shader) => {
    shader.uniforms.time = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = (instanceMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float time;\nvarying vec3 vPlace;')
      // Waves cross the borders of the tiles, so that neighbouring oceans look like one.
      .replace('#include <color_fragment>', /* glsl */`
        #include <color_fragment>
        {
          float wave = sin(vPlace.x * 0.21 + vPlace.z * 0.07 + time * 0.9) + sin(vPlace.z * 0.33 - vPlace.x * 0.11 - time * 0.7);
          diffuseColor.rgb *= 1.0 + 0.09 * wave;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.9, 1.0), 0.45 * smoothstep(1.55, 1.95, wave));
        }`);
  };
  return {
    matte: new MeshLambertMaterial({flatShading: true}),
    water,
    glass: new MeshPhongMaterial({...seeThrough, opacity: .2, shininess: 90, specular: 0xffffff}),
    glow: new MeshBasicMaterial(),
    halo: new MeshBasicMaterial({...seeThrough, vertexColors: true, blending: AdditiveBlending}),
    line: new MeshBasicMaterial({...seeThrough, opacity: .75}),
    shade: new MeshLambertMaterial({...seeThrough, opacity: .45}),
    deep: new MeshLambertMaterial({...seeThrough, opacity: .8}),
  } satisfies Record<Surface, Material>;
}
