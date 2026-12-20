(function () {
  'use strict';
  const moduleURL = new URL('./crystals-renderer.js', document.currentScript.src).href;
  const rotateZ=([x,y,z],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z];
  const rotateY=([x,y,z],a)=>[x*Math.cos(a)+z*Math.sin(a),y,-x*Math.sin(a)+z*Math.cos(a)];
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>{const n=Math.hypot(...a);return a.map(v=>v/n);};
const TAU=Math.PI*2;
const number=(s,k,d)=>Number(s[k]??d);
const sample=(seed,id,c)=>{const v=Math.sin(seed*73.9+(id+1)*127.1+c*311.7)*43758.5453;return (v-Math.floor(v))*2-1;};
// Clip each closed crystal to the shared ground plane, then close the cut.
function groundCrystal(vertices,faces){
 const out=[],polygons=[],ids=new Map(),rim=new Set();
 const index=p=>{if(Math.abs(p[1])<1e-8)p[1]=0;const key=p.map(v=>v.toFixed(8)).join(',');if(!ids.has(key)){ids.set(key,out.length);out.push(p);}const id=ids.get(key);if(p[1]===0)rim.add(id);return id;};
 for(const face of faces){
  const points=face.map(i=>vertices[i]),clipped=[];
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length],inside=a[1]>=0;
   if(inside)clipped.push(a.slice());
   if(inside!==(b[1]>=0)){const t=-a[1]/(b[1]-a[1]);clipped.push([a[0]+t*(b[0]-a[0]),0,a[2]+t*(b[2]-a[2])]);}
  }
  const poly=[...new Set(clipped.map(index))];if(poly.length>=3)polygons.push(poly);
 }
 if(rim.size>=3){const cap=[...rim],cx=cap.reduce((sum,i)=>sum+out[i][0],0)/cap.length,cz=cap.reduce((sum,i)=>sum+out[i][2],0)/cap.length;cap.sort((a,b)=>Math.atan2(out[a][2]-cz,out[a][0]-cx)-Math.atan2(out[b][2]-cz,out[b][0]-cx));polygons.push(cap);}
 return {vertices:out,faces:polygons};
}
function buildCrystals(s){
 const count=number(s,'crystal-count',7),seed=number(s,'crystal-seed',1),variation=number(s,'crystal-skew',35)/100;
 const maxHeight=2.6*number(s,'crystal-height',100)/100,drop=number(s,'crystal-height-drop',48)/100;
 const heightSamples=Array.from({length:count},(_,id)=>(sample(seed,id,1)+1)/2);
 const sampleMin=Math.min(...heightSamples),sampleRange=Math.max(...heightSamples)-sampleMin;
 // Seed chooses the footprint even at zero Variation, as in the original
 // generator. Variation adds stronger per-crystal changes to that arrangement.
 const clusterPhase=sample(seed,0,8)*Math.PI;
 const parts=[];
 for(let id=0;id<count;id++){
  const angle=clusterPhase+id*2.399963+sample(seed,id,9)*.3+sample(seed,id,4)*variation*Math.PI/3;
  const spread=number(s,'crystal-spread',28);
  const radial=id===0?0:(.35+.15*(id-1)/Math.max(count-2,1))*(1+sample(seed,id,10)*.25)*(1+sample(seed,id,5)*variation*.65);
  // Drop always sets the height falloff, including at zero Variation.
  // Variation changes the orderly falloff into a seeded, irregular pattern.
  const regularDrop=id/Math.max(count-1,1);
  const randomDrop=sampleRange===0?0:(heightSamples[id]-sampleMin)/sampleRange;
  const heightDrop=regularDrop*(1-variation)+randomDrop*variation;
  const height=maxHeight*(1-drop*heightDrop);
  const radius=.3*number(s,'crystal-girth',100)/100*(1+sample(seed,id,2)*variation*.35);
  const tip=height*number(s,'crystal-tip',28)/100*(1+sample(seed,id,3)*variation*.35),n=number(s,'crystal-faces',3)===2?4:6;
  const vertices=[],faces=[],phase=.15+sample(seed,id,7)*variation*Math.PI/n;
  const rim=Array.from({length:n},(_,i)=>[Math.cos(i*TAU/n+phase),Math.sin(i*TAU/n+phase)]);
  const shoulder=radius*(1+number(s,'crystal-bulge',0)/100);
  const rings=[[0,radius],[height-tip,shoulder]];
  for(const [y,r] of rings)for(const [x,z] of rim)vertices.push([x*r,y,z*r]);
  const m=rim.length,apex=vertices.push([0,height,0])-1;faces.push(Array.from({length:m},(_,i)=>i));
  for(let layer=0;layer<rings.length-1;layer++)for(let i=0;i<m;i++){const a=layer*m+i,j=layer*m+(i+1)%m;faces.push([a,a+m,j+m,j]);}
  for(let i=0;i<m;i++)faces.push([(rings.length-1)*m+i,apex,(rings.length-1)*m+(i+1)%m]);
  // Perturb each prism independently rather than tilting one perfect ring.
  // Cap local lean at 55 degrees so even the maximum overall Lean stays upright.
  const outward=(id===0?sample(seed,id,6)*variation*22:Math.max(0,Math.min(55,spread+sample(seed,id,6)*variation*32)))*Math.PI/180;
  // Same Rz(lean) * Ry(angle) * Rz(outward) order as Assets.
  const move=p=>rotateZ(rotateY(rotateZ(p,-outward),-angle),-number(s,'crystal-lean',0)*Math.PI/180);
  const moved=vertices.map(p=>{const v=move(p);return [v[0]+Math.cos(angle)*radial,v[1],v[2]+Math.sin(angle)*radial];});
  const direction=move([0,1,0]),axis={x:direction[0],y:direction[1],z:direction[2]};
  const extension=(Math.max(...moved.slice(0,m).map(p=>p[1]))+.001)/axis.y;
  for(let i=0;i<m;i++){moved[i][0]-=axis.x*extension;moved[i][1]-=axis.y*extension;moved[i][2]-=axis.z*extension;}
  // Small, stable tint differences are independent of the shape Variation control.
  const colorOffset=[sample(seed,id,11)*.008,sample(seed,id,12)*.06,sample(seed,id,13)*.035];
  parts.push({name:`Crystal ${id+1}`,region:'gem',colorOffset,...groundCrystal(moved,faces)});
 }
 return parts;
}

  const EPS=1e-7;
  const light=unit([-5,4,7]);
  function plane(polygon) {
    const normal=polygon.normal || unit(cross(sub(polygon.points[1],polygon.points[0]),sub(polygon.points[2],polygon.points[0])));
    return {normal,w:dot(normal,polygon.points[0])};
  }
  function split(polygon,p) {
    const distances=polygon.points.map(v=>dot(p.normal,v)-p.w);
    if(distances.every(v=>Math.abs(v)<EPS))return {same:polygon};
    if(distances.every(v=>v>=-EPS))return {front:polygon};
    if(distances.every(v=>v<=EPS))return {back:polygon};
    const front=[],back=[];
    for(let i=0;i<polygon.points.length;i++) {
      const j=(i+1)%polygon.points.length,a=polygon.points[i],b=polygon.points[j],da=distances[i],db=distances[j];
      if(da>=-EPS)front.push(a);
      if(da<=EPS)back.push(a);
      if((da>EPS&&db<-EPS)||(da<-EPS&&db>EPS)) {
        const point=a.map((v,k)=>v+(b[k]-v)*da/(da-db));
        front.push(point);back.push(point);
      }
    }
    const make=points=>({...polygon,points});
    return {front:front.length>=3?make(front):null,back:back.length>=3?make(back):null};
  }
  // The reference's BSP partitions crossings, rather than sorting centroids.
  // All input normals face the orthographic camera (+Z), so back-to-front
  // traversal is independent of eye position. Split edges are never outlined.
  function orderPolygons(polygons) {
    if(!polygons.length)return [];
    const root={polygons},work=[root];
    while(work.length) {
      const node=work.pop(),items=node.polygons;delete node.polygons;
      const chosen=items[0];node.plane=plane(chosen);node.same=[chosen];const front=[],back=[];
      for(let i=1;i<items.length;i++) {
        const sides=split(items[i],node.plane);
        if(sides.same)node.same.push(sides.same);
        if(sides.front)front.push(sides.front);
        if(sides.back)back.push(sides.back);
      }
      if(front.length){node.front={polygons:front};work.push(node.front);}
      if(back.length){node.back={polygons:back};work.push(node.back);}
    }
    const ordered=[],stack=[{node:root,visit:false}];
    while(stack.length) {
      const {node,visit}=stack.pop();
      if(visit){ordered.push(...node.same);continue;}
      if(node.front)stack.push({node:node.front,visit:false});
      stack.push({node,visit:true});
      if(node.back)stack.push({node:node.back,visit:false});
    }
    return ordered;
  }
  // Stronger yellows and oranges turn muddy, so the only one is a pale quartz.
  const COLORS=[
    '#a864dc','#8f6ce0','#b878d8','#6f78e8','#5b86e8','#4f95e0','#58a8e0',
    '#6cb4dc','#4cb4c8','#48b8b0','#52bc9c','#4cb880','#60b868','#d668c8',
    '#e070b0','#e6789c','#dc5c94','#d85c6c','#f2e8c8','#c85070'
  ];
  // Tint each crystal slightly in sRGB HSL, as Assets does, and return linear RGB.
  function partColor(part,hex) {
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    const max=Math.max(...rgb),min=Math.min(...rgb),d=max-min;
    let l=(max+min)/2,s=d/(1-Math.abs(2*l-1));
    let h=(max===rgb[0]?(rgb[1]-rgb[2])/d+6:max===rgb[1]?(rgb[2]-rgb[0])/d+2:(rgb[0]-rgb[1])/d+4)/6%1;
    const offset=part.colorOffset;
    h=(h+offset[0]+1)%1;s=Math.max(0,Math.min(1,s*(1+offset[1])));l=Math.max(0,Math.min(1,l+offset[2]));
    const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h*6)%2-1)),m=l-c/2;
    const sectors=[[c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x]];
    return sectors[Math.floor(h*6)].map(v=>{v+=m;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
  }
  function shade(base,factor) {
    return 'rgb('+base.map(v=>{v*=factor;return Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));}).join(',')+')';
  }
  const PITCH=25*Math.PI/180;
  function viewPoint(p,angle) {
    const [x,y,z]=rotateY(p,angle);
    return [x,y*Math.cos(PITCH)-z*Math.sin(PITCH),y*Math.sin(PITCH)+z*Math.cos(PITCH)];
  }
  function frame(width,height) {
    // Bound every yaw analytically from the capped generator (see README).
    const scale=Math.max(0,Math.min((width-6)/5.5,(height-6)/3.44));
    return {scale,cx:width/2,cy:height/2+1.08*scale};
  }
  function polygonsFor(parts,angle,scale) {
    const polygons=[];
    for(const part of parts) {
      const points=part.vertices.map(p=>viewPoint(p,angle)),base=part.color;
      for(const face of part.faces) {
        const vertices=face.map(i=>points[i]);
        const normal=plane({points:vertices}).normal;
        if(normal[2]<=EPS)continue;
        // These crystal faces are convex and planar: no triangulation diagonal
        // is needed (unlike the general concave meshes in geometry.js).
        polygons.push({points:vertices,normal,color:shade(base,.65+.95*Math.max(0,dot(normal,light)))});
      }
    }
    return polygons;
  }
  function render(parts,angle,width,height) {
    const fit=frame(width,height);
    if(fit.scale<=0)return '';
    return orderPolygons(polygonsFor(parts,angle,fit.scale)).map(p=>{
      const d='M'+p.points.map(v=>(fit.cx+v[0]*fit.scale).toFixed(4)+' '+(fit.cy-v[1]*fit.scale).toFixed(4)).join('L')+'Z';
      return `<path d="${d}" fill="${p.color}" stroke="${p.color}" stroke-width=".35" stroke-linejoin="round"/>`;
    }).join('');
  }
  function parseSettings(root) {
    try {return JSON.parse(root.dataset.pluginSettings || '{}');} catch(error) {return {};}
  }
  function boot(root) {
    if(!root || root.dataset.pluginBooted==='true')return;
    root.dataset.pluginBooted='true';
    parseSettings(root);
    const stage=root.querySelector('.crystals-stage'),button=root.querySelector('button');
    if(!stage)return;
    const inputs=Array.from(root.querySelectorAll('input[data-key]'));
    const state={'crystal-seed':1};
    let color=COLORS[0];
    let parts,angle=.35,pending=0,dirty=true,needsUpload=true,drag=null;
    let renderer=null,mode='loading',lostTimer=0;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('aria-hidden','true');
    function fallback() {
      clearTimeout(lostTimer);
      renderer?.dispose();renderer=null;
      mode='fallback';stage.replaceChildren(svg);schedule();
    }
    function draw() {
      pending=0;
      if(!root.isConnected){observer.disconnect();clearTimeout(lostTimer);renderer?.dispose();renderer=null;return;}
      if(dirty){
        parts=buildCrystals(state).map(part=>({...part,color:partColor(part,color)}));dirty=false;needsUpload=true;}
      const {width,height}=stage.getBoundingClientRect();
      if(mode==='fallback') {
        svg.setAttribute('viewBox',`0 0 ${width || 1} ${height || 1}`);
        svg.innerHTML=render(parts,angle,width,height);
      } else if(mode==='webgl' && width>0 && height>0) {
        try {
          if(needsUpload){renderer.update(parts);needsUpload=false;}
          renderer.draw(angle,width,height,frame(width,height));
          if(stage.firstChild!==renderer.canvas)stage.replaceChildren(renderer.canvas);
        } catch(error) { fallback(); }
      }
    }
    function schedule(){if(!pending)pending=requestAnimationFrame(draw);}
    for(const input of inputs) {
      state[input.dataset.key]=Number(input.value);
      input.addEventListener('input',()=>{state[input.dataset.key]=Number(input.value);dirty=true;schedule();});
    }
    if(button)button.addEventListener('click',()=>{
      state['crystal-seed']=(state['crystal-seed']+1+Math.floor(Math.random()*999999))%1000000;
      const others=COLORS.filter(c=>c!==color);
      color=others[Math.floor(Math.random()*others.length)];
      dirty=true;schedule();
    });
    stage.addEventListener('pointerdown',event=>{
      if(!event.isPrimary || event.button!==0)return;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,last:event.clientX,turning:event.pointerType!=='touch'};
      stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener('pointermove',event=>{
      if(!drag || event.pointerId!==drag.id)return;
      if(!drag.turning) {
        const dx=Math.abs(event.clientX-drag.x),dy=Math.abs(event.clientY-drag.y);
        if(dy>dx && dy>6){drag=null;return;}
        if(dx<6)return;
        drag.turning=true;
      }
      angle=(angle+(event.clientX-drag.last)*.012)%TAU;drag.last=event.clientX;schedule();
    });
    const end=()=>{drag=null;};
    stage.addEventListener('pointerup',end);
    stage.addEventListener('pointercancel',end);
    stage.addEventListener('lostpointercapture',end);
    stage.addEventListener('keydown',event=>{
      if(event.key!=='ArrowLeft' && event.key!=='ArrowRight')return;
      event.preventDefault();angle=(angle+(event.key==='ArrowLeft'?-.12:.12))%TAU;schedule();
    });
    const observer=new ResizeObserver(schedule);observer.observe(stage);schedule();
    import(moduleURL).then(({createRenderer})=>{
      if(!root.isConnected)return;
      renderer=createRenderer({
        lost() {
          clearTimeout(lostTimer);
          mode='lost';
          // Give the browser a chance to restore before switching to the SVG.
          lostTimer=setTimeout(fallback,2000);
        },
        restored() {clearTimeout(lostTimer);mode='webgl';dirty=true;schedule();}
      });
      mode='webgl';dirty=true;schedule();
    }).catch(fallback);
  }
  boot(document.getElementById('plugin_crystals'));
})();
