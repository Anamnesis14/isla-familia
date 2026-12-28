import { Color3, Mesh, StandardMaterial, TransformNode, Vector3, VertexData } from '@babylonjs/core';

// A continuous stack of elliptical sections. Each animated part shares one
// vertex-colour material, including its embroidery, straps and metalwork.
type Ring=[number,number,number,number?,number?];
export class Part {
  p:number[]=[]; c:number[]=[]; indices:number[]=[];
  shape(hex:string,rings:Ring[],n=20,angle=0,x=0,y=0,z=0,wave=0){
    const tint=Color3.FromHexString(hex);
    const cos=Math.cos(angle),sin=Math.sin(angle);
    for(let i=0;i<rings.length;i++){
      const [h,a,b,u=0,v=0]=rings[i];
      for(let j=0;j<n;j++){
        const t=j*2*Math.PI/n,dx=u+a*Math.cos(t),dy=h+wave*Math.sin(2*t+.6);
        const k=this.p.length/3;
        this.p.push(x+dx*cos-dy*sin,y+dy*cos+dx*sin,z+v+b*Math.sin(t));
        this.c.push(tint.r,tint.g,tint.b,1);
        if(i){const q=j===n-1?k+1-n:k+1;this.indices.push(k-n,k,q,q,q-n,k-n);}
      }
    }
  }
  oval(color:string,x:number,y:number,z:number,a:number,b:number,d:number,angle=0,n=12){
    const rings:Ring[]=[];
    const steps=n<9||Math.max(a,b,d)<.063?4:8;
    for(let i=0;i<=steps;i++){
      const t=Math.PI*i/steps;
      rings.push([-b*Math.cos(t),a*Math.sin(t),d*Math.sin(t)]);
    }
    this.shape(color,rings,steps===4?Math.min(n,8):n,angle,x,y,z);
  }
  // A tapered sweep for hair locks, piping and curved blades.
  sweep(color:string,points:number[][],depth=.7,n=8){
    const tint=Color3.FromHexString(color);
    // Two corner-cutting passes keep the tapered silhouettes smooth in profile.
    if(points.length>4 && points.length<14){
      for(let pass=0;pass<2;pass++){
        const smooth=[points[0]];
        for(let i=1;i<points.length;i++){
          const a=points[i-1],b=points[i];
          for(const t of [.25,.75])smooth.push(a.map((v,k)=>v+(b[k]-v)*t));
        }
        points=[...smooth,points[points.length-1]];
      }
    }
    points.forEach(([x,y,z,r],i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)];
      const theta=Math.atan2(b[1]-a[1],b[0]-a[0]);
      for(let j=0;j<n;j++){
        const t=j*2*Math.PI/n,k=this.p.length/3,u=r*Math.cos(t);
        this.p.push(x-u*Math.sin(theta),y+u*Math.cos(theta),z+r*depth*Math.sin(t));
        const v=.68+.37*Math.sin(t)**2+.092*Math.sin(4*t);
        this.c.push(tint.r*v,tint.g*v,tint.b*v,1);
        if(i){const q=j===n-1?k+1-n:k+1;this.indices.push(k-n,q,k,q,k-n,q-n);}
      }
    });
  }
  lock(color:string,path:Vector3[],width:number){
    const tint=Color3.FromHexString(color);
    for(let i=0;i<path.length;i++){
      const t=i/(path.length-1),p=path[i];
      const tangent=path[Math.min(path.length-1,i+1)].subtract(path[Math.max(0,i-1)]).normalize();
      const axis=Vector3.Cross(tangent,new Vector3(0,0,1)).normalize();
      const r=width*(1-t**3);
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5,u=r*Math.cos(a),v=r*Math.sin(a),k=this.p.length/3;
        this.p.push(p.x+axis.x*u,p.y+axis.y*u,p.z+v);
        const light=.59+.47*Math.abs(Math.sin(a))+.15*Math.sin(11*t);
        this.c.push(tint.r*light,tint.g*light,tint.b*light,1);
        if(i){const q=j===9?k-9:k+1;this.indices.push(k-10,k,q,q,q-10,k-10);}
      }
    }
  }
  finish(name:string,parent:TransformNode,mat:StandardMaterial){
    const mesh=new Mesh(name,parent.getScene()),data=new VertexData(),normals:number[]=[];
    // The ring order is right-handed. Babylon computes left-handed normals.
    for(let i=0;i<this.indices.length;i+=3){
      const temp=this.indices[i+1];this.indices[i+1]=this.indices[i+2];this.indices[i+2]=temp;
    }
    VertexData.ComputeNormals(this.p,this.indices,normals);
    data.positions=this.p;data.indices=this.indices;data.colors=this.c;data.normals=normals;
    data.applyToMesh(mesh);mesh.parent=parent;mesh.material=mat;mesh.isPickable=false;
    return mesh;
  }
}
