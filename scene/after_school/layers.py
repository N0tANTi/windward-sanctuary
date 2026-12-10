"""Build a clean room plate and isolate the recorded performance. BGR, native size."""
import cv2
import numpy as np


class HeadTrack:
    """Register the blink, game flashes and drifting head to a first-pose trimap."""
    outline=np.array([
        (548,214),(540,222),(538,231),(540,240),(549,246),(563,246),(581,248),
        (596,252),(608,260),(612,262),(619,255),(638,244),(635,252),(629,260),
        (639,259),(632,266),(654,264),(646,273),(641,278),(646,280),(637,288),
        (632,295),(637,306),(639,329),(643,363),(646,393),(624,395),(616,343),
        (612,326),(603,340),(598,348),(581,352),(589,358),(604,370),(623,393),
        (538,397),(540,381),(536,376),(531,390),(533,374),(537,356),(526,355),
        (524,379),(520,369),(519,355),(509,354),(506,352),(504,344),(501,338),
        (501,318),(508,317),(502,312),(500,304),(499,292),(501,279),(490,277),
        (480,278),(497,273),(506,265),(513,259),(503,262),(511,255),(526,250),
        (540,247),(534,243),(531,237),(531,226),(534,220),(540,216)],np.float32)

    def __init__(self, first, origin, scale):
        self.origin=np.array(origin)
        self.scale=scale
        self.reference=self.gray(first)
        self.shape=(self.outline*scale-self.origin)/2
        sample=np.zeros_like(self.reference)
        cv2.fillPoly(sample,[np.round(self.shape).astype(np.int32)],255)
        sample=cv2.erode(sample,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
        self.corners=cv2.goodFeaturesToTrack(self.reference,100,.002,4,mask=sample)
        self.last=np.float32([[1,0,0],[0,1,0]])

    @staticmethod
    def gray(bgr):
        return cv2.cvtColor(cv2.resize(bgr,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY)

    def mask(self, frame):
        now=self.gray(frame)
        pts,valid,_=cv2.calcOpticalFlowPyrLK(self.reference,now,self.corners,None,
                                             winSize=(25,25),maxLevel=3)
        good=valid.ravel()>0
        if good.sum()>=6:
            affine,inliers=cv2.estimateAffinePartial2D(self.corners[good],pts[good],ransacReprojThreshold=2.5)
            if affine is not None and inliers.sum()>=6 and .83<np.linalg.norm(affine[0,:2])<1.18:
                self.last=affine
        outline=cv2.transform(self.shape[None].astype(np.float32),self.last)[0]
        result=np.zeros_like(now)
        cv2.fillPoly(result,[np.round(outline).astype(np.int32)],255)
        return result


class Room:
    def __init__(self, first):
        self.first = first
        self.h, self.w = first.shape[:2]
        self.scale = self.w / 1152

    def xy(self, points):
        return np.round(np.array(points) * self.scale).astype(np.int32)

    def polygon(self, points):
        mask = np.zeros((self.h, self.w), np.uint8)
        cv2.fillPoly(mask, [self.xy(points)], 255, lineType=cv2.LINE_AA)
        return mask

    def radius(self, r):
        d = round(r*self.scale)*2+1
        return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d,d))

    def clear_legs(self, samples):
        # Where a foot crosses the table, choose an actual unobstructed exposure.
        # Farther from skin (including its outline) is a better observation.
        (x,y),(end,bottom) = self.xy([(728,225),(1042,440)])
        best = np.zeros((bottom-y,end-x), np.float32)
        recovered = self.first.copy()
        roi = recovered[y:bottom,x:end]
        (hx,hy),(hr,hb)=self.xy([(460,185),(683,399)])
        head_slice=np.s_[hy:hb,hx:hr]
        seen=np.zeros((hb-hy,hr-hx),bool)
        observed=self.first[head_slice].copy()
        track=HeadTrack(self.first[head_slice],(hx,hy),self.scale)
        for f in samples:
            head=f[head_slice]
            silhouette=track.mask(head)
            margin=cv2.dilate(silhouette,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)))
            safe_head=cv2.resize(margin,(hr-hx,hb-hy))==0
            take=safe_head & ~seen
            observed[take]=head[take]
            seen|=take
            crop = f[y:bottom,x:end]
            b,g,r = cv2.split(crop.astype(np.int16))
            skin = ((r>139)&(g>110)&(b>118)&(r-g>8)&(r-g<55)&
                    (b-g>2)&(b-g<37)&(r-b>-2)&(r-b<38))
            safe = np.minimum(cv2.distanceTransform((~skin).astype(np.uint8),cv2.DIST_L2,3),16*self.scale)
            better = safe > best + 1
            roi[better] = crop[better]
            best[better] = safe[better]
        return recovered,head_slice,observed,seen

    def carpet(self):
        # Sample the pile from a bare part of the same rug. Preserve its fine grain.
        (x,y),(r,b) = self.xy([(904,424),(934,492)])
        tile=self.first[y:b,x:r]
        tile=cv2.hconcat([tile,cv2.flip(tile,1)])
        tile=cv2.vconcat([tile,cv2.flip(tile,0)])
        return np.tile(tile, (1+self.h//tile.shape[0],1+self.w//tile.shape[1],1))[:self.h,:self.w].copy()

    def clean(self, samples):
        base,head_slice,observed,seen = self.clear_legs(samples)
        first = self.first
        art = self.carpet()
        def poly(points, rgb):
            cv2.fillPoly(art,[self.xy(points)],rgb[::-1],lineType=cv2.LINE_AA)
        def edge(points, rgb, width=1):
            cv2.polylines(art,[self.xy(points)],False,rgb[::-1],max(1,round(width*self.scale)),cv2.LINE_AA)
        # Continue the timber floor, woven stripes, sofa hem and table apron.
        poly([(438,192),(645,192),(644,278),(478,279),(438,289)],(248,191,155))
        edge([(458,275),(500,275),(570,275),(610,276)],(78,63,50),1)
        poly([(438,199),(642,198),(635,263),(570,268),(448,269),(421,257)],(101,109,82))
        edge([(457,257),(500,260),(550,261),(584,262)],(62,67,52),.9)
        poly([(486,187),(622,187),(624,246),(600,248),(562,253),(539,255),(523,255),
              (513,252),(507,249),(502,243)],(131,144,183))
        edge([(501,242),(505,248),(511,251),(519,254),(528,255),(541,255),(563,253),(599,249)],(43,49,57),1.25)
        edge([(539,193),(539,221),(539,238)],(97,107,140),1)
        edge([(486,278),(529,278),(595,278)],(70,53,40),1.1)
        poly([(489,282),(598,280),(595,284),(483,286)],(246,191,149))
        poly([(600,265),(641,249),(940,271),(942,341),(907,349),(846,338),(758,342),(659,344),(606,340)],(67,62,41))
        poly([(608,266),(649,272),(648,304),(645,317),(639,327),(634,331),(611,333)],(78,94,73))
        edge([(609,264),(610,332),(633,331),(638,327),(644,316),(648,303),(649,273)],(36,44,36),1.2)
        poly([(595,250),(609,240),(636,238),(660,246),(679,258),(681,273),(649,269),
              (622,265),(608,261),(598,257),(595,255)],(225,191,154))
        poly([(595,254),(603,258),(614,262),(631,266),(652,269),(684,274),(684,286),
              (653,281),(631,277),(615,273),(602,269),(595,265)],(166,128,108))
        edge([(595,250),(595,262),(598,266),(611,272),(633,278),(652,281),(684,286)],(54,44,40),1.1)
        edge([(595,254),(603,258),(617,263),(637,267),(657,270),(684,274)],(63,52,48),1.05)
        # Complete the game case's end flap with texture from its visible cover.
        case_mask=self.polygon([(488,294),(509,292),(531,314),(531,329),(517,333),
                                (520,338),(504,340),(485,342)])
        yy,xx=np.where(case_mask>0)
        pivot=492*self.scale
        sample_x=np.int32(np.clip(pivot-(xx-pivot)*.63,0,self.w-1))
        sample_y=np.int32(np.clip(yy+(xx-sample_x)*.13,0,self.h-1))
        art[yy,xx]=first[sample_y,sample_x]
        edge([(509,292),(531,314),(531,329),(518,333)],(55,46,47),1)
        # Fill only the first pose. Leave all the exposed drawing intact.
        body=self.polygon([
            (532,239),(530,231),(530,224),(536,216),(550,212),(545,220),(540,227),(540,235),(548,243),
            (566,243),(582,245),(596,251),(612,260),(622,253),(639,244),(639,253),(655,247),
            (643,261),(656,257),(642,280),(643,296),(639,307),(644,399),(659,418),(679,431),
            (707,416),(729,410),(750,416),(772,420),(781,434),(834,439),(819,406),(823,398),
            (871,398),(884,415),(897,456),(903,485),(900,500),(873,508),(874,519),(854,528),
            (811,530),(822,539),(830,545),(814,542),(789,530),(770,534),(740,537),(705,537),
            (661,527),(681,560),(679,574),(645,580),(586,570),(559,560),(534,558),(519,542),
            (513,525),(482,518),(453,518),(433,515),(417,506),(416,493),(421,480),(420,467),
            (427,453),(448,444),(459,443),(466,450),(492,447),(513,440),(523,426),(532,399),
            (539,375),(529,394),(527,387),(530,368),(525,360),(521,382),(518,386),(517,357),
            (509,355),(504,355),(501,349),(497,345),(502,341),(499,335),(504,324),(501,315),
            (497,321),(497,302),(496,294),(496,280),(502,266),(511,259),(500,263),(506,254),(525,245)])
        # Below the shins the same rug continues into the small moving knee region.
        draw = cv2.dilate(body,self.radius(3))>0
        (x0,y0),(x1,y1)=self.xy([(773,389),(913,415)])
        draw[y0:y1,x0:x1]=False
        draw |= self.polygon([(749,414),(841,416),(906,436),(906,500),(866,510),
                              (859,535),(787,540),(731,536)])>0
        # Preserve the foreground cat throughout the repair.
        cat=self.cat()
        draw[cat>30]=False
        cleaned=base.copy()
        cleaned[draw]=art[draw]
        protect=self.polygon([(614,213),(635,212),(642,252),(639,256),(634,259),
                              (627,259),(622,258),(619,255)])
        protect |= self.polygon([(652,206),(680,207),(680,275),(651,270),(648,267),(654,262)])
        cleaned[protect>0]=first[protect>0]
        # The green hair ribbon crosses the cup. Continue the ceramic highlight
        # down to its base, keeping the top and the visible part of the wall.
        cup_fix=self.polygon([(618,249),(638,243),(641,244),(641,252),(638,257),
                              (634,259),(625,260),(620,257)])
        cy,cx=np.where(cup_fix>0)
        cleaned[cy,cx]=first[np.clip(cy-round(11*self.scale),0,self.h-1),cx]
        cv2.polylines(cleaned,[self.xy([(620,254),(621,257),(626,259),(633,259),
                                        (638,257),(641,254)])],False,(44,48,54),round(1.1*self.scale),cv2.LINE_AA)
        # Use observed scenery wherever the moving head actually exposes it.
        # Below this band, the forearm and the fixed upper torso also occlude it.
        limit=round((342-185)*self.scale)
        seen[limit:]=False
        cleaned[head_slice][seen]=observed[seen]
        # Lower edge of the booklet is just above the reclining character.
        keep_book=self.polygon([(703,394),(749,393),(777,394),(795,405),(818,407),
                                (816,410),(767,414),(746,409),(710,406)])
        cleaned[keep_book>0]=base[keep_book>0]
        # Join interrupted ink lines across the boundary between the observed
        # exposures and the small area that no frame in the shot reveals.
        art=cleaned
        poly([(539,237),(539,219),(552,219),(552,237)],(131,144,183))
        edge([(539,219),(539,238)],(95,105,136),.8)
        poly([(550,252),(559,251),(573,251),(586,254),(594,258),(594,264),(549,261)],(101,109,82))
        poly([(550,250),(558,246),(588,246),(594,249),(594,259),(586,257),(578,255),
              (570,254),(560,253),(550,254)],(131,144,183))
        edge([(548,254),(556,253),(563,253),(570,253.5),(577,254.5),(583,256),
              (589,258),(594,259.5)],(46,50,54),.95)
        poly([(605,269),(650,279),(649,314),(644,327),(632,338),(607,338)],(67,62,41))
        poly([(610,272),(649,281),(648,306),(646,316),(642,323),(637,329),
              (630,333),(625,335),(613,335)],(77,94,75))
        edge([(610,272),(613,335),(625,335),(630,333),(637,329),(642,323),
              (646,316),(648,306),(649,281)],(38,46,38),1)
        top=[(600,256.5),(608,259.5),(618,262.1),(628,264.6),(639,266.7),(650,268.8)]
        poly([(x,y-2) for x,y in top]+[(x,y+3) for x,y in reversed(top)],(225,191,154))
        poly(top+[(x,y+3) for x,y in reversed(top)],(166,128,108))
        edge(top,(66,52,45),.95)
        return cleaned,cat

    def cat(self):
        roi=self.polygon([(527,648),(544,610),(561,574),(580,535),(593,513),(601,513),
                          (633,566),(701,566),(735,515),(746,512),(759,534),(778,591),
                          (798,622),(815,648)])
        navy=cv2.inRange(self.first,(31,20,16),(53,41,36))
        navy=cv2.morphologyEx(navy,cv2.MORPH_OPEN,self.radius(1))
        navy=cv2.bitwise_and(navy,roi)
        collar_roi=self.polygon([(625,567),(666,565),(706,567),(707,602),(625,602)])
        tan=cv2.inRange(self.first,(37,76,95),(96,138,178))
        solid=(navy>0)|((collar_roi>0)&(tan>0))
        silhouette=np.maximum.accumulate(solid,axis=0).astype(np.uint8)*255
        silhouette=cv2.dilate(silhouette,self.radius(.85))
        return cv2.bitwise_and(silhouette,roi)


def actor_alpha(frame, room, scale, cat, origin, head_pose):
    """Grow a contiguous matte from the cel colours, then resolve the native ink edge."""
    h,w=frame.shape[:2]
    small=(w//2,h//2)
    view=cv2.resize(frame,small,interpolation=cv2.INTER_AREA)
    ref=cv2.resize(room,small,interpolation=cv2.INTER_AREA)
    delta=np.max(cv2.absdiff(view,ref),axis=2)
    b,g,r=cv2.split(view.astype(np.int16))
    ys=(np.arange(small[1])[:,None]*2+origin[1])/scale
    xs=(np.arange(small[0])[None,:]*2+origin[0])/scale
    skin=(r>145)&(g>108)&(b>128)&(r-g>6)&(r-g<56)&(b-g>2)&(b-g<42)&(r-b>-5)&(r-b<42)
    hair=(r>160)&(g>130)&(b>85)&(r-g>6)&(r-g<52)&(g-b>10)&(g-b<62)
    flash=(r>220)&(g>215)&(b>211)&(delta>21)
    ribbon=(g>124)&(g>r-5)&(g>b+3)&(g-r<38)&(delta>12)&(xs>582)&(ys>226)&(ys<326)

    def large(mask, minimum):
        n,ids,stats,_=cv2.connectedComponentsWithStats(np.uint8(mask),8)
        keep=(stats[:,cv2.CC_STAT_AREA]>=minimum).astype(np.uint8)*255
        keep[0]=0
        return keep[ids]

    def envelope(mask):
        # Fill enclosed linework, including the eye and fine strands of hair.
        contours,_=cv2.findContours(mask,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
        fill=np.zeros_like(mask)
        cv2.drawContours(fill,contours,-1,255,cv2.FILLED)
        return fill

    k3=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3))
    k5=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5))
    k7=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))
    seed=np.uint8(delta>22)*255
    head=(xs>454)&(xs<663)&(ys<374)
    top=((skin|hair|flash|ribbon)&head&((delta>11)|((xs>520)&(xs<585)&(ys>270)&(ys<320))))
    top=large(cv2.morphologyEx(np.uint8(top)*255,cv2.MORPH_OPEN,k3),36)
    top=envelope(cv2.morphologyEx(top,cv2.MORPH_CLOSE,k5))
    head_ink=(cv2.dilate(top,k7)>0)&(delta>10)
    margin=cv2.dilate(head_pose,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11)))
    inside=cv2.erode(head_pose,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
    seed[head]=np.uint8(((((top>0)|head_ink)&(margin>0))|((inside>0)&(delta>7)))[head])*255
    legs=(xs>755)&(ys<500)&((ys<412)|(xs>801))
    muscle=large(cv2.morphologyEx(np.uint8((skin|flash)&legs&(delta>16))*255,cv2.MORPH_OPEN,k3),110)
    muscle=envelope(cv2.morphologyEx(muscle,cv2.MORPH_CLOSE,k5))
    leg_ink=(cv2.dilate(muscle,k7)>0)&(delta>12)
    seed[legs]=np.uint8(((muscle>0)|leg_ink)[legs])*255
    seed=cv2.morphologyEx(seed,cv2.MORPH_CLOSE,k3)
    # Keep the connected figure and long fine curls; tiny independent lines
    # on the background's magazine covers must not travel with the character.
    dense=large(seed,105)
    contours,hierarchy=cv2.findContours(dense,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_SIMPLE)
    if hierarchy is not None:
        for i,c in enumerate(contours):
            if hierarchy[0,i,3]>=0 and cv2.contourArea(c)<55:
                cv2.drawContours(dense,[c],-1,255,cv2.FILLED)
    near=cv2.resize(cv2.dilate(dense,k3),(w,h),interpolation=cv2.INTER_LINEAR)
    core=cv2.resize(dense,(w,h),interpolation=cv2.INTER_LINEAR)
    native_delta=np.max(cv2.absdiff(frame,room),axis=2)
    fine=np.minimum(near,np.uint8(np.clip((native_delta.astype(np.int16)-6)*13,0,255)))
    feather=np.maximum(core,fine)
    feather[cat>128]=0
    return feather
