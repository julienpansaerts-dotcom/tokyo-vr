import os,json,pyarrow.dataset as ds,pyarrow.fs as fs,pyarrow.compute as pc,shapely.wkb as W,shapely.geometry as G
fs_=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ['HTTPS_PROXY'])
f=pc.field;b=(139.735,35.645,139.875,35.775)
d=ds.dataset('overturemaps-us-west-2/release/2026-12-16.0/theme=buildings/type=building/',filesystem=fs_,format='parquet')
t=d.to_table(columns=['geometry','height','num_floors','names'],filter=(f('bbox','xmin')<b[2])&(f('bbox','xmax')>b[0])&(f('bbox','ymin')<b[3])&(f('bbox','ymax')>b[1])&((f('height')>=38)|(f('num_floors')>=11)))
o=[]
for r in t.to_pylist():
  g=W.loads(r['geometry']);h=r['height'] or r['num_floors']*3.6
  mr=list(g.minimum_rotated_rectangle.exterior.coords)[:4]
  o.append([round(h,1),[[round(a,6),round(c,6)] for a,c in mr],(r['names'] or {}).get('primary')])
json.dump(o,open('data/far.json','w'),ensure_ascii=False);print(len(o))
w=ds.dataset('overturemaps-us-west-2/release/2026-12-16.0/theme=base/type=water/',filesystem=fs_,format='parquet').to_table(columns=['geometry','subtype','class'],filter=(f('bbox','xmin')<b[2])&(f('bbox','xmax')>b[0])&(f('bbox','ymin')<b[3])&(f('bbox','ymax')>b[1])).to_pylist()
box=G.box(*b);ps=[]
for r in w:
  g=W.loads(r['geometry']).intersection(box)
  if g.area>2e-7: ps.append(G.mapping(g.simplify(.00008)))
json.dump(ps,open('data/farwater.json','w'));print(len(ps))
