// 굳기 전에 퇴근 — 그리기 도구(WebGL2): 말랑한 떡 몸통(실시간 조명) + 그림 조각(한 번에 모아 그리기)
(function (root) {
'use strict';
const N = 40;                                  // 떡 둘레 점 개수
const CX = new Float32Array(N), SY = new Float32Array(N);
for (let i = 0; i < N; i++) { CX[i] = Math.cos(i / N * Math.PI * 2); SY[i] = Math.sin(i / N * Math.PI * 2); }

const VS_B = `#version 300 es
layout(location=0) in vec2 aP; layout(location=1) in vec4 aT; layout(location=2) in vec4 aQ; layout(location=3) in vec4 aC;
uniform vec4 uV; out vec2 vT; out vec2 vD; out vec4 vQ; out vec4 vC;
void main(){ vT=aT.xy; vD=aT.zw; vQ=aQ; vC=aC; gl_Position=vec4(aP.x*uV.x+uV.z, aP.y*uV.y+uV.w, 0., 1.); }`;
const FS_B = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uSkin; uniform vec3 uL, uKey, uAmb, uRim, uBounce; uniform float uTime;
in vec2 vT; in vec2 vD; in vec4 vQ; in vec4 vC; out vec4 o;   // vQ: 겉감 번호, 윤기, 번쩍임, 투명도 · vC: 눌린 그늘, 얼음, 황금, 어둠(음수면 굳은 정도)
void main(){
  vec4 t=texture(uSkin, vec3(vT*.5+.5, vQ.x)); if(t.a<.02) discard; t.rgb/=max(t.a,.001);
  float r2=min(dot(vD,vD),1.), z=sqrt(1.-r2);
  vec3 n=normalize(vec3(vD, z*1.05+.10));
  float bk=1.-step(10.5,vQ.x);                                                        // 1이면 채널 배우(빛이 미리 구워진 겉감), 0이면 돌떡
  float l=dot(t.rgb,vec3(.3,.59,.11)); vec2 g=vec2(dFdx(l),-dFdy(l))*(1.-.62*bk); n=normalize(n-vec3(clamp(g*2.2,-.45,.45),0.));
  float nl=dot(n,uL), dif=clamp((nl+.38)/1.38,0.,1.); dif*=dif*(2.2-1.2*dif);
  vec3 b=t.rgb, sat=mix(vec3(dot(b,vec3(.33))),b,1.35); vec3 lit=uAmb*(.80+.20*n.y)+uKey*dif, avg=uAmb*.84+uKey*.70; lit=mix(lit,mix(avg,lit,.46)*1.13,bk);
  vec3 c=b*lit + b*uBounce*clamp(-n.y*.8+.1,0.,1.);
  float tm=exp(-pow((nl-.02)*3.0,2.)); c+=sat*b*uKey*tm*.24*(1.-.55*bk);                 // 떡 속으로 비치는 빛
  float fr=pow(1.-z,2.6); c+=uRim*fr*(.30+.70*smoothstep(-.2,.9,n.y))*mix(b,vec3(1.),.45)*(1.-.45*bk);
  vec3 hv=normalize(uL+vec3(0.,0.,1.)); float nh=max(dot(n,hv),0.); float gl=vQ.y;
  c+=vec3(1.,.98,.94)*(pow(nh,70.)*.85*gl + pow(nh,14.)*.16*(.35+gl));
  vec2 rf=reflect(vec3(0.,0.,-1.),normalize(vec3(vD,z+.02))).xy; vec2 w=abs(rf-uL.xy*1.02)-vec2(.17,.13); c+=vec3(1.)*gl*.75*smoothstep(.03,-.03,max(w.x,w.y))*step(.012,abs(rf.x-uL.x*1.02))*step(.010,abs(rf.y-uL.y*1.02));
  c*=mix(vec3(1.),vec3(.50,.34,.30),clamp(vC.x,0.,1.)*smoothstep(.45,1.,sqrt(r2)));
  c=mix(c,vec3(.72,.9,1.)*(.45+.6*dif)+fr*.5,vC.y*.75);
  float sw=smoothstep(.0,.14,.14-abs(fract(vD.x*.35+vD.y*.35-uTime*.45)-.5)); c+=vec3(1.,.82,.3)*vC.z*(.18+.55*sw*z+fr*.7);
  c*=1.-max(0.,vC.w)*.55; float hd=max(0.,-vC.w);
  if(hd>.002){                                                                        // 굳기: 위에서부터 돌떡 무늬가 번진다
    vec4 s=textureLod(uSkin,vec3(vT*.5+.5,11.),0.); vec3 sc=s.a>.5?s.rgb/s.a:vec3(.60,.60,.61); float lb=dot(b,vec3(.3,.59,.11)), ls=dot(sc,vec3(.3,.59,.11));
    vec3 q=mix(vec3(ls),sc,.55)*(.52+.62*lb)*(uAmb*.86+uKey*(.18+.95*dif))+uRim*fr*.16; float m=hd*1.42-.20-((.5-.5*vD.y)*.86+(ls-.5)*.30);
    c=mix(c,q,smoothstep(-.03,.05,m)); c+=vec3(1.,.90,.74)*.42*exp(-m*m*240.)*(1.-smoothstep(.85,1.,hd));
  }
  c=mix(c,vec3(1.),vQ.z);
  float a=t.a*vQ.w; o=vec4(c*a,a);
}`;
const VS_S = `#version 300 es
layout(location=0) in vec2 aP; layout(location=1) in vec2 aU; layout(location=2) in vec4 aC; layout(location=3) in vec4 aX;
uniform vec4 uV; out vec2 vU; out vec4 vC; out vec4 vX;
void main(){ vU=aU; vC=aC; vX=aX; gl_Position=vec4(aP.x*uV.x+uV.z, aP.y*uV.y+uV.w, 0., 1.); }`;
const FS_S = `#version 300 es
precision mediump float; uniform sampler2D u0,u1,u2,u3; in vec2 vU; in vec4 vC; in vec4 vX; out vec4 o;   // vX: 그림판 번호, 더하기, 번쩍임, 그늘
void main(){ float k=floor(vX.x*255.+.5); vec4 t; if(k<.5) t=texture(u0,vU); else if(k<1.5) t=texture(u1,vU); else if(k<2.5) t=texture(u2,vU); else t=texture(u3,vU);
  t.rgb=mix(t.rgb,vec3(t.a),vX.z); t.rgb*=1.-vX.w; vec4 c=t*vec4(vC.rgb*vC.a,vC.a); c.a*=1.-vX.y; o=c; }`;
const VS_Q = `#version 300 es
layout(location=0) in vec2 aP; out vec2 v; void main(){ v=aP*.5+.5; gl_Position=vec4(aP,0.,1.); }`;
// 창밖 하늘: 시계에 따라 아침 → 한낮 → 노을 → 밤
const FS_SKY = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform float uT,uDay,uH; uniform vec2 uR; uniform vec3 uA,uB,uC; uniform vec2 uSun; uniform float uNight;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*ns(p); p=p*2.03+7.1; a*=.5; } return s; }
void main(){ float y=clamp((v.y-uH)/(1.-uH),0.,1.); vec3 c=mix(uC,uB,smoothstep(0.,.45,y)); c=mix(c,uA,smoothstep(.35,1.,y));
  vec2 p=vec2(v.x*uR.x/uR.y,v.y); vec2 s=vec2(uSun.x*uR.x/uR.y,uSun.y); float d=length(p-s);
  c+=mix(vec3(1.,.80,.50),vec3(.75,.82,1.),uNight)*(exp(-d*9.)*.55+exp(-d*2.6)*.20); c=mix(c,mix(vec3(1.,.97,.86),vec3(1.,.98,.90),uNight),smoothstep(.036,.032,d));
  if(uNight>.01){ vec2 g=v*vec2(46.,90.); vec2 i=floor(g); float q=h(i); vec2 f=fract(g)-.5; c+=vec3(1.,.95,.85)*uNight*step(.965,q)*smoothstep(.16,.0,length(f))*(.5+.5*sin(uT*2.+q*90.))*y; }
  float k=fb(vec2(p.x*3.2+uT*.012,p.y*7.)); float cl=smoothstep(.50,.78,k)*smoothstep(1.02,.5,y); vec3 cc=mix(mix(vec3(1.),uC,.35),vec3(.20,.24,.42),uNight); c=mix(c,cc,cl*.72);
  o=vec4(c,1.); }`;

function sh(gl, t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
function prog(gl, v, f) { const p = gl.createProgram(); gl.attachShader(p, sh(gl, gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl, gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; }

class GFX {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!cv._keep });
    if (!gl) throw new Error('webgl2'); this.maxS = 4096; this.MB = 90;
    this.pb = prog(gl, VS_B, FS_B); this.ps = prog(gl, VS_S, FS_S); this.pq = prog(gl, VS_Q, FS_SKY); this.pc = prog(gl, VS_Q, `#version 300 es
precision mediump float; in vec2 v; out vec4 o; uniform sampler2D u0; void main(){ o=vec4(texture(u0,v).rgb,1.); }`);
    // 그림 조각 묶음
    this.sf = new Float32Array(this.maxS * 4 * 6); this.su = new Uint8Array(this.sf.buffer); this.n = 0;
    this.sv = gl.createVertexArray(); gl.bindVertexArray(this.sv); this.sb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.sb); gl.bufferData(gl.ARRAY_BUFFER, this.sf.byteLength, gl.DYNAMIC_DRAW);
    const ix = new Uint16Array(this.maxS * 6); for (let i = 0, j = 0; i < this.maxS * 6; i += 6, j += 4) { ix[i] = j; ix[i + 1] = j + 1; ix[i + 2] = j + 2; ix[i + 3] = j; ix[i + 4] = j + 2; ix[i + 5] = j + 3; }
    this.si = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.si); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 20);
    // 떡 몸통: 가운데 점 + 안쪽 고리 + 둘레
    this.vb = 1 + N * 2; this.bf = new Float32Array(this.MB * this.vb * 14); this.bn = 0;
    this.bv = gl.createVertexArray(); gl.bindVertexArray(this.bv); this.bb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bb); gl.bufferData(gl.ARRAY_BUFFER, this.bf.byteLength, gl.DYNAMIC_DRAW);
    const bi = new Uint16Array(this.MB * N * 9); let k = 0; for (let b = 0; b < this.MB; b++) { const o = b * this.vb; for (let i = 0; i < N; i++) { const j = (i + 1) % N; bi[k++] = o; bi[k++] = o + 1 + i; bi[k++] = o + 1 + j; bi[k++] = o + 1 + i; bi[k++] = o + 1 + N + i; bi[k++] = o + 1 + N + j; bi[k++] = o + 1 + i; bi[k++] = o + 1 + N + j; bi[k++] = o + 1 + j; } }
    this.bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, bi, gl.STATIC_DRAW);
    for (const [l, s, of] of [[0, 2, 0], [1, 4, 2], [2, 4, 6], [3, 4, 10]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 56, of * 4); }
    this.qv = gl.createVertexArray(); gl.bindVertexArray(this.qv); const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.tex = [null, null, null, null]; this.rad = new Float32Array(N); this.rd0 = new Float32Array(N); this.view = [1, 1, 0, 0];
    this.light = { L: [-.5, .62, .6], key: [.62, .58, .50], amb: [.56, .54, .56], rim: [.55, .5, .45], bounce: [.10, .07, .05] };
    const e = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, e); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])); this.white = e;
  }
  texture(slot, img, mip = true) {
    const gl = this.gl, t = this.tex[slot] || gl.createTexture(); this.tex[slot] = t; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }
  skins(img, size, count, cols) {                // 겉감 그림 한 장 → 층층이 쌓은 텍스처
    const gl = this.gl, t = this.skin = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); const lv = Math.floor(Math.log2(size)) + 1; gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, gl.RGBA8, size, size, count);
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
    for (let i = 0; i < count; i++) { x.clearRect(0, 0, size, size); x.save(); x.translate(0, size); x.scale(1, -1); x.drawImage(img, (i % cols) * size, Math.floor(i / cols) * size, size, size, 0, 0, size, size); x.restore(); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  size(w, h) { this.cv.width = w; this.cv.height = h; this.w = w; this.h = h; }
  begin() { const gl = this.gl; gl.viewport(0, 0, this.w, this.h); this.px(); }
  px(ox = 0, oy = 0, s = 1) { this.flush(); this.view = [2 / this.w * s, -2 / this.h * s, -1 + ox * 2 / this.w, 1 - oy * 2 / this.h]; }  // 화면 픽셀 좌표(왼쪽 위 0,0)
  sky(o) {                                       // 하늘은 작게 그려 두고 몇 장면마다만 새로 그린다(핸드폰 배터리)
    this.flush(); const gl = this.gl, u = this.pq.u, W = Math.max(64, this.w >> 2), H = Math.max(64, this.h >> 2);
    if (!this.sf0 || this.sw !== W || this.sh !== H) { if (this.sf0) { gl.deleteFramebuffer(this.sf0); gl.deleteTexture(this.st0); } this.sw = W; this.sh = H; const t = this.st0 = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); this.sf0 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); this.sn = 0; }
    gl.disable(gl.BLEND); if (this.sn++ % 5 === 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf0); gl.viewport(0, 0, W, H); gl.useProgram(this.pq.p); gl.bindVertexArray(this.qv); gl.uniform1f(u.uT, o.t); gl.uniform1f(u.uH, o.horizon); gl.uniform2f(u.uR, this.w, this.h); gl.uniform3fv(u.uA, o.a); gl.uniform3fv(u.uB, o.b); gl.uniform3fv(u.uC, o.c); gl.uniform2fv(u.uSun, o.sun); gl.uniform1f(u.uNight, o.night); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.w, this.h); }
    gl.useProgram(this.pc.p); gl.bindVertexArray(this.qv); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.st0); gl.uniform1i(this.pc.u.u0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND);
  }
  // 그림 한 조각. r={k:그림판, x,y,w,h(0~1 좌표)} · 중심 기준 크기 w×h, 회전 a
  spr(r, x, y, w, h, a = 0, R = 255, G = 255, B = 255, A = 255, add = 0, flash = 0, dark = 0, ax = .5, ay = .5) {
    if (!r) return; if (this.n >= this.maxS) this.flush(); const f = this.sf, b = this.su; let i = this.n * 24, j = this.n * 96; const c = a ? Math.cos(a) : 1, s = a ? Math.sin(a) : 0; const x0 = -w * ax, y0 = -h * ay, x1 = x0 + w, y1 = y0 + h;
    f[i] = x + x0 * c - y0 * s; f[i + 1] = y + x0 * s + y0 * c; f[i + 2] = r.x; f[i + 3] = r.y;
    f[i + 6] = x + x1 * c - y0 * s; f[i + 7] = y + x1 * s + y0 * c; f[i + 8] = r.x + r.w; f[i + 9] = r.y;
    f[i + 12] = x + x1 * c - y1 * s; f[i + 13] = y + x1 * s + y1 * c; f[i + 14] = r.x + r.w; f[i + 15] = r.y + r.h;
    f[i + 18] = x + x0 * c - y1 * s; f[i + 19] = y + x0 * s + y1 * c; f[i + 20] = r.x; f[i + 21] = r.y + r.h;
    A = A < 0 ? 0 : A > 255 ? 255 : A; add *= 255; flash *= 255; dark *= 255; for (let q = 0; q < 4; q++, j += 24) { b[j + 16] = R; b[j + 17] = G; b[j + 18] = B; b[j + 19] = A; b[j + 20] = r.k; b[j + 21] = add; b[j + 22] = flash; b[j + 23] = dark; } this.n++;
  }
  // 네 꼭짓점이 다른 조각(꼬리·빔)
  quad(r, p, R, G, B, A, add = 0) { if (this.n >= this.maxS) this.flush(); const f = this.sf, b = this.su; let i = this.n * 24, j = this.n * 96; const U = [r.x, r.x + r.w, r.x + r.w, r.x], V = [r.y, r.y, r.y + r.h, r.y + r.h]; for (let q = 0; q < 4; q++, i += 6, j += 24) { f[i] = p[q * 2]; f[i + 1] = p[q * 2 + 1]; f[i + 2] = U[q]; f[i + 3] = V[q]; b[j + 16] = R; b[j + 17] = G; b[j + 18] = B; b[j + 19] = A; b[j + 20] = r.k; b[j + 21] = add * 255; b[j + 22] = 0; b[j + 23] = 0; } this.n++; }
  flush() {
    const gl = this.gl;
    if (this.bn) { const u = this.pb.u, l = this.light; gl.useProgram(this.pb.p); gl.bindVertexArray(this.bv); gl.bindBuffer(gl.ARRAY_BUFFER, this.bb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.bf, 0, this.bn * this.vb * 14); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.skin); gl.uniform1i(u.uSkin, 0); gl.uniform4fv(u.uV, this.view); const L = l.L, m = Math.hypot(L[0], L[1], L[2]); gl.uniform3f(u.uL, L[0] / m, L[1] / m, L[2] / m); gl.uniform3fv(u.uKey, l.key); gl.uniform3fv(u.uAmb, l.amb); gl.uniform3fv(u.uRim, l.rim); gl.uniform3fv(u.uBounce, l.bounce); gl.uniform1f(u.uTime, this.time || 0); gl.drawElements(gl.TRIANGLES, this.bn * N * 9, gl.UNSIGNED_SHORT, 0); this.bn = 0; }
    if (this.n) { const u = this.ps.u; gl.useProgram(this.ps.p); gl.bindVertexArray(this.sv); gl.bindBuffer(gl.ARRAY_BUFFER, this.sb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sf, 0, this.n * 24); for (let i = 0; i < 4; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[i] || this.white); gl.uniform1i(u['u' + i], i); } gl.uniform4fv(u.uV, this.view); gl.drawElements(gl.TRIANGLES, this.n * 6, gl.UNSIGNED_SHORT, 0); this.n = 0; }
  }
  capture(w, h, fn) {                            // 화면 밖에 그려 그림으로 꺼내기(초상화)
    const gl = this.gl; this.flush(); const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const W0 = this.w, H0 = this.h; this.w = w; this.h = h; gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.px(); fn(); this.flush(); const d = new Uint8ClampedArray(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); this.w = W0; this.h = H0;
    const o = new ImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4, j = (y * w + x) * 4, a = d[i + 3]; const k = a ? 255 / a : 0; o.data[j] = d[i] * k; o.data[j + 1] = d[i + 1] * k; o.data[j + 2] = d[i + 2] * k; o.data[j + 3] = a; } const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(o, 0, 0); return c;
  }
  // 말랑한 몸통 하나. planes: 눌린 면 [nx,ny,거리,굽음,...] (화면 좌표, y 아래로)
  blob(o) {
    if (this.n) this.flush(); if (this.bn >= this.MB) this.flush();
    const { x, y, r, ang, skin, planes, pn } = o, rad = this.rad, rd0 = this.rd0, sq = o.sq || 0, ac = o.ax || 0, as = o.ay || 1, st = o.st || 0, qa = 1 / Math.pow(Math.max(.4, 1 + sq), 2), qb = Math.max(.4, 1 + sq), ca = Math.cos(ang), sa = Math.sin(ang), k = o.shape, kn = k ? k.length : 0, k0 = kn ? ((-ang / 6.283185307 * kn) % kn + kn) % kn : 0; let sum = 0;
    for (let i = 0; i < N; i++) {
      const ux = CX[i], uy = SY[i]; const d = ux * ac + uy * as, d2 = d * d; let q = sq ? 1 / Math.sqrt(d2 * qa + (1 - d2) * qb) : 1;           // 눌림·늘어남(부피는 그대로)
      q += st * (uy > 0 ? uy * uy * .5 : -.25 * uy * uy);                                                                   // 처짐
      if (kn) { const f = (k0 + i * kn / N) % kn, j = f | 0, e = f - j; q *= k[j] + (k[(j + 1) % kn] - k[j]) * e; }          // 배우마다 다른 몸 윤곽
      if (o.w3) q += o.w3 * Math.cos(3 * (i / N * 6.28318) + o.p3);
      rad[i] = rd0[i] = q * r; sum += q * q;
    }
    let ao = 0;
    for (let pass = 0; pass < 2; pass++) {
      let s2 = 0;
      for (let i = 0; i < N; i++) { let q = rad[i]; for (let j = 0; j < pn; j += 4) {
        const c = CX[i] * planes[j] + SY[i] * planes[j + 1]; if (c < .02) continue; const t = planes[j + 2], h = planes[j + 3]; let m;
        if (!h) m = t / c; else { const R = 1 / h, D = t + R, w = R * R - D * D * (1 - c * c); if (w < 0) continue; m = h > 0 ? D * c - Math.sqrt(w) : D * c + Math.sqrt(w); }   // 작은 떡에 눌리면 둥글게 패이고, 큰 떡에 닿은 쪽은 둥글게 파고든다
        const e = r * .10, dd = q - m; if (dd > -e) q = dd > e ? m : q - (dd + e) * (dd + e) / (4 * e); } rad[i] = q; s2 += q * q; }
      if (pass === 0) { const g = Math.min(1.07, Math.sqrt(sum * r * r / Math.max(s2, 1e-6))); if (g < 1.002) break; for (let i = 0; i < N; i++) rad[i] *= g; }
    }
    if (pn > 4) { const t = this.tm || (this.tm = new Float32Array(N)); for (let k = 0; k < 2; k++) { for (let i = 0; i < N; i++) t[i] = rad[i] / rd0[i]; for (let i = 0; i < N; i++) { const q = (t[(i + N - 1) % N] + 2 * t[i] + t[(i + 1) % N]) / 4; if (q < t[i]) rad[i] = rd0[i] * q; } } }   // 두 떡 사이에 낀 뾰족한 모서리를 눅인다
    const f = this.bf; let i0 = this.bn * this.vb * 14, cx = 0, cy = 0; const gl = o.gloss || 0, fl = o.flash || 0, al = o.alpha === undefined ? 1 : o.alpha, ice = o.ice || 0, au = o.gold || 0, dk = o.dark || 0;
    const put = (px, py, dx, dy, a) => { f[i0] = px; f[i0 + 1] = py; f[i0 + 2] = dx * ca + dy * sa; f[i0 + 3] = -(-dx * sa + dy * ca); f[i0 + 4] = dx; f[i0 + 5] = -dy; f[i0 + 6] = skin; f[i0 + 7] = gl; f[i0 + 8] = fl; f[i0 + 9] = al; f[i0 + 10] = a; f[i0 + 11] = ice; f[i0 + 12] = au; f[i0 + 13] = dk; i0 += 14; };
    put(x, y, 0, 0, 0); for (let i = 0; i < N; i++) put(x + CX[i] * rad[i] * .58, y + SY[i] * rad[i] * .58, CX[i] * .58, SY[i] * .58, 0);
    for (let i = 0; i < N; i++) { const q = rad[i] * 1.012, pr = Math.min(1, Math.max(0, 1 - rad[i] / rd0[i]) * 6); ao = pr; put(x + CX[i] * q, y + SY[i] * q, CX[i], SY[i], .10 + ao * .9 + (SY[i] > 0 ? SY[i] * .25 : 0)); cx += CX[i] * (rad[i] - rd0[i]); cy += SY[i] * (rad[i] - rd0[i]); }
    this.bn++; const H = N / 2, Q = N / 4;
    return { cx: x + cx / N, cy: y + cy / N, sx: (rad[0] + rad[H]) / (2 * r) / ((this.s0x = kn ? (k[0] + k[kn >> 1]) / 2 : 1)), sy: (rad[Q] + rad[Q + H]) / (2 * r) / (this.s0y = kn ? (k[kn >> 2] + k[kn * 3 >> 2]) / 2 : 1) };
  }
}
root.GFX = GFX;
})(self);
