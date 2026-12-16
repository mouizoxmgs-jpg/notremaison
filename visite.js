"use strict";
let canvas=document.getElementById("scene");const map=document.getElementById("map"), ctx=map.getContext("2d");
const gl=canvas.getContext("webgl",{antialias:true,alpha:false,preserveDrawingBuffer:false})||canvas.getContext("experimental-webgl");
let soft=gl?null:canvas.getContext("2d",{alpha:false});if(!gl&&!soft){const replacement=canvas.cloneNode(true);canvas.replaceWith(replacement);canvas=replacement;soft=canvas.getContext("2d",{alpha:false})}
if(!gl&&!soft){document.getElementById("unsupported").hidden=false;}else{
const vsrc=`attribute vec3 aPos;attribute vec3 aColor;uniform mat4 uVP;uniform vec3 uEye;varying vec3 vColor;varying float vDist;void main(){gl_Position=uVP*vec4(aPos,1.0);vColor=aColor;vDist=distance(aPos,uEye);}`;
const fsrc=`precision mediump float;varying vec3 vColor;varying float vDist;uniform vec3 uTint;uniform vec3 uFog;void main(){vec3 c=vColor*uTint;float f=clamp((vDist-15.0)/28.0,0.0,0.75);gl_FragColor=vec4(mix(c,uFog,f),1.0);}`;
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
let pr,pos,color,vp,eye,tint,fog;
if(gl){pr=gl.createProgram();gl.attachShader(pr,shader(gl.VERTEX_SHADER,vsrc));gl.attachShader(pr,shader(gl.FRAGMENT_SHADER,fsrc));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
pos=gl.getAttribLocation(pr,"aPos");color=gl.getAttribLocation(pr,"aColor");vp=gl.getUniformLocation(pr,"uVP");eye=gl.getUniformLocation(pr,"uEye");tint=gl.getUniformLocation(pr,"uTint");fog=gl.getUniformLocation(pr,"uFog");}
const S=.02,C={wall:"#e8ded0",outer:"#d8c5a9",floor:"#d5bb97",wood:"#a67e57",dark:"#684f3d",pink:"#cfa6ac",wine:"#774653",linen:"#f7ead7",sage:"#9eb2a0",tile:"#b7c9bb",metal:"#bca478",glass:"#8eb4bd",grass:"#8fa082"};
const vertices=[],solids=[],mapWalls=[],mapFurn=[],zones=[];
const rgb=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
const mulc=(a,k)=>a.map(v=>Math.min(1,v*k));
function box(x,y,z,w,h,d,col,solid=false,mark=false){if(w<=0||h<=0||d<=0)return;const a=rgb(col),p=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]],faces=[[[0,1,2,3],.87],[[5,4,7,6],.82],[[4,0,3,7],.76],[[1,5,6,2],.93],[[3,2,6,7],1.09],[[4,5,1,0],.63]];
for(const [ids,k]of faces){let c=mulc(a,k);for(const i of [ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]])vertices.push(...p[i],...c)}
if(solid)solids.push({x,z,w,d});if(mark)mapFurn.push({x,z,w,d,c:col});}
function floor(x,z,w,d,col,name){box(x*S,-.07,z*S,w*S,name==="WC"?.082:.07,d*S,col);zones.push({x,z,w,d,col,name});}
function f(x,z,w,d,h,col,solid=false,y=0){box(x*S,y,z*S,w*S,h,d*S,col,solid,true)}
function wall(a,b,d,e,ext=false){let X=Math.min(a,d)*S,Z=Math.min(b,e)*S,W=Math.max(Math.abs(d-a)*S,.13),D=Math.max(Math.abs(e-b)*S,.13);if(a===d)X-=.065;if(b===e)Z-=.065;box(X,0,Z,W,2.65,D,ext?C.outer:C.wall,true);mapWalls.push([a,b,d,e]);}
function windowWall(a,b,d,e){let X=Math.min(a,d)*S,Z=Math.min(b,e)*S,W=Math.max(Math.abs(d-a)*S,.13),D=Math.max(Math.abs(e-b)*S,.13);if(a===d)X-=.065;if(b===e)Z-=.065;box(X,0,Z,W,.85,D,C.outer,true);box(X,2.1,Z,W,.55,D,C.outer);box(X,.85,Z,W,1.25,D,C.glass);mapWalls.push([a,b,d,e]);}
function lintel(a,b,d,e){let X=Math.min(a,d)*S,Z=Math.min(b,e)*S,W=Math.max(Math.abs(d-a)*S,.13),D=Math.max(Math.abs(e-b)*S,.13);if(a===d)X-=.065;if(b===e)Z-=.065;box(X,2.12,Z,W,.53,D,C.wall);}
function rug(x,z,w,d,col){box(x*S,.012,z*S,w*S,.018,d*S,col)}
function sofa(x,z,w,d,vertical=false){f(x,z,w,d,.45,C.linen,true);if(vertical){f(x,z,10,d,.84,C.linen);f(x,z,w,11,.68,C.linen);f(x,z+d-11,w,11,.68,C.linen);for(let i=1;i<=3;i++)f(x+17,z+i*d/4-7,16,14,.18,i===2?C.wine:C.pink,false,.5)}else{f(x,z,w,10,.84,C.linen);f(x,z,10,d,.68,C.linen);f(x+w-10,z,10,d,.68,C.linen);for(let i=1;i<=3;i++)f(x+i*w/4-7,z+13,14,14,.18,C.pink,false,.5)}}
function wardrobe(x,z,w,d,h=2.1){f(x,z,w,d,h,C.wood,true);if(w<d){for(let q=z+10;q<z+d-5;q+=24)f(x+w-1,q,2,13,.05,C.metal,false,1.02)}else{for(let q=x+10;q<x+w-5;q+=24)f(q,z+d-1,13,2,.05,C.metal,false,1.02)}}
function table(x,z,w,d,h=.75){f(x,z,w,d,.07,C.wood,false,h);for(let dx of [3,w-6])for(let dz of [3,d-6])f(x+dx,z+dz,3,3,h,C.dark,true)}
function chair(x,z,w,d){f(x,z,w,d,.45,C.pink,true);f(x,z,w,5,.45,C.pink,false,.45)}
function plant(x,z){f(x,z,10,10,.25,C.wood);f(x+3,z+3,4,4,.45,C.dark,false,.25);f(x-2,z-2,14,14,.29,C.sage,false,.64)}
// Outdoor plot and paved entrance, followed by the apartment's footprint.
box(-6,-.17,-6,24,.1,21,C.grass);box(12,-.065,3.7,4,.05,1.6,"#c9ba9f");box(15,-.065,-4.2,1.05,.05,9.5,"#c9ba9f");box(3,-.065,-4.2,12,.05,1,"#c9ba9f");
for(let p of [[650,80],[660,330],[30,-80],[140,485],[580,470],[280,-160],[750,490]])plant(...p)
floor(0,44,192,158,"#d8cbb7","Cuisine");floor(0,202,192,208,C.floor,"Salon");floor(192,44,59,140,"#e0c9a5","Dégagement");floor(251,44,143,140,C.tile,"Salle d’eau");floor(251,110,57,74,"#8fa798","WC");floor(192,184,202,226,C.floor,"Séjour");floor(394,0,206,180,"#d7b1ad","Chambre 2");floor(394,180,206,64,"#dbc5a1","Entrée");floor(394,244,206,166,"#d6b4b3","Chambre principale");
// External walls: window spans left available as physical glass openings.
for(const p of [[0,44,84,44],[143,44,281,44],[343,44,394,44],[394,44,394,0],[394,0,432,0],[505,0,600,0],[600,0,600,190],[600,230,600,410],[600,410,507,410],[433,410,327,410],[245,410,145,410],[80,410,0,410],[0,410,0,44]])wall(...p,true);
for(const p of [[84,44,143,44],[281,44,343,44],[432,0,505,0],[80,410,145,410],[245,410,327,410],[433,410,507,410]])windowWall(...p);
lintel(600,190,600,230);
// Interior wall segments reproduce the 2D plan, with open walkable doorways.
for(const p of [[192,44,192,78],[192,117,192,352],[192,399,192,410],[0,202,46,202],[86,202,192,202],[251,44,251,76],[251,108,251,135],[251,168,251,184],[251,110,308,110],[308,110,308,184],[251,184,394,184],[192,184,210,184],[244,184,251,184],[394,44,394,197],[394,235,394,410],[394,180,549,180],[587,180,600,180],[394,244,549,244],[587,244,600,244]])wall(...p);
for(const p of [[192,78,192,117],[192,352,192,399],[46,202,86,202],[251,76,251,108],[251,135,251,168],[210,184,244,184],[394,197,394,235],[549,180,587,180],[549,244,587,244]])lintel(...p);
// Kitchen. Staircase is architectural decor, second storey not modelled.
for(let i=0;i<12;i++)f(4,53+i*11,37,11,.15*(12-i),C.wood,true);
f(47,50,137,27,.88,C.wood,true);f(47,50,137,27,.045,"#ede2cf",false,.88);
f(90,53,25,21,.02,"#353535",false,.93);for(let a of [94,105])for(let b of [57,67])f(a,b,5,5,.015,"#696866",false,.95);
f(141,53,33,21,.035,"#707d77",false,.92);f(156,133,28,35,1.72,"#dedad2",true);f(52,54,17,15,.25,C.dark,false,.93);
for(let x=50;x<180;x+=26)f(x,47,24,18,.55,C.linen,false,1.63);
// Salon
rug(46,249,109,136,"#bca89a");sofa(15,252,45,117,true);table(80,294,52,39,.43);f(171,260,14,67,.46,C.wood,true);f(179,268,3,50,.64,"#262527",false,.52);plant(15,381);
// dining room
rug(235,246,118,125,"#c8b696");table(250,260,82,86,.76);chair(274,236,33,20);chair(274,354,33,20);chair(226,288,22,32);chair(333,288,22,32);f(371,260,17,83,.87,C.wood,true);plant(364,370);
f(280,286,12,12,.22,C.metal,false,.83);f(277,283,18,18,.15,C.pink,false,1.02);
// bathroom
f(353,116,35,62,.10,"#e3dfd3");f(353,116,3,62,1.94,"#a6c6c7");f(354,53,34,45,.82,C.wood,true);f(358,59,26,28,.13,C.linen,false,.82);f(274,144,15,27,.42,C.linen,true);f(270,163,22,11,.72,C.linen,false,.18);
// dressing/office
wardrobe(405,10,28,130);table(443,16,65,30,.74);chair(464,50,23,22);sofa(553,42,36,98,true);rug(469,82,58,51,"#caaea7");table(482,94,31,23,.4);plant(510,18);
// primary bedroom
rug(445,278,110,102,"#b98c93");f(441,264,106,96,.35,C.wood,true);f(441,264,106,11,1.05,C.wine);f(447,278,94,78,.25,C.linen,false,.35);f(447,278,44,21,.14,C.linen,false,.62);f(496,278,45,21,.14,C.linen,false,.62);f(447,302,94,54,.07,C.pink,false,.61);f(447,337,94,18,.035,C.wine,false,.69);f(416,265,22,24,.52,C.wood,true);f(549,298,16,18,.52,C.wood,true);wardrobe(569,296,23,94);
// entry and hall
f(459,185,53,10,.72,C.wood,true);f(467,183,37,2,.72,C.metal,false,.88);f(441,235,59,5,.38,C.wood,true);
for(let z=57;z<94;z+=13)f(198,z,2,10,.44,C.wine,false,1.24);
// Standalone storage annex, with entrance facing path.
floor(180,-170,120,100,"#d8cbb5","Remise");for(const p of [[180,-170,300,-170],[180,-170,180,-70],[300,-170,300,-70],[180,-70,225,-70],[255,-70,300,-70]])wall(...p,true);lintel(225,-70,255,-70);wardrobe(185,-165,20,88,1.7);wardrobe(275,-165,20,88,1.7);for(let i=0;i<4;i++)f(210+i*16,-165,15,16,.28,C.wood,false,.65);
// walkable terrace and outside plants.
f(606,207,15,5,.05,C.wood);f(617,189,3,43,.04,C.wood);
// Buffers and matrix math
if(gl){const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(color,3,gl.FLOAT,false,24,12);gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(color);gl.enable(gl.DEPTH_TEST);}
const norm=a=>{const L=Math.hypot(...a)||1;return a.map(v=>v/L)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function lookAt(e,t){const z=norm(e.map((v,i)=>v-t[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]}
function perspective(fov,aspect,n,f){const q=1/Math.tan(fov/2);return[q/aspect,0,0,0,0,q,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]}
function mult(a,b){let r=Array(16).fill(0);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)r[j*4+i]+=a[k*4+i]*b[j*4+k];return r}
let camera={x:13.4,z:4.2,y:1.62,yaw:-Math.PI/2,pitch:-.035},overview=false,night=false,active=new Set(),drag=null,last=0;
function blocked(x,z){const r=.15;if(x<-3.9||x>16.8||z<-5.7||z>11)return true;return solids.some(o=>x+r>o.x&&x-r<o.x+o.w&&z+r>o.z&&z-r<o.z+o.d)}
function move(dx,dz){const xx=camera.x+dx,zz=camera.z+dz;if(!blocked(xx,camera.z))camera.x=xx;if(!blocked(camera.x,zz))camera.z=zz}
function direction(){return[Math.sin(camera.yaw),Math.cos(camera.yaw)]}
function location(){let X=camera.x/S,Z=camera.z/S;return [...zones].reverse().find(r=>X>=r.x&&X<=r.x+r.w&&Z>=r.z&&Z<=r.z+r.d)?.name||"Extérieur"}
function resize(){let d=Math.min(devicePixelRatio||1,gl?1.5:1),w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}if(gl)gl.viewport(0,0,w,h)}
// CPU projection fallback: the same 3D geometry and camera, no WebGL required.
function softRender(view,sk,light){
 const w=canvas.width,h=canvas.height,f=h/(2*Math.tan(Math.PI/6)),near=.06,sx=w/2,sy=h/2;
 soft.fillStyle='rgb('+sk.map(x=>Math.round(x*255)).join(',')+')';soft.fillRect(0,0,w,h);
 const tris=[];
 const trans=(i)=>{let x=vertices[i],y=vertices[i+1],z=vertices[i+2];return [view[0]*x+view[4]*y+view[8]*z+view[12],view[1]*x+view[5]*y+view[9]*z+view[13],-(view[2]*x+view[6]*y+view[10]*z+view[14])]};
 function clip(a){let out=[];for(let i=0;i<a.length;i++){let u=a[i],v=a[(i+1)%a.length],inside=u[2]>=near,next=v[2]>=near;if(inside)out.push(u);if(inside!==next){let t=(near-u[2])/(v[2]-u[2]);out.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t,near])}}return out}
 function screen(v){return [sx+f*v[0]/v[2],sy-f*v[1]/v[2]]}
 for(let i=0;i<vertices.length;i+=18){
  let a=trans(i),b=trans(i+6),c=trans(i+12);
  if(a[2]<near&&b[2]<near&&c[2]<near)continue;
  let poly=clip([a,b,c]);if(poly.length<3)continue;
  let pts=poly.map(screen);if(pts.every(p=>p[0]<0)||pts.every(p=>p[0]>w)||pts.every(p=>p[1]<0)||pts.every(p=>p[1]>h))continue;
  let depth=poly.reduce((n,v)=>n+v[2],0)/poly.length;
  let fog=Math.min(.75,Math.max(0,(depth-15)/28)),col=[0,1,2].map(j=>Math.round(Math.min(1,vertices[i+3+j]*light[j]*(1-fog)+sk[j]*fog)*255));tris.push({pts,depth,col:'rgb('+col.join(',')+')'});
 }
 tris.sort((a,b)=>b.depth-a.depth);for(const t of tris){soft.fillStyle=t.col;soft.beginPath();soft.moveTo(t.pts[0][0],t.pts[0][1]);for(let i=1;i<t.pts.length;i++)soft.lineTo(t.pts[i][0],t.pts[i][1]);soft.closePath();soft.fill();}
}
const mapScale=.52,mapOX=31,mapOY=104;
function drawMap(){ctx.fillStyle="#e9e3d5";ctx.fillRect(0,0,map.width,map.height);ctx.save();ctx.translate(mapOX,mapOY);ctx.scale(mapScale,mapScale);for(const r of zones){ctx.fillStyle=r.col;ctx.fillRect(r.x,r.z,r.w,r.d)}for(const r of mapFurn){ctx.fillStyle=r.c;ctx.globalAlpha=.6;ctx.fillRect(r.x/S,r.z/S,r.w/S,r.d/S)}ctx.globalAlpha=1;ctx.strokeStyle="#554939";ctx.lineWidth=5;ctx.beginPath();for(const a of mapWalls){ctx.moveTo(a[0],a[1]);ctx.lineTo(a[2],a[3])}ctx.stroke();let X=camera.x/S,Z=camera.z/S;ctx.translate(X,Z);ctx.rotate(-camera.yaw);ctx.fillStyle="#8b4156";ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,12);ctx.lineTo(-8,-8);ctx.lineTo(8,-8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
function render(t){let dt=Math.min(.05,(t-last)/1000||0);last=t;if(!overview){let [fx,fz]=direction();let ax=(active.has("forward")?1:0)-(active.has("back")?1:0),sx=(active.has("right")?1:0)-(active.has("left")?1:0);if(ax&&sx){ax*=.707;sx*=.707}let speed=2.05*dt;move((fx*ax-fz*sx)*speed,(fz*ax+fx*sx)*speed);if(active.has("turnL"))camera.yaw+=1.7*dt;if(active.has("turnR"))camera.yaw-=1.7*dt;}
resize();const sk=night?[.16,.19,.25]:[.78,.85,.86];if(gl){gl.clearColor(...sk,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);}let cp,tar;if(overview){cp=[15,18,19];tar=[6,0,3.4]}else{cp=[camera.x,camera.y,camera.z];tar=[camera.x+Math.sin(camera.yaw)*Math.cos(camera.pitch),camera.y+Math.sin(camera.pitch),camera.z+Math.cos(camera.yaw)*Math.cos(camera.pitch)]}
const view=lookAt(cp,tar),light=night?[.67,.56,.48]:[1,1,.98];if(gl){const mat=mult(perspective(60*Math.PI/180,canvas.width/canvas.height,.05,65),view);gl.uniformMatrix4fv(vp,false,new Float32Array(mat));gl.uniform3fv(eye,cp);gl.uniform3fv(tint,light);gl.uniform3fv(fog,sk);gl.drawArrays(gl.TRIANGLES,0,vertices.length/6)}else softRender(view,sk,light);drawMap();let loc=location();document.getElementById("location").textContent=overview?"Vue d’ensemble":loc;document.getElementById("mini-loc").textContent=loc;requestAnimationFrame(render);}
const keyMap={w:"forward",z:"forward",arrowup:"forward",s:"back",arrowdown:"back",a:"left",q:"left",arrowleft:"left",d:"right",arrowright:"right",e:"turnR",r:"turnL"};
window.addEventListener("keydown",e=>{let k=keyMap[e.key.toLowerCase()];if(k){e.preventDefault();active.add(k)}});window.addEventListener("keyup",e=>{let k=keyMap[e.key.toLowerCase()];if(k)active.delete(k)});window.addEventListener("blur",()=>active.clear());
for(const b of document.querySelectorAll("[data-move]")){let k=b.dataset.move;const stop=()=>{active.delete(k);b.classList.remove("active")};b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(overview)setOverview(false);active.add(k);b.classList.add("active")});b.addEventListener("pointerup",stop);b.addEventListener("pointercancel",stop);b.addEventListener("lostpointercapture",stop)}
canvas.addEventListener("pointerdown",e=>{if(overview)return;canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};document.getElementById("hint").style.opacity=.45});
canvas.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;camera.yaw-=dx*.006;camera.pitch=Math.max(-1.1,Math.min(1.1,camera.pitch-dy*.006));drag.x=e.clientX;drag.y=e.clientY});
canvas.addEventListener("pointerup",()=>drag=null);canvas.addEventListener("pointercancel",()=>drag=null);
function setOverview(value){overview=value;document.getElementById("overview").setAttribute("aria-pressed",String(value));document.getElementById("overview").textContent=value?"Reprendre la visite":"Vue globale";document.getElementById("hint").textContent=value?"Vue de la maison entière":"Glisse pour regarder · avance vers l’entrée"}
document.getElementById("overview").onclick=()=>setOverview(!overview);document.getElementById("night").onclick=()=>{night=!night;document.getElementById("night").setAttribute("aria-pressed",String(night));document.getElementById("night").textContent=night?"☀ Jour":"☾ Soir"};document.getElementById("reset").onclick=()=>{camera={x:13.4,z:4.2,y:1.62,yaw:-Math.PI/2,pitch:-.035};setOverview(false);active.clear()};requestAnimationFrame(render);
}
