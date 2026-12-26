import {
  BackSide,
  Color,
  DataTexture,
  Float32BufferAttribute,
  LatheGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshLambertMaterial,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  Texture,
  Vector2,
} from 'three';
import {Mood} from '@/client/components/desktop/map3d/MapMood';
import {MapProjection} from '@/client/components/desktop/map3d/MapProjection';

/** Number of flat sides of the planet around its axis. Enough to look round. */
const SEGMENTS = 128;
/** Color of the ground without the photo. */
const BARE_GROUND = 0xa5603c;
/** Radius of the planet in the photo, in units of `BoardLayout`, as in `MarsGlobe`. A bit less, to leave out its dark edge. */
const PHOTO_RADIUS = 310;
/** The same place and size as in `MarsGlobe`: the centre of the planet is at 0, 0. */
const PHOTO = {x: -428.7, y: -424, width: 862, height: 792};
/** Radius of the flat map that `PHOTO` is made for. */
const STANDARD_RADIUS = 318;
/** Above the highest tiles. */
const SKY_HEIGHT = 30;
const AIR_HEIGHT = 26;
const NOISE_SIZE = 128;

const GROUND_COLORS = /* glsl */`
#include <map_fragment>
{
  // The same steps as the layers of the flat map: more color, plants, lush highlands, and water in the lowlands.
  float lightness = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  float gray = sqrt(lightness);
  vec3 land = max(mix(vec3(lightness), diffuseColor.rgb, 1.0 + 0.3 * terra), 0.0);
  land = mix(land, vec3(0.05, 0.323, 0.036) * lightness * 4.1, 0.85 * terra);
  land *= 1.0 + 0.5 * terra * smoothstep(0.35, 0.7, gray);
  float lowland = clamp(1.6 - 5.28 * gray, 0.0, 1.0);
  diffuseColor.rgb = mix(land, vec3(0.0075, 0.13, 0.352), 0.8 * terra * lowland);
}
`;

const GROUND_EDGE = /* glsl */`
{
  float edge = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
  outgoingLight *= 1.0 - 0.45 * smoothstep(0.45, 1.0, edge);
  outgoingLight = mix(outgoingLight, airColor, 0.75 * airStrength * pow(edge, 3.0));
}
#include <opaque_fragment>
`;

const AIR_VERTEX = /* glsl */`
varying vec3 vNormalInView;
varying vec3 vToViewer;
varying vec2 vPlace;
void main() {
  vec4 place = modelViewMatrix * vec4(position, 1.0);
  vNormalInView = normalMatrix * normal;
  vToViewer = -place.xyz;
  vPlace = position.xz;
  gl_Position = projectionMatrix * place;
}
`;

/** The glow around the planet. It fades towards the outer edge, where the air is thin. */
const AIR_FRAGMENT = /* glsl */`
uniform vec3 airColor;
uniform float airStrength;
varying vec3 vNormalInView;
varying vec3 vToViewer;
void main() {
  // Only the inside of the shell is drawn, so the normals point away.
  float depth = -dot(normalize(vNormalInView), normalize(vToViewer));
  gl_FragColor = vec4(airColor, 0.8 * airStrength * smoothstep(0.0, 0.8, depth));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Clouds and dust. They stay thin, so that the tiles below them stay readable. */
const SKY_FRAGMENT = /* glsl */`
uniform sampler2D noise;
uniform float time;
uniform float radius;
uniform float clouds;
uniform float dust;
varying vec3 vNormalInView;
varying vec3 vToViewer;
varying vec2 vPlace;
void main() {
  // Tilted, like the axis of Mars.
  vec2 place = mat2(0.94, 0.342, -0.342, 0.94) * vPlace / radius;
  float cloud = 0.65 * texture2D(noise, place * vec2(0.35, 0.55) - vec2(time * 0.004, 0.0)).r
    + 0.35 * texture2D(noise, place * vec2(0.9, 1.4) - vec2(time * 0.007, 0.0)).r;
  float haze = texture2D(noise, place * vec2(0.25, 0.7) - vec2(time * 0.006, 0.3)).r;
  float cloudAlpha = 0.34 * clouds * smoothstep(0.52, 0.78, cloud);
  float dustAlpha = 0.24 * dust * smoothstep(0.35, 0.85, haze);
  float alpha = cloudAlpha + dustAlpha * (1.0 - cloudAlpha);
  vec3 color = mix(vec3(0.8, 0.4, 0.22), vec3(0.95), cloudAlpha / max(alpha, 0.001));
  float facing = clamp(dot(normalize(vNormalInView), normalize(vToViewer)), 0.0, 1.0);
  gl_FragColor = vec4(color, alpha * smoothstep(0.1, 0.55, facing));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** The planet of the 3D map without its spaces: the ground, the clouds and the air. */
export class PlanetSurface {
  public readonly ground: Mesh<LatheGeometry, MeshLambertMaterial>;
  public readonly sky: Mesh<LatheGeometry, ShaderMaterial>;
  public readonly air: Mesh<LatheGeometry, ShaderMaterial>;

  private readonly noise = noiseTexture();
  private readonly uniforms = {
    /** The terraforming level. */
    terra: {value: 0},
    airColor: {value: new Color()},
    airStrength: {value: 0},
    clouds: {value: 0},
    dust: {value: 0},
    /** In seconds. */
    time: {value: 0},
    radius: {value: 1},
    noise: {value: this.noise},
  };

  public constructor(projection: MapProjection) {
    this.uniforms.radius.value = projection.radius;

    const material = new MeshLambertMaterial({color: BARE_GROUND});
    material.onBeforeCompile = (shader) => {
      const {terra, airColor, airStrength} = this.uniforms;
      Object.assign(shader.uniforms, {terra, airColor, airStrength});
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float terra;\nuniform vec3 airColor;\nuniform float airStrength;')
        .replace('#include <map_fragment>', GROUND_COLORS)
        .replace('#include <opaque_fragment>', GROUND_EDGE);
    };
    this.ground = new Mesh(groundGeometry(projection), material);
    this.ground.receiveShadow = true;

    this.sky = new Mesh(shellGeometry(projection, SKY_HEIGHT), new ShaderMaterial({
      vertexShader: AIR_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
    }));
    this.sky.renderOrder = 5;

    this.air = new Mesh(shellGeometry(projection, AIR_HEIGHT), new ShaderMaterial({
      vertexShader: AIR_VERTEX,
      fragmentShader: AIR_FRAGMENT,
      uniforms: this.uniforms,
      side: BackSide,
      transparent: true,
      depthWrite: false,
    }));
    this.air.renderOrder = -1;
  }

  /** Puts the photo of Mars on the ground. */
  public setPhoto(photo: Texture): void {
    this.ground.material.map = photo;
    this.ground.material.color.set(0xffffff);
    this.ground.material.needsUpdate = true;
  }

  public setMood(mood: Mood, terraformingLevel: number): void {
    const {terra, airColor, airStrength, clouds, dust} = this.uniforms;
    terra.value = terraformingLevel;
    airColor.value.setRGB(...mood.air);
    // Before there is air, only the dust in it shows.
    airStrength.value = Math.min(1, mood.airStrength + .35 * mood.dust);
    clouds.value = mood.clouds;
    dust.value = mood.dust;
  }

  /** Moves the clouds and the dust to where they are after `seconds`. */
  public setTime(seconds: number): void {
    this.uniforms.time.value = seconds;
  }

  public dispose(): void {
    for (const mesh of [this.ground, this.sky, this.air]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.ground.material.map?.dispose();
    this.noise.dispose();
  }
}

function shellGeometry(projection: MapProjection, offset: number): LatheGeometry {
  // From the bottom to the top, so that the faces look outwards.
  const points = projection.profile(offset).toReversed().map(({r, y}) => new Vector2(Math.max(r, 0), y));
  return new LatheGeometry(points, SEGMENTS);
}

/** The ground, with the photo laid on it from above. */
function groundGeometry(projection: MapProjection): LatheGeometry {
  const geometry = shellGeometry(projection, 0);
  const profile = projection.profile().toReversed();
  const uvs: Array<number> = [];
  // The same order as the vertices of `LatheGeometry`.
  for (let i = 0; i <= SEGMENTS; i++) {
    const angle = 2 * Math.PI * i / SEGMENTS;
    for (const {flat} of profile) {
      const distance = photoDistance(flat * STANDARD_RADIUS / projection.radius);
      const x = distance * Math.sin(angle);
      const y = distance * Math.cos(angle);
      uvs.push((x - PHOTO.x) / PHOTO.width, 1 - (y - PHOTO.y) / PHOTO.height);
    }
  }
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return geometry;
}

/** The photo shows nothing below the board. There, the ground mirrors what is above. */
function photoDistance(flat: number): number {
  return flat <= PHOTO_RADIUS ? flat : Math.max(0, PHOTO_RADIUS - (flat - PHOTO_RADIUS) * .6);
}

/** Soft spots from 0 to 1 that repeat without a seam. The same for every map. */
function noiseTexture(): DataTexture {
  const values = new Float32Array(NOISE_SIZE * NOISE_SIZE);
  let strength = 1;
  for (const cells of [4, 8, 16, 32]) {
    for (let y = 0; y < NOISE_SIZE; y++) {
      for (let x = 0; x < NOISE_SIZE; x++) {
        values[y * NOISE_SIZE + x] += strength * smoothNoise(x * cells / NOISE_SIZE, y * cells / NOISE_SIZE, cells);
      }
    }
    strength /= 2;
  }
  const lowest = values.reduce((a, b) => Math.min(a, b));
  const highest = values.reduce((a, b) => Math.max(a, b));
  const pixels = Uint8Array.from(values, (value) => 255 * (value - lowest) / (highest - lowest));

  const texture = new DataTexture(pixels, NOISE_SIZE, NOISE_SIZE, RedFormat);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** A smooth value between the random corners of the cell around `x`, `y`. Repeats after `cells`. */
function smoothNoise(x: number, y: number, cells: number): number {
  const corner = (cx: number, cy: number) => {
    const value = Math.sin((cx % cells) * 127.1 + (cy % cells) * 311.7 + cells * 74.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const ease = (part: number) => part * part * (3 - 2 * part);
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const [across, down] = [ease(x - left), ease(y - top)];
  const upper = corner(left, top) * (1 - across) + corner(left + 1, top) * across;
  const lower = corner(left, top + 1) * (1 - across) + corner(left + 1, top + 1) * across;
  return upper * (1 - down) + lower * down;
}
