import { sunlightGLSL } from './sunlight.js'

// 0 = spherical patch, 1 = bank, 2 = solid cloud core, 3 = island, 4 = sea.
const common = `
uniform float horizon,phase,trackLength,kind;
uniform vec2 painting;
uniform vec3 sun, motion;
uniform sampler2D tex;
varying vec2 st;
varying vec3 point,nWorld,basis;
#ifdef ISLAND
varying vec3 localPoint,localNormal;
varying float feature;
#endif
varying float shadow,density,cover,viewFacing;
varying vec3 away,east,heart;
`

export const surfaceVS =
  common +
  sunlightGLSL +
  `
uniform highp sampler3D vapour;
uniform float studio,scattering;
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
// Point out of the density field, including neighbouring cloud sheets.
float mistAt(vec3 uv){
  vec4 m=textureLod(vapour,uv,1.);
  return mix(m.r,m.a,studio);
}
void insolation(vec3 p) {
  vec3 q=(p-gridOrigin)*gridScale;
  vec4 field=exposureAt(q);
  float light=studio>.5 ? (kind==3.?1.:field.b) : (kind==3.?field.g:field.r);
  shadow=(1.-light)*scattering;
  cover=studio>.5?shadow*.57:scattering*(1.-field.a);
  if(kind==1.||kind==2.){
    vec3 stride=gridScale*1.44;
    vec3 x=vec3(stride.x,0.,0.),y=vec3(0.,stride.y,0.),z=vec3(0.,0.,stride.z);
    away=scattering*vec3(mistAt(q-x)-mistAt(q+x),mistAt(q-y)-mistAt(q+y),mistAt(q-z)-mistAt(q+z));
  }
}
void main(){
  st=uv;
  heart=position;
  basis=normalize(modelMatrix[2].xyz);
  viewFacing=kind==1.?dot(normalize(cameraPosition-modelMatrix[3].xyz),basis):1.;
  east=normalize(modelMatrix[0].xyz);
  if(kind==0.){
    east=normalize(mat3(modelMatrix)*vec3(cos(painting.y),sin(painting.y),0.));
  }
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
  away=vec3(0.);
  shadow=0.; cover=0.;
  if(kind>0.&&scattering>.001)insolation(point);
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
uniform float amount,stationDepth,studio,weighted,level,backing;
uniform sampler2D undercoat,reliefMap;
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
  if(kind==2.)a=mix(.76,.901,ink.a);
  else a*=smoothstep(.0,kind==0.?.103:.009,min(edge.x,edge.y));
  if(kind==0.&&level==1.)a*=.345+.655*smoothstep(.28,.854,ink.g/max(ink.a,.01));
  if(kind==1.||kind==2.){
    float facing=dot(normalize(nWorld),eye);
    float close=studio>.5?1.:1.-smoothstep(11.,34.,length(cameraPosition-point));
    filaments=fleck(uv);
    float broken=1.-min(1.,abs(facing));
    float ragged=filaments+.37*fleck(uv*1.891);
    float side;
    if(kind==1.){
      // The far side of a fold must taper to zero BEFORE the surface
      // turns away. A second visible side makes a sharp, doubled rim.
      float plane=dot(basis,eye);
      float facingSheet=facing*sign(plane);
      float taper=facingSheet*(1.+mix(.51,.89,close)*ragged*broken);
      side=smoothstep(.105,.635+.124*close,taper);
      // A heavily curved wing can point at the eye even with the sheet
      // nearly edge-on. Soften that strip using the whole sheet as well.
      side*=smoothstep(.113,.491,abs(plane));
      side*=mix(1.,smoothstep(.173,.484,abs(viewFacing)),backing);
      side*=1.-backing*(1.-smoothstep(-.218,.217,plane));
      // Filter the matte independently from the paint. Keep the dense
      // centre and loose cirrus. Subpixel sky flecks must not become ink.
      float plume=texture2D(reliefMap,uv).a;
      float rim=backing*(1.-smoothstep(.657,.985,plume));
      float coat=mix(a,plume,(.29+.185*close)*rim);
      // Keep translucent paint inside its footprint. The blurred density
      // can support a fine stroke but cannot fill an empty sky pixel.
      a=min(coat,1.64*ink.a)*mix(1.,smoothstep(.129,.368,plume),rim);
      float blue=(ink.b-ink.r)/max(.05,ink.a);
      float stain=smoothstep(.24,.397,blue)*(1.-smoothstep(.252,.494,ink.g/max(.05,ink.a)));
      a*=1.-.82*stain*(1.-smoothstep(.707,.969,plume))*backing;
      a=clamp(a+filaments*a*(1.-a)*.946*close,0.,1.);
    }else{
      side=smoothstep(.31,.899,facing*(1.+ragged*broken));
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
  // Apply the opacity bias along the ray, independent of view heading.
  float z=(1.+min(900.,8.5*q*q+3.12*q)/max(length(cameraPosition-point),.001))/gl_FragCoord.w;
  gl_FragDepth=(1.-clipRange.x/z)*clipRange.y/(clipRange.y-clipRange.x);
  // Split track position over two channels so slow motion is continuous.
  float s=clamp((stationDepth+32.)/224.,0.,1.)*255.;
  gl_FragColor=vec4(a,floor(s)/255.,fract(s),1.);
}`

export const paintFS =
  samplePaint +
  `
uniform sampler2D front,coverageMap,vista,underMap;
uniform vec2 resolution, clipRange;
uniform float detail,focus,proof;
layout(location=1) out vec4 veilInk;
layout(location=2) out vec4 opticalDepth;
layout(location=3) out vec4 terrainInk;

// The sea has its own world-space projection. Remove the perspective of
// two painted strips before draping them over the undulating cloud deck.
vec4 deckSample(sampler2D floorMap,sampler2D channelMap,float u,float v,vec2 gx,vec2 gy){
  float row=.542+.719*v;
  float x=.514+u*(row+.035);
  vec4 a=textureGrad(floorMap,vec2(x,1.-row),gx,gy);
  vec4 b=textureGrad(channelMap,vec2(.518+u*.529,.317-v*.551),gx,gy);
  return mix(a,b,.56);
}
vec4 sea(sampler2D a1,sampler2D a2){
  vec2 p=vec2(point.x,-point.z);
  float bend=2.4*sin(p.y*6.2831853/trackLength+.76)+.6*cos(p.y*12.566371/trackLength+.32);
  // Overlap the neighbouring swaths at their frayed edges.
  float u=(p.x-bend)/29.;
  float v=p.y/trackLength;
  vec2 g=vec2(u*.365,v*.654);
  vec2 gx=dFdx(g),gy=dFdy(g);
  float q=fract(v+.188+.022*sin(u*2.94));
  float a=fract(u);
  float b=fract(u+.5)-.5;
  vec4 one=mix(deckSample(a1,a2,.62*b,q,gx,gy),deckSample(a1,a2,.62*b,q-1.,gx,gy),smoothstep(.327,.673,q));
  float r=fract(q+.446);
  float j=.634*(a-.5);
  vec4 two=mix(deckSample(a1,a2,j,r,gx,gy),deckSample(a1,a2,j,r-1.,gx,gy),smoothstep(.327,.673,r));
  return mix(one,two,smoothstep(.234,.463,abs(b)));
}
float nearSurface(){
  float d=texture2D(front,gl_FragCoord.xy/resolution).x;
  return clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,d);
}
// White water scatters the same sunlight irrespective of the colour of
// the source sky. The material stores broad baked light, two slopes and
// density. Preserve the finer value and colour variation of the brush.
const vec3 luma=vec3(.245,.675,.08);
vec3 daylight(){
  return mix(vec3(1.41,.937,.57),vec3(1.187,1.058,.906),smoothstep(.13,.52,sun.y));
}
// Three projections keep the strokes on a closed core readable at
// the two sides where a single projection collapses to a line.
vec4 corePaint(sampler2D atlas){
  vec3 v=heart;
  vec3 w=pow(abs(v),vec3(4.));
  w/=max(dot(w,vec3(1.)),.00001);
  vec2 mid=vec2(.533,.439);
  return texture2D(atlas,mid+.57*v.zy)*w.x+
         texture2D(atlas,mid+.63*v.xz)*w.y+
         texture2D(atlas,mid+.56*v.xy)*w.z;
}
vec3 lightCloud(vec3 pigment,vec4 material,vec3 n,vec3 eye,vec2 uv){
  float l=dot(pigment,luma);
  float baked=material.r;
  float brush=clamp(l-baked,-.36,.36);
  // Recover pigment strength from the interior. The contrast between
  // the source sky and the alpha edge does not represent cloud relief.
  float boundary=kind==1.?1.-smoothstep(.19,.901,material.a):0.;
  float spill=smoothstep(.259,.575,pigment.b-pigment.r)*(1.-smoothstep(.22,.72,l));
  float reject=max(boundary,spill);
  brush=mix(brush,clamp(brush,-.058,.105),reject);
  // Background blue can remain in small notches inside opaque paint.
  // Use a broader footprint to locate these edges, then compress only
  // negative contrast. A hard colour key would outline the notch again.
  if(kind==1.&&backing>0.){
    float surround=textureLod(reliefMap,uv,3.68).a;
    float margin=(1.-smoothstep(.736,.99,surround))*backing*smoothstep(.342,.676,baked);
    float low=min(0.,brush+.019);
    brush+=margin*(low/(1.-26.*low)-low);
  }
  float veil=1.-smoothstep(.115,.94,material.a);
  float mu=max(0.,dot(-eye,sun));
  float forward=.38*pow(mu,5.)+.62*pow(mu,26.);
  vec2 slope=(material.gb-vec2(128./255.))*2.;
  vec3 right=normalize(east);
  vec3 up=cross(basis,right);
  float cap=smoothstep(.17,.84,st.y);
  if(kind==0.){
    // Transport the brush directions over the curved sky.
    right=normalize(right-n*dot(n,right));
    up=normalize(cross(n,right));
    n=normalize(.443*n+(.987*cap-.426)*up+(st.x-.5)*right*1.52);
  }else if(kind==4.){
    cap=.58;
    up=vec3(0.,0.,-1.);
  }else{
    // Use the exterior of the whole bank to bridge adjacent paintings.
    n=normalize(n*.754+.953*away+vec3(0.,.794*(cap-.391),0.));
  }
  vec3 face=normalize(n+1.12*(right*slope.x+up*slope.y));
  float incidence=dot(face,sun);
  // Follow the projected sun direction a short distance through the
  // painting. Lobes that reach clear sky first carry a thinner, brighter rim.
  float lip=0., attenuation=1.;
  if(kind<1.5){
    vec2 toLight=vec2(dot(sun,right),dot(sun,up));
    vec2 d=toLight*clamp(.064*vec2(1./painting.x,1.),vec2(.016),vec2(.085));
    float edge=textureLod(reliefMap,uv+d*.54,1.).a;
    float farther=textureLod(reliefMap,uv+d,2.).a;
    lip=clamp(.16+.91*material.a-.61*edge-.46*farther,0.,1.);
    lip*=smoothstep(-.62,.31,incidence);
    if(kind==0. && level>1.5 && level<3.5){
      // The distant crowns lie outside the valley grid. Integrate a
      // short path through their own painted density facing the sun.
      vec2 w=uv+d*2.18;
      vec2 bounds=min(w,1.-w);
      float top=textureLod(reliefMap,w,3.).a*smoothstep(.0,.089,min(bounds.x,bounds.y));
      float thickness=.354*edge+.471*farther+.618*top;
      float facing=smoothstep(-.66,.52,dot(normalize(nWorld),sun));
      attenuation=exp(-thickness*mix(.713,.089,facing));
    }
  }
  float crest=clamp(.52+.48*face.y,0.,1.);
  float direct=smoothstep(-.37,.942,incidence);
  float open=(1.-shadow)*attenuation;
  float rim=pow(1.-abs(dot(face,eye)),2.);
  float glow=forward*(.1+.39*veil+.24*rim);
  float diffuse=.039+.18*crest+.545*direct*(.41+.59*crest)+.146*crest*cap;
  diffuse*=.551+.449*cap;
  float silver=(.146+.57*forward)*veil+glow+.29*rim*(.18+.82*direct);
  float sunlit=open*diffuse+sqrt(open)*(.083+silver+.494*lip);
  // Directly facing the sun, shade the gaps between bright lobes.
  float broad=smoothstep(.23,.96,dot(eye,sun));
  sunlit*=1.-broad*(.289-.091*lip);
  if(kind==0.){
    float lift=smoothstep(.08,.83,st.y);
    sunlit*=level==4.?.474:mix(.384,1.,lift);
    if(level==1.)sunlit*=.74;
  }
  if(kind==4.)sunlit*=.903;

  // Work in linear light. In deep shadow only a blue skylight and
  // bounce from the cloud deck remain. A translucent edge also receives
  // light travelling towards the eye through the bank.
  float skylight=(1.-.71*cover)*(.27+.55*crest+.18*cap);
  vec3 ambient=vec3(.013,.041,.128)+skylight*vec3(.078,.239,.495);
  ambient*=mix(vec3(.963,.921,.902),vec3(1.075,1.109,1.115),smoothstep(.127,.829,sun.y));
  float relief=clamp(.952+2.94*brush+.517*(baked-.657),.206,1.791);
  vec3 radiance=ambient*sqrt(relief)+daylight()*sunlit*pow(relief,1.37);
  vec3 c=sqrt(max(vec3(.001),radiance));
  vec3 accent=(pigment-l)-vec3(-.101,.007,.251)*(1.-smoothstep(.28,.94,l));
  c+=.254*accent*(1.-reject);
  float ice=1.-smoothstep(.143,.969,sunlit*relief);
  c+=vec3(-.064,-.007,.048)*ice*(.33+.67*smoothstep(.184,.59,c.g));
  c+=vec3(.124,.041,.006)*smoothstep(.375,.838,sunlit*relief);
  c+=.102*vec3(1.,.529,.21)*lip*open;
  c*=mix(1.,weather.y,.61);
  c+=vec3(.044,.026,.014)*brush;
  c+=vec3(-.031,.006,.039)*(weather.z-.45)*(1.-open);
  float localHeight=kind==4.?.5:st.y;
  float fog=weather.x*(1.12-.28*localHeight);
  vec3 mist=mix(vec3(.435,.663,.865),vec3(.949,.971,1.),smoothstep(.392,1.06,c.g));
  c=mix(c,mist,fog);
  c=mix(c,vec3(.589,.792,.918),weather.w*(1.-smoothstep(.0,.48,localHeight)));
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
  // The original island elevation carries a directional wash. Remove
  // broad value differences inside each surface type, but retain the
  // colours of roof tiles, pasture, stone and the drawn window details.
  float base=texture2D(reliefMap,st).r;
  float grassLine=smoothstep(land.x-.032,land.x+.023,p.y);
  float target=mix(.267,.436,grassLine)+.097*smoothstep(land.y-.026,land.y+.014,p.y);
  painted*=mix(1.,clamp((target+.117)/(base+.117),.647,1.621),.81);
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
    vec3 surface=mix(painted,continuation,side*(.917-.78*building));
    // Near a cutout edge the original pigment can contain almost pure
    // sky colour. Continue the adjacent material right up to the rim.
    vec3 border=mix(plateau,.681*wall+vec3(.104,.133,.16),building);
    return mix(border,surface,smoothstep(.219,.827,opacity));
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
  float albedo=dot(pigment,luma);
  float cosine=dot(n,sun);
  float receiving=smoothstep(-.15,.17,cosine)*(.31+.69*max(.0,cosine));
  float occlusion=0.;
#ifdef ISLAND
  occlusion=terrainShadow(localPoint,normalize(localNormal));
#endif
  float visible=(1.-occlusion)*(1.-shadow);
  float up=.5+.5*n.y;
  float rim=pow(max(0.,1.-abs(dot(n,eye))),2.)*pow(max(0.,-dot(eye,sun)),3.);
  vec3 sky=vec3(.283,.391,.629)+vec3(.332,.368,.477)*up;
  vec3 sunlit=daylight()*1.54*receiving*visible;
  vec3 irradiance=sky*(1.-.263*cover)+sunlit;
  vec3 c=pigment*weather.y*sqrt(irradiance);
  c+=vec3(.074,.066,.053)*visible*rim;
  c+=vec3(.034,.045,.063)*(1.-albedo)*(.884-.58*receiving);
  c+=vec3(.054,.091,.126)*(1.-smoothstep(.11,.52,st.y));
  vec3 haze=mix(vec3(.396,.615,.864),vec3(.76,.885,.945),smoothstep(.25,.76,albedo));
  return mix(c,haze,weather.x*(1.15-.35*st.y));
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
  float strength=kind==4.?.442:(kind==3.?1.:.723-.409*white);
  return mix(c,haze,extinction*strength);
}

void main(){
  vec2 uv=flowingUV();
  vec3 delta=cameraPosition-point;
  vec3 eye=normalize(delta);
  float distance=length(delta);
  vec3 n=normalize(nWorld);
  if(dot(n,eye)<0.)n=-n;
  vec4 ink=kind==4.?sea(tex,undercoat):texture2D(tex,uv,-.29-.28*float(kind==3.));
  vec3 pigment=ink.rgb/max(ink.a,.003);
  float flow;
  float a=coverage(ink,uv,eye,flow);
  vec3 color;
  #ifdef ISLAND
  color=lightStone(islandPigment(pigment,ink.a),n,eye);
#else
  {
    vec4 material=kind==4.?sea(reliefMap,underMap):texture2D(reliefMap,uv);
    if(kind==2.){
      vec4 base=corePaint(undercoat);
      vec4 local=corePaint(tex);
      float t=smoothstep(.15,.958,local.a);
      material=mix(corePaint(underMap),corePaint(reliefMap),t);
      pigment=mix(base.rgb/max(.025,base.a),local.rgb/max(.035,local.a),t);
    }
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
    if(kind<1.5&&a<=0.)discard;
    color=lightCloud(pigment,material,n,eye,uv);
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
    if(travel>=end)discard;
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

  color+=vec3(.12,.081,.02)*focus*ink.a;
  veilInk=vec4(0.);
  opticalDepth=vec4(0.);
  terrainInk=vec4(0.);
  float alpha=a*amount;
#ifdef ISLAND
  if(weighted>.5){
    terrainInk=vec4(color,alpha);
    gl_FragColor=vec4(0.);
    return;
  }
#endif
  if(weighted>.5){
    // Blend by local optical depth. At intersections, strokes just behind
    // the dense front gently lose influence as their separation increases.
    float behind=max(0.,depth-nearSurface());
    float weight=-log(max(.001,1.-alpha))*exp2(-.79*behind);
    if(studio<.5){
      float delta=(depth-nearSurface())*distance/max(.001,depth);
      behind=max(0.,delta);
      // Split at the dense surface, in optical depth. A translucent
      // foreground can cover many distant layers without diluting its
      // colour in their sum. Keep attenuation independent of the identity
      // of the sheet that supplied the closest depth.
      float tau=-log(max(.001,1.-alpha));
      // Ease the transition across a full bank. A narrow transition
      // makes a bright outline where one surface overtakes the next.
      float nearPart=smoothstep(.61,11.2,-delta);
      float thin=tau*nearPart;
      float body=tau*(1.-nearPart);
      veilInk=vec4(color,1.)*thin;
      opticalDepth=vec4(body);
      weight=body*exp2(-.49*behind/(1.+.051*behind));
    }
    gl_FragColor=vec4(color,1.)*weight;
  }else gl_FragColor=vec4(color,alpha);
}`
// Draw diagnostic lines separately so they cannot brighten or obscure
// the density buffer. Use the same deformation and the same view depth.
export const borderFS =
  common +
  `
uniform float guides,studio,proof,allFrames,backing;
uniform vec3 frameColor;
uniform vec2 resolution,clipRange;
uniform sampler2D front;
void main(){
  vec3 eye=normalize(cameraPosition-point);
  vec3 n=normalize(nWorld);
  float distance=length(cameraPosition-point);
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

  float mark=guides*(1.-smoothstep(.87,2.27,d));
  if(mark<.008)discard;
  float raw=texture2D(front,gl_FragCoord.xy/resolution).x;
  float z=clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,raw);
  float behind=distance*(1.-z*gl_FragCoord.w);
  if(kind==3.){
    mark*=studio>.5?.69:.52;
    mark*=1.-smoothstep(.001,.045,behind);
  }else if(studio<.5 && proof<.5){
    if(kind==1.){
      float cosine=dot(basis,eye);
      mark*=smoothstep(.142,.471,abs(cosine))*smoothstep(.035,.219,abs(dot(n,eye)));
      mark*=mix(1.,.85,allFrames);
      mark*=1.-.79*backing*(1.-smoothstep(-.218,.217,cosine));
    }
    if(kind==2.)mark*=.29;
    if(kind==4.)mark*=1.-smoothstep(49.,109.,distance);
    float dim=kind==0.? .586:.956;
    mark*=1.-dim*mix(.643,1.,allFrames)*smoothstep(1.19,18.,behind);
  }
  vec3 stroke=mix(frameColor,vec3(.01,.049,.11),smoothstep(.852,1.71,d));
  gl_FragColor=vec4(stroke,mark);
}
`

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
  vec3 top=mix(vec3(.052,.228,.49),vec3(.029,.108,.269),smoothstep(.235,.492,v));
  vec3 middle=mix(vec3(.22,.669,.873),vec3(.044,.314,.667),smoothstep(.037,.246,v));
  vec3 c=mix(middle,top,smoothstep(.093,.392,v));
  c=mix(vec3(.783,.89,.975),c,smoothstep(-.035,.131,v));
  c=mix(vec3(.165,.318,.504),c,smoothstep(-.25,-.028,h));
  c+=vec3(.116,.087,.066)*exp(-abs(h-.04)*8.);
  float mu=clamp(dot(rd,sun),0.,1.);
  float low=1.-smoothstep(.117,.435,sun.y);
  vec3 warm=mix(vec3(1.,.936,.839),vec3(1.,.775,.52),low);
  c+=vec3(.031,.038,.055)*pow(mu,7.);
  c=mix(c,vec3(.989,.831,.658),low*.39*pow(mu,5.)*exp(-4.96*abs(h)));
  c=mix(c,warm,.133*pow(mu,55.)+.426*pow(mu,417.));
  c+=vec3(.539,.566,.572)*pow(mu,5870.);
  c=mix(c,vec3(1.,1.,.966),smoothstep(.999981,.999994,mu));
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
// Sample sunlight along the visible path to each pixel. A shadow occlusion
// into the air moves with its bank even when the sun is off screen.
export const glowFS =
  sunlightGLSL +
  `
varying vec3 worldRay;
uniform float phase,detail;
uniform vec3 sun;
uniform vec2 clipRange,resolution;
uniform sampler2D front;
void main(){
  vec3 ray=normalize(worldRay);
  float depth=texture2D(front,gl_FragCoord.xy/resolution).r;
  float reach=length(worldRay)*clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,depth);
  float mu=max(0.,dot(ray,sun));
  float path=min(reach,48.);
  vec3 origin=(cameraPosition-gridOrigin)*gridScale;
  vec3 stepDir=ray*gridScale*path/18.;
  vec3 p=origin+.5*stepDir;
  float beam=0.;
  for(int i=0;i<18;i++){
    beam+=exposureAt(p).r;
    p+=stepDir;
  }
  float low=1.-smoothstep(.14,.45,sun.y);
  float open=beam/18.;
  float cosine2=mu*mu;
  float forward=cosine2*cosine2;
  float radiance=pow(max(0.,open),1.712)*(.016+.145*forward+.146*pow(mu,33.));
  float air=radiance*(1.-exp(-.045*path));
  vec3 hue=mix(vec3(1.,.941,.812),vec3(1.,.762,.517),low);
  gl_FragColor=vec4(hue,air*detail);
}`
