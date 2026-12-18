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
from functools import lru_cache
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
from regions import Remainders
from seats import seat_position
from themes import themes

DATA = HERE.parent / 'data'
LAYERS = {14: 78, 15: 97, 16: 64}
SNAPSHOTS = DATA / 'darmc-provinces.gz'
SOURCES = {
    'early': 'https://assets.cambridge.org/97805218/00730/excerpt/9780521800730_excerpt.pdf#page=9',
    'republic': 'https://www.cambridge.org/core/books/cambridge-companion-to-the-roman-republic/power-and-process-under-the-republican-constitution/72F9A38F210BBF2B5FD9D7EF6AC59DBB',
    'punic': 'https://www.worldhistory.org/First_Punic_War/',
    'gaul': 'https://www.worldhistory.org/article/1734/battle-of-alesia/',
    'coast': 'https://helios-eie.ekt.gr/EIE/bitstream/10442/7452/2/A01.003.0.pdf#page=88',
    'rhodes': 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Dio_Chrysostom/Discourses/31%2A.html',
    'liberties': 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Tacitus/Annals/12B%2A.html#58',
    'asia': 'https://academic.oup.com/edited-volume/61673/chapter-abstract/548520898',
    'bithynia': 'https://www.lgpn.ox.ac.uk/online/downloads/volvaintro2.pdf#page=2',
    'chersonese': 'https://orca.cardiff.ac.uk/id/eprint/47428/1/2013paunovephd.pdf#page=243',
    'byzantion': 'https://www.academia.edu/13846286/Roman_Thrace_A_Companion_to_Ancient_Thrace',
    'cyrene': 'https://www.cambridge.org/core/books/abs/cambridge-ancient-history/cyrene/900EA1A915908B2B32D068BFCDD7B6F8',
    'palmyra': 'https://www.getty.edu/research/exhibitions_events/exhibitions/palmyra/essay.html',
    'edessa': 'https://www.iranicaonline.org/articles/abgar-dynasty-of-edessa-2nd-century-bc-to-3rd-century-ad/',
    'trans': 'https://www.iranicaonline.org/articles/jovian/',
    'africa': 'https://www.cambridge.org/core/books/abs/cambridge-ancient-history/vandal-and-byzantine-africa/9F02D40C880F6A818097EF865FCAD72D',
    'sanction': 'https://www.uwyo.edu/lawlib/blume-justinian/_files/docs/AJCNovels2/Appendix%207%20copy%202.pdf#page=13',
    'heirs': 'https://mappingeasterneurope.princeton.edu/category/historical-overviews/byzantine-bulgarian-relations-1204-1261/',
    'wall': 'https://www.antoninewall.org/',
    'achaia': 'https://assets.cambridge.org/97805214/83131/excerpt/9780521483131_excerpt.pdf#page=3',
    'cyprus': 'https://www.academia.edu/9657963/Coinage_Production_and_Monetary_Circulation_in_Roman_Cyprus',
    'noricum': 'https://mospace.umsystem.edu/server/api/core/bitstreams/e40fb556-14fd-4e07-b814-1ff21872849c/content#page=33',
    'capital': 'https://www.cambridge.org/core/books/abs/cambridge-companion-to-the-byzantine-church/emergence-of-the-byzantine-church/51C9B1C285E370836431C4BD8E20B010',
    'rhine': 'https://www.lwl.org/fremde-impulse-download/start/LWL/Kultur/fremde-impulse/die_baudenkmale/Impuls-Roemerlager/Roemerlager-Haltern.html',
    'raetia': 'https://www.cambridge.org/core/books/abs/cambridge-ancient-history/raetia/F7696F2C09B41497FB5E07B8CEB66B08',
    'marmarica': 'https://academic.oup.com/edited-volume/61673/chapter-abstract/549652683',
    'crete': 'https://ca.heraklionmuseum.gr/ca/pawtucket/index.php/Detail/objects/925',
    'thessaly': 'https://www.ime.gr/chronos/10/en/p/pb4/pb4b3.html',
    'thessaly_late': 'https://ejournals.epublishing.ekt.gr/index.php/bz/article/viewFile/22416/19708.pdf#page=22',
    'cilicia': 'https://deepblue.lib.umich.edu/bitstream/2027.42/166153/1/caharvey_1.pdf#page=59',
    'arsacid': 'https://www.iranicaonline.org/articles/arsacids-vii/',
    'ctesiphon': 'https://www.iranicaonline.org/articles/ctesiphon/',
    'numidia': 'https://ora.ox.ac.uk/objects/uuid%3A16c6f24d-74ad-41f8-8015-c5e9e968ccbc/files/mfa37ff923aba9e5df5dfb4f274a6f787#page=143',
    'greece': 'https://ojs.lib.uom.gr/index.php/BalkanStudies/article/download/828/836/0#page=4',
    'salonica': 'https://www.iae.org.tr/images/pdf/Etkinlikler/sempozyum/Alexandra-Wassiliou-Seibt.pdf#page=1',
    'sardinia': 'https://www.academia.edu/45582528/ERMINIO_FONZO_and_HILARY_A_HAAKENSON_eds_Mediterranean_Mosaic_History_and_Art_2019',
    'cherson': 'https://whc.unesco.org/uploads/nominations/1411.pdf#page=37',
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
    'mystras': 'https://castleroute.culture.gov.gr/en/mistras/',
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
    # The simplified lines cross the cities on the wrong side of the
    # Tiber and Rhône. Transfer the pocket to BOTH sides of each join.
    def move(first, second, *ring):
        piece = masks[first] & clean(Polygon([align.point(*pt) for pt in ring]))
        masks[first] -= piece
        masks[second] |= piece
    for src, dst in [(202, 188), (60, 35)]:
        move(src, dst, (12.19, 41.72), (12.25, 41.79), (12.39, 41.81),
             (12.44, 41.94), (12.54, 41.96), (12.68, 41.84), (12.53, 41.68))
    move(217, 230, (4.63, 45.88), (4.79, 45.65), (4.89, 45.68),
         (4.97, 45.84), (4.89, 45.97))
    # A short headland on the European bank is missing in every sheet.
    byzantion = clean(Polygon([align.point(*p) for p in [
        (28.85, 41.04), (28.91, 40.94), (29.0, 40.979), (29.01, 41.04),
        (29.09, 41.18), (28.94, 41.19)]]))
    for k in (197, 52, 146):
        masks[k] |= byzantion
    # The harbour of Tarentum and the cape of Thapsus are cut off on
    # the provincial sheet. The dated political coast is still the limit.
    for ids, ring in [
        ((189, 39), [(17.1, 40.51), (17.28, 40.36), (17.41, 40.43), (17.23, 40.57)]),
        ((172, 7), [(10.91, 35.71), (11.08, 35.69), (11.08, 35.55), (10.92, 35.54)]),
    ]:
        cape = clean(Polygon([align.point(*p) for p in ring]))
        for k in ids:
            masks[k] |= cape
    return masks


def outlines(roman=True):
    calendar = json.loads(gzip.decompress((DATA / 'timeline.gz').read_bytes()))
    for start, stop, *row in calendar['rows']:
        name = align.raw[row[0]][2] if len(row) == 1 else row[0]
        if (name in align.ROMAN) != roman:
            continue
        path = align.raw[row[0]][4] if len(row) == 1 else row[2]
        land = align.geometry(path)
        geo.prepare(land)
        yield stamp(start), stamp(stop), name, land


@lru_cache(maxsize=1)
def neighbouring_territories():
    return list(outlines(roman=False))


@lru_cache(maxsize=None)
def foreign_control(site):
    return [(a, b) for a, b, _, shape in neighbouring_territories() if shape.covers(site)]


def seat_terms(site, land, visible, left, right):
    """Allow a displaced shoreline, never an occupied administrative seat."""
    if site is None or not geo.dwithin(visible, site, 9):
        yield left, right, site is None
        return
    if land.covers(site):
        yield left, right, True
        return
    # The other side of a frontier can move without changing Rome's
    # outline. Split only the affected seat, preserving the province.
    cursor = left
    for a, b in sorted(foreign_control(site)):
        if b <= cursor or a >= right:
            continue
        if cursor < a:
            yield cursor, a, True
        yield max(cursor, a), min(right, b), False
        cursor = min(right, b)
    if cursor < right:
        yield cursor, right, True


def label_angle(body):
    # Follow the long axis of the land still held on this date. Avoid
    # unstable rotations in round districts and near-vertical Chinese.
    corners = np.asarray(body.minimum_rotated_rectangle.exterior.coords)
    sides = np.diff(corners[:3], axis=0)
    lengths = np.linalg.norm(sides, axis=1)
    if max(lengths) < 1.45 * min(lengths):
        return 0
    dx, dy = sides[lengths.argmax()]
    angle = (round(np.degrees(np.arctan2(dy, dx))) + 90) % 180 - 90
    return max(-30, min(angle, 30)) if 9 <= abs(angle) <= 64 else 0


def describe(g, held):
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
    return [round(g.area), list(map(round, body.bounds)), anchors, held, label_angle(body)]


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
        self.capital = self.polygon((28.77, 40.91), (28.82, 41.11), (28.97, 41.2),
                                    (29.10, 41.19), (29.02, 41.05), (28.97, 40.94))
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

    def fitted(self, area, start, stop, court):
        # Rounding two drawings of a river to the kilometre grid can
        # introduce a thin overlap. Keep the first outline at such joins
        # and cut its neighbour against that exact line. Do not use this
        # to settle conflicting historical extents or different periods.
        area = align.area(area)
        neighbours = {u['path'] for u in self.units if any(
            a < stop and start < b and k in court for a, b, k, _ in u['spans'])}
        for i in sorted(neighbours):
            previous = self.shapes[i]
            if not area.intersects(previous):
                continue
            overlap = area & previous
            if 0 < overlap.area < 50 and overlap.buffer(-1).is_empty:
                area = align.area(area - previous)
        return area

    def add(self, start, stop, name, kind, native, area, source, *, seat='',
            parent='', short='', court='rwen', minimum=0, required=True, note=''):
        a, b = stamp(start), stamp(stop)
        if not a < b or source not in SOURCES or not name or not kind:
            raise ValueError((name, start, stop, source))
        if isinstance(area, (tuple, list)):
            area = self.area(*area)
        if not area.is_valid or area.is_empty:
            raise ValueError(f'Invalid area for {name}')
        # Snap a single time. The fill, hit test and inner stroke all use
        # these same vertices, including the endpoints of three-way joins.
        area = self.fitted(area, a, b, court)
        if area.is_empty:
            raise ValueError(f'Overlapping district: {name}')
        path = align.outline(geo.get_parts(area))
        if path not in self.cache:
            self.cache[path] = len(self.paths)
            self.paths.append(path)
            self.shapes.append(area)
        index = self.cache[path]
        spans = []
        site = seat_position(seat, name) if seat else None
        if site is not None and not geo.dwithin(area, site, 9):
            raise ValueError(f'Seat outside district: {seat} / {name}')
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
            # A province can survive the loss of its seat. Even a change
            # smaller than the label-reuse threshold must update the index.
            for first, last, held in seat_terms(site, land, visible, left, right):
                if spans and spans[-1][1] == first and spans[-1][2] == owner:
                    previous = self.frames[spans[-1][3]]
                    if (held == previous[3] and abs(previous[0] / visible.area - 1) < .085
                            and all(visible.covers(Point(p)) for p in previous[2])):
                        spans[-1][1] = last
                        continue
                frame = describe(visible, held)
                if not frame:
                    continue
                spans.append([first, last, owner, len(self.frames)])
                self.frames.append(frame)
        if not spans:
            if required:
                raise ValueError(f'No Roman land for {name} at {start}–{stop}')
            return
        spans.sort()
        if any(prior[1] > following[0] for prior, following in zip(spans, spans[1:])):
            raise ValueError(f'Conflicting rulers for {name}')
        unit = dict(name=name, kind=kind, native=native, source=source, seat=seat,
                    parent=parent, short=short, path=index, spans=spans)
        if note:
            unit['note'] = note
        self.units.append(unit)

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
        # Close a documented district when the frontier extends beyond
        # it. Retain the rest for selection, without drawing extra borders.
        paths, entries, cache, path_ids = [], [], {}, {}
        remainder = Remainders(self.shapes)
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
                if ids not in cache:
                    cache[ids] = geo.union_all([self.shapes[i] for i in ids], grid_size=1)
                known = cache[ids]
                vacant = geo.difference(land, known, grid_size=1)
                active = set(ids)
                for p in geo.get_parts(vacant):
                    if p.geom_type != 'Polygon' or p.is_empty:
                        continue
                    remainder.include(p, active, left, right, owner)
                    if not ids or p.area < 1400 or p.buffer(-9).is_empty:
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
        return [paths, entries], remainder.records

    def save(self):
        digest = hashlib.sha256()
        for name in ('administration/atlas.py', 'administration/ancient.py', 'administration/late.py',
                     'administration/themes.py', 'administration/regions.py', 'administration/seats.py',
                     'data/darmc-provinces.gz', 'data/timeline.gz', 'data/cities.json'):
            digest.update((HERE.parent / name).read_bytes())
        fringes, remainders = self.fringes()
        result = dict(base=digest.hexdigest(), sources=SOURCES, units=self.units,
                      dates={key: stamp(key) for key in align.dates},
                      paths=self.paths, frames=self.frames, edges=self.edges(),
                      fringes=fringes, remainders=remainders)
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
