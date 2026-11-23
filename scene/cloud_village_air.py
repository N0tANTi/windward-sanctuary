"""The post balloon, the aqueduct's hanging foundation and a cliff lookout."""

import math
import random

from cloud_village_land import Batch, Landscape, LEAF, _cliff, _hanging_gardens, _tree


def balloon(scene):
    shell = Batch(scene, 'Air post | scalloped silk envelope')
    rig = Batch(scene, 'Air post | rigging and willow gondola')
    # Sparse latitude sections keep the elongated pear silhouette and scalloped crown.
    profile = [(-1.37,.19),(-1.28,.255),(-1.07,.41),(-.78,.69),
               (-.43,.93),(-.07,1.065),(.31,1.095),(.65,1.025),
               (.95,.865),(1.19,.627),(1.38,.33),(1.45,.105)]
    gores = 12
    divisions = 4
    count = gores * divisions
    def point(k, z, radius, offset=0):
        a = math.tau * k/count + .09
        t = (k % divisions) / divisions
        r = radius*(.965 + .035*math.sin(math.pi*t)) + offset
        return (r*math.cos(a), r*math.sin(a), z)

    tones = (('b55145','c05e4e','c86450','bb5749'),
             ('e1caa6','efdcba','f1dfbc','e9d4af'))
    for k in range(count):
        panel = tones[(k//divisions)%2][k%divisions]
        for (z0,r0),(z1,r1) in zip(profile,profile[1:]):
            shell.face([point(k,z0,r0), point(k+1,z0,r0), point(k+1,z1,r1), point(k,z1,r1)],panel)
            if k%divisions == 0:
                rig.twig(point(k,z0,r0,.006),point(k,z1,r1,.006),.009,.009,'7b5544',4)
        # The envelope's transverse seams sag slightly between the upright cords.
        for level in (2,4,6,8,9):
            z, radius = profile[level]
            below_z, below_radius = profile[level-1]
            def seam(index):
                sag = .065 * math.sin(math.pi*(index%divisions)/divisions)
                radius_at_seam = radius + (below_radius-radius)*sag/(z-below_z)
                return point(index,z-sag,radius_at_seam,.009)
            thread = '967360' if (k//divisions)%2 else 'a8594c'
            rig.twig(seam(k),seam(k+1),.010,.010,thread,4)
        z,r = profile[-1]
        shell.face([point(k,z,r),point(k+1,z,r),(0,0,z+.02)],'945647')
        for z,r,rim in [(-1.37,.19,'7e5944'),(-1.24,.282,'ae8862'),(1.379,.331,'bc9371')]:
            p0,p1 = point(k,z,r,.005),point(k+1,z,r,.005)
            rig.twig(p0,p1,.013,.013,rim,4)
    rig.face([point(k,-1.367,.19) for k in reversed(range(count))],'704c40')

    # Eight suspension lines converge on the four corners of the braided basket.
    for i in range(8):
        a=math.tau*(i+.5)/8
        x,y=math.cos(a),math.sin(a)
        east,north=math.copysign(1,x),math.copysign(1,y)
        rig.twig((.45*x,.45*y,-1.02),(.17*east,.15*north,-1.78),.014,.010,'634b3f',5)
    corners=[(-.16,-.15),(.16,-.15),(.2,-.105),(.2,.105),(.16,.15),
             (-.16,.15),(-.20,.105),(-.20,-.105)]
    for i,(x,y) in enumerate(corners):
        u,v = corners[(i+1)%len(corners)]
        rig.face([(.79*x,.79*y,-2.08),(.79*u,.79*v,-2.08),(u,v,-1.79),(x,y,-1.79)],'9d704c' if i%3 else 'ac8053')
        rig.twig((.79*x,.79*y,-2.08),(x,y,-1.79),.016,.016,'72533e',4)
        for j in range(8):
            t=(j+.5)/8
            width=.79+.21*t
            z=-2.08+.29*t
            rig.twig((width*x,width*y,z),(width*u,width*v,z),.009,.009,
                     'c19a68' if j%2 == 0 else 'b68b5d',4)
        rig.twig((x,y,-1.79),(u,v,-1.79),.025,.025,'5e493b',5)
    rig.face([(x,y,-1.81) for x,y in corners],'665443')
    rig.twig((0,0,-1.81),(0,0,-1.54),.022,.022,'7a5840')
    rig.twig((-.065,0,-1.54),(.065,0,-1.54),.047,.047,'9a7652')
    envelope=shell.finish()
    rig.finish().parent=envelope
    for frame,location,roll in [(1,(7.61,2.16,6.15),-.025),
                                (295,(8.11,2.08,6.30),.024),
                                (570,(8.66,1.97,6.19),-.012)]:
        envelope.location=location
        envelope.rotation_euler.y=roll
        envelope.keyframe_insert(data_path='location',frame=frame)
        envelope.keyframe_insert(data_path='rotation_euler',index=1,frame=frame)


def bridge_footing(scene):
    rng=random.Random(4601)
    footing=Batch(scene,'Aqueduct | hanging limestone footing')
    gardens=Batch(scene,'Aqueduct | meadow and shrubs')
    center=(5,-.45,-3.85)
    rim=_cliff(footing,rng,center,5.81,1.27,1.96,36)
    _hanging_gardens(gardens,rng,rim,center,1.96,17)
    for i in range(50):
        a=rng.uniform(0,math.tau)
        r=rng.uniform(.73,.91)
        x=5+5.57*r*math.cos(a)
        y=-.45+1.22*r*math.sin(a)
        # Cluster the bushes irregularly while keeping the stone pier bases visible.
        if abs(y+.45)<.40 or (i%4==0 and x>5):
            continue
        sz=rng.uniform(.10,.23)
        for _ in range(3):
            gardens.crown(rng,(x+rng.uniform(-.16,.16),y+rng.uniform(-.05,.05),-3.85+sz*.39),
                          (sz,sz*.72,sz*.78),LEAF)
    footing.finish()
    gardens.finish()


def lookout(scene):
    b=Batch(scene,'West cliff | timber lookout and access ladder')
    left,right=-10.18,-8.63
    back,front=-2.91,-4.52
    deck=-.60
    for i in range(15):
        x=left+(right-left)*i/15
        w=(right-left)/15-.009
        b.face([(x,front,deck),(x+w,front,deck),(x+w,back,deck),(x,back,deck)],
               ('a38660','997953','a8835a','a48158')[i%4])
    for y in (front,back):
        b.twig((left,y,deck-.06),(right,y,deck-.06),.064,.064,'68503e',4)
    for x in (left,right):
        b.twig((x,back,deck-.07),(x,front,deck-.07),.064,.064,'705743',4)
        b.twig((x,back+.10,deck-1.40),(x,front+.05,deck-.08),.083,.072,'665240',4)
        b.twig((x,front,deck),(x,front,deck+.41),.038,.035,'705743')
        for h in (.19,.40):
            b.twig((x,front,deck+h),(x,back,deck+h),.027,.027,'8b7153')
    for x in (left+(right-left)/3,left+2*(right-left)/3):
        b.twig((x,front,deck),(x,front,deck+.41),.027,.027,'705743')
    for h in (.19,.40):
        b.twig((left,front,deck+h),(right,front,deck+h),.032,.032,'8b7153')
    # Short ladder rising from the promenade to the meadow lip on the west end.
    for x in (left+.04,left+.30):
        b.twig((x,front+.24,deck+.01),(x,back-.35,.12),.021,.021,'755e45')
    for j in range(7):
        t=(j+.5)/7
        y=(front+.24)*(1-t)+(back-.35)*t
        z=(deck+.01)*(1-t)+.12*t
        b.twig((left+.04,y,z),(left+.30,y,z),.018,.018,'987754')
    b.finish()


def lower_orchard(scene):
    """Near meadow glimpsed beneath the bridge, set below the lanes and the arches."""
    rng=random.Random(7078)
    patch=Batch(scene,'Aqueduct gardens | limestone spur')
    foliage=Batch(scene,'Aqueduct gardens | young oaks and fence')
    center=(5.18,-3.81,-3.88)
    rim=_cliff(patch,rng,center,3.82,1.22,1.54,32)
    _hanging_gardens(foliage,rng,rim,center,1.54,10)
    for x,y,size in ((2.0,-3.68,1.48),(2.55,-3.88,1.28),(3.34,-3.47,1.43),
                     (4.13,-3.25,1.30),(5.12,-3.08,1.37),(6.41,-3.32,1.39),
                     (7.28,-3.50,1.22),(8.04,-3.64,1.26)):
        _tree(foliage,rng,x,y,-3.88,size)
    for i in range(32):
        t=i/31
        x=1.82+t*6.49
        y=-3.77-.40*math.sin(math.pi*t)+rng.uniform(-.13,.13)
        r=rng.uniform(.23,.50)
        for j in range(5):
            a=math.tau*j/5
            foliage.crown(rng,(x+.28*math.cos(a),y+.18*math.sin(a),-3.72+r*.35),
                          (r,r*.73,r*.73),LEAF)
    path=[(3.25,-4.55),(4.08,-4.66),(5.0,-4.71),(5.9,-4.67),(6.78,-4.55),(7.48,-4.41)]
    for x,y in path:
        foliage.twig((x,y,-3.88),(x-.012,y,-3.51),.029,.024,'8a7250')
    for (x0,y0),(x1,y1) in zip(path,path[1:]):
        for z in (-3.62,-3.76):
            foliage.twig((x0,y0,z),(x1,y1,z+.022),.023,.022,'a08a62')
    for _ in range(780):
        a=rng.uniform(0,math.tau); t=math.sqrt(rng.random())*.93
        x=center[0]+3.65*math.cos(a)*t; y=center[1]+1.14*math.sin(a)*t
        h=rng.uniform(.037,.15); w=rng.uniform(.008,.018)
        foliage.face([(x-w,y,-3.875),(x+w,y,-3.875),(x+w*.84,y,-3.875+h)],
                     rng.choice(('89994a','a0ab58','849447','9c9d51')))
    patch.finish()
    foliage.finish()


def build_air():
    scene=Landscape()
    scene.collection.name='Air post, aqueduct foundation and cliff lookout'
    balloon(scene)
    bridge_footing(scene)
    lower_orchard(scene)
    lookout(scene)
    return scene.collection
