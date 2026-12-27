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
def read(jpeg):
    # {'style','wall'} or {'no': why}
    im=Image.open(io.BytesIO(jpeg));im.load();im=im.convert('RGB');im.thumbnail((960,960));px=list(im.resize((120,120)).tobytes());px=[tuple(px[i:i+3]) for i in range(0,len(px),3)]
    if sorted(map(sum,px))[len(px)//2]<150:return{'no':KIND['night']}
    o=io.BytesIO();im.save(o,'JPEG',quality=88);pic=base64.b64encode(o.getvalue()).decode()
    k=ask('What does this photo mainly show? one_building: the front of one building fills a good part of it, seen from the street; its neighbours may be seen beside it. many_buildings: a view over roofs or a street with no main building, or the main building is far away. no_building: something else, such as a person, a vehicle, a sign or a park, or the building is almost hidden behind trees. indoors. night.',pic,dict(kind=dict(type='string',enum=list(KIND))))['kind']
    if KIND.get(k,k):return{'no':KIND.get(k,'This photo could not be used')}
    # the wording is measured: on 42 buildings with a known front, a freer one mistook half of the shops for plaster
    a=ask('You see one photo of a building in Oslo, for a game. Answer about the building in the middle of the photo.\nfront: wood = timber house. shops = shop windows on the ground floor. office = glass or ribbon-window office block. plaster = any other building of brick or render without shops.\nwall: the colour of the main wall as it would look in even daylight, not in shadow, and not the windows, trim or ground floor.',pic,dict(front=dict(type='string',enum=STYLES),wall=dict(type='string',pattern='^#[0-9a-f]{6}$')))
    c=tuple(int(a['wall'][i:i+2],16) for i in(1,3,5));L=lab(c)
    # Gemma names the colour, the photo says exactly which: the lighter ones of the points that are close to it, near the middle of the photo
    up=sky(px);mid=[q for i,q in enumerate(px) if i not in up and 12<=i%120<108 and 12<=i//120<100];near=sorted((q for q in mid if far(lab(q),L)<18),key=sum)
    if len(near)>len(mid)*.04:near=near[len(near)//3:];c=tuple(sorted(q[i] for q in near)[len(near)//2] for i in range(3))
    return{'style':a['front'],'wall':'#%02x%02x%02x'%c}

def free():
    # another job may need the graphics card: a Bonsai model there means hands off
    with urllib.request.urlopen(OLLAMA+'/api/ps',timeout=10) as r:return not any('bonsai' in m['name'].lower() for m in json.load(r).get('models',[]))

def main():
    once='--once' in sys.argv;head={'Authorization':'Bearer '+KEY}
    if not KEY:sys.exit('WORK_KEY is missing')
    while True:
        wait=5
        try:
            if not free():wait=60
            else:
                w=post(SERVER+'/work',{},head)
                if w.get('id'):
                    t=time.time()
                    try:a=read(base64.b64decode(w['jpeg']))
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
