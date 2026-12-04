"""Render the native low-resolution print edition. No large master is required."""
import argparse
import base64
import subprocess

from build import SRC,OUT, FF, ENCODE, N, FPS, finish, package, sync_playwright


def render(soft):
    OUT.mkdir(parents=True,exist_ok=True)
    url=package(draft=True)
    tmp=OUT/'small-working.mp4'
    name='soft.mp4' if soft else 'pocket.mp4'
    with sync_playwright() as p:
        b=p.chromium.launch(channel='msedge',args=['--enable-gpu','--use-angle=d3d11'])
        page=b.new_page(offline=True)
        page.goto(url)
        page.evaluate('film.size(576)')
        if soft:
            page.evaluate((SRC/'ink.js').read_text('utf-8'))
        sample='i=>film.soft(i)' if soft else 'i=>film.frame(i)'
        cmd=[FF,'-v','error','-y','-f','image2pipe','-framerate','24','-i','-',
             '-i',str(OUT/'score.m4a'),'-map','0:v','-map','1:a','-c:a','copy',
             '-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv',
             *ENCODE,'-maxrate','6M','-bufsize','9M',str(tmp)]
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as enc:
            for i in range(0,N,FPS//24):
                enc.stdin.write(base64.b64decode(page.evaluate(sample,i)))
        if enc.returncode or page.evaluate('gl.getError()'):
            raise RuntimeError('Render failed')
        b.close()
    finish(tmp,576,name,24)


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--soft',action='store_true',help='Diffuse red ink only')
    render(cli.parse_args().soft)
