/* STRUTTURA – litá podlaha ve WebGL.
   Jeden fragment shader kreslí stěnu, světlo a podlahu v perspektivě (nebo pohled shora).
   Používá ho úvodní obrazovka i nástroj nastroje/render.html, který z něj peče statické obrázky. */
(function (global) {
  'use strict';

  var VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes;',
    'uniform float uT, uPour, uLight, uHorizon, uSeed;',
    'uniform float uPattern, uPatternPrev, uFlakes, uGloss, uTop, uBare, uScale;',
    'uniform vec3 uWall, uA, uB, uPA, uPB, uGlow;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}',
    /* tekutý kov: dvakrát pokřivený šum, z něj plochy a tenké žilky */
    'vec3 metal(vec2 q, vec3 A, vec3 B, float amt, float vein, out float bend){',
    ' float t=uT;',
    ' vec2 w1=vec2(fbm(q+vec2(0.,t*.035)),fbm(q+vec2(5.2,1.3)-t*.028));',
    ' vec2 w2=vec2(fbm(q+3.2*w1+vec2(1.7,9.2)),fbm(q+3.2*w1+vec2(8.3,2.8)+t*.02));',
    ' float f=fbm(q+3.4*w2);',
    ' bend=(w2.x-.5);',
    ' float m=smoothstep(.34,.72,f);',
    ' float veins=pow(1.-abs(sin(f*7.+w2.y*4.)),9.)*vein;',
    ' vec3 c=mix(A,B,m*amt*.8);',
    ' c+=B*veins*amt*.55;',
    ' c+=B*pow(w2.x,3.)*amt*.35;',
    ' return c;}',
    /* vsyp: drobné hranaté chipsy ve dvou velikostech */
    'vec3 chips(vec2 p, vec3 base, float sc, float dens, float amt){',
    ' vec2 g=p*sc; vec2 id=floor(g); vec2 f=fract(g)-.5;',
    ' float h=hash(id+uSeed+sc);',
    ' vec2 off=(vec2(hash(id+3.1),hash(id+7.7))-.5)*.5;',
    ' float a=hash(id+5.5)*3.14; vec2 q=f-off; q=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));',
    ' vec2 sz=vec2(.12+.2*hash(id+1.9),.08+.16*hash(id+2.3));',
    ' float s=smoothstep(.04,0.,max(abs(q.x)-sz.x,abs(q.y)-sz.y))*step(1.-dens,h);',
    ' float k=hash(id+11.3);',
    ' vec3 fc=k<.42?vec3(.08,.07,.08):(k<.74?vec3(.9,.89,.87):vec3(.36,.33,.34));',
    ' return mix(base,fc,s*amt);}',
    'vec3 flakes(vec2 p, vec3 base, float amt, float fade){',
    ' vec3 c=chips(p,base,70.,.5,amt*fade);',
    ' c=chips(p+3.3,c,120.,.55,amt*fade);',
    ' return chips(p+7.1,c,38.,.22,amt*fade);}',
    'vec3 beton(vec2 p){',
    ' float n=fbm(p*3.)*.5+noise(p*60.)*.25+noise(p*180.)*.25;',
    ' vec3 c=vec3(.30,.285,.29)+n*.13;',
    ' float st=step(.86,hash(floor(p*90.)));',
    ' return c-st*.07;}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/uRes; float yt=1.-uv.y; float asp=uRes.x/uRes.y;',
    ' vec3 col; float bend=0.;',
    ' if(uTop>.5){',
    '  vec2 p=(uv-.5)*vec2(asp,1.)*uScale+uSeed*3.7;',
    '  col=uBare>.5?beton(p):metal(p,uA,uB,uPattern,1.,bend);',
    '  col=flakes(p*.55,col,uFlakes,1.);',
    '  float sh=exp(-pow((uv.x*.8+uv.y*.6-.75+bend*.25),2.)/.05);',
    '  col+=uGlow*sh*uGloss*.22;',
    ' }else{',
    '  float lx=uLight; float w=.05;',
    '  if(yt<uHorizon){',
    '   float k=yt/uHorizon;',
    '   col=uWall*(.62+.38*k);',
    '   float dx=(uv.x-lx)*asp/1.7;',
    '   float streak=exp(-dx*dx/(w*w))*pow(k,1.6);',
    '   float halo=exp(-dx*dx/(w*w*22.))*pow(k,2.2);',
    '   col+=uGlow*(streak*.34+halo*.16);',
    '   col*=1.-smoothstep(.985,1.,k)*.55;',
    '  }else{',
    '   float d=(yt-uHorizon)/(1.-uHorizon);',
    '   float z=1./(d*1.25+.2);',
    '   vec2 p=vec2((uv.x-.5)*asp*z*4.5, z*4.)*uScale+uSeed*3.7;',
    '   float b1; float b2;',
    '   float vf=smoothstep(4.6,1.2,z)*.8;',
    '   vec3 cur=metal(p*.34,uA,uB,uPattern,vf,b1);',
    '   float det=smoothstep(4.8,2.2,z)*.82+.18;',
    '   cur=mix(mix(uA,uB,.28*uPattern),cur,det);',
    '   vec3 prev=uBare>.5?beton(p*.8):metal(p*.34+31.,uPA,uPB,uPatternPrev,vf,b2);',
    /* čelo vylitého materiálu: rozlévá se z bodu vpravo vpředu */
    '   float dist=length(vec2((uv.x-.66)*asp,(d-.5)*1.9))+(fbm(p*.55+4.)-.5)*.55;',
    '   float R=uPour*uPour*(3.-2.*uPour)*2.3-.3;',
    '   float cov=smoothstep(R,R-.02,dist);',
    '   float rim=smoothstep(R-.09,R-.01,dist)*cov*(1.-step(.999,uPour));',
    '   col=mix(prev,cur,cov);',
    '   bend=b1*cov;',
    '   float fade=smoothstep(9.,2.,z);',
    '   col=flakes(p*.5,col,uFlakes,fade);',
    '   float gl=uGloss*mix(.35,1.,cov);',
    '   float dx=(uv.x-lx+bend*.03*uPattern)*asp/1.7;',
    '   float ww=w*(1.+d*1.6);',
    '   float refl=exp(-dx*dx/(ww*ww))*(1.-d*.55);',
    '   float halo=exp(-dx*dx/(ww*ww*18.))*(1.-d*.7);',
    '   col+=uGlow*(refl*.5+halo*.12)*gl;',
    '   col=mix(col,uWall*.9+uGlow*halo*.2,gl*.42*pow(1.-d,3.));',
    '   col+=uGlow*rim*.5;',
    '   col*=1.-smoothstep(.012,0.,d)*.5;',
    '   col*=mix(.82,1.,smoothstep(0.,.5,d));',
    '  }',
    '  vec2 vg=uv-.5; col*=1.-dot(vg,vg)*.35;',
    ' }',
    ' col+=(hash(gl_FragCoord.xy+fract(uT))-.5)*.018;',
    ' gl_FragColor=vec4(col,1.);',
    '}'
  ].join('\n');

  function hex(h) {
    var n = parseInt(h.replace('#', ''), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  var DEF = {
    wall: '#2B2427', a: '#231d20', b: '#b9b5b6', pa: '#231d20', pb: '#b9b5b6', glow: '#e9c79a',
    pattern: 1, patternPrev: 1, flakes: 0, gloss: 1, top: 0, bare: 1, scale: 1,
    horizon: 0.62, light: 0.7, pour: 1, seed: 0, t: 0
  };

  function createFloor(canvas, opts) {
    var gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: !!(opts && opts.keep) });
    if (!gl) return null;
    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ['uRes', 'uT', 'uPour', 'uLight', 'uHorizon', 'uSeed', 'uPattern', 'uPatternPrev', 'uFlakes', 'uGloss', 'uTop', 'uBare', 'uScale',
      'uWall', 'uA', 'uB', 'uPA', 'uPB', 'uGlow'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });

    var s = {}; for (var k in DEF) s[k] = DEF[k];
    for (var o in (opts || {})) s[o] = opts[o];

    function draw() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uT, s.t); gl.uniform1f(U.uPour, s.pour); gl.uniform1f(U.uLight, s.light);
      gl.uniform1f(U.uHorizon, s.horizon); gl.uniform1f(U.uSeed, s.seed);
      gl.uniform1f(U.uPattern, s.pattern); gl.uniform1f(U.uPatternPrev, s.patternPrev);
      gl.uniform1f(U.uFlakes, s.flakes); gl.uniform1f(U.uGloss, s.gloss);
      gl.uniform1f(U.uTop, s.top); gl.uniform1f(U.uBare, s.bare); gl.uniform1f(U.uScale, s.scale);
      gl.uniform3fv(U.uWall, hex(s.wall)); gl.uniform3fv(U.uA, hex(s.a)); gl.uniform3fv(U.uB, hex(s.b));
      gl.uniform3fv(U.uPA, hex(s.pa)); gl.uniform3fv(U.uPB, hex(s.pb)); gl.uniform3fv(U.uGlow, hex(s.glow));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { state: s, draw: draw, gl: gl };
  }

  global.STRUTTURA_podlaha = { create: createFloor };
})(window);
