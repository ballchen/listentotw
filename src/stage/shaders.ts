import { INNER_RADIUS, LINES, OUTER_RADIUS } from './groove'

const float = (value: number) => value.toFixed(4)

export const vertexShader = /* glsl */ `
#define TAU 6.28318530718
#define LINES ${float(LINES)}
#define SEA_LINES 66.0

attribute float aLine;
attribute float aAround;
attribute float aSide;

uniform sampler2D uCoast;
uniform sampler2D uEnvelope;
uniform sampler2D uSpectrum;
uniform float uTurns, uProgress, uSpin, uIsland, uRelief, uLive, uTime, uCalm;
uniform vec3 uPointer; // disc x, disc y, strength
uniform vec3 uPing;    // disc x, disc y, strength
uniform vec2 uViewport;
uniform float uLineWidth;

varying float vSide;
varying float vTone;
varying float vAccent;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// B-spline sampling: plain linear filtering shows every sample as a corner.
float loudnessAt(float moment) {
  float x = moment * 4096.0 - 0.5;
  float i = floor(x), f = x - i;
  float w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  float w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  float w3 = f * f * f / 6.0;
  float w2 = 1.0 - w0 - w1 - w3;
  float left = w0 + w1, right = w2 + w3;
  float a = texture2D(uEnvelope, vec2((i - 0.5 + w1 / left) / 4096.0, 0.5)).r;
  float b = texture2D(uEnvelope, vec2((i + 1.5 + w3 / right) / 4096.0, 0.5)).r;
  float ends = smoothstep(0.0, 0.4 / uTurns, moment) * smoothstep(0.0, 0.4 / uTurns, 1.0 - moment);
  return (a * left + b * right) * ends;
}

vec3 onRecord(float line, float around, out float moment) {
  float strands = LINES / uTurns;
  float turn = floor(line / strands + 0.001);
  float strand = (line - turn * strands + 0.5) / strands;
  moment = (turn + around) / uTurns;
  // Distance along the spiral, continuous where one turn runs into the next.
  float along = line + around * strands;

  float radius = mix(${float(OUTER_RADIUS)}, ${float(INNER_RADIUS)}, along / (LINES - 1.0 + strands));
  float angle = TAU * around + uSpin;

  float loudness = loudnessAt(moment);
  float ridge = 0.3 + 0.7 * sin(3.14159 * pow(strand, 0.7));
  float height = loudness * ridge * 0.15 * uRelief;

  float band = texture2D(uSpectrum, vec2(0.04 + 0.6 * along / LINES, 0.5)).r;
  height += band * uLive * 0.085 * (0.5 + 0.5 * sin(TAU * around * 5.0 + along * 0.22 - uTime * 4.0));

  return vec3(radius * cos(angle), radius * sin(angle), height);
}

vec3 onIsland(float line, float around, out float land) {
  vec4 shape = texture2D(uCoast, vec2(around, 0.5)); // xy: coast, zw: ridge
  float angle = TAU * around;
  if (line < SEA_LINES) {
    land = 0.0;
    float inward = line / SEA_LINES;
    vec2 p = mix(vec2(cos(angle), sin(angle)), shape.xy, inward);
    float swell = sin(inward * 26.0 + uTime * 0.7 + noise(p * 3.0) * 5.0) * 0.007 * (1.0 - uCalm);
    return vec3(p, swell);
  }
  land = 1.0;
  float inward = (line - SEA_LINES) / (LINES - 1.0 - SEA_LINES);
  vec2 p = mix(shape.xy, shape.zw, inward);
  float wrinkle = noise(p * 11.0);
  p += (vec2(noise(p * 9.0), noise(p * 9.0 + 7.0)) - 0.5) * 0.05 * inward * (1.0 - inward);
  float spine = smoothstep(-0.78, -0.35, p.y) * (1.0 - 0.55 * smoothstep(0.3, 0.72, p.y));
  return vec3(p, pow(inward, 1.25) * (0.15 + 0.12 * wrinkle) * spine + 0.004);
}

vec3 place(float line, float around, out float moment, out float land, out float touched) {
  float order = line / LINES;
  float morph = smoothstep(0.0, 1.0, clamp(uIsland * 1.7 - order * 0.7, 0.0, 1.0));
  vec3 record = onRecord(line, around, moment);
  vec3 island = onIsland(line, around, land);
  vec3 p = mix(record, island, morph);
  land *= morph;

  float toPing = distance(p.xy, uPing.xy);
  float ripple = exp(-toPing * 5.5) * uPing.z;
  p.z += ripple * (0.5 + 0.5 * sin(toPing * 62.0 - uTime * 9.0)) * 0.1;
  touched = ripple;

  vec2 toPointer = p.xy - uPointer.xy;
  p.z += exp(-dot(toPointer, toPointer) * 42.0) * uPointer.z * 0.055;
  return p;
}

vec2 toScreen(vec4 clip) { return clip.xy / clip.w * uViewport * 0.5; }

void main() {
  float moment, land, touched, a, b, c;
  vec3 p = place(aLine, aAround, moment, land, touched);
  vec3 q = place(aLine, aAround + 0.0015, a, b, c);
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  vec4 ahead = projectionMatrix * modelViewMatrix * vec4(q, 1.0);

  vec2 along = toScreen(ahead) - toScreen(clip);
  along /= max(length(along), 0.0001);
  vec2 across = vec2(-along.y, along.x);

  float onIslandMode = smoothstep(0.35, 0.8, uIsland);
  float played = 1.0 - step(uProgress, moment);
  float sinceNeedle = uProgress - moment;
  float fresh = played * (1.0 - smoothstep(0.0, 1.0 / uTurns, sinceNeedle));

  // Let the spiral fade in and out instead of ending in a blunt edge.
  float ends = smoothstep(0.0, 0.18 / uTurns, moment) * smoothstep(0.0, 0.18 / uTurns, 1.0 - moment);
  float recordTone = (mix(0.4, 0.95, played) + p.z * 1.6) * ends;
  float islandTone = mix(0.4, 0.95, land) + touched * 0.6;
  vTone = clamp(mix(recordTone, islandTone, onIslandMode), 0.0, 1.0);
  vAccent = mix(fresh, clamp(touched * 1.8, 0.0, 1.0), onIslandMode);

  float width = uLineWidth * (1.0 + vAccent * 0.7);
  clip.xy += across * aSide * (width + 1.0) / uViewport * clip.w;
  vSide = aSide * (width + 1.0);
  gl_Position = clip;
}
`

export const fragmentShader = /* glsl */ `
precision highp float;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uOpacity;
uniform float uLineWidth;
varying float vSide;
varying float vTone;
varying float vAccent;

void main() {
  float width = uLineWidth * (1.0 + vAccent * 0.7);
  float edge = 1.0 - smoothstep(width - 1.0, width + 1.0, abs(vSide));
  gl_FragColor = vec4(mix(uInk, uAccent, vAccent), edge * vTone * uOpacity);
}
`
