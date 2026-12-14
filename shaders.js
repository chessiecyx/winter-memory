export const screenVertex = `
varying vec2 uvScreen;
void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.,1.);}
`;

export const sky = `
varying vec2 uvScreen;
uniform float time,intro,aspect;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float curtain(vec2 p,float offset,float rate){
  float line=offset+.085*sin(p.x*2.4+time*.095*rate)+.041*sin(p.x*4.7-time*.072);
  float d=p.y-line;
  float folds=.55+.24*sin(p.x*17.+sin(p.x*6.+time*.11)*2.)+.14*sin(p.x*33.+time*.13);
  return exp(-abs(d)*(d>0.?11.:33.))*folds*(.55+.45*sin(p.x*3.+offset*7.));
}
void main(){
 vec2 v=uvScreen-.5,p=vec2(v.x*aspect,v.y);
 vec3 c=vec3(.007,.018,.042);
 c+=vec3(.014,.043,.079)*exp(-2.6*length(p*vec2(.9,1.1)));
 float a=curtain(p,.19,1.),b=curtain(vec2(p.x*.77,p.y),.08,-.7);
 c+=intro*(vec3(.03,.255,.205)*a+vec3(.035,.105,.18)*b)*(.7+.3*sin(p.x*2.+1.));
 vec2 grid=p*190., id=floor(grid), f=fract(grid)-vec2(hash(id+1.),hash(id+9.))*.72-.14;
 float r=hash(id);
 float stars=exp(-dot(f,f)*95.)*step(.969,r)*(.25+.75*pow(.5+.5*sin(time*.7+r*140.),2.));
 c+=stars*vec3(.27,.51,.72);
 c*=1.-.53*smoothstep(.24,.77,length(v));
 gl_FragColor=vec4(c,1.);
}`;

export const pointsVertex = `
attribute vec4 seed;
attribute vec3 tint;
uniform float time, intro, pixel, mode;
varying vec3 hue;
varying float alpha, flare;
void main(){
 vec3 p=position;
 float s=seed.x, k=seed.y;
 hue=tint;
 flare=seed.w;
 float twinkle=.52+.48*pow(.5+.5*sin(time*(.65+s*2.4)+k*56.),3.);
 alpha=seed.z*twinkle;
 if(mode<1.5){
   float height=clamp((position.y+2.73)/5.46,0.,1.);
   float stage=clamp((intro-height*.28-k*.09)/.62,0.,1.);
   float t=stage*stage*(3.-2.*stage);
   float lift=sin(t*3.141593);
   float a=(1.-t)*(8.+s*3.)+lift*1.1;
   p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
   vec2 radial=normalize(p.xz+vec2(.00001));
   float orbit=(1.-t)*(.36+k*1.5)+lift*(.35+s*.68);
   p.xz+=radial*orbit;
   p.y=mix(-2.95+k*.54,p.y,t)+lift*(.30+s*.65);
   hue=mix(hue,vec3(.68,1.,.94),lift*.34);
   alpha*=1.+lift*(.32+1.3*step(.92,s));
   p.x+=sin(time*.65+k*30.)*(.012+flare*.044);
   p.z+=cos(time*.59+s*29.)*(.012+flare*.046);
   alpha*=mix(.06,1.,t)*smoothstep(0.,.16,intro);
 }
 if(mode>1.5 && mode<2.5){
   p.y=mod(position.y+5.-time*(.09+s*.21),10.)-5.;
   p.x+=sin(time*.58+k*35.)*(.06+k*.17);
   p.z+=.07*cos(time*.6+k*28.);
   alpha*=smoothstep(-5.,-4.5,p.y)*(1.-smoothstep(4.5,5.,p.y));
 }
 if(mode>2.5 && mode<3.5){p.xz*=1.+.024*sin(time*.45+k*12.);alpha*=smoothstep(.21,.87,intro);}
 if(mode>3.5){
   float ribbon=step(.5,position.z);
   float lift=smoothstep(.06,.94,time/3.2);
   float trail=position.x;
   float climb=clamp(lift-trail*.49,0.,1.);
   float radius=mix(2.47,.12,pow(climb,.86))+(s-.5)*(.12+.29*trail);
   float orbit=climb*15.4+ribbon*3.141593+time*1.04+(k-.5)*(.09+.84*trail);
   p=vec3(sin(orbit)*radius,-2.84+climb*5.66+(k-.5)*(.10+.33*trail),cos(orbit)*radius);
   float lead=clamp(trail/.58,0.,1.);
   hue=mix(vec3(.76,.94,1.),mix(vec3(.16,1.,.71),vec3(.23,.64,1.),ribbon),lead*.83);
   float window=smoothstep(.19,.73,time)*(1.-smoothstep(2.86,3.71,time));
   alpha*=window*(1.-smoothstep(.1,.99,trail))*smoothstep(.001,.08,climb);
 }
 vec4 view=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*view;
 float size=(.85+1.73*s*s+flare*5.1)*pixel*12./-view.z;
 if(mode>1.5 && mode<2.5) size=(.8+s*s*3.7)*pixel*10./-view.z;
 gl_PointSize=clamp(size,1.,16.);
}`;

export const pointsFragment = `
varying vec3 hue;
varying float alpha,flare;
void main(){
 vec2 p=gl_PointCoord-.5;
 float r=dot(p,p);
 float core=exp(-r*27.);
 float rays=exp(-abs(p.x)*53.-abs(p.y)*7.)+exp(-abs(p.y)*53.-abs(p.x)*7.);
 gl_FragColor=vec4(hue,alpha*(core+flare*rays*.65)*(1.-smoothstep(.16,.25,r)));
}`;

export const apex = `
varying vec2 st;
uniform float time, amount;
void main(){
 vec2 p=abs(st-.5);
 float d=length(p);
 float core=.9*exp(-d*d*2600.);
 float cross=.85*exp(-p.x*148.-p.y*9.)+.67*exp(-p.y*152.-p.x*12.);
 float halo=.26*exp(-d*14.)+.19*exp(-d*d*125.);
 float wave=clamp(time*1.08,0.,1.);
 float ring=.43*exp(-abs(d-(.055+.40*wave))*95.)*(1.-smoothstep(.37,.95,time));
 ring+=.18*exp(-abs(d-(.030+.28*wave))*118.)*(1.-smoothstep(.38,.99,time));
 halo+=.22*exp(-d*7.)*exp(-pow((time-.61)*5.,2.));
 float pulse=.9+.1*sin(time*1.8);
 gl_FragColor=vec4(mix(vec3(.38,.72,1.),vec3(.98,1.,1.),clamp(core+cross,0.,1.)),
 (core+cross+halo+ring)*pulse*amount*(1.-smoothstep(.39,.5,d)));
}`;

export const composite = `
varying vec2 uvScreen;
uniform sampler2D buffer;
uniform vec2 stepUV;
uniform float dim;
void main(){
 vec2 p=uvScreen,s=stepUV;
 vec3 color=texture2D(buffer,p).rgb*.24;
 color+=(texture2D(buffer,p+s).rgb+texture2D(buffer,p-s).rgb+
 texture2D(buffer,p+vec2(s.x,-s.y)).rgb+texture2D(buffer,p+vec2(-s.x,s.y)).rgb)*.11;
 color+=(texture2D(buffer,p+vec2(s.x*2.,0.)).rgb+texture2D(buffer,p-vec2(s.x*2.,0.)).rgb+
 texture2D(buffer,p+vec2(0.,s.y*2.)).rgb+texture2D(buffer,p-vec2(0.,s.y*2.)).rgb)*.08;
 gl_FragColor=vec4(color*dim,1.);
}`;
