#version 330 core

in vec3 vColor;
in vec2 vUV;

uniform bool uShowUV;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform int uPattern;
uniform float uScale;
uniform float uLineWidth;

out vec4 FragColor;

float stripes(vec2 p)
{
    return step(0.5, fract(p.x));
}

float checker(vec2 p)
{
    return mod(floor(p.x) + floor(p.y), 2.0);
}

float gridLines(vec2 p)
{
    vec2 f = fract(p);
    return 1.0 - step(uLineWidth, f.x) * step(uLineWidth, f.y);
}

void main()
{
    if (uShowUV)
    {
        FragColor = vec4(vUV, 0.0, 1.0);
        return;
    }

    vec2 p = vUV * uScale;
    float m;
    if (uPattern == 0)
        m = stripes(p);
    else if (uPattern == 1)
        m = checker(p);
    else
        m = gridLines(p);

    vec3 color = mix(uColorA, uColorB, m);
    FragColor = vec4(color * vColor, 1.0);
}