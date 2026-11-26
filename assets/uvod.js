/* STRUTTURA – úvodní obrazovka ve WebGL, dvě varianty.
   A „interiér“: fotka místnosti, shader živí jen podlahu (lití, přelití odstínu, odlesk).
   B „shora“: pohled shora na podkladní vrstvu, na kterou se zprava rozlévá metalická pryskyřice.
   Texty a ovládání zůstávají v HTML; bez WebGL je vidět statický obrázek z CSS. */
(function (global) {
  'use strict';

  var VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  var SUM = [
    'precision highp float;',
    'uniform vec2 uRes;',
    'uniform float uT, uPour, uLight, uSeed, uBare;',
    'uniform vec3 uA, uB, uPA, uPB, uGlow;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}',
    'vec3 beton(vec2 p){',
    ' float n=fbm(p*3.)*.5+noise(p*60.)*.25+noise(p*180.)*.25;',
    ' vec3 c=vec3(.30,.285,.29)+n*.13;',
    ' return c-step(.86,hash(floor(p*90.)))*.07;}'
  ].join('\n');

  /* ---------- A: fotka interiéru, živá jen podlaha ---------- */
  var FRAG_A = [
    SUM,
    'uniform sampler2D uImg;',
    'uniform float uObzor, uFocus, uImgAsp, uTint, uTintPrev;',
    'const float VH=.3167;',                                   /* výška paty zdi ve fotce */
    'vec3 odstin(vec3 ph,float lum,vec3 A,vec3 B,float tint){',
    ' vec3 t=mix(A,B,clamp(pow(lum,.8)*1.55,0.,1.));',
    ' t+=(ph-vec3(lum))*.9;',                                  /* teplé odrazy světla zůstávají */
    ' return mix(ph,t,tint);}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/uRes; float yt=1.-uv.y; float asp=uRes.x/uRes.y;',
    ' float s=max(uObzor/VH,max((1.-uObzor)/(1.-VH),asp/uImgAsp));',
    ' float w=asp/(s*uImgAsp);',
    ' float cx=clamp(uFocus,w*.5,1.-w*.5);',
    ' float u=cx+(uv.x-.5)*w;',
    ' float v=VH+(yt-uObzor)/s;',
    ' vec3 ph=texture2D(uImg,vec2(u,v)).rgb;',
    ' float yb=VH+max(0.,u-.83)*.207+step(u,.13)*.008+step(u,.06)*.025;',
    ' float fl=smoothstep(yb-.0015,yb+.0015,v);',
    ' vec3 col=ph;',
    /* klidná plocha pro text: zeď vlevo o něco tmavší */
    ' col*=1.-.34*smoothstep(.72,.05,uv.x)*(1.-fl);',
    ' if(fl>0.){',
    '  float d=clamp((v-yb)/(1.-yb),0.,1.);',
    '  float ds=clamp((yt-uObzor)/(1.-uObzor),0.,1.);',
    '  float z=1./(d*1.25+.2);',
    '  vec2 p=vec2((u-.5)*z*6.,z*4.);',
    '  float lum=dot(ph,vec3(.299,.587,.114));',
    '  vec3 cur=odstin(ph,lum,uA,uB,uTint);',
    '  vec3 prev=uBare>.5?beton(p*.8)*(.5+lum*1.7)+(ph-vec3(lum))*.25:odstin(ph,lum,uPA,uPB,uTintPrev);',
    /* čelo vylité vrstvy se rozlévá z místa vpravo vpředu */
    '  float dist=length(vec2((uv.x-.68)*asp,(ds-.55)*1.9))+(fbm(p*.55+4.+uSeed)-.5)*.55;',
    '  float R=uPour*uPour*(3.-2.*uPour)*2.5-.3;',
    '  float cov=smoothstep(R,R-.02,dist);',
    '  float ziva=1.-step(.999,uPour);',
    '  float rim=smoothstep(R-.08,R-.01,dist)*cov*ziva;',
    '  float stinek=smoothstep(R+.035,R,dist)*(1.-cov)*ziva;',
    '  vec3 f=mix(prev*(1.-.45*stinek),cur,cov);',
    /* odlesk: pruh světla z niky ve zdi, posouvá se s myší a scrollem, kresba podlahy ho láme */
    '  float lx=.5+(.745-cx)/w+uLight;',
    '  float dx=(uv.x-lx+(lum-.22)*.07)*asp/1.7;',
    '  float ww=.045*(1.+ds*1.8);',
    '  float refl=exp(-dx*dx/(ww*ww))*(1.-ds*.5);',
    '  float halo=exp(-dx*dx/(ww*ww*16.))*(1.-ds*.7);',
    '  f+=uGlow*(refl*.26+halo*.07)*mix(.25,1.,cov);',
    '  f+=uGlow*rim*.55;',
    '  col=mix(col,f,fl);',
    ' }',
    ' vec2 vg=uv-.5; col*=1.-dot(vg,vg)*.28;',
    ' gl_FragColor=vec4(col,1.);',
    '}'
  ].join('\n');

  /* ---------- B: pohled shora, pryskyřice se rozlévá po podkladní vrstvě ---------- */
  var FRAG_B = [
    SUM,
    'uniform float uDir, uFront, uSeedPrev;',
    'vec3 metal(vec2 q,vec3 A,vec3 B,out float bend){',
    ' float t=uT;',
    ' vec2 w1=vec2(fbm(q+vec2(0.,t*.03)),fbm(q+vec2(5.2,1.3)-t*.024));',
    ' vec2 w2=vec2(fbm(q+3.2*w1+vec2(1.7,9.2)),fbm(q+3.2*w1+vec2(8.3,2.8)+t*.018));',
    ' float f=fbm(q+3.4*w2);',
    ' bend=w2.x-.5;',
    ' float m=smoothstep(.34,.72,f);',
    ' float veins=pow(1.-abs(sin(f*9.+w2.y*5.)),14.);',
    ' vec3 c=mix(A,B,m*.5);',
    ' c+=B*veins*.6;',
    ' c+=B*pow(w2.x,3.)*.22;',
    ' return c;}',
    'float celo(float k){return k*k*(3.-2.*k)*(uFront+.2)-.2;}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/uRes; float asp=uRes.x/uRes.y;',
    ' vec2 q=(uv-.5)*vec2(asp,1.)*2.4;',
    /* podkladní vrstva: tmavá, matná, s jemnou stopou válečku */
    ' vec3 pod=vec3(.112,.094,.102)+(fbm(q*2.2)-.5)*.022+(noise(vec2(q.x*4.,q.y*46.))-.5)*.012+(noise(q*120.)-.5)*.01;',
    ' float c=mix(1.-uv.x,uv.y,uDir);',                         /* vzdálenost od hrany, odkud se lije */
    ' float e=c+(fbm(q*.85+3.)-.5)*.26+(fbm(q*3.1+9.)-.5)*.06+(noise(q*14.)-.5)*.008;',
    ' float b1,b2;',
    ' vec3 nova=metal(q*.82+uSeed*3.7,uA,uB,b1);',
    ' vec3 stara=metal(q*.82+uSeedPrev*3.7,uPA,uPB,b2);',
    ' float F=celo(uPour);',
    ' float FS=celo(1.);',
    ' float covN=smoothstep(F,F-.0016,e);',
    ' float covS=smoothstep(FS,FS-.0016,e)*(1.-uBare);',
    ' float cov=max(covN,covS);',
    ' float FE=max(F,mix(-1.,FS,1.-uBare));',                   /* nejzazší hrana vylitého materiálu */
    ' vec3 lita=mix(stara,nova,covN);',
    ' float bend=mix(b2,b1,covN);',
    /* odraz okna na lesklé hladině */
    ' float sh=exp(-pow((uv.x-uLight)*.9+uv.y*.38-.34+bend*.16,2.)/.006);',
    ' lita+=uGlow*sh*.24;',
    /* tahy stěrky za čelem */
    ' float tahy=pow(abs(sin(e*70.+fbm(q*1.4)*7.)),14.)*smoothstep(FE-.34,FE-.04,e);',
    ' lita+=uB*tahy*.1;',
    /* hrana: meniskus s odleskem uvnitř, stín na podkladu venku */
    ' float lem=smoothstep(FE-.03,FE-.003,e);',
    ' float linka=smoothstep(FE-.006,FE-.0025,e);',
    ' lita=lita*(1.-.3*lem)+uGlow*lem*.12+vec3(1.,.96,.9)*linka*.6;',
    ' float ziveCelo=smoothstep(F-.03,F-.003,e)*covN*(1.-step(.999,uPour));',
    ' lita+=uGlow*ziveCelo*.3;',
    ' float stin=smoothstep(FE+.018,FE,e)*(1.-cov);',
    ' vec3 col=mix(pod*(1.-.6*stin),lita,cov);',
    ' vec2 vg=uv-.5; col*=1.-dot(vg,vg)*.4;',
    ' col+=(hash(gl_FragCoord.xy)-.5)*.014;',
    ' gl_FragColor=vec4(col,1.);',
    '}'
  ].join('\n');

  function hex(h) {
    var n = parseInt(h.replace('#', ''), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function create(canvas, opts) {
    opts = opts || {};
    var A = opts.varianta !== 'b';
    var gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: !!opts.keep });
    if (!gl) return null;
    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, A ? FRAG_A : FRAG_B);
    if (!vs || !fs) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var jm = gl.getActiveUniform(pr, i).name; U[jm] = gl.getUniformLocation(pr, jm); }

    var s = {
      a: '#211b1e', b: '#bdb8b8', pa: '#211b1e', pb: '#bdb8b8', glow: '#e9c79a',
      tint: 0, tintPrev: 0, bare: 1, pour: 1, light: A ? 0 : 0.62, seed: 0, seedPrev: 0, t: 0,
      obzor: 0.6, focus: 0.5, imgAsp: 4 / 3, dir: 0, front: 0.5
    };
    for (var o in opts) if (o in s) s[o] = opts[o];

    var maFoto = !A;
    function draw() {
      if (!maFoto) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uT, s.t); gl.uniform1f(U.uPour, s.pour); gl.uniform1f(U.uLight, s.light);
      gl.uniform1f(U.uSeed, s.seed); gl.uniform1f(U.uBare, s.bare);
      gl.uniform3fv(U.uA, hex(s.a)); gl.uniform3fv(U.uB, hex(s.b));
      gl.uniform3fv(U.uPA, hex(s.pa)); gl.uniform3fv(U.uPB, hex(s.pb)); gl.uniform3fv(U.uGlow, hex(s.glow));
      if (A) {
        gl.uniform1f(U.uObzor, s.obzor); gl.uniform1f(U.uFocus, s.focus); gl.uniform1f(U.uImgAsp, s.imgAsp);
        gl.uniform1f(U.uTint, s.tint); gl.uniform1f(U.uTintPrev, s.tintPrev);
      } else {
        gl.uniform1f(U.uDir, s.dir); gl.uniform1f(U.uFront, s.front); gl.uniform1f(U.uSeedPrev, s.seedPrev);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    var api = { state: s, draw: draw, varianta: A ? 'a' : 'b', hotovo: Promise.resolve() };
    if (A) {
      api.hotovo = new Promise(function (ok, chyba) {
        var img = new Image();
        img.onload = function () {
          var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
          gl.uniform1i(U.uImg, 0);
          s.imgAsp = img.naturalWidth / img.naturalHeight; maFoto = true; ok();
        };
        img.onerror = function () { chyba(new Error('Fotka úvodu se nenačetla.')); };
        img.src = opts.foto;
      });
    }
    return api;
  }

  global.STRUTTURA_uvod = { create: create };
})(window);
