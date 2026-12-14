import * as T from './vendor/three.module.js';
import photos from './photos.js';
import {screenVertex, sky, pointsVertex, pointsFragment, apex, composite} from './shaders.js';

const canvas = document.querySelector('#winter');
try { start(); } catch (error) {
  document.querySelector('#error').hidden = false;
  console.error(error);
}

function start() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 650;
  const renderer = new T.WebGLRenderer({canvas, alpha:false, antialias:false, powerPreference:'high-performance'});
  renderer.autoClear = false;
  renderer.setClearColor(0x000000);
  const scene = new T.Scene();
  const tree = new T.Group();
  scene.add(tree);
  const camera = new T.PerspectiveCamera(36, 1, .1, 70);
  const screenCamera = new T.Camera();
  const screenPlane = new T.PlaneGeometry(2,2);
  const layer = (fragmentShader, uniforms, options={}) => new T.ShaderMaterial({
    vertexShader:screenVertex, fragmentShader, uniforms, depthTest:false, depthWrite:false, ...options
  });
  const screenQuad = new T.Mesh(screenPlane);
  const drawScreen = material => {
    screenQuad.material = material;
    renderer.render(screenQuad,screenCamera);
  };
  const air = layer(sky,{time:{value:0},intro:{value:0},aspect:{value:1}});
  const glowTarget = new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const bloom = layer(composite.replace('vec4(color*dim,1.)','vec4(max(color-0.017,0.)*dim,1.)'),{
    buffer:{value:glowTarget.texture},stepUV:{value:new T.Vector2()},dim:{value:.28}
  },{transparent:true,blending:T.AdditiveBlending});

  const tau = Math.PI*2;
  const verticalScale=.91, radialScale=1.065;
  const clamp = T.MathUtils.clamp;
  const ease = (a,b,x) => T.MathUtils.smoothstep(x,a,b);
  const random = Math.random;
  const palette = ['#58dbbd','#6dfacc','#438acb','#78d9f5','#c5f2ff'].map(c=>new T.Color(c).convertLinearToSRGB());
  const uniforms = {time:{value:0},intro:{value:0},pixel:{value:1}};
  function cloud(parent,count,mode,sample,glow=false) {
    const positions = new Float32Array(count*3);
    const seeds = new Float32Array(count*4);
    const colors = new Float32Array(count*3);
    for(let i=0;i<count;i++){
      const s=random(), k=random();
      const [x,y,z,opacity,flare] = sample(s,k);
      positions.set(mode<1.5 ? [x*radialScale,y*verticalScale,z*radialScale] : [x,y,z],i*3);
      seeds.set([s,k,opacity,flare],i*4);
      const colorIndex = random()*(palette.length-1);
      palette[Math.floor(colorIndex)].clone().lerp(palette[Math.ceil(colorIndex)],colorIndex%1).toArray(colors,i*3);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(positions,3));
    geometry.setAttribute('seed',new T.BufferAttribute(seeds,4));
    geometry.setAttribute('tint',new T.BufferAttribute(colors,3));
    const material = new T.ShaderMaterial({vertexShader:pointsVertex,fragmentShader:pointsFragment,
      uniforms:{...uniforms,mode:{value:mode}},transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    const points = new T.Points(geometry,material);
    points.frustumCulled=false;
    if(glow) points.layers.enable(1);
    parent.add(points);
    return geometry;
  }

  function branchRadius(u,a) {
    const tier = ((u*8.2+.07*Math.sin(a*3+u*19))%1+1)%1;
    const skirt = .70+.30*Math.exp(-tier*3.5);
    const tips = .90+.08*Math.sin(a*7+u*57)+.07*Math.sin(a*13-u*45);
    return .09+2.04*Math.pow(1-u,.93)*skirt*tips;
  }
  const treeCount=mobile?34000:62000;
  const body=cloud(tree,treeCount,0,(s,k)=>{
    const u=random()<.12?.76+.24*random():Math.pow(random(),1.17), a=random()*tau;
    const r=branchRadius(u,a)*(random()<.84?.7+.3*Math.pow(random(),.38):Math.sqrt(random()));
    return [r*Math.cos(a),-3+6*u+.09*Math.sin(7*a+u*27)*(1-u),r*Math.sin(a),
      (.11+k*.26)*(.55+.45*r/Math.max(branchRadius(u,a),.1)),random()<.018?.42+s*.55:0];
  },true);
  cloud(tree,mobile?4900:7800,1,(s,k)=>{
    const u=random(), strand=Math.floor(random()*3);
    const a=u*tau*(2.05+strand*.19)+strand*2.14;
    const r=.21+1.94*Math.pow(1-u,.90)+(s-.5)*.145;
    return [Math.cos(a)*r,-2.92+u*5.88+(k-.5)*.15,Math.sin(a)*r,
      (.18+s*.57)*(.48+.52*Math.pow(Math.sin(a*1.37+strand),2)),random()<.025?.75:0];
  },true);
  cloud(scene,mobile?350:640,2,(s,k)=>[(random()-.5)*22,(random()-.5)*10,(random()-.6)*16,.18+.43*k,0]);
  cloud(scene,mobile?3100:5400,3,(s,k)=>{
    const a=random()*tau,r=.25+5*Math.pow(random(),1.35);
    return [Math.cos(a)*r,-3.00+s*.21,Math.sin(a)*r,.09+.28*k,random()<.023?.63:0];
  });
  cloud(tree,130,1,(s,k)=>{
    const a=s*tau,r=.14+random()*.40;
    return [r*Math.cos(a),3.08+(k-.5)*.57,r*Math.sin(a),.28+k*.42,0];
  },true);
  const launch=cloud(tree,mobile?2900:4900,4,(s,k)=>[
    random(),random(),random(),.35+s*.53,s>.97?.67:0
  ],true);
  const star = new T.Mesh(new T.PlaneGeometry(1.9,1.9),new T.ShaderMaterial({
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:apex,uniforms:{time:{value:0},amount:{value:0}},transparent:true,
    depthWrite:false,blending:T.AdditiveBlending
  }));
  star.position.y=3.09*verticalScale;
  star.layers.enable(1);
  tree.add(star);

  const photoGeometry = new T.PlaneGeometry(1,1);
  const loader = new T.TextureLoader();
  const textures = new Map();
  const inactiveTextureBudget = 8;
  function texture(index) {
    if (!textures.has(index)) {
      const map=loader.load(photos[index].src);
      map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      textures.set(index,map);
    }
    return textures.get(index);
  }
  function makeCard() {
    const group=new T.Group();
    const image=new T.Mesh(photoGeometry,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
    image.material.toneMapped=false;
    image.layers.set(2);
    group.add(image);
    return {group,image};
  }
  function assign(card,index) {
    const photo=photos[index];
    const aspect=photo.w/photo.h;
    const w=Math.min(1,.92*aspect), h=w/aspect;
    card.index=index;
    card.image.scale.set(w,h,1);
    card.image.material.map=texture(index);
    card.image.material.needsUpdate=true;
  }

  // Shuffle each set of memories before assigning any of them to a hook.
  const queue=[];
  function refillQueue(excluded=new Set()) {
    for(let i=0;i<photos.length;i++){
      if(!excluded.has(i)) queue.push(i);
    }
    for(let i=queue.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [queue[i],queue[j]]=[queue[j],queue[i]];
    }
  }
  refillQueue();
  const rows=[
    {height:-2.47,count:6,offset:.10,size:1.28},
    {height:-1.16,count:6,offset:.66,size:1.15},
    {height:.03,count:5,offset:.04,size:1.02},
    {height:1.13,count:5,offset:.82,size:.86},
    {height:2.13,count:3,offset:.26,size:.69}
  ];
  const cards=[];
  for(const row of rows){
    for(let mount=0;mount<row.count && cards.length<photos.length;mount++){
      const index=cards.length;
      const phase=mount*tau/row.count;
      const y=row.height+.065*Math.sin(phase+row.offset);
      const radius=(.29+1.8*Math.pow(1-(y+3)/6,.92))*radialScale;
      const angle=phase+row.offset+.046*Math.sin(index*1.73);
      const card=makeCard();
      card.group.position.set(radius*Math.sin(angle),y*verticalScale,radius*Math.cos(angle));
      card.group.rotation.set(0,angle,.065*Math.sin(index*2.17),'YXZ');
      card.group.scale.setScalar(row.size);
      Object.assign(card,{angle,showedFront:false,pending:null});
      card.image.renderOrder=11+index;
      assign(card,queue.pop());
      tree.add(card.group);
      cards.push(card);
    }
  }

  let width,height,dpr,quality=1;
  let elapsed=reduced?5:0, rotation=.16, velocity=reduced?0:-tau/36, pointer=null, last=0, raf=0;
  let sampleFrames=0,sampleSeconds=0,lastQuality=0;
  const inverseSpin=new T.Quaternion();
  function resize() {
    width=canvas.clientWidth; height=canvas.clientHeight;
    camera.aspect=width/height;
    const visibleHeight=Math.max(8.95,4.5/camera.aspect);
    camera.position.set(0,.79,visibleHeight/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2))));
    camera.lookAt(0,-.14,0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    air.uniforms.aspect.value=camera.aspect;
    // Keep enough screen pixels for the photos as particle quality drops.
    dpr=Math.min(devicePixelRatio,mobile?Math.max(1.75,2.15*quality):Math.max(1.4,1.85*quality));
    renderer.setPixelRatio(dpr);
    renderer.setSize(width,height,false);
    uniforms.pixel.value=dpr*clamp(height/720,.65,1.55);
    const bloomDpr=(mobile?.26:.37)*quality;
    glowTarget.setSize(Math.max(1,Math.floor(width*bloomDpr)),Math.max(1,Math.floor(height*bloomDpr)));
    bloom.uniforms.stepUV.value.set(1.55/glowTarget.width,1.55/glowTarget.height);
  }

  function display() {
    renderer.setRenderTarget(null);
    renderer.clear();
    drawScreen(air);
    renderer.render(scene,camera);
    drawScreen(bloom);
    // Composite the sRGB photos last so the additive glow cannot wash them out.
    camera.layers.set(2);
    renderer.render(scene,camera);
    camera.layers.set(0);
  }
  function updateCards() {
    let replaced=false;
    cards.forEach((card,i)=>{
      const angle=Math.abs(T.MathUtils.euclideanModulo(card.angle+rotation+Math.PI,tau)-Math.PI);
      const reveal=ease(2.48+i*.061,3.32+i*.061,elapsed);

      // FrontSide geometry naturally narrows to an edge, then faces away.
      // Keep the same material opacity throughout the visible part of the turn.
      if(reveal>=1 && angle<Math.PI/3) card.showedFront=true;
      if(angle>Math.PI*.70 && card.showedFront && photos.length>cards.length){
        if(card.pending===null){
          if(queue.length===0) refillQueue(new Set(cards.flatMap(c=>[c.index,c.pending])));
          card.pending=queue.pop() ?? null;
        }
        if(card.pending!==null && texture(card.pending).image){
          assign(card,card.pending);
          card.pending=null;
          card.showedFront=false;
          replaced=true;
        }
      }
      card.image.material.opacity=reveal;
      card.group.visible=reveal>0;
    });

    if(replaced && textures.size>cards.length+inactiveTextureBudget){
      const active=new Set(cards.flatMap(card=>[card.index,card.pending]));
      for(const [index,map] of textures){
        if(active.has(index)) continue;
        map.dispose();
        textures.delete(index);
        if(textures.size<=cards.length+2) break;
      }
    }
  }

  function tick(now) {
    raf=0;
    const delta=last?(now-last)/1000:0;
    const dt=Math.min(delta,.10);
    last=now;
    elapsed+=dt;
    const auto=reduced?0:-tau/36*(1+1.45*(1-ease(.3,3.7,elapsed)));
    if(!pointer){
      velocity=T.MathUtils.damp(velocity,auto,2.2,dt);
      rotation+=velocity*dt;
    }
    tree.rotation.y=rotation;
    star.quaternion.copy(camera.quaternion).premultiply(inverseSpin.setFromAxisAngle(T.Object3D.DEFAULT_UP,-rotation));
    launch.setDrawRange(0,reduced || elapsed>=3.71?0:Infinity);
    star.material.uniforms.time.value=Math.max(0,elapsed-2.8);
    star.material.uniforms.amount.value=ease(2.72,3.43,elapsed);
    uniforms.time.value=reduced?4:elapsed;
    uniforms.intro.value=reduced?1:clamp((elapsed-.16)/3.16,0,1);
    air.uniforms.time.value=uniforms.time.value;
    air.uniforms.intro.value=ease(2.15,4.6,elapsed);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    updateCards();
    renderer.setRenderTarget(glowTarget);
    renderer.clear();
    camera.layers.set(1);
    renderer.render(scene,camera);
    camera.layers.set(0);
    display();
    if(delta>0 && elapsed>5 && quality>.62){
      sampleFrames++;
      sampleSeconds+=delta;
      if(sampleSeconds>=2.5){
        if(sampleFrames/sampleSeconds<43 && elapsed-lastQuality>4){
          quality*=.80;
          body.setDrawRange(0,Math.floor(treeCount*quality));
          resize();
          lastQuality=elapsed;
        }
        sampleFrames=sampleSeconds=0;
      }
    }
    if(!document.hidden) raf=requestAnimationFrame(tick);
  }

  canvas.tabIndex=0;
  canvas.setAttribute('aria-description','Drag or use the arrow keys to rotate.');
  canvas.addEventListener('pointerdown',event=>{
    if(pointer || !event.isPrimary || event.button!==0) return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,time:performance.now(),moved:false};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(pointer?.id!==event.pointerId) return;
    const now=performance.now();
    if(Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>6) pointer.moved=true;
    if(pointer.moved){
      const change=(event.clientX-pointer.lastX)*tau/Math.max(width,325);
      rotation+=change;
      velocity=clamp(change/Math.max(.012,(now-pointer.time)/1000),-8,8);
    }
    pointer.lastX=event.clientX;
    pointer.time=now;
  });
  canvas.addEventListener('pointerup',event=>{
    if(pointer?.id!==event.pointerId) return;
    if(pointer.moved && performance.now()-pointer.time>90) velocity=0;
    pointer=null;
  });
  canvas.addEventListener('lostpointercapture',()=>{pointer=null;});
  canvas.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft' || event.key==='ArrowRight'){
      event.preventDefault();
      rotation+=(event.key==='ArrowLeft'?-.35:.35);
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(raf);raf=0;}
    else if(!raf){last=0;raf=requestAnimationFrame(tick);}
  });
  window.addEventListener('resize',resize);
  resize();
  raf=requestAnimationFrame(tick);
}
