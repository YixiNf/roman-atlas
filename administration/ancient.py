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
    add(-241, -42, '意大利', '本土', 'Italia', centre, 'early')
    province(-81, -42, '山南高卢', 'Gallia Cisalpina', po)
    add(-42, 1, '意大利', '本土', 'Italia', centre + po, 'rome')
    for number, name, latin, cells in italy:
        add(1, end, name, '本土分区', f'Regio {number} · {latin}', cells, 'rome', parent='意大利本土')

    province(-241, end, '西西里', 'Sicilia', [173], '叙拉古', source='early')
    province(-227, end, '撒丁与科西嘉', 'Sardinia et Corsica', [186], source='early')
    tarraco = [212, 175, 177, 179, 180]
    province(-197, -27, '近西班牙', 'Hispania Citerior', tarraco)
    province(-197, -27, '远西班牙', 'Hispania Ulterior', [181, 194])
    province(-27, end, '塔拉科西班牙', 'Hispania Tarraconensis', tarraco, '塔拉科', short='塔拉科')
    province(-27, end, '贝提卡', 'Baetica', [181], '科尔多瓦')
    province(-27, end, '卢西塔尼亚', 'Lusitania', [194], '奥古斯塔·埃梅里塔')

    province(-148, -27, '马其顿', 'Macedonia', [196, 184])
    # Project the later Danubian districts back to the withdrawal. Take
    # them out of *all* adjoining provinces, including Thrace.
    south = atlas.area(58, 71)
    province(-27, 'aurelianus:16', '马其顿', 'Macedonia', [196], '塞萨洛尼基')
    province('aurelianus:16', end, '马其顿', 'Macedonia', atlas.area(196) - south, '塞萨洛尼基')
    province(-27, 67, '亚该亚', 'Achaia', [184], '科林斯')
    province(73, end, '亚该亚', 'Achaia', [184], '科林斯')
    africa = [163, 165, 172]
    province(-146, -46, '阿非利加', 'Africa', africa, '乌提卡')
    province(-46, -27, '旧阿非利加', 'Africa Vetus', africa, '乌提卡')
    province(-46, -36, '新阿非利加', 'Africa Nova', [170])
    province(-27, -25, '阿非利加', 'Africa Proconsularis', africa)
    province(-25, 198, '阿非利加', 'Africa Proconsularis', africa + [170])
    province(198, end, '阿非利加', 'Africa Proconsularis', africa, '迦太基')
    province(198, end, '努米底亚', 'Numidia', [170], '奇尔塔', source='reform')
    # The partition followed the campaign of 42 and was complete by 45.
    province(43, end, '廷吉斯毛里塔尼亚', 'Mauretania Tingitana', [171], '廷吉斯', short='廷吉斯', source='mauretania')
    province(43, end, '凯撒里亚毛里塔尼亚', 'Mauretania Caesariensis', [168], '凯撒里亚', source='mauretania')

    province(-120, -27, '山外高卢', 'Gallia Transalpina', [217])
    add(-50, -27, '长发高卢', '征服区', 'Gallia Comata', [222, 228, 229, 230, 233, 231, 235, 236], 'early')
    province(-27, end, '纳尔博高卢', 'Gallia Narbonensis', [217], '纳尔博')
    province(-27, end, '卢格杜努姆高卢', 'Gallia Lugdunensis', [228, 229, 230], '卢格杜努姆', short='卢格杜努姆')
    province(-27, end, '阿基坦', 'Aquitania', [222])
    province(-27, 90, '比利时高卢', 'Gallia Belgica', [233, 231, 235, 236])
    province(90, end, '比利时高卢', 'Gallia Belgica', [233])
    for a, b in [(90, 'aurelianus:2'), ('aurelianus:13', end)]:
        province(a, b, '上日耳曼尼亚', 'Germania Superior', [231], '美因茨', short='上日耳曼')
    province(90, end, '下日耳曼尼亚', 'Germania Inferior', [235, 236], '科隆', short='下日耳曼')
    province(-14, end, '滨海阿尔卑斯', 'Alpes Maritimae', [206])
    province(63, end, '科蒂安阿尔卑斯', 'Alpes Cottiae', [208])
    province(43, end, '格赖安与佩尼恩阿尔卑斯', 'Alpes Graiae et Poeninae', [218], short='格赖安与佩尼恩')

    britain = atlas.area(232, 234, 237, 238)
    province(43, 213, '不列颠', 'Britannia', britain)
    # The Severan subdivision is attested, but its exact line is uncertain.
    york = atlas.polygon((-8, 53.38), (-3.2, 53.32), (-2.1, 53.37), (-1.2, 53.58), (2, 53.65), (2, 61), (-8, 61))
    province(213, end, '上不列颠', 'Britannia Superior', britain - york, '伦迪尼乌姆', source='reform')
    province(213, end, '下不列颠', 'Britannia Inferior', britain & york, '埃博拉库姆（约克）', source='reform')

    province(-15, end, '雷蒂亚', 'Raetia', [227])
    province(41, end, '诺里库姆', 'Noricum', [225])
    # Caesar's proconsular command preceded the Augustan province.
    add(-59, -27, '伊利里库姆', '总督辖区', 'Illyricum', [215], 'illyricum', court='r')
    province(-27, 9, '伊利里库姆', 'Illyricum', [215, 223, 224])
    province(9, end, '达尔马提亚', 'Dalmatia', [215], '萨洛纳')
    province(9, 106, '潘诺尼亚', 'Pannonia', [223, 224])
    province(106, end, '上潘诺尼亚', 'Pannonia Superior', [224], '卡农图姆')
    aquincum = atlas.polygon((18.63, 47.32), (18.87, 47.28), (19.13, 47.46),
                             (19.14, 47.65), (18.89, 47.8), (18.65, 47.7))
    province(106, end, '下潘诺尼亚', 'Pannonia Inferior', atlas.area(223) | aquincum, '阿昆库姆')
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

    province(-129, end, '亚细亚', 'Asia', [190, 192, 239], '以弗所')
    province(-74, -63, '比提尼亚', 'Bithynia', [210, 197])
    province(-63, end, '比提尼亚与本都', 'Bithynia et Pontus', [210, 197], '尼科米底亚')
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
    province(-64, -47, '奇里乞亚', 'Cilicia', [187], '塔尔苏斯')
    province(72, end, '奇里乞亚', 'Cilicia', [187], '塔尔苏斯')
    province(-58, -48, '塞浦路斯', 'Cyprus', [174])
    province(-30, end, '塞浦路斯', 'Cyprus', [174], '帕福斯')
    province(-74, -27, '昔兰尼', 'Cyrenaica', [162])
    province(-67, -27, '克里特', 'Creta', [166])
    province(-27, end, '克里特与昔兰尼', 'Creta et Cyrenaica', [166, 162], '戈尔廷')
    for a, b in [(-30, 'aurelianus:5'), ('aurelianus:9', end)]:
        province(a, b, '埃及', 'Aegyptus', [164], '亚历山大里亚')
    province(-64, 194, '叙利亚', 'Syria', [191], '安条克')
    syria = atlas.area(191)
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
    province(114, 118, '亚美尼亚', 'Armenia', conquests & north, source='trajan')
    province(116, 118, '美索不达米亚', 'Mesopotamia', conquests - north, source='trajan')
    province(198, end, '美索不达米亚', 'Mesopotamia', atlas.upper_mesopotamia() - syria, source='nisibis')
