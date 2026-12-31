// The glass: Adam's logo mark, extruded, refracting a few studio lights. Red, green and blue bend
// by different amounts, which makes the rainbow edges. If this fails to load, the page is simply black there.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const poly = pts => pts.map(([x, y]) => new T.Vector2((x - 64) / 40, (56 - y) / 40));
const roof = new T.Shape(poly([[64,0],[128,48],[128,112],[64,64],[0,112],[0,48]]));
roof.holes.push(new T.Path(poly([[64,22],[40,40],[88,40]])));
const flap = new T.Shape(poly([[64,76],[112,112],[16,112]]));
const geo = new T.ExtrudeGeometry([roof, flap], {depth: .8, bevelEnabled: true, bevelSize: .06, bevelThickness: .09, bevelSegments: 2});
geo.translate(0, 0, -.4);

const material = side => new T.ShaderMaterial({
  side, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {k: {value: side === T.BackSide ? .5 : .8}},
  vertexShader: `varying vec3 n,w,o;void main(){o=position;n=mat3(modelMatrix)*normal;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader: `varying vec3 n,w,o;uniform float k;
    float box(vec3 d,vec3 c,vec3 u,vec2 s){c=normalize(c);u=normalize(u-c*dot(u,c));float f=dot(d,c);if(f<.05)return 0.;
      vec2 p=abs(vec2(dot(d,u),dot(d,cross(c,u))))/f;vec2 e=1.-smoothstep(s*.45,s*1.1,p);return e.x*e.y;}
    float env(vec3 d){return .012+1.5*box(d,vec3(.5,.35,-1.),vec3(1.,.5,0.),vec2(.8,.055))+1.1*box(d,vec3(-.6,-.15,-1.),vec3(.4,1.,0.),vec2(.6,.06))
      +.9*box(d,vec3(0.,1.,.2),vec3(1.,0.,0.),vec2(.8,.16))+1.*box(d,vec3(-1.,.3,.5),vec3(0.,1.,0.),vec2(.8,.13))
      +.8*box(d,vec3(1.,-.2,.4),vec3(0.,1.,.2),vec2(.8,.14))+.5*box(d,vec3(.1,-.8,-.7),vec3(1.,.1,0.),vec2(.9,.06));}
    void main(){vec3 N=normalize(n),V=normalize(w-cameraPosition);if(dot(N,V)>0.)N=-N;
      float q=dot(o,vec3(.9,.45,.7));vec3 warp=vec3(.34,.2,.1)*sin(q*4.2)+vec3(-.1,.16,.08)*sin(q*11.+1.);
      vec3 M=normalize(N+warp);float f=.06+.94*pow(1.-abs(dot(N,V)),4.);
      vec3 c;c.r=env(refract(V,M,1./1.385));c.g=env(refract(V,M,1./1.42));c.b=env(refract(V,M,1./1.46));
      c+=env(reflect(V,N))*f*1.6+vec3(.5,.9,1.)*f*.05;
      gl_FragColor=vec4(c*vec3(.93,.99,1.06)*k,1.);}`
});
const front = material(T.FrontSide), back = material(T.BackSide);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mouse = {x: 0, y: 0};
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; });

for (const canvas of document.querySelectorAll('canvas[data-glass]')) {
  // hero: two marks in opposite corners. face: two marks too, but turning, around Adam's photo on the About page. end: one mark, turning.
  const hero = canvas.dataset.glass === 'hero', face = canvas.dataset.glass === 'face', pair = hero || face;
  const r = new T.WebGLRenderer({canvas, antialias: true});
  r.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2));
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 50);
  cam.position.z = 10;
  const items = (pair ? [0, 1] : [0]).map(() => { const g = new T.Group(); g.add(new T.Mesh(geo, back), new T.Mesh(geo, front)); scene.add(g); return g; });
  let seen = false, px = 0, py = 0;
  const draw = ms => {
    const t = calm ? 0 : ms / 1000;
    px += (mouse.x - px) * .05; py += (mouse.y - py) * .05;
    if (hero) {
      items[0].rotation.set(.5 + Math.sin(t * .3) * .12 + py * .3, -.95 + Math.sin(t * .23) * .18 + px * .4, 2.45 + Math.sin(t * .17) * .06);
      items[1].rotation.set(-.45 + Math.sin(t * .27) * .12 + py * .3, .95 + Math.sin(t * .21) * .18 + px * .4, -.55 + Math.sin(t * .19) * .06);
    } else items.forEach((g, i) => g.rotation.set(.12 + py * .3, (i ? -1 : 1) * (.75 + t * .45) + px * .4, face ? (i ? -.3 : .25) : .05));
    r.render(scene, cam);
  };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const H = 10 * Math.tan(Math.PI / 12), W = H * cam.aspect;
    if (hero) {
      const s = Math.min(.98, .3 + W * .22) * Math.min(1, Math.max(.55, h / 700));
      items[0].scale.setScalar(s); items[1].scale.setScalar(s);
      items[0].position.set(W - .4 * s, H - 1.0 * s, 0);
      items[1].position.set(-W + .4 * s, -H + 1.45 * s, 0);
    } else if (face) {
      const s = W * .227;
      items[0].scale.setScalar(s); items[1].scale.setScalar(s);
      items[0].position.set(W - 2.28 * s, H - 2.5 * s, 0);
      items[1].position.set(-W + 2.28 * s, -H + 2.5 * s, 0);
    } else items[0].scale.setScalar(1.15);
    draw(performance.now());
  };
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; r.setAnimationLoop(seen && !calm ? draw : null); }).observe(canvas);
}
