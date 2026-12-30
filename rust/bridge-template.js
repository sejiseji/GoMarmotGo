/* Rust calculation only; Canvas drawing, event logic and colors stay in JS.
   Synchronous embedded Wasm works for local files; unavailable Wasm falls back. */
(function(g){
 const base64='__WASM_BASE64__';
 function init(){
  try{
   const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
   const e=new WebAssembly.Instance(new WebAssembly.Module(bytes),{}).exports;
   const cap=e.capacity(),input=new Float64Array(e.memory.buffer,e.input_ptr(),cap),output=new Float64Array(e.memory.buffer,e.output_ptr(),cap);
   let used=0,records=[],camera=null,w=0,h=0;
   return {
    begin(cam,width,height){used=0;records.length=0;camera=cam;w=width;h=height},
    add(points,offset,face){
     const n=points.length;
     if(n<3||n>32||used+2+n*3>cap)return false;
     input[used++]=n;input[used++]=offset;
     for(const p of points){input[used++]=p[0];input[used++]=p[1];input[used++]=p[2]}
     records.push({face,points,offset});return true;
    },
    finish(fallback){
     let len=-1;
     try{
      len=e.project(records.length,used,...camera.pos,...camera.right,...camera.up,...camera.front,camera.focal,w,h);
     }catch{}
     if(len<0){
      for(const {face,points,offset} of records){
       const projected=fallback(points,face.color,offset,face.layer,face.skin);
       if(projected)Object.assign(face,projected);else face.rejected=true;
      }
      return false;
     }
     let op=0;
     for(const {face} of records){
      const n=output[op++];
      if(!n){face.rejected=true;continue}
      face.z=output[op++];const whole=output[op++];
      if(!whole||face.skin?.length!==n)face.skin=null;
      const p=new Array(n);
      for(let i=0;i<n;i++)p[i]=[output[op++],output[op++]];
      face.p=p;
     }
     if(op!==len)throw Error('Wasm projection output length');
     return true;
    }
   }
  }catch{return null}
 }
 g.MarmotProjector={init};
})(globalThis);
