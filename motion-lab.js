(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const rig = document.querySelector('#rig');
  const stack = document.querySelector('.stack');
  const labels = [...document.querySelectorAll('.name,.intro em,.stack dt')];
  const targets = [...document.querySelectorAll('.spark,#surprise,.stack summary,.contact h2,.signature')];
  const canvas = document.createElement('canvas');
  canvas.className = 'motion-field';
  canvas.setAttribute('aria-hidden','true');
  const ctx = canvas.getContext('2d');
  if (!ctx || !rig) return;
  document.body.append(canvas);
  const small = matchMedia('(max-width: 720px)');
  let clouds = [], start = 0, last = 0, frame = 0, activeUntil = 0;
  let width, height, color, previousY = scrollY, inertia = 0;
  const pointer = {x:-1000,y:-1000};
  const springs = targets.map(node => ({node,x:0,y:0,vx:0,vy:0}));
  const clamp = n => Math.max(0,Math.min(1,n));
  function resize(){
    width = innerWidth;
    height = innerHeight;
    const density = Math.min(devicePixelRatio,small.matches ? 1.5 : 2);
    canvas.width = width*density;
    canvas.height = height*density;
    ctx.setTransform(density,0,0,density,0,0);
    clouds = [];
  }
  function assemble(node,delay){
    const box = node.getBoundingClientRect();
    if (!box.width || !box.height || box.bottom<0 || box.top>height) return;
    const style = getComputedStyle(node);
    const stamp = document.createElement('canvas');
    stamp.width = Math.ceil(box.width)+6;
    stamp.height = Math.ceil(box.height)+6;
    const ink = stamp.getContext('2d',{willReadFrequently:true});
    ink.font = [style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(' ');
    ink.letterSpacing = style.letterSpacing;
    ink.textBaseline = 'middle';
    ink.fillText(node.textContent.trim(),2,box.height/2+2);
    const pixels = ink.getImageData(0,0,stamp.width,stamp.height).data;
    const points = [];
    const step = small.matches ? 2 : 1;
    for(let y=0;y<stamp.height;y+=step){
      for(let x=0;x<stamp.width;x+=step){
        if(pixels[(y*stamp.width+x)*4+3]<95)continue;
        const seed = Math.random();
        points.push({x:x-2,y:y-2,seed,angle:seed*6.283+3*x/stamp.width});
      }
    }
    clouds.push({node,points,at:performance.now()+delay});
  }
  function wake(duration=1100){
    if(reduced.matches || document.hidden || !start)return;
    activeUntil=Math.max(activeUntil,performance.now()+duration);
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    const dt=Math.min(.04,(now-last)/1000);
    last=now;
    ctx.clearRect(0,0,width,height);
    const box=rig.getBoundingClientRect();
    const x=box.left+box.width*.5, y=box.top+box.height*.5;
    const radius=Math.max(42,box.width*.66);
    const age=(now-start)/1000;
    const scroll=scrollY;
    inertia+=(Math.max(-1,Math.min(1,(scroll-previousY)/24))-inertia)*(1-Math.exp(-dt*12));
    previousY=scroll;
    const progress=clamp(scroll/Math.max(1,root.scrollHeight-height));
    const geometry=springs.map(item=>item.node.getBoundingClientRect());
    const anchors=clouds.map(cloud=>cloud.node.getBoundingClientRect());
    springs.forEach((item,i)=>{
      const b=geometry[i];
      const dx=x-b.left-b.width/2,dy=y-b.top-b.height/2;
      const proximity=clamp(1-Math.hypot(dx,dy)/(radius*2.25));
      const px=pointer.x-b.left-b.width/2,py=pointer.y-b.top-b.height/2;
      const pull=clamp(1-Math.hypot(px,py)/115);
      const tx=px*pull*.16+dx*proximity*.022;
      const ty=py*pull*.16+dy*proximity*.022+inertia*(i+1)*1.5;
      item.vx+=((tx-item.x)*155-22*item.vx)*dt;
      item.vy+=((ty-item.y)*155-22*item.vy)*dt;
      item.x+=item.vx*dt;
      item.y+=item.vy*dt;
      item.node.style.setProperty('--mx',item.x.toFixed(2)+'px');
      item.node.style.setProperty('--my',item.y.toFixed(2)+'px');
      item.node.style.setProperty('--shine',Math.round(65*proximity+20*pull)+'%');
    });
    // Refract the dust field radially at the projected shell boundary.
    ctx.fillStyle=color;
    for(let i=0;i<(small.matches?55:105);i++){
      const z=.25+.75*((i*.618034)%1);
      let px=(i*.754877%1)*width;
      let py=(i*.56984%1)*height-progress*z*height*.22;
      if(py<0)py+=height;
      const dx=px-x,dy=py-y,d=Math.hypot(dx,dy)/radius;
      const lens=Math.exp(-Math.pow((d-.7)/.19,2));
      const shift=lens*(.11+.035*Math.sin(age*4+i));
      px+=dx*shift;
      py+=dy*shift;
      ctx.globalAlpha=(.08+.46*lens)*z*clamp(age*2);
      ctx.fillRect(px,py,1.5*z,1.5*z+Math.abs(inertia)*12*z);
    }
    clouds.forEach(({points,at},index)=>{
      const t=(now-at)/1050;
      if(t<0 || t>1)return;
      const b=anchors[index];
      for(const p of points){
        const u=clamp((t-.19*p.seed)/.63);
        const travel=(1-u)**3;
        const angle=p.angle+travel*2.4;
        const length=travel*(24+90*p.seed);
        ctx.globalAlpha=clamp(t*6)*clamp((1-t)*4)*(.28+.52*p.seed);
        ctx.fillRect(b.left+p.x+length*Math.cos(angle),b.top+p.y+length*Math.sin(angle),1.2,1.2);
      }
    });
    clouds=clouds.filter(c=>now-c.at<1050);
    ctx.globalAlpha=1;
    if(now<activeUntil || clouds.length)frame=requestAnimationFrame(draw);
    else ctx.clearRect(0,0,width,height);
  }
  function begin(){
    if(reduced.matches)return;
    resize();
    start=performance.now();
    color=getComputedStyle(root).getPropertyValue('--accent').trim() || '#91dfff';
    root.classList.add('motion-live');
    labels.slice(0,2).forEach((node,i)=>assemble(node,100*i));
    wake(1550);
  }
  window.addEventListener('openingend',begin,{once:true});
  stack.addEventListener('toggle',()=>{
    if(!start || reduced.matches)return;
    clouds=clouds.filter(c=>!stack.contains(c.node));
    if(stack.open)labels.slice(2).forEach((node,i)=>assemble(node,i*85));
    wake(1450);
  });
  window.addEventListener('scroll',()=>wake(),{passive:true});
  window.addEventListener('resize',()=>{if(start){resize();wake()}});
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'){pointer.x=e.clientX;pointer.y=e.clientY}
    wake();
  },{passive:true});
  document.addEventListener('pointerleave',()=>{pointer.x=pointer.y=-1000;wake()});
  reduced.addEventListener('change',()=>{
    if(!reduced.matches)return begin();
    cancelAnimationFrame(frame);
    frame=start=0;
    root.classList.remove('motion-live');
    ctx.clearRect(0,0,width,height);
  });
})();