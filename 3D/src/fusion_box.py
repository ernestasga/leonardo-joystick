"""Adaptive Controller box, built as an editable Fusion design. Run inside Fusion (Utilities, Add-Ins, Scripts).
Makes a new document and touches no other. Sizes in millimetres; hole sizes, wall and height are user parameters."""
import adsk.core, adsk.fusion, math
app = adsk.core.Application.get()
P3, VI = adsk.core.Point3D.create, adsk.core.ValueInput
NEW, JOIN, CUT = (adsk.fusion.FeatureOperations.NewBodyFeatureOperation, adsk.fusion.FeatureOperations.JoinFeatureOperation, adsk.fusion.FeatureOperations.CutFeatureOperation)

L, W, H, WALL, TOP, BASE, R = 92, 100, 38, 2.4, 3, 3, 10           # outside, walls, corner radius
BOARD, STAND = (19.35, 96.4), 4                                   # Leonardo: USB edge at the back
LEO = [(14, 2.5), (15.3, 50.7), (66.1, 7.6), (66.1, 35.5)]         # its holes, from the USB corner
LEO = [(BOARD[0] + v, BOARD[1] - u) for u, v in LEO]
POSTS = [(5.8, 5.8), (5.8, W - 5.8), (L - 5.8, 5.8), (L - 5.8, W - 5.8)]
HOLES = [(22, '1'), (46, '2'), (70, '3')]             # round holes at the back for the cables only; the connectors stay inside
JACKS = [(37, 'PPM'), (55, 'CRSF')]                               # 3.5 mm, at the front
SIDE_Z = 25.6                                                     # middle of the jacks
FEET = [(10, 17), (L - 10, 17), (10, W - 17), (L - 10, W - 17)]
PARAMS = [('Height', H, 'Outside height'), ('TopThick', TOP, 'Top'), ('BaseThick', BASE, 'Base'), ('JackHole', 7.6, '3.5 mm jack thread (the set came with a 7.5 mm drill)'),
          ('CableHole', 8, 'Each cable hole at the back'), ('ScrewPilot', 2.7, 'M3 screw straight into plastic'), ('ScrewHole', 3.4, 'M3 clearance'), ('BoardPilot', 2.1, 'M2.5 screw into plastic')]

class Part:
    def __init__(s, design, name):
        s.design = design; s.comp = design.rootComponent.occurrences.addNewComponent(adsk.core.Matrix3D.create()).component; s.comp.name = name
        s.occ = design.rootComponent.occurrences.item(design.rootComponent.occurrences.count - 1)
    def sketch(s, side, name):
        k = s.comp.sketches.add({'z': s.comp.xYConstructionPlane, 'y': s.comp.xZConstructionPlane, 'x': s.comp.yZConstructionPlane}[side]); k.name = name; return k
    def at(s, k, side, a, b):     # a, b: x,y on top; x,z in front; y,z on the side
        m = {'z': (a, b, 0), 'y': (a, 0, b), 'x': (0, a, b)}[side]; return k.modelToSketchSpace(P3(*(v / 10 for v in m)))
    def pull(s, side, what, start, end, op, name):
        """From start to end along the side's axis."""
        plane = {'z': s.comp.xYConstructionPlane, 'y': s.comp.xZConstructionPlane, 'x': s.comp.yZConstructionPlane}[side]
        n = plane.geometry.normal; sign = 1 if {'z': n.z, 'y': n.y, 'x': n.x}[side] > 0 else -1
        many = adsk.core.ObjectCollection.create(); [many.add(w) for w in what]
        i = s.comp.features.extrudeFeatures.createInput(many, op); i.startExtent = adsk.fusion.OffsetStartDefinition.create(VI.createByReal(sign * start / 10))
        go = adsk.fusion.ExtentDirections.PositiveExtentDirection if (end - start) * sign > 0 else adsk.fusion.ExtentDirections.NegativeExtentDirection
        i.setOneSideExtent(adsk.fusion.DistanceExtentDefinition.create(VI.createByReal(abs(end - start) / 10)), go)
        if op != NEW: i.participantBodies = [s.comp.bRepBodies.item(0)]
        f = s.comp.features.extrudeFeatures.add(i); f.name = name; return f
    def circles(s, side, points, size, start, end, op, name):
        k = s.sketch(side, name)
        for a, b in points:
            c = k.sketchCurves.sketchCircles.addByCenterRadius(s.at(k, side, a, b), (size if not isinstance(size, str) else s.design.userParameters.itemByName(size).value * 10) / 20)
            if isinstance(size, str): k.sketchDimensions.addDiameterDimension(c, P3(c.centerSketchPoint.geometry.x + 1, c.centerSketchPoint.geometry.y + 1, 0)).parameter.expression = size
        return s.pull(side, list(k.profiles), start, end, op, name)
    def rects(s, side, boxes, start, end, op, name, r=0):
        """boxes: left, bottom, right, top; r rounds the corners."""
        k = s.sketch(side, name); k.isComputeDeferred = True
        for x0, y0, x1, y1 in boxes:
            q = lambda a, b: s.at(k, side, a, b)
            if not r:
                c = [q(x0, y0), q(x1, y0), q(x1, y1), q(x0, y1)]; ls = k.sketchCurves.sketchLines; a = ls.addByTwoPoints(c[0], c[1]); first = a
                a = ls.addByTwoPoints(a.endSketchPoint, c[2]); a = ls.addByTwoPoints(a.endSketchPoint, c[3]); ls.addByTwoPoints(a.endSketchPoint, first.startSketchPoint); continue
            mid = r * (1 - math.sqrt(.5)); ls, arcs = k.sketchCurves.sketchLines, k.sketchCurves.sketchArcs
            bottom = ls.addByTwoPoints(q(x0 + r, y0), q(x1 - r, y0)); a = arcs.addByThreePoints(bottom.endSketchPoint, q(x1 - mid, y0 + mid), q(x1, y0 + r)); line_from = q(x1, y0 + r)
            for line_to, arc_mid, arc_end in (((x1, y1 - r), (x1 - mid, y1 - mid), (x1 - r, y1)), ((x0 + r, y1), (x0 + mid, y1 - mid), (x0, y1 - r))):
                near = s.end(a, line_from); line = ls.addByTwoPoints(near, q(*line_to)); a = arcs.addByThreePoints(line.endSketchPoint, q(*arc_mid), q(*arc_end)); line_from = q(*arc_end)
            line = ls.addByTwoPoints(s.end(a, line_from), q(x0, y0 + r)); arcs.addByThreePoints(line.endSketchPoint, q(x0 + mid, y0 + mid), bottom.startSketchPoint)
        k.isComputeDeferred = False
        return s.pull(side, list(k.profiles), start, end, op, name)
    def end(s, arc, p):
        a, b = arc.startSketchPoint, arc.endSketchPoint; return a if a.geometry.distanceTo(p) < b.geometry.distanceTo(p) else b
    def words(s, side, items, size, start, end, flip=(False, False)):
        """Letters cut into a face, each centred on its point."""
        k = s.sketch(side, 'Letters'); out = []
        for text, a, b in items:
            i = k.sketchTexts.createInput2(text, size / 10); c = s.at(k, side, a, b); w, h = len(text) * size * .12 + .4, size / 10
            if side == 'x':     # this side's sketch lies turned, so the letters follow a line instead
                d = -10 if start < 5 else 10; line = k.sketchCurves.sketchLines.addByTwoPoints(s.at(k, side, a - d, b - size * .36), s.at(k, side, a + d, b - size * .36)); line.isConstruction = True
                i.setAsAlongPath(line, True, adsk.core.HorizontalAlignments.CenterHorizontalAlignment, 0)
            else: i.setAsMultiLine(P3(c.x - w / 2, c.y - h, 0), P3(c.x + w / 2, c.y + h, 0), adsk.core.HorizontalAlignments.CenterHorizontalAlignment, adsk.core.VerticalAlignments.MiddleVerticalAlignment, 0)
            i.isHorizontalFlip, i.isVerticalFlip = flip; i.textStyle = adsk.fusion.TextStyles.TextStyleBold; out.append(k.sketchTexts.add(i))
        for n, t in enumerate(out): s.pull(side, [t], start, end, CUT, 'Letters ' + items[n][0])
    def bevel(s, z, size, round=False):
        """Bevels or rounds the outer edge of the flat face at height z."""
        faces = [f for f in s.comp.bRepBodies.item(0).faces if f.geometry.surfaceType == adsk.core.SurfaceTypes.PlaneSurfaceType and abs(f.boundingBox.minPoint.z - z / 10) < 1e-4 and abs(f.boundingBox.maxPoint.z - z / 10) < 1e-4]
        loop = next(l for l in max(faces, key=lambda f: f.area).loops if l.isOuter); many = adsk.core.ObjectCollection.create(); [many.add(e) for e in loop.edges]
        if round:
            i = s.comp.features.filletFeatures.createInput(); i.edgeSetInputs.addConstantRadiusEdgeSet(many, VI.createByReal(size / 10), False); s.comp.features.filletFeatures.add(i).name = 'Rounded top'; return
        i = s.comp.features.chamferFeatures.createInput2(); i.chamferEdgeSets.addEqualDistanceChamferEdgeSet(many, VI.createByReal(size / 10), False); s.comp.features.chamferFeatures.add(i).name = 'Soft edge'

def build(design):
    for name, value, note in PARAMS: design.userParameters.add(name, VI.createByString(f'{value} mm'), 'mm', note)
    # ---- shell: walls and top in one piece, printed upside down
    s = Part(design, 'Shell'); s.rects('z', [(0, 0, L, W)], BASE, H, NEW, 'Outside', R); s.bevel(H, 3, True)
    s.rects('z', [(WALL, WALL, L - WALL, W - WALL)], BASE, H - TOP, CUT, 'Inside', R - WALL)
    s.circles('z', POSTS, 7.8, BASE, H - TOP + .5, JOIN, 'Base screw posts'); s.circles('z', POSTS, 'ScrewPilot', BASE, BASE + 13, CUT, 'Base screw holes')
    s.circles('y', [(x, SIDE_Z) for x, _ in HOLES], 'CableHole', W - WALL - 1, W + 1, CUT, 'Cable holes')
    s.circles('y', [(x, SIDE_Z) for x, _ in JACKS], 'JackHole', -1, WALL + 1, CUT, 'Jacks')
    usb = (BOARD[0] + 38.1, BASE + STAND + 1.6 + 1.3); s.rects('y', [(usb[0] - 6.25, usb[1] - 4.25, usb[0] + 6.25, usb[1] + 4.25)], W - WALL - 1, W + 1, CUT, 'USB', 2)
    s.words('z', [('ADAPTIVE', L / 2, W / 2 + 6), ('CONTROLLER', L / 2, W / 2 - 6)], 7, H - .8, H + 1); s.words('z', [(t, x, W - 9) for x, t in HOLES], 6, H - .8, H + 1)
    s.words('y', [(t, x, 15) for x, t in JACKS], 4, -1, .8, (False, True)); s.words('y', [('USB', usb[0] - 14, usb[1])], 4, W - .8, W + 1, (True, True))
    # ---- base, plain and with ears for screwing to a table
    for name in ('Base', 'Base with ears'):
        b = Part(design, name); b.rects('z', [(0, 0, L, W)], 0, BASE, NEW, 'Plate', R)
        if name != 'Base':
            ears = [(15, -7), (15, W + 7)]; b.rects('z', [(7, -7, 23, 4), (7, W - 4, 23, W + 7)], 0, BASE, JOIN, 'Ear necks'); b.circles('z', ears, 16, 0, BASE, JOIN, 'Ears'); b.circles('z', ears, 4.6, -1, BASE + 1, CUT, 'Table screws')
        else: b.bevel(0, .8)
        g = WALL + .3; b.rects('z', [(30, g, 54, g + 1.6), (30, W - g - 1.6, 62, W - g), (g, 30, g + 1.6, 60), (L - g - 1.6, 30, L - g, 60)], BASE - .5, BASE + 2, JOIN, 'Locating ribs')
        b.circles('z', LEO, 6, BASE - .5, BASE + STAND, JOIN, 'Leonardo supports'); b.circles('z', LEO, 'BoardPilot', 1, BASE + STAND + 1, CUT, 'Leonardo screws')
        b.circles('z', POSTS, 'ScrewHole', -1, BASE + 1, CUT, 'Screws'); b.circles('z', POSTS, 6.4, -1, 1.7, CUT, 'Screw heads'); b.circles('z', FEET, 11, -1, .8, CUT, 'Rubber feet')
    return s

def run(context=None):
    doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType); design = adsk.fusion.Design.cast(app.activeProduct); design.designType = adsk.fusion.DesignTypes.ParametricDesignType
    shell = build(design)
    for o in design.rootComponent.occurrences:
        for b in o.component.bRepBodies: print(o.component.name, 'bodies', o.component.bRepBodies.count, [round((getattr(b.boundingBox.maxPoint, k) - getattr(b.boundingBox.minPoint, k)) * 10, 1) for k in 'xyz'], round(b.volume, 1), 'cm3')
    bad = [t.name for t in (design.timeline.item(i) for i in range(design.timeline.count)) if t.healthState != adsk.fusion.FeatureHealthStates.HealthyFeatureHealthState]; print('problems:', bad or 'none')
    return doc, design, shell
