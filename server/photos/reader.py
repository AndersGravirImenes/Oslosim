# Reads the photos that players take of buildings: which kind of front it has, and the colour of the wall.
# It runs on a computer with Gemma in Ollama, and asks the house server for work, so nothing on that computer is open to the network.
#   python reader.py                 PHOTO_SERVER=https://hus.oslosim.no and WORK_KEY from the environment
#   python reader.py --once          empties the queue and stops
# A photo is only held in memory here, and the server deletes its copy as soon as the answer is in. Needs Pillow.
import base64,io,json,os,sys,time,urllib.error,urllib.request
from PIL import Image
SERVER=os.environ.get('PHOTO_SERVER','https://hus.oslosim.no');KEY=os.environ.get('WORK_KEY','');OLLAMA=os.environ.get('OLLAMA','http://127.0.0.1:11434');MODEL=os.environ.get('MODEL','gemma4:12b')
CTX=int(os.environ.get('NUM_CTX','65536')) # the same as others on the computer use, or the model is loaded again each time
STYLES=['wood','plaster','shops','office'];Image.MAX_IMAGE_PIXELS=20_000_000

def lab(c):
    c=[v/255 for v in c];c=[v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4 for v in c]
    x,y,z=((.4124*c[0]+.3576*c[1]+.1805*c[2])/.9505,.2126*c[0]+.7152*c[1]+.0722*c[2],(.0193*c[0]+.1192*c[1]+.9505*c[2])/1.089);f=lambda t:t**(1/3) if t>.008856 else 7.787*t+16/116
    return 116*f(y)-16,500*(f(x)-f(y)),200*(f(y)-f(z))
far=lambda a,b:sum((p-q)**2 for p,q in zip(a,b))**.5

def sky(px,n=120):
    # the points that belong to the sky: bright or blue, and joined to the upper edge by others like them
    like=[c[2]>c[0]+12 and sum(c)>300 or min(c)>214 for c in px];on={i for i in range(n) if like[i]};L=list(on)
    while L:
        i=L.pop()
        for j in(i-n,i+n,i-1 if i%n else -1,i+1 if i%n<n-1 else -1):
            if 0<=j<n*n and like[j] and j not in on:on.add(j);L.append(j)
    return on
def post(url,body,head={},wait=60):
    q=urllib.request.Request(url,data=json.dumps(body).encode(),headers={'Content-Type':'application/json','User-Agent':'oslosim-reader',**head})
    with urllib.request.urlopen(q,timeout=wait) as r:return json.load(r)
def ask(text,picture,shape):
    r=post(OLLAMA+'/api/chat',dict(model=MODEL,stream=False,think=False,format=dict(type='object',properties=shape,required=list(shape)),options=dict(temperature=0,num_ctx=CTX,num_predict=200),messages=[dict(role='user',content=text,images=[picture])]),wait=400)
    return json.loads(r['message']['content'])

KIND={'one_building':None,'many_buildings':'There are too many buildings in the photo. Take one of the front alone','no_building':'There is no building in this photo','indoors':'This photo is taken indoors','night':'It is too dark in the photo to see the colour'}
# more small questions with fixed answers. Only photos that are public or our own get them all; for the photos of players, read() says what is asked
HEX=dict(type='string',pattern='^#[0-9a-f]{6}$');ONE=lambda *a:dict(type='string',enum=list(a));NUM=lambda a,b:dict(type='integer',minimum=a,maximum=b);YES=dict(type='boolean')
SHAPE=('You see one photo of a building in Oslo. Answer only about the building in the middle.\nfloors: count the rows of windows one above the other on the main front, from the street up to the eaves. The ground floor with shops or a door counts as one. Do not count windows in the roof.\nattic: are there windows or dormers in the roof above the eaves?\ncolumns: how many windows are side by side in one row, on the front that is seen best.\nwhole_front: can the whole width of that front be seen?\nwindows: single = separate windows with wall between them. bands = long rows of glass. curtain = the wall is all glass.\nbalconies: none, few, or many.',
    dict(floors=NUM(1,40),attic=YES,columns=NUM(1,60),whole_front=YES,windows=ONE('single','bands','curtain'),balconies=ONE('none','few','many')))
COLOURS=('You see one photo of a building in Oslo. Answer only about the building in the middle. Colours as they would look in even daylight.\nmaterial: of the main wall.\nground: does the ground floor have another colour than the wall above? ground_hex: its colour.\ntrim: do the frames, bands or cornices have another colour than the wall? trim_hex: their colour.\nroof: is the roof surface seen? pitched, flat, or not_seen. roof_hex: its colour, or #000000 if it is not seen.',
    dict(material=ONE('render','brick','wood','stone','concrete','glass','metal'),ground=YES,ground_hex=HEX,trim=YES,trim_hex=HEX,roof=ONE('pitched','flat','not_seen'),roof_hex=HEX))
# asked on their own, these two do better than as part of the questions above: on 13 fronts with a shop all are found (8 before), and a timber house is no longer called a shop. render was never answered until it was described
WALL=('You see one photo of a building in Oslo. Answer only about the main wall of the building in the middle.\nmaterial: wood = boards or panels of timber, also when painted. plaster = a smooth or slightly rough wall in one colour, painted or not, with no joints: the most common wall on old and new apartment houses in Oslo. brick = rows of small bricks are seen. stone = large cut blocks or natural stone with joints between them, never a smooth painted wall. concrete = bare grey concrete or large concrete panels. glass = the wall is mostly glass. metal = sheets of metal.',
    dict(material=ONE('wood','plaster','brick','stone','concrete','glass','metal')))
SHOP=('You see one photo of a building in Oslo. Look only at the ground floor of the building in the middle.\nshop: is there a shop, café, restaurant or other business open to the street there, seen by large display windows or a sign? Ordinary house windows, a garage, a porch, a glazed veranda or an entrance door are not a shop. If the ground floor is hidden, answer no.',
    dict(shop=ONE('yes','no')))
def ready(jpeg):
    # the photo as Gemma gets it, its points, and how much lighter it was made
    im=Image.open(io.BytesIO(jpeg));im.load();im=im.convert('RGB');im.thumbnail((960,960));px=list(im.resize((120,120)).tobytes());px=[tuple(px[i:i+3]) for i in range(0,len(px),3)]
    # a dark photo may be a dark house: it is made lighter, and Gemma says if it is night
    mid=sorted(map(sum,px))[len(px)//2];g=1
    if mid<150:g=max(.4,min(1,((mid/765+.02)**.5)/.62));im=im.point([round(255*(i/255)**g) for i in range(256)]*3);px=list(im.resize((120,120)).tobytes());px=[tuple(px[i:i+3]) for i in range(0,len(px),3)]
    o=io.BytesIO();im.save(o,'JPEG',quality=88);return base64.b64encode(o.getvalue()).decode(),px,g
def again(pic,first,material):
    # the wall and the shop asked on their own, and what they do to the first answer
    w=ask(WALL[0],pic,WALL[1])['material'];shop=ask(SHOP[0],pic,SHOP[1])['shop']=='yes'
    style='shops' if shop else 'wood' if w=='wood' and first in('plaster','shops') else 'plaster' if first=='shops' else first
    # doubt: the first answer and the later ones do not agree, so one more photo of the building is worth it
    return dict(style=style,material='render' if w=='plaster' else w,shop=shop,doubt=first!=style or (w=='wood')!=(material=='wood') or style=='wood' and w!='wood')
def read(jpeg,every=False):
    # {'style','wall'} or {'no': why}. With every, the answers to all the questions as well
    pic,px,g=ready(jpeg)
    k=ask('What does this photo mainly show? one_building: the front of one building fills a good part of it, seen from the street; its neighbours may be seen beside it. many_buildings: a view over roofs or a street with no main building, or the main building is far away. no_building: something else, such as a person, a vehicle, a sign or a park, or the building is almost hidden behind trees. indoors. night.',pic,dict(kind=dict(type='string',enum=list(KIND))))['kind']
    if KIND.get(k,k):return{'no':KIND.get(k,'This photo could not be used')}
    # the wording is measured on 71 buildings with a known front: 65 right, against 62 for the shorter one before it. Telling Gemma the height and kind from the map did not help
    a=ask('You see one photo of a building in Oslo, for a game. Answer about the building in the middle of the photo.\nfront: wood = a house or cabin with walls of boards or panels, painted or not; most detached houses in Oslo. shops = a shop, café or restaurant with large windows on the ground floor, whatever is above. office = a large block with rows of glass or ribbon windows, where people work; never a house with a garden. plaster = any other building of brick, concrete or render, such as apartment blocks.\nwall: the colour of the main wall as it would look in even daylight, not in shadow, and not the windows, trim or ground floor.',pic,dict(front=dict(type='string',enum=STYLES),wall=dict(type='string',pattern='^#[0-9a-f]{6}$')))
    c=tuple(int(a['wall'][i:i+2],16) for i in(1,3,5));L=lab(c)
    # Gemma names the colour, the photo says exactly which: the lighter ones of the points that are close to it, near the middle of the photo
    up=sky(px);mid=[q for i,q in enumerate(px) if i not in up and 12<=i%120<108 and 12<=i//120<100];near=sorted((q for q in mid if far(lab(q),L)<18),key=sum)
    if len(near)>len(mid)*.04:near=near[len(near)//3:];c=tuple(sorted(q[i] for q in near)[len(near)//2] for i in range(3))
    if g<1:c=tuple(round(255*(v/255)**(1/g**.5)) for v in c) # and the colour goes half the way back
    # a painted timber house is often called plaster, but the question about the material tells them apart
    m=ask(COLOURS[0],pic,COLOURS[1]) if every or a['front']=='plaster' else {}
    r={'style':'wood' if a['front']=='plaster' and m['material']=='wood' else a['front'],'wall':'#%02x%02x%02x'%c}
    if not every:return r
    return{**r,**ask(SHAPE[0],pic,SHAPE[1]),**m,**again(pic,r['style'],m['material'])}

def free():
    # another job may need the graphics card: a Bonsai model there means hands off
    with urllib.request.urlopen(OLLAMA+'/api/ps',timeout=10) as r:return not any('bonsai' in m['name'].lower() for m in json.load(r).get('models',[]))

def normalize(ans):
    # server/src/photos.js only accepts {'style','wall'} (valid hex) or {'no': reason}
    if not isinstance(ans,dict):return{'no':'This photo could not be read'}
    if ans.get('no'):return{'no':str(ans['no'])[:120]}
    st=ans.get('style');w=ans.get('wall','')
    if st in STYLES and isinstance(w,str) and len(w)==7 and w[0]=='#':return{'style':st,'wall':w.lower()}
    return{'no':'This photo could not be read'}
def read_player(jpeg,force_closer=False):
    # quick read first; escalate to multi-crop closer.py when asked or when the wall/shop check disagrees
    if force_closer:
        import closer as C;return normalize(C.read(jpeg))
    r=read(jpeg,every=False)
    if 'no' in r:return normalize(r)
    try:
        pic,_,_=ready(jpeg)
        m=ask(COLOURS[0],pic,COLOURS[1])
        chk=again(pic,r['style'],m['material'])
        if chk.get('doubt'):
            import closer as C
            return normalize(C.read(jpeg))
        r={'style':chk['style'],'wall':r['wall']}
    except (ImportError,OSError,ValueError,KeyError):
        pass
    return normalize(r)
def main():
    once='--once' in sys.argv;use_closer='--closer' in sys.argv or os.environ.get('CLOSER')=='1';head={'Authorization':'Bearer '+KEY}
    if not KEY:sys.exit('WORK_KEY is missing')
    while True:
        wait=5
        try:
            if not free():wait=60
            else:
                w=post(SERVER+'/work',{},head)
                if w.get('id'):
                    t=time.time()
                    try:a=read_player(base64.b64decode(w['jpeg']),use_closer)
                    except (OSError,Image.DecompressionBombError) as e:
                        if isinstance(e,urllib.error.URLError):raise # Gemma did not answer: the photo stays in the queue
                        a={'no':'This photo could not be read'}
                    del w['jpeg'];post(SERVER+'/work/'+w['id'],a,head);print(time.strftime('%H:%M:%S'),w['id'],a,round(time.time()-t,1),'s',flush=True);continue
                if once:return
        except (OSError,ValueError,KeyError) as e:
            print(time.strftime('%H:%M:%S'),type(e).__name__,e,flush=True);wait=30
            if once:sys.exit(1)
        time.sleep(wait)
if __name__=='__main__':main()
