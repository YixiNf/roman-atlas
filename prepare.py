"""Compile the Natural Earth physical layers and Cliopatria time slices in a shared Lambert grid."""
import sys, gzip, json, zipfile
from pathlib import Path
import numpy as np
import shapefile, shapely as geo
from shapely import geometry, ops
from pyproj import Proj

src = Path(sys.argv[1])
out = Path(__file__).parent/'data'
out.mkdir(exist_ok=True)
crs = '+proj=lcc +lat_1=31 +lat_2=49 +lat_0=40 +lon_0=18 +R=6371000 +units=km'
project = Proj(crs)
extent = (-5800,-3400,5800,3400)
clip = geometry.box(*extent)
region = geometry.box(-85, -3, 121, 77)

def layers(name, selector):
    archive = src/('land-full.zip' if name=='land' else name+'.zip')
    source = archive if archive.is_file() else src/('ne_10m_'+name)
    with shapefile.Reader(str(source)) as reader:
        for item in reader.iterShapeRecords(bbox=region.bounds):
            value = selector(item.record)
            if not value: continue
            raw = geometry.shape(item.shape.__geo_interface__)
            if not raw.is_valid: raw = geo.make_valid(raw)
            for piece in geo.get_parts(raw):
                if not region.intersects(piece): continue
                projected = ops.transform(project, piece.intersection(region))
                for part in geo.get_parts(projected.intersection(clip)):
                    if not part.is_empty: yield part, value

def coastline():
    land = list(layers('land',lambda p: 1))
    lakes = list(layers('lakes',lambda p: int('Reservoir' not in p.featurecla and p.scalerank<=8)))
    solid = geo.union_all([g for g,_ in land if g.area>3])
    solid = solid.difference(geo.union_all([g for g,_ in lakes if g.area>10]))
    return solid,land,lakes

def physical():
    import rasterio as rio
    from rasterio import features, warp
    from scipy import ndimage as nd
    grid = rio.transform.from_origin(-5800,3400,2,2)
    size = (3400,5800)
    solid,land,lakes = coastline()
    rivers = list(layers('rivers_lake_centerlines',lambda p: 10-p.scalerank if p.scalerank<8 else 0))
    print('Natural Earth features',len(land),len(lakes),len(rivers),flush=True)
    (src/'continent.wkb').write_bytes(solid.wkb)
    mask = features.rasterize(land+[(g,0) for g,_ in lakes],out_shape=size,transform=grid).astype(bool)
    streams = features.rasterize(rivers,out_shape=size,transform=grid,all_touched=True).astype('float32')/10
    streams = nd.gaussian_filter(streams,.6)
    near = nd.distance_transform_edt(~mask).astype('float32')
    edge = nd.distance_transform_edt(mask).astype('float32')
    elevation = np.empty(size,np.float32)
    with rio.open(src/'SR_HR.tif') as relief:
        warp.reproject(rio.band(relief,1), elevation,dst_transform=grid,dst_crs=crs,
                       resampling=warp.Resampling.bilinear,num_threads=3)
    # Cartographic tint from shaded relief, with a diffuse component for mountain belts.
    shades = (elevation-206)
    mass = nd.gaussian_filter(np.abs(shades),4)
    rng = np.random.default_rng(753)
    def grain(factor):
        a = rng.standard_normal((int(np.ceil(size[0]/factor)),int(np.ceil(size[1]/factor))),dtype=np.float32)
        return nd.zoom(a,factor,order=1)[:size[0],:size[1]] if factor!=1 else a
    texture = grain(1)*4.8 + grain(3)*2.25 + grain(14)*2.4 + grain(70)*1.5
    landtone = .82*shades - .59*mass + texture - 20*np.exp(-edge/4.5)
    ocean = 19*np.exp(-near/50)+11*np.exp(-near/9)+texture*.77
    # Three narrow contour strokes follow the coast. These are decorative, not bathymetry.
    for d in [5,10,17]:
        ocean -= np.maximum(0,1-np.abs(near-d)/1.25)*(19-d*.48)
    ocean -= 34*np.exp(-(near-1)*1.15)
    ocean += 4*grain(110)
    def layer(a,b,k,w):
        return np.clip(np.where(mask,a+landtone*k-w*streams,b+ocean),0,255).astype('uint8')
    with rio.open(src/'terrain.tif','w',driver='GTiff',width=size[1],height=size[0],count=3,
                  dtype='uint8',crs=crs,transform=grid) as dataset:
        dataset.write(layer(239,142,1.1,128),1)
        dataset.write(layer(228,179,1.14,64),2)
        dataset.write(layer(197,181,1.05,15),3)
    import rasterio.shutil
    with rio.open(src/'terrain.tif') as ds:
        rasterio.shutil.copy(ds,out/'terrain.webp',driver='WEBP',quality=88)
    print('Wrote projected relief',flush=True)

def path(g,precision=1):
    paths=[]
    for a in geo.get_parts(g):
        if a.geom_type!='Polygon' or a.area<3: continue
        for ring in [a.exterior,*a.interiors]:
            coords=np.asarray(ring.coords)[:-1]
            pts=np.rint(coords/precision).astype(int)
            paths.append('M'+' '.join('%d,%d'%(x,-y) for x,y in pts)+'Z')
    return ''.join(paths)

def territories():
    names={'Roman Kingdom':'r','Roman Republic':'r','Roman Empire':'r',
           'Eastern Roman Empire':'e','Western Roman Empire':'w','Byzantine Empire':'e',
           'Nicaean Empire':'n','Despotate of Epirus':'i','Empire of Trebizond':'t'}
    shore = geo.from_wkb((src/'continent.wkb').read_bytes()).intersection(geometry.box(-2600,-1940,3260,1980)).simplify(1.9)
    # Snap small mismatches at the digitized coastline to the same physical layer.
    rim = shore.difference(shore.buffer(-12,quad_segs=2))
    records=[]
    with zipfile.ZipFile(src/'clio.zip') as archive:
        for line in archive.open('cliopatria.geojson'):
            if not any(name.encode() in line[:240] for name in names): continue
            f=json.loads(line.strip().rstrip(b','))
            p=f['properties']
            if p['Name'] not in names: continue
            a,b=p['FromYear'],p['ToYear']
            code=names[p['Name']]
            if code in ('t','i') and a>1260: continue
            if code=='e' and 1204<=a<=1278: continue
            g=ops.transform(project,geometry.shape(f['geometry'])).buffer(0)
            # Smooth only small pixel steps of the source. Retain the full source intervals.
            tol=.8 if p['Area']<15000 else 3.7
            g=g.simplify(tol)
            if p['Area']>15000:
                g=g.union(g.buffer(9,quad_segs=2).intersection(rim)).intersection(shore)
            else: g=g.intersection(shore)
            shape=path(g.simplify(1.8 if p['Area']<15000 else 2.7))
            if not shape: raise RuntimeError((a,code))
            records.append([a,b,code,round(p['Area']),shape])
            if len(records)%50==0: print(len(records),flush=True)
    if len(records)<260: raise RuntimeError('Missing Cliopatria records')
    with gzip.open(out/'borders.gz','wt',compresslevel=9) as fp:
        json.dump(sorted(records),fp,separators=(',',':'))
    print('Stored',len(records),'records')

def powers():
    names = json.loads((out/'powers.json').read_text())
    shore = coastline()[0].simplify(3)
    # Limit soft activity shading to dry land. The crop covers the British
    # Isles and the paths from the Carpathians to North Africa.
    mask = shore.intersection(geometry.box(-2800,-850,850,2650))
    (out/'activity-land.gz').write_bytes(gzip.compress(path(mask).encode(),mtime=0))
    geo.prepare(shore)
    records = {}
    # Endpoints are inclusive. Keep the separate German kingdom until 962.
    limits = {'(Holy Roman Empire)':(962,1453), 'Latin Empire':(1204,1260),
              # Until the recovery of Constantinople these two are drawn
              # with Nicaea in the Roman succession layer.
              'Despotate of Epirus':(1261,1453), 'Empire of Trebizond':(1261,1453),
              'Ptolemaic Kingdom':(-753,-31), 'Carthage':(-753,-147),
              'Gallic Empire':(260,273),
              # Earlier activity is shown separately, without state borders.
              'Ripuarian Franks':(439,509), 'Salian Franks':(439,509),
              'Kingdom of Soissons':(476,485), 'Kingdom of Thuringia':(476,530),
              # From 750 the source folds the entire Pictish north into Dál Riata.
              'Dál Riata':(540,749)}
    with zipfile.ZipFile(src/'clio.zip') as archive:
        for line in archive.open('cliopatria.geojson'):
            if b'"Feature"' not in line[:35]: continue
            feature = json.loads(line.strip().rstrip(b','))
            p = feature['properties']
            name = p['Name']
            if p['Type']!='POLITY': continue
            # The 1453 Ottoman outline already includes the Morea. Retain
            # the peninsula containing Mystras from the last Roman slice.
            if name=='Byzantine Empire' and p['ToYear']==1452:
                name='Despotate of the Morea'
            if name not in names: continue
            first,last = limits.get(name,(-753,1453))
            a,b = max(first,p['FromYear']),min(last,p['ToYear'])
            if a>b: continue
            # The source groups Alexander's early conquests under the later dynasty.
            if name=='Ptolemaic Kingdom' and b<=-324: name='(Macedonian Empire)'
            shape = geometry.shape(feature['geometry'])
            if not shape.is_valid: shape=geo.make_valid(shape)
            if name=='Despotate of the Morea':
                shape=next(part for part in geo.get_parts(shape) if part.contains(geometry.Point(22.37,37.08)))
                a=b=1453
            if name=='Germiyanids':
                # Later source slices group unrelated eastern enclaves
                # with the western Anatolian lands around Kütahya.
                shape=geo.union_all([part for part in geo.get_parts(shape) if part.bounds[0]<32])
            if not shape.intersects(region): continue
            g = ops.transform(project,shape.intersection(region)).buffer(0)
            if not geo.intersects(shore,g): continue
            tol = 2 if p['Area']<40000 else 5
            g = g.simplify(tol).intersection(shore).simplify(tol)
            key = (a,b,name)
            if key in records: g = records[key].union(g)
            records[key] = g
    ottoman = (1453,1453,'Ottoman Empire')
    records[ottoman] = records[ottoman].difference(records[1453,1453,'Despotate of the Morea'])
    # Cliopatria groups Nepos' Dalmatia with Soissons in 476–479.
    # Only the Gallic components intersect the next Soissons outline.
    both = geo.get_parts(records[476,479,'Kingdom of Soissons'])
    in_gaul = geo.intersects(both,records[480,485,'Kingdom of Soissons'])
    records[476,479,'Kingdom of Soissons'] = geo.union_all(both[in_gaul])
    records[476,479,'Dalmatia (Julius Nepos)'] = geo.union_all(both[~in_gaul])
    # The first Frankish outline including Soissons is dated 490.
    # Align the transfer with Clovis' victory in 486.
    records[462,485,'Salian Franks'] = records.pop((462,489,'Salian Franks'))
    records[486,499,'Salian Franks'] = records.pop((490,499,'Salian Franks'))
    result = []
    # Extra label positions when the camera only sees the European or
    # Anatolian part of a much larger empire. Coordinates are projected km.
    local_views = [geometry.box(0,-350,860,580),geometry.box(900,-280,1820,240)]
    for (a,b,name),g in sorted(records.items()):
        polygons = sorted((p for p in geo.get_parts(g) if p.geom_type=='Polygon' and p.area>60),
                          key=lambda p:-p.area)
        if not polygons: continue
        # Interior points let the browser choose a label even if the centre
        # of a large empire is outside the current view.
        anchors = []
        for p in polygons[:3]:
            if anchors and p.area<polygons[0].area*.08: break
            mid = ops.polylabel(p,tolerance=18)
            for pt in (mid,p.representative_point()):
                anchors.append([round(pt.x),-round(pt.y)])
        if b>=1056 and g.area>120000:
            for box in local_views:
                pieces=geo.get_parts(g.intersection(box))
                largest=max(pieces,key=lambda p:p.area,default=None)
                if largest is None or largest.area<15000: continue
                for pt in (ops.polylabel(largest,tolerance=18),largest.representative_point()):
                    anchors.append([round(pt.x),-round(pt.y)])
        result.append([a,b,name,round(g.area),''.join(path(p) for p in polygons),anchors])
    raw = json.dumps(result,separators=(',',':')).encode()
    (out/'powers.gz').write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    print('Surrounding powers:',len({r[2] for r in result}),len(result),'records')

if __name__=='__main__':
    if 'terrain' in sys.argv: physical()
    if 'borders' in sys.argv: territories()
    if 'powers' in sys.argv: powers()
