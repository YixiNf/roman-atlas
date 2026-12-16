"""Republic and Principate. Numbers refer to DARMC layer 14, c. AD 117.

An earlier acquisition is not necessarily an organised province. Reassemble
the later cells where the distinction is known, leaving uncertain frontiers
or military occupations without a provincial assignment.
"""


def ancient(atlas):
    add = atlas.add
    end = 297

    def province(a, b, name, native, cells, seat='', *, short='', source=None):
        add(a, b, name, '行省', native, cells, source or ('early' if isinstance(b, int) and b < 1 else 'rome'),
            seat=seat, short=short, court='r')

    # Italia was not a province. The Augustan regiones were numbered
    # geographical units. Use the conventional names alongside the numerals.
    italy = [
        ('Ⅰ', '拉丁姆与坎帕尼亚', 'Latium et Campania', [188]),
        ('Ⅱ', '阿普利亚与卡拉布里亚', 'Apulia et Calabria', [189]),
        ('Ⅲ', '卢卡尼亚与布鲁提乌姆', 'Lucania et Bruttii', [185]),
        ('Ⅳ', '萨姆尼乌姆', 'Samnium', [195]),
        ('Ⅴ', '皮凯努姆', 'Picenum', [199]),
        ('Ⅵ', '翁布里亚', 'Umbria', [201]),
        ('Ⅶ', '伊特鲁里亚', 'Etruria', [193, 202]),
        ('Ⅷ', '埃米利亚', 'Aemilia', [207]),
        ('Ⅸ', '利古里亚', 'Liguria', [209]),
        ('Ⅹ', '威尼提亚与伊斯特里亚', 'Venetia et Histria', [220]),
        ('Ⅺ', '波河以北', 'Transpadana', [219]),
    ]
    centre = [i for _, _, _, cells in italy[:7] for i in cells]
    po = [207, 209, 219, 220]
    # The earliest Roman outline includes allied communities. Do not label
    # them as provinces or project the Augustan regions back into the wars.
    add(-750, -338, '罗马', '城邦', 'Roma', centre, 'early', minimum=1,
        note='仅示罗马城与邻近领地。当时尚无海外行省。')
    add(-338, -42, '意大利', '本土', 'Italia', centre, 'early',
        note='包括罗马公民居住地、殖民地和意大利盟邦。')
    add(-338, -81, '山南高卢', '征服区', 'Gallia Cisalpina', po, 'early',
        note='标示罗马在波河一带的据点与控制地。行省设立年代有争议。')
    province(-81, -42, '山南高卢', 'Gallia Cisalpina', po)
    add(-42, 1, '意大利', '本土', 'Italia', centre + po, 'rome')
    for number, name, latin, cells in italy:
        add(1, end, name, '本土分区', f'Regio {number} · {latin}', cells, 'rome', parent='意大利本土')

    add(-264, 'roma:12', '西西里', '战时据点', 'Sicilia', [173], 'punic', minimum=1,
        note='西西里战争中罗马掌握的港口与据点。和约尚未签订。')
    province('roma:12', -212, '西西里', 'Sicilia', [173], source='republic')
    province(-212, end, '西西里', 'Sicilia', [173], '叙拉古', source='early')
    add(-238, -227, '撒丁与科西嘉', '海外领地', 'Sardinia et Corsica', [186], 'republic',
        note='罗马先取得岛屿，后为两岛单设行省长官。')
    province(-227, end, '撒丁与科西嘉', 'Sardinia et Corsica', [186], source='early')
    tarraco = [212, 175, 177, 179, 180]
    add('carthage:4', -197, '伊比利亚', '征服区', 'Hispania', tarraco + [181, 194],
        'republic', minimum=1, note='战争期间由罗马将领分别统辖，公元前 197 年分设近、远两省。')
    province(-197, -27, '近西班牙', 'Hispania Citerior', tarraco)
    province(-197, -27, '远西班牙', 'Hispania Ulterior', [181, 194])
    province(-27, end, '塔拉科西班牙', 'Hispania Tarraconensis', tarraco, '塔拉科', short='塔拉科')
    province(-27, end, '贝提卡', 'Baetica', [181], '科尔多瓦')
    province(-27, end, '卢西塔尼亚', 'Lusitania', [194], '奥古斯塔·埃梅里塔')

    add(-167, -148, '马其顿', '四区', 'Macedonia', [196], 'early', required=False,
        note='皮德纳会战后王国分为四区，此处合示。')
    add(-167, -148, '伊庇鲁斯', '地区', 'Epirus', [184], 'early', required=False,
        note='合示罗马在希腊西北的控制地。')
    inland = thracian_coast(atlas)
    province(-148, -27, '马其顿', 'Macedonia', atlas.area(196, 184) | inland)
    # Project the later Danubian districts back to the withdrawal. Take
    # them out of *all* adjoining provinces, including Thrace.
    south = atlas.area(58, 71)
    province(-27, 'aurelianus:16', '马其顿', 'Macedonia', [196], '塞萨洛尼基')
    province('aurelianus:16', end, '马其顿', 'Macedonia', atlas.area(196) - south, '塞萨洛尼基')
    province(-27, 67, '亚该亚', 'Achaia', [184], '科林斯')
    add(67, 73, '亚该亚', '自由地区', 'Achaia', [184], 'achaia',
        note='尼禄宣布希腊自由，韦斯巴芗在位时恢复行省管治。')
    province(73, end, '亚该亚', 'Achaia', [184], '科林斯')
    africa = [163, 165, 172]
    province(-146, -46, '阿非利加', 'Africa', africa, '乌提卡')
    province(-46, -27, '旧阿非利加', 'Africa Vetus', africa, '乌提卡')
    province(-46, -27, '新阿非利加', 'Africa Nova', [170])
    province(-27, 198, '阿非利加', 'Africa Proconsularis', africa + [170])
    province(198, end, '阿非利加', 'Africa Proconsularis', africa, '迦太基')
    province(198, end, '努米底亚', 'Numidia', [170], '奇尔塔', source='reform')
    # The partition followed the campaign of 42 and was complete by 45.
    province(43, end, '廷吉斯毛里塔尼亚', 'Mauretania Tingitana', [171], '廷吉斯', short='廷吉斯', source='mauretania')
    province(43, end, '凯撒里亚毛里塔尼亚', 'Mauretania Caesariensis', [168], '凯撒里亚', source='mauretania')

    province(-120, -27, '山外高卢', 'Gallia Transalpina', [217])
    add('caeser:9', -27, '长发高卢', '征服区', 'Gallia Comata',
        [222, 228, 229, 230, 233, 231, 235, 236], 'gaul',
        note='阿莱西亚之战后，罗马先控制腹地，随后向北扩展。')
    province(-27, end, '纳尔博高卢', 'Gallia Narbonensis', [217], '纳尔博')
    province(-27, end, '卢格杜努姆高卢', 'Gallia Lugdunensis', [228, 229, 230], '卢格杜努姆', short='卢格杜努姆')
    province(-27, end, '阿基坦', 'Aquitania', [222])
    province(-27, 90, '比利时高卢', 'Gallia Belgica', [233, 231, 235, 236])
    province(90, end, '比利时高卢', 'Gallia Belgica', [233])
    for a, b in [(90, 'aurelianus:2'), ('aurelianus:13', end)]:
        province(a, b, '上日耳曼尼亚', 'Germania Superior', [231], '美因茨', short='上日耳曼')
    province(90, end, '下日耳曼尼亚', 'Germania Inferior', [235, 236], '科隆', short='下日耳曼')
    right_bank = atlas.polygon((6, 53.8), (6.2, 51.3), (7.35, 49.8),
                               (11.4, 49.28), (14.15, 52.3), (12, 55))
    add(6, 9, '莱茵河以东', '军事占领区', 'Germania', right_bank - atlas.area(231, 233, 235, 236, 227),
        'rhine', note='罗马在莱茵河以东设营驻军。公元 9 年瓦鲁斯战败，控制范围收缩。')
    province(-14, end, '滨海阿尔卑斯', 'Alpes Maritimae', [206])
    province(63, end, '科蒂安阿尔卑斯', 'Alpes Cottiae', [208])
    province(43, end, '格赖安与佩尼恩阿尔卑斯', 'Alpes Graiae et Poeninae', [218], short='格赖安与佩尼恩')

    britain = atlas.area(232, 234, 237, 238)
    province(43, 61, '不列颠', 'Britannia', britain, '科尔切斯特')
    province(61, 213, '不列颠', 'Britannia', britain)
    wall = atlas.polygon((-8, 54.8), (-4, 54.4), (-1.4, 54.65), (.8, 58), (-8, 59))
    add(84, 91, '不列颠北部', '战时据点', 'Caledonia', wall - britain, 'wall', court='r')
    add(142, 165, '安东尼长城', '边防区', 'Vallum Antonini', wall - britain, 'wall',
        parent='不列颠行省', court='r')
    # The Severan subdivision is attested, but its exact line is uncertain.
    york = atlas.polygon((-8, 53.38), (-3.2, 53.32), (-2.1, 53.37), (-1.2, 53.58), (2, 53.65), (2, 61), (-8, 61))
    province(213, end, '上不列颠', 'Britannia Superior', britain - york, '伦迪尼乌姆', source='reform')
    province(213, end, '下不列颠', 'Britannia Inferior', britain & york, '埃博拉库姆（约克）', source='reform')

    add(-15, 41, '雷蒂亚', '辖地', 'Raetia', [227], 'raetia', court='r',
        note='阿尔卑斯战役后由军政长官管理，建省时间有争议。')
    province(41, end, '雷蒂亚', 'Raetia', [227], source='raetia')
    add(-15, 41, '诺里库姆', '辖地', 'Noricum', [225], 'noricum', court='r')
    province(41, end, '诺里库姆', 'Noricum', [225])
    # Caesar's proconsular command preceded the Augustan province.
    littoral = atlas.polygon((17.95, 42.57), (20.16, 42.56), (20.39, 40.92),
                              (20.3, 40.1), (19.2, 39.85), (18.7, 41.12))
    add(-229, -167, '伊利里亚', '沿海据点', 'Illyricum', littoral, 'illyricum', court='r', minimum=80,
        note='合示罗马在亚得里亚海东岸控制的沿海据点。')
    add(-167, -59, '伊利里亚', '沿海辖地', 'Illyricum', [215], 'illyricum', court='r', minimum=350,
        note='合示罗马在亚得里亚海东岸的控制地，各地与罗马的关系不一。')
    add(-59, -27, '伊利里库姆', '总督辖区', 'Illyricum', [215], 'illyricum', court='r')
    province(-27, 9, '伊利里库姆', 'Illyricum', [215, 223, 224])
    province(9, end, '达尔马提亚', 'Dalmatia', [215], '萨洛纳')
    province(9, 106, '潘诺尼亚', 'Pannonia', [223, 224])
    province(106, end, '上潘诺尼亚', 'Pannonia Superior', [224], '卡农图姆')
    aquincum = atlas.polygon((18.63, 47.32), (18.87, 47.28), (19.13, 47.46),
                             (19.14, 47.65), (18.89, 47.8), (18.65, 47.7))
    province(106, end, '下潘诺尼亚', 'Pannonia Inferior', atlas.area(223) | aquincum, '阿昆库姆')
    add(-29, 6, '多瑙河南岸', '边地', 'Moesia', [213, 221], 'moesia', court='r')
    add(6, 46, '默西亚', '军管区', 'Moesia', [213, 221], 'moesia', court='r')
    province(46, 86, '默西亚', 'Moesia', [213, 221], source='moesia')
    for name, native, cell in [('上默西亚', 'Superior', 213), ('下默西亚', 'Inferior', 221)]:
        province(86, 'aurelianus:16', name, 'Moesia ' + native, [cell], source='rome')
        province('aurelianus:16', end, name, 'Moesia ' + native, atlas.area(cell) - south)
    province(46, 'aurelianus:16', '色雷斯', 'Thracia', [205], source='thrace')
    province('aurelianus:16', end, '色雷斯', 'Thracia', atlas.area(205) - south)
    province(106, 118, '达契亚', 'Dacia', [226], '萨尔米泽盖图萨')
    add(118, 'aurelianus:16', '达契亚诸省', '行省群', 'Dacia', [226], 'reform')
    add('aurelianus:16', end, '奥勒良达契亚', '行省', 'Dacia Aureliana',
        [58, 71], 'reform')

    asia = atlas.area(190, 192, 239)
    rhodes = asia & atlas.polygon((27.6, 36.42), (27.62, 35.81), (28.5, 35.81),
                                  (28.43, 36.52), (28.03, 36.5))
    province(-129, 73, '亚细亚', 'Asia', asia - rhodes, '以弗所', source='asia')
    province(73, end, '亚细亚', 'Asia', asia, '以弗所', source='asia')
    add(-164, 44, '罗得', '盟市', 'Rhodos', rhodes, 'rhodes',
        note='罗得与罗马结盟，保有本城的政制。')
    add(44, 53, '罗得岛', '辖地', 'Rhodos', rhodes, 'rhodes',
        note='克劳狄乌斯暂时收回了罗得的自治权。')
    add(53, 73, '罗得', '自由市', 'Rhodos', rhodes, 'liberties',
        note='尼禄为罗得人陈情，城邦恢复自治。')
    province(-74, -63, '比提尼亚', 'Bithynia', [210], source='bithynia')
    province(-63, 100, '比提尼亚与本都', 'Bithynia et Pontus', [210], '尼科米底亚')
    province(100, end, '比提尼亚与本都', 'Bithynia et Pontus', [210, 197], '尼科米底亚')
    galatia = [183, 198, 204]
    cappadocia = [200, 203, 211, 214]
    # Paphlagonia joined in 6 BC. Move Pamphylia and southern Pisidia
    # to the joint Lycian province in the early Flavian period.
    province(-25, -6, '加拉太', 'Galatia', [183, 198, 178, 182], '安居拉', source='galatia')
    province(-6, 72, '加拉太', 'Galatia', galatia + [178, 182], '安居拉', source='galatia')
    province(17, 72, '卡帕多西亚', 'Cappadocia', cappadocia, '凯撒里亚', source='cappadocia')
    province(72, 113, '加拉太与卡帕多西亚', 'Galatia et Cappadocia', galatia + cappadocia)
    province(113, end, '加拉太', 'Galatia', galatia, '安居拉')
    province(113, end, '卡帕多西亚', 'Cappadocia', cappadocia, '凯撒里亚')
    province(43, 72, '吕基亚', 'Lycia', [176], source='lycia')
    province(72, end, '吕基亚与潘菲利亚', 'Lycia et Pamphylia', [176, 178, 182], source='lycia')
    province(-64, -44, '奇里乞亚', 'Cilicia', [187], '塔尔苏斯', source='cilicia')
    plain = atlas.area(187) & atlas.polygon((34.2, 36), (34.32, 36.64), (34.76, 37.23),
                                           (35.3, 38.12), (37, 38), (37, 35.4))
    add(-44, 72, '平地奇里乞亚', '辖地', 'Cilicia Pedias', plain, 'cilicia',
        parent='叙利亚行省', note='平原地区曾由叙利亚总督管辖。公元 72 年与西部山地合为一省。')
    add(-44, 72, '山地奇里乞亚', '地区', 'Cilicia Tracheia', atlas.area(187) - plain, 'cilicia',
        note='沿海和山地曾由多位地方君主分治。')
    province(72, end, '奇里乞亚', 'Cilicia', [187], '塔尔苏斯')
    add(-58, -47, '塞浦路斯', '辖地', 'Cyprus', [174], 'cyprus', parent='奇里乞亚行省')
    province(-30, end, '塞浦路斯', 'Cyprus', [174], '帕福斯')
    add(-96, -74, '昔兰尼', '遗赠领地', 'Cyrenaica', [162], 'cyrene')
    province(-74, -27, '昔兰尼', 'Cyrenaica', [162])
    add(-96, -30, '马尔马里卡', '地区', 'Marmarica', atlas.area(164) & atlas.polygon(
        (21, 34), (25.15, 33.86), (25.2, 29.6), (21, 29.2)), 'marmarica',
        note='昔兰尼与埃及之间的沿海地带，行政关系曾有变化。')
    province(-67, -27, '克里特', 'Creta', [166], source='crete')
    province(-27, end, '克里特与昔兰尼', 'Creta et Cyrenaica', [166, 162], '戈尔廷')
    for a, b in [(-30, 'aurelianus:5'), ('aurelianus:9', end)]:
        province(a, b, '埃及', 'Aegyptus', [164], '亚历山大里亚')
    province(-64, 17, '叙利亚', 'Syria', [191], '安条克')
    # The east side of the Palmyrene oasis lies outside the early sheet.
    # Keep the same inclusion when Syria is divided under the Severans.
    oasis = atlas.polygon((37.26, 34.68), (38.12, 34.98), (38.61, 34.83),
                          (38.83, 34.46), (38.55, 34.21), (37.7, 34.03), (37.18, 34.19))
    syria = atlas.area(191) | oasis
    province(17, 194, '叙利亚', 'Syria', syria, '安条克', source='palmyra')
    phoenice = atlas.polygon((32, 31), (41, 31), (41, 34.9), (38.4, 35.08), (36.7, 34.97),
                             (35.85, 34.85), (32, 34.85))
    province(194, end, '科埃勒叙利亚', 'Syria Coele', syria - phoenice, '安条克', source='reform')
    province(194, end, '腓尼基叙利亚', 'Syria Phoenice', syria & phoenice, '推罗', source='reform')
    for a, b in [(6, 41), (44, 135)]:
        province(a, b, '犹太', 'Iudaea', [167], '滨海凯撒里亚')
    province(135, end, '叙利亚巴勒斯坦', 'Syria Palaestina', [167], '滨海凯撒里亚', short='巴勒斯坦')
    province(106, end, '阿拉伯', 'Arabia Petraea', [169], '博斯拉')
    conquests = atlas.area(216)
    north = atlas.polygon((36, 38), (39.1, 38.45), (40.8, 38.15), (42.3, 37.5),
                          (43.3, 37.25), (46, 37.6), (50, 41), (50, 47), (36, 47))
    highlands = north - atlas.area(*cappadocia, 210, *galatia, 187) - syria
    add(60, 63, '亚美尼亚', '争夺区', 'Armenia', highlands, 'arsacid',
        note='罗马和安息争夺王位人选。63 年双方议和，承认提里达梯的王位。')
    province(114, 118, '亚美尼亚', 'Armenia', highlands, source='trajan')
    add(114, 116, '两河上游', '军事占领区', 'Mesopotamia', conquests - north, 'trajan',
        note='图拉真东征中先后控制的地区，尚未按行省标示。')
    province(116, 118, '美索不达米亚', 'Mesopotamia', conquests - north, source='trajan')
    downstream = atlas.polygon((39.6, 34.6), (41.3, 35.45), (43.67, 36.45), (46, 36.43),
                               (49.65, 33.27), (49.34, 29.61), (45.18, 29), (41, 31.6))
    add(116, 118, '两河下游', '军事占领区', 'Babylonia', downstream - conquests - syria,
        'trajan', note='图拉真军队进入泰西封并南下。这里仅标出短期占领范围。')
    upper = atlas.upper_mesopotamia() - syria
    for year in (165, 198, 283):
        add(year, year + 1, '泰西封一带', '短期占领区', 'Ctesiphon',
            downstream - upper - syria, 'ctesiphon',
            note='罗马军队短暂攻入泰西封。两河下游没有并入北方行省。')
    province(198, end, '美索不达米亚', 'Mesopotamia', upper, source='nisibis')
    osrhoene = atlas.area(37) - upper - syria - atlas.area(187, *cappadocia)
    add(198, 214, '奥斯若恩', '地区', 'Osrhoene', osrhoene, 'edessa',
        note='罗马控制外围，埃德萨仍保留地方王室。')
    add(214, end, '奥斯若恩', '行省', 'Osrhoene', osrhoene, 'edessa', minimum=350,
        note='卡拉卡拉废黜当地国王后，罗马加强直接统治，王号仍曾短暂恢复。')


def thracian_coast(atlas):
    """Separate the coast from the inland client and the Bosporus enclave.

    A coastal strip already appears in the political map before Claudius.
    Apply the 117 province only after annexation. The two smaller cities
    are schematic territories around Abdera and Maroneia.
    """
    p = atlas.polygon
    # The western lobe of the AD 117 province lies well inland. It
    # should not light up when selecting the earlier Aegean coastline.
    thrace = atlas.area(205)
    inland = thrace & p((20, 40.6), (23.68, 40.64), (23.9, 43.8), (20, 44))
    coast = thrace - inland
    chersonese = coast & p((25.88, 40.07), (26.51, 40.62), (26.83, 40.65),
                           (27.15, 40.55), (26.52, 39.87))
    cities = p((24.77, 40.72), (24.87, 41.04), (25.14, 41.06), (25.21, 40.91),
               (25.34, 41.01), (25.62, 41.01), (25.78, 40.75), (25.19, 40.65)) & coast
    strip = coast - chersonese - cities
    add = atlas.add
    add(-167, -148, '色雷斯沿海', '地区', 'Thracia', strip, 'coast')
    add(-148, -27, '色雷斯沿海', '辖地', 'Thracia', strip, 'coast',
        parent='马其顿行省', note='马其顿总督的管辖范围一度东伸到海峡。沿海自由市另享自治。')
    add(-27, 46, '色雷斯沿海', '地区', 'Thracia', strip, 'coast',
        note='沿海各地与罗马的关系不尽相同，当时尚未统一设省。')
    add(-27, 46, '色雷斯西部内陆', '边地', 'Thracia', inland, 'moesia')
    add(-167, 46, '阿布德拉与马罗尼亚', '自由市', 'Abdera et Maroneia', cities, 'coast',
        minimum=1, note='两座希腊城邦享有自治权。市境合示。')
    add(-167, -30, '色雷斯切索尼斯', '地区', 'Chersonesus Thracica', chersonese,
        'coast', minimum=1)
    add(-30, -12, '色雷斯切索尼斯', '私人领地', 'Chersonesus Thracica', chersonese,
        'chersonese', minimum=1, note='亚克兴战役后，这片半岛一度成为阿格里帕的私人领地。')
    add(-12, 46, '色雷斯切索尼斯', '皇室领地', 'Chersonesus Thracica', chersonese,
        'chersonese', minimum=1, note='奥古斯都继承了阿格里帕在半岛的地产，交由代理人管理。')
    add(-167, 69, '拜占庭', '自由市', 'Byzantion', [197], 'byzantion', minimum=1)
    add(69, 100, '拜占庭', '城域', 'Byzantion', [197], 'byzantion', minimum=1,
        note='该城后来划入比提尼亚与本都，具体交接时间难定。')
    return inland
