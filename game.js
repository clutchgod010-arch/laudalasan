import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const socket = io();
const canvas = document.querySelector("#game");
const menu = document.querySelector("#menu"), hud = document.querySelector("#hud");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91b9c9);
scene.fog = new THREE.Fog(0x91b9c9, 100, 360);
const camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, .1, 700);
const renderer = new THREE.WebGLRenderer({canvas, antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
scene.add(new THREE.HemisphereLight(0xe6f5ff,0x5c503d,2));
const sun = new THREE.DirectionalLight(0xffe3b4,2.3); sun.position.set(-60,100,40); sun.castShadow=true; scene.add(sun);

const mat = (color, roughness=1)=>new THREE.MeshStandardMaterial({color,roughness});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(600,600),mat(0x9b9b79)); ground.rotation.x=-Math.PI/2; ground.position.y=-.15; ground.receiveShadow=true; scene.add(ground);
const roadMat=mat(0x343b3d), lineMat=mat(0xd8cba4), buildingMats=[0xc18c64,0xd0b38b,0x8d9b9a,0xb6a18a,0x9e796d].map(c=>mat(c));
function box(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
for(let i=-5;i<=5;i++){
  box(12,.08,600,roadMat,i*42,.02,0); box(600,.08,12,roadMat,0,.02,i*42);
  for(let j=-280;j<280;j+=18){box(.18,.025,4,lineMat,i*42,.08,j);box(4,.025,.18,lineMat,j,.08,i*42)}
}
let seed=37;const rand=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
for(let x=-250;x<=250;x+=21)for(let z=-250;z<=250;z+=21){
 if(Math.abs(x%42)<10||Math.abs(z%42)<10)continue;
 const w=8+rand()*8,d=8+rand()*8,h=7+rand()*27;
 const b=box(w,h,d,buildingMats[Math.floor(rand()*buildingMats.length)],x+(rand()-.5)*4,h/2,z+(rand()-.5)*4);
 // dark window bands
 for(let yy=3;yy<h-2;yy+=4){const win=box(w*.72,.9,.08,mat(0x40515a),b.position.x,yy,b.position.z+d/2+.05);win.castShadow=false}
}
function makeCar(color=0xc94d36){
 const g=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(2.2,.75,4),mat(color));body.position.y=.8;body.castShadow=true;g.add(body);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.65,.7,1.8),mat(0x9cb7bd));cabin.position.set(0,1.48,-.25);g.add(cabin);
 for(const x of [-1,1])for(const z of [-1.25,1.25]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.22,12),mat(0x17191b));w.rotation.z=Math.PI/2;w.position.set(x,.42,z);g.add(w)}
 scene.add(g);return g;
}
function makePerson(color=0x256b9a){
 const g=new THREE.Group();const shirt=new THREE.Mesh(new THREE.CylinderGeometry(.38,.43,1.05,10),mat(color));shirt.position.y=1;shirt.castShadow=true;g.add(shirt);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.28,12,10),mat(0x9a674b));head.position.y=1.72;g.add(head);
 const legmat=mat(0x242b35);for(let x of [-.16,.16]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.18,.7,.2),legmat);leg.position.set(x,.35,0);g.add(leg)}
 scene.add(g);return g;
}
const me={x:0,z:0,rot:0,vehicle:false,points:0};let myId=null,roomCode=null,others=new Map(),followId=null;
const myMesh=makePerson(0xe1a34e), myCar=makeCar(0xe1a34e);myCar.visible=false;
const labels=[];
function labelFor(id,name){const c=document.createElement("canvas"),ctx=c.getContext("2d");c.width=256;c.height=64;ctx.fillStyle="#101820dd";ctx.roundRect(4,5,248,54,12);ctx.fill();ctx.font="bold 25px Arial";ctx.textAlign="center";ctx.fillStyle="white";ctx.fillText(name.slice(0,16),128,41);const tex=new THREE.CanvasTexture(c);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true}));s.scale.set(4,1,1);scene.add(s);return s}
function addRemote(p){if(p.id===myId)return;removeRemote(p.id);const mesh=p.vehicle?makeCar(p.color):makePerson(p.color);const label=labelFor(p.id,p.name);others.set(p.id,{...p,mesh,label,target:{x:p.x,z:p.z,rot:p.rot}})}
function removeRemote(id){const p=others.get(id);if(!p)return;scene.remove(p.mesh);scene.remove(p.label);others.delete(id);if(followId===id)followId=null}
function updatePlayers(players){document.querySelector("#count").textContent=players.length+"/12";const list=document.querySelector("#playerlist");list.innerHTML="";players.sort((a,b)=>b.points-a.points).forEach(p=>{const row=document.createElement("div");row.className="player";row.innerHTML=`<span>${p.id===myId?"★ ":""}${escapeHtml(p.name)}</span><b>${p.points||0}</b>`;row.onclick=()=>{if(p.id!==myId){followId=followId===p.id?null:p.id;toast(followId?"Following "+p.name:"Follow off")}};list.append(row);if(p.id!==myId&&!others.has(p.id))addRemote(p)})}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(s){const t=document.querySelector("#toast");t.textContent=s;t.style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.style.opacity=0,1800)}
function enterRoom(data){myId=data.id;roomCode=data.code;menu.classList.add("hidden");hud.classList.remove("hidden");document.querySelector("#roomlabel").textContent="ROOM "+roomCode;updatePlayers(data.players);toast("You're in. Invite your crew!")}
document.querySelector("#create").onclick=()=>{const name=document.querySelector("#name").value;socket.emit("room:create",{name},r=>r.ok?enterRoom(r):document.querySelector("#error").textContent=r.error)};
document.querySelector("#join").onclick=()=>{const name=document.querySelector("#name").value,code=document.querySelector("#code").value;socket.emit("room:join",{name,code},r=>r.ok?enterRoom(r):document.querySelector("#error").textContent=r.error)};
document.querySelector("#copy").onclick=async()=>{const url=location.origin+"?room="+roomCode;try{await navigator.clipboard.writeText(url);toast("Invite link copied")}catch{toast("Room code: "+roomCode)}};
document.querySelector("#leave").onclick=()=>{socket.emit("room:leave");location.reload()};
socket.on("room:players",updatePlayers);socket.on("player:joined",addRemote);socket.on("player:left",removeRemote);
socket.on("player:moved",p=>{const r=others.get(p.id);if(r){r.target={x:p.x,z:p.z,rot:p.rot};if(r.mesh.userData.vehicle!==p.vehicle){scene.remove(r.mesh);r.mesh=p.vehicle?makeCar(p.color):makePerson(p.color);r.mesh.userData.vehicle=p.vehicle}}});
const keys={};addEventListener("keydown",e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==="e"&&hud.classList.contains("hidden")===false){me.vehicle=!me.vehicle;myMesh.visible=!me.vehicle;myCar.visible=me.vehicle;toast(me.vehicle?"Vehicle entered":"On foot");socket.emit("player:update",{...me,vehicle:me.vehicle})}});addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
let last=performance.now(),sendAt=0;
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;
 if(myId){let forward=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),side=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
 const speed=me.vehicle?26:(keys.shift?10:5);if(forward||side){me.rot=Math.atan2(side,forward);me.x+=Math.sin(me.rot)*forward*speed*dt;me.z+=Math.cos(me.rot)*forward*speed*dt;if(!forward){me.x+=Math.cos(me.rot)*side*speed*dt;me.z-=Math.sin(me.rot)*side*speed*dt}}
 const active=me.vehicle?myCar:myMesh;active.position.set(me.x,0,me.z);active.rotation.y=me.rot;
 if(now-sendAt>50){socket.emit("player:update",{...me,rot:me.rot});sendAt=now}
 document.querySelector("#coords").textContent=`X ${me.x.toFixed(0)} · Z ${me.z.toFixed(0)}`;
 }
 for(const p of others.values()){p.mesh.position.x=THREE.MathUtils.lerp(p.mesh.position.x,p.target.x,.22);p.mesh.position.z=THREE.MathUtils.lerp(p.mesh.position.z,p.target.z,.22);p.mesh.rotation.y=p.target.rot;p.label.position.set(p.mesh.position.x,3.2,p.mesh.position.z)}
 const target=followId&&others.get(followId)?others.get(followId).mesh:(me.vehicle?myCar:myMesh);
 const focus=target.position;const desired=new THREE.Vector3(focus.x+Math.sin(target.rotation.y)*-10,focus.y+7,focus.z+Math.cos(target.rotation.y)*-10);
 camera.position.lerp(desired,.09);camera.lookAt(focus.x,focus.y+1,focus.z);
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
const params=new URLSearchParams(location.search);if(params.get("room"))document.querySelector("#code").value=params.get("room");
