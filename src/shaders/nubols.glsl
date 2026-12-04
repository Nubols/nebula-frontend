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
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
}

// Sine-free: sin() of large arguments loses precision on some GPUs (Intel),
// which turns the star field into visible patterns.
vec2 hash2(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}

float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), u.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
}

float fbm(vec2 p, int oct) {
    float v = 0.0, a = 0.5;
    mat2 rot = mat2(0.87758256, -0.47942554, 0.47942554, 0.87758256); // rotation by 0.5 rad
    for (int i = 0; i < 7; i++) {
        if (i >= oct) break;
        v += a * noise(p);
        p = rot * p * 2.07 + vec2(3.1, 1.7);
        a *= 0.49;
    }
    return v;
}

vec3 tonemap(vec3 x) {
    return x / (x + 0.65) * 1.65;
}

void main() {
    vec2 baseUv = vFragPos.xy;
    baseUv.x *= aspect;
    float scrollEase = smoothstep(0.0, 1.0, uScrollProgress);

    // Push into the cloud layer while the more distant stars lag behind it.
    vec2 uv = baseUv / mix(1.0, 1.06, scrollEase);
    uv += vec2(-0.04, 0.055) * scrollEase;
    vec2 starUv = baseUv / mix(1.0, 1.018, scrollEase);
    starUv += vec2(-0.012, 0.018) * scrollEase;
    float t = time * uSpeed;

    vec2 q = vec2(fbm(uv + vec2(t * 0.14, t * 0.10), 5),
                  fbm(uv + vec2(3.3, 1.7) + vec2(t * 0.08, -t * 0.12), 5));

    vec2 r = vec2(fbm(uv + 2.0 * q + vec2(1.7, 9.2) + t * 0.06, 6),
                  fbm(uv + 2.0 * q + vec2(8.3, 2.8) - t * 0.05, 6));

    float density = fbm(uv + 2.5 * r, 7);
    float d = pow(clamp(density * uDensity, 1e-6, 1.0), mix(1.6, 1.42, scrollEase));

    vec3 col;
    if (d > 0.72) {
        col = mix(uColor2, uColor2 * 1.5 + uColor3 * 0.3, smoothstep(0.72, 0.92, d));
    } else if (d > 0.38) {
        col = mix(uColor3, uColor2, smoothstep(0.38, 0.72, d));
    } else {
        col = mix(uColor1 * 0.10, uColor3, smoothstep(0.0, 0.38, d));
    }

    vec2 starGrid = starUv * 18.0;
    vec2 starCell = floor(starGrid);
    vec2 starFrac = fract(starGrid);
    float starVal = 0.0;
    for (int sy = -1; sy <= 1; sy++) {
        for (int sx = -1; sx <= 1; sx++) {
            vec2  nb      = vec2(float(sx), float(sy));
            vec2  randOff = hash2(starCell + nb);
            float br      = hash(starCell + nb + 0.5);
            float dist    = length(starFrac - nb - randOff);
            starVal += (1.0 - smoothstep(0.0, 0.055, dist)) * pow(max(br, 1e-6), 7.0);
        }
    }
    col += starVal * 0.7 * (1.0 - smoothstep(0.3, 0.65, d)) * mix(vec3(1.0), uColor2, 0.25);

    // Move the soft light from the copy toward the product visual as the hero leaves.
    vec2 glowCenter = vec2(mix(-0.30, 0.34, scrollEase), mix(0.04, -0.02, scrollEase));
    float glow = 1.0 - smoothstep(0.0, 0.95, length((baseUv - glowCenter) * vec2(0.55, 0.72)));
    col += uColor2 * glow * 0.085;

    vec3 finalColor = tonemap(col);

    float dither = hash(gl_FragCoord.xy);
    finalColor += (dither - 0.5) * 0.012;

    // Let the field settle into the page without an obvious hard transition.
    finalColor *= uFade * mix(1.0, 0.18, scrollEase);

    fragColor = vec4(clamp(finalColor, 0.0, 1.0), 1.0);
}
