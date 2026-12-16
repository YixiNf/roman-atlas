"""Click targets left between the political and administrative sheets.

Geographical names describe a location, never an administrative boundary.
Only the difference of the two dated maps determines the highlighted area.
"""
import shapely as geo
from shapely import ops

import align


# Conservative location hints for large, otherwise unnamed areas. These
# windows are read at one interior point, never used as clipping polygons.
REGIONS = [
    ('不列颠', -8, 49.9, 2, 60), ('伊比利亚半岛', -10, 35.95, 3.2, 43.7),
    ('撒丁岛', 8.05, 38.8, 10, 41.32), ('科西嘉岛', 8.45, 41.32, 9.8, 43.12),
    ('西西里岛', 12.35, 36.55, 15.6, 38.29), ('意大利半岛', 10, 38.3, 17.95, 44.4),
    ('阿尔卑斯山一带', 5.85, 44.45, 15.8, 47.95), ('高卢', -5.2, 42.9, 6.1, 50.4),
    ('莱茵河流域', 5.3, 48, 9.1, 52), ('多瑙河中游', 12.1, 46.2, 21.6, 49.3),
    ('多瑙河下游', 21, 43, 29.9, 46), ('达契亚一带', 20, 46, 27, 48.8),
    ('黑海北岸', 30, 44, 38, 47), ('克里特岛', 23.3, 34.73, 26.5, 35.85),
    ('塞浦路斯岛', 32.1, 34.35, 34.7, 35.7), ('希腊', 19.7, 36, 24.1, 39.4),
    ('色雷斯', 24.55, 40.65, 28.94, 42.8), ('爱琴海一带', 24.1, 36, 26.7, 40.64),
    ('巴尔干半岛', 18.1, 39.4, 28.9, 45.9), ('亚得里亚海东岸', 14.8, 42.5, 18.1, 45.8),
    ('高加索一带', 39, 40.9, 50, 44.8), ('亚美尼亚高地', 38.6, 38, 46.8, 40.9),
    ('小亚细亚', 26.7, 35.8, 38.6, 42.3), ('两河上游', 38.6, 35.2, 44.1, 38),
    ('两河下游', 42, 30.4, 49.5, 35.2), ('叙利亚一带', 35.6, 33, 40.6, 35.82),
    ('巴勒斯坦一带', 34.38, 30.6, 35.85, 33), ('阿拉伯半岛', 35.88, 17, 42, 31.7),
    ('西奈半岛', 32.6, 28, 34.38, 31.3), ('埃及西部', 25, 21, 30.5, 31.7),
    ('埃及东部', 31.8, 22.1, 35.5, 28.7), ('埃及', 25, 21, 32.6, 31.7),
    ('昔兰尼加', 19.2, 25, 25, 33), ('北非', -10, 26, 19.2, 37.2),
]


def location(piece):
    if piece.area < 200:
        return ''
    anchor = ops.polylabel(piece, tolerance=8)
    lon, lat = align.PROJECTION(anchor.x, -anchor.y, inverse=True)
    return next((name for name, w, s, e, n in REGIONS if w <= lon <= e and s <= lat <= n), '')


class Remainders:
    def __init__(self, shapes):
        self.shapes = shapes
        self.tree = geo.STRtree(shapes)
        self.records = []
        self.cache = {}

    def include(self, piece, active, start, stop, owner):
        # The same small coastal difference can persist for hundreds of
        # years. Compute its neighbours once, then join consecutive spans.
        key = geo.to_wkb(geo.normalize(piece))
        if key not in self.cache:
            near = {}
            if piece.area < 400:
                for i in self.tree.query(piece, predicate='intersects'):
                    shape = self.shapes[i]
                    if piece.boundary.intersection(shape.boundary).length >= 1:
                        near[int(i)] = shape.buffer(4).covers(piece)
            spans = []
            self.records.append([align.outline([piece]), location(piece), list(map(round, piece.bounds)), spans])
            self.cache[key] = (near, spans)
        near, spans = self.cache[key]
        # Join only narrow, *touching* pieces with one unambiguous
        # neighbour. Never cross a strait or project a later province back.
        adjacent = near.keys() & active
        join = next(iter(adjacent)) if len(adjacent) == 1 else None
        if not near.get(join):
            join = None
        if spans and spans[-1][1:] == [start, owner, join]:
            spans[-1][1] = stop
        else:
            spans.append([start, stop, owner, join])
