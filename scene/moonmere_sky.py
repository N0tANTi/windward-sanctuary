"""Paint a moonlit firmament for the pond. Azimuth zero looks along +Y."""
import bpy
import numpy as np

from cloud_village_sky import _draw_cumulus, _noise


def _moon(paint, heading, elevation, rng):
    h, w = paint.shape[:2]
    # In Blender's environment mapping +X is clockwise from +Y.
    cx = (heading + 90) * w / 360
    cy = (elevation + 90) * h / 180
    radius = 1.12 * h / 180
    margin = int(6 * radius)
    x0, y0 = int(cx) - margin, int(cy) - margin
    py, px = np.mgrid[y0:y0+2*margin, x0:x0+2*margin]
    x, y = (px-cx)*np.cos(np.radians(elevation))/radius, (py-cy)/radius
    r = np.hypot(x, y)
    angle = np.arctan2(y, x)
    rays = (.5 + .5*np.cos(24*angle + .6*np.sin(5*angle)))**20
    glow = .13*np.exp(-r*.8) + .11*rays*np.exp(-r*.82)
    patch = paint[y0:y0+2*margin, x0:x0+2*margin]
    patch += glow[:,:,None] * [.81, .92, 1.]
    table = rng.uniform(-1, 1, (64, 64)).astype(np.float32)
    maria = .06*_noise(x*3.7+12,y*3.7+15,table) + .045*_noise(x*9,y*9,table)
    for mx,my,sx,sy in [(-.26,.36,.33,.23),(.12,.25,.17,.23),(.46,.02,.22,.30),(-.28,-.32,.20,.14)]:
        maria -= .16*np.exp(-((x-mx)/sx)**2-((y-my)/sy)**2)
    color = np.clip(.95 + maria - .065*r*r, .52, .99)[:,:,None] * [.965,.986,1.]
    opacity = np.clip((1-r)*radius+.5,0,1)[:,:,None]
    patch[:] = patch*(1-opacity)+color*opacity


def build_sky(scene):
    w,h = 4096,2048
    rng = np.random.default_rng(35837)
    levels = np.linspace(-90,90,h)
    colors = np.asarray([[26,38,36],[58,77,72],[42,57,61],[17,26,33],[7,11,18],[4,6,12]])/255
    stops = [-90,-7,0,9,25,90]
    rows = np.stack([np.interp(levels,stops,c) for c in colors.T],axis=-1)
    paint = np.repeat(rows[:,None,:],w,axis=1).astype(np.float32)
    for _ in range(6600):
        cx,cy = rng.integers(2,w-2),rng.integers(h//2+8,h-2)
        value = .12+.58*rng.random()**3
        tint = np.array([.87,.91,1.]) if rng.random()<.8 else np.array([1.,.92,.78])
        paint[cy,cx] += value*tint
        paint[cy-1:cy+2,cx] += value*.12*tint
        paint[cy,cx-1:cx+2] += value*.12*tint
    _moon(paint,13.6,23.8,rng)
    # Keep a pocket of open sky around the high turret and moon.
    clouds = [(-49,4,24,10),(-35,10,17,13),(-21,4,11,10),(-13,1,13,10),
              (10,-1,12,12),(23,2,14,13),(32,5,18,17),(41,12,15,17),
              (55,10,17,20),(-52,24,8,3.3),(-23,21,6,2),(-34,22,3,1.2),
              (-19,9,12,10),(-14,10.3,6.3,7),(16.9,7.2,11,12),(22.5,11.8,8,11)]
    for i,(az,el,width,height) in enumerate(clouds):
        _draw_cumulus(paint,az-90,el,width,height,360+i,.09 if height>5 else .57)
    # Tint the painterly cloud plate silver-grey while keeping the moon luminous.
    cloud_zone = (levels < 22)[:,None,None]
    cloud_weight = np.clip((paint.max(axis=2,keepdims=True)-.38)*2.0,0,1)*cloud_zone
    paint *= (1-cloud_weight) + cloud_weight*np.array([.72,.79,.86],np.float32)
    rgba = np.ones((h,w,4),dtype=np.float32)
    rgba[:,:,:3] = np.clip(paint,0,1)
    image = bpy.data.images.new("Silver cumulus, full moon and star field",w,h,alpha=False)
    image.colorspace_settings.name = "sRGB"
    image.pixels.foreach_set(rgba.ravel())
    image.update()
    image.pack()
    world = bpy.data.worlds.new("Moonmere | silver night sky")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    sky = nt.nodes.new("ShaderNodeTexEnvironment")
    sky.image = image
    nt.links.new(sky.outputs["Color"],nt.nodes.get("Background").inputs["Color"])
    nt.nodes.get("Background").inputs["Strength"].default_value = .88
