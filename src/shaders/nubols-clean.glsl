#version 300 es
precision highp float;

in vec3 vFragPos;
out vec4 fragColor;

uniform float time;
uniform float aspect;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform float uSpeed;
uniform float uDensity;
uniform float uFade;
uniform float uScrollProgress;

float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}

float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.55;
    mat2 turn = mat2(0.86, -0.51, 0.51, 0.86);
    for (int i = 0; i < 4; i++) {
        value += amplitude * noise(p);
        p = turn * p * 2.03 + vec2(1.7, 4.9);
        amplitude *= 0.46;
    }
    return value;
}

void main() {
    vec2 baseUv = vFragPos.xy;
    baseUv.x *= aspect;
    float scrollEase = smoothstep(0.0, 1.0, uScrollProgress);

    // Push into the veil while the more distant stars lag behind it.
    vec2 uv = baseUv / mix(1.0, 1.06, scrollEase);
    uv += vec2(-0.04, 0.055) * scrollEase;
    vec2 starLayerUv = baseUv / mix(1.0, 1.018, scrollEase);
    starLayerUv += vec2(-0.012, 0.018) * scrollEase;
    float t = time * uSpeed;

    // A pair of broad, gently warped ribbons replaces the original cloud stack.
    // Large areas stay quiet while a single luminous structure carries the frame.
    vec2 p = uv * 0.72;
    float slowWarp = fbm(p * 0.72 + vec2(t * 0.08, -t * 0.05)) - 0.5;
    float fineWarp = fbm(p * 1.35 + vec2(-t * 0.04, t * 0.06)) - 0.5;

    float sweepA = p.y + 0.18 * p.x + slowWarp * 0.72;
    float sweepB = p.y - 0.12 * p.x - 0.62 + fineWarp * 0.48;
    float ribbonA = exp(-pow(max(abs(sweepA) * 1.62, 1e-6), 2.15));
    float ribbonB = exp(-(sweepB * 2.25) * (sweepB * 2.25)) * 0.42;

    float bodyNoise = fbm(p * 0.92 + vec2(t * 0.025, 0.0));
    float body = smoothstep(0.16, 0.92, (ribbonA + ribbonB) * (0.68 + bodyNoise * 0.58) * uDensity);
    float core = smoothstep(0.50, 1.0, ribbonA * (0.76 + bodyNoise * 0.38) * uDensity);
    float edge = smoothstep(0.18, 0.72, body) - smoothstep(0.66, 1.0, body);

    vec3 space = uColor1 * 0.018;
    vec3 color = mix(space, uColor3 * 0.58, body);
    color = mix(color, uColor2 * 0.76, core);
    color += uColor2 * edge * 0.055;

    // Sparse pinpoints only in the negative space; deliberately quieter than classic.
    vec2 starGrid = floor((starLayerUv + 5.0) * 12.0);
    vec2 starUv = fract((starLayerUv + 5.0) * 12.0) - 0.5;
    float starSeed = hash(starGrid);
    float star = (1.0 - smoothstep(0.0, 0.035, length(starUv))) * step(0.982, starSeed);
    color += mix(vec3(1.0), uColor2, 0.18) * star * (1.0 - body) * 0.42;

    float vignette = 1.0 - smoothstep(0.20, 1.65, length(uv * vec2(0.46, 0.68)));
    color *= mix(0.58, 1.0, vignette);

    vec2 glowCenter = vec2(mix(-0.30, 0.34, scrollEase), mix(0.04, -0.02, scrollEase));
    float glow = 1.0 - smoothstep(0.0, 0.95, length((baseUv - glowCenter) * vec2(0.55, 0.72)));
    color += uColor2 * glow * 0.055;

    float grain = hash(gl_FragCoord.xy + fract(time) * 17.0) - 0.5;
    color += grain * 0.004;
    color *= uFade * mix(1.0, 0.18, scrollEase);

    fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
