/* Amics La Canonja · vector PDF of the players' report (jsPDF primitives + embedded Barlow). */
(function(){
const C={navy:[8,22,56],navy2:[18,44,104],blue:[0,92,230],blueL:[200,220,252],blueS:[235,242,255],or:[255,102,0],orL:[255,214,186],orS:[255,243,234],
  green:[0,170,90],red:[232,44,60],ink:[12,22,42],grey:[96,110,132],grey2:[150,162,180],line:[222,228,238],bg:[246,248,251],white:[255,255,255]};
const mix=(c,a)=>c.map(v=>Math.round(255-(255-v)*a));
const pc=(a,b)=>b?Math.round(a*100/b)+'%':'—';
const vf=v=>(v>0?'+':'')+String(Math.round(v*100)/100).replace('.',',');
let fontsB64=null;
async function cargarFuentes(base){if(fontsB64)return fontsB64;const fs=['Barlow-Regular','Barlow-SemiBold','Barlow-Bold','BarlowCondensed-SemiBold','BarlowCondensed-Bold'];
  const b64=buf=>{let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
  fontsB64={};for(const f of fs){const r=await fetch(base+f+'.ttf');fontsB64[f]=b64(await r.arrayBuffer())}return fontsB64}
async function dataURL(src){const r=await fetch(src);const b=await r.blob();return await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.readAsDataURL(b)})}
window.informePDF=async function(M,opt){const {jsPDF}=window.jspdf;const fb=await cargarFuentes(opt.fonts||'lib/fonts/');const crest=await dataURL(opt.crest||'escudo.png');
  const doc=new jsPDF({unit:'mm',format:'a4',compress:true});
  for(const [k,v] of Object.entries(fb)){doc.addFileToVFS(k+'.ttf',v);doc.addFont(k+'.ttf',k,'normal')}
  const W=210,H=297,MX=14;
  const F=(f,sz,c)=>{doc.setFont(f,'normal');doc.setFontSize(sz);if(c)doc.setTextColor(...c)};
  const fill=c=>doc.setFillColor(...c),stroke=c=>doc.setDrawColor(...c);
  const tw=s=>doc.getTextWidth(String(s));
  const T=(s,x,y,o={})=>{s=String(s);let sz=doc.getFontSize();if(o.max){while(tw(s)>o.max&&sz>4){sz-=.25;doc.setFontSize(sz)}}doc.text(s,x,y,{align:o.align||'left',baseline:o.base||'alphabetic',charSpace:o.cs||0});if(o.max)doc.setFontSize(o.sz0||sz)};
  const fit=(s,f,sz,max)=>{F(f,sz);while(tw(s)>max&&sz>4){sz-=.25;doc.setFontSize(sz)}return sz};
  const caps=(s,x,y,sz,c,o={})=>{F('Barlow-SemiBold',sz,c);doc.text(String(s).toUpperCase(),x,y,{align:o.align||'left',charSpace:o.cs??.15})};
  const rr=(x,y,w,h,r,c,mode='F')=>{fill(c);doc.roundedRect(x,y,w,h,r,r,mode)};
  const poly=(pts,mode='S')=>{if(pts.length<2)return;const [x0,y0]=pts[0];const seg=[];for(let i=1;i<pts.length;i++)seg.push([pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]]);doc.lines(seg,x0,y0,[1,1],mode,mode!=='S')};
  const arc=(cx,cy,r,a0,a1,n=64)=>{const p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}return p};
  const qb=(p0,p1,p2,n=40)=>{const p=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;p.push([u*u*p0[0]+2*u*t*p1[0]+t*t*p2[0],u*u*p0[1]+2*u*t*p1[1]+t*t*p2[1]])}return p};
  const L=M.casa,izq=L?M.nos:M.riv,der=L?M.riv:M.nos,gI=L?M.g:M.rg,gD=L?M.rg:M.g,sc=(a,b)=>L?a+'-'+b:b+'-'+a;
  const pie=n=>{stroke(C.line);doc.setLineWidth(.25);doc.line(MX,H-12,W-MX,H-12);caps('Amics Handbol La Canonja · '+M.equipo+' · Informe para jugadores',MX,H-7.5,6.5,C.grey2);caps(n+' / 3',W-MX,H-7.5,6.5,C.grey2,{align:'right'})};
  const cab=()=>{doc.addImage(crest,'PNG',MX,9,6.4,8);F('Barlow-Bold',9,C.ink);const t=`${izq} ${gI}-${gD} ${der}`;T(t,MX+9,14.6,{max:120});F('Barlow-Regular',8,C.grey);caps(M.fecha,W-MX,14.6,7,C.or,{align:'right'});fill(C.navy);doc.rect(MX,19,W-2*MX,.7,'F')};
  const secT=(n,t,y,sub)=>{F('BarlowCondensed-Bold',8,C.or);doc.text(n,MX,y);F('BarlowCondensed-Bold',15,C.ink);doc.text(t,MX+6,y+.4);if(sub){F('Barlow-Regular',7.4,C.grey);doc.text(sub,MX,y+5)}return y+(sub?9:6)};
  // ===== PAGE 1 =====
  fill(C.navy);doc.rect(0,0,W,80,'F');
  fill(C.navy2);poly([[W*.62,0],[W,0],[W,80],[W*.46,80]],'F');
  fill(C.blue);poly([[W*.86,0],[W,0],[W,80],[W*.72,80]],'F');
  fill(C.or);doc.rect(0,80,W,2.2,'F');
  caps('Informe del partido',MX,12,7.5,[170,190,230],{cs:.45});caps(M.equipo+' · '+M.fecha,W-MX,12,7.5,[255,255,255],{align:'right',cs:.45});
  const team=(name,cx,our,lado)=>{const yb=our?50:40;if(our){doc.addImage(crest,'PNG',cx-9,19,18,22.5)}
    let sz=fit(name,'BarlowCondensed-Bold',17,62);const lines=sz<12?doc.splitTextToSize(name,62).slice(0,2):[name];if(lines.length>1){F('BarlowCondensed-Bold',13);sz=13}
    F('BarlowCondensed-Bold',sz,[255,255,255]);lines.forEach((l,i)=>doc.text(l,cx,yb+i*5,{align:'center'}));caps(lado,cx,yb+lines.length*5+.5,6.5,[170,190,230],{align:'center',cs:.5})};
  team(izq,46,L,'Local');team(der,164,!L,'Visitante');
  F('BarlowCondensed-Bold',66,[255,255,255]);doc.text(String(gI),98,47,{align:'right'});doc.text(String(gD),112,47);F('BarlowCondensed-Bold',50,C.or);doc.text(':',105,44,{align:'center'});
  caps('Descanso  '+(L?M.P[0][0]+' : '+M.P[0][1]:M.P[0][1]+' : '+M.P[0][0]),105,62,7.5,[200,212,236],{align:'center',cs:.45});
  const res=M.g>M.rg?['VICTORIA',C.green]:M.g<M.rg?['DERROTA',C.red]:['EMPATE',C.grey];
  F('Barlow-SemiBold',8.5);const bw=tw(res[0])+res[0].length*.45+10;rr(MX,89,bw,8,1.2,res[1]);caps(res[0],MX+5,94.4,8.5,C.white,{cs:.45});
  const dif=Math.abs(M.g-M.rg);let mt=-1e9,mk=0;M.tr.forEach((x,k)=>{if(x[0]-x[1]>mt){mt=x[0]-x[1];mk=k}});const lim=k=>Math.min(M.min,(k+1)*10);
  const fr=`${res[0][0]+res[0].slice(1).toLowerCase()} por ${dif} gol${dif===1?'':'es'}. Descanso ${sc(M.P[0][0],M.P[0][1])}, segunda parte ${sc(M.P[1][0],M.P[1][1])}.`+(M.tr.some(x=>x[0]||x[1])?` Mejor tramo: del ${mk*10}' al ${lim(mk)}' (${M.tr[mk][0]}-${M.tr[mk][1]}).`:'');
  F('Barlow-Regular',9,C.ink);doc.text(doc.splitTextToSize(fr,W-2*MX-bw-6),MX+bw+5,94.2);
  let y=106;const dest=[M.goleador&&['Máximo goleador',M.goleador.n,M.goleador.v+' goles'],M.mvp&&['Mejor valoración',M.mvp.n,vf(M.mvp.v)+' pts']].filter(Boolean);
  dest.forEach(([a,b,c],i)=>{const x=MX+i*92;fill(i?C.orS:C.blueS);doc.roundedRect(x,y-5,88,11,1.5,1.5,'F');fill(i?C.or:C.blue);doc.rect(x,y-5,1.4,11,'F');caps(a,x+5,y-.6,6.2,C.grey);F('BarlowCondensed-Bold',13,C.ink);T(b,x+5,y+4.2,{max:58});F('BarlowCondensed-Bold',13,i?C.or:C.blue);doc.text(c,x+84,y+3,{align:'right'})});
  // KPIs
  y=118;const kp=[['Acierto en tiro',pc(M.g,M.t),`${M.g}/${M.t} · rival ${pc(M.rg,M.rt)}`],['Paradas',pc(M.svOur,M.svOur+M.rg),`${M.svOur} · rival ${pc(M.svRiv,M.svRiv+M.g)}`],['Ataques con gol',M.pos.A.n?pc(M.pos.A.g,M.pos.A.n):'—',M.pos.A.n?`${M.pos.A.g}/${M.pos.A.n} · rival ${pc(M.pos.R.g,M.pos.R.n)}`:'sin datos'],['Goles de 7 m',String(M.g7),`de ${M.t7} lanzamientos`],['Pérdidas',String(M.per),`rival ${M.rper}`]];
  const kw=(W-2*MX)/5;kp.forEach(([a,b,c],i)=>{const x=MX+i*kw;rr(x+1,y,kw-2,21,1.6,C.bg);fill(C.blue);doc.rect(x+1,y,kw-2,1,'F');caps(a,x+4,y+6,6.2,C.grey);F('BarlowCondensed-Bold',22,C.navy);T(b,x+4,y+14.5,{max:kw-8});F('Barlow-Regular',6.8,C.grey);T(c,x+4,y+18.8,{max:kw-8})});
  // face to face
  y=secT('01','Cara a cara',148,'');F('Barlow-SemiBold',7.4,C.blue);doc.text(M.nos,MX,y+.5);F('Barlow-SemiBold',7.4,C.or);doc.text(M.riv,W-MX,y+.5,{align:'right'});y+=5;
  const tt=M.pos.tt;const rows=[['Goles',M.g,M.rg,1],['Lanzamientos',M.t,M.rt,1],['% de acierto',M.t?M.g/M.t*100:0,M.rt?M.rg/M.rt*100:0,1,1],['Paradas',M.svOur,M.svRiv,1],['% de paradas',M.svOur+M.rg?M.svOur/(M.svOur+M.rg)*100:0,M.svRiv+M.g?M.svRiv/(M.svRiv+M.g)*100:0,1,1],
    ['Ataques con gol',M.pos.A.n?M.pos.A.g/M.pos.A.n*100:0,M.pos.R.n?M.pos.R.g/M.pos.R.n*100:0,1,1],['Tiempo en ataque',tt?M.pos.A.s/tt*100:0,tt?M.pos.R.s/tt*100:0,1,1],['Goles de 7 m',M.g7,M.rg7,1],['Rebotes',M.reb,M.rreb,1],['1x1 ganados',M.d1g,M.rd1g,1],
    ['Faltas en ataque provocadas',M.pfa,M.rpfa,1],['Pérdidas',M.per,M.rper,0],['Exclusiones',M.dos,M.rdos,0],...(M.num?[['Goles en superioridad',M.num.sup.f,M.num.inf.c,1],['Goles en inferioridad',M.num.inf.f,M.num.sup.c,1]]:[])].filter(r=>r[1]||r[2]);
  const rh=Math.min(5.1,60/rows.length),cw=54,bx0=MX+13,bx1=105-cw/2-2,bx2=105+cw/2+2,bx3=W-MX-13;
  rows.forEach(([t,a,b,best,p],i)=>{const yy=y+i*rh,mx=Math.max(a,b)||1,gA=best?a>b:a<b,gB=best?b>a:b<a;const fv=v=>p?Math.round(v)+'%':String(v);
    if(i%2===0){fill(C.bg);doc.rect(MX,yy-3.4,W-2*MX,rh,'F')}
    F(gA?'BarlowCondensed-Bold':'BarlowCondensed-SemiBold',10.5,gA?C.blue:C.grey2);doc.text(fv(a),bx0-2,yy+.4,{align:'right'});
    F(gB?'BarlowCondensed-Bold':'BarlowCondensed-SemiBold',10.5,gB?C.or:C.grey2);doc.text(fv(b),bx3+2,yy+.4);
    const lw=bx1-bx0,la=lw*a/mx,lb=(bx3-bx2)*b/mx;fill(C.line);doc.roundedRect(bx0,yy-1.6,lw,2.6,1.3,1.3,'F');doc.roundedRect(bx2,yy-1.6,bx3-bx2,2.6,1.3,1.3,'F');
    if(la>0){fill(gA?C.blue:C.blueL);doc.roundedRect(bx1-la,yy-1.6,la,2.6,1.3,1.3,'F')}if(lb>0){fill(gB?C.or:C.orL);doc.roundedRect(bx2,yy-1.6,lb,2.6,1.3,1.3,'F')}
    caps(t,105,yy+.6,6.4,C.ink,{align:'center',cs:.3})});
  // evolution
  y=y+rows.length*rh+5;y=secT('02','Evolución del marcador',y,'Goles acumulados cada 10 minutos y parcial de cada tramo (nosotros − rival).'.replace('−','-'));
  {const n=M.tr.length,pts=[[0,0]];let a=0,b=0;M.tr.forEach(x=>{a+=x[0];b+=x[1];pts.push([a,b])});const top=Math.max(5,...pts.flat()),st=top>24?10:5,mx=Math.ceil(top/st)*st;
   const gh=Math.max(26,H-16-y-27),x0=MX+8,x1=W-MX-10,X=i=>x0+i*(x1-x0)/n,Y=v=>y+gh-v*(gh-4)/mx;
   doc.setLineWidth(.2);stroke(C.line);F('Barlow-Regular',6.6,C.grey2);for(let v=0;v<=mx;v+=st){doc.line(x0,Y(v),x1,Y(v));doc.text(String(v),x0-2,Y(v)+1,{align:'right'})}
   pts.forEach((p,i)=>doc.text(i*10+"'",X(i),y+gh+4.2,{align:'center'}));
   stroke(C.grey2);doc.setLineDashPattern([.6,1],0);doc.line(X(n/2),y,X(n/2),y+gh);doc.setLineDashPattern([],0);F('Barlow-SemiBold',6.4,C.grey);doc.text('DESCANSO',X(n/2)+1.5,y+3);
   const ln=(k,c)=>{doc.setLineWidth(.8);stroke(c);doc.setLineJoin('round');poly(pts.map((p,i)=>[X(i),Y(p[k])]));fill(C.white);doc.setLineWidth(.5);pts.forEach((p,i)=>{if(i)doc.circle(X(i),Y(p[k]),.9,'FD')})};
   ln(1,C.or);ln(0,C.blue);
   pts.forEach((p,i)=>{if(!i)return;F('Barlow-Bold',6.6,C.ink);doc.text(L?p[0]+'-'+p[1]:p[1]+'-'+p[0],X(i),Math.min(Y(p[0]),Y(p[1]))-2.4,{align:'center'})});
   const e=pts[n];F('BarlowCondensed-Bold',12,C.blue);const d0=Math.abs(Y(e[0])-Y(e[1]))<4?(e[0]>=e[1]?-2:2):0;doc.text(String(e[0]),x1+2,Y(e[0])+1.5+d0);F('BarlowCondensed-Bold',12,C.or);doc.text(String(e[1]),x1+2,Y(e[1])+1.5-d0);
   const by=y+gh+13,pm=Math.max(2,...M.tr.map(x=>Math.abs(x[0]-x[1]))),bw2=(x1-x0)/n*.46;stroke(C.grey2);doc.setLineWidth(.2);doc.line(x0,by,x1,by);
   M.tr.forEach((x,i)=>{const v=x[0]-x[1],h=Math.abs(v)*5.5/pm,cx=(X(i)+X(i+1))/2;fill(v>0?C.blue:v<0?C.or:C.grey2);if(h>0)doc.roundedRect(cx-bw2/2,v>0?by-h:by,bw2,h,.6,.6,'F');else doc.rect(cx-bw2/2,by-.3,bw2,.6,'F');
     F('Barlow-Bold',7,v>0?C.blue:v<0?C.or:C.grey);doc.text((v>0?'+':'')+v,cx,v>=0?by-h-1.2:by+h+3,{align:'center'});F('Barlow-Regular',6.2,C.grey2);doc.text(`${x[0]}-${x[1]}`,cx,by+(v<0?h+6.4:4.2),{align:'center'})})}
  pie(1);
  // ===== PAGE 2 =====
  doc.addPage();cab();y=secT('03','Mapa de lanzamiento',30,'Goles / lanzamientos por zona. Cuanto más intenso el círculo, más goles desde esa zona.');
  const court=(x,yy,w,lado)=>{const col=lado==='a'?C.blue:C.or,soft=lado==='a'?C.blueS:C.orS,h=w*.74;rr(x,yy,w,h,2,soft);
    const sx=v=>x+v*w/330,sy=v=>yy+v*h/244;fill(C.navy);doc.roundedRect(sx(140),sy(2),sx(190)-sx(140),1.8,.4,.4,'F');stroke(C.navy);doc.setLineWidth(.45);
    poly(qb([sx(50),sy(6)],[sx(50),sy(92)],[sx(165),sy(92)]).concat(qb([sx(165),sy(92)],[sx(280),sy(92)],[sx(280),sy(6)]).slice(1)));
    doc.setLineDashPattern([1.4,1.4],0);doc.setLineWidth(.35);poly(qb([sx(6),sy(6)],[sx(6),sy(150)],[sx(165),sy(150)]).concat(qb([sx(165),sy(150)],[sx(324),sy(150)],[sx(324),sy(6)]).slice(1)));doc.setLineDashPattern([],0);
    const pos={ei:[44,50],ed:[286,50],li:[72,166],ce:[165,204],ld:[258,166],pi:[165,122]};const Z=Object.fromEntries(M.zonas.map(z=>[z.k,lado==='a'?z.a:z.r]));const mx=Math.max(1,...Object.values(Z).map(q=>q.g));
    for(const [k,[px,py]] of Object.entries(pos)){const q=Z[k],cx=sx(px),cy=sy(py),r=w*.093,a=q.t?.22+.78*q.g/mx:0;fill(q.t?mix(col,a):C.white);stroke(q.t?col:C.line);doc.setLineWidth(.3);doc.circle(cx,cy,r,'FD');
      const tc=a>.55?C.white:C.ink,sc2=a>.55?[235,240,255]:C.grey;const nm=M.zonas.find(z=>z.k===k).t.replace(' izq.',' izq').replace(' der.',' der');
      F('Barlow-SemiBold',4.6,sc2);doc.text(nm.toUpperCase(),cx,cy-r*.42,{align:'center',charSpace:.15});F('BarlowCondensed-Bold',11,tc);doc.text(`${q.g}/${q.t}`,cx,cy+1.6,{align:'center'});F('Barlow-SemiBold',5.6,sc2);doc.text(q.t?pc(q.g,q.t):'—',cx,cy+r*.62,{align:'center'})}
    const cy2=yy+h+2.5,cw3=(w-4)/3;['7m','le','ca'].forEach((k,i)=>{const q=Z[k],cx=x+i*(cw3+2);rr(cx,cy2,cw3,10,1.4,C.white);stroke(C.line);doc.setLineWidth(.25);doc.roundedRect(cx,cy2,cw3,10,1.4,1.4,'S');fill(col);doc.rect(cx,cy2+1.5,.9,7,'F');
      caps(M.zonas.find(z=>z.k===k).t,cx+3,cy2+3.8,5.2,C.grey);F('BarlowCondensed-Bold',11,C.ink);doc.text(`${q.g}/${q.t}`,cx+3,cy2+8.4);F('Barlow-SemiBold',6.5,col);doc.text(q.t?pc(q.g,q.t):'—',cx+cw3-2.5,cy2+8.4,{align:'right'})});return h+13};
  const cw2=(W-2*MX-8)/2;F('BarlowCondensed-Bold',11,C.blue);T(M.nos,MX,y+1,{max:cw2});F('BarlowCondensed-Bold',11,C.or);T(M.riv,MX+cw2+8,y+1,{max:cw2});
  const ch=court(MX,y+3.5,cw2,'a');court(MX+cw2+8,y+3.5,cw2,'r');y+=ch+11;
  y=secT('04','Lanzadores',y,'');const tmx=Math.max(1,...M.tir.map(s=>s.t),...M.rtir.map(s=>s.t));
  const lanz=(x,arr,lado)=>{const col=lado==='a'?C.blue:C.or;let yy=y;F('BarlowCondensed-Bold',11,col);T(lado==='a'?M.nos:M.riv,x,yy,{max:cw2});yy+=4.5;
    const lg=lado==='a'?[['Gol',C.blue],['Parado',[120,165,240]],['Fuera / poste',[200,208,220]]]:[['Gol',C.or],['Fallado',C.orL]];let lx=x;F('Barlow-Regular',6.6,C.grey);lg.forEach(([t,c])=>{fill(c);doc.rect(lx,yy-2,2.4,2.4,'F');doc.text(t,lx+3.4,yy);lx+=tw(t)+8});yy+=4.5;
    const rh2=Math.min(5.2,64/Math.max(1,Math.max(M.tir.length,M.rtir.length)));
    arr.forEach(s=>{F('BarlowCondensed-Bold',9,C.grey);doc.text(String(s.d),x+5,yy,{align:'right'});F('Barlow-SemiBold',7.6,C.ink);T(s.n||'',x+7,yy,{max:27});
      const bx=x+36,bwid=cw2-36-19;fill(C.bg);doc.rect(bx,yy-2.4,bwid,3,'F');let cx=bx;const segs=lado==='a'?[[s.g,C.blue],[s.par,[120,165,240]],[s.fue,[200,208,220]]]:[[s.g,C.or],[s.t-s.g,C.orL]];
      segs.forEach(([v,c])=>{if(v>0){const w2=bwid*v/tmx;fill(c);doc.rect(cx,yy-2.4,w2,3,'F');cx+=w2}});F('BarlowCondensed-Bold',9.5,C.ink);doc.text(`${s.g}/${s.t}`,x+cw2-8.5,yy,{align:'right'});F('Barlow-SemiBold',6.8,col);doc.text(pc(s.g,s.t),x+cw2,yy,{align:'right'});yy+=rh2});
    if(!arr.length){F('Barlow-Regular',7.5,C.grey);doc.text('Sin lanzamientos.',x,yy)}return yy};
  const ya=lanz(MX,M.tir,'a'),yb=lanz(MX+cw2+8,M.rtir,'r');y=Math.max(ya,yb)+5;
  y=secT('05','Porteros',y,'Paradas sobre lanzamientos a portería recibidos.');
  const ring=(cx,cy,g,col)=>{const r=9,f=g.t?g.p/g.t:0;doc.setLineWidth(2.4);stroke(C.line);doc.circle(cx,cy,r,'S');if(f>0){stroke(col);doc.setLineCap('round');poly(arc(cx,cy,r,-Math.PI/2,-Math.PI/2+2*Math.PI*f,Math.max(8,Math.round(80*f))));doc.setLineCap('butt')}
    F('BarlowCondensed-Bold',14,C.ink);doc.text(g.t?Math.round(f*100)+'%':'—',cx,cy+2,{align:'center'});F('BarlowCondensed-Bold',9.5,C.ink);T(g.n,cx,cy+r+6,{align:'center',max:36});F('Barlow-Regular',6.4,C.grey);doc.text(`${g.p} paradas de ${g.t}`+(g.t7?` · 7 m ${g.p7}/${g.t7}`:''),cx,cy+r+9.8,{align:'center'})};
  const rg=M.rgks.length?M.rgks:[{n:M.riv,p:M.svRiv,t:M.svRiv+M.g,p7:0,t7:0}];const all=[...M.gks.map(g=>[g,C.blue]),...rg.map(g=>[g,C.or])];const gw=Math.min(40,(W-2*MX)/Math.max(1,all.length));const gx0=105-gw*all.length/2+gw/2;
  all.forEach(([g,c],i)=>ring(gx0+i*gw,y+10,g,c));if(M.gks.length&&rg.length){stroke(C.line);doc.setLineWidth(.25);const sx2=gx0+(M.gks.length-.5)*gw;doc.line(sx2,y,sx2,y+28)}y+=34;
  if(M.pos.A.n||M.pos.R.n){y=secT('06','Ataques y posesión',y,'');const P2=M.pos,k4=[['Ataques',`${P2.A.n} - ${P2.R.n}`,'nuestros - rival'],['Tiempo atacando',mm(P2.A.s),pc(P2.A.s,P2.tt)+' del partido'],['Tiempo defendiendo',mm(P2.R.s),pc(P2.R.s,P2.tt)+' del partido'],['Duración media',(P2.A.n?Math.round(P2.A.s/P2.A.n):0)+' s','rival '+(P2.R.n?Math.round(P2.R.s/P2.R.n):0)+' s']];
    const kw4=(W-2*MX)/4;k4.forEach(([a,b,c],i)=>{const x=MX+i*kw4;rr(x+1,y,kw4-2,20,1.6,C.bg);fill(C.or);doc.rect(x+1,y,kw4-2,1,'F');caps(a,x+4,y+6,6.2,C.grey);F('BarlowCondensed-Bold',19,C.navy);T(b,x+4,y+13.6,{max:kw4-8});F('Barlow-Regular',6.6,C.grey);doc.text(c,x+4,y+17.6)})}
  pie(2);
  // ===== PAGE 3 =====
  doc.addPage();cab();y=secT('07','Estadística individual',30,'Ordenada por valoración. El color marca los valores más altos de cada columna; en rojo, lo que resta.');
  const cols=[['Goles','g'],['Lanz.','t'],['%','pct','p'],['Goles|7 m','g7'],['Asist.','asi'],['Robos','rob'],['Rebo-|tes','reb'],['1x1|gan.','d1g'],['1x1|perd.','d1p','n'],['Prov.|7 m','p7'],["Prov.|2'",'p2'],['Prov.|falta','pfa'],['Pérd.','per','n'],["2'",'dos','n']];
  const val=(s,k)=>k==='pct'?(s.t?s.g/s.t*100:null):(s[k]||0);
  const x0=MX,wD=8,wN=36,wV=13,wc=(W-2*MX-wD-wN-wV)/cols.length,rh3=Math.min(7,150/Math.max(1,M.jug.length));
  fill(C.navy);doc.rect(x0,y,W-2*MX,9,'F');F('Barlow-SemiBold',5.8,C.white);doc.text('#',x0+wD/2,y+5.6,{align:'center'});doc.text('JUGADOR',x0+wD+1.5,y+5.6);doc.text('VALOR.',x0+wD+wN+wV/2,y+5.6,{align:'center'});
  cols.forEach(([t],i)=>{const cx=x0+wD+wN+wV+i*wc+wc/2;const ls=t.toUpperCase().split('|');ls.forEach((l,k)=>doc.text(l,cx,y+(ls.length>1?4+k*2.8:5.6),{align:'center'}))});y+=9;
  const mxs=cols.map(([,k])=>Math.max(0,...M.jug.map(s=>val(s,k)??0)));
  M.jug.forEach((s,r)=>{const yy=y+r*rh3;if(r%2){fill(C.bg);doc.rect(x0,yy,W-2*MX,rh3,'F')}const cy=yy+rh3/2+1.3;
    F('BarlowCondensed-Bold',9.5,C.grey);doc.text(String(s.d),x0+wD/2,cy,{align:'center'});F('Barlow-SemiBold',8,C.ink);T(s.n,x0+wD+1.5,cy,{max:wN-2.5});
    const v=s.v,vc=v>0?C.blue:v<0?C.red:C.grey2;rr(x0+wD+wN+1.5,yy+1,wV-3,rh3-2,1,vc);F('BarlowCondensed-Bold',9.5,C.white);T(vf(v),x0+wD+wN+wV/2,cy,{align:'center',max:wV-4});
    cols.forEach(([,k,t],i)=>{const cx=x0+wD+wN+wV+i*wc;const v2=val(s,k);if(v2==null){F('Barlow-Regular',8,C.grey2);doc.text('—',cx+wc/2,cy,{align:'center'});return}
      if(v2>0){const a=.25+.75*v2/(mxs[i]||1);fill(mix(t==='n'?C.red:C.blue,a));doc.rect(cx+.4,yy+.6,wc-.8,rh3-1.2,'F');F('BarlowCondensed-Bold',9.5,a>.6?C.white:C.ink)}else F('Barlow-Regular',8,[190,198,210]);
      if(t==='p')doc.setFontSize(8.2);doc.text(t==='p'?Math.round(v2)+'%':String(v2),cx+wc/2,cy,{align:'center'})})});
  y+=M.jug.length*rh3;stroke(C.navy);doc.setLineWidth(.3);doc.line(x0,y,W-MX,y);y+=5;
  F('Barlow-Regular',6.8);const lg=doc.splitTextToSize("Gol de 7 m +0,25 · Provoca 7 m +1 · Provoca falta en ataque +0,5 · Provoca 2' +1 · Asistencia +0,25 · 1x1 ganado +0,5 · 1x1 perdido -0,5 · Robo +1 · Rebote +0,5 · Pérdida -0,5 · Cada exclusión 2' -1 · Roja directa -5 · Eficiencia de lanzamiento: del 81 al 100% +2, del 71 al 80% +1,5, del 51 al 70% +1, del 26 al 50% +0,5, 25% o menos 0.",W-2*MX-8),lh=9.5+lg.length*2.9;
  fill(C.orS);doc.rect(MX,y,W-2*MX,lh,'F');fill(C.or);doc.rect(MX,y,1.2,lh,'F');F('Barlow-Bold',7.4,C.ink);doc.text('Cómo se calcula la valoración',MX+4,y+4.6);F('Barlow-Regular',6.8,C.grey);
  doc.text(lg,MX+4,y+8.4,{lineHeightFactor:1.2});y+=lh+8;
  if(M.rjug.length&&y<H-40){y=secT('08',M.riv,y,'');const rc=[['Goles','g'],['Lanz.','t'],['%','pct'],['Goles 7 m','g7'],['Rebotes','reb'],['1x1 gan.','d1g'],['1x1 perd.','d1p'],['Prov. falta','pfa'],['Pérd.','per'],["2'",'dos']];
    const wc2=(W-2*MX-wD-wN)/rc.length,rh4=Math.min(6,(H-24-y-8)/Math.max(1,M.rjug.length));fill(C.or);doc.rect(x0,y,W-2*MX,7,'F');F('Barlow-SemiBold',5.8,C.white);doc.text('#',x0+wD/2,y+4.6,{align:'center'});doc.text('JUGADOR',x0+wD+1.5,y+4.6);
    rc.forEach(([t],i)=>doc.text(t.toUpperCase(),x0+wD+wN+i*wc2+wc2/2,y+4.6,{align:'center'}));y+=7;
    M.rjug.forEach((s,r)=>{const yy=y+r*rh4;if(r%2){fill(C.bg);doc.rect(x0,yy,W-2*MX,rh4,'F')}const cy=yy+rh4/2+1.2;F('BarlowCondensed-Bold',9,C.grey);doc.text(String(s.d),x0+wD/2,cy,{align:'center'});F('Barlow-SemiBold',7.6,C.ink);T(s.n||'',x0+wD+1.5,cy,{max:wN-2.5});
      rc.forEach(([,k],i)=>{const v=val(s,k);F(k==='g'?'BarlowCondensed-Bold':'Barlow-Regular',k==='g'?9.5:7.8,v?C.ink:[190,198,210]);doc.text(v==null?'—':k==='pct'?Math.round(v)+'%':String(v),x0+wD+wN+i*wc2+wc2/2,cy,{align:'center'})})});
    y+=M.rjug.length*rh4;stroke(C.or);doc.line(x0,y,W-MX,y)}
  pie(3);return doc};
const mm=s=>{s=Math.round(s||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
})();
