// Opens a page in its own temporary Chrome window, scrolls it with real wheel events and reports frame timing.
// node measure.mjs URL [variant,variant...] [phone]     needs Node 22+, nothing to install
import {spawn} from 'node:child_process';import {mkdtempSync,rmSync,existsSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
let [,,URL_,vars='base',phone='']=process.argv;
if(!/^https?:/.test(URL_)){const {createServer}=await import('node:http'),{readFile}=await import('node:fs/promises'),root=URL_,T={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',woff2:'font/woff2'};
 const sv=createServer(async(q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';try{const b=await readFile(join(root,p.replaceAll('..','')));r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}});await new Promise(r=>sv.listen(0,'127.0.0.1',r));URL_=`http://127.0.0.1:${sv.address().port}/`}
const exe=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',join(process.env.LOCALAPPDATA||'','Google/Chrome/Application/chrome.exe'),'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>p&&existsSync(p));
if(!exe)throw new Error('Chrome not found');
const dir=mkdtempSync(join(tmpdir(),'eg-perf-')),port=9333+Math.floor(Math.random()*500),wait=ms=>new Promise(r=>setTimeout(r,ms));
const ch=spawn(exe,[`--remote-debugging-port=${port}`,`--user-data-dir=${dir}`,'--no-first-run','--no-default-browser-check','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-features=CalculateNativeWinOcclusion','--window-position=0,0','--window-size=1536,824',...(process.env.EXTRA||'').split(' ').filter(Boolean),'about:blank'],{stdio:'ignore'});
let list;for(let i=0;i<60;i++){try{list=await(await fetch(`http://127.0.0.1:${port}/json`)).json();if(list.some(t=>t.type==='page'))break}catch{}await wait(250)}
const ws=new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pend=new Map;let ev=[];ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){pend.get(d.id)?.(d);pend.delete(d.id)}else if(d.method==='Tracing.dataCollected')ev.push(...d.params.value);else if(d.method==='Tracing.tracingComplete')done?.()};let done;
const cmd=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,d=>r(d.result||d));ws.send(JSON.stringify({id:i,method,params}))});
const js=async e=>{const r=await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});return r.exceptionDetails?'ERR '+r.exceptionDetails.exception?.description:r.result?.value};
const V={base:'',nodraw:`{const P=WebGL2RenderingContext.prototype;P.drawArrays=function(){}}`,
 nowords:`addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='.stage>*,#bar{visibility:hidden!important}';document.head.append(s)})`,
 half:`Object.defineProperty(self,'devicePixelRatio',{get:()=>.6})`,
 nolayers:`addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='*{will-change:auto!important;backdrop-filter:none!important}';document.head.append(s)})`};
const HOLD=`self.EG_HOLD=true;self.__F=[];{const o=requestAnimationFrame.bind(self);let l=0;const f=t=>{__F.push([t,scrollY]);o(f)};o(f)}self.__LT=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__LT.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true});`;
await cmd('Page.enable');await cmd('Runtime.enable');const front=async()=>{try{const {windowId}=await cmd('Browser.getWindowForTarget');await cmd('Browser.setWindowBounds',{windowId,bounds:{windowState:'normal'}});await cmd('Browser.setWindowBounds',{windowId,bounds:{left:0,top:0,width:1536,height:824}})}catch{}await cmd('Page.bringToFront')};await front();
if(phone)await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:780,deviceScaleFactor:2.6,mobile:true});
const st=(a)=>{const d=a.slice(1).map((x,i)=>x[0]-a[i][0]),s=[...d].sort((p,q)=>p-q),q=f=>+(s[Math.floor(s.length*f)]||0).toFixed(1);return{n:d.length,fps:+(1000*d.length/(a.at(-1)[0]-a[0][0])).toFixed(1),med:q(.5),p95:q(.95),max:q(.999),over25:+(100*d.filter(x=>x>25).length/d.length).toFixed(1)}};
let scr;for(const v of vars.split(',')){
 if(scr)await cmd('Page.removeScriptToEvaluateOnNewDocument',{identifier:scr});scr=(await cmd('Page.addScriptToEvaluateOnNewDocument',{source:HOLD+(V[v]||'')})).identifier;
 await cmd('Page.navigate',{url:URL_});let rdy=null;const t0=Date.now();for(let i=0;i<1200;i++){await wait(100);if(await js('!!self.EG_READY')){rdy=Date.now()-t0;break}}
 await wait(700);for(let i=0;i<8&&await js('document.hidden');i++){await front();await wait(1500)}if(await js('document.hidden')){console.log(v,'STOPPED: the test window is hidden. Unlock the screen, leave the window uncovered and run again.');continue}const load=await js('({lt:JSON.stringify(__LT),gaps:JSON.stringify(__F.slice(1).map((x,i)=>[Math.round(x[0]),Math.round(x[0]-__F[i][0])]).filter(x=>x[1]>34)),hidden:document.hidden,dpr:devicePixelRatio,css:[innerWidth,innerHeight],cv:(c=>[c.width,c.height])(document.querySelector("#gl")),gpu:(g=>{const x=g.getExtension("WEBGL_debug_renderer_info");return g.getParameter(x.UNMASKED_RENDERER_WEBGL)})(document.querySelector("#gl").getContext("webgl2"))})');
 if(v===vars.split(',')[0])console.log('page',JSON.stringify({...load,bat:await js('navigator.getBattery().then(b=>[b.charging,b.level])'),blank:undefined}));
 await js('__F.length=0;__LT.length=0');ev=[];await cmd('Tracing.start',{transferMode:'ReportEvents',traceConfig:{includedCategories:['viz','cc','benchmark','gpu','disabled-by-default-devtools.timeline.frame','devtools.timeline.frame','devtools.timeline']}});
 const H=await js('document.documentElement.scrollHeight-innerHeight'),steps=+process.env.STEPS||230,dy=H/steps;
 for(let i=0;i<steps;i++){cmd('Input.dispatchMouseEvent',{type:'mouseWheel',x:700,y:400,deltaX:0,deltaY:dy});await wait(66)}await wait(600);
 const F=await js('__F'),lt=await js('JSON.stringify(__LT.map(x=>x[1]))'),secs=await js('EG.secs().map(s=>s.top)');
 const cmpl=new Promise(r=>done=r);await cmd('Tracing.end');await Promise.race([cmpl,wait(20000)]);
 const cnt={},dur={};for(const e of ev){cnt[e.name]=(cnt[e.name]||0)+1;if(e.ph==='X'&&e.dur)dur[e.name]=(dur[e.name]||0)+e.dur/1000}
 const secsRun=(F.at(-1)[0]-F[0][0])/1000,per=secs.map((t,i)=>{const a=F.filter(x=>x[1]>=t&&x[1]<(secs[i+1]??1e9));return a.length>5?`${i}:${st(a).fps}`:`${i}:-`}).join(' ');
 console.log('\n'+v,'ready',rdy,'ms',JSON.stringify(st(F)),'| fps by chapter',per,'\n long tasks',lt);
 const pick=['DrawFrame','DroppedFrame','Commit','Paint','Layout','UpdateLayoutTree','RasterTask','FireAnimationFrame','GPUTask','Display::DrawAndSwap','SkiaRenderer::DrawFrame','DirectRenderer::DrawFrame','SkiaOutputSurfaceImplOnGpu::SwapBuffers'];
 console.log(' trace',pick.map(k=>`${k} ${cnt[k]||0}${dur[k]?'/'+(dur[k]/secsRun).toFixed(0)+'ms per s':''}`).join(', '))}
ws.close();ch.kill();await wait(800);try{rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:400})}catch{}process.exit(0)
