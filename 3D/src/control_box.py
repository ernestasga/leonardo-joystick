"""Adaptive Controller box: Leonardo, three 6-pin sockets, two 3.5 mm jacks, USB.
Build:  uv run --no-project --python 3.12 --with cadquery python 3D/src/control_box.py
Writes STL for printing and STEP for Fusion. All sizes in millimetres."""
from pathlib import Path
import cadquery as cq
OUT = Path(__file__).resolve().parent.parent / 'outputs' / 'control_box'

WALL, FLOOR, LID, FIT = 2.4, 2.4, 3.0, 0.25
LENGTH, WIDTH, HEIGHT = 130.0, 86.0, 36.0          # outside, without the lid
SOCKET_W, SOCKET_H = 18.0, 13.5                    # 6-pin connector, as in the first main case
JACK = 6.3                                         # thread of a panel 3.5 mm jack (M6)
STAND = 5.0                                        # board height above the floor
HOLES = [(14.0, 2.5), (15.3, 50.7), (66.1, 7.6), (66.1, 35.5)]   # Leonardo mounting holes from its USB corner
USB_Y, BOARD_W = 38.1, 53.3
BOARD = (WALL + 1.0, (WIDTH - BOARD_W) / 2)        # the USB plug sticks out 1 mm towards the wall
SOCKETS = [(21.5, "PEDALS"), (43.0, "SPARE"), (64.5, "WHEEL")]   # 21.5 apart, clear of the corner posts
JACKS = [(79.0, "1 PPM"), (95.0, "2 CRSF")]       # along the front side
POST = [(6.4, 6.4), (6.4, WIDTH - 6.4), (LENGTH - 6.4, 6.4), (LENGTH - 6.4, WIDTH - 6.4)]

def text(face, words, size, point):
    """Letters cut 0.6 mm into a wall. face: which way the wall looks."""
    normal, right = {'x': ((1, 0, 0), (0, 1, 0)), '-x': ((-1, 0, 0), (0, -1, 0)), '-y': ((0, -1, 0), (1, 0, 0)), 'z': ((0, 0, 1), (1, 0, 0))}[face]
    plane = cq.Plane(origin=point, xDir=right, normal=normal)
    return cq.Workplane(plane).workplane(offset=-0.6).text(words, size, 1.2, kind='bold', combine=False)

body = cq.Workplane('XY').box(LENGTH, WIDTH, HEIGHT, centered=False).edges('|Z').fillet(6).faces('<Z').edges().chamfer(0.8)
body = body.cut(cq.Workplane('XY', origin=(WALL, WALL, FLOOR)).box(LENGTH - 2 * WALL, WIDTH - 2 * WALL, HEIGHT, centered=False).edges('|Z').fillet(3.6))
room = cq.Workplane('XY').box(LENGTH, WIDTH, HEIGHT, centered=False).edges('|Z').fillet(6)
posts = cq.Workplane('XY', origin=(0, 0, FLOOR - 0.5)).pushPoints(POST).circle(4.6).extrude(HEIGHT - FLOOR + 0.5).intersect(room)
stands = cq.Workplane('XY', origin=(BOARD[0], BOARD[1], FLOOR - 0.5)).pushPoints(HOLES).circle(3.0).extrude(STAND + 0.5)
ears = cq.Workplane('XY')
for x, y in ((LENGTH / 2, -4.0), (LENGTH / 2, WIDTH + 4.0)):   # screw it to a table or tray
    inward = 9 if y < 0 else -9
    ear = cq.Workplane('XY', origin=(x, y, 0)).circle(9).extrude(4).union(cq.Workplane('XY', origin=(x, y + inward / 2, 0)).rect(18, 9).extrude(4))
    ears = ears.add(ear.cut(cq.Workplane('XY', origin=(x, y, 0)).circle(2.3).extrude(4)))
keep = cq.Workplane('XY', origin=(WALL, WALL, FLOOR)).box(LENGTH - 2 * WALL, WIDTH - 2 * WALL, HEIGHT, centered=False)
for ear in ears.objects: body = body.union(cq.Workplane(obj=ear.val() if isinstance(ear, cq.Workplane) else ear).cut(keep))
body = body.union(posts).union(stands)
body = body.cut(cq.Workplane('XY', origin=(0, 0, HEIGHT - 12)).pushPoints(POST).circle(1.3).extrude(13))             # M3 screws cut their own thread
body = body.cut(cq.Workplane('XY', origin=(BOARD[0], BOARD[1], FLOOR + 0.6)).pushPoints(HOLES).circle(1.05).extrude(STAND + 1))   # M2.5
usb_z = FLOOR + STAND + 1.6 + 1.3
body = body.cut(cq.Workplane('XY', origin=(WALL / 2, BOARD[1] + USB_Y, usb_z)).box(WALL * 2, 12.5, 8.5))
SOCKET_Z = 17.0
for y, words in SOCKETS:
    body = body.cut(cq.Workplane('XY', origin=(LENGTH - WALL / 2, y, SOCKET_Z)).box(WALL * 2, SOCKET_W, SOCKET_H)).cut(text('x', words, 4.6, (LENGTH, y, 29.5)))
for x, words in JACKS:
    body = body.cut(cq.Workplane('XZ', origin=(x, WALL + 1, 17)).circle(JACK / 2).extrude(WALL + 3)).cut(text('-y', words, 4.2, (x, 0, 27)))
body = body.cut(text('-x', 'USB', 4.6, (0, BOARD[1] + USB_Y, 23)))

lid = cq.Workplane('XY').box(LENGTH, WIDTH, LID, centered=False).edges('|Z').fillet(6).faces('>Z').edges().chamfer(0.8)
rim = WALL + FIT
lip = cq.Workplane('XY', origin=(rim, rim, -2.5)).box(LENGTH - 2 * rim, WIDTH - 2 * rim, 3, centered=False).edges('|Z').fillet(3.4)
lip = lip.cut(cq.Workplane('XY', origin=(rim + 1.8, rim + 1.8, -3)).box(LENGTH - 2 * rim - 3.6, WIDTH - 2 * rim - 3.6, 4, centered=False))
lip = lip.cut(cq.Workplane('XY', origin=(0, 0, -3)).pushPoints(POST).circle(5.1).extrude(4)).cut(cq.Workplane('XY').box(LENGTH, WIDTH, 9, centered=False).translate((0, 0, 0.4)))
lid = lid.union(lip).cut(cq.Workplane('XY', origin=(0, 0, -1)).pushPoints(POST).circle(1.7).extrude(LID + 2))
lid = lid.cut(cq.Workplane('XY', origin=(0, 0, LID - 1.7)).pushPoints(POST).circle(3.1).extrude(3))
lid = lid.cut(text('z', 'ADAPTIVE', 13, (LENGTH / 2, WIDTH / 2 + 9, LID))).cut(text('z', 'CONTROLLER', 9.6, (LENGTH / 2, WIDTH / 2 - 9, LID)))

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name, part in (('Box', body), ('Lid', lid)):
        shape = part.val(); assert shape.isValid() and len(part.solids().vals()) == 1, (name, len(part.solids().vals()))
        box = shape.BoundingBox(); print(name, [round(v, 1) for v in (box.xlen, box.ylen, box.zlen)], f'{shape.Volume() / 1000:.0f} cm3')
        printed = part if name == 'Box' else part.rotate((0, 0, 0), (1, 0, 0), 180)   # the lid prints upside down
        cq.exporters.export(printed, str(OUT / f'{name}.stl'), tolerance=0.05, angularTolerance=0.2)
    both = cq.Assembly(name='Adaptive Controller').add(body, name='Box', color=cq.Color(.13, .15, .17)).add(lid, name='Lid', loc=cq.Location((0, 0, HEIGHT)), color=cq.Color(.2, .8, .6))
    both.export(str(OUT / 'Adaptive Controller.step'))
