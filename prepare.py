"""Compile the Natural Earth physical layers and Cliopatria time slices in a shared Lambert grid."""
import sys, gzip, json, zipfile
from pathlib import Path
import numpy as np
import shapefile, shapely as geo
from shapely import geometry, ops
import rasterio as rio
from rasterio import features, warp
from pyproj import Proj
from scipy import ndimage as nd

src = Path(sys.argv[1])
out = Path(__file__).parent/'data'
out.mkdir(exist_ok=True)
crs = '+proj=lcc +lat_1=31 +lat_2=49 +lat_0=40 +lon_0=18 +R=6371000 +units=km'
project = Proj(crs)
extent = (-5800,-3400,5800,3400)
clip = geometry.box(*extent)
region = geometry.box(-85, -3, 121, 77)
grid = rio.transform.from_origin(-5800,3400,2,2)
size = (3400,5800)

def layers(name, selector):
    with shapefile.Reader(str(src/('ne_10m_'+name))) as reader:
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

def physical():
    land = list(layers('land',lambda p: 1))
    lakes = list(layers('lakes',lambda p: int('Reservoir' not in p.featurecla and p.scalerank<=8)))
    rivers = list(layers('rivers_lake_centerlines',lambda p: 10-p.scalerank if p.scalerank<8 else 0))
    print('Natural Earth features',len(land),len(lakes),len(rivers),flush=True)
    solid = geo.union_all([g for g,_ in land if g.area>3])
    solid = solid.difference(geo.union_all([g for g,_ in lakes if g.area>10]))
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
if __name__=='__main__':
    if 'terrain' in sys.argv: physical()
    if 'borders' in sys.argv: territories()
