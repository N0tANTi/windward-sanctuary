"""Composite the room, screen, replaceable actor, foreground matte and sound."""
import argparse
import json
from pathlib import Path
import subprocess as sp


def compose(folder, output, actor=None, full_canvas=False, hide=False):
    cfg=json.loads((folder/'layers.json').read_text(encoding='utf-8'))
    rate=str(cfg['fps'])
    args=['ffmpeg','-v','error','-y','-filter_complex_threads','3','-loop','1','-framerate',rate,'-i',str(folder/cfg['room']),
          '-i',str(folder/cfg['tv']['file'])]
    x,y,_,_=cfg['tv']['rect']
    # Carry artwork as straight-alpha RGB through the overlays until final conversion.
    graph=f'[0:v]format=gbrp[base];[1:v]format=gbrp[tv];[base][tv]overlay=x={x}:y={y}:format=gbrp[set];'
    top='set'
    if not hide:
        asset=actor or folder/cfg['actor']['file']
        if asset.suffix.lower() in ('.png','.webp','.tif','.tiff'):args+=['-framerate',rate]
        args+=['-i',str(asset)]
        ax,ay,aw,ah=cfg['actor']['rect']
        if full_canvas:ax,ay=0,0;aw,ah=cfg['size']
        graph+=f'[2:v]scale={aw}:{ah},format=rgba[player];[set][player]overlay=x={ax}:y={ay}:format=gbrp[cast];'
        top='cast'
    n=2 if hide else 3
    args+=['-i',str(folder/cfg['foreground']),'-i',str(folder/cfg['audio'])]
    graph+=f'[{n}:v]format=rgba[cat];[{top}][cat]overlay=format=gbrp,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]'
    args+=['-filter_complex',graph,'-map','[v]','-map',f'{n+1}:a:0','-t',str(cfg['frames']/cfg['fps']),
           '-c:v','libx264','-crf','14','-preset','fast','-g','60','-colorspace','bt709','-color_trc','bt709',
           '-color_primaries','bt709','-c:a','copy','-movflags','+faststart',str(output)]
    sp.run(args,check=True)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('--actor',type=Path,help='Straight-alpha PNG or video replacing the recorded actor')
    p.add_argument('--full-canvas',action='store_true',help='Replacement uses the full 2560x1440 frame')
    p.add_argument('--hide-actor',action='store_true')
    a=p.parse_args()
    if a.output.exists():p.error('Choose a new output file')
    compose(a.folder,a.output,a.actor,a.full_canvas,a.hide_actor)
