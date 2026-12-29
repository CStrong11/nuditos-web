import math,os
# Dibuja los personajes de la marca en public/personajes/*.svg
# Uso: python3 scripts/personajes.py   (otro pingüino: nombre, color, sombra, línea, gesto)
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','personajes','')
def r(x): return ('%.1f'%x).rstrip('0').rstrip('.')
def ojo(x,y,a=17,b=20):
    return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="#1d1a1a"/><ellipse cx="{r(x-a*.32)}" cy="{r(y-b*.38)}" rx="{r(a*.3)}" ry="{r(b*.3)}" fill="#fff"/><circle cx="{r(x+a*.36)}" cy="{r(y+b*.4)}" r="{r(a*.14)}" fill="#fff" opacity=".75"/>'
# puntadas: la textura de crochet, muy suave
def puntada(id,c,o=.16): return f'<pattern id="{id}" width="17" height="13" patternUnits="userSpaceOnUse"><path d="M2 2.5L8.5 10L15 2.5" fill="none" stroke="{c}" stroke-opacity="{o}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></pattern>'
def sombra(id,claro,osc,cx='42%',cy='34%'): return f'<radialGradient id="{id}" cx="{cx}" cy="{cy}" r="75%"><stop offset=".45" stop-color="{claro}"/><stop offset="1" stop-color="{osc}"/></radialGradient>'
def svg(n,w,h,defs,body):
    s=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><defs>{defs}</defs>{body}</svg>'
    open(D+n+'.svg','w').write(s); print(n,len(s),'bytes')

def pinguino(n,c,osc,linea,gesto=""):
    cuerpo='M170 14C236 14 270 66 272 134C274 204 242 250 170 250C98 250 66 204 68 134C70 66 104 14 170 14Z'
    cara='M170 84C158 52 104 50 96 112C88 150 86 178 94 202C106 234 134 244 170 244C206 244 234 234 246 202C254 178 252 150 244 112C236 50 182 52 170 84Z'
    ala='M80 130C62 138 46 158 30 160C14 161 6 172 12 183C20 197 52 192 80 172Z'
    raya='' if gesto=='saluda' else 'M308 172C294 172 282 164 272 154'
    sube=' translate(14 0) rotate(62 78 150)' if gesto=='saluda' else ''
    b=f'<g fill="url(#c)" stroke="{linea}" stroke-width="2" stroke-opacity=".3" stroke-linejoin="round"><path d="{ala}"/><path d="{ala}" transform="matrix(-1 0 0 1 340 0){sube}"/></g>'
    b+=f'<path d="M32 172C46 172 58 164 68 154{raya}" fill="none" stroke="{linea}" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>'
    b+=f'<path d="{cuerpo}" fill="url(#c)"/><path d="{cuerpo}" fill="url(#p)"/><path d="{cara}" fill="url(#b)"/><path d="{cara}" fill="url(#q)"/><path d="{cuerpo}" fill="none" stroke="{linea}" stroke-opacity=".3" stroke-width="2"/>'
    pie='M104 246C96 232 112 222 124 230C132 222 148 228 148 240C160 246 154 262 140 262L112 262C98 262 94 252 104 246Z'
    b+=f'<g fill="#F7B62B" stroke="#C98508" stroke-opacity=".5" stroke-width="2" stroke-linejoin="round"><path d="{pie}"/><path d="{pie}" transform="matrix(-1 0 0 1 340 0)"/></g><path d="M118 248V256M132 248V256M222 248V256M208 248V256" stroke="#C98508" stroke-width="2.4" stroke-linecap="round"/>'
    b+='<path d="M108 132C114 112 138 112 144 132M196 132C202 112 226 112 232 132" fill="none" stroke="#1d1a1a" stroke-width="7" stroke-linecap="round"/>' if gesto=='feliz' else ojo(126,126)+ojo(214,126)
    b+='<path d="M146 140C154 131 186 131 194 140C190 152 178 156 170 156C162 156 150 152 146 140Z" fill="#F7B62B" stroke="#C98508" stroke-width="2.4" stroke-linejoin="round"/><path d="M151 142C162 146 178 146 189 142" fill="none" stroke="#C98508" stroke-width="2.2" stroke-linecap="round"/>'
    b+='<g fill="#FF8FA8"><ellipse cx="104" cy="156" rx="14" ry="8" opacity=".85"/><ellipse cx="236" cy="156" rx="14" ry="8" opacity=".85"/></g>'
    b+=f'<path d="M158 16C156 6 162 2 166 6M172 14C174 2 184 2 182 10" fill="none" stroke="{linea}" stroke-width="3" stroke-linecap="round"/>'
    svg(n,340,268,sombra('c',c,osc)+sombra('b','#FFFFFF','#FBE7C6')+puntada('p',linea,.28)+puntada('q','#C9A878',.16),b)
pinguino('pinguino-azul','#45BDF0','#2496CF','#1B6C97')
pinguino('pinguino-rosa','#FF9DB8','#EE7C9C','#B34B6B','saluda')
pinguino('pinguino-gris','#B4AEA8','#948D87','#5F5954','feliz')

# Abejita: vuela hacia la derecha, con la cara al frente y las rayas atrás
c='M196 82C274 82 318 132 318 192C318 256 268 298 190 298C104 298 44 254 44 190C44 128 104 82 196 82Z'
b='<path d="M46 186C28 180 16 186 8 196C20 204 34 206 48 200Z" fill="#2A2523"/>'
ala='M150 100C108 84 84 40 104 18C126 -4 172 34 176 92Z'
b+=f'<g stroke="#9DB4C4" stroke-width="2" stroke-linejoin="round" fill="url(#w)"><path d="M204 88C200 40 228 0 254 12C280 26 262 78 226 98Z"/><path d="{ala}"/></g><path d="M118 34C126 52 140 70 156 82M248 28C244 48 234 66 222 80" fill="none" stroke="#9DB4C4" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>'
b+=f'<clipPath id="k"><path d="{c}"/></clipPath><path d="{c}" fill="url(#c)"/><g clip-path="url(#k)" fill="none" stroke="#2A2523" stroke-width="25"><path d="M82 70C52 130 52 250 84 312"/><path d="M134 60C98 130 98 250 134 316"/></g><path d="{c}" fill="url(#p)"/><path d="{c}" fill="none" stroke="#A87A12" stroke-opacity=".35" stroke-width="2"/>'
b+=ojo(188,178,20,24)+ojo(274,178,18,23)
b+='<path d="M214 206C218 226 246 226 250 206" fill="none" stroke="#1d1a1a" stroke-width="5" stroke-linecap="round"/><g fill="#FF8FA8" opacity=".85"><ellipse cx="168" cy="216" rx="17" ry="10"/><ellipse cx="288" cy="214" rx="13" ry="9"/></g>'
b+='<g fill="none" stroke="#2A2523" stroke-width="4.5" stroke-linecap="round"><path d="M252 94C256 74 270 64 284 68"/><path d="M280 108C290 92 304 88 316 94"/></g><g fill="#2A2523"><circle cx="286" cy="68" r="7"/><circle cx="318" cy="95" r="7"/></g>'
svg('abejita',330,302,sombra('c','#FFD84F','#F0B21F','58%')+sombra('w','#FFFFFF','#D9E8F2')+puntada('p','#A87A12',.2),b)

# El Catrín
L='#4d4542'
b=f'<g stroke="{L}" stroke-width="2.2" stroke-linejoin="round"><path d="M214 316V462" stroke="#5A3A22" stroke-width="9" stroke-linecap="round"/><circle cx="214" cy="312" r="10" fill="#F2B632" stroke="#A87A12"/>'
b+='<path d="M84 330H131V446H80C74 446 72 440 74 432Z" fill="#2B2626"/><path d="M129 330H176L186 432C188 440 186 446 180 446H132Z" fill="#2B2626"/><path d="M64 462C62 444 78 438 96 440C116 440 128 446 128 462Z" fill="#171414"/><path d="M196 462C198 444 182 438 164 440C144 440 132 446 132 462Z" fill="#171414"/>'
b+='<path d="M76 226C50 236 34 268 34 306L62 314C66 296 72 284 82 276Z" fill="#2B2626"/><path d="M184 226C210 236 224 268 226 300L198 312C194 296 188 284 178 276Z" fill="#2B2626"/><circle cx="47" cy="320" r="14" fill="url(#b)" stroke="#B9A78C"/><circle cx="213" cy="312" r="14" fill="url(#b)" stroke="#B9A78C"/>'
b+='<path d="M84 214H176C188 250 192 300 196 366C182 372 166 366 154 350L130 330L106 350C94 366 78 372 64 366C68 300 72 250 84 214Z" fill="#2B2626"/><path d="M108 214H152L158 300L130 334L102 300Z" fill="#E4612B" stroke="#9E3A12"/></g>'
b+='<path d="M84 214H176C188 250 192 300 196 366C182 372 166 366 154 350L130 330L106 350C94 366 78 372 64 366C68 300 72 250 84 214Z" fill="url(#n)"/>'
b+='<path d="M130 246V326" stroke="#9E3A12" stroke-width="2.4"/><g fill="#F2B632" stroke="#A87A12" stroke-width="1.5"><circle cx="130" cy="262" r="4.6"/><circle cx="130" cy="282" r="4.6"/><circle cx="130" cy="302" r="4.6"/>'
b+=''.join(f'<circle cx="{x}" cy="{y}" r="3.6"/>' for x,y in((52,262),(46,278),(42,294),(208,262),(214,278),(218,294),(82,346),(178,346),(84,372),(176,372),(82,392),(178,392),(80,412),(180,412)))+'</g>'
b+='<path d="M130 230C116 216 100 216 100 232C100 248 118 246 130 236C142 246 160 248 160 232C160 216 144 216 130 230Z" fill="#171414" stroke="#4a4040" stroke-width="2.4"/><circle cx="130" cy="233" r="6" fill="#171414" stroke="#4a4040" stroke-width="2"/>'
cab='M130 78C188 78 212 110 210 148C208 192 176 216 130 216C84 216 52 192 50 148C48 110 72 78 130 78Z'
b+=f'<path d="{cab}" fill="url(#b)"/><path d="{cab}" fill="url(#q)"/><path d="{cab}" fill="none" stroke="#B9A78C" stroke-opacity=".5" stroke-width="2"/>'
for cx in (94,166):
    b+='<g fill="#F0702E">'+''.join(f'<ellipse cx="{r(cx+27*math.cos(a))}" cy="{r(144+29*math.sin(a))}" rx="5.4" ry="5.4"/>' for a in [i*math.tau/12 for i in range(12)])+'</g>'+ojo(cx,144,19,22)
b+='<path d="M130 164C124 170 120 178 125 180C128 181 129 179 130 177C131 179 132 181 135 180C140 178 136 170 130 164Z" fill="#1d1a1a"/>'
b+='<path d="M100 195C118 203 142 203 160 195M108 192V202M119 195V206M130 196V207M141 195V206M152 192V202" fill="none" stroke="#1d1a1a" stroke-width="3" stroke-linecap="round"/>'
b+='<g fill="#F0702E"><path d="M130 108C122 115 122 124 130 131C138 124 138 115 130 108Z"/></g><g fill="#FF8FA8" opacity=".7"><ellipse cx="68" cy="178" rx="9" ry="6"/><ellipse cx="192" cy="178" rx="9" ry="6"/></g>'
b+=f'<g stroke="{L}" stroke-width="2.2" stroke-linejoin="round"><path d="M66 6C100 -2 160 -2 194 6C190 34 188 58 190 82H70C72 58 70 34 66 6Z" fill="#2B2626"/><path d="M69 58C100 66 160 66 191 58L190 82H70Z" fill="#E4612B" stroke="#9E3A12"/><path d="M36 82C60 70 200 70 224 82C232 92 214 102 130 102C46 102 28 92 36 82Z" fill="#2B2626"/></g><path d="M66 6C100 -2 160 -2 194 6C190 34 190 50 190 58C160 66 100 66 70 58C70 50 70 34 66 6Z" fill="url(#n)"/>'
b+='<g transform="translate(194 60)" stroke="#B8390F" stroke-width="2.2" fill="#FF7A3D">'+''.join(f'<ellipse cx="0" cy="-14" rx="9" ry="12" transform="rotate({a})"/>' for a in range(0,360,45))+'<circle r="8" fill="#F2B632" stroke="#A87A12"/></g>'
svg('catrin',260,466,sombra('b','#FFFFFF','#FBE7C6')+puntada('n','#fff',.12)+puntada('q','#C9A878',.14),b)
