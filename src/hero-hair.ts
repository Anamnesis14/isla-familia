import { Color3, type Mesh, type Material } from '@babylonjs/core';
import type { CharacterLook } from './character-look';
import { Part } from './sculpt';

type Knot=[number,number,number,number];

// Work in front-view coordinates. Each lock has a centre line, thickness,
// tapered tip and a narrow band of highlights following the bend.
function curl(part:Part, color:Color3, knots:Knot[], depth=.8, steps=3) {
  const samples:number[][]=[];
  for(let i=1;i<knots.length;i++){
    const a=knots[Math.max(0,i-2)],b=knots[i-1],c=knots[i],d=knots[Math.min(knots.length-1,i+1)];
    for(let t=0;t<steps;t++){
      const u=t/steps;
      samples.push(b.map((v,k)=>v+.5*u*((c[k]-a[k])+u*((2*a[k]-5*v+4*c[k]-d[k])+u*(3*(v-c[k])+d[k]-a[k])))));
    }
  }
  samples.push(knots[knots.length-1]);
  const n=12;
  for(let i=0;i<samples.length;i++){
    const [x,y,z,r]=samples[i];
    const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)];
    const theta=Math.atan2(b[1]-a[1],a[0]-b[0]);
    const f=i/(samples.length-1);
    for(let j=0;j<n;j++){
      const angle=j*2*Math.PI/n,edge=Math.cos(angle),surface=Math.sin(angle);
      const k=part.p.length/3,u=Math.max(.0003,r)*edge;
      part.p.push(-x-u*Math.sin(theta),y+u*Math.cos(theta),z+r*surface*depth);
      const gloss=Math.exp(-(((f-.44+.075*edge+.047*Math.sin(9*x))/.124)**2));
      const light=.55+.55*surface*surface+.14*Math.sin(angle*5+f);
      const streak=gloss*(.09+.32*Math.abs(surface)**3)+.105*(1-edge*edge)*Math.sin(3.1*f);
      part.c.push(color.r*light+streak*.38,color.g*light+streak*.39,color.b*light+streak*.66,1);
      if(i){
        const q=j===n-1?k+1-n:k+1;
        part.indices.push(k-n,q,k,q,k-n,q-n);
      }
    }
  }
}

export function sculptHair(head:Part,look:CharacterLook,female:boolean,role:string) {
  const mage=role==='wizard', royal=role==='king'||role==='prince';
  const cut=look.cut??(female?'tail':'swept');
  const tied=cut==='tail',long=tied||cut==='waves',spiky=cut==='spikes';
  const hair=look.hair==='#354267'?'#292648':look.hair;
  const shade=Color3.FromHexString(hair);
  const lock=(knots:Knot[],depth?:number,steps?:number)=>curl(head,shade,knots,depth,steps);
  // Wrap the back of the skull down past the hairline. Staggered nape
  // curls keep the silhouette distinct from behind the player.
  head.shape(hair,[[-.4,0,0,0,-.077],[-.325,.293,.217,0,-.132],[-.198,.435,.308,0,-.164],
    [-.054,.511,.377,0,-.151],[.144,.536,.436,0,-.084],[.274,.494,.434,0,-.029],
    [.392,.415,.377,0,-.016],[.487,.271,.258],[.535,0,0]],32);
  for(let i=-4;i<=4;i++) {
    const a=i*.342,s=Math.sin(a),c=Math.cos(a),side=i>0?1:-1;
    const point=(r:number,y:number,dx:number,width:number):Knot=>[r*s+dx*c,y,-.088-r*c+dx*s,width];
    const tip=-.37+.14*s*s+.021*Math.sin(4*i);
    lock([point(.15,.437,-.076,.074),point(.412,.241,-.09,.14),
      point(.486,.017,-.01,.119),point(.44,-.168,.06,.092),
      point(.375,tip+.06,.065,.049),point(.311,tip,.12*side,0)],1,2);
    if(i%2===0)lock([point(.14,.455,.021,.058),point(.36,.355,.029,.144),
      point(.49,.177,.067,.136),point(.54,.047,.148,.071),point(.529,.075,.245,0)],1.06,2);
  }
  for(const s of [-1,1]) {
    head.oval(look.skin,.474*s,-.138,.045,.101,.112,.081,-s*.36,16);
    const inner=Color3.FromHexString(look.skin).multiply(new Color3(.82,.64,.61)).toHexString();
    head.oval(inner,.497*s,-.139,.109,.052,.065,.019,-s*.38,10);
    head.oval(look.skin,.467*s,-.171,.125,.031,.033,.023);
    if(female&&royal) {
      head.oval('#ecc353',s*.50,-.23,.112,.017,.034,.014);
      head.oval('#fff3d7',s*.50,-.272,.117,.03,.036,.029);
    }
    // Sideburns sit in front of the ears. Keep the centre of the face clear.
    lock([[s*.371,.282,.171,.111],[s*.444,.151,.217,.08],[s*.438,.028,.199,.061],
      [s*.415,-.068,.211,.038],[s*.375,-.118,.229,0]],1.21);
    lock([[s*.278,.35,.079,.13],[s*.461,.227,.098,.142],[s*.538,.084,.071,.103],
      [s*.621,-.014,.045,.045],[s*.607,-.111,.022,0]],1.4);
    lock([[s*.202,.437,.094,.091],[s*.422,.312,.174,.149],[s*.509,.168,.156,.111],
      [s*.64,.106,.107,.056],[s*.727,.162,.051,0]],1.04);
    if(long)lock([[s*.425,.084,.193,.046],[s*.418,-.145,.232,.055],[s*.463,-.268,.239,.052],
      [s*.419,-.366,.28,.038],[s*.392,-.449,.292,.022],[s*.45,-.481,.276,0]],.87);
  }
  if(!mage) {
    // Asymmetric crown, two swept tufts and one loose strand.
    for(const s of [-1,1]){
      const tip=spiky?.59:.436;
      lock([[.085,.462,.022,.076],[s*.22,.455,.142,.126],[s*.437,.384,.14,.108],
        [s*.58,.345,.12,.055],[s*.663,tip,.053,0]],1.21);
    }
    if(!royal) {
      lock([[.185,.355,.056,.085],[-.02,.52,.064,.122],[-.19,.566,.093,.079],
        [-.313,.602,.087,.046],[-.308,.712,.036,0]],.94);
      lock([[.185,.447,.019,.056],[.148,.648,.002,.046],[.041,.726,.009,.037],
        [-.061,.737,.056,.018],[-.152,.707,.074,0]],.88);
      lock([[.108,.403,.075,.113],[.221,.523,.083,.101],[.33,.556,.082,.053],[.403,.651,.06,0]],1.26);
    }
  }
  // Staggered locks share a part above the right brow. Leave enough space
  // between the fringe and the pupils for the wide-eye customization.
  lock([[.119,.424,.206,.079],[-.139,.361,.33,.134],[-.343,.168,.312,.091],
    [-.43,.025,.259,.049],[-.52,-.014,.2,0]],.88);
  lock([[.115,.434,.254,.092],[-.079,.412,.379,.12],[-.351,.241,.36,.115],
    [-.542,.168,.275,.054],[-.677,.247,.184,0]],.91);
  lock([[.117,.421,.31,.088],[.287,.349,.328,.118],[.389,.205,.333,.088],
    [.505,.132,.275,.049],[.57,.178,.217,0]],.97);
  lock([[.109,.392,.346,.047],[.227,.307,.402,.075],[.304,.175,.395,.052],
    [.32,.096,.364,.025],[.299,.05,.343,0]],.99);
  if(spiky){
    for(const s of [-1,1])for(let i=0;i<3;i++) {
      const x=s*(.128+i*.125);
      lock([[x*.6,.326,.272,.098],[x,.438,.316,.085],[x*1.21,.518,.331,.056],
        [x*1.44,.715-i*.067,.289,0]],.84);
    }
  }
  lock([[.122,.403,.298,.051],[.011,.417,.436,.085],[-.188,.343,.45,.098],
    [-.351,.289,.428,.061],[-.458,.338,.364,0]],.89);
  lock([[.145,.387,.359,.041],[.061,.336,.461,.074],[-.068,.188,.473,.074],
    [-.168,.102,.458,.033],[-.268,.085,.422,0]],.83);
  lock([[.167,.359,.371,.023],[.089,.363,.445,.067],[.001,.227,.488,.083],
    [-.034,.102,.498,.059],[long?-.058:-.024,.053,.492,.036],[long?-.112:.028,long?.021:-.04,.478,0]],.86);
  if(mage||royal){
    const edge=royal?.343:.224,limit=royal?.492:.445;
    for(let i=0;i<head.p.length;i+=3){
      if(head.p[i+1]<=edge)continue;
      const k=Math.min(1,limit/Math.hypot(head.p[i],head.p[i+2]));
      head.p[i]*=k;head.p[i+2]*=k;
      head.p[i+1]=edge+(head.p[i+1]-edge)*(mage?.27:.52);
    }
  }
  if(!long)return;
  const tail=new Part();
  const bow=role==='brawler'?'#e87724':role==='sword'||role==='king'?'#b6263f':role==='prince'?'#294895':'#197e88';
  if(tied){
    // Root of the ponytail is the pivot, so the bow stays fixed as it swings.
    for(let i=-2;i<=2;i++){
      const k=i*.069,offset=i===0?-.105:0;
      curl(tail,shade,[[0,0,0,.104],[.19+k,.108+.021*i,-.045,.126],[.377+k,-.142,-.16+offset,.154],
        [.298+k,-.47,-.251+offset,.16],[.454+k,-.792,-.172+offset,.155],
        [.359+k,-1.128+.061*i,-.125,.106],[.514+k,-1.30+.077*i,-.106,.048],
        [.55+k,-1.221+.082*i,-.092,0]],1.04,4);
    }
    for(let i=0;i<3;i++){
      const f=i*.377;
      curl(tail,shade,[[.16,-f,-.055,.083],[.312,-f-.078,.021,.127],[.459,-f-.23,.047,.106],
        [.667,-f-.31,.042,.052],[.746,-f-.186,.044,0]],.91);
    }
    const bx=mage?-.508:royal?-.446:-.296,by=mage?.135:royal?.257:.471,bz=mage?.218:royal?.315:.356;
    for (const s of [-1,1]) {
      head.shape(bow,[[0,.035,.033],[.053,.051,.057],[.135,.088,.065],[.172,.08,.046],[.176,0,0]],
        12,-s*1.072,bx,by,bz);
      head.sweep(bow,[[bx,by,bz,.025],[bx+.094*s,by-.079,bz-.044,.042],[bx+.163*s,by-.131,bz-.074,0]],.38);
    }
    head.oval(bow,bx,by,bz+.017,.058,.055,.064,.5);
  }else{
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const x=.39+j*.085;
      curl(tail,shade,[[.28*s,.12,0,.122],[x*s,-.124,-.041,.152],
        [(x+.078)*s,-.327,-.023,.109],[x*s,-.517,.026,.107],[(x+.088)*s,-.634,.032,.071],
        [(x+.149)*s,-.592,.042,0]],1.14);
    }
  }
  return (parent:Mesh,mat:Material)=>{
    const mesh=tail.finish('Explorer • flowing hair',parent,mat);
    mesh.position.set(tied?-.32:0,tied?(mage?.055:.423):.086,-.32);
    return mesh;
  };
}
