#version 330 core

in vec3 vColor;
in vec2 vUV;

uniform bool uShowUV;
uniform float uTime;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform vec3 uD;
uniform float uRepeat;
uniform float uSpeed;

out vec4 FragColor;

vec3 palette(float t)
{
    return uA + uB * cos(6.2831853 * (uC * t + uD));
}

void main()
{
    if (uShowUV)
    {
        FragColor = vec4(vUV, 0.0, 1.0);
        return;
    }

    float t = vUV.y * uRepeat + uTime * uSpeed;
    vec3 color = palette(t);
    FragColor = vec4(color * vColor, 1.0);
}