// Coordinates are measured in dial diameters. Y points down like the page.
const vertex = `attribute vec2 point; varying vec2 uv;
void main(){uv=vec2(point.x,-point.y)*.5+.5;gl_Position=vec4(point,0.,1.);}`;
const fragment = `
precision highp float;
varying vec2 uv;
uniform vec2 size,origin;
uniform float dial,phase;
uniform sampler2D tableMap,china,metal,porcelain,vertical;
const float pi=3.14159265;
float sat(float x){return clamp(x,0.,1.);}
float disk(float d,float r,float blur){return 1.-smoothstep(r-blur,r+blur,d);}
float gauss(float d){return exp(-d*d);}
vec4 photo(sampler2D tex,vec2 xy){
 if(min(xy.x,xy.y)<0.||max(xy.x,xy.y)>1.)return vec4(0.);
 return texture2D(tex,xy);
}
void main(){
 float p=phase;
 vec2 q=(uv*size-origin)/dial;
 float r=length(q),aa=.78/dial;
 float noon=smoothstep(0.,.31,p)*(1.-smoothstep(.31,.66,p));
 float amber=smoothstep(.35,.68,p)*(1.-smoothstep(.69,.845,p));
 float dark=smoothstep(.68,.847,p);
 float ignition=smoothstep(.783,.842,p);
 float bulb=smoothstep(.799,.936,p);
 float low=1.-noon*.82;
 vec2 sun=normalize(vec2(.94-2.45*p,-.62+.38*p));
 vec2 light=normalize(mix(sun,vec2(-.77,-.64),dark));
 vec2 shadow=-light*mix(.11+.042*amber,.059,dark)*low;
 vec3 gold=vec3(1.,.55,.18);
 vec3 twilight=vec3(.038,.17,.236);
 vec3 tint=mix(vec3(1.035,1.02,.988),vec3(1.,1.035,1.07),noon);
 tint=mix(tint,vec3(1.03,.69,.421),amber);
 // Moving venetian shadows and a broad, softer crossbar
 float beam=q.y-q.x*(.48-.58*noon+.086*amber)+p*.78;
 float bands=abs(fract(beam*4.28+.5)-.5);
 float shade=disk(bands,.097+.026*amber,.096)*.202+disk(abs(beam+.6),.047,.025)*.112;
 shade+=disk(abs(q.x+.53*q.y-.76+p*.96),.032,.029)* .08;
 shade*=1.+amber*.52;shade*=smoothstep(-.38,.18,q.x-q.y*.51+.44*amber)*(1.-.81*noon);
 float left=1.-smoothstep(-.66,.35,q.x);
 float pool=length(q-vec2(-.165,-.117));
 float spot=exp(-pow(pool/(.09+.224*bulb),2.5))*bulb;
 float penumbra=gauss(pool/.435)*bulb;
 vec2 coords=uv;
 if(size.x<size.y*1.07){
   coords=vec2(uv.x*.58,uv.y*.58*size.y/size.x);
   coords=uv;
 }else coords.y*=.94;
 vec3 base=size.x<size.y*1.07?texture2D(vertical,coords).rgb:texture2D(tableMap,coords).rgb;
 vec3 day=base*tint*(1.-shade-.045*length(q))*(1.-.12*amber);
 day+=gold*amber*.24*gauss(length(q+vec2(.41,.1))/.47);
 day=mix(day,day*vec3(.91,.87,.82),left*.17);
 vec3 night=pow(base,vec3(1.35))*twilight*(.64+shade*2.8);
 night+=base*(vec3(1.17,.65,.21)*spot+gold*.215*penumbra);
 night+=base*gold*.76*gauss(length(q+vec2(.393,.64))/.29);
 vec3 color=mix(day,night,dark);
 // Etchings: a full circle, twelve long strokes and 60 narrow strokes
 if(r>.398 && r<.508){
    float angle=atan(q.y,q.x)/(2.*pi);
    float major=abs(fract(angle*12.+.5)-.5)*r*2.*pi/12.;
    float minor=abs(fract(angle*72.+.5)-.5)*r*2.*pi/72.;
    float marks=max(disk(major,.0021,aa)*step(.414,r),disk(minor,.00115,aa)*step(.472,r))*step(r,.489);
    marks=max(marks,disk(abs(r-.499),.00122,aa));
    color=mix(color,mix(vec3(.25,.135,.045),vec3(1.,.832,.51),dark),marks*.91);
 }
 if(r>.54){gl_FragColor=vec4(color,1.);return;}
 vec3 topLight=mix(tint,vec3(.2,.29,.31)+bulb*vec3(.905,.61,.285),dark);
 float rim=dot(q,light)/max(.001,r);
 float castShadow=disk(length(q-shadow),.278,.022);
 color*=1.-castShadow*.49;
 color*=1.-.39*disk(length(q-shadow*.43),.282,.028);
 color*=1.-.43*disk(r,.283,.012);
 vec4 dish=photo(china,q/.573+.5);
 vec3 glaze=dish.rgb*topLight*(.855+rim*.21);
 float spec=pow(sat(rim),20.)+.54*pow(sat(-rim),43.);
 glaze+=vec3(1.,.76,.32)*gauss((r-.275)/.0037)*spec*(.36+amber+bulb);
 glaze+=vec3(.7,.98,.8)*.22*gauss((r-.265)/.005)*spec;
 color=mix(color,glaze,dish.a);
 float angle=(225.+450.*p)*pi/180.;
 vec2 axis=vec2(sin(angle),-cos(angle));
 vec2 right=vec2(-axis.y,axis.x);
 vec2 st=vec2(dot(q,right),dot(q,axis));
 vec2 local=st-vec2(dot(shadow,right),dot(shadow,axis))*.36;
 float bowl=length((local-vec2(0.,.407))*vec2(1.66,1.));
 float sh=max(disk(bowl,.072,.016),disk(abs(local.x),.009,.009)*step(.0,local.y)*step(local.y,.38));
 color*=1.-.51*sh;
 vec2 metalUV=vec2(st.x/.101+.5,(.482-st.y)/.444);
 vec4 spoon=photo(metal,metalUV);
 float normal=dot(light,right);
 float shine=gauss((metalUV.x-.5-.27*normal)/.086);
 float flare=gauss((p-.773)/.021)+ignition*(1.-.65*bulb);
 float glint=gauss(length((metalUV-vec2(.5+.21*normal,.202))*vec2(5.,11.)));
 vec3 silver=pow(spoon.rgb,vec3(1.22))*(topLight*(.86+shine*.42)+vec3(.08));
 silver+=vec3(1.,.82,.42)*(glint*flare*1.62+shine*.136);
 color=mix(color,silver,spoon.a);
 color+=gold*glint*flare*.163;
 color*=1.-.57*disk(length(q-shadow*.56),.197,.019);
 color*=1.-.4*disk(r,.203,.011);
 vec4 cup=photo(porcelain,vec2(q.x/.464+.421,q.y/.398+.5));
 vec3 coffee=cup.rgb*topLight*(1.+.086*rim);
 coffee+=vec3(1.,.78,.45)*gauss((r-.189)/.004)*spec*(.18+.54*bulb);
 color=mix(color,coffee,cup.a);
 gl_FragColor=vec4(color,1.);
}`;
export async function renderer(
  canvas: HTMLCanvasElement,
  src: (x: string) => string,
) {
  const gl =
    canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: true,
    }) ||
    canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
    });
  if (!gl) throw Error("WebGL unavailable");
  const program = gl.createProgram()!;
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(s)!);
    gl.attachShader(program, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program)!);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const pos = gl.getAttribLocation(program, "point");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  const u = (key: string) => gl.getUniformLocation(program, key);
  const maps = await Promise.all(
    ["table", "saucer", "spoon", "cup", "portrait"].map(async (file, i) => {
      const img = new Image();
      img.src = src(file + ".webp");
      await img.decode();
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      if (
        typeof WebGL2RenderingContext !== "undefined" &&
        gl instanceof WebGL2RenderingContext
      ) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          gl.LINEAR_MIPMAP_LINEAR,
        );
      }
      gl.uniform1i(
        u(["tableMap", "china", "metal", "porcelain", "vertical"][i]),
        i,
      );
      return tex;
    }),
  );
  const phase = u("phase"),
    size = u("size"),
    origin = u("origin"),
    dial = u("dial");
  return {
    paint(
      p: number,
      w: number,
      h: number,
      cx: number,
      cy: number,
      d: number,
      scale = 1,
    ) {
      if (
        canvas.width !== Math.round(w * scale) ||
        canvas.height !== Math.round(h * scale)
      ) {
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform2f(origin, cx * scale, cy * scale);
      gl.uniform1f(dial, d * scale);
      gl.uniform1f(phase, p);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      for (const t of maps) gl.deleteTexture(t);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    },
  };
}
