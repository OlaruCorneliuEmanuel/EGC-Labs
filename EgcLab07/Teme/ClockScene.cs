// Varianta A: ceasul
using OpenTK.Mathematics;
using OpenTK.Windowing.GraphicsLibraryFramework;

namespace Egc;

/// <summary>
/// Tema (Varianta A): ceas analogic desenat procedural in fragment shader (Shaders/clock.frag).
/// - Secundarul sare o data pe secunda cu o miscare scurta EaseOut.
/// - Space comuta lin (Tween) intre tema de zi si tema de noapte.
/// - Parametri reglabili cu sagetile: latimea ramei (uBezelWidth) si lungimea gradatiilor (uTickScale).
/// </summary>
public sealed class ClockScene : Scene
{
    private const string ToggleTheme = "ceas: tema zi / noapte";

    private Material _clockMat = null!;
    private double _elapsed;
    private bool _nightMode;

    // Tween-uri pentru tranzitia lina intre tema de zi si tema de noapte
    private Tween _faceTween = null!;
    private Tween _bezelTween = null!;
    private Tween _markTween = null!;
    private Tween _secondTween = null!;

    // Paleta Zi
    private static readonly Vector3 DayFace = new(0.96f, 0.95f, 0.91f);
    private static readonly Vector3 DayBezel = new(0.22f, 0.25f, 0.30f);
    private static readonly Vector3 DayMark = new(0.12f, 0.14f, 0.18f);
    private static readonly Vector3 DaySecond = new(0.85f, 0.20f, 0.18f);

    // Paleta Noapte
    private static readonly Vector3 NightFace = new(0.09f, 0.11f, 0.16f);
    private static readonly Vector3 NightBezel = new(0.32f, 0.36f, 0.44f);
    private static readonly Vector3 NightMark = new(0.88f, 0.92f, 0.98f);
    private static readonly Vector3 NightSecond = new(0.20f, 0.85f, 0.95f);

    public override string Name => "tema-ceas";

    public override IEnumerable<string> ActionNames => new[] { ToggleTheme };

    public override string Status => $"mod: {(_nightMode ? "noapte" : "zi")} | ora: {FormatClockTime()}";

    protected override void Load(Input input)
    {
        CameraPosition = new Vector3(0.0f, 0.0f, 4.2f);
        CameraTarget = Vector3.Zero;

        input.Bind(ToggleTheme, Keys.Space);

        // Pornim ceasul de la ora curenta a sistemului
        DateTime now = DateTime.Now;
        _elapsed = (now.Hour % 12) * 3600.0 + now.Minute * 60.0 + now.Second + now.Millisecond / 1000.0;

        Mesh quad = AddMesh(Shapes.Quad(2.8f, 2.8f));

        _clockMat = AddMaterial("ceas", "procedural.vert", "clock.frag")
            .Param("uBezelWidth", 0.03f, 0.18f, 0.07f)
            .Param("uTickScale", 0.5f, 1.8f, 1.0f);

        _clockMat.Transparent = true;

        _faceTween = new Tween(DayFace, DayFace, 0.7f, Easing.EaseInOut);
        _bezelTween = new Tween(DayBezel, DayBezel, 0.7f, Easing.EaseInOut);
        _markTween = new Tween(DayMark, DayMark, 0.7f, Easing.EaseInOut);
        _secondTween = new Tween(DaySecond, DaySecond, 0.7f, Easing.EaseInOut);

        UpdateHandUniforms();
        ApplyThemeUniforms();

        AddObject("ceas", quad, _clockMat);
    }

    public override void Update(float dt, Input input)
    {
        base.Update(dt, input);

        // Timpul de joc (dt = 0 in pauza, scalat cu [ si ])
        _elapsed += dt;

        if (input.WasPressed(ToggleTheme))
        {
            _nightMode = !_nightMode;
            _faceTween.GoTo(_nightMode ? NightFace : DayFace, 0.7f);
            _bezelTween.GoTo(_nightMode ? NightBezel : DayBezel, 0.7f);
            _markTween.GoTo(_nightMode ? NightMark : DayMark, 0.7f);
            _secondTween.GoTo(_nightMode ? NightSecond : DaySecond, 0.7f);
            ConsolePanel.PrintMessage($"ceas: mod {(_nightMode ? "noapte" : "zi")}");
        }

        _faceTween.Update(dt);
        _bezelTween.Update(dt);
        _markTween.Update(dt);
        _secondTween.Update(dt);

        UpdateHandUniforms();
        ApplyThemeUniforms();
    }

    private void UpdateHandUniforms()
    {
        const float TwoPi = MathF.PI * 2.0f;

        // Secundarul sare o data pe secunda, cu o miscare scurta EaseOut in primele 0.18s ale secundei
        double wholeSeconds = Math.Floor(_elapsed);
        float frac = (float)(_elapsed - wholeSeconds);
        float tickProgress = Math.Clamp(frac / 0.18f, 0.0f, 1.0f);
        float smoothStep = Easing.EaseOut(tickProgress);

        float secValue = (float)(wholeSeconds % 60.0) + smoothStep;
        float minValue = (float)((_elapsed / 60.0) % 60.0);
        float hourValue = (float)((_elapsed / 3600.0) % 12.0);

        _clockMat.Uniforms.Set("uSecondAngle", (secValue / 60.0f) * TwoPi);
        _clockMat.Uniforms.Set("uMinuteAngle", (minValue / 60.0f) * TwoPi);
        _clockMat.Uniforms.Set("uHourAngle", (hourValue / 12.0f) * TwoPi);
    }

    private void ApplyThemeUniforms()
    {
        _clockMat.Uniforms.Set("uFaceColor", _faceTween.Value);
        _clockMat.Uniforms.Set("uBezelColor", _bezelTween.Value);
        _clockMat.Uniforms.Set("uMarkColor", _markTween.Value);
        _clockMat.Uniforms.Set("uSecondColor", _secondTween.Value);
    }

    private string FormatClockTime()
    {
        int totalSec = (int)Math.Floor(_elapsed) % 43200;
        int h = totalSec / 3600;
        if (h == 0) h = 12;
        int m = (totalSec % 3600) / 60;
        int s = totalSec % 60;
        return $"{h:00}:{m:00}:{s:00}";
    }

    public override IEnumerable<string> Describe()
    {
        foreach (string line in base.Describe()) yield return line;
        yield return $"Tema ceas      : {FormatClockTime()} ({(_nightMode ? "noapte" : "zi")})";
    }
}