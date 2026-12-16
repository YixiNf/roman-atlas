"""The late Roman dioceses and the two western exarchates.

The first table keys to the Verona period (DARMC layer 15), the second
to the eastern provinces c. 500 (layer 16). Parent changes do not depend
on the order in which the original features happened to be downloaded.
"""

VERONA = {
    '不列颠': [(96, '不列颠诸省', 'Britanniae')],
    '高卢': [
        (75, '格赖安与佩尼恩阿尔卑斯', 'Alpes Graiae et Poeninae'),
        (87, '第一卢格杜努姆', 'Lugdunensis I'), (88, '塞夸尼亚', 'Sequania'),
        (91, '第二卢格杜努姆', 'Lugdunensis II'), (92, '第一比利时', 'Belgica I'),
        (93, '第一日耳曼尼亚', 'Germania I'), (94, '第二比利时', 'Belgica II'),
        (95, '第二日耳曼尼亚', 'Germania II')],
    '维埃纳': [
        (56, '第二纳尔博', 'Narbonensis II'), (62, '滨海阿尔卑斯', 'Alpes Maritimae'),
        (63, '第一纳尔博', 'Narbonensis I'), (66, '九族之地', 'Novempopulana'),
        (78, '维埃纳', 'Viennensis'), (83, '第一阿基坦', 'Aquitania I'), (84, '第二阿基坦', 'Aquitania II')],
    '西班牙': [
        (14, '廷吉斯毛里塔尼亚', 'Mauretania Tingitana'), (25, '贝提卡', 'Baetica'),
        (43, '卢西塔尼亚', 'Lusitania'), (48, '新迦太基', 'Carthaginiensis'),
        (61, '塔拉科', 'Tarraconensis'), (69, '加利西亚', 'Gallaecia')],
    '意大利北部': [
        (67, '科蒂安阿尔卑斯', 'Alpes Cottiae'), (77, '埃米利亚与利古里亚', 'Aemilia et Liguria'),
        (80, '威尼提亚与伊斯特里亚', 'Venetia et Histria'), (90, '雷蒂亚', 'Raetia')],
    '罗马近郊': [
        (18, '西西里', 'Sicilia'), (31, '卢卡尼亚与布鲁提乌姆', 'Lucania et Bruttii'),
        (34, '撒丁', 'Sardinia'), (35, '坎帕尼亚', 'Campania'), (39, '阿普利亚与卡拉布里亚', 'Apulia et Calabria'),
        (46, '科西嘉', 'Corsica'), (55, '弗拉米尼亚与皮凯努姆', 'Flaminia et Picenum'),
        (60, '图西亚与翁布里亚', 'Tuscia et Umbria')],
    '阿非利加': [
        (4, '的黎波里塔尼亚', 'Tripolitana'), (7, '拜占凯纳', 'Byzacena'),
        (8, '军管努米底亚', 'Numidia Militiana'), (10, '锡提菲斯毛里塔尼亚', 'Mauretania Sitifensis'),
        (12, '凯撒里亚毛里塔尼亚', 'Mauretania Caesariensis'), (13, '奇尔塔努米底亚', 'Numidia Cirtensis'),
        (15, '阿非利加', 'Africa Proconsularis')],
    '潘诺尼亚': [
        (72, '达尔马提亚', 'Dalmatia'), (76, '下潘诺尼亚', 'Pannonia Inferior'),
        (79, '萨维亚', 'Savia'), (82, '内陆诺里库姆', 'Noricum Mediterraneum'),
        (85, '瓦勒里亚', 'Valeria'), (86, '上潘诺尼亚', 'Pannonia Superior'),
        (89, '沿河诺里库姆', 'Noricum Ripense')],
    '马其顿': [
        (9, '克里特', 'Creta'), (22, '亚该亚', 'Achaia'), (28, '旧伊庇鲁斯', 'Epirus Vetus'),
        (29, '色萨利', 'Thessalia'), (42, '新伊庇鲁斯', 'Epirus Nova'), (44, '马其顿', 'Macedonia')],
    '达契亚': [
        (50, '普雷瓦利塔纳', 'Praevalitana'), (53, '达尔达尼亚', 'Dardania'),
        (58, '内陆达契亚', 'Dacia Mediterranea'), (70, '上默西亚', 'Moesia Superior'),
        (71, '沿河达契亚', 'Dacia Ripensis')],
    '色雷斯': [
        (47, '罗多彼', 'Rhodope'), (52, '欧罗巴', 'Europa'), (57, '色雷斯', 'Thracia'),
        (59, '海蒙图斯', 'Haemimontus'), (74, '下默西亚', 'Moesia Inferior'), (81, '小斯基泰', 'Scythia')],
    '亚细亚': [
        (17, '群岛', 'Insulae'), (23, '卡里亚', 'Caria'), (24, '吕基亚与潘菲利亚', 'Lycia et Pamphylia'),
        (30, '亚细亚', 'Asia'), (32, '吕底亚', 'Lydia'), (33, '皮西迪亚', 'Pisidia'),
        (36, '第一弗里吉亚', 'Phrygia I'), (40, '第二弗里吉亚', 'Phrygia II'), (97, '赫勒斯滂', 'Hellespontus')],
    '本都': [
        (49, '加拉太', 'Galatia'), (51, '卡帕多西亚', 'Cappadocia'), (54, '比提尼亚', 'Bithynia'),
        (64, '小亚美尼亚', 'Armenia Minor'), (65, '帕夫拉戈尼亚', 'Paphlagonia'),
        (68, '狄奥斯本都', 'Diospontus'), (73, '波勒蒙本都', 'Pontus Polemoniacus')],
    '东方': [
        (11, '巴勒斯坦', 'Palaestina'), (16, '阿拉伯', 'Arabia'), (19, '腓尼基', 'Phoenice'),
        (20, '黎巴嫩', 'Augusta Libanensis'), (21, '塞浦路斯', 'Cyprus'),
        (26, '科埃勒叙利亚', 'Syria Coele'), (27, '伊苏里亚', 'Isauria'), (37, '奥斯若恩', 'Osrhoene'),
        (38, '奇里乞亚', 'Cilicia'), (41, '幼发拉底', 'Augusta Euphratensis'), (45, '美索不达米亚', 'Mesopotamia')],
    '埃及': [
        (1, '底比斯', 'Thebais'), (2, '下利比亚', 'Libya Inferior'), (3, '上利比亚', 'Libya Superior'),
        (5, '约维亚埃及', 'Aegyptus Iovia'), (6, '赫库利亚埃及', 'Aegyptus Herculia')]
}

EAST = {
    '达契亚': [
        (147, '达尔达尼亚', 'Dardania'), (148, '普雷瓦利塔纳', 'Praevalitana'),
        (151, '内陆达契亚', 'Dacia Mediterranea'), (155, '沿河达契亚', 'Dacia Ripensis'),
        (156, '第一默西亚', 'Moesia I'), (157, '第二潘诺尼亚', 'Pannonia II')],
    '马其顿': [
        (108, '克里特', 'Creta'), (116, '希腊', 'Hellas'), (122, '旧伊庇鲁斯', 'Epirus Vetus'),
        (125, '色萨利', 'Thessalia'), (136, '新伊庇鲁斯', 'Epirus Nova'),
        (137, '第一马其顿', 'Macedonia I'), (139, '第二马其顿', 'Macedonia II')],
    '色雷斯': [
        (140, '罗多彼', 'Rhodope'), (146, '欧罗巴', 'Europa'), (150, '色雷斯', 'Thracia'),
        (152, '海蒙图斯', 'Haemimontus'), (158, '第二默西亚', 'Moesia II'), (161, '小斯基泰', 'Scythia')],
    '亚细亚': [
        (111, '群岛', 'Insulae'), (115, '吕基亚', 'Lycia'), (117, '卡里亚', 'Caria'),
        (118, '潘菲利亚', 'Pamphylia'), (123, '吕底亚', 'Lydia'), (124, '亚细亚', 'Asia'),
        (126, '皮西迪亚', 'Pisidia'), (129, '吕考尼亚', 'Lycaonia'), (130, '帕卡提亚弗里吉亚', 'Phrygia Pacatiana'),
        (133, '赫勒斯滂', 'Hellespontus'), (134, '萨卢塔里斯弗里吉亚', 'Phrygia Salutaris')],
    '本都': [
        (132, '第二卡帕多西亚', 'Cappadocia II'), (135, '第二加拉太', 'Galatia II'),
        (142, '比提尼亚', 'Bithynia'), (143, '第一加拉太', 'Galatia I'), (144, '第二亚美尼亚', 'Armenia II'),
        (145, '第一卡帕多西亚', 'Cappadocia I'), (149, '霍诺里亚', 'Honorias'),
        (153, '帕夫拉戈尼亚', 'Paphlagonia'), (154, '海伦本都', 'Helenopontus'),
        (159, '波勒蒙本都', 'Pontus Polemoniacus'), (160, '第一亚美尼亚', 'Armenia I')],
    '东方': [
        (106, '第三巴勒斯坦', 'Palaestina III'), (107, '第一巴勒斯坦', 'Palaestina I'),
        (109, '第二巴勒斯坦', 'Palaestina II'), (110, '阿拉伯', 'Arabia'),
        (112, '沿海腓尼基', 'Phoenice Maritima'), (113, '黎巴嫩腓尼基', 'Phoenice Libanensis'),
        (114, '塞浦路斯', 'Cyprus'), (119, '第一叙利亚', 'Syria I'), (120, '第二叙利亚', 'Syria II'),
        (121, '伊苏里亚', 'Isauria'), (127, '第一奇里乞亚', 'Cilicia I'), (128, '第二奇里乞亚', 'Cilicia II'),
        (131, '奥斯若恩', 'Osrhoene'), (138, '幼发拉底', 'Euphratensis'), (141, '美索不达米亚', 'Mesopotamia')],
    '埃及': [
        (98, '上底比斯', 'Thebais Superior'), (99, '下底比斯', 'Thebais Inferior'),
        (100, '阿卡迪亚', 'Arcadia'), (101, '下利比亚', 'Libya Inferior'), (102, '上利比亚', 'Libya Superior'),
        (103, '第二奥古斯塔姆尼卡', 'Augustamnica II'), (104, '埃及', 'Aegyptus'),
        (105, '第一奥古斯塔姆尼卡', 'Augustamnica I')]
}


def western(atlas, group, rows):
    """Notitia Dignitatum, Occ. I–III. Retain the outline of a group
    wherever the subdivisions are named but cannot be reliably located.
    The current western frontier then takes away each lost province."""
    stop = 'pro-patria-mori:5' if group == '不列颠' else 'pro-patria-mori:21'
    parent = {'维埃纳': '七省'}.get(group, group) + '管区'
    combined = {
        55: ('弗拉米尼亚与皮凯努姆诸省', 'Flaminia et Picenum'),
        77: ('埃米利亚与利古里亚诸省', 'Aemilia et Liguria'),
        90: ('雷蒂亚诸省', 'Raetia I et II'),
        91: ('卢格杜努姆第二至第四省', 'Lugdunensis II, III et Senonia'),
        96: ('不列颠诸省', 'Britanniae'),
    }
    renamed = {8: ('努米底亚', 'Numidia'), 76: ('第二潘诺尼亚', 'Pannonia II'),
               86: ('第一潘诺尼亚', 'Pannonia I'), 88: ('大塞夸尼亚', 'Maxima Sequanorum')}

    def put(name, native, mask, kind='行省'):
        atlas.add(395, stop, name, kind, native, mask, 'dioceses', parent=parent,
                  court='w', required=False, minimum=350 if key in (8, 10) else 0)

    for key, name, native in rows:
        if key == 13:  # joined to the other half of Numidia
            continue
        if key in combined:
            put(*combined[key], [key], '行省群')
        elif key == 48:
            coast = atlas.area(key)
            islands = atlas.polygon((.95, 38.4), (1.24, 39.8), (2.6, 40.3),
                                    (4.6, 40.45), (4.6, 38.1))
            put('巴利阿里群岛', 'Baleares', coast & islands)
            put(name, native, coast - islands)
        else:
            put(*renamed.get(key, (name, native)), [8, 13] if key == 8 else [key])


def armenia(atlas):
    """Novel 31 names the transferred towns. Use one cut for the cities
    moving from Pontus and one for the interior, then keep the shared
    contour when Maurice changes the numbering of the provinces."""
    p = atlas.polygon
    west = atlas.area(160)
    coast = atlas.area(159)
    helen = atlas.area(154)
    south = atlas.area(144)
    towns = p((35.4, 40.32), (35.88, 40.49), (36.68, 40.52),
              (36.84, 40.32), (37.18, 39.89), (36.5, 39.42), (35.52, 39.8))
    east = p((37.8, 41.9), (37.72, 40.81), (37.46, 40.33), (37.73, 39.93),
             (37.67, 39.52), (38.23, 38.85), (42.49, 38.66), (42.7, 42))
    first = (west | coast) & east
    second = (west - first) | ((helen | coast) & towns)
    # The old satrapies and the interior extended beyond the AD 500
    # province polygons. The dated political layer limits these masks.
    interior = p((38.24, 39.82), (39.15, 38.95), (40.18, 38.99),
                 (40.87, 39.31), (41.9, 39.45), (42.25, 40.42),
                 (41.48, 40.88), (40.29, 40.83))
    adjacent = atlas.area(144, 160, 159, 138, 141)
    first = first | (interior - adjacent)
    fourth = p((38.52, 39.06), (38.55, 38.09), (39.37, 37.9), (40.39, 37.96),
               (41.46, 37.82), (41.96, 38.55), (41.9, 39.45), (40.87, 39.31),
               (40.18, 38.99), (39.15, 38.95)) - adjacent - first

    def put(start, stop, name, native, mask, seat='', kind='行省'):
        atlas.add(start, stop, name, kind, native, mask, 'novel31' if start == 536 else 'armenia',
                  court='e', seat=seat, required=False)

    put(536, 680, '海伦本都', 'Helenopontus', helen - towns)
    put(536, 680, '波勒蒙本都', 'Pontus Polemoniacus', coast - first - towns)
    put(536, 591, '第一亚美尼亚', 'Armenia I', first, '查士丁尼奥波利斯')
    put(536, 680, '第二亚美尼亚', 'Armenia II', second, '塞巴斯提亚')
    put(536, 591, '第三亚美尼亚', 'Armenia III', south, '梅利特内')
    put(536, 591, '第四亚美尼亚', 'Armenia IV', fourth, '马尔提罗波利斯')
    put(591, 680, '第一亚美尼亚', 'Armenia I', south, '梅利特内')
    put(591, 650, '大亚美尼亚', 'Armenia Magna', first)
    put(591, 640, '第四亚美尼亚诸省', 'Armenia IV et Armenia Iustiniana', fourth, kind='行省群')


def late(atlas):
    add = atlas.add
    # Claim the urban peninsula only once. Old Byzantion belonged to
    # Europa on the tetrarchic sheet. The new capital has its own entry.
    add(330, 'constantinople:8', '君士坦丁堡', '首都辖区', 'Konstantinoupolis',
        atlas.capital, 'capital', court='re', minimum=1)
    add('constantinople:17', 'hymn-136:18', '君士坦丁堡', '首都辖区', 'Konstantinoupolis',
        atlas.capital, 'capital', court='ne', minimum=1)
    eastern_bank = atlas.polygon((41.25, 36.95), (43.9, 36.86), (44.26, 37.8),
                                (42.8, 38.39), (41.33, 38.36)) - atlas.upper_mesopotamia()
    add(299, 363, '底格里斯河东五地', '边地', 'Regiones Transtigritanae', eastern_bank,
        'trans', court='r', note='和约涉及的五地合示，具体边界尚无定论。')
    for group, rows in VERONA.items():
        if group in ('意大利北部', '罗马近郊'):
            periods = [(297, 337, '意大利'), (337, 395, group)]
        elif group in ('达契亚', '马其顿'):
            periods = [(297, 327, '默西亚'), (327, 395, group)]
        elif group == '埃及':
            periods = [(297, 381, '东方'), (381, 395, '埃及')]
        else:
            periods = [(297, 395, group)]
        for key, name, native in rows:
            if key == 52:
                for a, b, land in [(297, 330, atlas.area(key)), (330, 395, atlas.area(key) - atlas.capital)]:
                    add(a, b, name, '行省', native, land, 'tetrarchy', parent='色雷斯管区', court='r')
                continue
            if key == 45:
                add(297, 363, name, '行省', native, atlas.upper_mesopotamia(), 'nisibis',
                    parent='东方管区', court='r', seat='尼西比斯')
                add(363, 395, name, '行省', native, [key], 'nisibis', parent='东方管区', court='r')
                continue
            for start, stop, label in periods:
                add(start, stop, name, '行省群' if key == 96 else '行省', native, [key], 'tetrarchy',
                    parent=label + '管区', court='rwe', required=False, minimum=350 if key == 10 else 0)
        if group not in EAST:
            western(atlas, group, rows)

    for group, rows in EAST.items():
        for key, name, native in rows:
            # The court in Constantinople could not administer the whole
            # historical extent of each province during the Persian occupation.
            if key == 157:
                # A sliver east of the political border is not evidence
                # for a second Pannonia II before the transfer of Sirmium.
                continue
            land = atlas.area(key) - atlas.capital if key == 146 else [key]
            add(395, 535, name, '行省', native, land, 'east', parent=group + '管区',
                court='e', required=False, minimum=350 if key == 131 else 0)
            stop = {'达契亚': 615, '马其顿': 680, '本都': 680, '亚细亚': 680,
                    '色雷斯': 680, '东方': 645, '埃及': 642}[group]
            if key in (144, 154, 159, 160):
                stop = 536
            if key in (114, 121, 127, 128):
                stop = 649
            if key == 108:
                stop = 820
            if key in (101, 102):
                # Libyan provinces in the diocese of Egypt did not share
                # the Nile delta's occupation and evacuation dates.
                periods = [(535, 643)]
            elif group == '埃及':
                periods = [(535, 'nineveh:6'), ('nineveh:16', 'nineveh:25')]
            elif group == '东方' and key not in (114, 121, 127, 128):
                periods = [(535, 'nineveh:4' if key in (106, 107, 109) else 614), (629, stop)]
            else:
                periods = [(535, stop)]
            for a, b in periods:
                add(a, b, name, '行省', native, land, 'east', court='e', required=False,
                    minimum=350 if key in (104, 131) else 0)
    armenia(atlas)

    # The exarchates were offices of the later sixth century. Reconquest
    # alone did not turn an imperial possession into an exarchate.
    italy = atlas.area(31, 35, 39, 55, 60, 67, 77, 80)
    add('belisarius:9', 554, '意大利', '收复区', 'Italia', italy, 'sanction', court='e',
        note='哥特战争期间的实际控制区。罗马城等地随战局数次易手。')
    add(554, 584, '意大利', '大区', 'Praefectura Italiae', italy, 'exarch', court='e', seat='拉文纳')
    add(584, 751, '拉文纳', '总督区', 'Exarchatus Italiae', italy, 'exarch', court='e', seat='拉文纳')
    naples = atlas.area(35) & atlas.polygon((13.7, 41.21), (14.48, 41.2), (15, 40.95),
                                           (15, 39.98), (13.65, 40.04))
    add(751, 755, '罗马', '地方辖区', 'Roma', atlas.area(35, 60, 55) - naples, 'exarch', court='e',
        minimum=200, note='拉文纳总督区瓦解后，罗马城一带逐渐转入教宗管辖。')
    add(751, 763, '那不勒斯', '地方辖区', 'Neapolis', naples, 'exarch', court='e',
        minimum=200, note='拉文纳失守后，那不勒斯继续由当地公爵管理。')
    add('belisarius:8', 687, '西西里', '行省', 'Sicilia', [18], 'east', court='e', seat='叙拉古')
    add(554, 625, '西班牙', '行省', 'Spania', [25, 48], 'exarch', court='e')
    dalmatia = atlas.area(72) - atlas.area(148, 156)
    add(536, 620, '达尔马提亚', '行省', 'Dalmatia', dalmatia, 'east', court='e')

    # Procopius places Hippo Regius and Calama in the larger sixth-century
    # Numidia. Keep the older, narrower line on the western Roman sheet.
    hippo = atlas.area(15) & atlas.polygon((6, 37.6), (8.45, 37.5), (8.55, 36.62),
                                          (8.98, 36.13), (8.7, 35.52), (6, 35.25))
    africa = [(atlas.area(15) - hippo, '阿非利加', 'Zeugitana'), ([7], '拜占凯纳', 'Byzacena'),
              ([4], '的黎波里塔尼亚', 'Tripolitana'), (atlas.area(8, 13) | hippo, '努米底亚', 'Numidia'),
              ([10], '锡提菲斯毛里塔尼亚', 'Mauretania Sitifensis'),
              ([12], '凯撒里亚毛里塔尼亚', 'Mauretania Caesariensis'), ([34, 46], '撒丁', 'Sardinia')]
    add('belisarius:5', 'belisarius:7', '迦太基', '收复区', 'Carthago', [15, 7, 13],
        'africa', court='e', note='贝利撒留进入迦太基，汪达尔国王尚未投降。')
    for mask, name, native in africa:
        for a, b, parent in [('belisarius:7', 591, '非洲大区'), (591, 698, '非洲总督区')]:
            add(a, b, name, '行省', native, mask, 'numidia' if native == 'Numidia' else 'africa',
                parent=parent, court='e', required=False, minimum=350 if native == 'Mauretania Sitifensis' else 0)
    add(698, 900, '撒丁', '地方辖区', 'Sardinia', [34], 'sardinia', court='e',
        note='迦太基陷落后，撒丁仍与东罗马保持联系，地方长官逐渐独立。')
