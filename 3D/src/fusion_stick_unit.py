"""Stick unit: a second, smaller box for a FrSky M9 hall gimbal and two push buttons, without the Leonardo. It plugs into the stick hub or the control box.
Seen from the user: the two buttons are nearest and the stick is behind them. Two 3.5 mm jacks and one cable hole are on the far end wall.
Run inside Fusion (Utilities, Add-Ins, Scripts). Makes a new document and touches no other. Sizes in millimetres; hole sizes are user parameters.
Uses the drawing tools of fusion_box.py and is built like the stick hub (fusion_stick_hub.py): 3 mm walls, square corner blocks with M3 heat-set inserts for the base,
the gimbal under the top on four countersunk M3 screws with nuts, the 3.3 V regulator in a pocket under the top, and the same square pocket for the axis lock plate."""
import adsk.core, adsk.fusion, importlib, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fusion_box as box
importlib.reload(box); sys.path.pop(0)
app = adsk.core.Application.get()
VI, NEW, JOIN, CUT, Part = adsk.core.ValueInput, box.NEW, box.JOIN, box.CUT, box.Part

W, L, WALL, BASE, R = 80, 115, 3, 3, 10                           # outside across (x) and along (y), walls, corner radius; buttons at y = 0, sockets at y = L
SPARE, DEPTH, BOSS = 4.7, 24.3, 2                                 # room under the gimbal for its wires, gimbal below its plate top, its corner bosses above the plate
FLOOR, POCKET, TOP = 3.5, 3, 3                                    # plastic over the gimbal bosses, depth of the axis lock pocket, top over the buttons
PLATE_Z = BASE + SPARE + DEPTH                                    # top of the gimbal plate, 32
CEIL = PLATE_Z + BOSS                                             # inside of the top over the gimbal, 34
H = CEIL + FLOOR + POCKET                                         # 40.5
THIN = H - TOP                                                    # inside of the top over the buttons
BTN_END = 32                                                      # the top is thin up to here, thick from here on
STICK = (W / 2, 65.5)                                             # middle of the gimbal; room between its plate and the end wall for the jacks
SCREWS = [(STICK[0] + a, STICK[1] + b) for a in (-27, 27) for b in (-27, 27)]   # gimbal holes, 54 x 54
BUTTONS = [(W / 2 - 17, 13, 'X'), (W / 2 + 17, 13, 'Y')]
BLOCK, INSET = 12.8, 7                                            # corner blocks from the outside faces, and their screw from the outside faces
CORNERS = [(INSET, INSET), (W - INSET, INSET), (INSET, L - INSET), (W - INSET, L - INSET)]
JACKS = [(19, 'SW1'), (61, 'SW2')]                                # 3.5 mm, beside the gimbal
CABLE = W / 2                                                     # one round hole for the cable; its connector goes on afterwards
ROW_Z = 20
LDO = (W / 2 - 6.5, W / 2 + 6.5, 22, 3.2)                         # 3.3 V regulator board under the top between the buttons, against the near wall: from x, to x, up to y, wall height
CLAMP = (W / 2, 27.5)                                             # screw post of its clamp
FEET = [(15, 24), (W - 15, 24), (15, L - 24), (W - 15, L - 24)]
PARAMS = [('BezelHole', 48.6, 'Round gimbal bezel, 48 mm, plus play'), ('GimbalScrew', 3.4, 'M3 clearance, countersunk on top, nut under the gimbal'), ('ButtonHole', 12.5, 'Push button thread, 12 mm, plus play'),
          ('JackHole', 8.5, '3.5 mm jack thread, 7.5 mm, with room because holes in a wall print small'), ('CableHole', 10, 'Hole for the cable'), ('InsertD', 4.0, 'M3 heat-set insert hole'),
          ('ScrewPilot', 2.7, 'M3 screw straight into plastic'), ('ScrewHole', 3.4, 'M3 clearance')]

def build(design):
    for name, value, note in PARAMS: design.userParameters.add(name, VI.createByString(f'{value} mm'), 'mm', note)
    # ---- shell: walls and top in one piece, printed upside down
    s = Part(design, 'Shell'); s.rects('z', [(0, 0, W, L)], BASE, H, NEW, 'Outside', R); s.bevel(H, 3, True)
    s.rects('z', [(WALL, WALL, W - WALL, L - WALL)], BASE, CEIL, CUT, 'Inside', R - WALL)
    s.rects('z', [(WALL, WALL, W - WALL, BTN_END)], CEIL - 1, THIN, CUT, 'Room above the buttons', R - WALL)
    for name, far, top in (('Corner blocks by the buttons', False, THIN), ('Corner blocks by the sockets', True, CEIL)):
        boxes = []
        for right in (False, True):
            fx = (lambda v: W - v) if right else (lambda v: v); fy = (lambda v: L - v) if far else (lambda v: v)
            for x0, y0 in ((WALL - .5, 6), (6, WALL - .5), (4.5, 4.5)):      # three overlapping squares that stay inside the rounded corner
                xs, ys = sorted((fx(x0), fx(BLOCK))), sorted((fy(y0), fy(BLOCK))); boxes.append((xs[0], ys[0], xs[1], ys[1]))
        s.rects('z', boxes, BASE, top + .5, JOIN, name)
    s.circles('z', CORNERS, 'InsertD', BASE, BASE + 6.5, CUT, 'Base screw inserts')
    s.rects('z', [(STICK[0] - 32.2, STICK[1] - 32.2, STICK[0] + 32.2, STICK[1] + 32.2)], H - POCKET, H + 1, CUT, 'Axis lock pocket', 6.2)
    s.circles('z', [STICK], 'BezelHole', CEIL - 1, H + 1, CUT, 'Bezel hole'); s.circles('z', SCREWS, 'GimbalScrew', CEIL - 1, H + 1, CUT, 'Gimbal screw holes')
    rim = adsk.core.ObjectCollection.create()
    for e in s.comp.bRepBodies.item(0).edges:
        g = e.geometry
        if g.curveType == adsk.core.Curve3DTypes.Circle3DCurveType and abs(g.radius - .17) < 1e-4 and abs(g.center.z - (H - POCKET) / 10) < 1e-4: rim.add(e)
    i = s.comp.features.chamferFeatures.createInput2(); i.chamferEdgeSets.addEqualDistanceChamferEdgeSet(rim, VI.createByReal(.15), False); s.comp.features.chamferFeatures.add(i).name = 'Gimbal screw countersinks'
    s.circles('z', [(x, y) for x, y, _ in BUTTONS], 'ButtonHole', THIN - 1, H + 1, CUT, 'Buttons')
    x0, x1, y1, tall = LDO
    s.rects('z', [(x0 - 1.2, WALL - .5, x0, y1), (x1, WALL - .5, x1 + 1.2, y1)], THIN - tall, THIN + .5, JOIN, 'Regulator pocket')
    s.circles('z', [CLAMP], 7, THIN - tall, THIN + .5, JOIN, 'Regulator clamp post'); s.circles('z', [CLAMP], 'ScrewPilot', THIN - tall - 1, THIN + 2, CUT, 'Regulator clamp screw')
    k = s.sketch('y', 'Jack nut seats')          # flat places for the jack nuts, pointed towards the base so they print upside down without support
    for x, _ in JACKS:
        pts = [s.at(k, 'y', x + a, ROW_Z + b) for a, b in ((-6.5, 6.5), (6.5, 6.5), (6.5, -6.5), (0, -13), (-6.5, -6.5))]
        for n in range(5): k.sketchCurves.sketchLines.addByTwoPoints(pts[n], pts[(n + 1) % 5])
    s.pull('y', list(k.profiles), L - WALL - 1, L - 2.4, CUT, 'Jack nut seats')          # a jack thread only reaches through 2.4 mm
    s.circles('y', [(x, ROW_Z) for x, _ in JACKS], 'JackHole', L - WALL - 1, L + 1, CUT, 'Jacks'); s.circles('y', [(CABLE, ROW_Z)], 'CableHole', L - WALL - 1, L + 1, CUT, 'Cable hole')
    s.words('z', [(t, x, y + 12.5) for x, y, t in BUTTONS], 4.5, H - .8, H + 1); s.words('y', [(t, x, ROW_Z + 9.5) for x, t in JACKS], 3.5, L - .8, L + 1, (True, True))
    # ---- base, plain and with ears for screwing to a table: only a cover
    for name in ('Base', 'Base with ears'):
        b = Part(design, name); b.rects('z', [(0, 0, W, L)], 0, BASE, NEW, 'Plate', R)
        if name != 'Base':
            ears = [(-7, 30), (W + 7, L - 30)]; b.rects('z', [(-7, 22, 4, 38), (W - 4, L - 38, W + 7, L - 22)], 0, BASE, JOIN, 'Ear necks'); b.circles('z', ears, 16, 0, BASE, JOIN, 'Ears'); b.circles('z', ears, 4.6, -1, BASE + 1, CUT, 'Table screws')
        else: b.bevel(0, .8)
        g, e = WALL + .3, BLOCK + 1.5      # a rim that sits just inside the walls, between the corner blocks
        b.rects('z', [(e, g, W - e, g + 1.6), (e, L - g - 1.6, W - e, L - g), (g, e, g + 1.6, L - e), (W - g - 1.6, e, W - g, L - e)], BASE - .5, BASE + 2, JOIN, 'Rim')
        b.circles('z', CORNERS, 'ScrewHole', -1, BASE + 1, CUT, 'Screws'); b.circles('z', CORNERS, 6.4, -1, 1.7, CUT, 'Screw heads'); b.circles('z', FEET, 11, -1, .8, CUT, 'Rubber feet')
    # ---- clamp that holds the regulator board in its pocket, drawn beside the box (the same part as in the stick hub)
    c = Part(design, 'Regulator clamp'); c.rects('z', [(-30, 0, -22, 24)], 0, 2.4, NEW, 'Strap', 2); c.circles('z', [(-26, 4)], 'ScrewHole', -1, 3.4, CUT, 'Screw')
    return s

def run(context=None):
    doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType); design = adsk.fusion.Design.cast(app.activeProduct); design.designType = adsk.fusion.DesignTypes.ParametricDesignType
    shell = build(design)
    for o in design.rootComponent.occurrences:
        for b in o.component.bRepBodies: print(o.component.name, 'bodies', o.component.bRepBodies.count, [round((getattr(b.boundingBox.maxPoint, k) - getattr(b.boundingBox.minPoint, k)) * 10, 1) for k in 'xyz'], round(b.volume, 1), 'cm3', 'pieces', b.lumps.count)
    bad = [t.name for t in (design.timeline.item(i) for i in range(design.timeline.count)) if t.healthState != adsk.fusion.FeatureHealthStates.HealthyFeatureHealthState]; print('problems:', bad or 'none')
    return doc, design, shell
