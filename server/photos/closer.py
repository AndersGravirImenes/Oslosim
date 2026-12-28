# A closer look at a photo of a building, for when time matters less than being right: about fifteen small questions to Gemma instead of two.
# First it finds the building and cuts it out in full resolution. Then it asks about one thing at a time, on the part of the building where it is seen, and lets the answers from different cuts vote.
#   closer.read(jpeg) gives {'style','wall',...} or {'no': why}, like read() in reader.py, with the other answers and how sure they are beside it
import base64,collections,io,statistics
from PIL import Image,ImageOps
import reader as R
SIDE=1600 # Gemma sees at most about 1100 squares of 48 x 48 points, so more than this is lost
ONE=R.ONE;NUM=R.NUM;YES=R.YES;HEX=R.HEX
START='You see a photo from Oslo, cut so that one building fills it. '
Q={
 'kind':('What does this photo mainly show? one_building: the front of one building fills a good part of it, seen from the street; its neighbours may be seen beside it. many_buildings: a view over roofs or a street with no main building, or the main building is far away. no_building: something else, such as a person, a vehicle, a sign or a park, or the building is almost hidden behind trees. indoors. night.',ONE(*R.KIND)),
 'box':('Find the building in the middle of the photo: the one the camera points at, not its neighbours. Give the box around the part of its front that is seen, from the street to the eaves, as [top, left, bottom, right] from 0 to 1000.',dict(type='array',items=NUM(0,1000),minItems=4,maxItems=4)),
 'front':('Answer about this building, for a game. wood = timber house. shops = shop windows on the ground floor. office = glass or ribbon-window office block. plaster = any other building of brick or render without shops.',ONE(*R.STYLES)),
 'material':('What is the outer wall made of? wood = boards or panels of timber, also when painted. render = smooth painted plaster. brick = rows of bricks are seen. stone. concrete. glass = the wall is mostly glass. metal = sheets.',ONE('wood','render','brick','stone','concrete','glass','metal')),
 'windows':('How do the windows sit in the wall? single = separate windows with wall between them. bands = long rows of glass along the floors. curtain = the wall is all glass.',ONE('single','bands','curtain')),
 'balconies':('Are there balconies on this front? none, few, or many.',ONE('none','few','many')),
 'floors':('Count the rows of windows one above the other, from the street up to the eaves. The ground floor counts as one. Do not count windows in the roof.',NUM(1,40)),
 'shop':('This is the lowest part of a building. Is there a shop, a café or a restaurant here, with large windows towards the street or a sign? Doors to a stairway, garages and cellar windows are not shops.',YES),
 'ground':('This is the lowest part of a building. What is the colour of its wall here, in even daylight, not the windows, doors or signs?',HEX),
 'wall':('What is the colour of the main wall as it would look in even daylight, not in shadow, and not the windows, trim, trees or sky?',HEX),
 'trim':('What is the colour of the window frames?',HEX)}
def ask(k,im):
    im=im.copy();im.thumbnail((SIDE,SIDE),Image.LANCZOS);o=io.BytesIO();im.save(o,'JPEG',quality=90)
    return R.ask((START if k not in('kind','box') else '')+Q[k][0],base64.b64encode(o.getvalue()).decode(),{k:Q[k][1]})[k]
def vote(L):c=collections.Counter(L).most_common();return c[0][0],round(c[0][1]/len(L),2)
def part(im,b,grow=0,up=0,down=1):
    # the box, wider by grow on each side, and only the part of its height from up to down
    t,l,o,r=b;h=o-t;w=r-l;t,o=t+h*up-h*grow*(up==0),t+h*down+h*grow*(down==1);W,H=im.size
    q=[max(0,(l-w*grow)*W/1000),max(0,t*H/1000),min(W,(r+w*grow)*W/1000),min(H,o*H/1000)];return im.crop([round(v) for v in q])
def measured(im,name):
    # the points close to the colour Gemma named, the lighter ones of them: the same as in reader.py
    s=im.resize((120,120));px=list(s.getdata());L=R.lab([int(name[i:i+2],16) for i in(1,3,5)]);up=R.sky(px);mid=[q for i,q in enumerate(px) if i not in up];near=sorted((q for q in mid if R.far(R.lab(q),L)<18),key=sum)
    if len(near)<=len(mid)*.04:return name,0.
    share=len(near)/len(mid);near=near[len(near)//3:];return '#%02x%02x%02x'%tuple(sorted(q[i] for q in near)[len(near)//2] for i in range(3)),round(share,2)
def read(jpeg):
    im=ImageOps.exif_transpose(Image.open(io.BytesIO(jpeg))).convert('RGB');px=sorted(map(sum,im.resize((60,60)).getdata()));dark=px[len(px)//2]<150
    if dark:
        # a dark photo is made lighter before anything is asked. Its colours are less to be trusted, and that is told
        g=max(.35,min(1.,(px[len(px)//2]/765+.02)**.5/.62));im=im.point([round(255*(i/255)**g) for i in range(256)]*3)
    k=ask('kind',im)
    if R.KIND[k]:return{'no':R.KIND[k],'dark':dark}
    # Gemma counts positions on a square, so the photo is laid on one first. Without this the box ends too high, and the shops are cut away
    W,H=im.size;m=max(W,H);sq=Image.new('RGB',(m,m),(128,128,128));sq.paste(im,(0,0));t,l,o,r=ask('box',sq);t,o=sorted((min(1000,round(t*m/H)),min(1000,round(o*m/H))));l,r=sorted((min(1000,round(l*m/W)),min(1000,round(r*m/W))));b=[t,l,o,r]
    if o-t<120 or r-l<120:b=[100,150,900,850];found=False # nothing to hold on to: the middle of the photo
    else:found=True
    cuts=[part(im,b,g) for g in(0,.12)]+[im];walls=[part(im,b,0,.0,.65),part(im,b,0,.2,.8)];low=[part(im,b,0,.62,1),part(im,b,.06,.7,1)]
    # every single answer is kept, so that the rule in decide() can be changed later without asking again
    A=dict(front=[ask('front',c) for c in cuts],material=[ask('material',c) for c in(cuts[0],*walls)],windows=[ask('windows',c) for c in(cuts[0],walls[0])],shop=[ask('shop',c) for c in low],floors=[ask('floors',c) for c in cuts[:2]])
    C=[(n,*measured(c,n)) for c in(cuts[0],*walls) for n in[ask('wall',c)]];g=cuts[0].convert('L').resize((400,300));e=list(g.getdata())
    A.update(walls=C,balconies=ask('balconies',cuts[0]),ground_hex=ask('ground',low[0]),trim_hex=ask('trim',walls[0]),box=b,found=found,dark=dark,sharp=round(statistics.mean(abs(e[i]-e[i+1]) for i in range(0,len(e)-1,3)),1));q=R.read(jpeg);A['quick']=q if 'no' not in q else None;return{**decide(A,A['quick']),'all':A}
def decide(A,quick=None):
    # quick is the answer of reader.py to the same photo. The two are wrong about different buildings, so they vote together (seen on 20 buildings where they disagree)
    # the kind of front follows from what the wall is made of and what is on the ground floor; the direct question decides where these say too little
    front,fs=vote(A['front']);mat,ms=vote(A['material']);win,_=vote(A['windows']);shop=A['shop'];n=statistics.median_low(A['floors']);C=[c[1] for c in A['walls']]
    if mat=='wood' and(ms==1 or front=='wood') or front=='wood' and fs==1:style='wood'
    elif front=='office' and fs==1:style='office'
    elif all(shop) or any(shop) and front=='shops':style='shops'
    elif win=='curtain' and n>1 or mat=='glass' or front=='office' and win=='bands':style='office'
    else:style='plaster'
    if quick:
        middle=A['box'][1]-30<=500<=A['box'][3]+30 # the camera points at the building, so a box beside the middle is around another one
        if not middle:return dict(quick,sure=0)
        if style!='wood':
            # each says one thing: the quick answer, the direct question, and what is seen on the ground floor. Shops need two of the three
            shops=(quick['style']=='shops')+(front=='shops')+all(shop);office=(quick['style']=='office')+(front=='office')+(win!='single' or mat=='glass')
            style='shops' if shops>1 else 'office' if office>1 else 'plaster'
    d=lambda a,q:R.far(R.lab(rgb(a)),R.lab(rgb(q)));wall=min(C,key=lambda a:sum(d(a,q) for q in C))
    return dict(style=style,wall=wall,material=mat,windows=win,floors=n,balconies=A['balconies'],sure=round((fs+ms)/2,2))
rgb=lambda h:[int(h[i:i+2],16) for i in(1,3,5)]
