"""Cel drawing in the room's 1152x648 registration space."""
from math import sin, cos, degrees, pi
from pathlib import Path
from string import Template


HERE=Path(__file__).resolve().parent
HEAD=Template((HERE/'head.svg').read_text(encoding='utf8'))
COSTUME=Template((HERE/'costume.svg').read_text(encoding='utf8'))


def path(d,fill,stroke='#37323d',width=1.15):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>'


def ink(d,color='#705c68',width=.85):
    return path(d,'none',color,width)


def group(transform,contents):
    return f'<g transform="{transform}">{contents}</g>'


def loafer(p,near):
    base=p['shoe'] if near else '#494047'
    return ''.join([
        path('M-14 -9Q-12 -15 -7 -16Q4 -16 15 -14L32 -12Q40 -11 45 -7Q51 -3 48 1Q45 5 35 5L21 6Q14 9 8 12L-3 11Q-13 8 -14 3Z',base),
        path('M-14 -9L-13 -15Q-10 -18 -6 -18Q5 -17 14 -15L31 -14Q45 -13 49 -7Q51 -4 48 -2Q42 -7 32 -7L13 -9 6 -9 5 -11 -1 -12 -1 -8Z','#28262c',width=1),
        path('M-12 -13L-4 -14 6 -12 5 -9 -2 -9 -2 -7 -13 -8Z','#373039',width=.7),
        path('M-11 -5Q-8 -9 -3 -8Q1 -7 5 -2L14 3 7 10Q1 13 -7 8Q-12 5 -11 -5Z','#53494e',width=.8),
        path('M4 4Q4 -3 10 -7L17 -6Q16 -1 12 4L8 8Z','#66575a',width=.85),
        ink('M18 -5Q32 -4 42 -2Q47 0 44 2M-9 -4q0 8 7 10','#897474',.73),
        ink('M16 2q13 3 25 0M-11 -11l9 1','#a38a7d',.6),
        path('M4 11Q2 15 -1 17Q-5 17 -7 15L-7 7Q-3 11 4 11Z','#353039',width=.7)
    ])


def leg(p,angle,near):
    kx,ky=(882,474) if near else (858,451)
    length=137 if near else 131
    s,c=sin(angle),cos(angle)
    def pt(x,y):return f'{kx+x*c-y*s:.2f} {ky+x*s+y*c:.2f}'
    hip_y=454 if near else 426
    hip_bottom=491 if near else 460
    outside=' '.join([
        f'M742 {hip_y} Q776 {hip_y-8} {pt(-34,-13)} Q{pt(-22,-10)} {pt(-18,-12)}',
        f'C{pt(-23,-39)} {pt(-11,-91)} {pt(-9,-119)}',
        f'Q{pt(-10,-132)} {pt(-8,-length-3)} L{pt(8,-length-4)}',
        f'C{pt(9,-110)} {pt(11,-84)} {pt(16,-56)}',
        f'Q{pt(20,-29)} {kx+18} {ky+6} Q{kx+19} {ky+19} {kx+7} {ky+21}',
        f'Q821 {hip_bottom+7} 745 {hip_bottom}Z'])
    thigh=p['skin'] if near else '#dfbab9'
    parts=[path(outside,thigh)]
    # The top band encircles the thigh above the bent knee and stays fixed
    # to the thigh while the calf and shoe swing around it.
    bx,by=(812,451) if near else (794,428)
    clip='nearLeg' if near else 'farLeg'
    parts+=[f'<defs><clipPath id="{clip}"><path d="{outside}"/></clipPath></defs>',
            f'<g clip-path="url(#{clip})">',
            path(f'M{bx-3} 238H1080V525H{bx+7}Q{bx+14} {by+21} {bx} {by-1}Z',p['sock'] if near else '#292c39','none'),
            path(f'M{bx} {by-2}Q{bx+13} {by+17} {bx+8} {by+49}L{bx+13} {by+49}Q{bx+17} {by+21} {bx+4} {by-1}Z','#444652','none'),
            path(f'M{pt(-16,-18)}Q{pt(-18,-51)} {pt(-8,-95)}L{pt(-5,-121)}Q{pt(-8,-83)} {pt(-9,-54)}Q{pt(-9,-32)} {pt(-7,-11)}Q{pt(-13,-13)} {pt(-16,-18)}Z','#434351' if near else '#353643','none'),
            path(f'M{pt(11,-105)}Q{pt(10,-68)} {pt(15,-42)}L{kx+15} {ky+11}Q{kx+3} {ky+20} {kx-11} {ky+19}Q{kx+9} {ky+10} {pt(11,-43)}Z','#262935','none'),
            ink(f'M{bx+2} {by}Q{bx+14} {by+17} {bx+9} {by+45}','#242630',.9),
            ink(f'M{pt(-19,-24)}Q{pt(-18,-14)} {pt(-9,-8)}M{pt(-8,-116)}l4 4m-3 -9l3 3','#555362',.8),
            '</g>',path(outside,'none',p['ink'],1.15)]
    anchor=pt(0,-length)
    foot_angle=-37+degrees(angle)*.68+(8 if near else -4)
    parts.append(group(f'translate({anchor}) rotate({foot_angle:.2f})',loafer(p,near)))
    return ''.join(parts)


def arms(p,dx,dy,lift):
    """Both forearms share the moving grip, with independent upper-arm joints."""
    # Far arm: wrist to elbow. Near arm: shoulder to the elbow planted on the rug.
    def hand(x,y):return f'{x+dx:.2f} {y+dy:.2f}'
    far=path(f'M{hand(475,452)}Q495 {451+dy*.4} 510 442Q517 436 521 423L536 387Q543 373 556 {372+lift}Q564 379 553 405Q545 423 531 445Q526 455 517 459Q496 465 {hand(475,464)}L{hand(452,464)}L{hand(450,453)}Z','#edc8c2')
    far+=path(f'M{hand(475,462)}Q494 {458+dy*.3} 516 454Q527 451 534 433Q529 453 518 458Q500 464 {hand(475,464)}Z','#dcb8b5','none')
    far+=ink('M521 441q4 1 7 -1m6 -22q3 -8 7 -12','#ae8a90')
    near=path(f'M568 {367+lift}Q580 {362+lift} 586 {372+lift}Q590 380 586 393Q583 406 578 421L570 455Q568 470 571 483Q574 499 563 507Q556 512 542 511Q508 509 {hand(471,501)}Q{hand(466,500)} {hand(459,503)}Q{hand(444,509)} {hand(437,504)}Q{hand(432,503)} {hand(430,499)}Q{hand(426,497)} {hand(425,493)}Q{hand(421,490)} {hand(423,486)}Q{hand(420,482)} {hand(423,480)}Q{hand(425,479)} {hand(429,481)}Q{hand(433,484)} {hand(438,482)}L{hand(444,479)}Q{hand(449,478)} {hand(454,480)}L{hand(449,476)}Q{hand(445,474)} {hand(446,472)}Q{hand(448,470)} {hand(452,471)}Q{hand(458,473)} {hand(462,478)}Q{hand(467,483)} {hand(475,485)}Q502 {487+dy*.35} 537 486Q544 486 546 480Q550 454 550 433L551 406Q551 385 558 375Q562 369 568 {367+lift}Z',p['skin'])
    near+=path(f'M{hand(470,499)}Q501 {503+dy*.3} 542 505Q555 508 563 502Q567 497 568 490Q572 503 561 508Q554 512 540 510Q510 509 {hand(470,501)}Z','#ddbbba','none')
    near+=path('M552 411Q553 391 560 380Q563 374 571 370Q561 378 557 392L555 413Z','#e7c2bb','none')
    near+=ink('M556 401q0 -9 4 -15m-12 91q-1 8 -5 12m17 7q3 -2 3 -5m-5 13l4 -2','#ad8990',.85)
    near+=ink('M535 492q-8 -2 -14 -2','#dab7b3',.8)
    near+=group(f'translate({dx:.2f} {dy:.2f})',ink('M423 483q5 5 14 5m-12 1q5 5 13 5m-10 2q5 4 11 4m8 -21q6 -2 11 2m-9 -8q3 -1 5 1','#aa858b',.85))
    return far,near


def grip(p,frame):
    press=round(1.0*sin(frame*.31)+.4*sin(frame*.73),2)
    ctrl=path('M424 455Q425 451 431 451L450 449Q458 449 461 455L470 479Q471 487 466 489Q462 491 457 485L451 481 436 482Q432 490 427 488Q422 487 422 479Z','#d4c7bb',width=1.3)
    ctrl+=path('M423 476Q429 482 436 477L450 476Q459 478 465 485L468 482Q470 489 465 489Q460 489 454 483L437 482Q428 494 424 485Z','#a3979b','none')
    ctrl+=path('M427 457l3 -.5 -.3 -3 3 -.5 .7 3 3 -.5 .6 3 -3 .7 .7 3 -3.2 .6 -.7 -3 -3 .6Z','#403b45','none')
    for x,y,r,fill in [(432,470,3.9,'#55505b'),(452,473,3.4,'#59545f'),(454,458,1.9,'#9e7882'),(458,460,1.7,'#697e80')]:
        ctrl+=f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*.87}" fill="{fill}" stroke="#4a414a" stroke-width=".75"/>'
    ctrl+=ink('M438 463l3 -1m1 3l3 -1','#87777e',1.2)
    ctrl+=path(f'M476 452Q468 452 462 448Q454 443 449 445Q445 445 443 447L{437+press} {453+press}Q434 456 436 459Q439 461 442 458L447 454Q452 452 454 457Q457 462 463 464L476 464','#edc8c2',width=1)
    ctrl+=ink('M443 450q3 -3 7 -2m-11 6q2 -3 4 -3','#af8a91',.82)
    return ctrl


def actor(p,frame,pose):
    left,right,dx,dy,flash=pose
    t=frame/30
    # Retarget the small gamepad movements to the propped forearms.
    dx*=.72;dy*=.67
    lift=.85*sin(2*pi*t/3.8)
    inclination=1.5*sin(2*pi*t/4.3)+dx*.07
    blink=1.
    for at in (2.4,6.8,11.64):
        v=(t-at)/.18
        if 0<v<1:blink=min(blink,max(.055,1-sin(pi*v)))
    far,near=arms(p,dx,dy,lift)
    shadow=path(f'M{420+dx} {471+dy}Q{428+dx} {457+dy} {450+dx} {464+dy}Q488 470 533 446L552 452Q523 470 {466+dx} {475+dy}L{456+dx} {487+dy}Q497 490 546 482Q580 464 622 450Q715 428 798 447L864 451 889 471 899 489Q867 504 787 499Q718 508 672 513Q635 517 588 505Q560 523 532 518L{463+dx} {509+dy}Q{438+dx} {518+dy} {418+dx} {501+dy}Z','#574444','none')
    cable=path(f'M407 480Q{411+dx*.5} {466+dy} {426+dx} {464+dy}','none','#403c41',2.8)
    collar_head=group(f'rotate({inclination:.2f} 554 361) translate(466 {222+lift:.2f}) scale(.365)',HEAD.substitute(p,lid=f'{blink:.3f}'))
    parts=[f'<g opacity=".53">{shadow}</g>',cable,leg(p,left,False),leg(p,right,True),
           far,COSTUME.substitute(p),group(f'translate({dx:.2f} {dy:.2f})',grip(p,frame)),near,collar_head]
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1464" height="860" viewBox="396 194.4 658.8 387" stroke-linecap="round" stroke-linejoin="round">'+''.join(parts)+'</svg>'
