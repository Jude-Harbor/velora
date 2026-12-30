"""Draws the built-in Snap filters into src/snap/builtInFilters.ts. Run: python scripts/make-filters.py"""
import base64, io, math, os
from PIL import Image, ImageDraw

S = 3
UNIT = 320  # pixels for one face width


def canvas(w, h):
    im = Image.new('RGBA', (int(w * UNIT * S), int(h * UNIT * S)))
    d = ImageDraw.Draw(im)
    k = UNIT * S
    P = lambda pts: [(x * k, y * k) for x, y in pts]
    oval = lambda x, y, rx, ry, c: d.ellipse([(x - rx) * k, (y - ry) * k, (x + rx) * k, (y + ry) * k], fill=c)
    poly = lambda pts, c: d.polygon(P(pts), fill=c)
    line = lambda pts, wd, c: d.line(P(pts), fill=c, width=int(wd * k), joint='curve')
    return im, oval, poly, line


def heart(oval, poly, x, y, s, c):
    oval(x - s * .48, y - s * .25, s * .55, s * .55, c)
    oval(x + s * .48, y - s * .25, s * .55, s * .55, c)
    poly([(x - s * .98, y - s * .02), (x, y + s), (x + s * .98, y - s * .02), (x, y - s * .25)], c)


def shades():
    im, oval, poly, line = canvas(1.1, .36)
    for x in (.29, .81):
        oval(x, .18, .24, .17, '#15151A'); oval(x, .18, .205, .14, (40, 44, 70, 225)); oval(x - .08, .12, .05, .03, (255, 255, 255, 150))
    line([(.50, .13), (.55, .10), (.60, .13)], .035, '#15151A')
    return im, 0, -.17


def crown():
    im, oval, poly, line = canvas(1.0, .56)
    poly([(.05, .52), (.02, .10), (.27, .30), (.50, .02), (.73, .30), (.98, .10), (.95, .52)], '#F6C453')
    line([(.06, .48), (.94, .48)], .08, '#D99A1E')
    for x, y in ((.04, .10), (.50, .05), (.96, .10)): oval(x, y, .045, .045, '#FFE08A')
    for x, c in ((.25, '#E5404B'), (.5, '#3E8FD0'), (.75, '#35C99A')): oval(x, .40, .05, .05, c)
    return im, 0, -.86


def puppy():
    im, oval, poly, line = canvas(1.5, 1.2)
    for x, flip in ((.22, 1), (1.28, -1)):
        poly([(x + .16 * flip, .04), (x - .16 * flip, .12), (x - .20 * flip, .46), (x - .06 * flip, .56), (x + .08 * flip, .34)], '#8A5A3B')
        poly([(x + .09 * flip, .11), (x - .10 * flip, .17), (x - .13 * flip, .42), (x - .02 * flip, .40)], '#C9906A')
    # nose sits 0.82 units below the top of the picture
    oval(.75, .82, .14, .095, '#2B2023'); oval(.71, .79, .035, .022, (255, 255, 255, 170))
    oval(.75, 1.07, .09, .12, '#FF7A8A'); line([(.75, .99), (.75, 1.13)], .012, '#D9556B')
    return im, 0, -.12


def kitty():
    im, oval, poly, line = canvas(1.5, 1.05)
    for a, b in (((.14, .42), 1), ((1.36, .42), -1)):
        x, y = a
        poly([(x, y), (x + .04 * b, .02), (x + .40 * b, .24)], '#2B2B33')
        poly([(x + .06 * b, y - .09), (x + .08 * b, .12), (x + .29 * b, .26)], '#FF9DB5')
    poly([(.69, .80), (.81, .80), (.75, .87)], '#FF6F91')
    for dy in (-.07, .02, .11):
        line([(.55, .90 + dy * .4), (.16, .86 + dy)], .016, '#FFFFFF'); line([(.95, .90 + dy * .4), (1.34, .86 + dy)], .016, '#FFFFFF')
    return im, 0, -.20


def moustache():
    im, oval, poly, line = canvas(.74, .22)
    for side in (-1, 1):
        c = .37 + side * .14
        oval(c, .11, .17, .075, '#3A2618'); oval(c + side * .14, .085, .06, .05, '#3A2618'); oval(c + side * .185, .05, .025, .035, '#3A2618')
    oval(.37, .10, .07, .06, '#3A2618')
    return im, 0, .27


def heart_eyes():
    im, oval, poly, line = canvas(1.0, .34)
    for x in (.23, .77):
        heart(oval, poly, x, .17, .16, '#FF2D63'); oval(x - .07, .10, .03, .022, (255, 255, 255, 190))
    return im, 0, -.19


def flower_crown():
    im, oval, poly, line = canvas(1.3, .5)
    spots = [(.13, .38), (.36, .24), (.65, .17), (.94, .24), (1.17, .38)]
    line(spots, .045, '#3E9B5F')
    for i, (x, y) in enumerate(spots):
        oval(x + .11, y + .07, .08, .035, '#57B87A')
        for n in range(6):
            a = n * math.pi / 3
            oval(x + .075 * math.cos(a), y + .075 * math.sin(a), .065, .065, ['#FF8FB1', '#FFFFFF', '#C9A7FF'][i % 3])
        oval(x, y, .05, .05, '#FFD166')
    return im, 0, -.66


def party_hat():
    im, oval, poly, line = canvas(.62, .8)
    poly([(.04, .74), (.31, .08), (.58, .74)], '#7B5CFF')
    for x, y, c in ((.27, .35, '#FFD166'), (.38, .50, '#35C9E0'), (.21, .58, '#FF5CA8'), (.42, .66, '#FFD166')): oval(x, y, .045, .045, c)
    line([(.05, .74), (.57, .74)], .07, '#FF5CA8'); oval(.31, .08, .07, .07, '#FFD166')
    return im, 0, -.98


entries = []
for name, label, draw in [('shades', 'Shades', shades), ('crown', 'Crown', crown), ('puppy', 'Puppy', puppy), ('kitty', 'Kitty', kitty),
                          ('moustache', 'Moustache', moustache), ('hearts', 'Heart eyes', heart_eyes), ('flowers', 'Flowers', flower_crown), ('party', 'Party hat', party_hat)]:
    im, ox, oy = draw()
    units_w = im.width / (UNIT * S)
    small = im.resize((im.width // S, im.height // S), Image.LANCZOS)
    buf = io.BytesIO(); small.save(buf, 'PNG', optimize=True)
    data = base64.b64encode(buf.getvalue()).decode()
    entries.append(f"  {{ id: 'built-in-{name}', authorId: '', name: '{label}', imageUrl: 'data:image/png;base64,{data}', offsetX: {ox}, offsetY: {oy}, width: {units_w:.2f} }},")

out = "// Made by scripts/make-filters.py; edit that, not this file.\nimport type { Filter } from '@/services/supabase/extras';\n\nexport const BUILT_IN_FILTERS: Filter[] = [\n" + '\n'.join(entries) + '\n];\n'
path = os.path.join(os.path.dirname(__file__), '..', 'src', 'snap', 'builtInFilters.ts')
open(path, 'w', encoding='utf8').write(out)
print(len(entries), 'filters,', len(out) // 1024, 'KB')
