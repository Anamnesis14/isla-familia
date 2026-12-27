import { TransformNode, type Scene } from '@babylonjs/core';
import { Craft } from './village-craft';
import type { PetDef } from './pet-catalog';

// Only the equipped guardian is baked. One painted mesh per creature plus shared starlight.
export function buildGuardian(scene: Scene, pet: PetDef) {
  const root = new TransformNode('Amikin ' + pet.name, scene);
  const sign = pet.id.slice(7);
  const twin = sign === 'gemini' || sign === 'pisces';
  const gold = '#ffce73', milk = '#fff4db', ink = '#29203e';
  const bodies = (twin ? [-1, 1] : [0]).map(side => {
    const c = new Craft();
    const coat = side < 0 ? pet.accent : pet.color;
    const trim = side < 0 ? pet.color : pet.accent;
    const oval = c.oval.bind(c);
    const spike = (x:number,y:number,z:number,w:number,h:number) =>
      c.round(trim,x,y,z,w,h,w,true);
    const fish = sign === 'pisces';
    const shell = sign === 'cancer' || sign === 'scorpio';
    const owl = sign === 'libra';
    const horse = sign === 'sagittarius';
    const y = shell ? .39 : horse ? .9 : .66;
    oval(coat,0,y,.13,.74,.62,.62);
    oval(milk,0,y-.09,.365,.48,.29,.17);
    oval(ink,0,y-.07,.453,.078,.052,.04);
    // Gilded brow crest and a constellation collar, visible from either side.
    oval(gold,0,y+.176,.382,.135,.158,.048);
    oval(trim,0,y+.176,.405,.078,.11,.032);
    if(!shell){
      oval(gold,0,y-.235,.035,.61,.094,.485);
      oval(trim,0,y-.23,.036,.625,.047,.49);
      oval(gold,0,y-.28,.287,.142,.156,.065);
      oval(coat,0,y-.28,.319,.086,.099,.032);
    }
    if (!shell) oval(coat,0,.42,-.13,.55,.56,fish || horse ? .94 : .62);
    if (sign === 'leo') {
      for (let i=0;i<12;i++) {
        const a=i*Math.PI/6;
        oval(i%2 ? trim : gold,.36*Math.cos(a),y+.34*Math.sin(a),-.015,.29,.29,.24);
      }
      oval(trim,0,.57,-.49,.23);
    }
    if (sign === 'scorpio' || sign === 'aquarius') {
      for (let i=0;i<9;i++) {
        const angle=i*.31;
        oval(i%2 ? coat : trim,0,.75-.43*Math.cos(angle),-.21-.45*Math.sin(angle),.25-i*.012);
      }
      spike(0,1.22,-.43,.21,.34);
    }
    for (const s of [-1,1]) {
      if (owl) oval(milk,s*.16,y,.354,.33,.35,.13);
      const z=owl ? .427 : .396;
      oval(ink,s*.158,y,z,.129,.166,.074);
      oval(trim,s*.158,y-.029,z+.026,.092,.082,.027);
      oval(ink,s*.158,y+.006,z+.031,.084,.112,.025);
      oval(milk,s*.171,y-.037,z+.042,.019);
      oval('#ffffff',s*.158-.016,y+.033,z+.046,.042);
      oval('#ffaba0',s*.235,y-.076,.347,.094,.044,.042);
      if (shell) {
        for (let i=0;i<3;i++)
          oval(trim,s*.34,.24,.18-i*.18,.42,.082,.098,s*(i-1)*.55);
        oval(coat,s*.48,.45,.29,.32,.28,.26);
        oval(trim,s*.41,.565,.37,.14,.18,.13);
        if (sign==='cancer') oval(milk,s*.16,.72,.09,.16);
      } else if (fish || sign==='capricorn') {
        oval(trim,s*.16,.48,-.65,.28,.12,.54,-s*.68);
        oval(trim,s*.33,.44,.012,.28,.09,.27,s*.4);
      } else if (!owl && sign!=='aquarius') {
        for (const foot of [.1,horse ? -.42 : -.27])
          oval(milk,s*.158,.185,foot,.18,.32,.21);
      }
      if (!shell && !fish && sign!=='aries')
        spike(s*.225,y+.267,.07,.205,.32);
      switch(sign) {
        case 'aries':
          for (let i=0;i<13;i++) {
            const a=i*.46, r=.19-i*.011;
            oval(i<9 ? trim : gold,s*(.385+r*Math.cos(a)),.815+r*Math.sin(a),.122+i*.006,.127-i*.004);
          }
          break;
        case 'taurus':
          oval(gold,s*.34,.735,.01,.32,.17,.18);
          spike(s*.46,.91,.01,.192,.44);
          break;
        case 'pisces':
          for(let i=0;i<3;i++)
            oval(i===1?gold:trim,s*(.22-i*.032),.5,-.18-i*.105,.11,.145,.156);
          break;
        case 'sagittarius':
          for(let i=0;i<4;i++) oval(i%2?gold:trim,s*.066,.54+i*.06,-.48-i*.065,.14,.27,.22);
          oval(gold,s*.265,.61,.17,.135,.35,.15);
          break;
        case 'gemini':
          oval(trim,s*.19,.59,-.39,.22,.32,.46,-s*.56);
          break;
        case 'virgo':
        case 'aquarius':
        case 'capricorn':
          c.pole(gold,{x:s*.16,y:.86,z:0},{x:s*.31,y:1.22,z:-.16},.069);
          if(sign==='virgo') c.blossom(s*.31,1.22,-.16,'#ff99bd',.24);
          else spike(s*.31,1.24,-.16,.119,.22);
          break;
        case 'libra':
          c.pole(gold,{x:s*.46,y:.67,z:0},{x:s*.46,y:.24,z:0},.024);
          oval(gold,s*.46,.22,0,.32,.076,.32);
          oval(trim,s*.46,.32,0,.125);
          break;

      }
      if (owl || horse || sign==='virgo')
        for(let i=0;i<3;i++)
          oval(i===1 ? milk : trim,s*(.36+i*.086),.55+i*.085,-.21,.19,.12,.56,-s*.86);
    }
    // A small spray of luminous markings along the back faces the follow camera.
    for(let i=-1;i<=1;i++)
      oval(i===0?gold:trim,i*.108,y+.06,-.161+Math.abs(i)*.016,.064,i===0?.145:.088,.052);
    const body=c.finish(root,pet.name+' spirit');
    body.scaling.setAll(twin ? .65 : 1);
    body.position.x=side*.355;
    return body;
  });
  const fishLike=sign==='pisces'||sign==='aquarius'||sign==='capricorn';
  const dust=new Craft();
  for(let i=0;i<5;i++) {
    const a=i*Math.PI*.4, x=.65*Math.cos(a), z=.65*Math.sin(a);
    dust.oval(gold,x,.24+i*.16,z,.039,.139,.039);
    dust.oval(milk,x,.24+i*.16,z,.108,.035,.068);
  }
  const stars=dust.finish(root,pet.name+' constellation',true);
  return {
    root, hover: .28,
    flap(t:number) {
      stars.rotation.y=t*1.3;
      stars.scaling.setAll(.94+.1*Math.sin(t*2.4));
      stars.position.y=.085*Math.sin(t*2);
      bodies.forEach((body,i)=>{
        const wave=Math.sin(t*3.6+i*Math.PI);
        body.rotation.z=wave*(fishLike ? .14 : .065);
        body.rotation.y=Math.sin(t*2+i)*.12;
        body.scaling.y=(twin ? .65:1)*(1+.026*Math.sin(t*3+i));
        body.rotation.x=.05*Math.cos(t*3);
        if(twin) {
          body.position.y=.17+wave*.125;
          body.position.z=.19*Math.cos(t*3.6+i*Math.PI);
        }
      });
    },
  };
}
