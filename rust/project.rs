// Finite polygon projection, near-plane clipping and screen rejection.
// Data moves once per frame. All arithmetic is f64 and uses the JS operation order.
const CAP: usize = 262144;
static mut INPUT: [f64; CAP] = [0.0; CAP];
static mut OUTPUT: [f64; CAP] = [0.0; CAP];
#[no_mangle] pub extern "C" fn input_ptr() -> *mut f64 { std::ptr::addr_of_mut!(INPUT).cast() }
#[no_mangle] pub extern "C" fn output_ptr() -> *mut f64 { std::ptr::addr_of_mut!(OUTPUT).cast() }
#[no_mangle] pub extern "C" fn capacity() -> usize { CAP }
#[inline(always)] fn dot(a: [f64;3], b: [f64;3]) -> f64 { a[0]*b[0]+a[1]*b[1]+a[2]*b[2] }
#[no_mangle]
pub extern "C" fn project(count: usize, used: usize,
 px:f64,py:f64,pz:f64,rx:f64,ry:f64,rz:f64,ux:f64,uy:f64,uz:f64,
 fx:f64,fy:f64,fz:f64,focal:f64,w:f64,h:f64) -> i32 {
 if used>CAP || count>CAP/11 || !focal.is_finite() || w<=0.0 || h<=0.0 { return -1; }
 let input=unsafe{std::slice::from_raw_parts(input_ptr(),CAP)};
 let output=unsafe{std::slice::from_raw_parts_mut(output_ptr(),CAP)};
 let right=[rx,ry,rz];let up=[ux,uy,uz];let front=[fx,fy,fz];
 let mut ip=0usize;let mut op=0usize;
 for _ in 0..count {
  if ip+2>used {return -2;}
  let n=input[ip] as usize;let offset=input[ip+1];ip+=2;
  if !(3..=32).contains(&n)||ip+n*3>used {return -3;}
  let mut raw=[[0.0;3];32];
  let mut all=true;
  for a in &mut raw[..n] {
   let p=[input[ip]-px,input[ip+1]-py,input[ip+2]-pz];ip+=3;
   *a=[dot(p,right),dot(p,up),dot(p,front)];all&=a[2]>0.25;
  }
  let mut clipped=[[0.0;3];64];let mut nc=0;
  for i in 0..n {
   let a=raw[i]; let b=raw[(i+1)%n];let f=a[2]>0.25;let g=b[2]>0.25;
   if f {clipped[nc]=a;nc+=1;}
   if f!=g {
    let t=(0.25-a[2])/(b[2]-a[2]);
    clipped[nc]=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,0.25];nc+=1;
   }
  }
  if op+3+2*nc>CAP{return -4;}
  if nc<3{output[op]=0.;op+=1;continue;}
  let mut l=true;let mut r=true;let mut t=true;let mut b=true;let mut z=0.;
  for (i,a) in clipped[..nc].iter().enumerate(){
   let x=w*0.5+focal*a[0]/a[2];let y=h*0.49-focal*a[1]/a[2];
   l&=x < -1.;r&=x>w+1.;t&=y < -1.;b&=y>h+1.;z+=a[2];
   output[op+3+2*i]=x;output[op+4+2*i]=y;
  }
  if l||r||t||b{output[op]=0.;op+=1;continue;}
  output[op]=nc as f64;output[op+1]=z/nc as f64+offset;output[op+2]=if all{1.}else{0.};
  op+=3+2*nc;
 }
 if ip!=used{return -5;} op as i32
}
