const TAU=Math.PI*2;
function poly(ctx,points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.8;ctx.stroke();}}
function ellipse(ctx,x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=fill;ctx.fill();}
function rounded(w,h,r){const points=[];for(const [x,y,start] of [[w/2-r,h-r,0],[-w/2+r,h-r,90],[-w/2+r,r,180],[w/2-r,r,270]])for(let i=0;i<=8;i++){const a=(start+i*90/8)*Math.PI/180;points.push([x+Math.cos(a)*r,y+Math.sin(a)*r]);}return points;}
export function drawMirror(ctx,mirror,home,angle){
 const w=home.rect[2]*.7,h=home.rect[3]*.78,base=home.rect[1]+home.rect[3]-8+mirror.y-home.y;
 const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 const project=([u,z],depth=0)=>({x:mirror.x+c*u-s*depth,y:base+s*u*.23+c*depth*.23-z-14});
 ctx.save();ctx.shadowColor='#0006';ctx.shadowBlur=8;ellipse(ctx,mirror.x,base+2,w*.62,10,'#0004');ctx.shadowBlur=0;
 const foot=ctx.createLinearGradient(mirror.x,base-10,mirror.x,base+7);foot.addColorStop(0,'#8cb8f5');foot.addColorStop(.25,'#326abf');foot.addColorStop(1,'#123c79');
 ellipse(ctx,mirror.x,base,w*.62,10,foot);ellipse(ctx,mirror.x,base-5,w*.59,8,'#366caf');
 poly(ctx,[{x:mirror.x-5,y:base-5},{x:mirror.x+5,y:base-5},{x:mirror.x+6,y:base-40},{x:mirror.x-6,y:base-40}],'#23559a','#79a3dc');
 const contour=rounded(w,h,7),front=contour.map(p=>project(p,3)),back=contour.map(p=>project(p,-3));
 for(let i=0;i<contour.length;i++){const j=(i+1)%contour.length;poly(ctx,[front[i],back[i],back[j],front[j]],i<18?'#184681':'#4d89d2');}
 const rim=ctx.createLinearGradient(mirror.x-w/2,base-h,mirror.x+w/2,base);rim.addColorStop(0,'#8abafd');rim.addColorStop(.23,'#3b7bcc');rim.addColorStop(1,'#123c83');poly(ctx,front,rim,'#b6d2fb');
 const glass=rounded(w-10,h-11,4).map(([u,z])=>project([u,z+5],3.4));
 const silver=ctx.createLinearGradient(mirror.x-w/2,base-h,mirror.x+w/2,base);silver.addColorStop(0,'#eef5fb');silver.addColorStop(.16,'#a5b4c5');silver.addColorStop(.46,'#eef3f8');silver.addColorStop(.55,'#b8c4d3');silver.addColorStop(1,'#6e8298');poly(ctx,glass,silver,'#f3f8ff');
 ctx.save();ctx.beginPath();glass.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();ctx.globalAlpha=.38;ctx.strokeStyle='white';ctx.lineWidth=7;const offset=Math.sin(a)*20;ctx.beginPath();ctx.moveTo(mirror.x-35+offset,base-h-12);ctx.lineTo(mirror.x+28+offset,base+10);ctx.stroke();ctx.restore();
 for(const side of [-1,1]){const p=project([side*(w/2+3),h*.52]);const knob=ctx.createRadialGradient(p.x-1,p.y-2,1,p.x,p.y,5);knob.addColorStop(0,'#fcffff');knob.addColorStop(.45,'#9daab7');knob.addColorStop(1,'#4b5b70');ellipse(ctx,p.x,p.y,4.5,7,knob);}
 ctx.restore();
}
export function drawSource(ctx,source,home,angle,lightOn){
 const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),w=home.rect[2]*.84,h=home.rect[3]*.65,d=34;
 const p=(x,y,z)=>({x:source.x+c*x-s*y,y:source.y+(s*x+c*y)*.24-z});
 const faces=[
  {v:[p(-w,-d/2,-h/2),p(0,-d/2,-h/2),p(0,-d/2,h/2),p(-w,-d/2,h/2)],color:'#7c8792'},
  {v:[p(-w,d/2,-h/2),p(0,d/2,-h/2),p(0,d/2,h/2),p(-w,d/2,h/2)],color:'#d0d6dc'},
  {v:[p(-w,-d/2,h/2),p(0,-d/2,h/2),p(0,d/2,h/2),p(-w,d/2,h/2)],color:'#edf1f4'},
  {v:[p(-w,-d/2,-h/2),p(-w,d/2,-h/2),p(-w,d/2,h/2),p(-w,-d/2,h/2)],color:'#5c6978'},
  {v:[p(0,-d/2,-h/2),p(0,d/2,-h/2),p(0,d/2,h/2),p(0,-d/2,h/2)],color:'#394755'}
 ];
 ctx.save();ctx.shadowColor='#0005';ctx.shadowBlur=9;poly(ctx,[p(-w-5,-d/2-5,-h/2-9),p(5,-d/2-5,-h/2-9),p(5,d/2+5,-h/2-9),p(-w-5,d/2+5,-h/2-9)],'#41515f');ctx.shadowBlur=0;
 faces.sort((a,b)=>a.v.reduce((s,p)=>s+p.y,0)-b.v.reduce((s,p)=>s+p.y,0)).forEach(f=>poly(ctx,f.v,f.color,'#7d8b98'));
 const lens=[p(.5,-d/2+4,-h/2+6),p(.5,d/2-4,-h/2+6),p(.5,d/2-4,h/2-6),p(.5,-d/2+4,h/2-6)];
 ctx.shadowColor='#ffe0a0';ctx.shadowBlur=lightOn?14:0;poly(ctx,lens,lightOn?'#fff3bf':'#76818c','#d9dee3');ctx.shadowBlur=0;
 for(let i=0;i<3;i++){const left=p(-w*.82,d/2+.3,h*.22-i*10),right=p(-w*.48,d/2+.3,h*.22-i*10);ctx.strokeStyle='#40505e';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(left.x,left.y);ctx.lineTo(right.x,right.y);ctx.stroke();}
 ctx.restore();
}
export function drawNative(ctx,image,shape,object){ctx.save();ctx.translate(object.x-shape.x,object.y-shape.y);ctx.beginPath();shape.polygon.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();ctx.drawImage(image,0,0,1000,562.5);ctx.restore();}
export function makeLocalPatch(clean,shape,extra=[]){
 const layer=document.createElement('canvas');layer.width=2000;layer.height=1125;const c=layer.getContext('2d');c.setTransform(2,0,0,2,0,0);const rectangles=[shape.rect,...extra];
 c.save();c.beginPath();rectangles.forEach(r=>c.rect(...r));c.clip();c.filter='blur(5px)';c.fillStyle='white';rectangles.forEach(([x,y,w,h])=>c.fillRect(x+4,y+4,w-8,h-8));c.restore();c.globalCompositeOperation='source-in';c.drawImage(clean,0,0,1000,562.5);return layer;
}
export function drawStarGlow(ctx,image,star,shape,home,intensity,time){
 if(intensity<.005)return;const w=home.rect[2],h=home.rect[3],pulse=.94+Math.sin(time/170)*.06;
 ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=intensity*pulse;
 // The halo is larger than the prop. The white-hot core follows the actual
 // receiving star, and is independent of task acceptance or old mirror slots.
 const glowWidth=w*2.9,glowHeight=glowWidth*image.height/image.width;
 ctx.drawImage(image,star.x-glowWidth/2,star.y-glowHeight/2,glowWidth,glowHeight);
 ctx.globalAlpha=intensity*.8;ctx.shadowColor='#fff3c0';ctx.shadowBlur=18;ctx.fillStyle='#fffbe9';ctx.beginPath();shape.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill();
 ctx.restore();
}
