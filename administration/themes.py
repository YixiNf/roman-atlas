"""Selected Byzantine territorial commands.

These are original, schematic boundaries in longitude and latitude. Read
the regional atlases together with the attested seats, passes and river
valleys. Coordinates offshore only close the masks: the dated atlas, not
this file, determines whether any island, city or coast was still held.
"""
import shapely as geo


def cut(area, mask):
    """Use one dividing line for both neighbours."""
    return area.intersection(mask), area.difference(mask)


def unite(*parts):
    return geo.union_all(parts, grid_size=.1)


def asia(atlas):
    p = atlas.polygon
    # Both shores of the straits have independent commands. The southern
    # boundary runs offshore between the Taurus coast and Cyprus.
    asia_minor = p((25.97, 39.67), (26.17, 40.02), (26.56, 40.29), (27.25, 40.57),
                   (28.85, 40.88), (29.05, 41.05), (29.14, 41.25), (29.8, 42.8),
                   (36, 43.6), (42, 43.7), (47.3, 42.2), (47.1, 35.5), (37, 33.2),
                   (34.98, 35.14), (35.12, 35.98), (33.65, 36.0), (30.11, 35.51),
                   (27.85, 35.64), (26.44, 36.67), (25.82, 38.23)) - atlas.capital
    # Upper Euphrates and Armenian highlands. Small border commands
    # are grouped under the larger districts that coordinated them.
    caucasus, interior = cut(asia_minor, p((40.8, 44), (41.65, 41.7), (41.18, 40.81),
        (40.43, 40.36), (40.28, 39.91), (40.97, 39.32), (41.7, 39.14),
        (42.04, 38.69), (42.8, 38.17), (46.32, 37.5), (49, 38), (49, 45)))
    vas, caucasus = cut(caucasus, p((40, 37), (41, 38.7), (42.47, 39.38), (43.26, 39.38),
        (44.25, 39.61), (45.4, 39.35), (48, 39.56), (48, 36)))
    ani, iberia = cut(caucasus, p((42.4, 38), (42.6, 39.68), (42.36, 40.16),
        (42.79, 40.5), (43.14, 40.94), (44.3, 41.1), (48, 41.56), (48, 37)))
    cilicia, interior = cut(interior, p((33.18, 34.9), (33.9, 36.2), (34.35, 36.97),
        (34.4, 37.5), (34.9, 37.6), (35.69, 37.94), (36.45, 38.09),
        (36.92, 37.72), (37.32, 37.65), (37.67, 37.37), (38.43, 37.25), (38.86, 36.35),
        (39, 33), (36, 31)))
    antioch, cilicia = cut(cilicia, p((35.1, 32.24), (35.59, 36.19), (36.0, 36.63),
        (36.36, 36.94), (36.49, 37.76), (37.23, 38.4), (40, 37.81), (40, 32.2)))
    mesopotamia, interior = cut(interior, p((37.2, 32), (37.48, 37.2), (38.25, 37.9),
        (38.68, 38.38), (38.46, 38.89), (38.92, 39.45), (39.73, 39.47), (40.48, 40.11),
        (42.62, 40.09), (49, 37.55), (49, 32)))
    edessa, mesopotamia = cut(mesopotamia, p((36, 33), (37.7, 37.4), (38.45, 37.49),
        (39.21, 37.79), (40.59, 37.37), (45.5, 36.96), (46, 32)))

    # Phrygia and the Anatolian plateau lie south of the Bithynian
    # uplands, the Sangarios basin and the Pontic highlands.
    north, south = cut(interior, p((23, 40.16), (26.3, 39.59), (27.1, 39.5), (27.53, 39.32),
        (28.2, 39.24), (28.61, 39.0), (29.16, 39.04), (29.64, 39.23), (30.13, 39.19),
        (30.82, 39.45), (31.46, 39.54), (31.83, 39.24), (32.53, 39.39), (33.36, 39.47),
        (34.08, 39.72), (34.71, 39.97), (35.51, 39.91), (36.17, 39.67),
        (37.12, 39.97), (37.74, 39.86), (38.31, 39.67), (39.45, 39.24), (42.4, 39.1),
        (43, 46), (23, 46)))
    ops, pontus = cut(north, p((24, 44), (24, 38), (32.28, 38), (31.74, 39.24),
        (31.57, 39.57), (30.67, 39.91), (30.32, 40.12), (30.93, 40.47),
        (31.04, 40.95), (31.42, 41.27), (31.37, 44.5)))
    opt, ops = cut(ops, p((28.65, 42.95), (28.92, 40.71), (29.54, 40.48), (30.36, 40.35),
        (30.73, 40.12), (31.86, 40.14), (32, 43.01)))
    west, east = cut(pontus, p((30.1, 44.1), (29.2, 39), (33.7, 38.69), (33.67, 39.55),
        (34.16, 40.05), (34.14, 40.52), (34.47, 41.21), (35.73, 41.84), (36.11, 43.93)))
    paphlagonia_mask = p((30.6, 43.1), (32.26, 41.45), (32.83, 40.94), (33.27, 40.59),
        (33.57, 40.42), (33.95, 40.43),
        (34.18, 40.58), (34.84, 40.83), (35.47, 41.39), (35.91, 42.45), (35.92, 44.6))
    paph_w, bucellaria = cut(west, paphlagonia_mask)
    paph_e, east = cut(east, paphlagonia_mask)
    chaldia, east = cut(east, p((37.15, 44.23), (37.54, 41.13), (38.32, 40.71),
        (39, 40.55), (39.42, 40.12), (40.33, 39.94), (42.74, 40.1), (42.8, 44.5)))
    koloneia, armenia = cut(east, p((36.17, 39.09), (37.04, 40.19), (37.53, 40.49),
        (37.34, 41.12), (38, 42), (41, 42), (41, 38.8)))
    # Maritime districts and their inland neighbours.
    coastal, south = cut(south, p((24, 34), (25.39, 36.95), (27.15, 37.13), (27.7, 37.38),
        (28.59, 37.47), (29.33, 37.32), (30.04, 37.48), (30.53, 37.42), (30.97, 37.64),
        (31.27, 37.3), (31.66, 37.05), (32.19, 36.89), (32.76, 37.05),
        (33.31, 37.44), (34.15, 37.48), (35.42, 37.12), (36.04, 34)))
    seleucia, kibyr = cut(coastal, p((32.78, 35), (32.85, 36.24), (32.66, 36.74),
        (32.28, 37.07), (32.83, 38.5), (36.84, 38.4), (36.43, 34)))
    thrace, plateau = cut(south, p((24.4, 40.51), (24.6, 35.44), (30.45, 35.9), (30.13, 37.49),
        (29.94, 38.02), (29.79, 38.51), (29.97, 38.86), (30.47, 39.31), (30.22, 40.33)))
    samos, thrace = cut(thrace, p((25.29, 40.8), (26.99, 39.67), (27.13, 38.97),
        (27.49, 38.7), (27.36, 38.12), (27.91, 37.71), (27.1, 37.24), (25, 36.64)))
    neokastra, thrace = cut(thrace, p((25.85, 39.97), (26.83, 39), (27.56, 38.8),
        (28.35, 38.84), (28.76, 39.19), (28.6, 40.81)))
    mylasa, thrace = cut(thrace, p((25.9, 37.75), (27.8, 37.78), (28.33, 37.82),
        (28.94, 37.67), (29.42, 37.69), (30.08, 37.29), (30.11, 36), (26, 35.6)))
    anatolikon, plateau = cut(plateau, p((28.05, 40.21), (28, 36), (35.4, 36.3), (34.54, 37.56),
        (33.89, 38.03), (33.25, 38.42), (32.94, 38.8), (32.97, 39.38), (33.56, 40.12)))
    sebasteia, plateau = cut(plateau, p((36, 40.2), (36.1, 39.56), (36.42, 39.23),
        (36.27, 38.94), (37.2, 38.68), (38.62, 38.74), (39.12, 39.58), (38.67, 40.74)))
    lykandos, plateau = cut(plateau, p((35.42, 37.27), (35.85, 38.38), (36.69, 38.73),
        (37.56, 38.62), (38.02, 38.88), (39.71, 38.48), (39, 36.9)))
    cappadocia, charsianon = cut(plateau, p((31, 40), (33.18, 39.75), (33.61, 39.26),
        (34.1, 39.09), (34.7, 38.88), (35.07, 38.42), (35.47, 38.1), (35.89, 37.27), (31, 36.1)))

    # The upper Euphrates was not a single administration. The district
    # around Melitene occupied the plain on both earlier map sheets.
    plain = p((37.64, 38.56), (37.92, 38.86), (38.55, 38.83), (39.04, 38.64),
              (39.05, 38.18), (38.69, 37.99), (38.14, 37.95), (37.86, 38.14))
    mel_w, lykandos_late = cut(lykandos, plain)
    mel_e, upper = cut(mesopotamia, plain)
    taron, upper_late = cut(upper, p((40.42, 38.83), (40.92, 39.23), (41.61, 39.29),
        (42.51, 38.94), (42.24, 38.42), (41.58, 38.31), (40.87, 38.42)))

    def theme(a, b, name, latin, mask, seat='', kind='军区', source='middle', minimum=1100):
        atlas.add(a, b, name, kind, latin, mask, source, seat=seat,
                  court='en', minimum=minimum, required=False)

    # Early field commands were territorialised gradually. The dates
    # below mark map stages, not claims about exact foundation years.
    first = 680
    sack = 'constantinople:8'
    theme(first, 768, '奥普西金', 'Opsikion', unite(ops, opt, west), '尼西亚', source='first')
    theme(768, 775, '奥普西金', 'Opsikion', unite(ops, opt), '尼西亚', source='first')
    theme(775, sack, '奥普西金', 'Opsikion', ops, '尼西亚', source='first')
    theme(775, sack, '奥普提马通', 'Optimatoi', opt, '尼科米底亚', source='first')
    theme(768, 826, '布凯拉里翁', 'Boukellarion', west, '安居拉', source='first')
    theme(826, 1081, '布凯拉里翁', 'Boukellarion', bucellaria, '安居拉')
    theme(826, sack, '帕夫拉戈尼亚', 'Paphlagonia', unite(paph_w, paph_e), '甘格拉')
    theme(first, 826, '亚美尼亚康', 'Armeniakon', unite(armenia, paph_e, koloneia, chaldia,
          charsianon, sebasteia, lykandos), '阿马西亚', source='first')
    theme(826, 842, '亚美尼亚康', 'Armeniakon', unite(armenia, koloneia, chaldia, charsianon,
          sebasteia, lykandos), '阿马西亚')
    theme(842, 863, '亚美尼亚康', 'Armeniakon', unite(armenia, koloneia, charsianon,
          sebasteia, lykandos), '阿马西亚')
    theme(863, 911, '亚美尼亚康', 'Armeniakon', unite(armenia, sebasteia), '阿马西亚')
    theme(911, sack, '亚美尼亚康', 'Armeniakon', armenia, '阿马西亚')
    theme(842, sack, '哈尔迪亚', 'Chaldia', chaldia, '特拉比松')
    theme(863, 1081, '科洛尼亚', 'Koloneia', koloneia, '科洛尼亚')
    theme(863, 914, '哈尔西亚农', 'Charsianon', unite(charsianon, lykandos))
    theme(914, 1081, '哈尔西亚农', 'Charsianon', charsianon)
    theme(911, 1081, '塞巴斯提亚', 'Sebasteia', sebasteia, '塞巴斯提亚')
    theme(914, 934, '吕坎多斯', 'Lykandos', lykandos)
    theme(934, 1081, '吕坎多斯', 'Lykandos', lykandos_late)
    theme(first, 732, '安纳托利亚', 'Anatolikon', unite(anatolikon, cappadocia, coastal),
          '阿莫里翁', source='first')
    theme(732, 830, '安纳托利亚', 'Anatolikon', unite(anatolikon, cappadocia), '阿莫里翁', source='first')
    theme(830, 1081, '安纳托利亚', 'Anatolikon', anatolikon)
    theme(830, 1081, '卡帕多西亚', 'Kappadokia', cappadocia)
    theme(732, 934, '基比拉奥特', 'Kibyrrhaiotai', coastal, '阿塔利亚', source='first')
    theme(934, 1143, '基比拉奥特', 'Kibyrrhaiotai', kibyr, '阿塔利亚')
    theme(934, 1150, '塞琉西亚', 'Seleukeia', seleucia)
    theme(first, 899, '色雷斯西亚', 'Thrakesion', unite(thrace, samos, neokastra, mylasa),
          source='first')
    theme(899, 1098, '色雷斯西亚', 'Thrakesion', unite(thrace, neokastra, mylasa))
    theme(899, 1098, '萨摩斯', 'Samos', samos, '士麦那')
    theme(1098, 1143, '色雷斯西亚', 'Thrakesion', unite(thrace, neokastra, mylasa, samos), source='komnenian')
    theme(1143, 1170, '色雷斯西亚', 'Thrakesion', unite(thrace, neokastra, samos), source='komnenian')
    theme(1143, 1261, '米拉萨与梅拉努狄翁', 'Mylasa kai Melanoudion', unite(kibyr, mylasa), source='komnenian')
    theme(1170, 1305, '新堡', 'Neokastra', neokastra, source='komnenian')
    theme(1170, 1305, '色雷斯西亚', 'Thrakesion', unite(thrace, samos), source='nicaea')

    theme(911, 934, '美索不达米亚', 'Mesopotamia', mesopotamia)
    theme(934, 967, '美索不达米亚', 'Mesopotamia', upper)
    theme(967, 1085, '美索不达米亚', 'Mesopotamia', upper_late)
    theme(934, 1085, '梅利特内', 'Melitene', unite(mel_w, mel_e), '梅利特内', kind='地方辖区', source='melitene')
    theme(967, 1071, '塔龙', 'Taron', taron, source='taron')
    theme(965, 1085, '奇里乞亚', 'Kilikia', cilicia, source='basil')
    theme(969, 1085, '安条克', 'Antiocheia', antioch, '安条克', kind='都督区', source='basil')
    theme(1001, 1075, '伊比利亚', 'Iberia', iberia, '狄奥多西奥波利斯', kind='都督区', source='basil')
    theme(1022, 1072, '瓦斯普拉坎', 'Vaspourakania', vas, kind='都督区', source='basil')
    theme(1032, 1087, '埃德萨', 'Edessa', edessa, '埃德萨', source='basil')
    theme(1045, 1064, '阿尼', 'Ani', ani, '阿尼', source='basil')

    # Under the Laskarids several western districts outlived the loss
    # of Constantinople. After the Turkish advances use local jurisdictions.
    theme(sack, 1300, '奥普西金', 'Opsikion', ops, source='nicaea')
    coastal_strip = p((31.06, 42.3), (31.12, 41.22), (31.39, 40.93),
                      (32.19, 40.68), (32.86, 40.57), (33.45, 42.42))
    herakleia = unite(paph_w, paph_e, bucellaria, opt & coastal_strip)
    theme(sack, 1300, '奥普提马通', 'Optimatoi', opt - coastal_strip, source='nicaea')
    theme(1214, 1300, '本都赫拉克利亚', 'Herakleia Pontike', herakleia,
          seat='本都赫拉克利亚', kind='地方辖区', source='nicaea')
    theme(1300, 1331, '尼西亚', 'Nikaia', ops, kind='地方辖区', source='later')
    theme(1300, 1337, '尼科米底亚', 'Nikomedeia', opt, kind='地方辖区', source='later')


def europe(atlas):
    p = atlas.polygon
    balkan = p((12.5, 46), (13.23, 44), (15.09, 43.05), (17.25, 42.05), (18.8, 40.53),
               (18.64, 39.17), (19.64, 37.47), (21.55, 35.88), (23.38, 35.99),
               (25.16, 36.21), (25.82, 38.23), (25.97, 39.67), (26.17, 40.02),
               (26.56, 40.29), (27.25, 40.57), (28.85, 40.88), (29.05, 41.05),
               (29.14, 41.25), (29.8, 42.8), (31.5, 45.85), (25.2, 47.27), (18.9, 47.7))
    ionian, balkan = cut(balkan, p((17, 40.4), (19.64, 40.1), (20.13, 39.57), (20.39, 38.91),
        (20.85, 38.57), (20.94, 38.15), (21.26, 37.63), (20, 36.8), (17, 37)))
    peloponnese, balkan = cut(balkan, p((18.46, 38.31), (20.92, 38.38), (21.38, 38.27),
        (21.75, 38.33), (22.18, 38.32), (22.67, 38.13), (22.92, 37.99), (23.08, 37.91),
        (23.62, 37.77), (23.94, 36.61), (23.64, 35.57), (20.06, 35.35)))
    greece, balkan = cut(balkan, p((18.26, 39.83), (19.91, 40.09), (20.51, 40.21), (20.99, 40.05),
        (21.52, 39.92), (21.96, 40.02), (22.4, 40.02), (22.77, 39.92), (23.45, 39.72),
        (24.72, 39.61), (26.2, 39.29), (26.2, 35.21), (18, 34)))
    nicopolis, hellas = cut(greece, p((18, 40.73), (21.14, 40.72), (21.15, 39.83),
        (21.26, 39.46), (21.63, 39.03), (21.92, 38.87), (22, 38.27),
        (21.5, 37.7), (18.9, 37.7)))
    aegean, hellas = cut(hellas, p((23.77, 35.5), (24.1, 37.39), (24.73, 38.29),
        (24.12, 39.18), (24.92, 40), (27, 39.9), (27, 35.32)))
    adriatic, balkan = cut(balkan, p((11, 47), (15.63, 46.12), (16.16, 44.46),
        (16.68, 43.98), (17.5, 43.38), (18.14, 42.98), (19.15, 42.58),
        (19.7, 42.43), (20.26, 42.04), (20.75, 41.28), (20.61, 40.83),
        (20.7, 40.25), (20, 39.44), (18.14, 39.11), (12, 41)))
    dyrrhachion, dalmatia = cut(adriatic, p((17.61, 39.32), (17.21, 41.76),
        (19.16, 41.97), (20.29, 42.27), (21.6, 42.24), (21, 39)))
    southern, north = cut(balkan, p((18.99, 39.12), (20.32, 40.33), (21.49, 40.43),
        (21.9, 40.95), (22.19, 41.09), (22.63, 41.34), (23.33, 41.53), (24.08, 41.44),
        (24.97, 41.75), (25.19, 42.05), (25.07, 42.49), (26.23, 42.67),
        (27.71, 42.94), (30.72, 43.16), (31, 36), (21.1, 36.06)))
    thrace, south = cut(southern, p((25.6, 39.9), (26.46, 40.62), (26.7, 40.97),
        (27.16, 41.23), (27.16, 41.57), (26.94, 42.02), (27.32, 42.86),
        (27.09, 44.6), (31.77, 43.96), (31.43, 39.64)))
    macedonia, west = cut(south, p((24.38, 40.09), (24.93, 40.7), (24.95, 41.12),
        (24.72, 41.45), (24.67, 42.76), (26.52, 44.5), (29, 43), (28.31, 38.84)))
    strymon, thessalonike = cut(west, p((23.42, 42.27), (23.27, 41.5), (23.19, 41.04),
        (23.58, 40.78), (23.9, 40.37), (23.74, 39.22), (26.6, 39.25), (26, 42.83)))
    danube, north = cut(north, p((20, 46), (22.38, 44.22), (22.41, 43.7), (23.31, 43.13),
        (24.51, 42.9), (25.19, 42.73), (26.87, 42.69), (27.5, 42.45),
        (32.63, 42), (32.61, 48.91), (20.4, 48.62)))
    sirmium, bulgaria = cut(north, p((14, 47.6), (15.5, 45.3), (18.61, 44.95), (19.78, 44.62),
        (20.6, 44.65), (21.41, 44.49), (22.36, 44.81), (22.8, 47.72)))

    def theme(a, b, name, native, mask, seat='', source='basil', **options):
        atlas.add(a, b, name, '军区', native, mask, source, seat=seat, court='e',
                  minimum=380, required=False, **options)

    sack = 'constantinople:8'
    thrace -= atlas.capital
    theme(680, 789, '色雷斯', 'Thrake', unite(thrace, macedonia, strymon), source='first')
    theme(789, sack, '色雷斯', 'Thrake', thrace)
    theme(789, 842, '马其顿', 'Makedonia', unite(macedonia, strymon), '阿德里安堡')
    theme(842, sack, '马其顿', 'Makedonia', macedonia, '阿德里安堡')
    theme(842, sack, '斯特律蒙', 'Strymon', strymon, '塞雷斯')
    atlas.add(680, 824, '塞萨洛尼基', '城域', 'Thessalonike', thessalonike, 'salonica',
              minimum=350, court='e', note='军区形成前，合示城镇与附近仍由东罗马控制的地带。')
    theme(824, sack, '塞萨洛尼基', 'Thessalonike', thessalonike, '塞萨洛尼基')
    atlas.add(680, 695, '希腊', '沿海辖地', 'Hellas', unite(hellas, peloponnese, nicopolis),
              'greece', court='e', note='军区在七世纪末逐渐形成。地图从 695 年起改用军区名称。')
    theme(695, 800, '希腊', 'Hellas', unite(hellas, peloponnese, nicopolis), '底比斯')
    theme(800, 899, '希腊', 'Hellas', unite(hellas, nicopolis), '底比斯')
    theme(899, sack, '希腊', 'Hellas', hellas, '底比斯')
    theme(800, sack, '伯罗奔尼撒', 'Peloponnesos', peloponnese, '科林斯')
    theme(810, 1185, '凯法利尼亚', 'Kephallenia', ionian)
    theme(899, sack, '尼科波利斯', 'Nikopolis', nicopolis, '瑙帕克托斯')
    theme(843, sack, '爱琴海', 'Aigaion Pelagos', aegean)
    theme(814, sack, '都拉齐翁', 'Dyrrhachion', dyrrhachion, '都拉齐翁')
    theme(870, 1105, '达尔马提亚', 'Dalmatia', dalmatia, '扎达尔')
    theme(971, 986, '多瑙河沿岸', 'Paradounavon', danube)
    theme(1000, 1186, '多瑙河沿岸', 'Paradounavon', danube)
    theme(1018, 1186, '保加利亚', 'Boulgaria', bulgaria, '斯科普里')
    theme(1018, 1071, '锡尔米乌姆', 'Sirmion', sirmium)

    # Nicaea and the restored empire. Late governorships are distinct
    # from the older military themes, especially in the Peloponnese.
    fall = 'hymn-136:18'
    def local(a, b, name, native, area, seat='', kind='地方辖区', source='later'):
        atlas.add(a, b, name, kind, native, area, source, seat=seat,
                  court='en', minimum=180, required=False)
    local(1235, 1354, '色雷斯', 'Thrake', thrace)
    local(1246, 1365, '阿德里安堡', 'Adrianoupolis', macedonia, '阿德里安堡')
    local(1246, 1345, '塞雷斯', 'Serrai', strymon, '塞雷斯')
    local(1246, 1387, '塞萨洛尼基', 'Thessalonike', thessalonike, '塞萨洛尼基')
    local(1403, 1423, '塞萨洛尼基', 'Thessalonike', thessalonike, '塞萨洛尼基')
    pelagonia = bulgaria & p((20.42, 40), (20.41, 41.46), (20.83, 41.82),
                             (21.51, 41.88), (22.17, 41.53), (22.06, 40.43), (21.2, 39.89))
    local(1256, 1330, '佩拉戈尼亚', 'Pelagonia', pelagonia, '普里莱普', source='pelagonia')
    # The restored court and later local governors controlled different
    # parts of Thessaly. Do not resurrect the old theme of Hellas here.
    thessaly = hellas | (nicopolis & p((21.21, 40.46), (21.71, 39.21), (23.61, 38.82), (24, 40.55)))
    epirus = (nicopolis | dyrrhachion) - thessaly
    local(1333, 1348, '色萨利', 'Thessalia', thessaly, source='thessaly')
    local(1340, 1348, '伊庇鲁斯', 'Epeiros', epirus, source='thessaly')
    local(1373, 1395, '色萨利', 'Thessalia', thessaly, kind='地区', source='thessaly_late')
    local(1262, 1349, '摩里亚', 'Moreas', peloponnese, '米斯特拉斯', source='mystras')
    local(1349, fall, '摩里亚', 'Moreas', peloponnese, '米斯特拉斯', '专制公国', 'morea')
    local(1354, fall, '色雷斯沿海', 'Thrake', thrace, kind='地区')

    # These are distinct polities, never districts subordinate to Nicaea.
    # Keep their territories and their colour independent until restoration.
    restored = 'constantinople:17'
    hinterland = p((16, 37), (25, 37), (25.1, 43.2), (16, 44))
    port = thessalonike | strymon
    atlas.add(1205, 1224, '伊庇鲁斯', '本土', 'Epeiros', hinterland, 'heirs', court='i')
    atlas.add(1224, 1230, '伊庇鲁斯', '本土', 'Epeiros', hinterland - port, 'heirs', court='i')
    atlas.add(1224, 1230, '塞萨洛尼基', '辖地', 'Thessalonike', port, 'heirs', court='i')
    atlas.add(1230, restored, '伊庇鲁斯', '本土', 'Epeiros', hinterland, 'heirs', court='i')
    pontus = p((29, 39), (43, 38), (43, 46), (29, 46))
    atlas.add(sack, restored, '特拉比松', '本土', 'Trapezous', pontus, 'heirs', court='t')


def islands(atlas):
    p = atlas.polygon
    def theme(a, b, name, latin, mask, source='basil', **opts):
        atlas.add(a, b, name, '军区', latin, mask, source, court='e', minimum=240,
                  required=False, **opts)

    theme(820, 827, '克里特', 'Krete', [108])
    theme(961, 'constantinople:8', '克里特', 'Krete', [108], seat='汉达克斯')
    theme(965, 1184, '塞浦路斯', 'Kypros', [114], seat='尼科西亚')
    crimea = p((31.8, 44.08), (34, 43.7), (38, 44.59), (38, 47.73), (31.47, 47.32))
    atlas.add(395, 833, '克里米亚南岸', '据点', 'Cherson', crimea, 'cherson', court='e',
              note='东罗马在黑海北岸的港口与驻地。赫尔松军区在九世纪成立。')
    theme(833, 'constantinople:8', '赫尔松', 'Cherson', crimea, seat='赫尔松')
    sicily = p((11.24, 35.37), (14.26, 35.08), (15.8, 37.1), (15.62, 38.24), (15.35, 38.8),
               (13.47, 38.9), (11.42, 37.89))
    south = p((13.64, 38.89), (15.35, 38.8), (15.62, 38.24), (15.8, 37.1),
              (18.84, 39.12), (18.8, 40.53), (17.25, 42.05), (15.09, 43.05), (13.81, 42.15))
    calabria, apulia = cut(south, p((13.56, 37.12), (13.55, 39.98), (15.35, 40.16),
        (15.89, 40.21), (16.41, 40.12), (17.34, 39.47), (17.98, 37.16)))
    lucania, lombardy = cut(apulia, p((14.69, 39.74), (14.82, 40.9), (15.49, 40.84),
        (16.24, 40.47), (16.77, 40.31), (16.91, 39.56), (15.2, 39.3)))
    theme(687, 751, '西西里', 'Sikelia', sicily, 'italy', seat='叙拉古')
    theme(751, 902, '西西里', 'Sikelia', unite(calabria, sicily), 'italy')
    theme(892, 965, '伦巴第', 'Langobardia', apulia, 'italy', seat='巴里')
    theme(902, 965, '卡拉布里亚', 'Kalabria', calabria, 'italy', seat='雷焦')
    for start, end, areas in [(965, 1042, [(apulia, '伦巴第', 'Langobardia')]),
                              (1042, 'hikanatoi:2', [(lombardy, '伦巴第', 'Langobardia'),
                                                     (lucania, '卢卡尼亚', 'Loukania')])]:
        for area, name, latin in [*areas, (calabria, '卡拉布里亚', 'Kalabria')]:
            theme(start, end, name, latin, area, 'italy', parent='意大利总督区')


def themes(atlas):
    asia(atlas)
    europe(atlas)
    islands(atlas)
