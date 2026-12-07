"""Optical plates and picture edit for one rainy evening, in a 640 × 480 camera gate."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter


# Half-open frame ranges. Motion picks up where each previous glimpse left off.
GLIMPSES = (
    (864, 904, 0, 0, .04, .53),
    (916, 946, 1, 0, .02, .42),
    (957, 1000, 2, 0, .00, .38),
    (1016, 1046, 0, 1, .58, 1.),
    (1047, 1073, 1, 1, .48, 1.),
    (1084, 1140, 2, 1, .39, 1.),
)
W, H = 640, 480


def glimpse(frame):
    for first, last, scene, take, start, end in GLIMPSES:
        if first <= frame < last:
            t = (frame - first) / (last - first - 1)
            return scene, take, start + (end-start)*t, t
    return None


def curve(points):
    """A path starts at a pair, followed by cubic control/control/end triples."""
    pts = np.asarray(points, dtype=float).reshape(-1, 2)
    t = np.linspace(0, 1, 19)[1:, None]
    pieces = [pts[:1]]
    for k in range(0, len(pts)-1, 3):
        a,b,c,d = pts[k:k+4]
        pieces.append((1-t)**3*a + 3*(1-t)**2*t*b + 3*(1-t)*t**2*c + t**3*d)
    return [tuple(p) for p in np.vstack(pieces)]


class Plate:
    def __init__(self, seed):
        self.image = Image.new("RGBA", (W,H))
        self.pen = ImageDraw.Draw(self.image)
        self.rng = np.random.default_rng(seed)

    def stroke(self, pts, color, width=1):
        self.pen.line(curve(pts), fill=tuple(color), width=width, joint="curve")

    def body(self, pts, color, depth=10, grain=3., highlight=(24,27,24), fiber=False):
        contour = curve(pts)
        mask = Image.new("L",(W,H))
        ImageDraw.Draw(mask).polygon(contour,fill=255)
        bounds = mask.getbbox()
        if not bounds:
            return
        l,t,r,b = bounds
        alpha = np.asarray(mask.crop(bounds))
        dist = distance_transform_edt(np.pad(alpha>0,1))[1:-1,1:-1].astype("f")
        dy,dx = np.gradient(gaussian_filter(dist,1.8))
        lift = np.exp(-dist/max(depth,1.)) * (.24 + .76*np.clip(dx*.74+dy*.62,-1,1))
        yy,xx = np.mgrid[t:b,l:r]
        noise = self.rng.normal(size=alpha.shape).astype("f")
        broad = gaussian_filter(noise,6)
        field = grain*noise + 42*grain*broad*.31
        if fiber:
            field += 2.4*np.cos(.72*xx+1.58*yy) + 2.*np.cos(1.4*xx-.65*yy)
        # Round the lit and unlit sides of each form under the street window.
        # A broad reflected band sits inside the contour on fabric and skin.
        nx=(xx-l)/(r-l); ny=(yy-t)/(b-t)
        crown=np.exp(-((nx+.27*ny-.30)/.34)**2)
        wrap=np.exp(-dist/max(depth*2.7,3))*(dx*.79+dy*.39)
        shading=.68+.24*crown+.23*wrap+.10*(1.-ny)+.06*np.sin(.048*xx+.021*yy)
        if fiber:
            folds=np.cos(9.*nx+3.*ny+1.2*np.sin(ny*7.))
            shading+=.075*folds+.055*np.cos(27.*nx+11.*ny)*np.exp(-((ny-.67)/.26)**2)
        rgb = shading[...,None]*color + lift[...,None]*highlight + field[...,None]
        self.image.paste(Image.fromarray(np.uint8(np.clip(rgb,0,255))), (l,t), mask.crop(bounds))


def umbrella_people():
    p = Plate(368)
    # Trousers, heels, then a long wool overcoat and a belted raincoat.
    p.body([250,314, 257,319,282,309,297,319, 297,349,292,384,288,414,
            284,419,277,417,273,415, 273,392,275,362,271,350,
            265,372,262,397,258,416, 252,418,245,416,244,412, 245,384,246,340,250,314],
           (30,35,37),7,2)
    p.body([292,320, 308,322,337,320,350,321, 349,354,344,384,342,406,
            338,411,333,410,329,406, 327,379,328,353,326,346,
            322,370,320,393,318,411, 315,415,309,415,305,412, 303,380,300,347,292,320],
           (36,39,40),6,2)
    for x,y in [(250,415),(281,416),(311,412),(336,406)]:
        p.pen.ellipse((x-9,y-4,x+8,y+4),fill=(22,27,29))
    p.body([265,194, 268,201,283,204,291,201, 301,205,312,214,318,238,
            320,263,317,291,311,326, 302,335,255,340,236,328,
            239,305,245,284,244,267, 238,279,235,289,231,295,
            225,296,220,292,220,286, 226,261,228,234,236,215, 242,206,256,206,265,194],
           (65,72,68),14,3.7,fiber=True)
    p.stroke([262,208,254,243,256,296,249,323],(50,58,55),2)
    p.stroke([288,209,286,246,283,288,281,332],(46,53,51))
    p.body([246,216,251,216,258,224,256,233,252,250,247,269,238,285,
            234,291,227,291,224,286,227,271,232,241,237,225,240,220,241,217,246,216],
           (61,67,62),5,2.5,(28,32,24),True)
    p.body([255,165, 252,148,272,139,284,146, 298,149,301,164,295,180,
            292,188,287,194,287,203, 279,207,264,202,261,197, 263,186,255,181,255,165],
           (39,35,31),7,3.1,(42,35,21))
    p.body([323,209, 330,213,336,218,347,221, 360,232,360,258,359,277,
            360,301,366,332,368,351, 349,359,313,363,291,355,
            295,327,295,306,297,284, 291,280,288,273,285,267,
            287,259,290,251,292,242, 294,223,309,221,323,209],
           (83,75,65),13,3.6,(32,30,23),True)
    p.stroke([346,235,353,260,349,281,349,296],(65,58,51),2)
    p.stroke([298,281,315,284,341,280,357,276],(53,49,44),3)
    p.stroke([323,280,330,297,322,315,327,337],(56,52,46),2)
    p.body([348,231,354,233,358,244,359,254,361,270,361,283,359,298,
            354,302,350,301,346,299,346,285,345,268,343,247,342,238,344,234,348,231],
           (79,74,62),5,2.4,(32,31,23),True)
    p.body([298,201, 300,187,315,178,331,183, 344,188,346,204,345,219,
            333,223,315,227,303,222, 304,215,297,209,298,201],
           (42,32,28),7,2.5,(44,32,21))
    p.body([300,217, 307,220,325,220,341,215, 347,218,346,225,341,228,
            335,231,328,229,322,232, 325,244,329,250,330,258,
            325,262,321,262,316,261, 315,250,312,241,310,231,
            305,228,298,225,300,217],(109,61,49),5,3.,(30,21,14),True)
    return p.image


def canopy():
    p=Plate(361)
    p.stroke([297,254, 302,226,312,146,317,102],(112,108,87),2)
    p.stroke([294,249, 290,264,299,266,301,250],(82,66,48),3)
    # Shallow scallops on the lower edge distinguish the canopy from a dome.
    p.body([166,173, 179,136,253,101,317,104, 369,100,426,126,454,158,
            436,156,426,158,413,166, 399,161,382,163,365,174,
            347,167,323,169,307,180, 282,168,261,170,242,178,
            223,169,204,169,191,177, 179,172,173,172,166,173],
           (66,78,77),22,3.3,(58,63,53),True)
    for end,bend in [((191,175),(237,130)),((242,177),(270,120)),
                     ((307,178),(312,121)),((365,173),(350,121)),((413,165),(381,119))]:
        x,y=end; bx,by=bend
        p.stroke([317,104,bx,by,bx+(x-bx)*.77,y-24,x,y],(43,53,53),2)
        p.stroke([317,104,bx+2,by+1,bx+(x-bx)*.77+1,y-22,x+1,y-2],(85,93,86))
    p.stroke([315,106,316,102,317,99,317,97],(51,61,59),3)
    return p.image


def bus_people():
    a,b=Plate(810),Plate(811)
    # Rear three-quarter view. Keep the heads on separate negatives so the lean
    # can pivot about the seated person's hip rather than sliding a photograph.
    a.body([375,217, 386,223,411,223,423,212, 442,220,465,231,485,241,
            508,269,530,365,546,471, 495,486,340,488,282,476,
            282,421,294,310,310,265, 318,243,354,235,375,217],
           (93,89,73),26,4.5,(39,40,32),True)
    a.stroke([437,235,463,248,476,275,477,299],(66,66,55),3)
    a.stroke([326,265,358,253,403,249,436,244],(67,69,58),2)
    a.stroke([452,268,441,319,441,392,450,441],(84,81,68),2)
    a.body([373,181, 378,174,400,174,412,181, 410,200,412,213,422,220,
            413,234,381,241,362,232, 371,214,374,202,373,181],(124,94,71),11,2.)
    a.body([360,223, 373,229,399,232,420,214, 426,214,432,218,435,221,
            425,234,403,241,380,245, 368,244,354,237,350,233,
            352,232,358,227,360,223],(64,69,61),5,3.4,fiber=True)
    a.body([341,158, 331,130,341,102,359,89, 377,73,407,75,426,88,
            450,100,454,128,450,150, 447,171,437,191,425,205,
            415,216,394,221,384,216, 376,209,374,198,363,194,
            348,189,343,175,341,158],(41,39,33),14,3.8,(52,46,30))
    # Irregular highlights in the crown follow the direction of the hair.
    for _ in range(100):
        x=a.rng.uniform(356,430); y=88+.012*(x-390)**2+a.rng.uniform(0,22)
        dx=a.rng.uniform(-12,4); v=int(a.rng.uniform(39,63))
        a.stroke([x,y,x-8,y+3,x+dx-4,y+11,x+dx,y+17],(v,v-3,v-12))
    a.body([345,161, 343,155,348,149,353,151, 363,155,362,170,357,178,
            351,183,346,175,345,169, 345,167,345,164,345,161],
           (112,83,62),4,2.)
    a.stroke([348,162,353,151,358,162,353,170],(75,60,47),2)
    b.body([235,252, 252,259,280,258,296,245, 312,254,328,278,331,304,
            341,348,347,414,350,479, 292,485,196,485,156,478,
            162,434,165,369,176,315, 184,283,209,271,235,252],
           (62,72,74),22,4.,(42,44,37),True)
    b.body([220,248, 237,255,266,258,291,244, 301,249,308,262,309,273,
            300,282,276,290,253,289, 246,313,238,346,229,370,
            215,370,204,365,199,358, 216,328,221,304,225,282,
            212,273,207,263,220,248],(118,67,55),12,4.,(51,33,24),True)
    for j in range(5):
        b.stroke([218,256+j*3,244,273+j*3,272,274+j*3,298,254+j*3],(97+j*2,58+j,48+j))
    b.body([213,214, 197,189,200,164,215,143, 230,122,253,115,276,119,
            306,123,319,146,319,171, 317,191,322,209,331,227,
            324,239,310,249,292,255, 277,267,251,271,230,265,
            238,259,235,252,231,247, 227,254,221,259,214,262,
            221,248,222,239,213,214],(45,36,32),16,2.8,(66,53,36))
    for _ in range(120):
        x=b.rng.uniform(219,297)
        y=132+.012*(x-256)**2+b.rng.uniform(-3,11)
        length=b.rng.uniform(48,100); shift=.18*(x-255)+7
        v=int(b.rng.uniform(39,62))
        b.stroke([x,y,x-13,y+length*.34,x+shift+7,y+length*.70,x+shift,y+length],(v,v-7,v-12))
    return a.image,b.image


def sleeve_and_hand():
    coat,hand=Plate(141),Plate(142)
    # The diagonal cuff is pinched between index finger and thumb. One hand
    # is enough to describe the gesture, even at the macro lens's shallow focus.
    # The wearer's relaxed hand falls out of the open cuff into the shadow.
    coat.body([344,248,359,253,390,281,405,299,393,312,378,321,365,332,
               357,343,348,356,337,362,326,371,316,379,309,379,
               303,379,302,375,305,371,296,377,287,379,283,376,
               281,372,285,367,290,363,278,367,270,369,265,364,
               262,361,267,354,273,350,262,353,253,354,251,350,
               248,346,256,340,262,336,274,328,284,320,290,309,
               281,315,271,318,262,315,257,313,256,307,261,304,
               274,299,281,287,294,280,308,272,329,269,344,248],
              (115,94,78),17,2.2,(48,43,35))
    for pts in ([273,349,288,343,302,325,310,319],[289,363,303,353,318,335,324,327],
                [305,371,319,359,332,343,335,338]):
        coat.stroke(pts,(82,70,61),2)
    coat.body([658,39, 574,73,499,116,436,163, 402,185,370,196,350,211,
               326,224,314,245,318,263, 331,282,364,308,398,330,
               429,332,476,292,512,281, 568,261,620,245,661,236,
               668,167,670,97,658,39],(108,103,85),31,5.2,(49,51,41),True)
    coat.body([349,202, 367,197,384,191,398,179, 408,217,439,263,471,293,
               449,308,423,328,397,334, 366,319,333,290,314,262,
               312,243,325,220,349,202],(92,91,76),12,4.4,(48,49,38),True)
    coat.stroke([398,186,414,235,441,269,465,291],(55,60,52),3)
    coat.stroke([403,185,422,236,445,262,469,288],(135,129,103),2)
    coat.stroke([405,202,457,192,490,159,533,132],(82,83,70),3)
    coat.stroke([430,234,458,233,495,212,517,199],(87,86,72),2)
    coat.stroke([343,218,363,211,384,208,394,207],(65,67,57),2)
    coat.stroke([336,259,358,256,383,242,408,240],(61,66,57),3)
    coat.stroke([343,264,360,261,385,250,403,249],(109,107,89),2)
    coat.pen.ellipse((382,268,403,286),fill=(48,46,39))
    coat.pen.ellipse((384,267,402,281),fill=(97,85,59))
    coat.pen.arc((383,266,402,281),174,314,fill=(148,131,95),width=2)
    for x in (390,396):
        coat.pen.ellipse((x,272,x+2,275),fill=(49,44,37))
    # Other fingers fold into the palm; the visible index has two distinct joints.
    hand.body([262,229,279,221,296,217,312,219,321,219,334,222,337,226,
               341,230,338,234,333,235,323,235,319,233,314,235,
               323,234,334,238,335,242,335,246,330,249,325,249,
               316,247,307,247,300,252,288,257,267,251,262,229],
              (114,88,72),6,1.8,(37,31,25))
    hand.body([174,259, 197,253,216,247,233,233, 247,221,260,209,279,206,
               298,201,312,204,328,202, 341,201,348,197,356,197,
               361,198,364,203,360,208, 355,212,345,212,338,216,
               328,223,317,229,307,235, 301,240,301,246,308,251,
               315,258,323,262,327,264, 332,267,340,265,346,263,
               352,261,357,265,355,270, 351,277,343,280,333,280,
               327,283,322,285,314,283, 308,289,298,292,287,291,
               278,296,268,297,256,295, 242,296,226,305,207,317,
               192,309,180,285,174,259],(156,124,101),14,2.7,(58,50,37))
    hand.stroke([253,232,272,220,292,221,308,217],(147,115,93),2)
    hand.stroke([234,245,251,240,265,228,285,225],(156,124,100))
    hand.stroke([222,266,241,264,259,248,269,244],(128,102,84))
    hand.stroke([277,256,291,248,298,242,304,237],(119,93,77),2)
    hand.stroke([287,291,291,284,296,282,304,281],(107,87,71),2)
    hand.stroke([307,282,310,275,315,271,322,272],(113,88,70),2)
    hand.stroke([324,265,326,260,332,261,334,261],(128,99,79))
    hand.stroke([303,208,307,210,309,212,310,214],(125,98,79))
    hand.stroke([334,205,337,207,337,210,338,211],(129,104,84))
    hand.body([345,202,348,200,352,199,355,199,359,200,360,202,359,204,
               355,207,349,208,346,208,344,207,344,204,345,202],
              (177,146,125),2,1.4,(23,21,20))
    hand.stroke([342,268,347,264,351,264,353,266],(185,148,125),2)
    hand.body([-16,315, 35,294,119,263,175,239, 190,251,215,293,224,317,
               176,345,79,398,-12,435, -19,401,-17,350,-16,315],
              (104,62,53),20,4.6,(43,36,27),True)
    hand.body([155,244, 167,241,178,235,186,234, 203,250,220,291,231,310,
               222,318,208,326,195,330, 186,307,164,265,155,244],
              (112,67,56),8,3.4,(41,36,28),True)
    for i in range(10):
        x=158+i*3
        hand.stroke([x,245-i*1.08,x+17,265-i,x+28,293-i,x+40,323-i*1.3],
                    (91+i%3*5,54+i%3*3,47+i%3*2),2)
    return coat.image,hand.image


def alley():
    rng=np.random.default_rng(690)
    yy,xx=np.mgrid[:H,:W]
    haze=np.exp(-((xx-383)/159)**2-((yy-206)/115)**2)
    sky=np.stack([27+108*haze,44+104*haze,52+81*haze],axis=2)
    image=Image.fromarray(np.uint8(sky))
    draw=ImageDraw.Draw(image)
    van=np.array([377.,227.])
    def project(x,y,z):
        return tuple(van+np.array([x,1.64-y])*393/z)
    def facade(side,z0,z1,height,col):
        def point(z,y): return project(side*4.0,y,z)
        def patch(za,zb,low,high,fill):
            draw.polygon([point(za,low),point(zb,low),point(zb,high),point(za,high)],fill=fill)
        patch(z0,z1,0,height,col)
        for y in np.arange(.48,height-.6,1.58):
            for z in np.arange(z0+.34,z1-.3,1.19):
                light=rng.choice([0,1,2,3],p=[.43,.34,.17,.06])
                palette=[(22,31,34),(61,74,73),(139,120,86),(226,176,100)]
                c=palette[light]
                patch(z,min(z+.60,z1-.1),y,min(y+1.,height),c)
                draw.line((point(z+.32,y),point(z+.32,y+.98)),fill=col,width=1)
            draw.line((point(z0,y-.18),point(z1,y-.18)),fill=tuple(max(0,v-7) for v in col),width=2)
        draw.line((point(z0,0),point(z0,height)),fill=tuple(min(255,v+12) for v in col),width=1)
    for side in (-1,1):
        ends=[2,6,9,14,20,27,39,59]
        for i in range(len(ends)-2,-1,-1):
            z0,z1=ends[i:i+2]
            base=int(28+i*5+rng.integers(-5,5))
            facade(side,z0,z1-.14,rng.uniform(4.8,9.2),(base,base+11,base+12))
    # A lit doorway closes the end of the street, with rain haze in front of it.
    draw.rectangle((350,193,401,245),fill=(77,87,83))
    draw.rectangle((362,203,387,238),fill=(155,140,105))
    draw.rectangle((365,207,375,238),fill=(96,102,87))
    draw.line((381,204,381,240),fill=(84,86,73),width=2)
    draw.polygon([(347,198),(354,193),(401,193),(406,199)],fill=(54,67,67))
    for y in (41,53):
        draw.line(curve([54,y,187,y+39,314,y+45,508,y-7]),fill=(54,64,63),width=1)
    # Reflected window light breaks into short horizontal marks on uneven asphalt.
    street=np.asarray(image).copy()
    road=(yy>227) & (np.abs(xx-377)<(yy-227)*2.48+2)
    lane=32+21*np.exp(-((xx-371)/(16+np.maximum(yy-227,0)*.52))**2)
    glint=np.zeros((H,W))
    for x,strength in [(198,49),(328,34),(408,85),(524,53)]:
        dx=xx-(377+(x-377)*(.48+(yy-227)/150))
        glint+=strength*np.exp(-(dx/(10+np.maximum(yy-227,0)*.12))**2)
    n=gaussian_filter(rng.normal(size=(H,W)),(.46,4))
    shine=glint*(.49+1.25*n)
    pavement=np.stack((lane+shine*1.10,lane+7+shine*.84,lane+9+shine*.61),axis=2)
    street[road]=np.uint8(np.clip(pavement[road],0,255))
    image=Image.fromarray(street)
    d=ImageDraw.Draw(image)
    glow=Image.new("RGB",(W,H))
    lamp=ImageDraw.Draw(glow)
    for side,z in [(-1,6.7),(1,9.8),(-1,19),(1,25),(-1,38)]:
        x,y=project(side*3.45,3.37,z)
        bx,by=project(side*3.78,0,z)
        d.line((bx,by,bx,y+5,x,y),fill=(35,42,41),width=max(1,round(14/z)))
        r=max(1.5,30/z)
        lamp.ellipse((x-r,y-r*.57,x+r,y+r*.57),fill=(254,205,124))
    a=np.asarray(image,dtype=float)
    for radius,gain in [(1,1.35),(4,1.2),(13,2.7),(29,3.5)]:
        a+=gain*np.asarray(glow.filter(ImageFilter.GaussianBlur(radius)))
    return Image.fromarray(np.uint8(np.clip(a,0,255))).filter(ImageFilter.GaussianBlur(.95))


def negatives():
    coat,hand=sleeve_and_hand()
    tall,leaning=bus_people()
    return [umbrella_people(),canopy(),coat,hand,tall,leaning],alley()
