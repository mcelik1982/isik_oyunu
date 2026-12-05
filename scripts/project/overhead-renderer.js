import {WORK_AREA} from './overhead-lab.js';
function starPath(ctx,p,r){ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,d=i%2?r*.46:r;ctx[i?'lineTo':'moveTo'](p.x+Math.cos(a)*d,p.y+Math.sin(a)*d);}ctx.closePath();}
export function drawTable(ctx,image){
 ctx.fillStyle='#101f2a';ctx.fillRect(0,0,1000,562.5);
 ctx.save();ctx.beginPath();ctx.roundRect(38,67,766,435,20);ctx.clip();ctx.drawImage(image,38,67,766,435);ctx.restore();
 ctx.strokeStyle='#8fa0a222';ctx.lineWidth=1;ctx.strokeRect(WORK_AREA.left,WORK_AREA.top,WORK_AREA.right-WORK_AREA.left,WORK_AREA.bottom-WORK_AREA.top);
 ctx.fillStyle='#a4b9c4';ctx.font='12px Segoe UI';ctx.fillText('DENEY MASASI · ÜSTTEN GÖRÜNÜM',52,539);
}
export function drawInstruments(ctx,experiment,selected,used=[],intensity=0,time=0,glow){
 const {source,star,mirrors,sourceAngle,lightOn}=experiment;
 // Shadows sit underneath slim silver reflecting surfaces; the optical segment
 // is exactly the same 56-unit line as the ray intersection calculation.
 mirrors.forEach((m,i)=>{
  ctx.save();ctx.translate(m.x,m.y);ctx.shadowColor='#0009';ctx.shadowBlur=9;ctx.shadowOffsetY=4;ctx.fillStyle='#244d79';ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  ctx.strokeStyle='#5f86b4';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,18,0,Math.PI*2);ctx.stroke();ctx.rotate(m.angle*Math.PI/180);
  const glass=ctx.createLinearGradient(0,-7,0,7);glass.addColorStop(0,'#faffff');glass.addColorStop(.38,'#a8d5e2');glass.addColorStop(.52,'#fff');glass.addColorStop(1,'#4d86a8');
  ctx.fillStyle='#132d51';ctx.beginPath();ctx.roundRect(-32,-8,64,16,4);ctx.fill();ctx.fillStyle=glass;ctx.fillRect(-28,-4,56,8);ctx.strokeStyle='#d7f6ff';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-28,0);ctx.lineTo(28,0);ctx.stroke();ctx.restore();
  ctx.fillStyle=used.includes(i)?'#abf2c6':'#cfdae3';ctx.font='bold 12px Segoe UI';ctx.textAlign='center';ctx.fillText(`${i+1}${used.includes(i)?' ✓':''}`,m.x,m.y+36);
 });
 ctx.save();ctx.translate(source.x,source.y);ctx.rotate(sourceAngle*Math.PI/180);ctx.shadowColor='#0008';ctx.shadowBlur=8;ctx.fillStyle='#364957';ctx.beginPath();ctx.roundRect(-47,-25,49,50,7);ctx.fill();ctx.shadowBlur=0;
 const metal=ctx.createLinearGradient(0,-22,0,22);metal.addColorStop(0,'#e1e5e6');metal.addColorStop(1,'#8996a0');ctx.fillStyle=metal;ctx.beginPath();ctx.roundRect(-44,-22,43,44,5);ctx.fill();ctx.fillStyle='#344653';for(let i=0;i<4;i++)ctx.fillRect(-35,-14+i*8,15,3);
 ctx.fillStyle=lightOn?'#fff2bd':'#526674';ctx.shadowColor='#ffdb80';ctx.shadowBlur=lightOn?17:0;ctx.fillRect(-2,-13,5,26);ctx.restore();
 ctx.save();ctx.shadowColor='#0008';ctx.shadowBlur=7;ctx.shadowOffsetY=4;starPath(ctx,star,23);ctx.fillStyle='#e7e3d5';ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.strokeStyle='#fff8e9';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
 if(intensity>.005){ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=intensity*(.94+.06*Math.sin(time/170));const w=170,h=w*glow.height/glow.width;ctx.drawImage(glow,star.x-w/2,star.y-h/2,w,h);ctx.shadowColor='#fff4c1';ctx.shadowBlur=22;starPath(ctx,star,23);ctx.fillStyle='#fffdea';ctx.fill();ctx.restore();}
 if(selected){const p=selected.type==='mirror'?mirrors[selected.index]:selected.type==='source'?source:star;ctx.save();ctx.strokeStyle='#fbe0a0';ctx.lineWidth=1.5;ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(p.x,p.y,selected.type==='source'?53:35,0,Math.PI*2);ctx.stroke();ctx.restore();}
 ctx.textAlign='left';
}
