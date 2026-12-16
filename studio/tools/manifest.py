"""Build the portable asset inventory and atlas frame map from the checked-in files."""
from pathlib import Path
import hashlib, json, struct

root=Path(__file__).resolve().parents[1]
out={'version':1,'base':'./','units':'pixels from top left','images':{},'icons':{},'figures':{},'fonts':{}}

def entry(path):
    blob=path.read_bytes()
    return {'path':path.relative_to(root).as_posix(),'bytes':len(blob),'sha256':hashlib.sha256(blob).hexdigest()}

def frame(x,y,width,height):
    return dict(x=x,y=y,width=width,height=height)

def atlas(names,nx,ny):
    assert len(names)==nx*ny and w%nx==0 and h%ny==0
    a,b=w//nx,h//ny
    return {name:frame((i%nx)*a,(i//nx)*b,a,b) for i,name in enumerate(names)}

rooms=['classroom','workshop','arcade','observatory']
for path in sorted((root/'art').rglob('*.png')):
    key=path.stem
    w,h=struct.unpack('>II',path.read_bytes()[16:24])
    web=(root/'preview/assets'/path.relative_to(root/'art')).with_suffix('.webp')
    img={'master':entry(path),'web':entry(web),'width':w,'height':h,'alpha':key in ('professor','prizes','wordmark')}
    if key=='professor':
        img['frames']=atlas(['teach','think','guide','win'],2,2)
        img['stage']={'left':-0.032,'bottom':-0.062,'width':0.35,'units':'fraction of 2-to-1 room'}
    if key=='prizes':
        img['frames']=atlas(['abacus','pie','solids','scale','dice','telescope'],3,2)
    if key=='panoramas':
        img['frames']=atlas(rooms,1,4)
    if key in rooms:
        img['safeText']=frame(548,202,851,458)
    if key=='book':
        img['pages']=[frame(325,84,505,683),frame(945,84,505,683)]
    if key=='cabinet':
        img['pedestals']=[{'x':x,'y':y} for y in [437,801] for x in [408,887,1366]]
    if key=='campus':
        img['logoArea']=frame(66,89,710,473)
    out['images'][key]=img
for folder,group,box in [('icons','icons',[40,40]),('diagrams','figures',[600,170])]:
    for path in sorted((root/'ui'/folder).glob('*.svg')):
        out[group][path.stem]={**entry(path),'size':box}
for path in sorted((root/'ui/type').rglob('*.ttf')):
    out['fonts'][path.parent.name]=entry(path)
assert len(out['icons'])==28 and len(out['figures'])==12 and len(out['images'])==11
(root/'manifest.json').write_text(json.dumps(out,indent=2)+'\n')
