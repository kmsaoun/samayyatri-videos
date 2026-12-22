"""Adds the bean cast to a fresh engine clone: python apply.py ENGINE_DIR. Safe to run twice; stops loudly if the engine changed."""
import shutil, sys
from pathlib import Path
E, H = Path(sys.argv[1]), Path(__file__).resolve().parent
shutil.copy(H / "bean.py", E / "engine/characters/bean.py")
shutil.copy(H / "bean.glsl", E / "engine/renderer/shaders/bean.glsl")
(E / "tools").mkdir(exist_ok=True)
shutil.copy(H / "headcheck.py", E / "tools/headcheck.py")
EDITS = {
    "engine/characters/__init__.py": [
        ("from .presets import _EXPRESSIONS", "from .bean import BeanSpec, bean_pose\nfrom .presets import _EXPRESSIONS"),
        ("    expression=None,\n):\n    who, slot = _material(m, spec, expression)\n    o = np.asarray(o)\n    A = rot(yaw)",
         "    expression=None,\n    **extra,\n):\n    if isinstance(spec, BeanSpec):\n        return bean_pose(m, t, spec, o, yaw, turn, nod, lean, bank, feet, bob, hands, id, expression, **extra)\n"
         "    who, slot = _material(m, spec, expression)\n    o = np.asarray(o)\n    A = rot(yaw)"),
    ],
    "engine/renderer/__init__.py": [
        ('.replace("#costume", _code("costume.glsl")))', '.replace("#costume", _code("costume.glsl")).replace("#bean", _code("bean.glsl")))'),
        ("gl_Position=kind==3.?", "gl_Position=(kind==3.||kind==83.)?"),
    ],
    "engine/renderer/shaders/model.frag.glsl": [
        ("#costume\n", "#costume\n#bean\n"),
        ("if(k==3&&gl_FrontFacing)discard;", "if((k==3||k==83)&&gl_FrontFacing)discard;"),
        ("    if(k==3)col=ink;\n", "    if(k==3)col=ink;\n    else if(k>=80)col=beanShade(n,nv,nl,sweep,high,rim,edge);\n"),
        ("if(k>=20&&k!=20&&k!=24&&k!=43){", "if(k>=20&&k<80&&k!=20&&k!=24&&k!=43){"),
        ("mix(vec3(1.),k<20?vec3(.66", "mix(vec3(1.),(k<20||k>=80)?vec3(.66"),
    ],
}
for f, edits in EDITS.items():
    p = E / f
    s = p.read_text()
    for a, b in edits:
        if b in s:
            continue
        if s.count(a) != 1:
            sys.exit(f"bean cast: cannot patch {f}: {a[:50]!r} found {s.count(a)} times")
        s = s.replace(a, b)
    p.write_text(s)
print("bean cast added")
