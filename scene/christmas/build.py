"""Build the Christmas variation on CHANGE or render a locally personalized card."""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
from fractions import Fraction
from html.parser import HTMLParser
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from urllib.request import Request, urlopen

from PIL import Image, ImageOps
from playwright.sync_api import sync_playwright
from score import FRAMES, KEYS, compose

HERE = Path(__file__).resolve().parent
CHANGE = HERE.parent/'change'
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT))
from scene.change.build import FF, RATE, ENCODE, run, streams

OUT = ROOT/'output/christmas'
TILE = 'https://tile.loc.gov/storage-services/service/pnp/'
ARCHIVE = [('ice','det/4a10000/4a11000/4a11500/4a11534',(.075,.073,.927,.936)),
           ('market-10046','ggbain/10000/10046',(.050,.105,.969,.91)),
           ('morning','stereo/1s40000/1s44000/1s44000/1s44093',(.095,.131,.479,.879))]
PIANO = 'https://tonejs.github.io/audio/salamander/'
CREDIT = ('Original arrangement. Piano samples adapted from Salamander Grand Piano by Alexander Holm, '
          'CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), '
          'https://github.com/Tonejs/audio/tree/master/salamander. '
          'Demo photos: Library of Congress, Detroit Publishing Co., Bain News Service and Griffith & Griffith.')
SAMPLES = [37,73,114,151,215,251,291,329,370,467,568,650,706,742,766]


def fetch(pair):
    dest, url = pair
    if dest.is_file():
        return
    with urlopen(Request(url, headers={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0'}),timeout=35) as reply:
        data = reply.read()
    if dest.suffix=='.jpg':
        with Image.open(io.BytesIO(data)) as img:
            img.verify()
    else:
        subprocess.run([FF,'-v','error','-xerror','-i','pipe:0','-f','null','-'],input=data,check=True)
    with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
        tmp.write(data)
    Path(tmp.name).replace(dest)


def prepare_photos(personal, source):
    result=[]
    for index,(name,key,crop) in enumerate(ARCHIVE):
        if index < len(personal):
            with Image.open(personal[index]) as opened:
                image=ImageOps.exif_transpose(opened).convert('RGBA')
            matte=Image.new('RGB',image.size,'#f5ecdb')
            matte.paste(image,mask=image.getchannel('A'))
            image=matte
        else:
            with Image.open(source/(name+'.jpg')) as opened:
                w,h=opened.size
                image=opened.crop(tuple(round(v*[w,h,w,h][k]) for k,v in enumerate(crop))).convert('L')
            image=ImageOps.colorize(ImageOps.autocontrast(image,cutoff=.6),'#192e29','#f2e1bd')
        image.thumbnail((1600,1600),Image.Resampling.LANCZOS)
        buff=io.BytesIO(); image.save(buff,'JPEG',quality=94)
        result.append('data:image/jpeg;base64,'+base64.b64encode(buff.getvalue()).decode())
    return result


class SavedPhotos(HTMLParser):
    """Read the embedded photo array without executing a saved card."""
    def __init__(self):
        super().__init__()
        self.inside = False
        self.parts = []

    def handle_starttag(self, tag, attrs):
        self.inside = tag == 'script' and dict(attrs).get('id') == 'photo-data'

    def handle_endtag(self, tag):
        if tag == 'script':
            self.inside = False

    def handle_data(self, data):
        if self.inside:
            self.parts.append(data)

    def read(self, path):
        self.feed(path.read_text('utf-8'))
        self.close()
        photos = json.loads(''.join(self.parts))
        prefix = 'data:image/jpeg;base64,'
        if not isinstance(photos, list) or len(photos) != 3:
            raise ValueError('Expected three embedded photos in the saved card')
        for url in photos:
            if not isinstance(url, str) or not url.startswith(prefix):
                raise ValueError('Expected an embedded JPEG')
            with Image.open(io.BytesIO(base64.b64decode(url[len(prefix):], validate=True))) as image:
                image.verify()
        return photos


def package(images, audio, folded=False, *, second=False, snow=False):
    def read(p): return p.read_text('utf-8')
    title='Christmas, With Love'
    if folded:
        title='DO NOT FOLD'
    elif second:
        title='ONE MORE SECOND'
    elif snow:
        title='SNOWPRINT'
    base=read(CHANGE/'player.html').replace('CHANGE',title)
    extra_style="""main{width:min(100vw,calc((100dvh - 100px)*4/3))}
aside{display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:center;font:12px system-ui}
aside button{padding:4px 6px;border-bottom:1px solid #76695b}
aside span{color:#dbbda4}
:fullscreen aside{display:none}
@media(max-width:550px){aside{gap:3px}nav{gap:5px}}
"""
    controls="""<aside aria-label="自选贺卡照片">
<button data-slot="0">更换照片 1</button><button data-slot="1">更换照片 2</button><button data-slot="2">更换照片 3</button>
<button id="save-card">保存贺卡</button><span role="status" id="photo-status"></span>
<input id="choose" type="file" accept="image/jpeg,image/png,image/webp" hidden></aside>"""
    template=base.replace('</style>',extra_style+'</style>').replace('</main>',controls+'</main>')
    template=template.replace('</audio>','</audio>\n<script id="photo-data" type="application/json">'+json.dumps(images)+'</script>')
    template=template.replace('<title>', '<meta name="description" content="'+CREDIT+'">\n<title>',1)
    scenes=([HERE/'fold/film.js',CHANGE/'icons.js',CHANGE/'draw.js',HERE/'fold/paper.js',HERE/'fold/deer.js']
            if folded else [HERE/'card.js',CHANGE/'icons.js',CHANGE/'draw.js',HERE/'ribbon.js',HERE/'ornaments.js'])
    finishing=HERE/'print.frag'
    if second:
        short=HERE/'second'
        scenes=[short/'edit.js',CHANGE/'icons.js',CHANGE/'draw.js',short/'clock.js',short/'hands.js',short/'celluloid.js']
        from second import music as sound_design
        impulses=json.dumps({'kick':sound_design.KICKS,'snare':sound_design.SNARES},separators=(',',':'))
        template=template.replace('<script>__CODE__</script>','<script>window.drumHits='+impulses+'</script>\n<script>__CODE__</script>')
    elif snow:
        short=HERE/'snow'
        scenes=[short/'edit.js',CHANGE/'icons.js',CHANGE/'draw.js',short/'crystal.js']
    if second or snow:
        stem='chrono' if second else 'snow'
        shaders='\n'.join(f'<script type="text/plain" id="{stem}-{ext}">'+read(short/f'{stem}.{ext}')+'</script>' for ext in ('vert','frag'))
        template=template.replace('<script>__CODE__</script>',shaders+'\n<script>__CODE__</script>')
        finishing=short/'finish.frag'
    script='\n'.join(read(p) for p in [*scenes,CHANGE/'player.js',HERE/'photos.js'])
    music=base64.b64encode(audio.read_bytes()).decode()
    return template.replace('__AUDIO__','src="data:audio/mp4;base64,'+music+'"').replace('__FILM__',read(finishing)).replace('__CODE__',script)


def render(directory, name, score, preview, frames=FRAMES, samples=SAMPLES, title='Christmas, With Love'):
    html=directory/(name+'.html')
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',args=['--enable-gpu','--use-angle=d3d11'])
        page=browser.new_page(offline=True,accept_downloads=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(html.as_uri()+'#export')
        page.evaluate('window.readyPhotos')
        page.evaluate('film.size(1280)')
        def frame(index):
            if errors: raise RuntimeError(errors)
            return base64.b64decode(page.evaluate('i=>film.frame(i)',index))
        sheet=Image.new('RGB',(320*5,240*3))
        for j,frame_id in enumerate(samples):
            with Image.open(io.BytesIO(frame(frame_id))) as im:
                sheet.paste(im.resize((320,240),Image.Resampling.LANCZOS),(j%5*320,j//5*240))
        sheet.save(directory/(name+'-frames.jpg'),quality=93)
        if not preview:
            film=directory/(name+'.mp4')
            enc=ENCODE.copy();enc[enc.index('-crf')+1]='18'
            command=[FF,'-v','error','-y','-f','image2pipe','-framerate',RATE,'-i','-','-i',score,
                     '-map','0:v','-map','1:a','-c:a','copy','-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv',
                     *enc,'-metadata','title='+title,'-metadata','comment='+CREDIT,film]
            with subprocess.Popen(command,stdin=subprocess.PIPE) as encoder:
                for i in range(frames):
                    encoder.stdin.write(frame(i))
                    if i%128==0:print(i,flush=True)
            if encoder.returncode:raise RuntimeError('Encoder failed')
            video,sound=streams(film)
            assert (video['width'],video['height'],video['nb_frames'],video['avg_frame_rate'])==(1280,960,str(frames),RATE)
            assert sound['channels']==2 and abs(float(sound['duration'])-float(frames/Fraction(RATE)))<.025
            run('-xerror','-i',film,'-f','null','-')
        if errors: raise RuntimeError(errors)
        browser.close()


def main():
    parser=argparse.ArgumentParser()
    selection=parser.add_mutually_exclusive_group()
    selection.add_argument('--photos',type=Path,nargs='+',default=[],help='One to three photos in screen order')
    selection.add_argument('--card',type=Path,help='Use the images from a saved personalized HTML card')
    edition=parser.add_mutually_exclusive_group()
    edition.add_argument('--fold',action='store_true',help='Make the DO NOT FOLD origami reindeer edition')
    edition.add_argument('--second',action='store_true',help='Make the ONE MORE SECOND chronograph edition')
    edition.add_argument('--snow',action='store_true',help='Make the SNOWPRINT looping crystal edition')
    parser.add_argument('--preview',action='store_true',help='Build the editable card and contact sheet only')
    args=parser.parse_args()
    if len(args.photos)>3:parser.error('The film has three photo positions.')
    cache=OUT/'source';cache.mkdir(parents=True,exist_ok=True)
    assets=[(cache/(note+'.mp3'),PIANO+note+'.mp3') for note in KEYS.values()]
    if not args.card:
        assets.extend((cache/(name+'.jpg'),TILE+key+'v.jpg') for name,key,_ in ARCHIVE[len(args.photos):])
    with ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(fetch,assets))
    images=SavedPhotos().read(args.card) if args.card else prepare_photos(args.photos,cache)
    name='Christmas-personal' if args.card or args.photos else 'Christmas-with-love'
    compose_score=compose
    frames,samples,title=FRAMES,SAMPLES,'Christmas, With Love'
    directory=OUT
    if args.fold:
        from fold import music
        compose_score=music.compose
        frames,samples,title=music.FRAMES,[12,49,79,111,138,163,204,246,280,315,392,461,538,575,637],'DO NOT FOLD'
        directory=OUT/'fold'
        name='DO-NOT-FOLD-personal' if args.card or args.photos else 'DO-NOT-FOLD'
    elif args.second:
        from second import music
        compose_score=music.compose
        frames,samples,title=640,[21,51,71,112,132,149,177,213,234,267,309,366,427,540,589],'ONE MORE SECOND'
        directory=OUT/'second'
        name='ONE-MORE-SECOND-personal' if args.card or args.photos else 'ONE-MORE-SECOND'
    elif args.snow:
        from snow import music
        compose_score=music.compose
        frames,samples,title=music.FRAMES,[0,42,70,95,137,174,197,219,254,290,341,365,430,489,539],'SNOWPRINT'
        directory=OUT/'snow'
        name='SNOWPRINT-personal' if args.card or args.photos else 'SNOWPRINT'
    directory.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=directory) as tmp:
        stage=Path(tmp)
        compose_score(FF,cache,stage/'score.wav')
        score=stage/'score.m4a'
        run('-i',stage/'score.wav','-c:a','aac','-b:a','256k',score)
        (stage/(name+'.html')).write_text(package(images,score,args.fold,second=args.second,snow=args.snow),'utf-8')
        render(stage,name,score,args.preview,frames,samples,title)
        for file in stage.glob(name+'*'):file.replace(directory/file.name)


if __name__=='__main__': main()
