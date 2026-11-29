import * as T from './three.module.js';
import {mobileRenderProfile} from './mobile-support.js';
export const OPTICAL_HEIGHT=70;
const W=1000,H=562.5;
export function configureLabCamera(camera,t=1){const start=Math.asin(.72/1.85),elevation=start+(59*Math.PI/180-start)*t,target=new T.Vector3(420+80*t,OPTICAL_HEIGHT,55.3125+(281.25-55.3125)*t);camera.zoom=(1/.72)+(1-1/.72)*t;camera.position.set(target.x,target.y+1200*Math.sin(elevation),target.z+1200*Math.cos(elevation));camera.up.set(0,1,0);camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();return elevation;}
const rounded=(w,h,r)=>{const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return s;};
function environment(){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#ebf0f5');g.addColorStop(.48,'#c7d8e4');g.addColorStop(.51,'#728697');g.addColorStop(1,'#233e58');x.fillStyle=g;x.fillRect(0,0,1024,512);for(const [a,b,w,h] of [[100,70,200,260],[600,90,100,210],[890,130,80,180]]){x.fillStyle='#ffffff';x.fillRect(a,b,w,h);x.fillStyle='#bfccda';x.fillRect(a+w*.47,b,w*.035,h);}const texture=new T.CanvasTexture(c);texture.mapping=T.EquirectangularReflectionMapping;texture.colorSpace=T.SRGBColorSpace;return texture;}
export function createLab3D(tableImage){
 const surface=document.createElement('canvas'),renderer=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 const profile=mobileRenderProfile(matchMedia('(pointer: coarse)').matches,innerWidth,devicePixelRatio);
 renderer.setPixelRatio(profile.pixelRatio);renderer.setSize(profile.width,profile.height,false);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();scene.background=new T.Color('#172735');const env=environment(),pmrem=new T.PMREMGenerator(renderer),environmentMap=pmrem.fromEquirectangular(env);scene.environment=environmentMap.texture;
 const camera=new T.OrthographicCamera(-W/2,W/2,H/2,-H/2,1,5000),target=new T.Vector3();
 scene.add(new T.HemisphereLight('#eaf4ff','#425166',2.1));
 const sun=new T.DirectionalLight('#fff2df',3.7);sun.position.set(-200,850,200);sun.castShadow=true;sun.shadow.mapSize.set(profile.shadowSize,profile.shadowSize);Object.assign(sun.shadow.camera,{left:-800,right:800,top:800,bottom:-800,near:1,far:2000});sun.shadow.bias=-.0004;sun.shadow.normalBias=.5;sun.shadow.radius=4;scene.add(sun);
 const fill=new T.DirectionalLight('#b5d9ff',1.4);fill.position.set(850,400,-350);scene.add(fill);
 const mat=(color,metalness=.1,roughness=.35)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const blue=mat('#24558d',.55,.26),darkBlue=mat('#153557',.55,.3),silver=mat('#d9e1e6',.92,.16),black=mat('#182028',.2,.43),cream=mat('#d8d8ce',.3,.29);
 const glass=new T.MeshPhysicalMaterial({color:'#dcecf3',metalness:1,roughness:.065,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.7});
 const mesh=(geometry,material,parent,x=0,y=0,z=0)=>{const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 const box=(w,h,d,material,parent,x=0,y=0,z=0)=>mesh(new T.BoxGeometry(w,h,d),material,parent,x,y,z);
 const cyl=(r,h,material,parent,x=0,y=0,z=0)=>mesh(new T.CylinderGeometry(r,r,h,64),material,parent,x,y,z);
 function plate(w,h,d,r,material,parent,x=0,y=0,z=0){const g=new T.ExtrudeGeometry(rounded(w-2,h-2,r),{depth:d-1,bevelEnabled:true,bevelThickness:.8,bevelSize:1,bevelSegments:3,steps:1,curveSegments:12});g.translate(0,0,-d/2);return mesh(g,material,parent,x,y,z);}
 const tabletop=mat('#bec8ce',.15,.65);box(880,19,535,tabletop,scene,420,-17,285);
 const texture=new T.Texture(tableImage);texture.needsUpdate=true;texture.colorSpace=T.SRGBColorSpace;texture.offset.set(.045,.055);texture.repeat.set(.91,.89);texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const rubber=new T.MeshStandardMaterial({map:texture,color:'#dddddd',roughness:.92,metalness:.02});box(758,5,425,black,scene,420,-4,285);const pad=mesh(new T.PlaneGeometry(754,421),rubber,scene,420,-1.4,285);pad.rotation.x=-Math.PI/2;
 function mirror(){const group=new T.Group();scene.add(group);cyl(31,6,darkBlue,group,0,3);cyl(28.5,3,blue,group,0,7);const swivel=new T.Group();group.add(swivel);
  box(5,63,8,blue,swivel,-34,38);box(5,63,8,blue,swivel,34,38);plate(64,98,7,5,blue,swivel,0,OPTICAL_HEIGHT);plate(56,88,2.5,3,glass,swivel,0,OPTICAL_HEIGHT,4.5);plate(56,88,2.5,3,glass,swivel,0,OPTICAL_HEIGHT,-4.5);
  for(const x of [-38,38]){const knob=cyl(7,9,silver,swivel,x,OPTICAL_HEIGHT);knob.rotation.z=Math.PI/2;}
  // A subtle centre pin and identical centre height for every light segment.
  const centre=mesh(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:'#f0ffff',transparent:true,opacity:.65}),swivel,0,OPTICAL_HEIGHT,5.9);
  swivel.children.forEach(child=>child.position.z-=5.55);
  return{group,swivel,centre};
 }
 const mirrors=Array.from({length:3},mirror);
 const source=new T.Group();scene.add(source);const sourceTurn=new T.Group();source.add(sourceTurn);box(110,6,90,black,sourceTurn,-45,6);for(const x of [-86,-7])for(const z of [-31,31])cyl(5,13,silver,sourceTurn,x,13,z);
 plate(91,78,73,5,cream,sourceTurn,-45,55,0);box(8,80,75,black,sourceTurn,-3,55);box(1.5,30,31,silver,sourceTurn,1.8,OPTICAL_HEIGHT);const lens=box(2,22,23,new T.MeshStandardMaterial({color:'#7c9da6',emissive:'#ffcf6c',emissiveIntensity:0}),sourceTurn,3.1,OPTICAL_HEIGHT);
 // Vent grille, rocker switch and screws face the same side as in the film.
 for(let i=0;i<5;i++)box(24,3,1.2,black,sourceTurn,-66,35+i*8,38.2);box(16,27,2.5,silver,sourceTurn,-30,53,38.7);box(12,21,3,black,sourceTurn,-30,53,40.1);
 for(const x of [-85,-7])for(const y of [25,83]){const screw=cyl(2.2,1.6,silver,sourceTurn,x,y,39);screw.rotation.x=Math.PI/2;}
 const cable=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-89,25,0),new T.Vector3(-110,16,0),new T.Vector3(-130,2,10),new T.Vector3(-160,1,8)]),24,2,8,false),black);sourceTurn.add(cable);
 sourceTurn.children.forEach(child=>child.position.x-=4.1);
 const star=new T.Group();scene.add(star);cyl(24,5,silver,star,0,3);cyl(2.5,43,silver,star,0,25);const card=new T.Group();card.position.y=OPTICAL_HEIGHT;star.add(card);const shape=new T.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?15.5:34;shape[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}shape.closePath();const starMaterial=new T.MeshPhysicalMaterial({color:'#ece7d9',metalness:.3,roughness:.28,clearcoat:.8,emissive:'#ffe7a6',emissiveIntensity:0});const starGeometry=new T.ExtrudeGeometry(shape,{depth:3,bevelEnabled:true,bevelThickness:1.5,bevelSize:1.5,bevelSegments:4,steps:1});starGeometry.translate(0,0,-1.5);mesh(starGeometry,starMaterial,card);
 const gl=new T.PointLight('#ffe6a0',0,220,1.7);gl.position.y=OPTICAL_HEIGHT+10;star.add(gl);
 const vector=new T.Vector3(),raycaster=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-OPTICAL_HEIGHT),intersection=new T.Vector3();
 // Real world-space beams share the optical centre height and use the depth
 // buffer. They cannot be painted over a stand or appear below the mirror.
 const beamGeometry=new T.CylinderGeometry(1,1,1,12),beamCore=new T.MeshBasicMaterial({color:'#fff3b5',toneMapped:false}),beamHalo=new T.MeshBasicMaterial({color:'#ffd06c',transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const beamPool=Array.from({length:17},()=>{const core=new T.Mesh(beamGeometry,beamCore),halo=new T.Mesh(beamGeometry,beamHalo);scene.add(core,halo);return{core,halo};}),up=new T.Vector3(0,1,0),direction=new T.Vector3();
 function updateBeams(points,distance){let remaining=distance;beamPool.forEach(({core,halo},i)=>{core.visible=halo.visible=i<points.length-1&&remaining>0;if(!core.visible)return;const a=points[i],b=points[i+1],length=Math.hypot(b.x-a.x,b.y-a.y),shown=Math.min(length,remaining);remaining-=length;if(shown<.001){core.visible=halo.visible=false;return;}direction.set((b.x-a.x)/length,0,(b.y-a.y)/length);for(const [m,r] of [[core,.85],[halo,2.5]]){m.position.set(a.x+direction.x*shown/2,OPTICAL_HEIGHT,a.y+direction.z*shown/2);m.quaternion.setFromUnitVectors(up,direction);m.scale.set(r,shown,r);}});}
 function setCamera(t=1){return configureLabCamera(camera,t);}
 function project(p,height=OPTICAL_HEIGHT){vector.set(p.x,height,p.y).project(camera);return{x:(vector.x+1)*W/2,y:(1-vector.y)*H/2};}
 function unproject(p){raycaster.setFromCamera(new T.Vector2(p.x/W*2-1,1-p.y/H*2),camera);return raycaster.ray.intersectPlane(plane,intersection)?{x:intersection.x,y:intersection.z}:null;}
 function pick(p){raycaster.setFromCamera(new T.Vector2(p.x/W*2-1,1-p.y/H*2),camera);const roots=[...mirrors.map(m=>m.group).filter(g=>g.visible),source,star];const hits=raycaster.intersectObjects(roots,true);if(!hits.length)return null;let root=hits[0].object;while(root.parent&&root.parent!==scene)root=root.parent;const index=mirrors.findIndex(m=>m.group===root);return index>=0?{type:'mirror',index}:root===source?{type:'source'}:root===star?{type:'star'}:null;}
 function render(experiment,elevation=1,intensity=0,lightPath=[],distance=Infinity){const angle=setCamera(elevation);mirrors.forEach((m,i)=>{m.group.visible=i<experiment.mirrors.length;if(!m.group.visible)return;const p=experiment.mirrors[i];m.group.position.set(p.x,0,p.y);m.swivel.rotation.y=-p.angle*Math.PI/180;});source.position.set(experiment.source.x,0,experiment.source.y);sourceTurn.rotation.y=-experiment.sourceAngle*Math.PI/180;lens.material.emissiveIntensity=experiment.lightOn?3:0;star.position.set(experiment.star.x,0,experiment.star.y);card.rotation.x=-Math.max(0,angle-22.9*Math.PI/180)*.82;starMaterial.emissiveIntensity=intensity*3.8;gl.intensity=intensity*850;updateBeams(lightPath,distance);renderer.render(scene,camera);return surface;}
 setCamera(1);
 return{render,project,unproject,pick,dispose(){scene.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});texture.dispose();env.dispose();environmentMap.dispose();pmrem.dispose();renderer.dispose();}};
}
