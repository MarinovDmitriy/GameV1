// A living reliquary in place of the two ornamental lilies, on the barrel only.
// One indexed morph mesh per pistol (no light/texture/particle allocation per frame).
import * as THREE from 'three';
const C = h => new THREE.Color(h);
const cold = [C(0x2b1015), C(0x83504a), C(0xc4ae98)], warm = [C(0x21090c), C(0x65121e), C(0x923e3d)];
const iris = C(0x7b211d), pupil = C(0x090405), sclera = C(0x98816e), blood = C(0x2f070c);
const clamp = x => Math.max(0, Math.min(1, x));
export function bloomGeometry(pale = false) {
  const p=[], q=[], cols=[], indices=[], palette=pale?cold:warm;
  const add=(a,b,c)=>{const i=p.length/3;p.push(...a);q.push(...b);cols.push(c.r,c.g,c.b);return i;};
  function grid(rows,columns,fn,reverse=false) {
    const base=p.length/3;
    for(let i=0;i<=rows;i++) for(let j=0;j<=columns;j++) {const [a,b,c]=fn(i/rows,j/columns);add(a,b,c);}
    for(let i=0;i<rows;i++) for(let j=0;j<columns;j++) {const a=base+i*(columns+1)+j,b=a+columns+1; if(reverse)indices.push(a,b,a+1,a+1,b,b+1);else indices.push(a,a+1,b,a+1,b+1,b);}
  }
  // Barrel flanks, within the old lily's length. The grip/trigger, muzzle and firearm axes never move.
  for(const side of [-1,1]) {
    const cy=.054,cz=-.288;
    // Dark recessed nodule with a cloudy iris and a slit pupil. Its edges disappear under the petals.
    grid(10,36,(r,t)=>{const a=t*Math.PI*2, y=cy+Math.sin(a)*r*.013,z=cz+Math.cos(a)*r*.016;
      const x=side*(.026+.009*Math.sqrt(Math.max(0,1-r*r))), slit=(Math.cos(a)*r/.18)**2+(Math.sin(a)*r/.61)**2;
      const col=slit<1?pupil.clone():r<.64?iris.clone().lerp(blood,.26+.23*Math.sin(a*19+r*30)):sclera.clone().lerp(blood,clamp((r-.61)*2.3+.10*Math.sin(a*13+r*8)));
      return [[x,y,z],[x,y,z],col];},side<0);
    // Blood vessels crawling back along the steel, above the existing carved name.
    // A narrow raised relief, not a floating vine: its base is inside the flank.
    for(let branch=0;branch<3;branch++) {
      grid(18,6,(t,v)=>{const a=v*Math.PI*2, rz=(.0022+.00065*Math.sin(t*17+branch))*Math.sin(Math.PI*t)**.35;
        const y=.056+branch*.006+.005*Math.sin(t*Math.PI*2+branch*2), z=-.267+t*(.105-branch*.015);
        const x=side*(.0224+rz*Math.cos(a)), xyz=[x,y+rz*Math.sin(a),z];
        const col=palette[0].clone().lerp(palette[1],.42+.28*Math.sin(t*12+branch));return [xyz,xyz,col];},side<0);
    }
    for(let layer=0;layer<2;layer++) for(let k=0;k<6;k++) {
      const a=k*Math.PI/3+layer*.43, length=(layer?.023:.036)*(1+.085*Math.sin(k*3.7)), width=layer?.0085:.012;
      grid(10,6,(t,v)=>{const u=v*2-1, ripple=.0013*Math.sin(t*19+k*2.7)*Math.abs(u)**2, w=width*Math.sin(Math.PI*t)**.74;
        const across=w*u, rr=.004+length*t, dy=Math.cos(a)*rr-Math.sin(a)*across, dz=Math.sin(a)*rr+Math.cos(a)*across;
        const ridges=.0014*Math.cos(u*Math.PI*5+t*7)*Math.sin(Math.PI*t), edge=.002*Math.abs(u)**2*Math.sin(Math.PI*t);
        const open=[side*(.026+.009*Math.sin(Math.PI*t)+edge+ridges+ripple+layer*.0015),cy+dy,cz+dz];
        // The inner leaves close tightly over the eye, the outer leaves retain a recognizable floral silhouette.
        const f=layer?.42:.76, close=[side*(.027+.015*Math.sin(Math.PI*t)+edge+ridges*.5),cy+dy*f,cz+dz*f];
        const col=palette[0].clone().lerp(palette[1],clamp(.2+.75*t+.12*Math.sin(t*13+k))).lerp(palette[2],clamp(t*t*.66+Math.abs(u)**5*.14));
        col.lerp(blood,clamp(Math.exp(-u*u*80)*.36+.12*Math.sin(t*23+k)*Math.sin(u*10)**2));
        return [close,open,col];},side<0);
    }
  }
  return {positions:p,open:q,colors:cols,indices};
}
export function makeSayonaraBloom(root, pale) {
  const old=[];root.traverse(o=>{if(o.isMesh && ['lily','gold'].includes(o.material?.name) && o.parent?.name==='body')old.push(o);});
  // The gold and lily primitives may be direct body meshes (depending on GLTFLoader's split).
  if(!old.length){const body=root.getObjectByName('body');body?.traverse(o=>{if(o.isMesh&&['lily','gold'].includes(o.material?.name))old.push(o);});}
  const d=bloomGeometry(pale),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(d.positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(d.colors,3));g.setIndex(d.indices);g.computeVertexNormals();
  const open=new THREE.BufferGeometry();open.setAttribute('position',new THREE.Float32BufferAttribute(d.open,3));open.setIndex(d.indices);open.computeVertexNormals();g.morphAttributes.position=[open.attributes.position];g.morphAttributes.normal=[open.attributes.normal];g.computeBoundingSphere();
  const m=new THREE.MeshPhysicalMaterial({name:'sayonara_living_lily',vertexColors:true,metalness:.08,roughness:.39,clearcoat:.48,clearcoatRoughness:.25,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(g,m);mesh.name='living-lily';mesh.userData.noSkin=true;root.add(mesh);
  let k=0;
  return {mesh,setVisible(on){mesh.visible=on;for(const o of old)o.visible=!on;},update(dt,t,n,cast,load,look,scare){
    const full=clamp(n/15), pulse=.055*(1+Math.sin(t*2.2+(pale?1.7:0))), want=clamp(.10+.65*full+pulse+.65*cast+.62*look+.85*scare-.55*load);
    k+=(want-k)*(1-Math.exp(-dt*(scare>0?27:7)));mesh.morphTargetInfluences[0]=clamp(k);
  }};
}
// Rare, opt-out-aware inspection sting. No timers, no forced input or gameplay penalty.
export function canLilyScare({enabled,manual,base,ready,now,last,random}) {return enabled&&manual&&base&&ready&&now-last>=75&&random<.22;}
