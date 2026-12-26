// ISSEN costume patterns. Dimensions are authored in the actor's bind pose,
// +Y up and -Z forward. The two swordsmen share anatomy but not equipment.
const soot=0x14161c, black=0x0d1016, gold=0xd4a962,
  bronze=0x916640, vermilion=0xb7251b, oxblood=0x681912, linen=0xebe1c9;
const {cloth,metal,iron,skin,straw,edge,silk,enamel,lace,brocade:pattern,
  crest,bands,ribbon,hem,beam,stone,flame}=PAINT;
function sew(id,coarse=false) {
  const g=new Forge(769+id), B=BONE;
  g.coarse=coarse;
  const rnd=g.random;
  const coat=id ? 0xe3decd : 0x242a31, fold=id ? 0xbdb7a5 : 0x151b23;
  const cloth2=id ? 0x5b5351 : 0x252b34, laces=id ? 0xc4984c : 0xb33320;
  const trim=id ? 0x937032 : 0x62412e, armor=id ? 0x443632 : 0x1f242b;
  const sash=id ? 0x423835 : 0xaf1c17;

  // Quilted lining beneath the articulated iron dō and woven shoulder harness.
  g.part(B.spine);
  g.form(fold,pattern,[[-.05,.163,.12],[.136,.163,.144],[.297,.178,.13],
    [.413,.192,.13],[.483,.222,.124],[.517,.192,.105],[.558,.093,.081]],36,(p,a,v)=>{
    p[2]+=.004*sin(13*a+v*3);return p;
  });
  g.form(0x372329,cloth,[[.479,.077,.064],[.64,.072,.073],[.69,.071,.075,-.025]],16);
  // Collar over the head covering. The hero has long split silk streamers.
  for(let j=0;j<(id?4:5);j++) {
    const y=.505+j*.021,rx=.176-j*.011;
    g.form(id ? (j%2 ? 0xd4ccb8:linen) : (j%2 ? 0xc22316:0x9d1712),silk,
      [[y-.014,rx-.01,rx*.886,0,0,.51],[y,rx+.009,rx*.965],
      [y+.025,rx,rx*.942],[y+.037,rx-.017,rx*.832,0,0,.72]],28,(p,a,v)=>{
        p[1]+=.01*cos(a*2+.8)+.015*sin(a+j*1.2)+.006*sin(6*a+v);
        p[2]-=.029;return p;
      });
  }
  g.part(B.sash);
  g.oval(id?fold:oxblood,silk,-.111,.008,.103,.065,.043,.06);
  for(let j=0;j<(id ? 1:3);j++){
    const len = (id ? .496:1.013)*[1,.763,.473][j], w = [ id?.073:.118,.077,.034 ][j];
    const rip = Array.from({length:17},()=>rnd()*.084);
    const streamer=(u,v,i,k,off=0)=>{
      const t=v*len;
      const taper=(1-.51*v**3);
      return [-.105-t*(.9-j*.074)+.04*sin(t*8+j)*sin(v*PI)+rip[i]*v**11,
        .018-.092*j*v-.21*t+.034*sin(v*6+j)+w*(u-.5)*taper+off,
        .143+.54*t+.017*j+.04*cos(t*7+j)+w*(u-.5)*sin(t*5)*.74+.008*sin(10*u+4*v),
        (.67+.32*min(v*7,1))*(.87+.13*sin(13*u+v*9))];
    };
    g.grid(id?0xc9b898:j===1?0x97120e:0xd91b0b,ribbon,16,23,streamer);
  }
  // Haori and the mobile rear skirt. The hems are uneven and pleated.
  g.part(B.cloak);
  for(const s of [-1,1]){
    const panel=(u,v,i,j)=>{
      const a=s*(.02+u*1.69+.038*sin(v*7));
      const r=.016*sin(21*u+v*3)*(.21+v)+.006*cos(u*49+v*4);
      const dx=.197+.131*v+.07*v*v+r;
      return [sin(a)*dx+s*.026*v*v,
        .056-(.525+.135*cos(a))*v+.021*sin(8*a+1.2*v)*v+.028*sin(a*16)*v**7,
        .014+cos(a)*(.171+.171*v+.023*v*v+r)+.091*v*v,.73+.22*v+.069*sin(21*u+v*3)];
    };
    g.grid(coat,hem,26,15,panel);
  }
  // Obi, crossing knot and utility cords.
  g.part(B.hip);
  g.form(soot,cloth,[[-.09,.224,.156],[.005,.211,.167],[.16,.196,.142]],24);
  for(let j=0;j<5;j++){
    const y=.016+j*.026,r=.212-.003*j;
    g.form(j===1?sash:j===3?trim:0x241d1c,j===3?metal:silk,
      [[y-.009,r,.17],[y+.002,r+.009,.178],[y+.026,r+.006,.174],[y+.031,r,.17]],
      32,(p,a)=>{p[1]+=.014*cos(a+j*.63);return p;});
  }
  for(let j=0;j<3;j++)g.hoop(j===1?laces:trim,lace,[0,.039+j*.013,0],.222,.18,.007,36,(p,a)=>{
    p[1]+=.016*sin(2*a)+.003*cos(12*a+j*2);return p;
  });
  for(let j=0;j<4;j++)g.cord(j===1?gold:laces,lace,[[-.08,.091-j*.012,-.172],
    [-.041,.051+j*.004,-.202],[.013,.064-j*.013,-.194],[.042,.055,-.181]],.009);
  for(let s of [-1,1]) {
    // Tassets at the two sides are suspended independently of the hip.
    g.part(B.apron+(s>0 ? 1 : 0));
    g.form(armor,pattern,[[.008,.093,.109,0,s*.095],[-.26,.111,.109,.012,s*.128]],18);
    // Legs, pleated hakama and tied greaves.
    const k = s>0?1:0;
    g.part(B.leg+k);
    g.form(cloth2,cloth,[[.066,.115,.127,0,0,.42],[-.041,.141,.157],
      [-.15,.147,.16],[-.226,.149,.165],[-.281,.16,.165],[-.348,.143,.151],
      [-.369,.137,.135,0,0,.67],[-.399,.148,.144],[-.429,.13,.128],
      [-.456,.1,.107],[-.471,.081,.079]],32,(p,a,v)=>{
        const q=sin(11*a+2*v+sin(3*a+9*v))*.072+.048*sin(5*a-v*2);
        const taper=.79+.17*ease(.4,.84,v);
        p[0]*=taper+q;p[2]*=taper+q;p[1]+=.015*sin(4*a+v*2)*v;p[3]+=.08*sin(a*11+v*3);return p;
      });
    g.part(B.knee+k);
    g.form(soot,cloth,[[.049,.101,.11],[-.07,.094,.099],[-.179,.078,.082,.013],
      [-.284,.063,.067,.011],[-.383,.06,.065],[-.425,.054,.052]],18);
    for(let j=0;j<5;j++) {
      const a=(j-2)*.52;
      g.grid(armor,iron,3,5,(u,v)=>{
        const t=a+(u-.5)*.463,r=.1-.034*v;
        return [sin(t)*r,-.036-.327*v+.018*cos(a),-cos(t)*r,.7+.3*sin(u*PI)];
      });
    }
    for(let j=0;j<6;j++){
      const y=-[.054,.084,.204,.226,.346,.36][j],r=.107+.111*y;
      g.hoop([trim,black,sash,black,trim,soot][j],lace,[0,y,0],r,r+.006,.008,15);
    }
    g.oval(armor,iron,0,-.024,-.067,.083,.089,.052,12,7);
    g.part(B.foot+k);
    g.form(0x1b1820,cloth,[[.038,.063,.064,.015],[-.012,.07,.097,-.016],
      [-.041,.074,.146,-.044],[-.062,.072,.143,-.044]],18,(p,a)=>{
        p[0]+=s*.009*cos(a);p[1]+=.016*max(0,-cos(a))**4;return p;
      });
    g.form(0x58412e,lace,[[-.054,.076,.144,-.045],[-.067,.078,.146,-.045],[-.083,.074,.141,-.045]],18,
      (p,a)=>{p[1]+=.016*max(0,-cos(a))**4;return p;});
    for(const u of [-1,1]) g.cord(0x8b6945,lace,[[u*.07,-.063,-.04],[u*.041,-.011,-.086],[0,-.022,-.148],[0,-.047,-.161]],.009,5);
    for(let j=0;j<3;j++)g.hoop(cloth2,cloth,[0,.027*j,0],.063,.071,.012,14);

    // Layered sleeves, quilted bracers and five individually curved fingers.
    g.part(B.arm+k);
    g.form(coat,pattern,[[.076,.018,.022],[.046,.072,.081],[.002,.096,.107],
      [-.056,.136,.126],[-.127,.127,.125],[-.166,.12,.113],[-.203,.138,.143],
      [-.251,.133,.138],[-.307,.149,.145],[-.345,.137,.14],[-.356,.093,.091,0,0,.25],
      [-.327,.006,.006,0,0,.17]],26,(p,a,v)=>{
        const d=.012*sin(5*a+4*v)+.008*cos(8*a-3*v)+.006*sin(12*a+v*12);
        p[0]=p[0]*(.592+.211*v)+d*sin(a);p[2]=p[2]*(.708+.104*v)+d*cos(a)+.029*v*v;
        p[1]+=v*(.031*sin(a+.54)+.016*sin(2*a-v));return p;
      });
    for(let j=0;j<2;j++)g.hoop(j?fold:trim,j?cloth:lace,[0,-.33+.025*j,.029],.112,.113,.006,26,(p,a)=>{
      p[1]+=.029*sin(a+.54)+.016*sin(2*a-1);return p;
    });
    g.part(B.wrist+k);
    g.form(black,cloth,[[.062,.039],[.025,.061],[-.04,.063],[-.091,.058],[-.247,.046],[-.31,.042]],20);
    for(const y of [-.035,-.234,-.275]){
      const r=.085+.064*y;
      g.hoop(y<-.25?trim:laces,lace,[0,y,0],r,r+.007,.006,22);
      g.hoop(black,lace,[0,y+.009,0],r+.004,r+.009,.004,22);
    }
    g.part(B.hand+k);
    g.oval(0x372f2c,cloth,s*.027,0,0,.046,.061,.054,10,6);
    for(let j=0;j<4;j++){
      const h=.037-.024*j;
      g.cord(0x403835,cloth,[[s*.048,h,.011],[s*.031,h,-.039],[-s*.011,h,-.049],[-s*.033,h,-.024],[-s*.027,h,.003]],.014,6);
    }
    g.cord(0x59453a,cloth,[[s*.047,.038,.022],[s*.006,.055,.034],[-s*.03,.042,.019],[-s*.034,.017,-.013]],.019,6);
    g.oval(armor,iron,s*.063,.001,.006,.012,.047,.044,8,5);
    // The shoulder plates swing on a pivot between the arm and the spine.
    g.part(B.pad+k);
    for(let n=0;n<3;n++){
      const c=n===0?trim:n===2?gold:laces;
      g.cord(c,lace,[[s*.052,.066-.014*n,-.093],[s*.011,.084-.014*n,-.065],
        [-s*.048,.088-.014*n,0],[-s*.044,.069-.014*n,.072],[-s*.021,.032-.014*n,.095]],.008,6);
    }
    if(!coarse){
      // Silk cross-stitches follow the measured curvature of the scan.
      const point=(y,z,offset=0)=>[
        s*(.15-.285*y-1.52*(z-.019)**2+offset)*(id?1:.942),
        y*(id?1:.879),z*(id?1:.939)
      ];
      for(const z of [-.091,-.064,.082,.105]){
        const cord=id?0xe4c081:0x9f2716;
        const p=point(.008,z,-.003);
        g.oval(id?gold:bronze,metal,...p,.008,.008,.008,8,5);
        for(let j=0;j<6;j++)for(const sign of [-1,1]){
          const y=-.003-.0325*j;
          g.cord(sign===1?cord:id?trim:oxblood,lace,[
            point(y,z+sign*.008,-.007),point(y-.007,z+sign*.005,.003),
            point(y-.024,z-sign*.005,.004),point(y-.03,z-sign*.008,-.008)
          ],.0037,5);
        }
      }
      for(const end of [.0,-.202]){
        g.cord(trim,metal,Array.from({length:18},(_,j)=>point(end,j*.013-.104,.0015)),.0031,5);
      }
    }
  }
  makeHead(g,id);
  katana(g,id);
  return g.done();
}

function makeHead(g,id) {
  g.part(BONE.head);
  const rnd=g.random, flesh=0x98583b;
  if(!id){
  // Head origin is the upper cervical joint. The brows sit in the eye slit above the menpo.
  g.form(flesh,skin,[[-.007,.036,.048,-.041],[.014,.071,.081,-.034],
    [.052,.081,.101,-.02],[.099,.092,.106,-.018],[.128,.094,.11,-.016],
    [.171,.095,.109,-.006],[.21,.077,.09],[.25,.012,.018]],20);
  g.oval(black,cloth,0,.148,.036,.111,.123,.102,18,12);
  g.oval(0x2c1715,skin,0,.116,-.121,.081,.022,.011);
  for(const s of [-1,1]){
    g.oval(flesh,skin,s*.095,.081,-.001,.019,.038,.027,9,6);
    g.oval(0xd6b291,skin,s*.039,.115,-.13,.022,.0055,.0042);
    g.oval(soot,iron,s*.036,.115,-.134,.0058,.006,.003,8,5);
    g.cord(black,cloth,[[s*.009,.124,-.13],[s*.051,.137,-.129],[s*.077,.139,-.109]],[.008,.01,.002],6);
  }
  const mask=0x202027;
  g.form(mask,cloth,[[-.015,.069,.075,-.031],[.014,.089,.1,-.033],
    [.036,.093,.117,-.026],[.079,.104,.121,-.019],[.106,.104,.125,-.013]],
    24,(p,a,v)=>{p[1]+=.013*sin(4*a+v*2)*v;return p;},1.07,5.21);
  g.oval(mask,iron,0,.091,-.132,.029,.028,.028,10,6);
    // Locks escaping underneath a woven kasa.
    for(let k=0;k<97;k+=g.coarse?5:1) {
      const a=(k/96-.5)*3.69+.044*rnd(),s=sin(a),c=cos(a);
      const h=.04+.084*rnd()+.043*cos(3*a), phase=TAU*rnd();
      const width=.002+.009*rnd(),radius=.084+.033*rnd();
      const points=Array.from({length:7},(_,j)=>{
        const t=j/6, curl=radius+.035*t+.014*sin(t*4+phase)-.018*t*t;
        return [curl*s-.061*t**3+.013*sin(t*6.1+phase),.193-(.193+h)*t,
          curl*c+.024+.091*t*t+.013*cos(t*7+phase)];
      });
      g.cord([0x0e1013,0x1c1b1d,0x2a2220,0x161317][k%4],cloth,points,
        [width,width,width,width*.89,width*.76,width*.52,.0004],4);
    }
    const shape=(a,t,j=0)=>{
      const r=.049+.316*t;
      return [r*sin(a),.353-.176*t-.031*t*t+.005*sin(7*a)*t+.003*cos(a*39)*t+j,
        r*cos(a)-.012,.79+.13*t+.046*sin(a*89)+.035*sin(a*51+3*t)];
    };
    g.grid(0x966036,straw,120,8,(u,v)=>shape(u*TAU,v),true);
    g.grid(0x4b2f21,straw,64,2,(u,v)=>shape(u*TAU,v,-.012),true);
    for (let j=0;j<5;j++) {
      const t=[.038,.19,.46,.736,.988][j];
      g.cord(j===4?0x6d4424:0x72522c,lace,Array.from({length:76},(_,k)=>shape(k*TAU/76,t,.002).slice(0,3)),j===4?.006:.0028,4,true);
    }
    for(let j=0;j<126;j+=g.coarse?7:1) {
      const a=j*TAU/126+.009*rnd(),z=.003+.003*rnd();
      const colour=[0xc99756,0x503520,0x976134,0xb57e4c,0x564123][j%5];
      const segs=[0,.35,.72,.971,1+rnd()*.054].map(t=>shape(a,t,z).slice(0,3));
      g.cord(colour,lace,segs,[.0014,.0026,.0032,j%3?.0026:.004,.0008],4);
    }
    g.form(0x513b26,straw,[[.35,.062,.062,-.012],[.36,.052,.052,-.012],[.37,.034,.034,-.012],[.372,.001,.001,-.012]],22);
    for(let j=0;j<2;j++)g.hoop(j?0x831d14:0x332116,lace,[0,.344-.009*j,-.012],.069+.017*j,.069+.017*j,.006,22);
    for(const s of [-1,1])g.cord(0x6e3927,lace,[[s*.18,.24,-.018],[s*.119,.098,-.048],[s*.092,.02,-.077],[0,-.038,-.047]],.005,5);
  } else {
    // A gilt crescent is fastened over the crest on the museum kabuto.
    for(const s of [-1,1]) {
      // The forged pair of horns changes profile as the camera circles the enemy.
      const horn=(u,v,front)=>{
        const w=.044*(1-v**1.56);
        return [s*(.013+.28*sin(v*1.46)+w*(u-.5)),
          .236+.232*v*v+.031*v+(u-.5)*.101*(1-v),
          -.187+.069*v*v+.007*cos(v*8)+front*(.012+.011*sin(u*PI)),.64+.32*u+.18*v];
      };
      for(const face of [-1,1])g.grid(0xe2ab52,metal,6,18,(u,v)=>horn(u,v,face));
      for (let u of [0,1])g.cord(gold,metal,Array.from({length:17},(_,i)=>horn(u,i/16,-1).slice(0,3)),.0045,5);
    }
    g.oval(0x4c3725,iron,0,.227,-.151,.037,.046,.052,16);
    g.oval(gold,metal,0,.235,-.202,.046,.055,.021,16);
    g.oval(0x921f16,enamel,0,.233,-.218,.028,.039,.014,16);
  }
}
function katana(g,id) {
  const binding=id?0x745638:0x312626;
  g.part(BONE.blade);
  g.form(0xd7cdad,cloth,[[-.303,.019,.022],[-.011,.019,.022]],12);
  for(let i=0;i<9;i++)for(let s of [-1,1]){
    const y=-.292+i*.032;
    g.cord(binding,lace,Array.from({length:12},(_,j)=>{
      const a=j*TAU/12;
      return [.02*sin(a),y+s*.012*cos(a),.022*cos(a)];
    }),.005,4,true);
  }
  g.form(bronze,metal,[[-.311,.001],[-.309,.024],[-.291,.025]],14);
  g.form(gold,metal,[[-.025,.023],[-.009,.024],[0,.03]],14);
  g.form(0x503a27,iron,[[-.006,.028],[-.005,.081],[.004,.083],[.007,.025]],28);
  g.hoop(gold,metal,[0,0,0],.082,.082,.004,28);
  for(let j=0;j<10;j++)g.oval(gold,metal,.054*sin(j*TAU/10),.006,.054*cos(j*TAU/10),.009,.004,.009,7,4);
  g.form(gold,metal,[[.005,.015,.024],[.049,.012,.022]],8);
  // Single curved blade with a polished ridge, bright edge, dark fuller and tapered kissaki.
  const cross=[[-.019,.005],[-.007,.007],[-.004,.006],[.003,.006],[.012,.003],[.021,0]];
  for(const side of [-1,1])for(let j=0;j<cross.length-1;j++){
    g.grid([0x7e8e94,0x354349,0xbdd6de,0xe3eced,0xffffff][j],edge,1,22,(u,v,i)=>{
      const [z,x]=cross[j+i],fade=1-ease(.888,1,v);
      return [side*x*fade,.032+.979*v,-.065*v*v+z*fade-.013*(1-fade),j===4?1.4:.97];
    });
  }
  g.part(BONE.saya);
  const keys=Array.from({length:14},(_,i)=>{
    const t=i/13;
    return [-1.063*t,.024-.005*t,.032-.006*t,-t*t*.075];
  });
  g.form(id?0x542722:0x211e1f,enamel,keys,12);
  g.oval(bronze,metal,0,-1.07,-.075,.025,.012,.029,14,6);
  for(let i=0;i<7;i++){
    const y=[0,-.04,-.127,-.155,-.204,-1.02,-1.055][i],r=.03+y*.005;
    g.form(i===2?vermilion:bronze,metal,[[y,r,r+.006,-.066*y*y],[y-.014,r,r+.006,-.066*y*y]],12);
  }
  for(let i=0;i<6;i++)g.hoop(i%3?black:oxblood,lace,[0,-.23+i*.013,-.004],.031,.037,.007,12);
}
