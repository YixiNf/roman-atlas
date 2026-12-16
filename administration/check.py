"""Offline regression checks for the compiled political and district maps."""
import gzip
import json
import unittest

import shapely as geo

from atlas import DATA, outlines, stamp
from seats import seat_position
import align


class DistrictMaps(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        data = json.loads(gzip.decompress((DATA / 'administration.gz').read_bytes()))
        cls.land = list(outlines())
        cls.others = list(outlines(roman=False))
        cls.cities = {name: align.point(x, y) for name, x, y, *_ in json.loads((DATA / 'cities.json').read_text())}
        cls.shapes = [align.geometry(path) for path in data['paths']]
        cls.spans = [(a, b, owner, unit, data['frames'][frame])
                     for unit in data['units'] for a, b, owner, frame in unit['spans']]

    def test_intersections(self):
        # An administrative boundary can change on a date with no change
        # of sovereign. Inspect each pairing, including short-lived scenes.
        tree = geo.STRtree(self.shapes)
        overlaps = {}
        for i, j in tree.query(self.shapes, predicate='intersects').T:
            if i < j:
                overlap = self.shapes[i] & self.shapes[j]
                if overlap.area:
                    overlaps[i, j] = overlap
        for begin, end, key, land in self.land:
            spans = [(a, b, u, f) for a, b, k, u, f in self.spans if k == key and a < end and b > begin]
            times = {begin} | {t for a, b, _, _ in spans for t in (a, b) if begin < t < end}
            for at in sorted(times):
                active = {}
                for a, b, unit, frame in spans:
                    if not a <= at < b:
                        continue
                    i = unit['path']
                    context = (at, key, unit['name'])
                    self.assertNotIn(i, active, context)
                    active[i] = unit['name']
                    for xy in frame[2]:
                        p = geo.Point(xy)
                        self.assertTrue(land.covers(p) and self.shapes[i].covers(p), (context, xy))
                    if frame[3] and unit['seat']:
                        seat = seat_position(unit['seat'], unit['name'])
                        if not land.covers(seat):
                            self.assertTrue(geo.dwithin(land, seat, 9), context)
                            self.assertFalse(any(x < min(b, end) and y > at and other.covers(seat)
                                                 for x, y, _, other in self.others), context)
                self.assertTrue(active, (at, key))
                for (i, j), common in overlaps.items():
                    if i in active and j in active and land.intersects(common):
                        self.assertEqual((land & common).area, 0, (at, key, active[i], active[j]))

    def location(self, site, states):
        p = self.cities[site] if isinstance(site, str) else align.point(*site)
        for date, expected in states:
            with self.subTest(site=site, date=date):
                at = stamp(date) + (99 if isinstance(date, int) else 0)
                owners = [k for a, b, k, land in self.land if a <= at < b and land.covers(p)]
                if not owners:
                    self.assertTrue(any(k == expected and a <= at < b and area.covers(p)
                                        for a, b, k, area in self.others), expected)
                    continue
                labels = [u['parent'] + u['name'] + u['kind'] for a, b, k, u, _ in self.spans
                          if k in owners and a <= at < b and self.shapes[u['path']].covers(p)]
                self.assertEqual(labels, [expected])

    def test_coast_and_accessions(self):
        for site in [(25.44, 41.22), (26.05, 41.26), (27.74, 41.24), (28.47, 41.17)]:
            self.location(site, [(-44, '马其顿行省色雷斯沿海辖地'), (45, '色雷斯沿海地区'), (46, '色雷斯行省')])
        self.location('尼西亚', [(-75, 'Kingdom of Bithynia'), (-74, '比提尼亚行省'),
                              (1080, '奥普西金军区'), (1081, 'Sultanate of Rum'), (1097, '奥普西金军区')])
        self.location((29.5, 36.5), [(42, 'Lycian League'), (43, '吕基亚行省'), (72, '吕基亚与潘菲利亚行省')])
        self.location((27.97, 36.24), [(43, '罗得盟市'), (44, '罗得岛辖地'), (53, '罗得自由市'), (73, '亚细亚行省')])
        self.location('米斯特拉', [(1261, 'Principality of Achaea'), (1262, '摩里亚地方辖区')])

    def test_story_dates(self):
        self.location('迦太基', [('belisarius:5', '迦太基收复区'), ('belisarius:7', '非洲大区阿非利加行省'),
                              (591, '非洲总督区阿非利加行省'), (698, 'Umayyad Caliphate')])
        self.location('亚历山大里亚', [('nineveh:6', 'Sasanian Empire'), ('nineveh:16', '埃及行省'),
                                  ('nineveh:25', 'Rashidun Caliphate')])
        self.location('君士坦丁堡', [('constantinople:7', '君士坦丁堡首都辖区'), ('constantinople:8', 'Latin Empire'),
                                ('constantinople:17', '君士坦丁堡首都辖区'), ('hymn-136:18', 'Ottoman Empire')])


if __name__ == '__main__':
    unittest.main()
