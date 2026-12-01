#version 330 core

in vec3 vColor;
in vec2 vUV;

uniform bool uShowUV;
uniform float uTime;

// Uniforme proprii (C# -> GLSL)
uniform float uHourAngle;       // radiani, de la ora 12 in sensul acelor
uniform float uMinuteAngle;     // radiani
uniform float uSecondAngle;     // radiani (cu salt EaseOut pe secunda)
uniform float uBezelWidth;      // latimea ramei exterioare (Param)
uniform float uTickScale;       // lungimea gradatiilor (Param)
uniform vec3 uFaceColor;        // culoarea cadranului (Tween zi/noapte)
uniform vec3 uBezelColor;       // culoarea ramei (Tween zi/noapte)
uniform vec3 uMarkColor;        // culoarea gradatiilor si a acelor (Tween zi/noapte)
uniform vec3 uSecondColor;      // culoarea secundarului (Tween zi/noapte)

out vec4 FragColor;

const float PI = 3.14159265359;
const float TWO_PI = 6.28318530718;

// Distanta de la punctul p la segmentul [a, b] (Inigo Quilez)
float sdSegment(vec2 p, vec2 a, vec2 b)
{
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
}

// Punct pe cercul de raza r la unghiul angle (0 = ora 12, sensul acelor)
vec2 handPoint(float angle, float r)
{
    return vec2(sin(angle), cos(angle)) * r;
}

void main()
{
    if (uShowUV)
    {
        FragColor = vec4(vUV, 0.0, 1.0);
        return;
    }

    // Coordonate centrate in [-1, 1]
    vec2 p = (vUV - 0.5) * 2.0;
    float r = length(p);
    float aa = max(fwidth(r), 0.002);

    // 1. Masca exterioara a ceasului (transparenta in afara discului)
    float outerRadius = 0.96;
    float clockAlpha = 1.0 - smoothstep(outerRadius - aa, outerRadius + aa, r);
    if (clockAlpha <= 0.001)
    {
        FragColor = vec4(0.0);
        return;
    }

    // 2. Rama (bezel) si cadranul interior
    float innerRadius = outerRadius - uBezelWidth;
    float isFace = 1.0 - smoothstep(innerRadius - aa, innerRadius + aa, r);

    // Subtil efect de luciu/relief pe rama
    float bezelShade = 0.85 + 0.15 * cos(atan(p.x, p.y) - 0.6);
    vec3 col = mix(uBezelColor * bezelShade, uFaceColor, isFace);

    // 3. Cele 60 de gradatii (12 ore mai lungi si mai groase, 48 minute mai scurte)
    float angle = atan(p.x, p.y); // [-PI, PI], 0 la ora 12
    float sector60 = TWO_PI / 60.0;
    float idx60 = floor((angle + 0.5 * sector60) / sector60 + 0.5);
    float localAngle60 = angle - idx60 * sector60;

    // Verificam daca gradatia este una dintre cele 12 ore (multiplu de 5)
    float isHourMark = step(abs(mod(idx60 + 60.0, 5.0)), 0.1);

    float tickOuter = innerRadius - 0.04;
    float tickLen = mix(0.045, 0.11, isHourMark) * uTickScale;
    float tickInner = tickOuter - tickLen;
    float tickHalfW = mix(0.005, 0.013, isHourMark);

    // Transformam p in coordonate locale aliniate cu raza gradatiei
    float rotA = idx60 * sector60;
    vec2 dirTick = vec2(sin(rotA), cos(rotA));
    vec2 perpTick = vec2(cos(rotA), -sin(rotA));
    float radialCoord = dot(p, dirTick);
    float tangentCoord = abs(dot(p, perpTick));

    // Afisam gradatiile doar in zona lor radiala (fara a afecta centrul)
    float inRadial = smoothstep(tickInner - aa, tickInner + aa, radialCoord) *
                     (1.0 - smoothstep(tickOuter - aa, tickOuter + aa, radialCoord));
    float inTangent = 1.0 - smoothstep(tickHalfW - aa, tickHalfW + aa, tangentCoord);
    float ticksMask = inRadial * inTangent;

    col = mix(col, uMarkColor, ticksMask * 0.9);

    // 4. Acele ceasului (orar, minutar, secundar)
    // Orarul
    float dHour = sdSegment(p, handPoint(uHourAngle, -0.08), handPoint(uHourAngle, innerRadius * 0.54));
    float maskHour = 1.0 - smoothstep(0.022 - aa, 0.022 + aa, dHour);
    col = mix(col, uMarkColor, maskHour);

    // Minutarul
    float dMin = sdSegment(p, handPoint(uMinuteAngle, -0.10), handPoint(uMinuteAngle, innerRadius * 0.78));
    float maskMin = 1.0 - smoothstep(0.014 - aa, 0.014 + aa, dMin);
    col = mix(col, uMarkColor, maskMin);

    // Secundarul (cu contragreutate in spate)
    float dSec = sdSegment(p, handPoint(uSecondAngle, -0.16), handPoint(uSecondAngle, innerRadius * 0.86));
    float maskSec = 1.0 - smoothstep(0.006 - aa, 0.006 + aa, dSec);
    col = mix(col, uSecondColor, maskSec);

    // 5. Capacul central al acelor
    float capMask = 1.0 - smoothstep(0.036 - aa, 0.036 + aa, r);
    float pinMask = 1.0 - smoothstep(0.014 - aa, 0.014 + aa, r);
    col = mix(col, uSecondColor, capMask);
    col = mix(col, uBezelColor, pinMask);

    // Folosim vColor doar pentru o umbrire discreta (0.95..1.0)
    float shade = mix(0.95, 1.0, vColor.r);
    FragColor = vec4(col * shade, clockAlpha);
}