// 0 = spherical patch, 1 = bank, 2 = solid cloud core, 3 = island, 4 = sea.
const common = `
uniform float horizon,phase,trackLength,kind;
uniform vec3 sun, motion;
uniform sampler2D tex;
varying vec2 st;
varying vec3 point,nWorld,basis;
#ifdef ISLAND
varying vec3 localPoint,localNormal;
varying float feature;
#endif
varying float shadow,density;
`

export const surfaceVS =
  common +
  `
uniform vec4 casters[CASTERS];
uniform float anchor;
#ifdef ISLAND
attribute float part;
#endif
// Average each long wave of humidity over the whole camera-to-surface
// segment. Integrating sin(x) in closed form keeps the haze still in
// world space as the camera advances, even at shallow viewing angles.
float meanWave(float mid,float span){
  return sin(mid)*(abs(span)<.002 ? 1. : sin(span)/span);
}
float airColumn(vec3 p){
  vec3 mid=.5*(p+cameraPosition);
  vec3 halfRay=.5*(p-cameraPosition);
  float k=6.2831853/trackLength;
  vec3 a=vec3(.224,.314,k), b=vec3(.353,-.145,-2.*k);
  float ripple=.19*meanWave(dot(mid,a)-.7,dot(halfRay,a))
              +.115*meanWave(dot(mid,b)+1.35,dot(halfRay,b));
  // Approximate an exponential height falloff along the ray.
  float drop=clamp(.032*halfRay.y,-.66,.66);
  return exp(clamp(-.032*mid.y,-.49,.49))*(1.+drop*drop/6.+ripple);
}
float shade(vec3 p){
  float block=0.;
  for(int i=0;i<CASTERS;i++){
    vec3 v=casters[i].xyz-p;
    v.z=mod(v.z+.5*trackLength,trackLength)-.5*trackLength;
    float t=dot(v,sun);
    float r=casters[i].w;
    float off=length(v-sun*t);
    // Wide penumbrae cast by the cloud hearts on the banks below.
    block+=smoothstep(-.32*r,1.24*r,t)*(1.-smoothstep(.22*r,1.54*r+.08*max(0.,t),off))
         *(1.-smoothstep(18.,52.,t));
  }
  return 1.-exp(-1.26*block);
}
void main(){
  st=uv;
  basis=normalize(modelMatrix[2].xyz);
  vec3 p=position;
  vec3 nn=kind==2. ? normalize(mix(normal,normalize(position),.78)) : normal;
#ifdef ISLAND
  if(part==8.){
    float turn=phase*5.+.74;
    float c=cos(turn),s=sin(turn);
    mat2 rotor=mat2(c,s,-s,c);
    vec2 hub=vec2(-.166,.115);
    p.xy=rotor*(p.xy-hub)+hub;
    nn.xy=rotor*nn.xy;
  }
  if(part==9.){
    float flex=clamp((p.x-.06)*5.2,0.,1.);
    p.z+=flex*(.016*sin(73.*p.x-phase*18.)+.006*sin(129.*p.x-phase*32.));
    p.y+=.006*flex*sin(47.*p.x-phase*9.);
  }
  localPoint=p;
  localNormal=nn;
  feature=part;
#endif
  float a=phase+motion.x;
  if(kind==1.){
    float lift=sin(6.4*uv.x+2.41*uv.y+a)*cos(3.68*uv.y-a);
    p.z+=lift*.012+motion.z*.9*sin(uv.x*8.+a);
    p.y+=.006*cos(uv.y*4.5+a)+.004*sin(uv.x*6.1-a*2.);
  }
  point=(modelMatrix*vec4(p,1.)).xyz;
  nWorld=normalize((vec4(normalMatrix*nn,0.)*viewMatrix).xyz);
  if(kind==4.){
    float h=point.z*6.2831853/trackLength;
    float A=h*2.+point.x*.18, B=h*5.-point.x*.346;
    point.y+=1.49*sin(A)+.75*cos(B)+.27*sin(h*9.+point.x*.512+phase);
    nWorld=normalize(vec3(-.268*cos(A)-.26*sin(B),1.,-.196*cos(A)+.246*sin(B)));
  }
  vec3 casterPoint=point;
  if(kind>0.&&kind<4.) casterPoint.z+=anchor-modelMatrix[3].z;
  shadow=kind>0. ? shade(casterPoint) : 0.;
  density=kind>0. ? airColumn(point) : 1.;
  vec4 clip=projectionMatrix*viewMatrix*vec4(point,1.);
  gl_Position=clip;
}
`

// Identical coordinates in the depth and paint passes, including the wind.
const samplePaint =
  common +
  `
uniform vec4 weather; // base haze, exposure, blue bounce, lower density
uniform float amount,stationDepth,studio,weighted;
uniform sampler2D undercoat;
vec2 flowingUV(){
  if(kind>1.5)return st;
  vec2 dist=min(st,1.-st);
  float edge=smoothstep(.012,.14,min(dist.x,dist.y));
  float t=phase+motion.x;
  vec2 curl=vec2(sin(st.y*13.+t)+.37*cos(st.x*28.-t*2.),
                 .44*sin(st.x*18.+t)+.31*sin(st.y*25.-t));
  curl+=.278*sin(st.yx*49.+2.*t+curl)+.136*cos(st.xy*99.-4.*t);
  curl.x+=.824*sin(4.*st.y+2.*t);
  vec2 p=st+motion.z*edge*curl;
  p.x+=motion.y*(st.y-.42)*cos(t)*edge;
  return p;
}
// Reuse small strokes from the cloud sea at a different scale. Coordinates
// stay on the curved surface, in the colour and the depth passes alike.
float fleck(vec2 p) {
  vec2 q=p*vec2(2.25,1.87)+vec2(.19,.12)*motion.x;
  vec2 wave=abs(fract(q*.5)*2.-1.);
  vec2 u=vec2(.187,.188)+wave*vec2(.619,.567);
  return textureGrad(undercoat,u,dFdx(q)*.6,dFdy(q)*.6).g-.504;
}
float coverage(vec4 ink,vec2 uv,vec3 eye,out float filaments){
  filaments=0.;
#ifdef ISLAND
  return 1.;
#else
  vec2 edge=min(st,1.-st);
  float a=ink.a;
  if(kind==2.)a=mix(.846,.934,ink.a);
  else a*=smoothstep(.0,.009,min(edge.x,edge.y));
  if(kind==1.||kind==2.){
    float cosV=abs(dot(normalize(nWorld),eye));
    float close=studio>.5?1.:1.-smoothstep(11.,34.,length(cameraPosition-point));
    filaments=fleck(uv);
    float broken=clamp(1.-cosV,0.,1.);
    float ragged=filaments+.37*fleck(uv*1.891);
    cosV+=mix(.29,.773,close)*ragged*broken;
    // Break up the silhouette at grazing angles.
    float side=kind==2.?smoothstep(.34,.936,cosV):smoothstep(.187,.629+.139*close,cosV);
    if(kind==1.){
      float oblique=abs(dot(basis,eye));
      side=min(side,smoothstep(.118,.517,oblique));
      side*=1.-.71*smoothstep(.12,.39,broken)*smoothstep(.46,.735,-dot(nWorld,eye)*sign(dot(basis,eye)));
      a=clamp(a+filaments*a*(1.-a)*1.635*close,0.,1.);
    }
    a*=side*smoothstep(.35,3.46,length(cameraPosition-point));
  }
  if(kind==1.){
    // Break up cut margins with a second painting, in both passes.
    float margin=min(uv.y,min(uv.x,1.-uv.x));
    vec2 split=vec2(.21+.543*st.y,.176+.69*abs(st.x-.5));
    vec4 tufts=texture2D(undercoat,split+vec2(.018*sin(motion.x),.056*cos(motion.x)));
    float brush=tufts.g-.513;
    float soft=1.-smoothstep(.009,.173,margin);
    a*=smoothstep(.012,.109,margin+.098*brush);
    a=mix(a,smoothstep(.15,.83,a+brush*3.54*a*(1.-a)),soft*.68);
  }
  return a;
#endif
}
`

// The closest dense brush stroke at each pixel limits soft, intersecting
// clouds behind it. Sparse filaments do not write the depth field.
export const depthFS =
  samplePaint +
  `
uniform vec2 clipRange;
void main(){
  vec2 uv=flowingUV();
  vec4 ink=texture2D(tex,uv,-.29);
  float unused;
  float a=coverage(ink,uv,normalize(cameraPosition-point),unused)*amount;
  if(a<.08)discard;
  // Push low-density paint progressively deeper. Taking the minimum
  // gives a continuous occlusion envelope instead of a binary alpha test.
  float q=(1.-a)/max(a,.012);
  float z=1./gl_FragCoord.w+min(900.,20.*q*q+4.6*q);
  gl_FragDepth=(1.-clipRange.x/z)*clipRange.y/(clipRange.y-clipRange.x);
  // Split track position over two channels so slow motion is continuous.
  float s=clamp((stationDepth+32.)/224.,0.,1.)*255.;
  gl_FragColor=vec4(a,floor(s)/255.,fract(s),1.);
}`

export const paintFS =
  samplePaint +
  `
uniform sampler2D front,coverageMap,vista;
uniform vec2 resolution, clipRange;
uniform float guides,detail,focus,proof;
uniform vec3 frameColor;

// The sea has its own world-space projection. Remove the perspective of
// two painted strips before draping them over the undulating cloud deck.
vec4 deckSample(float u,float v,vec2 gx,vec2 gy){
  float row=.542+.719*v;
  float x=.514+u*(row+.035);
  vec4 a=textureGrad(tex,vec2(x,1.-row),gx,gy);
  vec4 b=textureGrad(undercoat,vec2(.518+u*.529,.317-v*.551),gx,gy);
  return mix(a,b,.56);
}
vec4 sea(){
  vec2 p=vec2(point.x,-point.z);
  float bend=2.4*sin(p.y*6.2831853/trackLength+.76)+.6*cos(p.y*12.566371/trackLength+.32);
  float u=(p.x-bend)/48.;
  float v=p.y/trackLength;
  vec2 g=vec2(u*.55,v*.654);
  vec2 gx=dFdx(g),gy=dFdy(g);
  float q=fract(v+.188);
  return mix(deckSample(u,q,gx,gy),deckSample(u,q-1.,gx,gy),smoothstep(.364,.636,q));
}
float nearSurface(){
  float d=texture2D(front,gl_FragCoord.xy/resolution).x;
  return clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,d);
}
// A low-frequency value from the painting estimates its baked-in light.
// Retain the brushwork while applying one skylight, sun and cast shadows.
vec3 lightCloud(vec3 pigment,float low,float relief,vec3 n,vec3 eye){
  float l=dot(pigment,vec3(.245,.675,.08));
  float light=smoothstep(.44,.96,l);
  vec3 blue=mix(vec3(.051,.112,.229),vec3(.313,.517,.711),smoothstep(.068,.54,l));
  vec3 milk=mix(blue,vec3(1.,.997,1.),smoothstep(.405,.978,l));
  vec3 c=mix(pigment,milk,weather.z*mix(1.,.53,light));
  c*=weather.y;
  c+=vec3(.021,.005,.011)*(1.-light);
  c+=vec3(.01,.061,.093)*(1.-light)*smoothstep(.05,.42,l);
  c*=mix(vec3(.67,.804,.91),vec3(1.),smoothstep(.04,.83,st.y));
  c+=vec3(.04,.021,.008)*light;
  float up=kind==0. ? .41+.51*st.y : .39+.61*smoothstep(-17.,15.,point.y);
  float cosL=dot(n,sun);
  float wrap=clamp(.558+.56*cosL+.105*relief,0.,1.);
  float forward=pow(max(0.,dot(-eye,sun)),4.);
  float incidence=clamp(.16+.66*wrap+.19*up+.13*forward,0.,1.);
  float shade=shadow*(1.-.47*light);
  float diff=incidence-clamp(low,.18,.9);
  float weight=kind==0.?.042:kind==4.?.142:.236;
  float indirect=.25+.75*smoothstep(.035,.34,l);
  c+=weight*diff*indirect*vec3(1.04,.968,.86);
  c+=vec3(.042,.04,.031)*smoothstep(.58,.94,l);
  c*=mix(vec3(.875,.928,.987),vec3(1.077,1.04,1.006),incidence);
  c*=mix(vec3(1.),vec3(.575,.742,.886),shade);
  c+=vec3(.013,.036,.058)*(1.-incidence)*(1.-light);
  if(kind==1.||kind==2.){
    float scattering=pow(max(0.,1.-abs(dot(eye,n))),3.)*(.24+.76*wrap);
    c+=vec3(.116,.101,.081)*scattering;
  }
  float fog=weather.x*(1.12-.28*st.y);
  vec3 mist=mix(vec3(.47,.675,.848),vec3(.968,.984,1.),smoothstep(.272,.905,l));
  c=mix(c,mist,fog);
  c=mix(c,vec3(.61,.814,.937),weather.w*(1.-smoothstep(.0,.48,st.y)));
  c+=detail*vec3(.033,.023,.012)*light*(1.-.54*st.x);
  return c;
}
#ifdef ISLAND
uniform sampler2D geology,grass,masonry;
uniform vec3 land; // edge of grass, architecture threshold, pasture type
uniform highp sampler2DShadow shadowDepth;
uniform mat4 sunView;
float terrainShadow(vec3 p,vec3 n){
  vec3 uv=(sunView*vec4(p+.0014*n,1.)).xyz*.5+.5;
  uv.z-=.00076;
  vec3 offset=vec3(.00164,.00075,0.);
  float light=texture(shadowDepth,uv+offset)+texture(shadowDepth,uv-offset);
  offset=vec3(-offset.y,offset.x,0.);
  light+=texture(shadowDepth,uv+offset)+texture(shadowDepth,uv-offset);
  return 1.-.25*light;
}
vec3 islandPigment(vec3 painted,float opacity){
  // Sample the sides in their own tangent directions. A fixed tri-planar
  // blend prevents the front elevation from smearing over a sheer cliff.
  vec3 p=localPoint;
  vec3 n=normalize(localNormal);
  vec3 weights=pow(abs(n),vec3(3.));
  weights/=max(.001,dot(weights,vec3(1.)));
  vec3 q=p*5.4+vec3(.384,.331,.61)+vec3(.74*p.z,.43*p.x,-.4*p.y);
  vec3 rock=texture2D(geology,q.zy*vec2(1.36,.84)).rgb*weights.x
           +texture2D(geology,q.xz).rgb*weights.y
           +texture2D(geology,q.xy*vec2(1.52,.86)).rgb*weights.z;
  vec3 turf=texture2D(grass,p.xz*3.1+vec2(.3,.6)+.53*p.y).rgb;
  vec3 wall=texture2D(masonry,vec2(p.z+p.x,p.y)*7.4+vec2(.6,.13)).rgb;
  rock=mix(rock,texture2D(geology,p.xy*vec2(2.8,3.8)+.71*p.z-.081).rgb,.28);
  rock=mix(rock,rock.bgr,.11)*vec3(.851,.825,.788)+vec3(.015,.023,.038);
  turf=mix(turf,turf.bgr,.09)*vec3(1.035,.981,.901);
  float lip=land.x+(.02*sin(17.*p.x)+.012*sin(34.*p.z))*(.52+.48*land.z);
  float up=smoothstep(.11,.79,n.y);
  float grassCover=up*smoothstep(lip-.047,lip+.013,p.y);
  vec3 plateau=mix(rock,turf,grassCover*(.68+.32*land.z));
  float projected=smoothstep(.14,.79,abs(n.z))*.67+.31*smoothstep(.019,.112,abs(p.z));
  if(feature<.5){
    float side=1.-smoothstep(.18,.79,abs(n.z));
    // Give projected paint precedence over the high frequency relief.
    float building=smoothstep(land.y-.021,land.y+.013,p.y);
    vec3 continuation=mix(plateau,mix(painted,wall,.27),building);
    return mix(painted,continuation,side*(.917-.78*building));
  }
  if(feature<2.5){
    float original=projected*smoothstep(.25,.97,opacity);
    vec3 albedo=feature<1.5?plateau:turf*(.775+.225*up);
    return mix(albedo,painted,original);
  }
  if(feature<3.5){
    float row=smoothstep(.73,.782,fract(p.y*72.));
    float col=smoothstep(.65,.76,fract((p.x+p.z)*110.));
    return mix(.625*wall+vec3(.173,.182,.189),vec3(.158,.196,.251),row*col*.39)*mix(.74,1.,smoothstep(.053,.145,p.y));
  }
  if(feature<4.5)return wall*vec3(.645,.331,.282)+vec3(.071,.035,.021);
  if(feature<5.5){
    vec3 leaves=texture2D(grass,vec2(26.*(p.x-p.z),39.*p.y)).rgb;
    vec3 crown=mix(vec3(.045,.124,.097),vec3(.66,.742,.411),clamp(.77*leaves.g+.41*up-.18,0.,1.));
    return mix(turf*vec3(.56,.71,.55)+.048,crown,.74);
  }
  if(feature<6.5)return .51*rock;
  if(feature<8.5)return .63*wall+vec3(.362,.321,.268);
  return mix(vec3(.867,.781,.577),vec3(.668,.788,.846),smoothstep(.048,.207,p.x))*(.947+.073*sin(83.*p.x));
}
#endif

vec3 lightStone(vec3 pigment,vec3 n,vec3 eye){
  float l=dot(pigment,vec3(.245,.675,.08));
  float lit=smoothstep(-.56,1.,dot(sun,n));
  vec3 c=pigment*weather.y*mix(vec3(.835,.913,1.02),vec3(1.14,1.08,1.035),lit);
  c*=1.-shadow*vec3(.245,.185,.12);
#ifdef ISLAND
  float occlusion=terrainShadow(localPoint,normalize(localNormal));
  float weight=.313+.395*lit+.242*smoothstep(.18,.68,n.y);
  c*=mix(vec3(1.),vec3(.46,.593,.754),occlusion*weight);
#endif
  c+=vec3(.03,.07,.108)*(1.-lit)*(.71+.29*(1.-l));
  c+=vec3(.052,.099,.122)*(1.-smoothstep(.11,.52,st.y));
  vec3 haze=mix(vec3(.41,.66,.86),vec3(.76,.885,.945),smoothstep(.25,.76,l));
  return mix(c,haze,weather.x*(1.17-.37*st.y));
}

// The optical path through lower, denser air is longer. Distant paint
// loses contrast toward the horizon and warms toward the sun.
vec3 air(vec3 c,vec3 eye,float distance){
  float path=density*max(0.,distance-7.);
  float extra=max(0.,path-31.);
  float extinction=1.-exp(-(.00081*path+.000019*path*path+.0000047*extra*extra*extra));
  float sunward=pow(max(0.,dot(-eye,sun)),4.);
  vec3 haze=mix(vec3(.524,.729,.916),vec3(.77,.882,.984),smoothstep(-.33,.038,-eye.y));
  haze+=sunward*vec3(.21,.138,.057);
  float white=smoothstep(.665,.951,c.g);
  float strength=(kind==3.?1.:.77-.434*white);
  return mix(c,haze,extinction*strength);
}

void main(){
  vec2 uv=flowingUV();
  vec3 delta=cameraPosition-point;
  vec3 eye=normalize(delta);
  float distance=length(delta);
  vec3 n=normalize(nWorld);
  if(dot(n,eye)<0.)n=-n;
  vec4 ink=kind==4.?sea():texture2D(tex,uv,-.29-.28*float(kind==3.));
  vec3 pigment=ink.rgb/max(ink.a,.003);
  float flow;
  float a=coverage(ink,uv,eye,flow);
  vec3 color;
  #ifdef ISLAND
  color=lightStone(islandPigment(pigment,ink.a),n,eye);
#else
  {
    vec4 avg=textureLod(tex,uv,5.7);
    float low=kind==4.?pigment.g:avg.g/max(avg.a,.023);
    if(kind==1.||kind==2.){
      float close=studio>.5?1.:1.-smoothstep(11.,30.,distance);
      float granulation=flow-fleck(uv+.00781);
      pigment+=vec3(.928,.979,1.)*close*(.071*granulation+.052*flow);
      if(kind==1.){
        float lift=(1.-smoothstep(.26,.82,ink.a))*close;
        pigment=mix(pigment,max(pigment,vec3(.58,.72,.883)),.37*lift);
      }
    }
    // Evaluate texture gradients before rejecting empty brushwork.
    if(kind<1.5&&a<=0.&&guides==0.)discard;
    color=lightCloud(pigment,low,pigment.g-low,n,eye);
  }
#endif
  if(kind>0.&&studio<.5)color=air(color,eye,distance);
  vec3 hi=max(vec3(0.),color-.845);
  color=min(color,vec3(.845))+.154*(1.-exp(-hi*6.5));
  if(kind>0.&&kind<4.&&studio<.5){
    // Airlight approaches the colour of this ray of the sky. The painted
    // silhouette retains its own opacity all the way to the horizon.
    float travel=distance+clamp(.28*(density-1.)*distance,-6.,10.);
    vec3 limit=texture2D(vista,gl_FragCoord.xy/resolution).rgb;
    float end=float(SIGHT)-6.;
    if(travel>=end&&guides==0.)discard;
    float haze=smoothstep(68.,end,travel);
    color=mix(color,limit,haze);
  }
  if(kind==4.){
    float reach=length(delta.xz);
    a*=1.-smoothstep(98.,165.,reach);
  }

  float depth=1./gl_FragCoord.w;
  if(weighted<.5&&proof<.5&&kind>0.&&kind<4.){
    float behind=depth-nearSurface();
    float width=kind==3.?2.52:kind==2.?4.55:5.25;
    // Normally the nearer paint will cover this pixel during blending.
    // Correct only a reversal of order between intersecting surfaces.
    vec3 blocker=texture2D(coverageMap,gl_FragCoord.xy/resolution).rgb;
    float crossing=(blocker.g+blocker.b/255.)*224.-32.-stationDepth;
    a*=1.-smoothstep(.078,width+.078,behind)*smoothstep(.51,.95,blocker.r)*smoothstep(.41,2.32,crossing);
  }

  // Show the actual surface borders, with a fine contrasting keyline.
  vec2 edge=min(st,1.-st);
  vec2 px=edge/max(fwidth(st),vec2(.00001));
  float d=min(px.x,px.y);
  if(kind==4.){
    vec2 g=point.xz/12.;
    vec2 ticks=abs(fract(g+.5)-.5)/max(fwidth(g),vec2(.0001));
    d=min(ticks.x,ticks.y);
  }
  if(kind==2.)d=abs(dot(n,eye))*36.;
  if(kind==3.){
    vec2 g=st*vec2(38.,29.);
#ifdef ISLAND
    g=vec2(localPoint.x+localPoint.z*.856,localPoint.y-localPoint.z*.278)*33.;
#endif
    vec2 ticks=abs(fract(g+.5)-.5)/max(fwidth(g),vec2(.0001));
    float surface=min(ticks.x,ticks.y);
    d=studio>.5 ? 2.*surface : abs(dot(n,eye))*16.;
  }
  if(kind==2.&&studio>.5){
    vec2 g=st*vec2(20.,16.);
    vec2 ticks=abs(fract(g+.5)-.5)/max(fwidth(g),vec2(.0001));
    d=min(d,1.5*min(ticks.x,ticks.y));
  }
  float mark=guides*(1.-smoothstep(.94,2.32,d));
  if(kind==3.)mark*=studio>.5?.63:.39;
  if(kind==4.)mark*=1.-smoothstep(62.,124.,distance);
  vec3 stroke=mix(frameColor,vec3(.01,.056,.13),smoothstep(.81,1.77,d));
  color=mix(color,stroke,mark);
  color+=vec3(.12,.081,.02)*focus*ink.a;
  float alpha=max(a*amount,mark);
  if(weighted>.5){
    // Blend by local optical depth. At intersections, strokes just behind
    // the dense front gently lose influence as their separation increases.
    float behind=max(0.,depth-nearSurface());
    float weight=-log(max(.0005,1.-alpha))*exp2(-.79*behind);
    weight=max(weight,4.*mark);
    gl_FragColor=vec4(color,1.)*weight;
  }else gl_FragColor=vec4(color,alpha);
}`
export const quadVS = `
varying vec2 viewUV;
varying vec3 worldRay;
uniform float aspect,horizon;
void main(){
  viewUV=position.xy*vec2(aspect,1.);
  worldRay=(vec4(viewUV.x,viewUV.y-horizon,-1.,0.)*viewMatrix).xyz;
  gl_Position=vec4(position.xy*2.,.999,1.);
}`
export const skyFS = `
varying vec2 viewUV;
uniform float studio,weighted;
uniform sampler2D stack;
uniform vec2 resolution;
varying vec3 worldRay;
uniform vec3 sun;
void main(){
  vec3 rd=normalize(worldRay);
  float h=rd.y;
  float v=h+.035*rd.x;
  vec3 top=mix(vec3(.095,.221,.465),vec3(.047,.109,.25),smoothstep(.235,.492,v));
  vec3 middle=mix(vec3(.29,.652,.836),vec3(.091,.328,.63),smoothstep(.037,.246,v));
  vec3 c=mix(middle,top,smoothstep(.093,.392,v));
  c=mix(vec3(.783,.89,.975),c,smoothstep(-.035,.131,v));
  c=mix(vec3(.165,.318,.504),c,smoothstep(-.25,-.028,h));
  c+=vec3(.116,.087,.066)*exp(-abs(h-.04)*8.);
  float mu=clamp(dot(rd,sun),0.,1.);
  c+=vec3(.075,.057,.043)*pow(mu,8.)+vec3(.9,.83,.71)*pow(mu,114.);
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  if(studio>.5){
    c=mix(vec3(.069,.15,.282),vec3(.296,.498,.715),exp(-dot(viewUV,viewUV)*2.25));
    c+=vec3(.019,.032,.073)*(.52-viewUV.y);
  }
  if(weighted>.5){
    vec4 cloud=texture2D(stack,gl_FragCoord.xy/resolution);
    c=mix(c,cloud.rgb/max(.0001,cloud.a),1.-exp(-cloud.a));
  }
  gl_FragColor=vec4(c+.003*(noise-.5),1.);
}`

// Integrate a soft pocket of mist only over the visible segment of a ray.
// Even when crossing a wisp, the horizon above it can remain clear.
export const mistFS = `
varying vec3 worldRay;
uniform float phase,detail,trackLength;
uniform vec2 clipRange,resolution;
uniform vec3 sun;
uniform sampler2D front;
float pocket(vec3 rd,vec3 center,vec3 size,float reach){
  vec3 p=cameraPosition-center;
  p.z=mod(p.z+trackLength*.5,trackLength)-trackLength*.5;
  vec3 ro=p/size,v=rd/size;
  float a=dot(v,v),b=dot(ro,v);
  float halfChord=sqrt(max(0.,b*b-a*(dot(ro,ro)-1.)))/a;
  float lo=max(0.,-b/a-halfChord);
  float hi=min(reach,-b/a+halfChord);
  vec3 mid=p+(lo+hi)*.5*rd;
  vec3 q=mid/size;
  float density=max(0.,1.-dot(q,q));
  float billow=.81+.17*sin(mid.x*1.33+mid.z*.72+phase*2.)*cos(mid.y*3.4+.3*sin(phase));
  return max(0.,hi-lo)*density*density*billow*(1.-smoothstep(2.2,22.,lo));
}
void main(){
  vec3 ray=normalize(worldRay);
  float d=texture2D(front,gl_FragCoord.xy/resolution).x;
  float reach=length(worldRay)*clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,d);
  float mass=pocket(ray,vec3(6.9,-3.6,-38.),vec3(7.2,4.5,7.82),reach);
  mass+=pocket(ray,vec3(-6.9,-3.34,-81.),vec3(6.4,4.38,7.55),reach);
  float fog=1.-exp(-.078*mass);
  vec3 sky=mix(vec3(.688,.828,.957),vec3(.964,.973,1.),smoothstep(-.54,.07,ray.y));
  sky+=.081*max(0.,dot(ray,sun));
  gl_FragColor=vec4(sky,fog*detail);
}`
export const glowFS = `
varying vec3 worldRay;
uniform float phase,detail;
uniform vec3 sun;
void main(){
  vec3 rd=normalize(worldRay);
  vec2 q=rd.xy*abs(sun.z)-sun.xy*(-rd.z);
  float theta=atan(q.x,-q.y);
  float ray=.5+.26*sin(17.*theta+.12*sin(phase))+.16*sin(29.*theta)+.08*cos(67.*theta);
  float cosine=max(0.,dot(rd,sun));
  float a=.018*pow(cosine,8.)+ray*.043*exp(-pow(abs(theta-.52)*4.,2.))*smoothstep(.37,.9,cosine);
  gl_FragColor=vec4(1.,.88,.73,a*detail);
}`
