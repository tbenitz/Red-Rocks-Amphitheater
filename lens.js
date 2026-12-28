// One optional post pass on WebGL. The mobile defaults render straight to canvas.
export function lens(T,r,scene,camera,state,gpu){
  let target,pass,quad;
  const size=new T.Vector2(),last=new T.Matrix4(),vp=new T.Matrix4();
  function prepare(){
    if(target)return;
    target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
    pass=new T.Scene();
    const shader=new T.ShaderMaterial({
      uniforms:{colorTex:{value:target.texture},depthTex:{value:target.depthTexture},px:{value:new T.Vector2()},focus:{value:25},dof:{value:0},motion:{value:0},near:{value:camera.near},far:{value:camera.far},toPrev:{value:new T.Matrix4()}},
      vertexShader:`varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`
        uniform sampler2D colorTex,depthTex;
        uniform vec2 px;
        uniform float focus,dof,motion,near,far;
        uniform mat4 toPrev;
        varying vec2 coord;
        float depthAt(vec2 t){return near*far/(far-texture2D(depthTex,t).r*(far-near));}
        void main(){
          float z=depthAt(coord),d=texture2D(depthTex,coord).r;
          vec4 prev=toPrev*vec4(coord*2.-1.,2.*d-1.,1.);
          vec2 flow=clamp(.5+.5*prev.xy/max(.001,prev.w)-coord,vec2(-.045),vec2(.045))*motion;
          float rad=clamp(abs(z-focus)/max(z,.25),0.,1.)*dof*14.;
          vec3 rgb=texture2D(colorTex,coord).rgb,light=vec3(0.);
          float occlusion=0.;
          for(int i=0;i<12;i++){
            float t=(float(i)+.5)/12.;
            vec2 dir=vec2(cos(29.1*t),sin(29.1*t))*sqrt(t)*px;
            vec3 p=texture2D(colorTex,coord+dir*max(.78,rad)+flow*t).rgb;
            rgb+=p;
            vec3 b=texture2D(colorTex,coord+dir*7.).rgb;
            light+=max(b-vec3(1.48),vec3(0.));
            float dz=z-depthAt(coord+dir*8.);
            occlusion+=smoothstep(.014,.17,dz)*(1.-smoothstep(.27,1.22,dz));
          }
          gl_FragColor=vec4(rgb/13.*(1.-occlusion*.029)+min(light*.004,vec3(.23)),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      depthTest:false,depthWrite:false
    });
    quad=new T.Mesh(new T.PlaneGeometry(2,2),shader);quad.frustumCulled=false;pass.add(quad)
  }
  function draw(capture=false){
    const use=!gpu&&(state.aperture||state.blur||state.quality>=3||capture)&&r.extensions.has('EXT_color_buffer_float');
    if(!use){r.render(scene,camera);return}
    prepare();r.getDrawingBufferSize(size);
    if(target.width!==size.x||target.height!==size.y)target.setSize(size.x,size.y);
    r.setRenderTarget(target);r.render(scene,camera);
    const u=quad.material.uniforms;u.px.value.set(1/size.x,1/size.y);
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    u.toPrev.value.copy(vp).invert().premultiply(last);last.copy(vp);
    u.focus.value=state.focus;u.dof.value=state.aperture;u.motion.value=capture?0:state.blur;
    r.setRenderTarget(null);r.render(pass,camera)
  }
  return {draw,capture(){draw(true)}}
}
