/* eGlance home prototype. One WebGL canvas draws every scene and the piece of glass;
   the page's words are ordinary HTML on top. Scroll drives everything. */
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch=matchMedia('(hover:none)').matches;

/* ---------- words and data ---------- */
const WA='https://wa.me/919844524825?text='+encodeURIComponent('Hi eGlance, I’d like to discuss ecommerce services for my company.');
$$('[data-wa]').forEach(a=>a.href=WA);
const MK=['Styli','Noon','Namshi','Amazon.ae','Trendyol','Sixth Street','Myntra','AJIO','Tata CLiQ Fashion','Amazon.in','Nykaa Fashion','Flipkart'];
const SV=[
 ['Catalogue & Listing','We build and maintain listings to your platform’s guidelines, with image editing and purchase order (PO) creation.','#fa9423'],
 ['Content Writing','We write product descriptions, brand content and marketing copy.','#e2382a'],
 ['Onboarding','We set up marketplace accounts, upload product data and check it against platform policies.','#24ab9a'],
 ['Account Management','We handle daily operations, promotions and customer queries.','#85dd1b'],
 ['Reporting & Insights','We report regularly on how accounts are performing, and what to do about it.','#339a46'],
 ['Performance Marketing','We run Meta, Google and marketplace ads, with weekly reviews.','#f5b21f'],
 ['Shopify Development','We build Shopify stores and look after them once they’re live.','#24ab9a'],
 ['Social Media','We plan, create and publish posts, and reply to the community.','#fa7a5a']];
const mk=$('#mk');MK.forEach(n=>{const l=document.createElement('li'),i=document.createElement('i'),s=document.createElement('span');s.textContent=n;l.append(i,s);mk.append(l)});
const svc=$('#svc');SV.forEach((s,i)=>{const l=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=s[0];
 const go=()=>{svHover=i};b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')go()});b.addEventListener('focus',go);b.addEventListener('click',go);l.append(b);svc.append(l)});
let svHover=-1,svAct=-1;
svc.addEventListener('pointerleave',()=>svHover=-1);

/* listing rows: raw text turns into the finished line, letter by letter */
const LS=[
 [['photo_final_2.jpg  dark, on the floor','Cut out, relit, on a clean background'],['chair 1seat GRN fabrc','Lounge chair in fern green, oak legs'],['nice comfy chair good 4 home!!','A deep, rounded seat in soft woven fabric, on solid oak legs.'],['dims: see pdf   mat: ??','Seats: one. Material: fabric. Legs: oak'],['not checked','Checked. Ready to go live']],
 [['IMG_8812.jpg  blurry, wrong size','Sharp, centred, sized for every platform'],['sunglas red frm','Round sunglasses in cherry red'],['gud quality glases uv ok ladies/gents','Softly rounded frames with dark lenses, in one deep shade of red.'],['lens: drk / UV4OO','Lens: dark. Protection: UV400. Fit: unisex'],['not checked','Checked. Ready to go live']],
 [['DSC0091 copy.jpg  grey, no retouch','Clean white, true shape, even light'],['hat bukt wht cttn','Bucket hat in white cotton'],['summer hat,, washable size free','A light cotton hat with a wide stitched brim, for long days in the sun.'],['size: OS / free / ?','Size: one size. Material: cotton'],['not checked','Checked. Ready to go live']]];
const rows=$$('#rows li').map((li,i)=>{const b=$('button',li),s=$('span',b);const o={s,raw:LS[0][i][0],ok:LS[0][i][1],t:-1,flip:0,n:0};
 b.addEventListener('click',()=>o.flip=o.flip?0:1);return o});
const setRows=n=>rows.forEach((o,i)=>{if(o.n===n)return;o.n=n;[o.raw,o.ok]=LS[n][i];o.t=-1;o.flip=0});
const G='abcdefghiklmnoprstuvwxy';
function decode(o,t){t=Math.round(t*40)/40;if(t===o.t)return;o.t=t;
 if(t<=0){o.s.textContent=o.raw;o.s.className='raw';return}
 if(t>=1){o.s.textContent=o.ok;o.s.className='';return}
 const n=Math.round(mix(o.raw.length,o.ok.length,t)),k=Math.floor(t*(n+6));let r='';
 for(let i=0;i<n;i++){const c=o.ok[i]||'';r+=i<k-6?c:i<k?(c===' '?' ':G[(i*7+k*5)%G.length]):(o.raw[i]||' ')}
 o.s.textContent=r;o.s.className=t<.5?'raw':''}


/* ads: share of a sample budget over eight weeks */
const WK=[[.34,.33,.33],[.33,.36,.31],[.36,.38,.26],[.41,.36,.23],[.46,.32,.22],[.5,.29,.21],[.52,.27,.21],[.54,.26,.20]];
const share=w=>{w=clamp(w-1,0,7);const i=Math.min(6,Math.floor(w)),f=ss(0,1,w-i);return WK[i].map((a,j)=>mix(a,WK[i+1][j],f))};
const wk=$('#wk');let wkUser=null,wkY=0;wk.addEventListener('input',()=>{wkUser=+wk.value;wkY=scrollY});
const ribs=$$('#rib li');

/* ---------- WebGL ---------- */
const cv=$('#gl');let gl=null;
try{gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})}catch(e){}
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
/* the wall's light and the silk are soft all over, so they are painted a quarter of the size and enlarged */
const SOFT=`#version 300 es
precision highp float;out vec4 O;uniform vec2 uR,uZ;uniform float uT;uniform int uKind;
#define sat(x) clamp(x,0.,1.)
/* warm plaster wall with late sun falling through a window */
float pane1(vec2 u,vec2 c,vec2 h,float s){vec2 d=abs(u-c)-h;return (1.-smoothstep(-s,s,d.x))*(1.-smoothstep(-s,s,d.y));}
vec3 stone(vec2 p){
  vec2 q=(p-uR*.5)/min(uR.y,uR.x*1.4);
  float t=uT*.05;
  vec2 u=vec2(q.x*.94-q.y*.42,q.y*.92+q.x*.20);u.x+=.03*sin(t*1.7);
  float s=.030+.03*sat(q.y+.5),w=0.;
  w+=pane1(u,vec2(.16,-.32),vec2(.115,.20),s)+pane1(u,vec2(.43,-.32),vec2(.115,.20),s);
  w+=pane1(u,vec2(.16,.13),vec2(.115,.20),s)+pane1(u,vec2(.43,.13),vec2(.115,.20),s);
  float lf=sin(u.x*17.+sin(u.y*9.+t*5.)*1.6+t*4.)*sin(u.y*13.-sin(u.x*8.-t*3.)*1.4);
  w*=.80+.20*smoothstep(-.35,.45,lf);
  vec3 c=mix(vec3(.838,.775,.708),vec3(.925,.880,.822),smoothstep(-.7,.75,-q.y*.6+q.x*.35+.12));
  return mix(c,vec3(1.,.952,.872),w*.62);}

/* folds of silk: the colour the tiles take on together */
vec3 silk(vec2 p){
  vec2 q=(p-uR*.5)/uR.y;float t=uT*.06;
  vec2 u=q+.16*vec2(sin(q.y*3.4+t*2.1),sin(q.x*2.6-t*1.7+1.));
  float a=u.x*2.3+u.y*3.6+1.1*sin(u.x*1.9-u.y*1.4+t)+.5*sin(u.x*3.4+u.y*2.2-t*1.4);
  float w=a*1.75+.6+.55*sin(a*2.9+u.x*3.-t*2.);          /* a fine fold riding on the broad one */
  float f=.5+.5*sin(w),sh=.5+.5*sin(w+1.35);
  vec3 c=mix(vec3(.175,.018,.050),vec3(.56,.030,.070),smoothstep(.0,.48,f));
  c=mix(c,vec3(.90,.235,.060),smoothstep(.42,.84,f));c=mix(c,vec3(1.,.66,.30),smoothstep(.84,1.,f)*.8);
  return c*(.66+.50*sh)+vec3(.10,.05,.03)*pow(sh,6.);}
void main(){vec2 p=gl_FragCoord.xy/uZ*uR;p.y=uR.y-p.y;O=vec4(uKind==0?stone(p):silk(p),1);}`;
/* where the twelve drops are, which way they face and their colour: worked out once at a quarter of the size, then looked up */
const FIELD=`#version 300 es
precision highp float;layout(location=0) out vec4 A;layout(location=1) out vec4 C;uniform vec2 uR,uZ;uniform int uN;uniform vec4 uP[12];uniform vec3 uPC[12];uniform float uK;
void main(){vec2 p=gl_FragCoord.xy/uZ*uR;p.y=uR.y-p.y;float d=1e5,m=1e5,e[12];vec2 g=vec2(0);
  for(int i=0;i<uN;i++){vec2 v=p-uP[i].xy;float l=length(v),b=l-uP[i].z;e[i]=b;m=min(m,b);v/=max(l,1e-4);
    float w=uK>.5?.5*max(uK-abs(d-b),0.)/uK:0.;if(b<d){g=mix(v,g,w);d=b-w*w*uK;}else{g=mix(g,v,w);d-=w*w*uK;}}
  vec3 c=vec3(0);float s=0.;for(int i=0;i<uN;i++){float w=exp((m-e[i])/(uK*.22+1.));c+=uPC[i]*w;s+=w;}
  A=vec4(d,g,0);C=vec4(c/s,1);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DArray;
out vec4 O;
uniform vec2 uR;uniform float uD,uT;
/*PICK*/uniform int uA,uA2,uB,uShape;
#define MIXED (uMix>0.)
#define GLASS (uGlass>0.)
#define FIELD false
/*END*/uniform int uN;uniform float uMix;
uniform vec4 uP[12];uniform vec3 uPC[12];uniform float uK,uBev,uTint,uGlass,uRad,uSoft;
uniform vec4 uBox;
uniform vec4 uL[6];uniform vec3 uLC[6];uniform float uLR;
uniform vec4 uW;/* focus on screen xy, zoom, cell width */
uniform vec2 uWC;uniform vec4 uMask;uniform float uGrow;
uniform vec4 uC;/* product centre xy, height */
uniform vec3 uI;/* product a, product b, curtain between them */
uniform vec3 uF;/* figure a, figure b, morph */
uniform vec3 uV;/* service a, service b, wipe */
uniform vec4 uRaw;/* raw photo centre xy, height, which */
uniform float uSplit;
uniform vec3 uS;uniform vec2 uM;
uniform vec4 uTile;/* tile height, number amount */
uniform vec4 uNum;uniform float uSun;
uniform sampler2D tRaw,tClean,tNum,tStone,tSilk,tField,tHue;
vec4 baked(sampler2D t,vec2 p){return textureLod(t,vec2(p.x/uR.x,1.-p.y/uR.y),0.);}uniform sampler2DArray tArr,tCut,tBig,tPane,tFig;
#define sat(x) clamp(x,0.,1.)
float LK=1.;/* blur to match how tightly the glass squeezes the picture */
float sq(float x){return x*x;}
float lv(vec2 g){return log2(max(max(g.x,g.y),1e-6));}/* which mip level fits g texels per pixel */
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
const vec3 NIGHT=vec3(.052,.030,.028);

vec3 stone(vec2 p){return textureLod(tStone,vec2(p.x/uR.x,1.-p.y/uR.y),0.).rgb;}
vec2 world(vec2 p){return ((p-uW.xy)/uW.z)/uW.w+uWC;}
vec2 wallUV(vec2 w){return w/vec2(4.,3.*1.25);}
vec3 wall(vec2 p,bool clean){
  vec2 u=wallUV(world(p));vec2 g=LK/(uW.z*uW.w)/vec2(4.,3.75)/uD;
  if(clean)return textureLod(tClean,u,lv(vec2(g.x,g.y)*vec2(textureSize(tClean,0).xy))).rgb;
  vec3 c=textureLod(tRaw,u,lv(vec2(g.x,g.y)*vec2(textureSize(tRaw,0).xy))).rgb;
  float m=uMask.z>.5?smoothstep(uMask.x,uMask.y,p.y):smoothstep(uMask.x,uMask.y,p.x)*smoothstep(30.,130.,p.y);
  return stone(p)*mix(vec3(1),c,m*.92);}
vec3 gcol(float i){return i<.5?vec3(.735,.890,.610):i<1.5?vec3(.955,.335,.300):vec3(.215,.690,.630);}
vec3 ground(vec3 c,vec2 p,vec2 o,float h){float r=length((p-o)*vec2(1.,.9)-vec2(-.18,-.35)*h)/h;return c*mix(1.08,.84,smoothstep(.0,1.45,r));}
vec4 cut(vec2 p,vec2 o,float h,float i){vec2 u=(p-o)/vec2(h*.8,h)+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0);
  vec4 c=textureLod(tCut,vec3(u,i),lv(vec2(1./(h*.8*uD),1./(h*uD))*vec2(textureSize(tCut,0).xy)));vec2 e=smoothstep(vec2(0),vec2(.08),u)*smoothstep(vec2(0),vec2(.08),1.-u);return c*e.x*e.y;}
vec3 listing(vec2 p,vec2 o,float h,vec3 bg,float i){vec3 c=ground(bg,p,o,h);vec4 k=cut(p,o,h,i);return c*(1.-k.a)+k.rgb;}
float edge(vec2 p,float m){float x=p.x/uR.x;return uR.y*(1.16-1.32*m+.040*sin(x*4.6+uT*.6+m*4.)+.016*sin(x*10.5-uT*.45));}
/* light and shade along a rising curtain; s is the distance below its edge */
vec3 lipNew(vec3 c,float s){float b=uR.y*.055,k=1.-sat(s/b);return c+vec3(1.,.96,.9)*(.13*k*k*k+.5*smoothstep(.90,.97,k)*(1.-smoothstep(.985,1.,k)));}
vec3 lipOld(vec3 c,float s){return c*(1.-.34*exp(s/(uR.y*.05)));}
vec3 product(vec2 p){
  if(uI.z<=0.)return listing(p,uC.xy,uC.z,gcol(uI.x),uI.x);
  float s=p.y-edge(p,uI.z),b=uR.y*.055;
  if(s>0.){float k=1.-sat(s/b);return lipNew(listing(p+vec2(0.,b*k*k*k),uC.xy+vec2(0.,(1.-uI.z)*uR.y*.34),uC.z,gcol(uI.y),uI.y),s);}
  return lipOld(listing(p,uC.xy-vec2(0.,uI.z*uR.y*.16),uC.z,gcol(uI.x),uI.x),s);}
vec3 rawphoto(vec2 p){vec2 u=(p-uRaw.xy)/vec2(uRaw.z*.8,uRaw.z)+.5;u=1.-abs(1.-mod(u,2.));float g=1./(uRaw.z*uD);
  vec3 c=textureLod(tBig,vec3(u,uRaw.w),lv(vec2(g*1.25,g)*vec2(textureSize(tBig,0).xy))).rgb;return mix(c,c*vec3(1.06,.99,.86),.8);}
float nB,nB2;vec4 nS;vec3 nC;
void near(vec2 p){float ws=0.,kk=uK*.22+1.;nB=1e9;nB2=1e9;nS=uP[0];nC=uPC[0];
  for(int i=0;i<uN;i++){float d=length(p-uP[i].xy)-uP[i].z;if(d<nB){nB2=nB;nB=d;nS=uP[i];nC=uPC[i];}else if(d<nB2)nB2=d;}
  if(FIELD)nC=baked(tHue,p).rgb;
  else if(uN>1&&nB2-nB<kk*7.){nC=vec3(0);for(int i=0;i<uN;i++){float d=length(p-uP[i].xy)-uP[i].z,w=exp(-(d-nB)/kk);nC+=uPC[i]*w;ws+=w;}nC/=ws;}
  nC=mix(gcol(2.),nC,uSplit);}
vec3 drops(vec2 p){vec4 s=nS;
  vec3 c=ground(nC,p,mix(uC.xy,s.xy,uSplit),mix(uC.z,s.z*2.2*s.w,uSplit));      /* the one hat dissolves into light, twelve form again */
  vec4 k=vec4(0);if(uSplit<.45)k=cut(p,uC.xy,uC.z,2.)*(1.-smoothstep(.04,.42,uSplit));
  else k=cut(p,s.xy+vec2(0.,s.z*.02),s.z*2.2*s.w,2.)*smoothstep(.45,.95,uSplit)*smoothstep(0.,1.+uK*.22,nB2-nB);return c*(1.-k.a)+k.rgb;}
vec3 ribbons(vec2 p){
  vec2 q=p/uR;vec3 c=mix(vec3(.80,.115,.11),vec3(.62,.05,.07),smoothstep(.1,1.,q.y+.25*q.x));
  float portrait=step(uR.x,uR.y);
  float H=uR.y*mix(.36,.30,portrait),cy=uR.y*mix(.58,.56,portrait);
  float sp=smoothstep(.02,.74,q.x);float y0=-.5;
  vec3 cols[3]=vec3[3](vec3(1.,.63,.18),vec3(.96,.94,.90),vec3(.30,.82,.74));
  float sh[3]=float[3](uS.x,uS.y,uS.z);
  float acc=-.5;float bend=exp(-sq((p.x-uM.x)/(uR.x*.13)))*(uM.y-cy)*.16;
  float Y[3],TH[3],ca[3];
  for(int i=0;i<3;i++){
    float s=sh[i];float mid=acc+s*.5;acc+=s;
    float gap=(float(i)-1.)*.13*sp;
    float ph=float(i)*1.9;
    float w=sin(q.x*5.2+ph-uT*.34)*.075*(1.-sp*.75)*(1.2-q.x*.5)+sin(q.x*2.3-uT*.21)*.07*(1.-sp*.4);
    float cyi=cy+(mid+gap+w)*H+bend*(1.-abs(float(i)-1.)*.3);
    float th=s*H*.5*mix(.98,1.,sp);
    ca[i]=cos(q.x*7.-uT*.4+ph*1.7);float tw=.78+.22*ca[i];th*=mix(tw,1.,smoothstep(.55,.82,q.x));
    Y[i]=cyi;TH[i]=th;float d=abs(p.y-cyi-uR.y*.035)-th;c*=1.-.30*(1.-smoothstep(-10.,uR.y*.05,d));}
  for(int i=0;i<3;i++){float th=TH[i],v=(p.y-Y[i])/th,ph=float(i)*1.9;
    if(abs(v)<1.){float a=smoothstep(1.,1.-1.6/th,abs(v));
      float n=sin(v*1.35+ca[i]*1.1);
      float l=.80+.30*cos(n*1.5)-.18*smoothstep(-.2,1.,v);
      float thr=.5+.5*sin(v*th*.42+sin(q.x*9.+ph)*2.);l+=.035*thr;
      float pulse=pow(.5+.5*sin(q.x*9.-uT*1.5+ph+v*.7),18.)*.22*smoothstep(1.,.2,abs(v));
      vec3 cc=cols[i]*l+pulse;c=mix(c,cc,a);}
  }
  return c;}
vec3 silk(vec2 p){return textureLod(tSilk,vec2(p.x/uR.x,1.-p.y/uR.y),0.).rgb;}
vec3 tiles(vec2 p){
  float ch=uTile.x;vec2 cs=vec2(ch*.8,ch);vec2 o=uR*vec2(.5,.47);vec2 q=(p-o)/cs+.5;vec2 id=floor(q),f=fract(q);
  float r=hash(id*.731+3.1);float ly=id==vec2(0)?9.:floor(r*9.999);
  float g=1./(ch*uD);vec3 c=textureLod(tArr,vec3(f,ly),lv(vec2(g*1.25,g)*vec2(textureSize(tArr,0).xy))).rgb;
  float small=1.-smoothstep(7.,80.,ch),tex=smoothstep(3.,15.,ch);
  vec2 cp=o+id*cs;vec3 m=silk(cp);float lum=dot(c,vec3(.3,.59,.11));
  m*=mix(1.+.16*(r-.5),.45+.95*lum,tex);
  float band=exp(-sq((p.y-uR.y*.60)/(uR.y*.17)));m*=1.-.50*band*uTile.y;
  c=mix(c,m,small);
  vec2 e=min(f,1.-f)*cs;c=mix(vec3(.07,.012,.02),c,1.-smoothstep(10.,60.,ch)*(1.-smoothstep(ch*.008,ch*.008+1.2,min(e.x,e.y))));
  float gl=step(.990,r)*pow(.5+.5*sin(uT*1.1+r*4000.),10.);c+=vec3(1.,.72,.42)*gl*.45*small;
  float d=length(cp-uM);c*=1.+.75*exp(-d*d/(uR.y*uR.y*.016))*small;
  if(uTile.y>0.){vec2 nu=(p-uNum.xy)/uNum.zw+.5;if(all(greaterThan(nu,vec2(0)))&&all(lessThan(nu,vec2(1)))){
    float gx=1./(uNum.z*uD),gy=1./(uNum.w*uD);float n=textureLod(tNum,nu,lv(vec2(gx,gy)*vec2(textureSize(tNum,0).xy))).r;
    float on=smoothstep(0.,.10,uTile.y*1.34-((cp.x-uNum.x)/uNum.z+.5)-r*.22);
    float sw=exp(-sq((nu.x+nu.y*.12-fract(uT*.07)*1.8+.35)/.10));
    vec3 iv=mix(vec3(1.,.985,.945),vec3(1.,.845,.63),smoothstep(.12,.92,nu.y))*(.955+.045*sin(r*50.+uT))+sw*.10;
    vec2 he=smoothstep(vec2(0),vec2(.05,.22),nu)*smoothstep(vec2(0),vec2(.05,.22),1.-nu);float hal=textureLod(tNum,nu,5.5).r*he.x*he.y;c*=1.-.45*hal*uTile.y;
    c=mix(c,iv,n*on);}}
  float y=p.y/uR.y,pic=1.-small;c=mix(c,vec3(.10,.015,.025),max(pic*.86,.66*(1.-uTile.y))*smoothstep(.64,.95,y)+pic*.72*(1.-smoothstep(.02,.20,y)));
  return c;}
vec3 dawn(vec2 p){vec2 q=p/uR;float y=1.-q.y;
  vec3 c=mix(vec3(1.,.44,.13),vec3(1.,.72,.46),smoothstep(-.05,.42,y+.10*sin(q.x*2.6+.4)));
  c=mix(c,vec3(.965,.92,.865),smoothstep(.30,.95,y+.08*sin(q.x*2.1+1.)));
  vec2 so=uC.xy;float r=length(p-so)/uC.z;
  c=mix(c,vec3(1.,.93,.74),uSun*exp(-r*r*2.2)*.75);c=mix(c,vec3(1.,.985,.93),uSun*(1.-smoothstep(.60,.612,r)));
  return mix(stone(p),c,sat(uSun*1.2));}
vec3 work(vec2 p){vec2 u=(p-uBox.xy)/(uBox.zw*2.)+.5;vec2 g=1./(uBox.zw*2.*uD);
  float w=u.x*.86+u.y*.14,e=uV.z*1.24-.12,s=w-e;float bl=exp(-sq(s/.035))*step(.001,uV.z)*step(uV.z,.999);
  vec2 v=clamp(u+vec2(bl*.05*sign(s),0.),.002,.998);
  vec3 c=textureLod(tPane,vec3(v,s<0.?uV.y:uV.x),lv(vec2(g.x,g.y)*vec2(textureSize(tPane,0).xy))).rgb;return c+bl*.42;}
vec3 scene(int s,vec2 p){
  if(s==0)return wall(p,false);
  if(s==1){vec3 c=wall(p,true);if(uGrow>.001){vec2 w=abs(world(p)-uWC)-vec2(.5,.625);float d=length(max(w,0.))+min(max(w.x,w.y),0.);
     float a=1.-smoothstep(uGrow-.02,uGrow,d+.02);vec3 l=listing(p,uW.xy,uW.z*uW.w*1.25,gcol(0.),0.);c=mix(c,l,a*smoothstep(0.,.25,uGrow));}return c;}
  if(s==2)return product(p);
  if(s==3){vec2 q=(p-uR*vec2(.5,.62))/uR.y;return NIGHT+vec3(.105,.040,.030)*exp(-dot(q,q)*2.2);}
  if(s==4)return ribbons(p);
  if(s==5)return tiles(p);
  if(s==7)return dawn(p);
  if(s==8)return rawphoto(p);
  if(s==9)return drops(p);
  if(s==11){vec2 u=wallUV(world(p));vec3 a=textureLod(tClean,u,5.2).rgb*.5+textureLod(tClean,u+.02,5.6).rgb*.5;return mix(a,vec3(1.,.985,.96),.64);}
  if(s==13)return work(p);
  return stone(p);}
vec3 outer(vec2 p){
  if(!MIXED)return scene(uA,p);
  float s=p.y-edge(p,uMix),b=uR.y*.055;
  if(s>0.){float k=1.-sat(s/b);return lipNew(scene(uA2,p+vec2(0.,b*k*k*k)),s);}
  return lipOld(scene(uA,p),s);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cap(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*sat(dot(pa,ba)/max(dot(ba,ba),1e-3)));}
float map(vec2 p){float d=1e5;if(FIELD)return baked(tField,p).r;
  if(uShape==0){for(int i=0;i<uN;i++){float e=length(p-uP[i].xy)-uP[i].z;d=uK>.5?smin(d,e,uK):min(d,e);}}
  else if(uShape==1){vec2 q=abs(p-uBox.xy)-uBox.zw+uRad;d=length(max(q,0.))+min(max(q.x,q.y),0.)-uRad;}
  else if(uShape==3){vec2 u=(p-uBox.xy)/(uBox.zw*2.)+.5;vec2 v=clamp(u,.004,.996);
    d=mix(textureLod(tFig,vec3(v,uF.x),0.).r,textureLod(tFig,vec3(v,uF.y),0.).r,uF.z)*uBox.z*2.+length((u-v)*uBox.zw*2.)+uSoft;}
  else{for(int i=0;i<6;i++){if(uL[i].x<-9e3)continue;d=smin(d,cap(p,uL[i].xy,uL[i].zw)-uLR,uLR*.35);}}
  return d;}
/* which way the surface faces: worked out exactly for drops and strokes, sampled for the rest */
vec2 slope(vec2 p,vec2 e){
  if(FIELD)return baked(tField,p).gb;
  if(uShape==0){float d=1e5;vec2 g=vec2(0);for(int i=0;i<uN;i++){vec2 v=p-uP[i].xy;float l=length(v),b=l-uP[i].z;v/=max(l,1e-4);
    float w=uK>.5?.5*max(uK-abs(d-b),0.)/uK:0.;if(b<d){g=mix(v,g,w);d=b-w*w*uK;}else{g=mix(g,v,w);d-=w*w*uK;}}return g;}
  if(uShape==2){float d=1e5,k=uLR*.35;vec2 g=vec2(0);for(int i=0;i<6;i++){if(uL[i].x<-9e3)continue;vec2 pa=p-uL[i].xy,ba=uL[i].zw-uL[i].xy;vec2 v=pa-ba*sat(dot(pa,ba)/max(dot(ba,ba),1e-3));
    float l=length(v),b=l-uLR;v/=max(l,1e-4);float w=.5*max(k-abs(d-b),0.)/k;if(b<d){g=mix(v,g,w);d=b-w*w*k;}else{g=mix(g,v,w);d-=w*w*k;}}return g;}
  return vec2(map(p+e.xy)-map(p-e.xy),map(p+e.yx)-map(p-e.yx));}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uR.y*uD-gl_FragCoord.y)/uD;
  float d=GLASS?map(p):1e5;
  vec3 c=vec3(0);
  if(d>-1.||uGlass<1.){c=outer(p);
    if(GLASS&&d<170.){
      float z=min(uBev,90.);vec2 l=vec2(.26,.62)*z;
      float s=map(p-l),s2=map(p-l*.35);
      c*=1.-uGlass*(.30*(1.-smoothstep(-z*.45,z*.75,s))+.20*(1.-smoothstep(-2.,z*.22,s2)));      /* soft shadow, contact shadow */
      float foc=exp(-sq((s+z*.34)/(z*.16)))*smoothstep(0.,z*.35,d);c+=vec3(1.,.90,.70)*foc*.30*uGlass;} /* light focused through the glass */
  }
  if(GLASS&&d<1.){
    vec2 e=vec2(uShape==3?max(2.6,uBox.z*.0052):1.2,0);vec2 g=slope(p,e);g/=max(length(g),1e-4);
    float k=1.-sat(-d/uBev),k3=k*k*k;
    LK=1.+2.6*k*k;vec2 off=g*uBev*(uShape==1?.55:.80)*k3;                 /* a solid ball gathers more of the picture toward its rim */
    vec3 r;if(uB==9)near(p+off);
    float ds=.03+.03*k;if(length(off)*ds*uD>.3){r.r=scene(uB,p+off*(1.-ds)).r;r.g=scene(uB,p+off).g;r.b=scene(uB,p+off*(1.+ds)).b;}
    else r=scene(uB,p+off);
    if(uShape==2){float b=1e9;vec3 tc=vec3(1);for(int i=0;i<6;i++){float f=cap(p,uL[i].xy,uL[i].zw);if(f<b){b=f;tc=uLC[i];}}
      r=mix(r,r*tc*1.15+tc*.12,uTint);r=mix(r,tc,uTint*.42*(1.-.4*k));}
    vec2 n=g*k;float nz=sqrt(max(1.-k*k,0.));
    float up=dot(g,normalize(vec2(-.52,-.85))),dn=-up;
    r*=1.-.46*smoothstep(.62,.985,k)*(.45+.55*sat(.5-up*.5+.25));              /* dark band just inside the rim */
    float th=smoothstep(.45,1.,k)*sat(dn);r+=r*th*.55+vec3(1.,.86,.66)*th*.13;   /* light gathered on the far side */
    vec2 w=vec2(n.x*.85-n.y*.53,n.x*.53+n.y*.85)-vec2(.0,-.735);                 /* window seen in the glass */
    float a1=.018,win=(1.-smoothstep(.245,.245+a1*2.,abs(w.x)))*(1.-smoothstep(.085,.085+a1*2.,abs(w.y+w.x*w.x*.55)))*smoothstep(.008,.022,abs(w.x));
    vec2 w2=w-vec2(0.,1.50);float win2=(1.-smoothstep(.16,.24,abs(w2.x)))*(1.-smoothstep(.02,.06,abs(w2.y-w2.x*w2.x*.6)));
    r+=(vec3(1.,.985,.95)*win*.62+vec3(1.,.93,.82)*win2*.26)*(uShape==1||uShape==3?.0:1.);
    float ln=(uShape==1?1.:.7);
    r+=vec3(1.)*(1.-smoothstep(.5,2.2,abs(d+1.5)))*(.20+.75*sat(up))*ln;           /* polished edge */
    r+=vec3(1.,.97,.92)*smoothstep(.80,.97,k)*.13;
    if(uShape==1){float sh=smoothstep(.10,.9,k)*sat(up);r+=sh*.22;}
    c=mix(c,r,smoothstep(.7,-.7,d)*uGlass);
  }
  c+=(hash(gl_FragCoord.xy+fract(uT))-.5)/200.;
  O=vec4(c,1);
}`;
let U={},ready=false,VB=null;
/* every scene has its own small program: the same picture as one big program, with none of the other scenes to carry */
const PG={},keyOf=g=>{const m=g.mix>0,k=g.glass>0;return[g.A,m?g.A2:0,k?g.B:0,k?g.shape:0,+m,+k].join()};
const KEYS=['0,0,1,0,0,1','1,0,0,0,0,0','1,0,11,1,0,1','1,0,8,0,0,1','2,0,8,0,0,1','3,0,9,0,0,1','2,0,0,0,0,0','3,4,9,0,1,1','4,0,4,0,0,1','4,0,5,0,0,1','5,0,0,0,0,0','5,12,13,1,1,1','12,0,13,1,0,1','12,0,1,3,0,1','7,0,1,3,0,1','7,0,7,2,0,1'];
function compile(key){const sh=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,x);gl.compileShader(o);return o},[a,a2,b,s,m,g]=key.split(',');
 const p=gl.createProgram(),f=sh(gl.FRAGMENT_SHADER,FS.replace(/\/\*PICK\*\/[^]*?\/\*END\*\//,`const int uA=${a},uA2=${a2},uB=${b},uShape=${s};\n#define MIXED ${m==1}\n#define GLASS ${g==1}\n#define FIELD ${b==9&&!!FL}\n`));
 gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,f);gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);return{p,f}}
function linked(o){if(!gl.getProgramParameter(o.p,gl.LINK_STATUS)){console.error(gl.getShaderInfoLog(o.f));return null}
 gl.useProgram(o.p);const u={},n=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS);
 for(let i=0;i<n;i++){const a=gl.getActiveUniform(o.p,i),k=a.name.replace('[0]','');u[k]=gl.getUniformLocation(o.p,a.name)}
 if(!VB){VB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,VB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)}
 ['tRaw','tClean','tCut','tBig','tNum','tPane','tArr','tFig','tStone','tSilk','tField','tHue'].forEach((k,i)=>u[k]&&gl.uniform1i(u[k],i));return{p:o.p,u}}
let SF=null;const soft=[];
function softInit(){const sh=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,x);gl.compileShader(o);return o},p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,SOFT));gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);
 SF={p,fb:gl.createFramebuffer()}}
function softDraw(kind,t){const w=Math.max(2,cv.width>>2),h=Math.max(2,cv.height>>2),o=soft[kind]||(soft[kind]={t:gl.createTexture()});gl.activeTexture(gl.TEXTURE8+kind);gl.bindTexture(gl.TEXTURE_2D,o.t);
 if(o.w!==w||o.h!==h){o.w=w;o.h=h;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB10_A2,w,h,0,gl.RGBA,gl.UNSIGNED_INT_2_10_10_10_REV,null);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)}
 if(!SF.r){SF.r=gl.getUniformLocation(SF.p,'uR');SF.z=gl.getUniformLocation(SF.p,'uZ');SF.tm=gl.getUniformLocation(SF.p,'uT');SF.k=gl.getUniformLocation(SF.p,'uKind')}
 gl.useProgram(SF.p);gl.bindFramebuffer(gl.FRAMEBUFFER,SF.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,o.t,0);gl.viewport(0,0,w,h);
 gl.uniform2f(SF.r,W,cv.height/D);gl.uniform2f(SF.z,w,h);gl.uniform1f(SF.tm,t);gl.uniform1i(SF.k,kind);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height)}
let FL=null;
function fieldInit(){if(!gl.getExtension('EXT_color_buffer_half_float')&&!gl.getExtension('EXT_color_buffer_float'))return;
 const sh=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,x);gl.compileShader(o);return o},p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FIELD));gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);
 const f={p,fb:gl.createFramebuffer(),t:[gl.createTexture(),gl.createTexture()]};fieldSize(f,8,8);gl.bindFramebuffer(gl.FRAMEBUFFER,f.fb);
 f.t.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0));gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE)FL=f;gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
function fieldSize(f,w,h){f.w=w;f.h=h;f.t.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE10+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)})}
function fieldDraw(g){const f=FL,w=Math.max(2,cv.width>>2),h=Math.max(2,cv.height>>2);if(f.w!==w||f.h!==h)fieldSize(f,w,h);
 if(!f.u){f.u={};for(const k of ['uR','uZ','uN','uP','uPC','uK'])f.u[k]=gl.getUniformLocation(f.p,k)}
 gl.useProgram(f.p);gl.bindFramebuffer(gl.FRAMEBUFFER,f.fb);gl.viewport(0,0,w,h);gl.uniform2f(f.u.uR,W,cv.height/D);gl.uniform2f(f.u.uZ,w,h);gl.uniform1i(f.u.uN,g.N);gl.uniform4fv(f.u.uP,PP);gl.uniform3fv(f.u.uPC,PC);gl.uniform1f(f.u.uK,g.K);
 gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height)}
const tex={};
function upload(name,unit,src,wrap){const t=tex[name]||(tex[name]=gl.createTexture());gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
 gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 const w=wrap?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);}

/* ---------- pictures and words painted into textures ---------- */
const ORDER=['mug','tee','watch','perfume', 'sunglasses','chair','headphones','speaker', 'vase','lipstick','tee','mug'];
const LAYER=['chair','headphones','lipstick','mug','perfume','speaker','sunglasses','tee','vase','watch'];
const P={mug:['Stoneware mug, teal',0,'mug grn/blue ceramc','cap: 350? 330?','IMG_0443.jpg'],
 tee:['Bucket hat, white',1,'hat bukt wht cttn','size: OS / free','DSC0091 copy.jpg'],
 watch:['Slim watch, tan strap',0,'wrist wach brn lthr','dial: grn?? teal','IMG_7710(2).jpg'],
 chair:['Lounge chair, fern',0,'chair 1seat GRN','dims: see pdf','photo_final_2.jpg'],
 perfume:['Amber eau de parfum',0,'perfum 50ML amber','conc: edp / EDT ?','IMG_1120.jpg'],
 headphones:['On-ear headphones',1,'hdphn wht w/less','col: WHT/off-wht','IMG_2291(1).jpg'],
 speaker:['Portable speaker, lime',0,'BT spkr grn round','batt: ???','WhatsApp Img 3.jpg'],
 sunglasses:['Round sunglasses',1,'sunglas red frm','lens: drk / UV4OO','IMG_8812.jpg'],
 vase:['Stoneware jug, bone',0,'jug/vase offwht','ht: 28 / 11in','scan0007.jpg'],
 lipstick:['Satin lipstick, scarlet',0,'lipstk RED satn','shade no: missing','IMG_5567.jpg']};
const FONT="'Mona Sans',system-ui,sans-serif",MONO="'Spline Sans Mono',ui-monospace,monospace";
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const idle=()=>new Promise(r=>setTimeout(r));/* let the loader breathe between pieces of work */
let IM={};
const wide=(x,s='semi-expanded')=>{if('fontStretch'in x)x.fontStretch=s};
function tick(x,cx,cy,r,bg,fg){x.fillStyle=bg;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.strokeStyle=fg;x.lineWidth=r*.19;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(cx-r*.42,cy+r*.04);x.lineTo(cx-r*.11,cy+r*.34);x.lineTo(cx+r*.43,cy-r*.30);x.stroke()}
async function paintWall(clean,cw){const ch=cw*1.25,c=canvas(Math.round(cw*4),Math.round(ch*3)),x=c.getContext('2d'),k=cw/320;
 x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
 for(const [i,n] of ORDER.entries()){if(i%3===2)await idle();const X=(i%4)*cw,Y=Math.floor(i/4)*ch,p=P[n],im=IM[n];x.save();x.beginPath();x.rect(X,Y,cw,ch);x.clip();x.translate(X,Y);x.scale(k,k);
  if(clean){x.drawImage(im[0],0,0,320.5,400.5);const f=p[1]?'#fff':'#1c1411';x.fillStyle=f;let s=25;wide(x);x.letterSpacing='-0.5px';do{x.font=`560 ${s}px ${FONT}`;s-=.5}while(x.measureText(p[0]).width>240);x.fillText(p[0],20,375);tick(x,288,367,13,f,p[1]?'#1c1411':'#fff')}
  else{const h=(i*37)%11,rot=[-.07,.05,-.03,.09,.04,-.06,.08,-.05,.03,-.08,.06,-.04][i];
   x.save();x.translate(156+h,150+(h%5)*4);x.rotate(rot);
   if(i===9||i===2){x.strokeStyle='#9c8f80';x.lineWidth=1.5;x.setLineDash([6,6]);x.strokeRect(-98,-118,196,236);x.setLineDash([]);x.fillStyle='#7d7062';x.font=`19px ${MONO}`;x.fillText('no image',-46,6)}
   else{x.fillStyle='#fff';x.shadowColor='#3b261a55';x.shadowBlur=16*k;x.shadowOffsetY=6*k;x.fillRect(-100,-124,200,248);x.shadowColor='transparent';x.drawImage(im[1],-100,-124,200,248)}x.restore();
   x.fillStyle='#4a3c32';x.font=`20px ${MONO}`;x.letterSpacing='-1.2px';x.save();x.translate(24+h,316);x.rotate(rot*.25);x.fillText(p[2],0,0);x.fillStyle='#76685b';x.fillText(p[3],h%3*7,27);x.fillText(p[4],-4+h,54);x.restore()}
  x.restore()}return c}
function paintNum(){const c=canvas(2048,460),x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,2048,460);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
 let s=460;x.letterSpacing='-14px';wide(x,'normal');do{s-=6;x.font=`700 ${s}px ${FONT}`}while(x.measureText('200,000+').width>1990);x.fillText('200,000+',1024,235);return c}

/* one picture of the work for each service, 1000 x 900 */
const VW=1000,VH=900;
function pane(i,size){const c=canvas(size,Math.round(size*.9)),x=c.getContext('2d');x.scale(size/VW,size/VW);
 const ink='#1c1411';
 const T=(s,X,Y,z,o={})=>{x.fillStyle=o.c||ink;x.font=`${o.w||440} ${z}px ${o.m?MONO:FONT}`;wide(x,o.m?'normal':'semi-expanded');x.letterSpacing=(o.m?-.05:-.032)*z+'px';x.textAlign=o.a||'left';x.textBaseline='alphabetic';
  if(!o.max){x.fillText(s,X,Y);return Y}let l='',y=Y;for(const w of s.split(' ')){if(l&&x.measureText(l+' '+w).width>o.max){x.fillText(l,X,y);l=w;y+=z*(o.lh||1.12)}else l=l?l+' '+w:w}x.fillText(l,X,y);return y};
 const fill=(g,a,b)=>{const q=x.createLinearGradient(0,0,VW*.5,VH);q.addColorStop(0,a);q.addColorStop(1,b);x.fillStyle=q;x.fillRect(0,0,VW,VH)};
 const R=(X,Y,w,h,r,f)=>{x.beginPath();x.roundRect(X,Y,w,h,r);if(f){x.fillStyle=f;x.fill()}};
 const pic=(n,X,Y,w,h,r=0,ox=.5,oy=.5,raw=0)=>{const im=IM[n][raw],k=Math.max(w/im.width,h/im.height),sw=w/k,sh=h/k;x.save();R(X,Y,w,h,r);x.clip();x.drawImage(im,(im.width-sw)*ox,(im.height-sh)*oy,sw,sh,X,Y,w,h);x.restore()};
 if(i===0){[['vase','Stoneware jug'],['lipstick','Satin lipstick'],['mug','Teal mug'],['tee','Bucket hat'],['perfume','Eau de parfum'],['watch','Slim watch']].forEach(([n,t],k)=>{const w=VW/3,h=VH/2,X=k%3*w,Y=(k>2)*h,f=n==='tee'?'#fff':ink;pic(n,X,Y,w+1,h+1);const v=k>2?22:0;T(t,X+30,Y+h-34-v,31,{c:f,w:500});tick(x,X+w-48,Y+h-45-v,17,f,f===ink?'#fff':ink)})}
 if(i===1){fill(0,'#f7f0e6','#e6d9c8');pic('vase',610,0,390,900,0,.5,.5);
  x.fillStyle='#8b7a6a';const y=T('jug/vase offwht. ht: 28 / 11in. gud qlty!!',64,130,34,{m:1,c:'#8b7a6a',max:470,lh:1.35});x.fillStyle='#d6382c';x.fillRect(58,117,476,4);if(y>140)x.fillRect(58,163,410,4);if(y>180)x.fillRect(58,209,250,4);
  T('A stoneware jug in soft bone, with an easy, open pour.',64,360,74,{max:530,lh:1.08});T('Made for the table, not the shelf.',64,826,34,{max:520,w:480,c:'#5d4c3f'})}
 if(i===2){fill(0,'#37b8a6','#17907f');x.strokeStyle='#ffffff88';x.lineWidth=4;x.beginPath();x.moveTo(132,200);x.lineTo(132,700);x.stroke();
  [['Seller account set up',200],['Product data uploaded',450],['Platform policies checked',700]].forEach(([t,y])=>{tick(x,132,y,46,'#fff','#17907f');T(t,222,y+20,60,{c:'#fff',max:760})})}
 if(i===3){fill(0,'#cdea86','#9ccb3a');pic('mug',640,0,360,420,0,.5,.62);
  R(64,84,500,190,44,'#ffffffd9');T('Customer',104,140,28,{c:'#5a6b2c',w:520});T('Does it come with a lid?',104,212,44,{max:430,lh:1.05});
  R(300,330,636,250,44,ink);T('eGlance, for the brand',344,388,28,{c:'#cdea86',w:520});T('Not this one, but the large size does. Here is the link.',344,456,46,{c:'#fff',max:560,lh:1.12});
  x.fillStyle='#1c141133';x.fillRect(64,660,872,2);T('Weekend promotion',64,752,60);T('Set up and scheduled. Friday to Sunday.',64,816,34,{w:480})}
 if(i===4){fill(0,'#1f5a37','#0f3a25');T('Orders per week',64,116,34,{c:'#cfe6c9',w:480});const v=[.30,.36,.34,.45,.52,.40,.44,.58,.66,.72,.80,.90],px=k=>64+k*79,py=k=>700-v[k]*500;
  const path=()=>{x.beginPath();x.moveTo(px(0),py(0));for(let k=1;k<12;k++){const a=(px(k-1)+px(k))/2;x.bezierCurveTo(a,py(k-1),a,py(k),px(k),py(k))}};
  path();x.lineTo(px(11),700);x.lineTo(px(0),700);x.closePath();const q=x.createLinearGradient(0,240,0,700);q.addColorStop(0,'#c9ee6ab0');q.addColorStop(1,'#c9ee6a00');x.fillStyle=q;x.fill();path();x.strokeStyle='#d9f58a';x.lineWidth=9;x.lineCap='round';x.stroke();
  x.fillStyle='#ffffff55';x.fillRect(64,700,872,2);x.fillStyle='#fff';x.beginPath();x.arc(px(5),py(5),15,0,7);x.fill();T('Week 6: a best seller ran out.',64,790,46,{c:'#fff'});T('Our advice: restock it before the sale.',64,846,38,{c:'#d9f58a'})}
 if(i===5){fill(0,'#ffc24a','#f39a1c');pic('headphones',64,64,420,560,28);T('Made for long days.',96,120,42,{c:'#fff',max:340});R(96,540,190,54,27,'#fff');T('Shop now',124,578,29,{w:560});
  [['Marketplace',.54],['Google',.26],['Meta',.20]].forEach(([t,v],k)=>{const y=84+k*190;T(t,540,y+20,34,{w:480});R(540,y+44,396*v/.54,84,18,ink);T(Math.round(v*100)+'%',564,y+103,46,{c:'#fff'})});
  T('This week, more budget goes to the marketplace ads.',64,742,56,{max:850,lh:1.1})}
 if(i===6){fill(0,'#2bb3a2','#128173');R(54,64,892,836,30,'#fff');x.save();R(54,64,892,836,30);x.clip();x.fillStyle='#f1ebe3';x.fillRect(54,64,892,64);['#d9cfc2','#d9cfc2','#d9cfc2'].forEach((f,k)=>{x.fillStyle=f;x.beginPath();x.arc(96+k*34,96,10,0,7);x.fill()});R(300,80,400,32,16,'#fff');T('yourstore.com',500,104,22,{a:'center',c:'#7a6b5e'});
  pic('speaker',54,128,892,452,0,.5,.45);T('Take it outside.',100,320,82,{max:380,lh:1});R(100,470,190,60,30,ink);T('See it',160,510,30,{c:'#fff',w:520});
  ['chair','mug','sunglasses','watch'].forEach((n,k)=>pic(n,54+k*223,592,212,320));x.restore()}
 if(i===7){fill(0,'#ff9a72','#ef5a45');T('December',64,122,58,{c:'#fff'});const on={1:'lipstick',4:'watch',8:'perfume',10:'tee',13:'vase',16:'headphones',18:'chair',22:'mug',25:'speaker'};
  for(let k=0;k<28;k++){const X=64+k%7*126,Y=168+Math.floor(k/7)*134;R(X,Y,114,122,16,'#ffffff2e');if(on[k])pic(on[k],X,Y,114,122,16);else T(String(k+1),X+16,Y+38,25,{c:'#fff',w:480})}
  R(64,740,872,104,52,'#fff');tick(x,116,792,26,'#ef5a45','#fff');T('Nine posts planned, made and scheduled',164,806,38,{w:480})}
 return c}

/* the four client figures as distance fields, so glass can take their shape */
const FIG=['47','2,500','3','8'],FW=640,FH=320;
function edt(g,w,h){const n=Math.max(w,h),f=new Float64Array(n),v=new Uint16Array(n),z=new Float64Array(n+1);
 const one=(o,st,len)=>{v[0]=0;z[0]=-1e20;z[1]=1e20;f[0]=g[o];for(let q=1,k=0,s=0;q<len;q++){f[q]=g[o+q*st];const q2=q*q;do{const r=v[k];s=(f[q]-f[r]+q2-r*r)/(q-r)/2}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=1e20}
  for(let q=0,k=0;q<len;q++){while(z[k+1]<q)k++;const r=v[k],d=q-r;g[o+q*st]=f[r]+d*d}};
 for(let x=0;x<w;x++)one(x,w,h);for(let y=0;y<h;y++)one(y*w,1,w)}
function figure(s){const c=canvas(FW,FH),x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,FW,FH);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='alphabetic';let z=372;x.letterSpacing='-3px';wide(x,s.length>3?'normal':'expanded');do{z-=4;x.font=`680 ${z}px ${FONT}`}while(x.measureText(s).width>FW-56);
 const m=x.measureText(s);x.fillText(s,FW/2,FH/2+(m.actualBoundingBoxAscent-(s.length>3?0:m.actualBoundingBoxDescent))/2);
 return x.getImageData(0,0,FW,FH).data}
function field(d,FW,FH){const n=FW*FH,o=new Float64Array(n),i=new Float64Array(n),r=new Float32Array(n);
 for(let k=0;k<n;k++){const a=d[k*4]/255;if(a>=1){o[k]=0;i[k]=1e20}else if(a<=0){o[k]=1e20;i[k]=0}else{const e=.5-a;o[k]=e>0?e*e:0;i[k]=e<0?e*e:0}}
 edt(o,FW,FH);edt(i,FW,FH);for(let k=0;k<n;k++)r[k]=(Math.sqrt(o[k])-Math.sqrt(i[k]))/FW;for(let q=0;q<3;q++)for(let y=1;y<FH-1;y++)for(let x=1,k=y*FW+1;x<FW-1;x++,k++)r[k]=r[k]*.4+(r[k-1]+r[k+1]+r[k-FW]+r[k+FW])*.15;return r}
const fields=list=>new Promise(done=>{const here=()=>done(list.map(d=>field(d,FW,FH)));
 try{const w=new Worker(URL.createObjectURL(new Blob([edt+';'+field+`;onmessage=e=>{const r=e.data.map(d=>field(d,${FW},${FH}));postMessage(r,r.map(a=>a.buffer))}`],{type:'text/javascript'})));
  w.onmessage=e=>{done(e.data);w.terminate()};w.onerror=e=>{e.preventDefault();here()};w.postMessage(list)}catch(e){here()}});

/* ---------- layout ---------- */
let W=0,H=0,D=1,cap=1,portrait=false,low=false,SL={},secs=[],cw=300;
const S={},root=document.documentElement;
function size(){D=Math.min(devicePixelRatio||1,cap,Math.sqrt((touch||W<700?8e5:13e5)/(W*H)))*(S.q||1);const w=Math.round(W*D),h=Math.round(H*D);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;if(gl)gl.viewport(0,0,w,h)}}
function layout(first){const w=root.clientWidth,h=cv.clientHeight||innerHeight,vh=$('.stage').clientHeight;
 if(!first&&w===W&&Math.abs(h-H)<2&&S.vh===vh)return measure();
 W=w;H=h;S.vh=vh;Ls.init=false;Ls.vx=Ls.vy=0;portrait=W<=820&&H>W;low=vh<=480;
 cap=1.6;size();
 cw=clamp(W*.165,portrait?148:low?120:170,270);
 const g=SL.x=clamp(W*.044,18,72);
 S.rowN=null;rows.forEach((o,i)=>{o.s.style.minHeight='';let m=0;for(const l of LS)for(const t of l[i]){o.s.className=t===l[i][0]?'raw':'';o.s.textContent=t;m=Math.max(m,o.s.offsetHeight)}o.s.style.minHeight=m+'px';o.t=-1});
 S.st=$('.sheet').offsetTop;S.et=$('.end').offsetTop;{const m=$('.mhead');S.mb=m.offsetTop+m.offsetHeight}
 /* services: list and glass pane */
 const h2=$('#services h2'),ht=h2.offsetTop+h2.offsetHeight,dd=$('#svcd');let top;
 if(portrait){const dh=vh<700?66:78,lh=clamp(vh*.055,36,52);SL.rh=lh;SL.fs=clamp(W*.041,14,24);
  const bot=vh-(vh<700?26:32)-dh;top=bot-lh*4-6;const ph=Math.min((W-g*2)*.9,top-ht-26),pw=ph/.9;
  SL.p=[W/2,ht+12+ph/2,pw/2,ph/2];{const l=Math.min(60,(bot-ht-ph-44)/4);if(l>SL.rh){SL.rh=l;top=ht+ph+34}}dd.style.cssText=`top:${bot}px;left:${g}px;width:${W-g*2}px`}
 else{top=low?ht+12:Math.max(ht+vh*.035,vh*.215);const room=vh-top-(low?8:vh*.075);SL.rh=Math.min(room/8,96);SL.fs=Math.min(SL.rh*.66,W*.043);
  const pt=low?58:clamp(vh*.135,84,130),dh=low?98:clamp(vh*.15,96,130),ph=Math.min(vh-pt-dh-(low?6:vh*.03),W*.40*.9),pw=ph/.9,cx=W-g-pw/2;
  const py=pt+(low?0:Math.max(0,(vh-pt-dh-ph)*.35))+ph/2;SL.p=[cx,py,pw/2,ph/2];dd.style.cssText=`top:${py+ph/2+(low?10:30)}px;left:${cx-pw/2+(low?0:4)}px;width:${pw}px`}
 svc.style.top=top+'px';svc.style.setProperty('--rh',SL.rh+'px');svc.style.setProperty('--fs',SL.fs+'px');
 /* clients: the big figures sit between the heading and the words */
 const at=vh-Math.max(...arts.map(a=>a.offsetHeight))-(parseFloat(getComputedStyle(arts[0]).bottom)||30),ct=ht+(low?0:6),fh=Math.min(at-ct-(low?4:18),W*(portrait?.98:.80)/2);
 S.fig=[W/2,ct+(at-ct)/2,fh,fh/2];S.fz=clamp((at-ct-18)/fh,1,1.48);
 S.tO=el.tO.offsetWidth;S.tR=el.tR.offsetWidth;S.rib=ribs.map(l=>{if(!l.lastChild.textContent)l.lastChild.textContent='33%';return l.offsetHeight});{const b=wk.getBoundingClientRect();S.wk={left:b.left,top:b.top,width:b.width,height:b.height}}
 measure()}
function measure(){secs=$$('.ch').map(e=>{const r=e.getBoundingClientRect();return{id:e.id,top:r.top+scrollY,h:e.offsetHeight-S.vh}})}

/* ---------- state ---------- */
let sy=scrollY,T=0,last=0;const M={x:-999,y:-999,on:false,t:-9},Ls={x:0,y:0,vx:0,vy:0,init:false},m2={x:-999,y:-999};
const point=(x,y)=>{M.x=x;M.y=y;M.on=true;M.t=T};
for(const n of ['pointermove','pointerdown'])addEventListener(n,e=>{if(touch&&e.pointerType==='mouse')return;point(e.clientX,e.clientY)},{passive:true});
addEventListener('touchmove',e=>point(e.touches[0].clientX,e.touches[0].clientY),{passive:true});
root.addEventListener('pointerleave',()=>M.on=false);
const pr=i=>clamp((sy-secs[i].top)/secs[i].h),into=i=>i>7?0:clamp((sy-secs[i].top+S.vh)/S.vh);
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const DROPC=['#ec6421','#c9b8a4','#7a1f3d','#fa9423','#d5302a','#8fc7a6','#f5c33b','#2f7d4b','#f0958a','#1f2f3f','#2c62c9','#85c92b'].map(hex);
const DROPF=DROPC.flat(),TEAL=hex('#37b0a1');
const LOGO=[[-60,-65.5,-39,-44.5,'#F5891F'],[60,65.5,39,44.5,'#339A46'],[-60,-65.5,-60,65.5,'#FA9423'],[60,65.5,60,-65.5,'#85DD1B'],[59.5,-87.5,-23.5,-4.5,'#24AB9A'],[-59.5,87.5,23.5,4.5,'#D82226']];
LOGO.forEach(l=>l.push(hex(l[4])));
const arts=$$('#cl article'),stages=$$('.stage');
const el={intro:$('.intro'),tI:$('#tagIn'),tO:$('#tagOut'),ov:$('#heroOver'),hn:$('#heroNote'),sheet:$('.sheet'),crop:$('#crop'),tR:$('#tagRaw'),tF:$('#tagFin'),mh:$('.mhead'),ah:$('.ahead'),rib:$('#rib'),week:$('.week'),a:$('#scaleA'),b:$('#scaleB'),bar:$('#bar'),d:$('#svcd'),sn:$('#svcn'),end:$('.end'),ft:$('footer'),sh:$('#services h2'),ch:$('#clients h2')};
/* only touch the page when a value really changed */
const op=(e,o)=>{o=Math.round(o*1000)/1000;if(e._o===o)return;e._o=o;e.style.opacity=o;const h=o<.5;if(e._h!==h){e._h=h;e.style.pointerEvents=h?'none':''}};
const put=(e,x,y,o)=>{if(o!=null)op(e,o);if(o===0)return;const v=`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;if(e._t!==v){e._t=v;e.style.transform=v}};
const show=(e,o,y=0)=>{op(e,o);if(o<=0)return;y=Math.round(y*100)/100;if(e._y!==y){e._y=y;e.style.translate=`0 ${y}px`}};
const txt=(e,t)=>{if(e._x!==t){e._x=t;e.textContent=t}};
const u1=(k,a)=>gl.uniform1f(U[k],a),u2=(k,a,b)=>gl.uniform2f(U[k],a,b),u3=(k,...a)=>gl.uniform3f(U[k],...a),u4=(k,a,b,c,d)=>gl.uniform4f(U[k],a,b,c,d),ui=(k,a)=>gl.uniform1i(U[k],a);
const PP=new Float32Array(48),PC=new Float32Array(36);
const spring=(tx,ty,k,c,dt)=>{const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;for(let i=0;i<n;i++){Ls.vx+=((tx-Ls.x)*k-Ls.vx*c)*h;Ls.vy+=((ty-Ls.y)*k-Ls.vy*c)*h;Ls.x+=Ls.vx*h;Ls.y+=Ls.vy*h}};

/* the words of each chapter: q is how far it has arrived, p how far through it we are, o how far the next has arrived */
let plain=false;/* no WebGL: the words stand alone */
const listStep=p=>{const x=p*3,k=Math.min(2,Math.floor(x)),f=x-k;return{k,f,t:k<2?ss(.84,1,f):0}};
const TX=[
 (q,p,o)=>{const e=ss(.45,1.15,S.in),f=(1-ss(.10,.19,p))*e,a=ss(.47,.54,p)*(1-ss(.72,.80,p));show(el.intro,f,-p*S.vh*.35+(1-e)*26);show(el.ov,a,(1-a)*26*(p<.6?1:-1));show(el.hn,f)},
 (q,p,o)=>{const a=ss(.16,.36,q);show(el.sheet,a*(1-ss(.08,.27,o)),(1-a)*50);const s=listStep(p),n=s.k+(s.t>.55?1:0);setRows(n);
  rows.forEach((r,i)=>{const t=still||plain?1:n===s.k?clamp((s.f-(s.k?.03:0)-i*.045)/.08):0;decode(r,Math.abs(t-r.flip))})},
 (q,p,o)=>show(el.mh,ss(.36,.54,q)*(1-ss(0,.28,o)),(1-ss(.36,.54,q))*30),
 (q,p,o)=>{const a=ss(.60,.88,q),f=1-ss(.88,.97,p);show(el.ah,a*f,(1-a)*30);show(el.week,a*(1-ss(.84,.90,p)))},
 (q,p,o)=>{show(el.a,ss(.42,.60,q)*(1-ss(.40,.48,p)));show(el.b,ss(.62,.72,p)*(1-ss(.0,.22,o)),(1-ss(.62,.72,p))*20)},
 (q,p,o)=>{const a=ss(.58,.88,q),z=a*(1-ss(0,.25,o));show(el.sh,ss(.78,.98,q)*(1-ss(0,.25,o)));show(svc,z,(1-a)*30);show(el.d,z);show(el.sn,z*.8);
  const n=svHover>=0?svHover:clamp(Math.floor((p-.02)/.96*8),0,7);if(n!==svAct){svAct=n;el.d.textContent=SV[n][1];$$('button',svc).forEach((b,i)=>b.toggleAttribute('aria-current',i===n))}},
 (q,p,o)=>{const z=1-ss(0,.25,o);show(el.ch,ss(.26,.45,q)*z);arts.forEach((a,i)=>{const x=p*4-i;const v=(i?ss(-.02,.06,x):ss(.36,.56,q))*(i<3?1-ss(.90,.97,x):z);show(a,v,i?(1-v)*(x<.5?22:-22):(x>.5?(1-v)*-22:0))})},
 (q,p,o)=>{const a=still?q:ss(.33,.58,q);show(el.end,a,(1-a)*30);show(el.ft,a)}];

function frame(dt){
 const vh=S.vh,diag=Math.hypot(W,H);let cur=0;while(cur<7&&sy>=secs[cur+1].top)cur++;
 const p=pr(cur),q=into(cur+1);
 const on=cur*2+(q>0);if(live&&S.on!==on){S.on=on;stages.forEach((s,i)=>s.classList.toggle('off',!(i===cur||i===cur+1&&q>0)))}
 TX[cur](1,p,q);if(q>0&&cur<7)TX[cur+1](q,0,0);
 let g={A:12,B:1,A2:12,mix:0,shape:0,N:0,K:0,bev:60,glass:0,tint:0,grow:0,split:0,sun:0,rad:30,soft:0};
 const W4=[W*.5,vh*.5,1,cw],mask=[0,1,0];let C=[W*.5,vh*.5,vh],tile=[100,0],I=[0,0,0],F=[0,0,0],RW=[0,0,100,0],B=[0,0,1,1],light=false,chip=0;
 /* where the product sits in the listing chapter */
 const ph=S.st-58,pc=portrait?{x:W*.5,y:58+ph*.5,h:Math.min(ph*1.24,W*1.16)}:{x:W*.765,y:vh*.52,h:Math.min(vh*1.0,W*.56)};
 const drop=(i,x,y,r,s=1)=>PP.set([x,y,r,s],i*4);
 const eY=m=>vh*(1.16-1.32*m);
 let crop=0,lensOn=0;

 if(cur===0){ /* 1. the wall and the glass */
  const grow=ease(clamp((p-.12)/.36)),z0=secs[0].top+.78*secs[0].h,zoom=ease(clamp((sy-z0)/(secs[1].top-z0)*1.06));
  const hx=portrait?W*.54:low?W*.785:W*.745,hy=portrait?vh*.755:vh*.53,R0=portrait?Math.min(W*.42,vh*.205):Math.min(vh*.375,W*.222);
  const drift=still?0:1-grow;let tx=hx+Math.sin(T*.5)*W*.010*drift,ty=hy+Math.cos(T*.43)*vh*.014*drift;
  if(M.on&&p<.12&&(!touch||T-M.t<2.2)&&!still){const lo=portrait?R0*.6:W*.5+R0*.35;tx=clamp(M.x,lo,W-R0*.35);ty=portrait?clamp(M.y,vh*.6,vh-R0*.3):clamp(M.y,R0*.4,vh-R0*.3);if(!portrait&&M.x<W*(low?.55:.46)){tx=hx;ty=hy}}
  if(!Ls.init){Ls.x=tx;Ls.y=ty;Ls.init=true}spring(tx,ty,90,17,dt);
  const o0=S.from,oa=o0?ease(clamp((S.in-.22)/1.05)):1,lx=o0?mix(o0.x,Ls.x,oa):Ls.x,ly=o0?mix(o0.y,Ls.y,oa):Ls.y;
  let R=mix(R0,diag*.62+Math.hypot(Ls.x-W/2,Ls.y-vh/2)+90,grow);if(oa<1)R=mix(o0.r,R,oa);else S.from=null;
  g.A=0;g.B=1;g.N=1;g.glass=grow<1?1:0;g.bev=mix(oa<1?R*.62:R0*.62,150,grow);drop(0,lx,ly,R);if(grow>=1){g.A=1;g.N=0}
  const z1=pc.h/(cw*1.25);W4[0]=mix(hx,pc.x,zoom);W4[1]=mix(hy,pc.y,zoom);W4[2]=Math.exp(mix(0,Math.log(z1),zoom));
  if(portrait)mask.splice(0,3,vh*.50,vh*.62,1);else mask.splice(0,3,W*.40,W*.60,0);
  const ov=ss(.45,.53,p)*(1-ss(.73,.81,p));g.grow=zoom>.45?(zoom-.45)/.55*(W/(cw*z1)+1.2):0;
  if(grow>=1&&ov>.01){g.shape=1;g.B=11;g.glass=1;const bw=portrait?W*.455:Math.min(W*.42,vh*.95),bh=portrait?vh*.125:vh*.215;B=[W/2,vh/2,bw*mix(.3,1,ov),bh*mix(.02,1,ov)];g.rad=Math.min(B[3],vh*.09);g.bev=Math.max(4,Math.min(34,B[3]*.5));g.glass=ss(0,.2,ov)}
  const tg=(1-ss(.03,.09,p))*ss(1.05,1.45,S.in),a=portrait?-.95:-.86;put(el.tO,clamp(Ls.x+Math.cos(a)*R*(portrait?.55:.80),8,W-S.tO-12),Ls.y+Math.sin(a)*R-20,tg);
  if(portrait)put(el.tI,SL.x,vh-86,tg);else put(el.tI,W*.468,vh*.885,tg);
  chip=p>.2&&q<.7?1:0;
  if(q>0){crop=ss(.75,1,q);lensOn=ss(.80,1,q)}}
 else if(cur===1){ /* 2. three listings being built */
  const s=listStep(p);g.A=2;C=[pc.x,pc.y,pc.h];I=[s.k,Math.min(2,s.k+1),s.t];crop=Math.min(1-ss(0,.12,q),s.t>.55?ss(.86,1,s.t):1-ss(0,.2,s.t));lensOn=(1-ss(0,.10,q))*(s.t>.5?ss(.72,1,s.t):1-ss(0,.35,s.t));
  if(q>0){ /* the finished listing gathers into one drop of glass */
   const k=mkBox(),sh=ease(clamp(q/.58)),x=mix(pc.x,k.cx,sh),y=mix(pc.y,k.cy,sh);g.A=3;g.B=9;g.N=1;g.glass=1;C=[x,y,mix(pc.h,k.R1*2.1,sh)];drop(0,x,y,mix(diag*.80,k.R1,sh));PC.set(TEAL,0);g.bev=mix(150,k.R1*.62,sh);light=q>.27;I=[2,2,0]}}
 else if(cur===2){ /* 3. one drop becomes twelve */
  const k=mkBox(),sp=clamp((p-.10)/.44),t=ease(sp),m=q;g.A=3;g.B=9;g.N=12;g.glass=1;C=[k.cx,k.cy,k.R1*2.1];g.split=ss(.12,.75,sp);g.K=sp>=1?0:mix(k.R1*.7,.01,ss(.3,.95,sp))+Math.sin(sp*Math.PI)*k.rr*.5;g.bev=mix(k.R1*.62,k.rr*.55,t);
  if(sp<=0){g.N=1;drop(0,k.cx,k.cy,k.R1)}
  const m1=mix(k.R1,k.rr,ss(0,.8,sp)),ed=eY(m);
  for(let i=0;i<12;i++){const c=i%k.cols,r=Math.floor(i/k.cols),X=SL.x+k.cwid*(c+.5),Y=k.topY+k.rh*r+k.rr+2,e=ease(clamp(sp*1.25-((i*5)%12)/12*.25));
   const wob=still?0:Math.sin(T*.8+i*1.7)*k.rr*.03*sp,hov=M.on&&!touch?ss(k.rr*1.2,k.rr*.5,Math.hypot(M.x-X,M.y-Y))*ss(.9,1,sp):0,dy=m>0?ss(-k.rr*.2,k.rr*2.6,ed-Y):1;
   if(sp>0)drop(i,mix(k.cx,X,e),mix(k.cy,Y+wob,e),Math.max(.1,m1*(i===0?1:mix(.55,1,ss(0,.6,sp)))*(1+hov*.09)*dy),1+((i*7)%5-2)*.05+hov*.1);
   if(dy<=.01)drop(i,-9e3,-9e3,1);put(mk.children[i],X,Y+k.rr+7,ss(.8,1,sp)*dy)}
  PC.set(DROPF);if(sp<=0)PC.set(TEAL,0);
  if(m>0){g.mix=m;g.A2=4;adsLay(1,0,ss(.55,.9,m),dt)}light=true}
 else if(cur===3){ /* 4. ribbons */
  g.A=4;const z0=secs[3].top+.90*secs[3].h,gr=ease(clamp((sy-z0)/(secs[4].top-vh*.16-z0)));
  const w=adsLay(1+clamp((p-.03)/.74)*7,1,1-ss(.90,1,p),dt);
  const b=S.wk,bx=b.left+32+(b.width-64)*((w-1)/7),by=b.top+b.height/2;
  g.B=gr>0?5:4;g.N=1;g.glass=1;const R=mix(low?20:27,diag*1.12,gr*gr);drop(0,mix(bx,W*.5,gr),mix(by,vh*.5,gr),R);g.bev=mix(20,160,gr);if(gr>=1){g.A=5;g.glass=0;g.N=0}
  tile=[vh*(portrait?.30:.42),0];light=true}
 else if(cur===4){ /* 5. 200,000 tiles */
  g.A=5;const end=Math.sqrt(W*H*1.25/200000),z=clamp((p-.10)/.46),zz=z*z*(3-2*z),t0=vh*(portrait?.30:.42);
  tile=[Math.exp(mix(Math.log(t0),Math.log(end),zz)),ss(.46,.66,p)];light=q<.86;
  if(q>0){g.mix=q;g.A2=12;paneAt(0,g,B,vh*(1-ease(clamp((q-.12)/.80)))*1.1,1);chip=0}}
 else if(cur===5){ /* 6. services: the work itself, in glass */
  paneAt(p,g,B,-ease(clamp(q/.38))*vh*1.05,1);
  if(q>.34){g.shape=3;g.B=1;B.splice(0,4,...S.fig);B[2]*=S.fz;B[3]*=S.fz;g.soft=mix(S.fig[2]*.09,0,ss(.30,.58,q));g.glass=ss(.34,.42,q);figWall(W4,0);g.bev=S.fig[2]*.075}}
 else if(cur===6){ /* 7. clients: their figures cut from glass */
  g.shape=3;g.B=1;g.glass=1;B.splice(0,4,...S.fig);const x=p*4,a=clamp(Math.floor(x-.1),0,2);F=[a,a+1,ss(a+.86,a+1.05,x)];const z=mix(a===1?1:S.fz,a===0?1:S.fz,F[2]);B[2]*=z;B[3]*=z;figWall(W4,p);g.bev=S.fig[2]*.075;
  if(q>0){g.soft=ss(0,.36,q)*S.fig[2]*.09;g.glass=1-ss(.27,.36,q);const s=[g.shape,g.glass,g.bev,g.B];dawnAt(q,0,g,C,dt);if(q<.36)[g.shape,g.glass,g.bev,g.B]=s}}
 else dawnAt(1,p,g,C,dt);

 if(cur<=1&&(crop>0||lensOn>0)||cur===1){ /* the photo that arrived, seen through a smaller lens */
  const cwz=pc.h*.66,chz=pc.h*.74;op(el.crop,crop);put(el.crop,pc.x-cwz/2,pc.y-chz/2);{const k=cwz+'x'+chz;if(S.cr!==k){S.cr=k;el.crop.style.width=cwz+'px';el.crop.style.height=chz+'px'}}
  put(el.tF,pc.x-cwz/2+(portrait?0:14),pc.y-chz/2+(portrait?-6:14),crop);
  const R0=portrait?Math.min(W*.185,pc.h*.21):Math.min(vh*.185,W*.115),R=R0*lensOn;let tx=pc.x+cwz*.5-R0*(portrait?.35:.45)+(still?0:Math.sin(T*.5)*5),ty=pc.y+chz*.5-R0*.55+(still?0:Math.cos(T*.4)*6);if(portrait)ty=Math.min(ty,S.st-R0-44);tx=Math.min(tx,W-R0-14);
  if(cur===1&&M.on&&!still&&(!touch||T-M.t<2)&&(portrait?M.y<S.st:M.x>W*.52)){tx=M.x;ty=M.y}
  if(cur===0||!Ls.init||q>.12){Ls.x=tx;Ls.y=ty;Ls.vx=Ls.vy=0;Ls.init=true}else spring(tx,ty,80,16,dt);
  if(R>2&&!(cur===1&&q>0)&&!(cur===0&&g.glass>0&&g.shape===1)){g.shape=0;g.B=8;g.N=1;g.glass=1;g.bev=R0*.52;drop(0,Ls.x,Ls.y,R);RW=[Ls.x,Ls.y,R0*2.42,I[0]+(I[2]>.5?1:0)]}
  const tw=S.tR;put(el.tR,clamp(Ls.x-tw/2,8,W-tw-10),Math.min(Ls.y+R0+8,portrait?S.st-32:vh-48),cur===1&&q>0?0:lensOn)}

 el.bar.classList.toggle('lt',light);el.bar.classList.toggle('chip',chip===1);
 if(!ready)return;
 const kk=S.key=keyOf(g),pg=PG[kk]||(PG[kk]=linked(compile(kk)));if(!pg)return;U=pg.u;{const t=still?0:T%600,sc=S.sc;if(sc)gl.disable(gl.SCISSOR_TEST);if(U.tStone)softDraw(0,t);if(U.tSilk)softDraw(1,t);if(U.tField)fieldDraw(g);if(sc)gl.enable(gl.SCISSOR_TEST)}gl.useProgram(pg.p);u2('uR',W,cv.height/D);u1('uD',D);u1('uT',still?0:T%600);ui('uA',g.A);ui('uB',g.B);ui('uA2',g.A2);u1('uMix',g.mix);ui('uShape',g.shape);ui('uN',g.N);
 gl.uniform4fv(U.uP,PP);gl.uniform3fv(U.uPC,PC);u1('uK',g.K);u1('uBev',Math.max(4,g.bev));u1('uTint',g.tint);u1('uGlass',g.glass);u1('uRad',g.rad);u1('uSoft',g.soft);
 u4('uBox',...B);if(S.L){gl.uniform4fv(U.uL,S.L);gl.uniform3fv(U.uLC,S.LC);u1('uLR',S.lr)}
 u4('uW',...W4);u2('uWC',1.5,1.875);u4('uMask',...mask,0);u1('uGrow',g.grow);
 u4('uC',...C,0);u3('uI',...I);u3('uF',...F);u3('uV',...PV);u4('uRaw',...RW);u1('uSplit',g.split);u3('uS',...(S.s||[.34,.33,.33]));
 m2.x=mix(m2.x,M.x,1-Math.exp(-dt*11));m2.y=mix(m2.y,M.y,1-Math.exp(-dt*11));u2('uM',M.on&&!touch?m2.x:-9999,M.on?m2.y:vh*.5);
 u4('uTile',...tile,0,0);const nw=Math.min(W*.94,vh*2.1);u4('uNum',W*.5,vh*.47,nw,nw*460/2048);u1('uSun',g.sun);
 gl.drawArrays(gl.TRIANGLES,0,3)}

function mkBox(){const vh=S.vh,cols=portrait?3:6,rws=portrait?4:2,topY=portrait?Math.min(vh*.36,S.mb+vh*.06):vh*.41,botY=portrait?vh*.965:vh*.97,cwid=(W-SL.x*2)/cols,rh=(botY-topY)/rws;
 return{cols,cwid,rh,topY,rr:Math.min(cwid*.40,(rh-30)*.47),cx:W*.5,cy:portrait?vh*.655:vh*.675,R1:portrait?W*.30:vh*.235}}
/* where each ribbon ends, and its label */
function adsLay(w,use,a,dt){const vh=S.vh;if(use&&wkUser!=null){if(Math.abs(scrollY-wkY)>40)wkUser=null;else w=wkUser}
 S.w=S.w==null?w:mix(S.w,w,1-Math.exp(-dt*7));w=S.w;if(wkUser==null){const v=w.toFixed(2);if(S.wv!==v)wk.value=S.wv=v}else S.wv=null;{const n=Math.round(w);if(S.wn!==n){S.wn=n;$('#wkv').textContent=n;wk.setAttribute('aria-valuetext','Week '+n)}}
 const s=share(w);S.s=s;const Hh=vh*(portrait?.30:.36),cy=vh*(portrait?.56:.58);let acc=-.5;const pct=s.map(v=>Math.round(v*100));pct[2]=100-pct[0]-pct[1];
 ribs.forEach((l,i)=>{const mid=acc+s[i]/2;acc+=s[i];put(l,0,cy+(mid+(i-1)*.13)*Hh-S.rib[i]/2,a);txt(l.lastChild,pct[i]+'%')});return w}
const PV=[0,0,1];
function paneAt(p,g,B,dy,a){g.shape=1;g.B=13;g.glass=a;g.rad=low?18:Math.min(38,W*.05);g.bev=low?14:Math.min(30,W*.045);
 if(PV[2]>=1&&PV[1]!==svAct){PV[0]=PV[1];PV[1]=Math.max(0,svAct);PV[2]=0}
 const br=still?0:Math.sin(T*.6)*4;B.splice(0,4,SL.p[0],SL.p[1]+dy+(portrait||low?0:br),SL.p[2],SL.p[3])}
function figWall(W4,p){W4[2]=portrait?.85:1.05;W4[0]=W*.5-(still?0:T*7)-p*W*.5;W4[1]=S.fig[1]-(still?0:T*4)}
function dawnAt(i0,p,g,C,dt){ /* 8. dawn and the mark in glass */
 const vh=S.vh;g.A=7;g.B=7;g.shape=2;g.sun=ss(.12,.95,i0);const b=ss(.28,.92,i0)*.62+ss(0,.4,p)*.38;
 const sc=portrait?Math.min((S.et-70)*.86,W*.8)/208:Math.min(vh*.68,W*.38)/208,cx=portrait?W*.5:W*.755,cy=portrait?62+(S.et-62)*.5:vh*.49;
 C.splice(0,3,cx+(still?0:Math.sin(T*.2)*4),cy+(1-i0)*vh*.5+sc*20,sc*104);g.glass=1;S.lr=10*sc;g.bev=10*sc;g.tint=.62;
 const mx=M.on&&!touch?(M.x-cx)/W:0,my=M.on&&!touch?(M.y-cy)/vh:0;m2.lx=mix(m2.lx||0,mx,1-Math.exp(-dt*4));m2.ly=mix(m2.ly||0,my,1-Math.exp(-dt*4));
 const L=[],LC=[];LOGO.forEach((l,i)=>{const o=[0,3,1,4,2,5][i],t=still?1:ease(clamp(b*1.9-o*.17));const dep=((i%3)-1)*18*sc*.5;const X=v=>cx+v*sc+m2.lx*dep,Y=v=>cy+v*sc+m2.ly*dep+(1-t)*vh*.10*((i%2)?1:-1);
  if(t<=.001)L.push(-1e4,0,0,0);else L.push(X(l[0]),Y(l[1]),X(mix(l[0],l[2],t)),Y(mix(l[1],l[3],t)));LC.push(...l[5])});S.L=L;S.LC=LC}

/* Hold the frame rate. If frames run long, try a slightly softer picture; keep it only if that really
   made frames faster. Some devices are limited to 30 a second by a battery saver, and there it would not. */
let live=false;const setLive=v=>{live=v;document.body.classList.toggle('live',v)};
const Q={a:[],was:0,tries:0,rest:0};
function pace(ms){if(!ready||self.EG_HOLD||document.hidden||ms>250||T<Q.rest)return;Q.a.push(ms);if(Q.a.length<40)return;
 const m=Q.a.sort((a,b)=>a-b)[20];Q.a=[];
 if(Q.was){if(m>Q.was*.88){S.q=Q.q;Q.rest=T+(++Q.tries>1?1e9:25)}Q.was=0}
 else if(m>20.5&&(S.q||1)>.56){Q.was=m;Q.q=S.q||1;S.q=Q.q*.84}
 else return;Q.rest=Math.max(Q.rest,T+.25);size()}
/* add #fps to the address to see the measured speed on any device */
let fps=null;if(location.hash==='#fps'){const b=document.createElement('div');b.style.cssText='position:fixed;left:8px;bottom:8px;z-index:99;background:#000c;color:#fff;font:14px/1.4 monospace;padding:6px 10px;border-radius:8px;pointer-events:none';document.body.append(b);let a=[],n=0,late=0;
 fps=ms=>{if(!ready||ms>400)return;a.push(ms);if(a.length<60)return;a.sort((x,y)=>x-y);const m=a[30];late+=a.filter(x=>x>m*1.6).length;n+=60;b.textContent=`${Math.round(1000/m)} frames/s, late ${(late/n*100).toFixed(1)}%, sharpness ${Math.round((S.q||1)*100)}%`;a=[]}}
function loop(t){t/=1000;const raw=t-last,dt=clamp(raw,.001,.05);last=t;T+=dt;if(S.in<9)S.in+=Math.min(dt,.034);
 /* a wheel moves in steps, so it is eased; a finger is already smooth, so the page stays on it */
 const k=still?1:1-Math.exp(-dt*(touch?38:15));sy=Math.abs(scrollY-sy)<.2?scrollY:mix(sy,scrollY,k);PV[2]=still?1:Math.min(1,PV[2]+dt/.85);
 if(fps)fps(raw*1000);
 pace(raw*1000);frame(dt);requestAnimationFrame(loop)}
S.in=9;setLive(!!gl);layout(true);
addEventListener('resize',()=>{layout();if(S.run)frame(.016)});addEventListener('load',()=>layout());document.fonts&&document.fonts.ready.then(()=>{layout(true);if(S.run)frame(.001)});new ResizeObserver(()=>measure()).observe(document.body);
/* each chapter's best moment, for the menu and for keyboard focus */
const BEST={hero:0,listing:.24,marketplaces:.72,ads:.4,scale:.85,services:.03,clients:.08,contact:.5};
const goTo=(id,b)=>{const s=secs.find(x=>x.id===id);if(s)scrollTo({top:s.top+s.h*BEST[id],behavior:b||(still?'auto':'smooth')})};
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{if(a.dataset.wa!=null)return;e.preventDefault();goTo(a.getAttribute('href').slice(1).replace('top','hero'))}));
document.addEventListener('focusin',e=>{const s=e.target.closest('.ch');if(!live||!s||!e.target.matches(':focus-visible'))return;const i=secs.findIndex(x=>x.id===s.id);if(sy<secs[i].top-2||sy>secs[i].top+secs[i].h+2)goTo(s.id,'auto')});
/* the page itself only starts moving once the loader hands over */
const L=$('#load');for(const n of ['wheel','touchmove'])L.addEventListener(n,e=>e.preventDefault(),{passive:false});
function reveal(){if(S.run)return;S.run=true;sy=scrollY;Ls.init=false;document.body.classList.add('up');
 if(ready&&live&&!still&&sy<S.vh*.3){const b=$('.tr',L).getBoundingClientRect(),r=$('.gls',L).getBoundingClientRect().width/2;S.from={x:b.left,y:b.top,r};S.in=0}
 frame(.016);requestAnimationFrame(t=>{last=t/1000;loop(t);L.classList.add('out')});setTimeout(()=>L.remove(),700)}
/* never leave anyone waiting: on a very slow line the words appear first and the pictures follow */
const late=setTimeout(()=>{if(!ready){document.body.classList.add('late');reveal()}},15000);
const step=(p,ms)=>self.EG_LOAD&&EG_LOAD(p,ms);

async function start(){
 const fail=()=>{plain=true;setLive(false);document.body.classList.add('nogl');layout(true);rows.forEach(o=>decode(o,1));clearTimeout(late);reveal()};
 if(!live)return fail();
 const pc=gl.getExtension('KHR_parallel_shader_compile'),settle=async p=>{if(pc)for(let i=0;i<400&&!gl.getProgramParameter(p,pc.COMPLETION_STATUS_KHR);i++)await new Promise(r=>setTimeout(r,25))};
 softInit();fieldInit();const jobs=KEYS.map(k=>[k,compile(k)]),names=Object.keys(P),X=gl.TEXTURE_2D_ARRAY;
 let cuts,raws;try{const K=self.EG_PIC;IM=Object.fromEntries(await Promise.all(names.map(async n=>[n,[await K[n+0],await K[n+1]]])));cuts=await Promise.all([K.cut0,K.cut1,K.cut2]);raws=await Promise.all([K.big0,K.big1,K.big2])}catch(e){return fail()}
 step(.58);
 try{await Promise.race([Promise.all([...[380,440,480,500,520,560,680,700].map(w=>document.fonts.load(`${w} 40px 'Mona Sans'`)),document.fonts.load(`16px 'Spline Sans Mono'`)]),new Promise(r=>setTimeout(r,2500))])}catch(e){}
 for(const [k,o] of jobs){await settle(o.p);await idle();if(!(PG[k]=linked(o)))return fail()}
 const arr=async(unit,list,w,h,pre)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(X,t);gl.texStorage3D(X,Math.floor(Math.log2(Math.max(w,h)))+1,gl.RGBA8,w,h,list.length);
  for(let i=0;i<list.length;i++){await idle();const s=await list[i]();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(X,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!pre);gl.texSubImage3D(X,0,0,0,i,w,h,1,gl.RGBA,gl.UNSIGNED_BYTE,s);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)}
  gl.generateMipmap(X);gl.texParameteri(X,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(X,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(X,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)};
 const px=Math.min(480,Math.round(cw*Math.min(devicePixelRatio||1,cap)));
 for(const [n,u,c] of [['tRaw',0,()=>paintWall(false,px)],['tClean',1,()=>paintWall(true,px)],['tNum',4,paintNum]]){await idle();upload(n,u,await c(),u<2)}
 await arr(2,cuts.map(i=>()=>i),720,900,true);
 await arr(6,LAYER.map(n=>()=>IM[n][0]),512,640);await arr(3,raws.map(i=>()=>i),512,640);
 step(.72);
  const ps=touch||W<700?700:1000;await arr(5,SV.map((s,i)=>()=>pane(i,ps)),ps,Math.round(ps*.9));
 step(.86);const t=gl.createTexture(),masks=[];for(const s of FIG){await idle();masks.push(figure(s))}const figs=await fields(masks);
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(X,t);gl.texStorage3D(X,1,gl.R16F,FW,FH,4);figs.forEach((d,i)=>gl.texSubImage3D(X,0,0,0,i,FW,FH,1,gl.RED,gl.FLOAT,d));
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(X,k,gl.LINEAR);gl.texParameteri(X,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(X,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 step(.93);
 /* draw every scene once in a corner, so nothing is prepared for the first time while someone is scrolling */
 ready=true;S.sc=true;gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,48,48);
 for(const [i,p] of [[0,.3],[0,.6],[1,.1],[1,.31],[1,-.2],[2,-.4],[2,.3],[3,-.5],[3,.95],[4,.1],[4,.8],[5,-.5],[5,.1],[6,-.4],[6,.6],[7,-.75],[7,.6]]){sy=secs[i].top+p*(p<0?S.vh:secs[i].h);frame(.016);await idle()}
 gl.disable(gl.SCISSOR_TEST);S.sc=false;
 /* time one of the heaviest scenes and settle this device's sharpness now, not in front of the visitor */
 if(!self.EG_HOLD){sy=secs[4].top+secs[4].h*.85;const px=new Uint8Array(4),sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);let ms=1e9;frame(.016);sync();
  for(let k=0;k<3&&ms>12;k++){await idle();const t0=performance.now();gl.drawArrays(gl.TRIANGLES,0,3);sync();ms=Math.min(ms,performance.now()-t0)}S.ms=ms;if(ms>13){S.q=clamp(Math.sqrt(11.5/ms),.6,1);size()}}
 S.w=S.wv=null;svAct=-1;PV.splice(0,3,0,0,1);clearTimeout(late);document.body.classList.add('gl');
 if(S.run){sy=scrollY;Ls.init=false}else{step(1,380);await new Promise(r=>setTimeout(r,still?0:360));reveal()}
 self.EG_READY=true}
start();
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;document.body.classList.remove('gl')});cv.addEventListener('webglcontextrestored',()=>location.reload());
self.EG={dbg:()=>({x:Ls.x,y:Ls.y,W,H,vh:S.vh,M:{...M},T,portrait,touch,sy,SL,S}),go:y=>{scrollTo({top:y,behavior:'instant'});sy=y},at:(i,p)=>{const s=secs[i];self.EG.go(p<0?s.top+p*S.vh:s.top+s.h*p)},secs:()=>secs};
}
