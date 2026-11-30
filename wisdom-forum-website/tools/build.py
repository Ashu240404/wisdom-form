#!/usr/bin/env python3
"""Generates the WISDOM FORUM static pages into ../wisdom-forum/."""
import math, os, html
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
E = html.escape

NAV = [('index.html','Home'),('about.html','About'),('network.html','Global Network'),('advisors.html','Advisors'),
       ('entrepreneurs.html','Entrepreneurs'),('technology.html','Technology'),('summits.html','Partnerships'),
       ('events.html','Events'),('membership.html','Membership'),('contact.html','Contact')]

# ---------- icons (24px stroke) ----------
P = {
 'globe':'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
 'people':'<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20c.5-4 3-6 5.5-6s5 2 5.5 6M14 14.5c2.8-.6 6 1 7 5"/>',
 'mentor':'<circle cx="12" cy="7" r="3.5"/><path d="M5 21c.6-4.5 3.4-7 7-7s6.4 2.5 7 7M12 14v4"/>',
 'rocket':'<path d="M12 3c4 2 6 6 5 11l-2.5 2.5h-5L7 14C6 9 8 5 12 3z"/><circle cx="12" cy="10" r="1.8"/><path d="M9 17l-2 4 3-1.5M15 17l2 4-3-1.5"/>',
 'chip':'<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
 'hand':'<path d="M3 12l4-4 4 2 3-2 7 5-3 3-4-3-2 2-3-1-3 3z"/><path d="M7 8l-4 1M21 13l-2-4"/>',
 'cap':'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/>',
 'award':'<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"/>',
 'calendar':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 'leaf':'<path d="M5 19C5 10 10 5 20 4c0 10-5 15-14 15z"/><path d="M5 19l8-8"/>',
 'factory':'<path d="M3 21V10l6 4V10l6 4V6h6v15z"/><path d="M7 18h2M12 18h2M17 18h2"/>',
 'chart':'<path d="M4 20V10M10 20V5M16 20v-8M22 20H2"/>',
 'scale':'<path d="M12 4v16M6 20h12M4 9l3-5 3 5a3 3 0 01-6 0zM14 9l3-5 3 5a3 3 0 01-6 0zM7 4h10"/>',
 'money':'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9v6M18 9v6"/>',
 'mega':'<path d="M3 10v4l11 5V5zM14 8a4 4 0 010 8M6 14l1 6h3l-1-5"/>',
 'book':'<path d="M4 4h6a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-6a2 2 0 00-2 2v14a2 2 0 012-2h6z"/>',
 'link':'<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
 'gear':'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
 'shield':'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
 'video':'<rect x="2" y="6" width="14" height="12" rx="2"/><path d="M16 10l6-3v10l-6-3z"/>',
 'heart':'<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/>',
 'id':'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.5 16.5c.6-2 2-3 3.5-3s2.9 1 3.5 3M14 10h4M14 13h4"/>',
 'bulb':'<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.3 1 2.1h5c0-.8.4-1.6 1-2.1A6 6 0 0012 3z"/>',
 'mail':'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
}
def ic(name, tone=''):
    return f'<div class="ic {tone}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{P[name]}</svg></div>'

LOGO = '''<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="10.5" fill="currentColor"/><g fill="currentColor">''' + ''.join(f'<circle cx="{24+17*math.cos(a*math.pi/12):.2f}" cy="{24+17*math.sin(a*math.pi/12):.2f}" r="{1.9 if a%2 else 1.2}" opacity="{1 if a%3 else .55}"/>' for a in range(24)) + '''</g><circle cx="24" cy="24" r="21.5" fill="none" stroke="currentColor" stroke-width=".8" opacity=".35"/></svg>'''


# ---------- hero globe ----------
def globe():
    cx, cy, r = 300, 260, 200
    s = [f'<svg viewBox="0 0 600 520" role="img" aria-label="Globe with routes connecting members across continents"><defs>'
         '<radialGradient id="gg" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="#2d6fc0"/><stop offset=".55" stop-color="#14427f"/><stop offset="1" stop-color="#0a2550"/></radialGradient>'
         '<radialGradient id="glow" r="50%"><stop offset=".6" stop-color="#3f8ae0" stop-opacity=".35"/><stop offset="1" stop-color="#3f8ae0" stop-opacity="0"/></radialGradient></defs>',
         f'<circle cx="{cx}" cy="{cy}" r="{r+48}" fill="url(#glow)"/>',
         f'<ellipse cx="{cx}" cy="{cy+r+26}" rx="{r*.8}" ry="16" fill="#000" opacity=".25"/>',
         f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#gg)"/>']
    for k in range(1, 6):  # meridians
        rx = r * math.cos(k * math.pi / 12)
        s.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx:.1f}" ry="{r}" fill="none" stroke="#7fb0ea" stroke-opacity=".22"/>')
    for k in range(-3, 4):  # parallels
        y = cy + r * math.sin(k * math.pi / 8); w = r * math.cos(k * math.pi / 8)
        s.append(f'<ellipse cx="{cx}" cy="{y:.1f}" rx="{w:.1f}" ry="{w*.16:.1f}" fill="none" stroke="#7fb0ea" stroke-opacity=".2"/>')
    # soft land masses
    s.append('<g fill="#2f8f68" fill-opacity=".55"><path d="M190 150c30-25 80-20 95 5s-5 45-35 50-30 30-55 25-40-55-5-80z"/>'
             '<path d="M330 120c40-10 90 10 100 45s-20 40-50 35-35 25-60 10-30-80 10-90z"/><path d="M360 260c30 0 55 25 45 60s-40 55-60 40-20-55-10-75 5-25 25-25z"/>'
             '<path d="M210 280c25-5 45 20 40 55s-30 55-45 40-25-90 5-95z"/></g>')
    s.append(f'<circle cx="{cx-60}" cy="{cy-90}" r="{r*.9}" fill="#fff" opacity=".05"/>')
    nodes = [(205,170),(300,118),(410,150),(455,250),(395,320),(300,370),(220,315),(160,240),(330,225)]
    routes = [(0,2),(1,4),(7,3),(6,2),(0,5),(8,3),(8,7),(1,6),(5,3)]
    for a, b in routes:
        (x1,y1),(x2,y2) = nodes[a], nodes[b]
        mx, my = (x1+x2)/2, (y1+y2)/2 - math.hypot(x2-x1, y2-y1)*.32
        s.append(f'<path class="route" d="M{x1} {y1}Q{mx:.0f} {my:.0f} {x2} {y2}" fill="none" stroke="#e8bb45" stroke-width="2" stroke-linecap="round" opacity=".9"/>')
    for i,(x,y) in enumerate(nodes):
        col = '#d6a630' if i % 3 == 0 else '#27b07a'
        s.append(f'<circle cx="{x}" cy="{y}" r="11" fill="{col}" opacity=".25"/><circle cx="{x}" cy="{y}" r="5.5" fill="{col}" stroke="#fff" stroke-width="1.5"/>')
    # orbit ring
    s.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{r+40}" ry="70" fill="none" stroke="#d6a630" stroke-opacity=".5" stroke-width="1.5" transform="rotate(-18 {cx} {cy})"/>')
    s.append('</svg>')
    return ''.join(s)

def emblem(icon, label):
    """Page-head emblem: navy disc, gold ring, a large icon, small orbiting nodes."""
    return (f'<svg viewBox="0 0 240 200" role="img" aria-label="{E(label)}"><circle cx="120" cy="100" r="86" fill="#ffffff" fill-opacity=".06"/>'
            '<circle cx="120" cy="100" r="64" fill="#0a2550" stroke="#d6a630" stroke-width="2"/>'
            '<ellipse cx="120" cy="100" rx="104" ry="34" fill="none" stroke="#d6a630" stroke-opacity=".45" transform="rotate(-16 120 100)"/>'
            '<circle cx="24" cy="118" r="6" fill="#27b07a"/><circle cx="214" cy="74" r="6" fill="#d6a630"/><circle cx="170" cy="168" r="4" fill="#fff" opacity=".7"/>'
            f'<g transform="translate(84 64) scale(3)" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">{P[icon]}</g></svg>')

# ---------- layout ----------
def head(fn, title, desc, kw):
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta name="keywords" content="{E(kw)}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:type" content="website">
<meta name="theme-color" content="#141a24">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="site.css">
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"Organization","name":"WISDOM FORUM","slogan":"Global Knowledge Collection Hub","description":"{E(desc)}"}}</script>
</head>'''

def header(fn):
    links = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if h == fn else ""}>{t}</a>' for h, t in NAV)
    mlinks = ''.join(f'<a href="{h}"><span>{i+1:02d}</span>{t}</a>' for i, (h, t) in enumerate(NAV + [('partner.html','Partner With Us'),('knowledge.html','Knowledge Hub'),('recognition.html','Recognition'),('gallery.html','Gallery'),('faq.html','FAQ')]))
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="top" id="top"><div class="wrap">
<a class="logo" href="index.html" aria-label="WISDOM FORUM home">{LOGO}</a>
<nav class="navpill" aria-label="Main">{links}<a class="cta-n" href="membership.html#register">Join the forum</a></nav>
<button class="menu" type="button" aria-expanded="false" aria-controls="mnav">MENU</button>
<a class="wordmark" href="index.html">wisdom<br>forum</a></div></header>
<nav class="mnav" id="mnav" aria-label="Mobile">{mlinks}<div class="btns"><a class="btn" href="membership.html#register">Join the forum</a></div></nav>'''

FOOT = f'''<footer class="foot"><div class="planet" aria-hidden="true"></div><div class="wrap">
<span class="lbl">[ 7.0 ] Contact</span>
<div class="big"><h2 data-scramble>Let\u2019s build a future together.</h2><a class="btn" href="contact.html">Get in contact</a></div>
<div class="cols">
<div><a class="logo" href="index.html" aria-label="WISDOM FORUM home">{LOGO}</a><p style="margin-top:16px;color:#aab3c1">Global Knowledge Collection Hub.<br>Connecting People. Sharing Knowledge. Building Partnerships.</p></div>
<div><h4>Sitemap</h4><a href="about.html">About</a><a href="network.html">Global network</a><a href="advisors.html">Advisors</a><a href="entrepreneurs.html">Entrepreneurs</a><a href="technology.html">Technology</a><a href="summits.html">Partnership summits</a><a href="events.html">Events</a><a href="knowledge.html">Knowledge hub</a><a href="recognition.html">Recognition</a><a href="gallery.html">Gallery</a></div>
<div><h4>Get involved</h4><a href="membership.html">Membership</a><a href="partner.html">Partner with us</a><a href="verify.html">Verify ID card</a><a href="faq.html">FAQ</a><a href="admin.html">Admin</a><h4 style="margin-top:22px">Legal</h4><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a><a href="disclaimer.html">Disclaimer</a></div>
<div><h4>Contact</h4><a href="contact.html">Contact form \u2197</a><p class="ph">Email, phone, address and social links (Facebook, Instagram, LinkedIn, YouTube) will be published after confirmation.</p></div>
</div>
<div class="copy"><span><span data-clock>--:--:--</span> IST</span><span>Global knowledge network \u00b7 7 continents</span><span>\u00a9 WISDOM FORUM \u00b7 All rights reserved</span></div>
</div></footer>'''


SECNO = {}
def pagehead(tag, h1, sub, icon, crumb):
    n = SECNO.setdefault(crumb, len(SECNO) + 1)
    return f'''<section class="pagehead"><span class="brk tl"></span><span class="brk tr"></span><div class="planet" aria-hidden="true"></div><div class="wrap"><div>
<div class="crumb"><a href="index.html">Home</a> / {E(crumb)}</div><span class="lbl"><b>[ {n}.0 ]</b> {E(tag)}</span><h1 data-scramble>{h1}</h1></div>
<div><p>{sub}</p></div></div></section>'''

def cta(h, p, href, btn):
    return f'<section class="band"><div class="wrap"><div class="cta reveal"><div><h2 data-scramble>{h}</h2><p>{p}</p></div><a class="btn" href="{href}">{btn}</a></div></div></section>'

def write(fn, pid, title, desc, kw, body, scripts=True):
    pre = LOADER if pid == 'home' else ''
    post = '\n<script src="three.min.js"></script><script src="home.js"></script>' if pid == 'home' else ''
    doc = head(fn, title, desc, kw) + f'\n<body data-page="{pid}">\n' + pre + header(fn) + '\n<main id="main">\n' + body + '\n</main>\n' + FOOT + ('\n<script src="site.js"></script>' if scripts else '') + post + '\n</body>\n</html>\n'
    with open(os.path.join(OUT, fn), 'w', encoding='utf-8') as f: f.write(doc)

def cards(items, tone=''):
    return '<div class="grid reveal">' + ''.join(f'<div class="card"><span class="idx">{n+1:02d}</span>{ic(i, tone)}<h3>{E(t)}</h3>{f"<p>{d}</p>" if d else ""}</div>' for n, (i, t, d) in enumerate(items)) + '</div>'
def chips(items): return '<ul class="chips">' + ''.join(f'<li>{E(x)}</li>' for x in items) + '</ul>'
def ticks(items): return '<ul class="ticks">' + ''.join(f'<li>{E(x)}</li>' for x in items) + '</ul>'

# ---------- form helpers ----------
def inp(name, label, t='text', req=True, extra=''):
    star = ' <span class="req" aria-hidden="true">*</span>' if req else ' <span class="opt">(optional)</span>'
    return f'<label>{label}{star}<input name="{name}" type="{t}"{" required" if req else ""} {extra}></label>'
def sel(name, label, opts, req=True):
    star = ' <span class="req" aria-hidden="true">*</span>' if req else ''
    return f'<label>{label}{star}<select name="{name}"{" required" if req else ""}><option value="">Select…</option>' + ''.join(f'<option>{E(o)}</option>' for o in opts) + '</select></label>'
def area(name, label, req=True, ph=''):
    star = ' <span class="req" aria-hidden="true">*</span>' if req else ' <span class="opt">(optional)</span>'
    return f'<label>{label}{star}<textarea name="{name}"{" required" if req else ""} placeholder="{E(ph)}"></textarea></label>'
def checks(name, legend, opts, need=True):
    return f'<fieldset><legend>{legend}{" <span class=req>*</span>" if need else ""}</legend><div class="checks">' + ''.join(
        f'<label><input type="checkbox" name="{name}" value="{E(o)}" data-multi{" data-need" if need and i == 0 else ""}>{E(o)}</label>' for i, o in enumerate(opts)) + '</div></fieldset>'
PHOTO = '''<div class="photo"><div class="pv" aria-hidden="true"></div><label style="flex:1">Photograph <span class="req" aria-hidden="true">*</span><input type="file" name="photo" accept="image/*" data-photo="portrait" required><span class="note" style="font-weight:400">A clear, front-facing passport-style photo. It is cropped for your ID card.</span></label></div>'''
MOB = 'inputmode="tel" pattern="[0-9+ ()-]{7,20}" autocomplete="tel"'
CONSENT = '<label class="consent"><input type="checkbox" name="consent" required> I confirm these details are accurate and agree to the <a href="privacy.html">Privacy Policy</a> and <a href="terms.html">Terms &amp; Conditions</a>.</label>'
LOC = '<div class="row">' + inp('country','Country',extra='autocomplete="country-name"') + inp('state','State / Province') + inp('city','City',extra='autocomplete="address-level2"') + '</div>'
MEMBER_CATS = ['General Member','Professional Member','Entrepreneur Member','Advisor Member','Student Member','Institutional Member','Industry Partner']
ADV_CATS = ['Business Development','Finance & Banking','Marketing & Sales','Technology & AI','Agriculture','Food Processing','Manufacturing & Industries','Education & Research','Startup Development','Legal & IPR Guidance','Human Resource Management','International Business']
ENT_TOPICS = ['Business Planning','Business Development','Startup Guidance','Funding & Finance Awareness','Government Scheme Awareness','Marketing Strategies','Technology Adoption','Manufacturing Guidance','Export & International Business','Business Expansion']
PARTNER_TYPES = ['University / College','IIT / Research Institution','Government Department','Industry / Manufacturer','Technology Company','Startup / MSME','Professional / Industry Association','International Organization']
PARTNER_AREAS = ['Knowledge Exchange','Technology Collaboration','Research Partnerships','Industry Connections','Business Development','Events & Summits']

def form(kind, mode, done, inner, btn):
    return f'<form class="form" data-kind="{kind}" data-mode="{mode}" data-done="{E(done)}" novalidate>{inner}<button class="btn" type="submit">{btn}</button><div class="msg" role="status" aria-live="polite"></div></form>'

# =====================================================================
# 1 HOME
LOADER = f'<div class="loader" id="loader" aria-hidden="true"><div class="half t"></div><div class="half b"></div><div class="flash"></div><div class="core"><div class="mark"><span style="color:#fff;display:grid">{LOGO}</span><div class="word">WISDOM FORUM</div><div class="sub">GLOBAL KNOWLEDGE COLLECTION HUB</div><div class="bar"><i></i></div><div class="pct">000</div></div></div></div>'
SAT_ICON = '<g><rect x="-5" y="-4" width="10" height="8" fill="#1c2029"/><rect x="-19" y="-3" width="12" height="6" fill="#1c2029"/><rect x="7" y="-3" width="12" height="6" fill="#1c2029"/><path d="M-7 0h2M5 0h2" stroke="#1c2029"/></g>'
SVCS = [('2.1','Advisory network','Advisory Network','Experienced professionals guide entrepreneurs and share knowledge across twelve advisory categories.',['Business, finance, marketing, technology & AI and more','Google Meet knowledge sessions and discussions','Advisor ID card and professional recognition'],'advisors.html','Become an advisor'),
 ('2.2','Entrepreneur advisory','Entrepreneur Advisory','Your business questions, brought to experienced minds in digital advisory meetings.',['Business planning, startup guidance and expansion','Funding, finance and government scheme awareness','Marketing, technology adoption and export guidance'],'entrepreneurs.html','Request guidance'),
 ('2.3','Partnership summits','Partnership Summits & MOUs','Summits, technology meets and industry collaboration programmes planned with institutions and industry.',['Industry & institutional partnership summits','MOU exchanges and company director meetings','Startup & industry interaction, R&D discussions'],'summits.html','Explore partnerships'),
 ('2.4','Technology & innovation','Technology & Innovation','Connecting technology professionals, manufacturers, researchers and entrepreneurs around emerging technology.',['AI agents, automation and intelligent business solutions','PCB & electronics, embedded systems and IoT','Smart farming, food processing and robotics'],'technology.html','Explore technology')]
JOURNEY = [('Register','Join as a member or apply as an advisor with your photograph and expertise.'),('Review','The WISDOM FORUM team reviews each registration.'),('ID card','Approved members and advisors receive an ID card with QR verification.'),('Meet','Join Google Meet knowledge sessions and advisory meetings by subject.'),('Collaborate','Connect across countries for business, research and technology work.'),('Summits','Take part in partnership summits, MOU exchanges and technology demonstrations.'),('Recognition','Contributions are recognised at special ceremonies with personalised mementos.')]
ALT = ['Laptop showing the WISDOM FORUM membership registration form','Admin screen listing registrations under review, with a magnifying glass over profiles','WISDOM FORUM member ID card with a QR code beside a phone showing a valid scan','Laptop showing a digital advisory session with six participants','Globe with glowing connection routes between two collaborators','Partnership summit stage with audience and MOU signing table','Gold recognition trophy on a spotlit pedestal with confetti']
PAL = ['#c9cdd2','#9fb0c2','#6f8aa6','#e7b08e','#d9cfc4','#a8b8c6','#e8e4df','#c26a4a','#55708c']
import random; random.seed(7)
def strip():
    cols = [random.choice(PAL) for _ in range(14)]
    return 'background:linear-gradient(90deg,' + ','.join(f'{c} {i*100/14:.1f}% {(i+1)*100/14:.1f}%' for i, c in enumerate(cols)) + ')'
PARTS = [('cap','Universities & Colleges'),('bulb','IITs & Research Institutions'),('shield','Government Departments'),('factory','Industries & Manufacturers'),('chip','Technology Companies'),('rocket','Startup Ecosystems'),('people','Professional Associations'),('globe','International Organizations')]
SECS = [('s-vision','Vision'),('s-services','Services'),('s-tech','Technology'),('s-events','Events'),('s-journey','Journey'),('s-partners','Partners')]
def svg(n): return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{P[n]}</svg>'
write('index.html','home','WISDOM FORUM | Global Knowledge Collection Hub',
 'WISDOM FORUM is a global platform connecting advisors, professionals, entrepreneurs, educators, researchers, innovators, industries and institutions to share knowledge and build collaborations.',
 'WISDOM FORUM, global knowledge hub, advisory network, entrepreneur advisory, professional networking, partnership summits, knowledge sharing',
 f'''<section class="hero" id="s-hero"><canvas id="earth" aria-label="Rotating 3D Earth with glowing routes connecting the global WISDOM FORUM network" role="img"></canvas><span class="brk tl"></span><span class="brk tr"></span>
<div class="hud">
<div class="spec"><svg class="ln" viewBox="0 0 120 46" aria-hidden="true"><path d="M0 42h46L68 4h52" fill="none" stroke="rgba(255,255,255,.3)"/><circle cx="2" cy="42" r="2.5" fill="#d23b2c"/></svg>
<div><span>Network</span><b>Global</b></div><div><span>Advisory areas</span><b>12</b></div><div><span>Member categories</span><b>07</b></div><div><span>Technology areas</span><b>06</b></div></div>
<span class="tagline track" style="left:max(4vw,18px);bottom:clamp(250px,34vh,360px)">● Live network</span>
<div class="stack"><h1 data-scramble>Connecting knowledge.<br>Empowering the world.</h1>
<div class="intro"><span class="lbl">Global [ Knowledge collection hub ]</span><p>A global platform bringing together Advisors, Professionals, Entrepreneurs, Educators, Researchers, Innovators, Industries and Institutions to share knowledge, exchange ideas and build meaningful collaborations.</p>
<div class="btns"><a class="btn" href="membership.html#register">Join WISDOM FORUM</a><a class="btn line" href="advisors.html">Become an advisor</a><a class="btn line" href="summits.html">Explore partnerships</a></div></div></div>
</div><div class="scrollhint">SCROLL</div></section>

<section class="vision" id="s-vision"><div class="giant" id="giant">Our vision · Our mission</div>
<svg class="orbit" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><ellipse id="oell" cx="800" cy="560" rx="720" ry="330" fill="none" stroke="rgba(60,40,35,.32)"/><ellipse cx="800" cy="560" rx="520" ry="230" fill="none" stroke="rgba(60,40,35,.12)"/><path d="M800 120V1000M0 560h1600" stroke="rgba(60,40,35,.16)"/><g id="osat">{SAT_ICON}</g></svg>
<span class="idx">[ 1.0 ]</span>
<div class="stmt reveal"><span class="lbl" style="color:#8a6f62">[ 1.0 ] Our vision</span><p data-scramble>To build a worldwide knowledge-sharing ecosystem that connects people, institutions, industries and opportunities for a better future.</p>
<span class="lbl" style="color:#8a6f62">Our mission</span><p style="font-size:clamp(18px,1.6vw,22px);max-width:40em">To promote knowledge exchange, professional collaboration, entrepreneurship, innovation and social development through a connected global network.</p><a class="btn" href="about.html">Discover more</a></div></section>

<section class="mosaic" id="s-mosaic"><div class="stick"><canvas id="mos" aria-hidden="true"></canvas><div class="shade"></div>
<div class="read">WF network · Global<br>Focus <span id="mosv">64</span> px<i></i></div>
<h2 data-scramble>Knowledge from every corner of the Earth, brought into focus.</h2><p class="sub">Advisors, entrepreneurs, educators and institutions — connected across countries and industries.</p></div></section>

<section class="services" id="s-services"><div class="stick"><canvas id="clay" role="img" aria-label="Isometric 3D scene illustrating the selected WISDOM FORUM service"></canvas>
<div class="copy"><div class="prog" role="tablist" aria-label="Services">{''.join(f'<button role="tab" aria-selected="{str(i==0).lower()}" data-i="{i}">{i+1:02d}<i></i></button>' for i in range(4))}</div>
{''.join(f'<div class="svc{" on" if i==0 else ""}" data-i="{i}"><span class="lbl">[ {n} ] {E(l)}</span><h3>{E(t)}</h3><p>{E(d)}</p><ol>{"".join(f"<li>{E(x)}</li>" for x in li)}</ol><a class="btn" href="{h}">{E(bt)}</a></div>' for i,(n,l,t,d,li,h,bt) in enumerate(SVCS))}
</div></div></section>

<section class="techsec" id="s-tech"><canvas id="sat" role="img" aria-label="3D gold-foil knowledge relay satellite above Earth"></canvas>
<div class="wrap"><div><span class="lbl">[ 3.0 ] Technology</span><h2 data-scramble>From knowledge to opportunity</h2><p style="max-width:30em">AI, PCB & electronics, IoT, agriculture technology, food processing and emerging technologies — people, institutions and industry, connected.</p></div>
<div class="acc">
<div class="it on"><button type="button" aria-expanded="true"><div><span>[ 3.1 ]</span><b>Global digital meetings</b></div><em>+</em></button><div class="body"><div><p>Members and invited participants join Google Meet sessions by subject: knowledge meetings, advisory sessions, technology webinars and expert interactions.</p></div></div></div>
<div class="it"><button type="button" aria-expanded="false"><div><span>[ 3.2 ]</span><b>Knowledge hub</b></div><em>+</em></button><div class="body"><div><p>Articles, videos, interviews and resources on business, AI, agriculture, food processing, manufacturing, research and government schemes, from approved contributors.</p></div></div></div>
<div class="it"><button type="button" aria-expanded="false"><div><span>[ 3.3 ]</span><b>Verified identity</b></div><em>+</em></button><div class="body"><div><p>Approved members and advisors receive an ID card with a QR code that anyone can scan to check it is genuine.</p></div></div></div>
<div><a class="btn" href="technology.html">More information</a></div></div></div>
<div class="cap">WF-1 · Knowledge relay · Concept model</div></section>

<section class="band dark" id="s-events"><div class="wrap">
<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px;margin-bottom:40px"><div><span class="lbl">[ 4.0 ] Events</span><h2 data-scramble>What is happening?</h2><p style="margin:0">Knowledge meetings, advisory sessions, webinars and summits in the WISDOM FORUM network.</p></div><a class="btn" href="events.html">All events</a></div>
<div class="newsg"><div class="feat reveal" id="hfeat"><div class="planet" aria-hidden="true"></div><span class="lbl">Upcoming</span><h3>New sessions are announced here</h3><p>Register on the events page to receive the Google Meet link.</p><div><a class="btn line" href="events.html">View calendar</a></div></div>
<div class="nlist reveal" id="hnews"><div class="n"><span class="d">Calendar</span>Event listings appear here as soon as they are scheduled.</div></div></div></div></section>

<section class="journey" id="s-journey"><div class="stick"><div class="head"><div><span class="lbl">[ 5.0 ] Your journey</span><h2 data-scramble style="margin:0">From registration to recognition</h2></div><div><p style="max-width:34em;margin:0">How a member grows inside WISDOM FORUM — one step at a time.</p><span class="lbl" style="margin:8px 0 0;font-size:10.5px">Demo images · to be replaced with event photos</span></div></div>
<div class="jtrack" id="jtrack">{''.join(f'<div class="jitem{" on open" if i==0 else ""}"><div class="yr">{i+1:02d}</div><figure class="jimg"><img src="j{i+1}.jpg" alt="{E(ALT[i])}" loading="lazy" width="1200" height="750"></figure><span class="k">[ {i+1:02d} ] {E(t)}</span><p>{E(d)}</p></div>' for i,(t,d) in enumerate(JOURNEY))}</div>
<div class="wave"><span id="jc">01 / 07</span><svg id="wsvg" aria-hidden="true"><path id="wpath" fill="none" stroke="#1c2029" stroke-width="1.2"/><g id="wsat">{SAT_ICON}</g></svg><span>Scroll</span></div></div></section>

<section class="band dark" id="s-partners"><div class="wrap"><span class="lbl">[ 6.0 ] Partners</span><div class="split" style="margin-bottom:46px"><h2 data-scramble style="margin:0">Who we invite to build with us</h2><p style="margin:0">We welcome universities, research institutions, government departments, industries and organizations ready to collaborate. Partners are named only after a partnership is formally confirmed.</p></div>
<div class="pgrid reveal">{''.join(f'<div><span>{i+1:02d}</span>{svg(ic_)}{E(t)}</div>' for i,(ic_,t) in enumerate(PARTS))}</div>
<p style="text-align:center;margin:34px auto 0;color:#c3cad6;font-size:18px">And many more</p><div class="btns" style="justify-content:center"><a class="btn" href="partner.html">Propose a partnership</a></div></div></section>

<nav class="secbar" id="secbar" aria-label="Sections"><button type="button" data-dir="-1" aria-label="Previous section">‹</button><div class="nav-l">{''.join(f'<a href="#{h}"><b>{i+1:02d}</b><span>{t}</span></a>' for i,(h,t) in enumerate(SECS))}</div><button type="button" data-dir="1" aria-label="Next section">›</button></nav>''')

# 2 ABOUT
write('about.html','about','About WISDOM FORUM | Global Knowledge Collection Hub',
 'Learn about WISDOM FORUM, a Global Knowledge Collection Hub bringing together individuals and organizations across disciplines to share knowledge and develop collaborative opportunities.',
 'about WISDOM FORUM, knowledge platform, core values, professional network, entrepreneurs, researchers, institutions',
 pagehead('About us','About WISDOM FORUM','A Global Knowledge Collection Hub designed to bring together individuals and organizations from different fields and disciplines.','globe','About')+
 f'''<section class="band"><div class="wrap split"><div><h2>A common platform for knowledge</h2>
<p class="lead">We provide a common platform for sharing knowledge, exchanging professional experiences, connecting experts and developing collaborative opportunities.</p>
<p>Whether you lead a business, teach, research, build technology or work for social development, WISDOM FORUM is a place to contribute what you know and learn from others.</p></div>
<div><h3>Our network welcomes</h3>{ticks(['Business Owners & Entrepreneurs','Industry Professionals','Advisors & Consultants','Academicians & Researchers','Scientists & Innovators','Educational Institutions','Startups & MSMEs','Social Development Professionals','Technology Experts'])}</div></div></section>
<section class="band alt"><div class="wrap"><h2>Our core values</h2>
{cards([('book','Knowledge Sharing',''),('shield','Professional Integrity',''),('bulb','Innovation',''),('people','Collaboration',''),('chart','Mutual Growth',''),('globe','Global Connectivity',''),('heart','Social Responsibility','')],'blue')}</div></section>
<section class="band navy"><div class="wrap split"><div class="vm"><h2>Vision</h2><p>To build a worldwide knowledge-sharing ecosystem that connects people, institutions, industries and opportunities for a better future.</p></div><div class="vm"><h2>Mission</h2><p>To promote knowledge exchange, professional collaboration, entrepreneurship, innovation and social development through a connected global network.</p></div></div></section>
{cta('Be part of the network','Register as a member and connect with knowledge contributors worldwide.','membership.html','Join WISDOM FORUM')}''')

# 3 GLOBAL NETWORK
write('network.html','network','Global Network | WISDOM FORUM',
 'Connect with professionals, entrepreneurs, experts and institutions across countries and industries through the WISDOM FORUM global network.',
 'global network, international networking, cross-border collaboration, digital meetings, expert interactions, WISDOM FORUM',
 pagehead('Global network','Connect with the world','WISDOM FORUM aims to create a worldwide network of knowledgeable and experienced people.','people','Global Network')+
 f'''<section class="band"><div class="wrap split"><div><h2>One network, many countries and industries</h2>
<p class="lead">Members can connect with professionals, entrepreneurs, experts and institutions across different countries and industries.</p>
<p>The network grows through digital meetings and in-person programmes, so every member can find people working on the same questions, wherever they are.</p></div>
<div class="fig" style="min-height:320px">{globe()}</div></div></section>
<section class="band alt"><div class="wrap"><h2>Network activities</h2>
{cards([('video','Global Digital Meetings','Online meetings that bring members together across time zones.'),('people','Professional Networking','Introductions between members with shared interests.'),('book','Knowledge Exchange Sessions','Experts share practical knowledge on focused subjects.'),('globe','International Discussions','Conversations on global trends and opportunities.'),('hand','Business Connections','Links between businesses, suppliers and partners.'),('link','Cross-border Collaboration','Joint work between members in different countries.'),('mentor','Expert Interactions','Direct interaction with experienced specialists.')])}</div></section>
<section class="band navy"><div class="wrap"><p class="quote" data-scramble>One World. One Knowledge Network. Unlimited Possibilities.</p><div class="btns"><a class="btn" href="membership.html">Join the network</a><a class="btn line" href="events.html">See upcoming meetings</a></div></div></section>''')

# 4 ADVISORS
adv_form = form('advisors','single','Thank you. Your advisor application has been received for review. Your application status appears above, and you will be informed about your Advisor ID card after approval.',
  '<h2 style="margin:0">Advisor Registration Form</h2><p class="note">Fields marked * are required. Applications are reviewed before approval.</p>'+PHOTO+
  '<div class="row">'+inp('fullName','Full name',extra='autocomplete="name"')+inp('email','Email address','email',extra='autocomplete="email"')+'</div>'+
  '<div class="row">'+inp('mobile','Mobile number','tel',extra=MOB)+inp('designation','Current designation')+'</div>'+
  '<div class="row">'+inp('organization','Organization')+inp('experience','Years of experience','number',extra='min="0" max="70"')+'</div>'+LOC+
  checks('advisoryCategories','Advisory categories (select all that apply)',ADV_CATS)+
  area('profile','Professional profile',ph='Your background, key achievements you can verify, and how you would like to guide entrepreneurs.')+
  '<div class="row">'+inp('linkedin','LinkedIn or professional website','url',False,'placeholder="https://"')+sel('availability','Availability for sessions',['Once a month','Twice a month','Weekly','On request'])+'</div>'+CONSENT,'Submit advisor application')
write('advisors.html','advisors','Become a Global Advisor | WISDOM FORUM Advisory Network',
 'Experienced professionals, entrepreneurs, industry experts, consultants and academicians can join the WISDOM FORUM Advisory Network to guide entrepreneurs and share knowledge.',
 'become an advisor, advisory network, business advisor, mentor entrepreneurs, consultants, industry experts, WISDOM FORUM advisor ID card',
 pagehead('Advisory network','Become a WISDOM FORUM Advisor','We welcome experienced professionals, entrepreneurs, industry experts, consultants, academicians and specialists to join our Advisory Network.','mentor','Advisors')+
 f'''<section class="band"><div class="wrap"><p class="lead">Advisors can share their knowledge, guide entrepreneurs and participate in professional discussions.</p><h2>Advisory categories</h2>{chips(ADV_CATS)}</div></section>
<section class="band alt"><div class="wrap split"><div><h2>Advisor activities</h2>{ticks(['Guide Entrepreneurs','Participate in Google Meet Sessions','Share Industry Knowledge','Conduct Knowledge Sessions','Support Startups & MSMEs','Participate in Partnership Summits','Connect With Global Experts'])}</div>
<div><h2>Advisor benefits</h2>{ticks(['Professional Identity','Advisor ID Card','Global Networking Opportunities','Knowledge Sharing Platform','Digital Meeting Participation','Business Collaboration Opportunities','Professional Recognition','Event Participation Opportunities'])}<p class="note" style="margin-top:14px">Opportunities depend on programmes, events and approval; they are not guaranteed.</p></div></div></section>
<section class="band" id="apply"><div class="wrap"><div class="card" id="mystatus" hidden style="margin-bottom:24px;max-width:760px"></div>{adv_form}</div></section>''')

# 5 ENTREPRENEURS
ent_form = form('requests','list','Thank you. Your advisory request has been received. The WISDOM FORUM team will match it with a relevant digital advisory session and contact you.',
  '<h2 style="margin:0">Entrepreneur Advisory Request</h2><p class="note">Tell us what you need guidance on. Fields marked * are required.</p>'+
  '<div class="row">'+inp('fullName','Full name',extra='autocomplete="name"')+inp('businessName','Business / startup name')+'</div>'+
  '<div class="row">'+inp('email','Email address','email',extra='autocomplete="email"')+inp('mobile','Mobile number','tel',extra=MOB)+'</div>'+LOC+
  '<div class="row">'+sel('stage','Business stage',['Idea stage','Early-stage startup','Running business (under 3 years)','Established business','MSME expansion'])+inp('sector','Sector / industry')+'</div>'+
  sel('subject','Subject you need guidance on',ENT_TOPICS)+
  area('question','Your business question or requirement',ph='Describe your situation and what you would like to discuss with an advisor.')+
  sel('mode','Preferred session',['Google Meet group advisory session','Google Meet one-to-one interaction (subject to advisor availability)'])+CONSENT,'Submit advisory request')
write('entrepreneurs.html','entrepreneurs','Entrepreneur Advisory | Expert Guidance | WISDOM FORUM',
 'Entrepreneurs can interact with experienced advisors through WISDOM FORUM digital meetings on business planning, startups, funding awareness, government schemes, marketing, technology and exports.',
 'entrepreneur advisory, startup guidance, business planning, government scheme awareness, funding awareness, export guidance, MSME advisory',
 pagehead('Entrepreneur advisory','Expert guidance for entrepreneurs','A platform where entrepreneurs interact with experienced advisors through online digital meetings and knowledge-sharing sessions.','rocket','Entrepreneurs')+
 f'''<section class="band"><div class="wrap split"><div><h2>Advisory topics</h2><p class="lead">Entrepreneurs can participate in discussions related to their business requirements.</p>{chips(ENT_TOPICS)}</div>
<div><h2>How it works</h2><ol class="steps"><li>Register as an Entrepreneur.</li><li>Select your required subject.</li><li>Participate in digital advisory meetings.</li><li>Interact with relevant advisors.</li><li>Explore knowledge and collaboration opportunities.</li></ol></div></div></section>
<section class="band navy"><div class="wrap"><p class="quote" data-scramble>Your Business Questions. Experienced Minds. Better Opportunities.</p><p class="note">Sessions provide awareness and guidance. They are not a substitute for professional legal, financial or tax advice, and funding or scheme approvals are decided by the relevant authorities.</p></div></section>
<section class="band" id="request"><div class="wrap">{ent_form}<p class="note" style="margin-top:16px">Not a member yet? <a href="membership.html">Register as an Entrepreneur Member</a> to receive event updates.</p></div></section>''')

# 6 TECHNOLOGY
tech = [('bulb','Artificial Intelligence',['AI Agents','AI Automation','AI Applications','Intelligent Business Solutions']),
        ('chip','PCB & Electronics',['PCB Manufacturing','Electronic Product Development','Embedded Systems','Electronic Innovation']),
        ('link','Internet of Things (IoT)',['Smart Devices','Industrial IoT','Smart Agriculture','Connected Technologies']),
        ('leaf','Agriculture Technology',['Smart Farming','Agricultural Machinery','Precision Agriculture','Farm Automation']),
        ('factory','Food Processing',['Food Processing Machinery','Food Technology','Product Development','Processing & Packaging']),
        ('gear','Emerging Technologies',['Robotics','Automation','Renewable Energy','Smart Manufacturing'])]
write('technology.html','technology','Technology & Innovation | AI, IoT, PCB, Agri-Tech | WISDOM FORUM',
 'WISDOM FORUM connects technology professionals, manufacturers, researchers, institutions and entrepreneurs around AI, PCB and electronics, IoT, agriculture technology, food processing and emerging technologies.',
 'technology and innovation, artificial intelligence, AI agents, PCB manufacturing, IoT, smart agriculture, food processing technology, robotics, renewable energy',
 pagehead('Technology & innovation','Future technologies. New opportunities.','We focus on emerging technologies and industry innovation by connecting technology professionals, manufacturers, researchers, institutions and entrepreneurs.','chip','Technology')+
 '<section class="band"><div class="wrap"><h2>Priority technology areas</h2><div class="tech">'+''.join(f'<div class="card">{ic(i)}<h3>{E(t)}</h3><ul>'+''.join(f'<li>{E(x)}</li>' for x in l)+'</ul></div>' for i,t,l in tech)+'</div></div></section>'+
 cta('Working on one of these technologies?','Share your expertise as an advisor or propose a technology collaboration.','partner.html','Propose a collaboration'))

# 7 SUMMITS
write('summits.html','summits','Partnership Summits & Industry Collaboration | WISDOM FORUM',
 'WISDOM FORUM aims to organize Partnership Summits, Technology Meets and Industry Collaboration Programs with IITs, universities, government line departments, industries and research institutions.',
 'partnership summits, MOU exchange, industry collaboration, technology demonstrations, university industry partnership, startup industry interaction',
 pagehead('Partnership summits','Building partnerships. Creating opportunities.','Regular Partnership Summits, Technology Meets and Industry Collaboration Programs planned in association with IITs, Universities, Government Line Departments, Industries and Research Institutions.','hand','Partnerships')+
 f'''<section class="band"><div class="wrap"><h2>Major activities</h2>
{cards([('hand','Industry & Institutional Partnership Summits',''),('people','Company Director & Manufacturer Meetings',''),('book','Memorandum of Understanding (MOU) Exchanges',''),('chip','Technology Demonstrations',''),('rocket','Startup & Industry Interaction',''),('bulb','Research & Development Discussions',''),('chart','Business Collaboration Meetings','')])}
<p class="note" style="margin-top:16px">Summits are planned programmes. Participating institutions will be named here only after partnerships are formally confirmed.</p></div></section>
<section class="band alt"><div class="wrap split"><div><h2>Partnership opportunities</h2><p class="lead">We invite organizations ready to collaborate on knowledge, research and industry programmes.</p><div class="btns"><a class="btn" href="partner.html">Become our partner</a><a class="btn line" href="gallery.html" style="color:var(--head)">MOU &amp; partnership gallery</a></div></div>
<div>{ticks(['IITs & Universities','Research Institutions','Government Departments','Manufacturing Companies','Technology Companies','Startups & MSMEs','Industry Associations'])}</div></div></section>''')

# 8 EVENTS
reg_form = form('eventregs','list','You are registered. The meeting link appears on the event card when it is available.',
  '<input type="hidden" name="eventId"><input type="hidden" name="eventTitle"><label>Event <span class="req">*</span><select id="evsel" required></select></label>'+
  '<div class="row">'+inp('fullName','Full name',extra='autocomplete="name"')+inp('email','Email','email',extra='autocomplete="email"')+'</div>'+
  '<div class="row">'+inp('mobile','Mobile number','tel',extra=MOB)+inp('organization','Organization',req=False)+'</div>'+
  '<div class="row">'+inp('country','Country')+sel('role','I am joining as',['Member','Advisor','Entrepreneur','Student','Institution representative','Invited guest'])+'</div>'+CONSENT,'Register')
write('events.html','events','Events & Digital Meetings | Google Meet Sessions | WISDOM FORUM',
 'Upcoming WISDOM FORUM events: global knowledge meetings, entrepreneur advisory sessions, technology webinars, partnership summits and expert interaction sessions on Google Meet.',
 'events, webinars, digital meetings, Google Meet sessions, knowledge sessions, startup networking, partnership summit, WISDOM FORUM events',
 pagehead('Events & digital meetings','Connect through knowledge','WISDOM FORUM organizes and facilitates digital meetings, expert discussions, webinars, knowledge sessions and partnership events.','calendar','Events')+
 f'''<section class="band"><div class="wrap"><h2>Upcoming events</h2><div id="upcoming" style="display:grid;gap:14px"><p class="note">Loading events…</p></div></div></section>
<section class="band alt"><div class="wrap split"><div><h2>Event categories</h2>{chips(['Global Knowledge Meetings','Entrepreneur Advisory Sessions','Technology Webinars','Industry Partnership Summits','Educational Discussions','Startup Networking','Expert Interaction Sessions'])}</div>
<div><h2>Google Meet participation</h2><p>Members and invited participants can join online meetings based on their interests and relevant subjects. Register for an event and the Google Meet link is shown on the event card once it is shared.</p></div></div></section>
<section class="band"><div class="wrap"><h2>Previous events</h2><div id="previous" style="display:grid;gap:14px"></div><p style="margin-top:18px"><a href="gallery.html">View the previous event gallery</a></p></div></section>
<div class="dialog" id="regdlg" role="dialog" aria-modal="true" aria-labelledby="regh"><div class="box"><div style="display:flex;justify-content:space-between;align-items:center"><h2 id="regh" style="margin:0">Event registration</h2><button class="btn line sm" data-close type="button">Close</button></div>{reg_form.replace('<form ','<form id="regform" ',1)}</div></div>''')

# 9 RECOGNITION
write('recognition.html','recognition','Global Recognition | Honouring Excellence | WISDOM FORUM',
 'WISDOM FORUM aims to recognise the contributions, knowledge, expertise and participation of professionals, advisors, entrepreneurs and delegates.',
 'global recognition, advisor recognition, delegate recognition, appreciation mementos, recognition awards, WISDOM FORUM',
 pagehead('Global recognition','Recognising knowledge. Honouring excellence.','We aim to recognise the contributions, knowledge, expertise and participation of professionals, advisors, entrepreneurs and delegates.','award','Recognition')+
 f'''<section class="band"><div class="wrap"><h2>Recognition activities</h2>
{cards([('award','Global Advisor Recognition','For advisors who contribute consistently to sessions and guidance.'),('people','Delegate Recognition','For delegates who take part in summits and programmes.'),('heart','Special Appreciation Mementos','Tokens of appreciation at special ceremonies.'),('id','Personalised Recognition Awards','Awards personalised with the recipient’s name and photograph.'),('calendar','Event Participation Recognition','Acknowledging active participation in events.')],'gold')}
<p style="margin-top:20px">Selected delegates may receive personalised mementos featuring their name and photograph during special recognition ceremonies.</p>
<p class="note">Recognition is decided by WISDOM FORUM for each programme; participation does not guarantee an award.</p></div></section>
<section class="band navy"><div class="wrap"><p class="quote" data-scramble>Your Knowledge Deserves Recognition.</p><div class="btns"><a class="btn" href="advisors.html">Become an Advisor</a><a class="btn line" href="gallery.html">Recognition ceremonies gallery</a></div></div></section>''')

# 10 MEMBERSHIP
mem_form = form('members','single','Thank you. Your membership registration has been received. Your status appears above; after review you will receive your WISDOM FORUM Membership ID Card here, with a QR code for verification.',
  '<h2 style="margin:0">Membership Registration</h2><p class="note">Fields marked * are required.</p>'+PHOTO+
  '<div class="row">'+inp('fullName','Full name',extra='autocomplete="name"')+inp('email','Email address','email',extra='autocomplete="email"')+'</div>'+
  '<div class="row">'+inp('mobile','Mobile number','tel',extra=MOB)+sel('membershipCategory','Membership category',MEMBER_CATS)+'</div>'+LOC+
  '<div class="row">'+inp('profession','Profession')+inp('organization','Organization')+'</div>'+
  inp('expertise','Area of expertise')+CONSENT,'Join WISDOM FORUM')
write('membership.html','membership','Membership | Join WISDOM FORUM | Member ID Card',
 'Become a member of WISDOM FORUM. Register as a General, Professional, Entrepreneur, Advisor, Student or Institutional Member or Industry Partner and receive a Membership ID Card after approval.',
 'membership, join WISDOM FORUM, member registration, membership ID card, student member, institutional member, industry partner',
 pagehead('Membership','Become a member of WISDOM FORUM','Join a growing network of professionals, entrepreneurs, advisors, educators and knowledge contributors.','id','Membership')+
 f'''<section class="band"><div class="wrap split"><div><h2>Membership categories</h2>{chips(MEMBER_CATS)}</div>
<div><h2>Member benefits</h2>{ticks(['WISDOM FORUM Membership ID Card','Global Networking','Digital Meeting Participation','Knowledge Sharing','Professional Connections','Event Updates','Collaboration Opportunities'])}<p class="note" style="margin-top:12px">Benefits depend on approval and the programmes offered; they are not guaranteed.</p></div></div></section>
<section class="band alt" id="register"><div class="wrap split"><div><div class="card" id="mystatus" hidden style="margin-bottom:24px"></div>{mem_form}</div>
<div><h3>What happens next</h3><ol class="steps"><li>Submit the registration form with your photograph.</li><li>The WISDOM FORUM team reviews your details.</li><li>On approval, your ID number is issued.</li><li>Your ID card appears on this page with a QR code anyone can scan to verify it.</li></ol>
<p style="margin-top:16px"><a href="verify.html">Verify an issued ID card</a></p></div></div></section>''')

# 11 PARTNER
p_form = form('partners','list','Thank you. Your partnership proposal has been received. The WISDOM FORUM team will review it and contact you.',
  '<h2 style="margin:0">Partnership Proposal Form</h2>'+
  '<div class="row">'+inp('orgName','Organization name')+sel('orgType','Organization type',PARTNER_TYPES)+'</div>'+
  '<div class="row">'+inp('fullName','Contact person',extra='autocomplete="name"')+inp('designation','Designation')+'</div>'+
  '<div class="row">'+inp('email','Official email','email',extra='autocomplete="email"')+inp('mobile','Mobile number','tel',extra=MOB)+'</div>'+
  '<div class="row">'+inp('country','Country')+inp('website','Website','url',False,'placeholder="https://"')+'</div>'+
  checks('areas','Partnership areas of interest',PARTNER_AREAS)+
  area('proposal','Proposal summary',ph='What would you like to do together, and what would your organization contribute?')+CONSENT,'Submit partnership proposal')
write('partner.html','partner','Partner With Us | Institutional & Industry Partnerships | WISDOM FORUM',
 'Universities, IITs, research institutions, government departments, industries, technology companies and associations can propose partnerships with WISDOM FORUM.',
 'partner with us, institutional partnership, research partnership, technology collaboration, industry connections, propose a partnership',
 pagehead('Partner with us',"Let's build a worldwide knowledge network together.",'We welcome organizations and institutions interested in working together.','link','Partner With Us')+
 f'''<section class="band"><div class="wrap split"><div><h2>Our potential partners</h2>{ticks(['Universities & Colleges','IITs & Research Institutions','Government Departments','Industries & Manufacturers','Technology Companies','Startup Ecosystems','Professional Associations','International Organizations'])}</div>
<div><h2>Partnership opportunities</h2>{chips(PARTNER_AREAS)}<p class="note" style="margin-top:14px">Every partnership is agreed individually and confirmed in writing before it is announced.</p></div></div></section>
<section class="band alt" id="propose"><div class="wrap">{p_form}</div></section>''')

# 12 KNOWLEDGE
KCATS = ['Business & Entrepreneurship','AI & Technology','Agriculture','Food Processing','Manufacturing','Education','Research & Innovation','Government Schemes','Global Business Trends','Social Development']
write('knowledge.html','knowledge','Knowledge Hub | Articles, Videos & Resources | WISDOM FORUM',
 'Explore the WISDOM FORUM Knowledge Hub: articles, videos, interviews and educational resources on business, AI, agriculture, food processing, manufacturing, research and government schemes.',
 'knowledge hub, business articles, AI and technology, agriculture resources, government schemes, research and innovation, educational resources',
 pagehead('Knowledge hub','Explore knowledge. Discover opportunities.','A dedicated section for sharing useful information and educational resources from administrators and approved contributors.','book','Knowledge Hub')+
 '<section class="band"><div class="wrap"><div class="tabs" id="ktabs"><button type="button" data-cat="All" aria-pressed="true">All</button>'+''.join(f'<button type="button" data-cat="{E(c)}" aria-pressed="false">{E(c)}</button>' for c in KCATS)+
 '</div><div id="articles"><p class="note">Loading…</p></div><p class="note" style="margin-top:20px">Want to contribute? Approved advisors and members can share articles, videos and interviews — <a href="contact.html">contact us</a>.</p></div></section>'
 '<div class="dialog" id="readdlg" role="dialog" aria-modal="true" aria-label="Article"><div class="box" style="max-width:720px"><div style="text-align:right"><button class="btn line sm" data-close type="button">Close</button></div><div class="body"></div></div></div>')

# 13 GALLERY
GCATS = ['Partnership Summits','MOU Signing Ceremonies','Digital Meetings','Advisor Interactions','Technology Demonstrations','Business Meetings','Recognition Ceremonies','Institutional Visits']
write('gallery.html','gallery','Media & Gallery | Summits, MOU Ceremonies & Events | WISDOM FORUM',
 'Photographs and videos of WISDOM FORUM partnership summits, MOU signing ceremonies, digital meetings, technology demonstrations and recognition ceremonies.',
 'gallery, MOU signing ceremony, partnership summit photos, event gallery, video gallery, recognition ceremony',
 pagehead('Media & gallery','Moments of knowledge and collaboration','Photographs and videos from summits, ceremonies, meetings and institutional visits — organised by event.','video','Gallery')+
 '<section class="band"><div class="wrap"><div class="tabs" id="gtabs"><button type="button" data-f="All" aria-pressed="true">All</button><button type="button" data-f="Photos" aria-pressed="false">Image gallery</button><button type="button" data-f="Videos" aria-pressed="false">Video gallery</button>'+
 ''.join(f'<button type="button" data-f="{E(c)}" aria-pressed="false">{E(c)}</button>' for c in GCATS)+'</div><div id="gallery"><p class="note">Loading…</p></div></div></section>')

# 14 CONTACT
c_form = form('enquiries','list','Thank you for contacting WISDOM FORUM. Your enquiry has been received and the team will respond.',
  '<h2 style="margin:0">Send us a message</h2>'+
  '<div class="row">'+inp('fullName','Full name',extra='autocomplete="name"')+inp('organization','Organization',req=False)+'</div>'+
  '<div class="row">'+inp('email','Email','email',extra='autocomplete="email"')+inp('mobile','Mobile number','tel',extra=MOB)+'</div>'+
  '<div class="row">'+inp('country','Country')+sel('enquiryType','Enquiry type',['Membership','Advisory Network','Institutional Partnership','Technology Collaboration','Event Participation','General Enquiry'])+'</div>'+
  area('message','Message')+CONSENT,'Send message')
write('contact.html','contact','Contact WISDOM FORUM | Membership, Advisory & Partnership Enquiries',
 'Contact WISDOM FORUM for membership, advisory network, institutional partnership, technology collaboration, event participation or general enquiries.',
 'contact WISDOM FORUM, membership enquiry, partnership proposal, advisory network enquiry, event participation',
 pagehead('Contact us','Connect with WISDOM FORUM','Have an idea, partnership proposal or membership enquiry? We welcome individuals, institutions, industries and organizations to connect with us.','mail','Contact')+
 f'''<section class="band"><div class="wrap split"><div>{c_form}</div>
<div><div class="card"><h3>Official contact details</h3>
<p><b>Address:</b> To be announced</p><p><b>Email:</b> To be confirmed</p><p><b>Phone / WhatsApp:</b> To be confirmed</p><p><b>Social media:</b> Facebook · Instagram · LinkedIn · YouTube — links to be added</p>
<p class="note">Official details will be published here after confirmation.</p></div>
<div class="card" style="margin-top:16px"><h3>Looking for something specific?</h3><p><a href="membership.html">Membership registration</a><br><a href="advisors.html">Advisor registration</a><br><a href="entrepreneurs.html">Entrepreneur advisory request</a><br><a href="partner.html">Partnership proposal</a><br><a href="faq.html">Frequently asked questions</a></p></div></div></div></section>''')

# 15 FAQ
faqs = [('What is WISDOM FORUM?','WISDOM FORUM is a Global Knowledge Collection Hub connecting people, professionals, entrepreneurs, advisors and institutions.'),
 ('Who can join?','Professionals, entrepreneurs, students, educators, advisors, experts and organizations can apply.'),
 ('How can I become an Advisor?','Submit the <a href="advisors.html#apply">Advisor Registration Form</a> with your professional details and expertise for review.'),
 ('Can entrepreneurs participate in digital meetings?','Yes. Entrepreneurs can participate in relevant digital advisory sessions and knowledge-sharing meetings. <a href="entrepreneurs.html#request">Submit an advisory request</a>.'),
 ('Does WISDOM FORUM organize Partnership Summits?','Yes. WISDOM FORUM aims to conduct partnership summits and collaboration programs with educational institutions, industries and other organizations.'),
 ('How can I become a partner?','Submit your partnership proposal through the <a href="partner.html">Partner With Us</a> section.'),
 ('How can I receive an ID Card?','Complete the applicable <a href="membership.html#register">membership registration</a> process and follow the ID card issuance instructions. After approval, your card appears on the registration page.'),
 ('How can someone check that an ID card is genuine?','Scan the QR code on the card, or enter the ID number on the <a href="verify.html">Verify ID</a> page.')]
write('faq.html','faq','FAQ | Frequently Asked Questions | WISDOM FORUM',
 'Answers to common questions about WISDOM FORUM: who can join, becoming an advisor, digital meetings, partnership summits, partnerships and ID cards.',
 'WISDOM FORUM FAQ, how to join, become an advisor, ID card, partnership summits, digital meetings',
 pagehead('FAQ','Frequently asked questions','Quick answers about joining, advising, events, partnerships and ID cards.','bulb','FAQ')+
 '<section class="band"><div class="wrap faq" style="max-width:860px">'+''.join(f'<details{" open" if i==0 else ""}><summary>{E(q)}</summary><p>{a}</p></details>' for i,(q,a) in enumerate(faqs))+
 '<p style="margin-top:20px">Still have a question? <a href="contact.html">Contact us</a>.</p></div></section>')

# VERIFY
write('verify.html','verify','Verify an ID Card | WISDOM FORUM',
 'Verify a WISDOM FORUM Membership or Advisor ID card by scanning its QR code or entering the ID number.',
 'verify ID card, QR code verification, WISDOM FORUM member ID',
 pagehead('ID verification','Verify a WISDOM FORUM ID card','Scan the QR code on a card, or enter the ID number printed on it.','shield','Verify ID')+
 '<section class="band"><div class="wrap"><form id="vform" class="form" style="max-width:560px"><label>ID number<input id="vid" placeholder="WF-2026-0001" autocomplete="off" style="text-transform:uppercase"></label><button class="btn" type="submit">Verify</button></form><div id="vout" style="margin-top:22px"></div></div></section>')

# ADMIN
write('admin.html','admin','Admin Dashboard | WISDOM FORUM',
 'WISDOM FORUM administration: members, advisors, ID cards, requests, events, knowledge articles and gallery.',
 'admin',
 '<section class="band" style="padding-top:32px"><div class="wrap"><h1 style="font-size:36px">Admin dashboard</h1><p class="note">Members, advisors and ID cards · requests and enquiries · events, knowledge hub and gallery. Email notifications need a mail service on the production host; here, every submission appears in this dashboard as soon as it is sent.</p>'
 '<div class="tabs" id="adminTabs" hidden></div><div id="admin"><p class="note">Checking access…</p></div></div></section>'
 '<div class="dialog" id="admdlg" role="dialog" aria-modal="true" aria-label="Details"><div class="box"><div style="text-align:right"><button class="btn line sm" data-close type="button">Close</button></div><div class="body"></div></div></div>')

# LEGAL placeholders
for fn, t, txt in [('privacy.html','Privacy Policy','WISDOM FORUM collects the details you submit through its forms (such as name, photograph, contact details, location, profession and expertise) to process registrations, issue ID cards, arrange advisory sessions and events, and respond to enquiries. Name, photograph, category and location of approved ID card holders are shown on the public verification page. The full privacy policy will be published here after review.'),
                   ('terms.html','Terms & Conditions','Registration with WISDOM FORUM is subject to review and approval. Memberships, partnerships, recognition and other benefits are offered according to the programmes available and are not guaranteed. ID cards remain the property of WISDOM FORUM and may be revoked. The full terms and conditions will be published here after review.'),
                   ('disclaimer.html','Disclaimer','Information shared through WISDOM FORUM sessions, the Knowledge Hub and advisors is for awareness and general guidance only and is not professional legal, financial, tax or investment advice. Views of advisors and contributors are their own. The full disclaimer will be published here after review.')]:
    write(fn, 'legal', f'{t} | WISDOM FORUM', f'WISDOM FORUM {t}.', f'WISDOM FORUM {t.lower()}',
          pagehead('Legal', E(t), 'Summary pending the final reviewed version.', 'shield', t) + f'<section class="band"><div class="wrap"><p>{E(txt)}</p></div></section>')
print('ok')
