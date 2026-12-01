#version 330 core

in vec3 vColor;
in vec2 vUV;

uniform bool uShowUV;
uniform float uTime;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uSoftness;
uniform float uFrequency;
uniform float uSpeed;
uniform vec3 uColorInside;
uniform vec3 uColorOutside;

out vec4 FragColor;

void main()
{
    if (uShowUV)
    {
        FragColor = vec4(vUV, 0.0, 1.0);
        return;
    }

    float d = distance(vUV, uCenter);

    float inside = 1.0 - smoothstep(uRadius - uSoftness, uRadius + uSoftness, d);
    float wave = 0.5 + 0.5 * sin(6.2831853 * (d * uFrequency - uTime * uSpeed * 0.25));

    vec3 ringColor = mix(uColorInside * 0.35, uColorInside, wave);
    vec3 color = mix(uColorOutside, ringColor, inside);
    FragColor = vec4(color * vColor, 1.0);
}