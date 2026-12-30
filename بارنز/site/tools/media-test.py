import av, json
from pathlib import Path
results={}
for folder in ['public/media','proof/media']:
 for path in Path(folder).iterdir():
    if path.suffix not in {'.gif','.mp4','.webm'}: continue
    with av.open(str(path)) as src:
        v=src.streams.video[0]
        cnt=0
        for frame in src.decode(v):
            cnt+=1
        name=path.stem
        target={'lamp':105,'day':180,'pour':144,'mobile':144}[name]
        assert cnt==target if path.suffix!='.gif' else abs(cnt*2-target)<=1
        results[path.as_posix()]={'width':v.width,'height':v.height,'frames':cnt,'fps':round(float(v.average_rate or v.base_rate or 0),2)}
        print(path,cnt)
Path('proof/media-check.json').write_text(json.dumps(results,indent=2))