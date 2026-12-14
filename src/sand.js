import { Vector2, Vector3 } from 'three';

// Store source coordinates and simulation times. A grain in flight can then
// reconstruct the disturbance at release, even after the pointer has left.
// Retain a full wave (3.8 s) plus the last falling grains (2.5 s).
const slots=16;
export class SandDisturbances {
  impulses=Array.from({length:slots},()=>new Vector2(0,-100));
  sample=new Vector3();
  reset(){
    for(const pulse of this.impulses)pulse.set(0,-100);
  }
  touch(ray,time,crown){
    const last=this.impulses.at(-1);
    if(time-last.y<.4)return;
    // Pick the nearest point along the mean crest in 3D so orbiting and
    // approaching the fountain from inside still give the right azimuth.
    let best=Infinity,source;
    for(let i=0;i<96;i++){
      const s=crown?i*Math.PI/48:i/4-12;
      if(crown)this.sample.set(5.4*Math.cos(s),1,5.4*Math.sin(s));
      else this.sample.set(s,1.5+.64*Math.sin(.56*s)+.115*s,1-.34*s+Math.sin(.72*s));
      const d=ray.distanceSqToPoint(this.sample);
      if(d<best){best=d;source=s;}
    }
    const delta=Math.abs(last.x-source);
    const nearby=crown?Math.min(delta,2*Math.PI-delta)<.42:delta<1.5;
    if(best>4||(time-last.y<.85&&nearby))return;
    const pulse=this.impulses.shift();
    this.impulses.push(pulse.set(source,time));
  }
}

export const sandMotion=/* glsl */`
  uniform vec2 uImpulses[${slots}];
  uniform float uSandCoverage;

  // Two fronts propagate away from each contact. Periodic distance on the
  // fountain closes the seam and lets the fronts meet on the opposite side.
  float disturbance(float source,float time,bool ring){
    float sum=0.;
    for(int i=${slots}-1;i>=0;i--){
      float dt=time-uImpulses[i].y;
      if(dt>=3.8)break;
      if(dt<=0.)continue;
      float delta=source-uImpulses[i].x;
      float d=ring?abs(mod(delta+PI,2.*PI)-PI)*3.:abs(delta);
      float front=d-dt*(ring?2.85:2.15);
      sum+=exp(-front*front*1.35)*smoothstep(0.,.24,dt)*(1.-smoothstep(.5,3.8,dt));
    }
    return min(sum,1.35);
  }

  struct Grain {
    vec3 p;
    vec3 normal;
    float loose;
    float gold;
    float jade;
    float gain;
  };

  Grain slipface(vec4 a,vec4 b){
    Grain g;
    float x=(a.x-.5)*24.;
    float age=mod(a.y*6.+uTime,6.)-3.5;
    float fall=max(age,0.),back=max(-age,0.);
    float launch=uTime-fall;
    float push=disturbance(x,launch,false)*(1.-smoothstep(.15,1.75,back));
    // Broad slumps, with thin tributaries that split and rejoin along the lip.
    float phase=.78*x-1.13*launch+.68*sin(1.64*x+.57*launch);
    float folds=sin(2.51*x+.8*sin(5.3*x-.62*launch))+.48*sin(8.7*x+.83*launch);
    float surge=smoothstep(-.35,1.,cos(phase)+.33*folds)+push;
    float flow=clamp(surge*(.73+.27*folds)+.24*push,0.,1.4);
    float layer=b.x-.5;
    float lip=1.+sin(.72*x)-.34*x+.26*folds-.45*surge;
    float high=1.68+.64*sin(.56*x)+.2*sin(1.43*x)-.58*surge+.115*x;
    float speed=1.42+.23*folds+layer*.18;
    float roll=1.-exp(-back*1.8);
    float ripple=1.55*x+back*2.7+.45*sin(3.*x+back)-.36*launch;
    float height=high+.35*roll+back*.49+roll*(.24*sin(ripple)+.08*sin(2.73*ripple));
    vec3 p=vec3(x,height-.63*fall-1.65*fall*fall,lip+speed*age);
    // The surface thickens at the break. A few grains separate much earlier.
    float scatter=pow(b.w,7.)*(.4+uTurbulence);
    p+=vec3(.07,.08,.16)*(b.xyz-.5)*(1.+fall+scatter*6.);
    p+=fall*(.08+scatter)*vec3(b.y-.5,b.z-.5,layer)*1.6;
    p.x+=fall*(.34*sin(3.4*x+.4*launch)+.28*folds+.48);
    p+=curl(p*.85-launch*.18)*uTurbulence*(.06+.15*fall);
    g.p=p;
    float slope=(.63+4.7*fall)/speed;
    float tilt=.35*cos(.56*x)+.34*roll*cos(ripple)-.18*sin(phase);
    g.normal=normalize(vec3(-tilt+slope*(.34-.72*cos(.72*x)-.32*cos(2.51*x)),1.,slope));
    g.loose=smoothstep(.04,1.5,fall+.5*scatter);
    float edge=smoothstep(-.95,.32,age+.19*folds+.23*flow);
    g.gold=smoothstep(.16,.57,edge+.18*layer+.13*folds);
    float seam=sin(2.24*x+.87*sin(x*4.)+.4*launch);
    g.jade=smoothstep(.81,.98,seam-.16*layer)*edge;
    float stream=.018+flow*flow;
    g.gain=mix(.33,stream,smoothstep(-.45,.25,age))*(1.+fall*.62);
    g.gain*=1.+1.9*exp(-age*age*27.);
    g.gain*=smoothstep(-3.5,-2.,age)*(1.-smoothstep(1.9,2.5,age))*(1.-smoothstep(9.,12.,abs(x)));
    return g;
  }

  Grain crown(vec4 a,vec4 b){
    Grain g;
    float angle=a.x*2.*PI;
    float age=mod(a.y*4.5+uTime,4.5);
    float launch=uTime-age;
    vec3 radial=vec3(cos(angle),0.,sin(angle));
    float wave=pow(.5+.5*cos(angle-.78*launch-5.15),10.);
    float crossWave=pow(.5+.5*cos(angle+.67*launch+.35),16.);
    // A brush at the lip first catches grains already at the apex, then
    // propagates through successive launches.
    float push=disturbance(angle,launch+min(age,1.55),true);
    float folds=sin(7.*angle+.65*launch)+.54*sin(13.*angle-.86*launch)+.27*cos(29.*angle+.41*launch);
    float surge=wave+.64*crossWave+push;
    float spray=pow(b.w,11.)*(.4+surge*.65)*(.55+uTurbulence);
    // Pressure moves around the rim without dragging grains with it. Only a
    // pointer wave can change launch speed during the ascent.
    float up=5.58+1.19*surge+.14*folds+.085*(b.y-.5)+spray;
    float outSpeed=1.38+.18*folds+.13*(b.x-.5)+spray*(b.z-.38);
    float vy=up-3.6*age;
    float radius=3.08+.12*folds+.1*(b.z-.5)+age*outSpeed;
    vec3 p=radial*radius;
    p.y=-3.5+age*(up-1.8*age);
    p+=vec3(.07,.09,.07)*(b.xyz-.5)+curl(p*.81-launch*.24)*uTurbulence*(.12+.12*spray);
    g.p=p;
    g.normal=normalize(-vy*radial+vec3(0.,outSpeed,0.)+.25*cos(7.*angle+.65*launch)*cross(radial,vec3(0.,1.,0.)));
    g.loose=smoothstep(.15,3.6,-vy+spray*3.);
    g.gold=1.-smoothstep(.5,1.9,vy+.35*folds+.55*(b.y-.5));
    g.jade=smoothstep(.83,1.,b.x)*smoothstep(.1,2.,-vy);
    float gate=smoothstep(.32,1.13,age)*(1.-smoothstep(2.4,3.75,age));
    g.gain=gate*(.15+.36*smoothstep(-1.45,1.35,folds))*(.7+.58*surge);
    g.gain*=.67+1.45*exp(-vy*vy*1.6);
    return g;
  }

  void main(){
    uint id=uint(gl_VertexID)+4217u;
    vec4 a=seed(id),b=seed(id+104729u);
    bool optical=gl_VertexID<12000;
    Grain g;
    if(uStudy==3)g=slipface(a,b);
    else g=crown(a,b);
    vec3 view=normalize(cameraPosition-g.p);
    // Neighbors share a slope under a persistent flake tilt. Free grains
    // gradually lose alignment and tumble about independent axes.
    float phi=b.z*2.*PI+uTime*(.26+a.z*.51);
    float nz=2.*a.z-1.;
    vec3 tilt=vec3(sqrt(1.-nz*nz)*vec2(cos(phi),sin(phi)),nz);
    float spread=.12+.49*b.y+.72*g.loose;
    vec3 n=normalize(g.normal*(1.-.85*g.loose)+tilt*spread);
    if(dot(n,view)<0.)n=-n;
    vec3 light=normalize(uLight-g.p);
    float spec=facet(n,light,view,uRoughness);
    float rim=facet(n,normalize(vec3(5.,2.,-4.)-g.p),view,uRoughness+.07);
    float top=facet(n,normalize(vec3(.13,1.,-.83)),view,uRoughness);
    vec3 base=mix(vec3(.62,.018,.034),vec3(1.,.32,.042),g.gold);
    base=mix(base,vec3(.018,.45,.37),g.jade);
    if(uPalette>.5)base=mix(vec3(.52,.19,.035),vec3(1.,.76,.39),g.gold);
    if(uPalette>1.5)base=mix(vec3(.045,.17,.32),vec3(.64,.87,1.),g.gold);
    float diffuse=.095+.21*max(dot(n,light),0.);
    vec3 shine=mix(base,vec3(1.,.83,.53),.11);
    vRadiance=base*diffuse+uGlint*(shine*(spec*.67+top*.37)+vec3(.045,.22,.19)*rim*.29);
    // Compress isolated highlights before bloom without flattening the
    // broad reflection produced by many smaller, closely aligned flakes.
    vRadiance/=1.+max(vRadiance.r,vRadiance.g)*(optical?.55:.29);
    vRadiance*=g.gain*(optical?5.:uDensity*(uStudy==3?7.6:14.));
    // Sparse polished facets in the dense pass put small sparks between
    // the larger optical flakes. Reflect the key, rim and overhead light.
    float polish=optical?1.:smoothstep(.94,1.,a.w);
    float flash=spec+top+.5*rim;
    vRadiance+=mix(shine,vec3(1.,.86,.62),.44)*polish*sqrt(g.gain)
      *uGlint*flash/(1.+.26*flash)*(optical?1.5:3.4);
    vRadiance*=uSandCoverage;
    splat(vec4(g.p,1.),a,optical);
  }
`;
