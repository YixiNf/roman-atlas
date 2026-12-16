"""Compile the optional administration layer in projected kilometres.

The dated political outlines come from align.py. A district never supplies
land to that layer. Its anchors must lie in the intersection, and the browser
clips the decorative strokes to that same polity, even during a story.
"""
import argparse
import gzip
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import shapely as geo
from shapely import ops
from shapely.geometry import Point, Polygon, shape

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import align
from ancient import ancient
from late import late
from themes import themes

DATA = HERE.parent / 'data'
LAYERS = {14: 78, 15: 97, 16: 64}
SNAPSHOTS = DATA / 'darmc-provinces.gz'
SOURCES = {
    'early': 'https://assets.cambridge.org/97805218/00730/excerpt/9780521800730_excerpt.pdf#page=9',
    'rome': 'https://darmc.harvard.edu/map-sources',
    'illyricum': 'https://www.cambridge.org/core/books/abs/illyricum-in-roman-politics-229-bcad-68/construction-of-illyricum-caesar-in-illyricum-and-the-civil-wars-5944-bc/8C06B68D9FE789689625316A7B7A4E5B',
    'moesia': 'https://academic.oup.com/edited-volume/61673/chapter-abstract/549656284',
    'nisibis': 'https://www.iranicaonline.org/articles/nisibis/',
    'galatia': 'https://u.osu.edu/herodotos/%CE%B3%CE%B1%CE%BB%CE%AC%CF%84%CE%B1%CE%B9/',
    'lycia': 'https://akmedmedia.ku.edu.tr/Adalya/Adalya_2007/8._Julian_Bennett.pdf#page=8',
    'cappadocia': 'https://classics.mit.edu/Tacitus/annals.2.ii.html',
    'thrace': 'https://www.cambridge.org/core/journals/britannia/article/roman-grand-strategy-in-action-claudius-and-the-annexation-of-britain-and-thrace/95C5095ABF1FC16AE92BA32D1CFD0D36',
    'mauretania': 'https://archiv.ub.uni-heidelberg.de/volltextserver/25737/1/Urbanisation%20in%20the%20time%20of%20Claudius%20in%20the%20western%20provinces%20of%20teh%20Empire.pdf#page=173',
    'reform': 'https://www.cambridge.org/core/books/abs/cambridge-ancient-history/changes-in-roman-provincial-organization-ad-193337/98628CEDA47C0E8D3991A2ED9B5513C8',
    'trajan': 'https://www.iranicaonline.org/articles/trajan/',
    'tetrarchy': 'https://darmc.harvard.edu/map-sources',
    'dioceses': 'https://sourcebooks.web.fordham.edu/source/notitiadignitatum.asp',
    'east': 'https://assets.cambridge.org/97810092/96946/frontmatter/9781009296946_frontmatter.pdf#page=19',
    'novel31': 'https://www.uwyo.edu/lawlib/blume-justinian/ajc-edition-2/novels/1-40/Novel%2031_Replacement.pdf',
    'armenia': 'https://www.cambridge.org/core/journals/traditio/article/abs/caucasia-and-byzantium/7585A2690D0B779B4C21780FCCAB2858',
    'exarch': 'https://assets.cambridge.org/052181/7463/excerpt/0521817463_excerpt.htm',
    'first': 'https://commons.wikimedia.org/wiki/File:Asia_Minor_ca_780_AD.svg',
    'middle': 'https://commons.wikimedia.org/wiki/File:Byzantine_Empire_Themata-950-en.svg',
    'basil': 'https://commons.wikimedia.org/wiki/File:Byzantine_Empire_Themes_1025-en.svg',
    'taron': 'https://www.zrvi-visanu.rs/onlinearchive/zrvi/ZRVI_61.pdf#page=59',
    'melitene': 'https://armnumres.org/index.php/items/show/1295',
    'italy': 'https://www.cambridge.org/core/books/abs/byzantium-venice-and-the-medieval-adriatic/byzantine-apulia/06E0E546BA03BB72C721CCCB774E1ABD',
    'later': 'https://en.wikipedia.org/wiki/Theme_(Byzantine_district)#Later_themes,_12th–13th_centuries',
    'komnenian': 'https://knowledge.uchicago.edu/record/12940/files/Brian%20Salas%20-%20Dissertation.pdf#page=144',
    'nicaea': 'https://www.academia.edu/19412235/The_Provincial_Aristocracy_in_Byzantine_Asia_Minor_1081_1261_',
    'pelagonia': 'https://cristoraul.org/ENGLISH/readinghall/THIRDMILLENNIUMLIBRARY/MEDIEVAL-HISTORY/PDF/1204-1571_The-Papacy-and-the-Levant_v1.pdf#page=87',
    'morea': 'https://www.ime.gr/chronos/projects/fragokratia/en/webpages/ach_gen.html',
}


def stamp(value):
    y, beat = align.date(value)
    return y * 100 + beat


def projected(coords):
    x, y = align.PROJECTION(coords[:, 0], coords[:, 1])
    return np.column_stack((x, -y))


def clean(g):
    return geo.set_precision(g, .1)


def read_darmc(folder=None):
    # Harvard MAPS/DARMC, Matthew Polk, after Barrington Atlas (2000).
    # Three independent snapshots, CC BY-NC-SA 4.0. Source identifiers
    # are disjoint across the three layers. Keep them for provenance.
    if folder:
        sheets = {str(n): json.loads((folder / f'dar{n}.geojson').read_text()) for n in LAYERS}
    else:
        sheets = json.loads(gzip.decompress(SNAPSHOTS.read_bytes()))['layers']
    masks = {}
    for layer, total in LAYERS.items():
        source = sheets[str(layer)]
        if len(source['features']) != total:
            raise ValueError(f'Incomplete DARMC layer {layer}')
        for f in source['features']:
            key = f['properties']['OBJECTID']
            if key in masks:
                raise ValueError(f'Ambiguous DARMC object {key}')
            masks[key] = clean(geo.transform(shape(f['geometry']), projected))
    if folder:
        archive = dict(credit='Matthew Polk, Harvard MAPS/DARMC, after R. J. A. Talbert (ed.), '
                              'Barrington Atlas of the Greek and Roman World (2000)',
                       source='https://services1.arcgis.com/qN3V93cYGMKQCOxL/ArcGIS/rest/services/DARMC_Roman_World/FeatureServer',
                       license='https://creativecommons.org/licenses/by-nc-sa/4.0/',
                       layers=sheets)
        encoded = json.dumps(archive, separators=(',', ':')).encode()
        SNAPSHOTS.write_bytes(gzip.compress(encoded, compresslevel=9, mtime=0))
    # Noricum was digitised independently. Bring its misregistered joins
    # (up to about half a kilometre) onto the adjacent Alpine boundaries.
    adjacent = geo.union_all([masks[k] for k in (219, 220, 224, 227)])
    masks[225] = clean(geo.snap(masks[225], adjacent, .85) - adjacent)
    return masks


def outlines():
    calendar = json.loads(gzip.decompress((DATA / 'timeline.gz').read_bytes()))
    for start, stop, *row in calendar['rows']:
        name = align.raw[row[0]][2] if len(row) == 1 else row[0]
        if name not in ('r', 'w', 'e', 'n') or stamp(stop) <= -24100:
            continue
        path = align.raw[row[0]][4] if len(row) == 1 else row[2]
        land = align.geometry(path)
        geo.prepare(land)
        yield stamp(start), stamp(stop), name, land


def describe(g):
    # Each fallback belongs to the same unit. Never borrow a position from
    # another province simply to fit a long name into the current viewport.
    parts = sorted((p for p in geo.get_parts(g) if p.geom_type == 'Polygon' and p.area >= 2),
                   key=lambda p: -p.area)
    if not parts:
        return None
    body = parts[0]
    anchors = []
    for p in parts[:3]:
        if p.area < body.area * .12:
            break
        for pt in (ops.polylabel(p, tolerance=6), p.centroid, p.representative_point()):
            xy = [round(pt.x), round(pt.y)]
            if p.covers(Point(xy)) and all(Point(xy).distance(Point(q)) > 9 for q in anchors):
                anchors.append(xy)
    if not anchors:
        return None
    return [round(g.area), list(map(round, body.bounds)), anchors]


def line_path(g):
    merged = geo.line_merge(g)
    pieces = []
    for part in geo.get_parts(merged):
        if part.length < 1:
            continue
        pts = part.coords
        pieces.append('M' + ' '.join('%d,%d' % (round(x), round(y)) for x, y in pts))
    return ''.join(pieces)


class Atlas:
    def __init__(self, masks):
        self.masks = masks
        self.periods = list(outlines())
        self.frames, self.paths, self.units, self.shapes = [], [], [], []
        self.cache = {}

    def area(self, *ids):
        return clean(geo.union_all([self.masks[i] for i in ids]))

    def polygon(self, *points):
        return clean(Polygon([align.point(*p) for p in points]))

    def upper_mesopotamia(self):
        # This snapshot has a much narrower eastern edge than the
        # Severan and pre-363 frontier. Include Nisibis on the Roman side.
        upper = self.polygon((40.13, 36.61), (40.45, 36.41), (41.12, 36.55),
                             (41.88, 36.46), (41.73, 37.05), (41.18, 37.33),
                             (40.91, 37.65), (40.52, 37.58))
        return self.area(45) | upper

    def add(self, start, stop, name, kind, native, area, source, *, seat='',
            parent='', short='', court='rwen', minimum=0, required=True):
        a, b = stamp(start), stamp(stop)
        if not a < b or source not in SOURCES or not name or not kind:
            raise ValueError((name, start, stop, source))
        if isinstance(area, (tuple, list)):
            area = self.area(*area)
        if not area.is_valid or area.is_empty:
            raise ValueError(f'Invalid area for {name}')
        # Snap a single time. The fill, hit test and inner stroke all use
        # these same vertices, including the endpoints of three-way joins.
        area = align.area(area)
        path = align.outline(geo.get_parts(area))
        if path not in self.cache:
            self.cache[path] = len(self.paths)
            self.paths.append(path)
            self.shapes.append(area)
        index = self.cache[path]
        spans = []
        xmin, ymin, xmax, ymax = area.bounds
        for begin, end, owner, land in self.periods:
            left, right = max(a, begin), min(b, end)
            if left >= right or owner not in court or not geo.intersects(land, area):
                continue
            nearby = geo.clip_by_rect(land, xmin - 2, ymin - 2, xmax + 2, ymax + 2)
            if not nearby.is_valid:
                # A rectangle tangent to an island may leave a self-touching
                # ring. Intersect with the original land rather than losing
                # a whole MultiPolygon while repairing that shortcut.
                nearby = land
            visible = align.area(geo.intersection(nearby, area, grid_size=1))
            # Suppress slivers due to differences in coastline or frontier
            # digitisation. A recaptured city needs an explicit small mask.
            if visible.area < (minimum or min(6200, area.area * .145)):
                continue
            if spans and spans[-1][1] == left and spans[-1][2] == owner:
                previous = self.frames[spans[-1][3]]
                if abs(previous[0] / visible.area - 1) < .085 and all(visible.covers(Point(p)) for p in previous[2]):
                    spans[-1][1] = right
                    continue
            frame = describe(visible)
            if not frame:
                continue
            spans.append([left, right, owner, len(self.frames)])
            self.frames.append(frame)
        if not spans:
            if required:
                raise ValueError(f'No Roman land for {name} at {start}–{stop}')
            return
        spans.sort()
        if any(prior[1] > following[0] for prior, following in zip(spans, spans[1:])):
            raise ValueError(f'Conflicting rulers for {name}')
        self.units.append(dict(name=name, kind=kind, native=native, source=source, seat=seat,
                               parent=parent, short=short, path=index, spans=spans))

    def edges(self):
        # Only boundaries between contemporary units, never a second copy
        # of the shore or an obsolete imperial frontier.
        pairs = set()
        for i, u in enumerate(self.units):
            for v in self.units[:i]:
                a, b = sorted([u['path'], v['path']])
                if a == b or (a, b) in pairs:
                    continue
                if any(x[2] == y[2] and max(x[0], y[0]) < min(x[1], y[1])
                       for x in u['spans'] for y in v['spans']):
                    pairs.add((a, b))
        result = []
        for a, b in sorted(pairs):
            first, second = self.shapes[a], self.shapes[b]
            if not first.intersects(second):
                continue
            shared = first.boundary.intersection(second.boundary)
            path = line_path(shared)
            if path:
                result.append([a, b, path])
        return result

    def fringes(self):
        # If the political outline reaches well beyond the documented
        # provincial perimeter, close the known districts there. Leave the
        # remainder unassigned. Narrow differences along a coast are ignored.
        paths, entries, cache, path_ids = [], [], {}, {}
        for begin, end, owner, land in self.periods:
            changes = {begin, end}
            areas = []
            for u in self.units:
                for a, b, name, _ in u['spans']:
                    if name == owner and begin < b and end > a:
                        areas.append((a, b, u['path']))
                        changes.update((max(a, begin), min(b, end)))
            steps = sorted(changes)
            for left, right in zip(steps, steps[1:]):
                ids = tuple(sorted(i for a, b, i in areas if a <= left < b))
                if not ids:
                    continue
                if ids not in cache:
                    cache[ids] = geo.union_all([self.shapes[i] for i in ids], grid_size=1)
                known = cache[ids]
                vacant = geo.difference(land, known, grid_size=1)
                for p in geo.get_parts(vacant):
                    if p.area < 1400 or p.buffer(-9).is_empty:
                        continue
                    lines = geo.intersection(p.boundary, known.boundary, grid_size=1)
                    for piece in geo.get_parts(geo.line_merge(lines)):
                        if piece.length < 15:
                            continue
                        path = line_path(piece)
                        if not path:
                            continue
                        if path not in path_ids:
                            path_ids[path] = len(paths)
                            paths.append(path)
                        entries.append([left, right, owner, path_ids[path]])
        return [paths, entries]

    def save(self):
        digest = hashlib.sha256()
        for name in ('administration/atlas.py', 'administration/ancient.py', 'administration/late.py',
                     'administration/themes.py', 'data/darmc-provinces.gz', 'data/timeline.gz'):
            digest.update((HERE.parent / name).read_bytes())
        result = dict(base=digest.hexdigest(), sources=SOURCES, units=self.units,
                      paths=self.paths, frames=self.frames, edges=self.edges(), fringes=self.fringes())
        encoded = json.dumps(result, ensure_ascii=False, separators=(',', ':')).encode()
        (DATA / 'administration.gz').write_bytes(gzip.compress(encoded, compresslevel=9, mtime=0))
        print(len(self.units), 'dated units,', len(self.paths), 'outlines,', len(result['edges']),
              'interior borders,', len(self.frames), 'label frames,', len(encoded), 'bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--import-darmc', type=Path, help='replace the three archived GeoJSON layers from a folder')
    args = parser.parse_args()
    atlas = Atlas(read_darmc(args.import_darmc))
    ancient(atlas)
    late(atlas)
    themes(atlas)
    atlas.save()
