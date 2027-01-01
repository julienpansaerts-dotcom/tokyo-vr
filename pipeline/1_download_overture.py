import sys,json,os,pyarrow.dataset as ds,pyarrow.fs as fs,pyarrow.compute as pc,shapely.wkb as W,shapely.geometry as G,time
B={'tokyo':(139.7880,35.7045,139.8185,35.7200)}
T={'building':'buildings','building_part':'buildings','segment':'transportation','place':'places','infrastructure':'base','land':'base','land_use':'base','water':'base'}
t=sys.argv[1];s=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ['HTTPS_PROXY'],tls_ca_file_path='/root/.ccr/ca-bundle.crt') if 0 else None
fs.initialize_s3() if 0 else None
fs_=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ['HTTPS_PROXY'])
t0=time.time()
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={T[t]}/type={t}/',filesystem=fs_,format='parquet')
f=pc.field
def q(b):return (f('bbox','xmin')<b[2])&(f('bbox','xmax')>b[0])&(f('bbox','ymin')<b[3])&(f('bbox','ymax')>b[1])
bs=list(B.values())
tab=d.to_table(filter=q(bs[0]))
print(t,tab.num_rows,time.time()-t0,tab.schema.names)
out={k:[] for k in B}
for r in tab.to_pylist():
  g=W.loads(r.pop('geometry'));bb=r.pop('bbox')
  for k,b in B.items():
    if bb['xmin']<b[2] and bb['xmax']>b[0] and bb['ymin']<b[3] and bb['ymax']>b[1]:
      out[k].append({'type':'Feature','geometry':G.mapping(g),'properties':r})
for k in out: json.dump({'type':'FeatureCollection','features':out[k]},open(f'data/{k}_{t}.json','w'),default=str,ensure_ascii=False); print(k,len(out[k]))
