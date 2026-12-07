"""Build a seeded cumulus density and its directional self-shadow in a 3D texture."""
import numpy as np

WIDTH, HEIGHT, DEPTH = 336, 184, 128
METRES = np.array([1.68, .76, .59], dtype=np.float32)


def noise_plane(grid, x, y, z):
    def weights(a):
        i = a.astype('int32')
        f = a - i
        return i, (f*f*(3-2*f)).astype('f4')
    ix, fx = weights(x)
    iy, fy = weights(y)
    iz, fz = weights(z)
    iz = int(iz)
    def row(layer):
        lo = grid[layer, iy, ix]*(1-fx) + grid[layer, iy, ix+1]*fx
        hi = grid[layer, iy+1, ix]*(1-fx) + grid[layer, iy+1, ix+1]*fx
        return lo*(1-fy)+hi*fy
    return row(iz)*(1-fz)+row(iz+1)*fz


def generate():
    rng = np.random.default_rng(4182)
    field = np.full((DEPTH,HEIGHT,WIDTH), .45, 'f4')
    axes = [np.linspace(0,m,n,dtype='f4') for m,n in zip(METRES,(WIDTH,HEIGHT,DEPTH))]
    def puff(pos, radius, squash):
        size = radius*np.asarray(squash)
        ranges = [slice(a.searchsorted(c-r-.035),a.searchsorted(c+r+.035))
                  for a,c,r in zip(axes,pos,size)]
        if any(s.stop<=s.start for s in ranges):
            return
        x,y,z=[(a[sl]-c)/r for a,sl,c,r in zip(axes,ranges,pos,size)]
        d=(np.sqrt(x[None,None,:]**2+y[None,:,None]**2+z[:,None,None]**2)-1)*radius
        dst=field[ranges[2],ranges[1],ranges[0]]
        np.minimum(dst,d,out=dst)
    # Windward tower, a shelf under the anvil and two separate low banks.
    heads = [(.14,.14,.33,.066),(.28,.19,.27,.11),(.42,.25,.32,.125),
             (.50,.346,.30,.105),(.61,.20,.30,.112),(.78,.164,.30,.078),
             (.94,.214,.32,.117),(1.04,.351,.26,.151),(1.06,.493,.32,.137),
             (1.20,.505,.27,.122),(1.33,.425,.32,.139),(1.44,.38,.30,.081),
             (1.15,.27,.30,.143)]
    for cx,cy,cz,r in heads:
        center=np.array([cx,cy,cz])
        puff(center,r,(1.15,.97,.93))
        for k in range(18):
            n=rng.normal(size=3)
            n/=np.linalg.norm(n)
            sub=center+n*r*np.array([1.07,.92,.95])*.85
            r2=r*rng.uniform(.22,.53)
            puff(sub,r2,(1,.96,1))
            for j in range(5):
                n2=rng.normal(size=3)
                n2/=np.linalg.norm(n2)
                puff(sub+n2*r2*.83,r2*rng.uniform(.26,.5),(1,1,1))
    grids=[]
    x=axes[0][None,:]
    y=axes[1][:,None]
    for frequency,amp in [(12,.048),(31,.029),(74,.018),(156,.009),(310,.004)]:
        shape=tuple(int(m*frequency)+3 for m in METRES[::-1])
        grids.append((frequency,amp,rng.random(shape,dtype='f4')-.47))
    for i,z in enumerate(axes[2]):
        for freq,amp,grid in grids:
            field[i]+=amp*noise_plane(grid,x*freq,y*freq,z*freq)
    density=np.clip(-field/.043+.17,0,1)
    # Integrate optical depth toward the upper left, layer by layer.
    shadow=np.zeros_like(density)
    for y in range(HEIGHT-2,-1,-1):
        entering=density[:,y+1,:]*.055+shadow[:,y+1,:]
        shifted=np.roll(entering,1,axis=1)
        shifted[:,0]=0
        along=entering*.26+shifted*.74
        toward=np.roll(along,-1,axis=0)
        toward[-1,:]=0
        shadow[:,y,:]=along*.58+toward*.42
    gz,gy,gx=np.gradient(field,*(float(a[1]-a[0]) for a in axes[::-1]))
    normal_length=np.maximum(.001,np.sqrt(gx*gx+gy*gy+gz*gz))
    surface_light=np.clip((-.62*gx+.68*gy+.39*gz)/normal_length,0,1)
    channels=np.stack([density,np.exp(-1.57*shadow),surface_light],axis=-1)
    return (255*channels).astype('u1').tobytes()
