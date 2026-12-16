"""Reconcile the dated atlas with the source polygons. Run offline, before npm run build.

Years denote the start of an interval. A track:ID boundary instead takes effect
on that published story event. The annual map is the last state of each year.
All edits use the same projected kilometres as prepare.py, positive y south.
"""
import gzip
import hashlib
import json
from collections import defaultdict
from functools import lru_cache
from pathlib import Path

import numpy as np
import shapely as geo
from pyproj import Proj
from shapely import ops
from shapely.geometry import MultiLineString, Point, Polygon

ROOT = Path(__file__).resolve().parent
DATA = ROOT / 'data'
PROJECTION = Proj('+proj=lcc +lat_1=31 +lat_2=49 +lat_0=40 +lon_0=18 +R=6371000 +units=km')
ROMAN = set('rwenti')
EMPTY = Polygon()


def point(lon, lat):
    x, y = PROJECTION(lon, lat)
    return Point(x, -y)


def area(g):
    # Overlay on the source's kilometre grid. Discard line-only contacts.
    g = geo.set_precision(g, 1)
    if g.geom_type in ('Polygon', 'MultiPolygon'):
        return g
    return geo.union_all([p for p in geo.get_parts(g) if p.geom_type == 'Polygon'])


@lru_cache(None)
def geometry(path):
    # Node the rounded rings first. Some small islands touch the mainland
    # after rounding, and a simple union of rings would fill inland holes.
    rings = [np.fromstring(s[1:].replace(',', ' '), sep=' ').reshape((-1, 2))
             for s in path.split('Z') if s.count(',') >= 3]
    return area(geo.build_area(geo.node(MultiLineString([np.vstack([r, r[0]]) for r in rings]))))


def part(shape, lon, lat, distance=35):
    """Pick the connected island, enclave or change containing a named site."""
    site = point(lon, lat)
    p = min(geo.get_parts(shape), key=site.distance)
    if site.distance(p) > distance:
        raise ValueError(('No source shape near', lon, lat, site.distance(p)))
    return p


def outline(polygons):
    pieces = []
    for p in polygons:
        for ring in [p.exterior, *p.interiors]:
            xy = [(round(x), round(y)) for x, y in ring.coords[:-1]]
            # A fixed starting point lets the JS packer share unchanged rings.
            i = min(range(len(xy)), key=xy.__getitem__)
            pieces.append('M' + ' '.join('%d,%d' % pair for pair in xy[i:] + xy[:i]) + 'Z')
    return ''.join(pieces)


def anchors(polygons, original):
    seats = []
    for p in polygons[:3]:
        if seats and p.area < polygons[0].area * .08:
            break
        for pt in (ops.polylabel(p, tolerance=12), p.representative_point()):
            seats.append([round(pt.x), round(pt.y)])
    # Keep the regional fallbacks on transcontinental empires.
    for xy in original:
        if xy not in seats and any(p.covers(Point(xy)) for p in polygons):
            seats.append(xy)
    return seats


raw = []
digest = hashlib.sha256()
digest.update(Path(__file__).read_bytes())
for filename in ('borders.gz', 'powers.gz'):
    data = gzip.decompress((DATA / filename).read_bytes())
    digest.update(data)
    raw.extend(json.loads(data))

# The source has at most one polygon collection per polity at a time.
# Only modified intervals need new paths. Other rows refer to the input.
original = defaultdict(dict)
for index, (first, last, name, *_) in enumerate(raw):
    original[name][(first, 0)] = index
    original[name][(last + 1, 0)] = None
timeline = {name: dict(changes) for name, changes in original.items()}

dates = {}
for story in json.loads((ROOT / 'situations/stories.json').read_text()):
    for i, event in enumerate(story['events']):
        public_id = story['ids'][i] if 'ids' in story else i + 1
        dates[f"{story['track']}:{public_id}"] = (event[0], i + 1)


def date(value):
    return dates[value] if isinstance(value, str) else (value, 0)


def state(table, at):
    return table.get(max((k for k in table if k <= at), default=None))


def shape(row):
    if row is None:
        return EMPTY
    return geometry(raw[row][4]) if isinstance(row, int) else row


def source(year, name='r'):
    return shape(state(original[name], date(year)))


def edit(name, start, stop, change):
    table = timeline.setdefault(name, {})
    a, b = date(start), date(stop)
    if a >= b:
        raise ValueError((name, start, stop))
    table.setdefault(a, state(table, a))
    table.setdefault(b, state(table, b))
    for k, old in table.items():
        if a <= k < b:
            new = change(old)
            table[k] = None if hasattr(new, 'is_empty') and new.is_empty else new


def set_period(name, start, stop, value):
    edit(name, start, stop, lambda old: value)


def shift(old, new, *names):
    # Move only the specified participants, never the rest of the world.
    a, b = sorted([old, new], key=date)
    for name in names:
        before = state(timeline[name], (date(old)[0], -1))
        after = state(timeline[name], date(old))
        set_period(name, a, b, before if a == old else after)


def assign(start, stop, land, owner, *others):
    """Change both sides of a local handover without changing remote fronts."""
    land = area(land)
    if land.is_empty:
        raise ValueError(('Empty handover', start, stop, owner))
    def subtract(old):
        if old is None or not shape(old).intersects(land):
            return old
        return area(shape(old) - land)

    def add(old):
        if old is not None and shape(old).covers(land):
            return old
        return area(shape(old) | land)

    for name in others:
        edit(name, start, stop, subtract)
    if owner:
        edit(owner, start, stop, add)


def compile_map():
    labels = {at: key for key, at in dates.items()}
    def stamp(at):
        return labels[at] if at[1] else at[0]
    rows = []
    for name, table in timeline.items():
        keys = sorted(table)
        for a, b in zip(keys, keys[1:]):
            item = table[a]
            if item is None:
                continue
            if isinstance(item, int):
                value = [item]
            else:
                polys = sorted((p for p in geo.get_parts(item) if p.area >= 3), key=lambda p: -p.area)
                if not polys:
                    continue
                value = [name, round(item.area), outline(polys)]
                if name not in ROMAN:
                    old = state(original[name], a)
                    value.append(anchors(polys, raw[old][5] if old is not None else []))
            if rows and rows[-1][1] == stamp(a) and rows[-1][2:] == value:
                rows[-1][1] = stamp(b)
            else:
                rows.append([stamp(a), stamp(b), *value])
    data = json.dumps(dict(base=digest.hexdigest(), rows=rows), separators=(',', ':')).encode()
    (DATA / 'timeline.gz').write_bytes(gzip.compress(data, compresslevel=9, mtime=0))
    print(len(rows), 'intervals,', sum(len(r) > 3 for r in rows), 'adjusted outlines')


def region(*vertices):
    # Select parts of a source outline by theatre. These masks alone are
    # never political boundaries, and must never colour the sea.
    return area(Polygon([point(*xy) for xy in vertices]))


def delta(year, name='r'):
    return area(source(year, name) - source(year - 1, name))


def union(*shapes):
    return area(geo.union_all(shapes))


def republic():
    greece = 'Greek City-States'
    punic = 'Carthage'
    # The small archaic outline straddles the Tiber. Separate Veii from
    # Rome until its fall, retaining the city side of the later Roman outline.
    tiber = region((11.8, 41.65), (12.35, 41.81), (12.47, 41.90), (12.5, 42.1),
                   (12.8, 42.1), (12.8, 41.65))
    town = source(-337) & tiber & source(-500).buffer(9)
    bank = source(-500) - tiber
    assign(-750, -337, town, 'r', 'Etruscans')
    assign(-750, -396, bank, 'Etruscans', 'r')
    assign(-396, -337, bank, 'r', 'Etruscans')
    shift(-337, -338, 'r', 'Etruscans')
    # The Samnite peace and the fall of Tarentum each differ by one year.
    shift(-291, -290, 'r')
    assign(-272, -271, delta(-271), 'r', greece)

    # Sicily. The Roman landing in Africa is a campaign, not annexation.
    # Keep the western Punic ports until the treaty, and Syracuse separate.
    sicily = part(source(-210), 14.1, 37.5)
    # The simplified outline of Calabria crosses the Strait of Messina.
    assign(-272, -264, sicily, None, 'r')
    messana = sicily & region((14.68, 38.32), (15.1, 37.76), (15.8, 37.79), (16, 38.5))
    assign(-264, -256, messana, 'r', 'Greek Colonies', punic)
    agrigentum = sicily & source(-256) & region((13, 37.1), (13.35, 37.56),
                                               (13.85, 37.47), (14.1, 36.8))
    assign('roma:3', -256, agrigentum, 'r', punic)
    landing = part(delta(-256), 10.5, 36.6)
    assign(-256, -247, landing, punic, 'r')
    panormus = delta(-247) & sicily
    ports = (source(-247, punic) & sicily) | (sicily & region(
        (12.1, 38.21), (12.7, 38.2), (12.65, 37.85), (12.52, 37.7), (12.08, 37.65)))
    assign('roma:7', -247, panormus, 'r', punic)
    assign(-264, 'roma:12', ports, punic, 'r', 'Greek Colonies', greece)
    assign('roma:12', -239, ports | (delta(-239) & sicily), 'r', punic)
    for x, y in [(9, 40), (9.1, 42.2)]:
        island = part(delta(-230), x, y)
        assign(-238, -230, island, 'r', punic)

    # Keep Syracuse and the southeast visibly independent up to the siege.
    syracuse = part(sicily - source(-239), 15.29, 37.07)
    assign(-264, -212, syracuse, 'Syracuse', greece, 'Greek Colonies', punic, 'r')

    # The Second Punic War. Capua's defection follows Cannae. Remove the
    # African ally blocks on both sides instead of treating them as provinces.
    saguntum = delta(-218, punic) & region((-.78, 39.36), (-.76, 39.91), (-.32, 39.98),
                                           (.33, 39.87), (.07, 39.41))
    assign(-219, -218, saguntum, punic, greece)
    shift(-216, 'carthage:7', 'r', punic)
    # Rome had a base at Tarraco by the first winter. The Po valley
    # allies switched sides after the Trebia. Central Italy stayed Roman.
    tarraco = delta(-216) & region((.8, 41.27), (1.06, 41.55), (1.84, 41.43),
                                  (1.74, 41.02), (1.03, 40.86))
    assign('carthage:4', 'carthage:7', tarraco, 'r', punic)
    central = part(delta(-212), 11.88, 43.46)
    north = part(delta(-216, punic), 9.62, 45.04) - central
    north &= region((6.5, 46.6), (13.3, 46.4), (13.48, 43.77), (10.86, 43.63),
                    (9.45, 44.02), (7.11, 44.14))
    assign('carthage:4', -212, north, punic, 'r')
    assign('carthage:7', -212, central, 'r', punic)
    assign(-212, -210, sicily, 'r', punic, greece)
    assign(-212, -208, part(delta(-212), -.27, 39.68), 'r', punic)
    capua = part(delta(-208), 14.22, 41.1)
    assign(-211, -208, capua, 'r', punic)
    tarentum = part(delta(-210), 17.25, 40.5)
    assign(-212, -209, tarentum, punic, 'r')
    assign(-203, -202, part(delta(-202), 17.12, 39.08), 'r', punic)
    assign(-209, -208, part(delta(-208), -.98, 37.6), 'r', punic)
    iberia = region((-10, 36), (-6, 35.6), (0, 36.4), (4, 39), (4, 44), (-10, 44))
    assign(-206, -203, delta(-203) & iberia, 'r', punic)
    assign(-206, -197, source(-208, punic) & iberia, 'r', punic)
    numidia = source(-197, 'Kingdom of Numidia')
    assign(-212, -202, numidia, None, 'r', punic)
    assign(-202, -197, numidia, 'Kingdom of Numidia', 'r', punic)
    assign(-202, -197, part(delta(-202), 9.8, 36.9), punic, 'r')
    # Roman control south of the Po was interrupted during the war.
    bononia = delta(-203) & region((9.45, 44.92), (11.55, 44.94), (12.35, 44.56),
                                  (12.23, 44.1), (11.08, 44.02))
    assign(-203, -191, bononia, None, 'r')

    # Pydna ends the monarchy. The four districts are not yet a province.
    shift(-164, -168, 'Antigonid Macedonia')
    macedonia = delta(-144) & source(-164, greece)
    # The Macedonian province precedes the sack of Corinth. Keep the
    # southern Greek cities out until the second settlement.
    north = macedonia & region((20.1, 42.5), (20.4, 40.36), (21.35, 40.02),
                               (22.65, 39.96), (24.32, 40.3), (24.8, 42.7))
    assign(-148, -146, north, 'r', greece)
    assign(-146, -144, macedonia, 'r', greece)
    assign(-146, -144, part(delta(-144), 10.1, 36.8), 'r', 'Kingdom of Numidia')
    # After the Rhodian withdrawal the towns of Caria were not yet a
    # Roman province. The new Asian administration follows Attalus's
    # bequest and the defeat of Aristonicus in 129 BCE.
    assign(-164, -129, part(delta(-164), 28.65, 37.15), None, 'r')
    province = part(delta(-126), 27.2, 39.1)
    assign(-129, -126, province - source(-129, greece), 'r')
    shift(-126, -129, 'Kingdom of Pergamon')
    # Nicaea, on the south side of the Bithynian frontier in the base
    # drawing, did not pass to Rome with Pergamon. Leave the separate
    # Pontic occupation intact and join Asia's actual frontier at the lake.
    nicaea = province & region((29.41, 40.65), (29.18, 40.24), (30.58, 40.04),
                               (30.75, 40.31), (29.95, 40.68))
    for a, b in [(-188, -87), (-77, -74)]:
        assign(a, b, nicaea, 'Kingdom of Bithynia', 'r', 'Kingdom of Pergamon')
    southern = part(delta(-110), 3.0, 43.18)
    assign(-120, -118, southern & region((3.8, 42.6), (4, 45), (9, 45), (9, 42)), 'r', greece)
    assign(-118, -110, southern, 'r', greece)
    # The -91 change also includes a distant strip along the Syrtes.
    # Keep the bequest to the territory of Cyrene east of that gulf.
    cyrene = delta(-91) & region((18.85, 29.54), (19, 33.4), (25.1, 33.4), (25, 29.54))
    assign(-96, -91, cyrene, 'r', 'Ptolemaic Kingdom')
    crete = part(delta(-66), 24.96, 35.06)
    assign(-67, -66, crete, 'r', greece)
    # Nicomedes' bequest, and Cyprus under the two administrations.
    # The royal and provincial sheets differ along the coast. Taking
    # just their intersection leaves a spurious kingdom after the bequest.
    bithynia = source(-74, 'Kingdom of Bithynia')
    assign(-74, -66, bithynia, 'r', 'Kingdom of Bithynia')
    cyprus = part(delta(-50), 33.4, 35.1)
    assign(-58, -50, cyprus, 'r', 'Ptolemaic Kingdom')
    assign(-64, -63, delta(-63) & source(-64, 'Seleucid Empire'), 'r')
    shift(-63, -64, 'Seleucid Empire')
    # Gaul: do not take the entire later outline (including Cyprus) at
    # Gergovia. Keep the north unsettled through the Bellovaci campaign.
    gaul = part(delta(-50), 4.5, 47.53)
    central = gaul & region((-6, 46.1), (-2, 46), (1, 45.25), (4.3, 44.2),
                            (7, 45.6), (8.5, 48.8), (5.5, 49.1), (2, 48.94), (-6, 49.6))
    assign('caeser:9', -51, central, 'r')
    assign(-51, -50, gaul, 'r')
    # Antony's eastern provinces belonged to a Roman faction, not Egypt.
    shift(-31, -30, 'Ptolemaic Kingdom')
    assign(-31, -30, source(-36) - source(-31), 'r', 'Ptolemaic Kingdom')
    assign(-47, -30, cyprus, 'Ptolemaic Kingdom', 'r')
    egypt = part(delta(-27), 30.3, 30.6) - source(-30, 'Nabataeans')
    assign(-30, -27, egypt, 'r')
    # The Arabian expedition did not create Arabia Petraea. The same
    # Nabataean territory is present on both sides of this short gap.
    nabataea = source(-27, 'Nabataeans') & source(-19, 'Nabataeans')
    assign(-25, -19, nabataea, 'Nabataeans', 'r')
    alps = delta(-14) & region((7, 49.2), (8.7, 46.12), (12, 46.22), (16.8, 45.5), (17, 49))
    assign(-15, -14, alps, 'r')
    # The Lycian League retained its own institutions until annexation
    # by Claudius. Use the same stretch of mainland on both sides of 43.
    lycia = source(43) & region((28.64, 36.51), (28.78, 36.96), (29.31, 37.42),
                                 (29.99, 37.19), (30.57, 36.77), (30.57, 35.96), (28.64, 36))
    assign(-167, 43, part(lycia, 29.32, 36.32), 'Lycian League', 'r',
           'Kingdom of Pergamon', 'Kingdom of Pontus', 'Ptolemaic Kingdom')


def empire():
    parthia = 'Parthian Empire'
    persia = 'Sasanian Empire'
    armenia = 'Kingdom of Armenia'
    # End the client fill and start direct rule in the same year. Use the
    # local change, not the entire AD 51 outline (it includes Britain).
    for start, base, client, site in [
            (17, 23, 'Kingdom of Cappadocia', (35.49, 38.72)),
            (46, 51, 'Thracian Kingdom', (24.75, 42.14))]:
        assign(start, base, part(delta(base), *site), 'r')
        shift(base, start, client)
    # Agrippa I ruled Judaea between the two periods of direct rule.
    assign(-37, 6, source(-37, 'Judea'), None, 'r')
    assign(41, 44, part(delta(6), 35.23, 31.78) & source(41), 'Judea', 'r')
    # The revolt did not exclude Rome from eastern Britain until AD 68.
    assign(61, 68, part(delta(68), 1.29, 52.58), 'r')
    # At Rhandeia both sides recognised an Arsacid king. Stop the
    # occupation fill there instead of carrying it into Nero's last year.
    assign(63, 68, part(delta(68, armenia), 42.7, 40.04), armenia, 'r', parthia)
    # Ctesiphon was taken in 116. Keep 117 as the peak reference, then
    # restore the eastern frontier without dropping Dacia in 118.
    downstream = part(delta(117), 44.58, 33.09)
    assign(116, 117, downstream, 'r', parthia)
    withdrawal = (source(117) - source(127)) & region((36, 44), (50, 45), (51, 27), (36, 27))
    assign(118, 127, withdrawal, parthia, 'r')
    assign(118, 154, source(154, armenia), armenia, 'r', parthia)
    wall = part(delta(154), -3.96, 55.99)
    assign(142, 154, wall, 'r')
    assign(165, 184, wall, None, 'r')
    # Distinguish raids on Ctesiphon from the northern province of
    # Mesopotamia. Trace the northern frontier from the adjacent periods.
    lower = part(delta(197), 44.58, 33.09)
    for a, b in [(166, 184), (197, 198), (199, 207)]:
        assign(a, b, lower, parthia, 'r')
    assign(284, 287, part(delta(283), 44.58, 33.09), persia, 'r')
    upper = delta(215) | (source(287) & region((39.2, 36), (40.9, 35.8),
                                             (41.75, 36.4), (41.65, 37.3), (39.3, 37.8)))
    assign(198, 215, upper, 'r', parthia)

    # Third-century crisis. No eastern secession at Valerian's capture.
    # Keep the Gallic provinces and Palmyra on independent clocks.
    gaul = 'Gallic Empire'
    east = 'Palmyrene Empire'
    rhine = 'aurelianus:2'
    egypt = 'aurelianus:5'
    dacia = 'aurelianus:16'
    tyana, antioch, emesa, palmyra = ('aurelianus:' + str(i) for i in [7, 8, 9, 10])
    recovery = 'aurelianus:13'
    gallic = (source(260) - source(261)) & region((-13, 59), (13, 58), (13, 42), (-12, 42))
    gallic = union(gallic, source(261, gaul))
    set_period(gaul, 261, 274, None)
    assign(rhine, recovery, gallic, gaul, 'r')
    assign(recovery, 283, gallic, 'r', gaul)
    # The eastern command is still Roman in the 260s. In 272 Anatolia,
    # Antioch, Emesa with Egypt, and Palmyra are separate handovers.
    eastland = source(263, east) & source(270)
    set_period(east, 261, 270, None)
    for a, b in [(261, 263), (263, 270)]:
        assign(a, b, source(a, east), 'r', persia)
    assign(egypt, palmyra, eastland, east, 'r')
    # Follow the Cilician coast and Orontes valley in stages. Each front
    # covers the previous one to avoid leaving pockets at a clipping seam.
    asia = eastland & region((26, 44), (43, 44), (41.9, 38.43), (39.8, 38.04),
                             (38.5, 38.26), (37.68, 37.69), (36.97, 37.61),
                             (36.39, 36.84), (35.81, 36.64), (34.9, 36.21),
                             (33.11, 35.92), (31.04, 35.85), (27, 35.89))
    syria = eastland & region((35.35, 38.59), (38.18, 38.72), (37.66, 37.12),
                              (37.18, 36.84), (36.98, 36.34), (36.54, 35.89),
                              (36.63, 35.65), (35.9, 35.32), (35.12, 35.41))
    valley = eastland & region((23, 37), (36.83, 36.99), (37.41, 35.64),
                               (37.06, 35.21), (37.27, 34.55), (36.71, 34.03),
                               (36.52, 33.62), (35.96, 33.4), (34.88, 32.09),
                               (37.6, 21.81), (23, 20.9))
    for when, territory in [(tyana, asia), (antioch, syria), (emesa, valley)]:
        assign(when, palmyra, territory, 'r', east)
    # Keep Dacia until the withdrawal, not until the conquest of Palmyra.
    danube = part(source(269) - source(270), 23.84, 45.36)
    assign(270, dacia, danube, 'r', 'Gothia')

    # The 363 settlement included Nisibis. Use the eastern delta alone,
    # leaving the contemporary change in Britain in its own source year.
    districts = part(source(366) - source(367), 43.2, 37.2)
    districts = union(districts, (source(286, persia) - source(287, persia))
                      & region((41.87, 37.95), (43.44, 38.15), (44.1, 37.3), (42.14, 37.0)))
    districts -= source(299, armenia) | source(306, armenia)
    assign(287, 299, districts, persia, 'r')
    assign(299, 363, districts, 'r', persia)
    nisibis = upper & region((40.6, 37.48), (41.9, 37.31), (41.74, 36.61), (40.91, 36.45))
    assign(363, 371, districts, persia, 'r')
    assign(363, 591, nisibis, persia, 'r', 'e')
    # Settlement in Toxandria and the Gothic campaign in Thrace are
    # shown by activity markers. Neither was a cession of the province.
    toxandria = part(source(357) - source(358), 5.2, 51.3)
    assign(358, 395, toxandria, 'r')
    assign(395, 439, toxandria, 'w')
    thrace = part(source(377) - source(378), 26.56, 41.68)
    assign(378, 383, thrace, 'r', 'Gothia')


def west():
    vandal = 'Vandal Kingdom'
    huns = 'Hunnic Empire'
    goth = 'Ostrogothic Kingdom'
    fall = 'pro-patria-mori:21'
    # A siege or sack did not turn the city of Rome into a Visigothic
    # or Vandal province. Keep the army movements in the campaign layer.
    lazio = part(source(414, 'w') - source(410, 'w'), 12.49, 41.89)
    assign(407, 414, lazio, 'w', 'Visigoths')
    assign(455, 458, lazio, 'w', vandal)
    assign(402, 407, part(source(401, 'w') - source(402, 'w'), 9.19, 45.46),
           'w', 'Visigoths')
    # The Rhine crossings precede the Iberian allotments by several years.
    spain = part(source(409, 'w') - source(410, 'w'), -5, 39)
    assign(410, 411, spain, 'w')
    # Hippo and the coastal settlement (435), Carthage (439), then the
    # wider division of the provinces (442). Do not move the Rhine frontier.
    hippo = part(source(438, 'w') - source(439, 'w'), 7.75, 36.8)
    carthage = part(source(442, 'w') - source(443, 'w'), 10.3, 36.85)
    settlement = hippo & region((.5, 34), (1.3, 38), (8.25, 38), (8.38, 35.5))
    assign(435, 439, settlement, vandal, 'w')
    capital = carthage & region((8.8, 37.9), (8.75, 36.4), (9.45, 35.37),
                                (10.7, 35.14), (11.7, 35.8), (11.6, 37.8))
    assign(439, 442, capital, vandal, 'w')
    assign(442, 443, carthage, vandal, 'w')
    shift(410, 'pro-patria-mori:5', 'w')
    for start, scene in [(435, 9), (439, 10), (442, 11)]:
        shift(start, 'pro-patria-mori:' + str(scene), 'w', vandal)
    # Attila's withdrawal: end the occupation in the year of each incursion.
    rhine = part(source(450, 'w') - source(451, 'w'), 6.18, 49.11)
    assign('pro-patria-mori:14', 452, rhine, 'w', huns)
    # The resettled Burgundians have their own outline from 443. On the
    # source map it is fully occluded by the western layer until 451.
    for a, b in [(443, 451), (451, 452)]:
        assign(a, b, source(a, 'Burgundian Kingdom'), None, 'w')
    for x, y in [(9.67, 45.59), (13.7, 46.43)]:
        assign(452, 455, part(source(451, 'w') - source(452, 'w'), x, y), 'w', huns)
    # The western court and its two surviving territories must change on
    # the same event. Keep the peninsula visible after the deposition.
    soissons, dalmatia = 'Kingdom of Soissons', 'Dalmatia (Julius Nepos)'
    shift(476, fall, 'w', soissons, dalmatia, 'Visigothic Kingdom', 'Ostrogoths')
    peninsula = part(source(475, 'w'), 12.49, 41.89) - source(476, dalmatia)
    sicily = part(source(440, 'w'), 14.17, 37.49)
    italy = "Odoacer's Italy"
    assign(fall, 493, peninsula, italy, 'Ostrogoths')
    assign(fall, 493, sicily, italy, vandal)
    assign(480, 493, source(476, dalmatia), italy, 'Ostrogoths')
    set_period('Ostrogoths', 493, 500, None)
    assign(493, 500, source(500, goth) | peninsula, goth)
    thuringia = source(530, 'Kingdom of Thuringia') & source(540, 'Kingdom of the Franks')
    assign(531, 534, thuringia, 'Kingdom of the Franks')

    # The capture of a capital precedes the fall of the whole kingdom.
    coast = (source(534, 'e') & source(533, vandal)) & region(
        (8.98, 37.8), (8.46, 36.7), (8.88, 36.05), (9.1, 35.27),
        (10.8, 34.5), (12, 35.1), (12, 38))
    assign('belisarius:5', 534, coast | capital, 'e', vandal)
    assign(535, 536, part(delta(536, 'e'), 14.17, 37.49), 'e', goth)
    assign(536, 'belisarius:10', lazio, goth, 'e')
    assign('belisarius:10', 540, lazio, 'e', goth)
    assign(547, 550, lazio, 'e', goth)
    samnium = part(delta(555, 'e'), 14.68, 41.33)
    assign('belisarius:16', 553, lazio, 'e', goth)
    assign(553, 555, samnium | lazio, 'e', goth)
    assign(554, 555, part(delta(555, 'e'), -3.6, 37.56), 'e', 'Visigothic Kingdom')
    # Align the first annexation of each year to its own scene. The
    # December entry into Rome remains separate from Naples in November.
    for start, scene in [(534, 7), (535, 8), (536, 9), (540, 12), (546, 13), (547, 14)]:
        shift(start, 'belisarius:' + str(scene), 'e', vandal if start == 534 else goth)
    # First Lombard settlements in Friuli, then expansion into the Po plain.
    friuli = (source(568, 'e') - source(569, 'e')) & region(
        (12.55, 46.93), (12.39, 46.0), (13.02, 45.7), (13.99, 45.87), (14, 46.6))
    assign(568, 569, friuli, 'Lombards', 'e')
    # A brief Lombard capture did not last up to the final loss in 751.
    ravenna = part(delta(750, 'e'), 12.2, 44.42)
    assign(742, 750, ravenna, 'e', 'Kingdom of the Lombards')


def east():
    persia = 'Sasanian Empire'
    arabia = 'Rashidun Caliphate'
    umayyad = 'Umayyad Caliphate'
    # Syria, Palestine and Egypt were not lost together. Limit the
    # adjustments to the eastern lobe and leave the Balkans and Spain alone.
    levant = part(source(616, 'e') - source(617, 'e'), 35.23, 31.78)
    caesarea = levant & region((34.94, 38.86), (35.54, 39.3), (36.42, 38.58),
                               (35.72, 38.21), (35.07, 38.42))
    assign(611, 612, caesarea, persia, 'e')
    coast = levant & region((35.1, 36.62), (36.62, 36.99), (37.07, 35.8), (35.57, 35.52))
    syria = levant & region((33, 37), (37.75, 37.32), (41.4, 37), (40.7, 32.3),
                            (36.7, 31.75), (35.12, 32.85), (33.08, 33.65))
    palestine = levant & region((32.22, 34.8), (36.7, 34.18), (39.5, 33.6),
                                (37.92, 29.2), (34.9, 27.9), (32.7, 31.2))
    for y, land in [(612, coast), (613, syria), ('nineveh:4', palestine)]:
        assign(y, 617, land, persia, 'e', 'Ghassanids')
    nile = part(source(622, 'e') - source(623, 'e'), 29.9, 31.2)
    assign('nineveh:6', 623, nile, persia, 'e')
    assign(629, 'nineveh:16', nile, persia, 'e')
    # The expedition of 622 landed on the Gulf of Nicomedia. Keep this
    # coastal base distinct from the Persian advance into inland Anatolia.
    gulf = levant & region((28.48, 40.25), (29.85, 40.32), (30.43, 40.61),
                           (30.26, 40.96), (29.44, 41.13), (28.62, 40.73))
    assign(622, 627, gulf, 'e', persia)
    # The victory near Nineveh preceded the negotiated return of the
    # occupied provinces. Do not recolour Syria during the approach.
    assign(627, 629, (syria | palestine) & source(626, persia), persia, 'e')
    # Yarmouk opened the road north. Preserve Jerusalem until the surrender.
    losses = source(637, 'e') - source(638, 'e')
    south = part(source(633, 'e') - source(634, 'e'), 35.96, 32.73)
    assign(634, 636, south & region((35.2, 32.55), (36.64, 32.4), (37.1, 35.53),
                                  (35.22, 35.6)), 'e', arabia)
    interior = losses & region((35.6, 32.38), (36.32, 35.42), (38.27, 35.8),
                               (39.81, 33.3), (37.47, 30.9))
    assign(636, 638, interior, arabia, 'e')
    assign('nineveh:20', 638, losses & palestine, arabia, 'e')
    # Heliopolis, the fortress of Babylon, the treaty and the evacuation
    # of Alexandria. Keep the harbour and its hinterland through 641.
    egypt = part(source(640, 'e') - source(641, 'e'), 31.23, 30.01)
    delta_coast = egypt & region((24.8, 33.27), (25.1, 31.43), (29.9, 30.61),
                                (31.01, 30.93), (31.14, 32.12))
    assign(641, 'nineveh:23', egypt, 'e', arabia)
    assign('nineveh:23', 642, delta_coast, 'e', arabia)
    assign(642, 'nineveh:25', delta_coast, 'e', arabia)
    # A campaign in 647 did not end Roman rule in Carthage.
    africa = part(source(646, 'e') - source(647, 'e'), 10.3, 36.86)
    assign(647, 656, africa, 'e', arabia)
    assign(681, 682, source(682, 'First Bulgarian Empire'), 'First Bulgarian Empire', 'e')
    ifriqiya = part(source(704, 'e') - source(705, 'e'), 10.3, 36.86)
    assign(698, 705, ifriqiya, umayyad, 'e')

    crete = part(delta(961, 'e'), 25.13, 35.34)
    assign(827, 961, crete, 'Emirate of Crete', 'e')
    assign(934, 936, part(delta(936, 'e'), 38.42, 38.37), 'e', 'Abbasid Caliphate')
    assign(969, 970, part(delta(970, 'e'), 36.16, 36.2), 'e', 'Hamdanid Emirates')
    assign(1045, 1046, part(delta(1046, 'e'), 43.57, 40.51), 'e')
    shift(1046, 1045, 'Bagratid Armenia')

    # Bari falls in April. Moving all of 1072 would also remove the
    # Armenian frontier before the August battle.
    apulia = (source(1071, 'e') - source(1072, 'e')) & region(
        (12.2, 44), (19.3, 42.15), (19, 38), (14, 38))
    assign('hikanatoi:2', 1072, apulia, 'Norman Italy', 'e')
    rum = 'Sultanate of Rum'
    bithynia = delta(1099, 'e') & region((28.9, 40.9), (29.6, 41.28), (30.7, 40.99),
                                       (30.77, 40.36), (29.32, 39.75), (28.8, 40.34))
    assign(1081, 1094, bithynia, rum, 'e', 'Great Seljuk Empire')
    assign(1097, 1099, bithynia, 'e', rum, 'Great Seljuk Empire')
    revolt = source(1188, 'Second Bulgarian Empire') & region(
        (24.48, 43.69), (25.8, 43.85), (26.7, 43.46), (26.48, 42.77), (24.98, 42.83))
    assign(1185, 1188, revolt, 'Asen uprising', 'e')
    cyprus = part(source(1191, 'e') - source(1192, 'e'), 33.04, 34.68)
    assign(1184, 1191, cyprus, 'Cyprus (Isaac Komnenos)', 'e')
    assign(1191, 1192, cyprus, 'Crusader Cyprus', 'e')


def late():
    sack = 'constantinople:8'
    restored = 'constantinople:17'
    fall = 'hymn-136:18'
    latin = 'Latin Empire'
    salonica = 'Kingdom of Thessalonica'
    despotate = 'Empire of Thessalonica'
    bulgaria = 'Second Bulgarian Empire'
    turks = 'Ottoman Empire'
    # Keep the Byzantine court through 9 April. The first source outlines
    # for the successor states are dated 1206, leaving a two-year hole.
    shift(1206, sack, 'e', 'n', 't', latin, salonica)
    shift(1206, 1205, 'i', 'Principality of Achaea', 'Duchy of Athens')
    # Use the same land on both sides of a change of hands. The source
    # overprints the Latin kingdom with Epirus four years before it fell.
    port = part(source(1422, 'e'), 22.95, 40.64)
    assign(sack, 1224, port, salonica, 'i')
    assign(1220, 1224, source(1220, salonica), salonica, 'i')
    assign(1224, 1227, source(1220, salonica), 'i', salonica)
    set_period(salonica, 1224, 1227, None)
    shift(1236, 1230, 'i', despotate)
    assign(1230, 1236, delta(1236, bulgaria) & source(1227, 'i'), bulgaria, 'i', despotate)
    assign(1230, 1246, port, despotate, 'i', bulgaria)
    # A foothold in Thrace, then Macedonia, then the remaining Latin
    # strongholds outside the capital. Keep Asia Minor on its own calendar.
    europe = part(delta(1250, 'n'), 22.95, 40.64)
    gallipoli = union(part(source(1375, 'e'), 26.67, 40.41),
                       part(source(1352, 'e'), 26.67, 40.41),
                       part(source(1363, turks), 26.67, 40.41))
    foothold = europe & region((25.9, 40.27), (26.0, 40.58), (26.91, 40.83),
                                (27.32, 40.62), (26.52, 39.96))
    assign(1235, 1246, foothold, 'n', latin, bulgaria)
    assign(1246, 1247, europe - source(1245, latin), 'n', bulgaria, despotate, 'i')
    assign(1247, 1250, europe, 'n', bulgaria, despotate, 'i', latin)
    set_period(despotate, 1246, 1250, None)
    assign(1246, 1250, port, 'n', despotate, 'i')
    # The prince's defeat at Pelagonia preceded the surrender of Mystras
    # in 1262. Do not delay the unrelated change on Rhodes in 1260.
    morea = part(delta(1260, 'n'), 22.37, 37.07)
    assign(1260, 1262, morea, 'Principality of Achaea', 'n')
    # Until the entry of the Nicaean forces, the heirs remain on the
    # main layer and the Latin capital is surrounded, not already captured.
    shift(1261, restored, latin, 'Despotate of Epirus', 'Empire of Trebizond')
    set_period('i', restored, 1272, None)
    set_period('t', restored, 1305, None)
    city = part(source(1452, 'e'), 28.97, 41.01)
    old_capital = union(part(source(1260, latin), 28.97, 41.01), city)
    assign(sack, restored, old_capital, latin, 'n')
    assign(restored, 1279, old_capital, 'n', latin)

    iznik = part(source(1332, 'e') - source(1333, 'e'), 29.72, 40.43)
    izmit = part(source(1343, 'e') - source(1344, 'e'), 29.93, 40.76)
    assign(1331, 1333, iznik, turks, 'e')
    assign(1337, 1344, izmit, turks, 'e')
    epirus = source(1340, 'Despotate of Epirus')
    assign(1340, 1344, epirus, 'e', 'Despotate of Epirus')
    macedonia = (source(1351, 'e') - source(1352, 'e')) & source(1352, 'Serbian Empire')
    serres = macedonia & region((22.23, 42.2), (24.9, 42.1), (24.45, 40.65),
                               (23.11, 40.82), (22.1, 41.11))
    assign(1345, 1346, serres, 'Kingdom of Serbia', 'e')
    assign(1346, 1348, serres, 'Serbian Empire', 'e')
    assign(1348, 1352, macedonia, 'Serbian Empire', 'e')
    shift(1352, 1346, 'Kingdom of Serbia')
    assign(1346, 1352, source(1345, 'Kingdom of Serbia'), 'Serbian Empire')
    # The Dardanelles changed hands twice more after 1354.
    assign(1354, 1366, gallipoli, turks, 'e')
    assign(1366, 1377, gallipoli, 'e', turks)
    assign(1377, 1385, gallipoli, turks, 'e')
    # The coastal capital is absent from several low-resolution slices.
    # Keep it continuous through the last siege and distinct from Morea.
    assign(1395, 1431, city, 'e', turks)
    assign(1387, 1403, port, turks, 'e')
    assign(1403, 1407, port, 'e', turks)
    assign(1423, 1430, port, 'Republic of Venice', 'e', turks)
    assign(1430, 1431, port, turks, 'e', 'Republic of Venice')
    assign(1430, 1431, part(delta(1431, 'e'), 21.74, 38.25), 'e', 'Principality of Achaea')
    shift(1453, fall, 'e', turks, 'Despotate of the Morea', 'Republic of Genoa', 'Republic of Venice')
    assign(fall, 1454, city, turks)


if __name__ == "__main__":
    republic()
    empire()
    west()
    east()
    late()
    compile_map()
