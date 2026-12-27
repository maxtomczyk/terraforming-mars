import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const PROPS3B=(k)=>{const{c,at,lamp,tree,dome,tower,pk,LEAF,PINE,W,WL,M,B,C,K,D,S,GL,beam,win,smoke,rock,ob,pal,derrick,H,pipeG,fence,cd,ed,G2,M2,rnd,box,cone,std0,stdF,new0,L,mix,T3}=k;
 const tank=(x,z,r,h,col='#dcd6ca',top='#b9b4a8',y)=>{C(x,z,r,h,col,y);D(x,z,r,r*.4,top,(at(x,z)-.01)+h);};
 const pad=(x,z,r,y=.04)=>{C(x,z,r,.05,'#5c5f64',y);C(x,z,r*.86,.006,'#d9b53a',y+.05);C(x,z,r*.78,.008,'#6e7176',y+.05);for(let i=0;i<8;i++)lamp(x+r*.93*Math.cos(i*.785),z+r*.93*Math.sin(i*.785),y+.06,.012,[3,2.2,.7]);};
 const ship=(x,z,y,s)=>{for(let i=0;i<3;i++){const a=i*2.094+.5;beam([x+.09*s*Math.cos(a),y,z+.09*s*Math.sin(a)],[x+.05*s*Math.cos(a),y+.14*s,z+.05*s*Math.sin(a)],.01*s+.003,'#8b8f94');}C(x,z,.065*s,.3*s,'#f2f0ea',y+.09*s);C(x,z,.067*s,.04*s,'#d5432f',y+.25*s);D(x,z,.065*s,.15*s,'#f2f0ea',y+.39*s);C(x,z,.04*s,.05*s,'#45484d',y+.05*s);};
 const rover=(x,z,r,s=1,col='#f1ede2')=>{M('B3',box,W,x,at(x,z)+.035*s,z,[0,r,0],[.15*s,.06*s,.085*s],col);M('B3',box,W,x+.03*s*Math.cos(r),at(x,z)+.09*s,z-.03*s*Math.sin(r),[0,r,0],[.06*s,.035*s,.07*s],'#4a6f86');for(const i of [-1,0,1])for(const j of [-1,1])M('C3',G2.tube,W,x+Math.cos(r)*i*.055*s+Math.sin(r)*j*.045*s,at(x,z)+.028*s,z-Math.sin(r)*i*.055*s+Math.cos(r)*j*.045*s-.01*s,[Math.PI/2,0,0],[.024*s,.02*s,.024*s],'#2a2b2e');};
 return {
 wet(){M('wt',G2.hexw,M2.water,0,.028,0,[0,0,0],[.93,1,.93],[1,1,1]);for(let i=0;i<150;i++){const x=(rnd()*2-1)*.8,z=(rnd()*2-1)*.85;if(ed(c,c.x+x,c.z+z)<.1||!H.free(x,z,.26))continue;const y=at(x,z);if(y>0&&y<.055){for(let j=0;j<4;j++){const X=x+(rnd()-.5)*.05,Z=z+(rnd()-.5)*.05,h=.07+.07*rnd();M('reed',G2.tube,W,X,y,Z,[(rnd()-.5)*.3,0,(rnd()-.5)*.3],[.005,h,.005],j%2?'#a4b04c':'#6f9a3c');if(j==0)C(X,Z,.01,.03,'#6a4020',y+h);}}else if(y>.075&&rnd()<.6)tree('leaf',x,z,.2+.08*rnd(),pk(LEAF));else if(y<=0&&rnd()<.3)C(x,z,.028,.006,'#5f9e3a',.03);}
  for(const[x,z]of [[.2,-0.12],[-0.3,.2],[.1,-0.42]]){C(x,z,.005,.09,'#d98a3a',.03);M('S3',G2.sph,W,x,.14,z,[0,x*9,0],[.045,.026,.022],'#ffffff');beam([x+.03,.15,z],[x+.05,.21,z],.007,'#ffffff');}},
 redcity(){fence(.8,1,.01,'#7a2a20');for(let i=0;i<6;i++){const a=(i*60+30)*Math.PI/180,b=a+Math.PI/3,r=.78,mx=r*(Math.cos(a)+Math.cos(b))/2,mz=r*(Math.sin(a)+Math.sin(b))/2;M('B3',box,W,mx,.04,mz,[0,-(a+b)/2+Math.PI/2,0],[.76,.12,.05],'#9c3324');C(r*Math.cos(a),r*Math.sin(a),.065,.2,'#b53c2a');K(r*Math.cos(a),r*Math.sin(a),.075,.09,'#5e1c16',.24);}
  B(0,-0.24,.46,.16,.4,'#a8382a');B(0,-0.26,.34,.18,.3,'#b9402e',.2);B(0,-0.28,.22,.24,.2,'#c94a34',.38);B(0,-0.3,.12,.3,.12,'#d9553a',.62);K(0,-0.3,.05,.22,'#e8b84a',.92);for(let i=-1;i<=1;i++){GL(i*.13,.09,-0.038,[.05,.07,.004],[3,1.4,.4]);GL(i*.08,.27,-0.108,[.04,.06,.004],[3,1.4,.4]);}for(const x of [-0.27,.27]){B(x,-0.02,.05,.42,.05,'#8a2a20');B(x,.008,.075,.24,.008,'#e23a2a',.2);}
  for(let i=0;i<70;i++){const x=Math.round((rnd()*2-1)*6)*.115,z=Math.round((rnd()*2-1)*6)*.115;if(ed(c,c.x+x,c.z+z)<.2||!H.free(x,z,.32)||(Math.abs(x)<.33&&z>-0.5&&z<.06))continue;B(x,z,.09,.09+.13*rnd(),.09,['#b8503a','#8f3a2c','#d07a5a','#a8442f'][i%4]);}},
 crash(){const r=-0.52,P=(u,v)=>[u*.86-v*.5,u*.5+v*.86-.05];let[x,z]=P(.2,0);M('fus',G2.pipe,W,x,.14,z,[0,r,.16],[.42,.12,.12],'#e9e6de');M('fus',G2.pipe,W,...(([a,b])=>[a,.15,b])(P(.23,0)),[0,r,.16],[.06,.123,.123],'#d5432f');[x,z]=P(.41,0);M('nos',G2.sph,W,x,.18,z,[0,r,.16],[.16,.12,.12],'#e9e6de');M('nos',G2.sph,W,x+.05,.23,z+.02,[0,r,.16],[.07,.06,.08],'#2f4a5c');[x,z]=P(-0.36,.04);M('fus',G2.pipe,W,x,.09,z,[0,r+.5,-0.25],[.24,.11,.11],'#d8d4ca');[x,z]=P(-0.5,.05);M('fus',G2.pipe,W,x,.09,z,[0,r+.5,-0.25],[.07,.13,.13],'#4a4d52');
  [x,z]=P(.14,-0.24);M('B3',box,W,x,.08,z,[.25,r+.3,0],[.13,.02,.34],'#cfcbc1');[x,z]=P(-0.05,.3);M('B3',box,W,x,.05,z,[-0.1,r-.6,.1],[.13,.02,.26],'#cfcbc1');[x,z]=P(.0,.0);M('S3g',G2.sph,M2.lamp,x,.08,z,[0,0,0],[.06,.05,.06],[4,1.3,.2]);smoke(x,z,.12,{n:44,r:.05,g:3,h:.85,dx:.3,col:'#5a5350'});[x,z]=P(-0.27,.02);M('S3g',G2.sph,M2.lamp,x,.06,z,[0,0,0],[.04,.04,.04],[4,1.1,.15]);for(let i=0;i<34;i++){const a=rnd()*6.28,q=.2+.5*rnd(),X=q*Math.cos(a),Z=-0.05+q*.85*Math.sin(a);if(ed(c,c.x+X,c.z+Z)<.08||!H.free(X,Z,.27))continue;const s=.02+.035*rnd();M('B3',box,W,X,at(X,Z),Z,[rnd(),rnd()*6,rnd()],[s*1.7,s*.4,s],['#d8d4ca','#6a6d72','#d5432f','#3f4348'][i%4]);}},
 ocity(){const pl=[[-0.02,-0.34,.34],[-0.48,.08,.2],[.46,.02,.22]];for(const[x,z,r]of pl){for(let i=0;i<6;i++)C(x+r*.7*Math.cos(i*1.047),z+r*.7*Math.sin(i*1.047),.022,.14,'#7f8a90',WL-.08);C(x,z,r,.05,'#e9e6de',WL+.05);C(x,z,r*1.03,.015,'#2f8fb8',WL+.06);C(x,z,r*.9,.008,'#b9c2c4',WL+.1);for(let i=0;i<12;i++)lamp(x+r*Math.cos(i*.524),z+r*Math.sin(i*.524),WL+.11,.011,[.8,2,3]);}const y=WL+.1;
  const tw=(x,z,w,h,k)=>{M('fc',G2.taper,M2.facC,x,y,z,[0,x*5,0],[w,h,w],k);D(x,z,w*.62,w*.5,'#8fd0e2',y+h);};tw(-0.02,-0.42,.12,.72,'#eef5f7');tw(-0.2,-0.3,.08,.46,'#dcebf0');tw(.16,-0.32,.085,.52,'#dcebf0');tw(-0.06,-0.18,.06,.3,'#f3efe6');tw(.46,-0.05,.075,.36,'#eef5f7');
  for(const[x,z,r]of [[-0.48,.08,.14],[.5,.11,.085]]){M('gl',G2.half,M2.glass,x,y,z,[0,0,0],[r,r*.85,r],[1,1,1]);M('ribs',G2.ribs,W,x,y,z,[0,0,0],[r,r*.85,r],'#f7f7f2');for(let i=0;i<7;i++){const a=i*2.4,q=r*.6*Math.sqrt(i/7);M('leaf',G2.leaf,M2.tree,x+q*Math.cos(a),y,z+q*Math.sin(a),[0,a,0],[r*.5,r*.5,r*.5],pk(LEAF));}}
  beam([-0.34,y-.01,-0.03],[-0.24,y-.01,-0.12],.02,'#e9e6de');beam([.3,y-.01,-0.09],[.24,y-.01,-0.14],.02,'#e9e6de');beam([-0.28,y-.01,.08],[.24,y-.01,.03],.018,'#e9e6de');for(const[x,z,r]of [[-0.6,-0.3,.5],[.64,.32,2]])M('hull',G2.sph,W,x,WL,z,[0,r,0],[.075,.025,.028],'#ffffff');},
 holland(){const y=WL+.05;M('hexl',G2.hexs,W,0,WL-.04,-0.02,[0,0,0],[.74,.09,.74],'#7a5a3a');M('hexl',G2.hexs,W,0,WL-.03,-0.02,[0,0,0],[.7,.09,.7],'#6fa03e');
  const col=['#e23b3b','#f6c12d','#f07fb0','#ffffff','#e8622c','#9a4fc0'];for(let i=0;i<6;i++){const x=-0.52+i*.075;for(let j=0;j<11;j++)M('S3',G2.sph,W,x,y+.03,-0.33+j*.052,[0,0,0],[.028,.024,.026],col[i]);}
  M('can',box,W,.02,y+.004,-0.06,[0,0,0],[.07,.008,1.0],[.1,.42,.62]);M('can',box,W,.3,y+.004,.12,[0,0,0],[.52,.008,.055],[.1,.42,.62]);
  const mill=(x,z,s,r)=>{M('fcm',G2.taper,W,x,y,z,[0,0,0],[.075*s,.26*s,.075*s],'#f1e9da');K(x,z,.062*s,.08*s,'#7c3a26',y+.26*s);const cy=y+.27*s,cz=z+.075*s;for(let i=0;i<4;i++){const a=r+i*Math.PI/2;M('vane',G2.vane,W,x,cy,cz,[0,0,a],[.045*s,.23*s,.008],i%2?'#ffffff':'#f3e7cf');}S(x,cy,cz+.005,.014*s,'#5a3a22');};mill(.2,-0.36,1.25,.4);mill(.48,-0.18,1,.9);
  for(const[x,z,k]of [[.16,-0.08,'#b5512f'],[.29,.01,'#d9a13a'],[.42,.03,'#8a3f2e'],[.55,.02,'#c56a3a'],[.12,.24,'#d9a13a'],[-0.32,-0.5,'#b5512f'],[-0.18,-0.52,'#f0e2c8']]){B(x,z,.09,.11,.09,k,y);GL(x,y+.055,z+.046,[.03,.03,.003],[2.6,1.8,.7]);M('gab',G2.prism2,W,x,y+.12,z,[0,0,0],[.105,.075,.1],'#a8442c');}for(let i=0;i<8;i++){const a=i*.79+.2;M('leaf',G2.leaf,M2.tree,.62*Math.cos(a),y-.01,-0.02+.58*Math.sin(a),[0,a,0],[.17,.17,.17],pk(LEAF));}M('hull',G2.sph,W,.02,y+.02,-0.28,[0,Math.PI/2,0],[.06,.02,.022],'#5a3420');},
 deimos(){M('dei',G2.chunk,stdF,-0.1,.13,-0.18,[.3,.2,.5],[.36,.33,.34],'#6b5f5a');M('dei',G2.chunk,stdF,.26,.03,.0,[1.3,.9,.2],[.18,.17,.2],'#5a4f4b');for(let i=0;i<40;i++){const a=rnd()*6.28,q=.4+.38*rnd(),x=q*Math.cos(a),z=-0.08+q*Math.sin(a);if(ed(c,c.x+x,c.z+z)<.07||!H.free(x,z,.28))continue;rock(x,z,.025+.05*rnd(),rnd()<.5?'#5a4f4b':'#8a4028');}for(const[x,z]of [[-0.38,.04],[.12,.12],[.36,-0.24]])M('S3g',G2.sph,M2.lamp,x,at(x,z)+.0,z,[0,0,0],[.06,.02,.05],[4,1,.12]);smoke(-0.1,-0.2,.4,{n:46,r:.07,g:2.4,h:.75,dx:.35,col:'#8a7a72'});},
 dam(){const N=22;for(let i=0;i<N;i++){const t=(i+.5)/N*2-1,x=t*.5,z=-0.02-.16*(1-t*t);M('damw',box,W,x,-0.05,z,[-0.08,-t*.55,0],[.056,.5,.09],i%4==0?'#c9c4b9':'#dcd7cc');M('damw',box,W,x,.45,z,[0,-t*.55,0],[.057,.02,.12],'#a9a59b');}
  M('wt2',G2.dw,M2.water,0,.33,-0.1,[0,0,0],[1,1,1],[1,1,1]);M('wt2f',G2.dwf,M2.water,0,.005,.0,[0,0,0],[1,1,1],[1,1,1]);for(const x of [-0.18,0,.18]){let p=null;for(let i=0;i<=10;i++){const t=i/10,q=[x,.36*(1-t*t)+.01,-0.13+.19*t-.02*Math.abs(x)*5+.02];if(p)for(const d of [-0.032,-0.011,.011,.032])beam([p[0]+d,p[1],p[2]],[q[0]+d,q[1],q[2]],.014,[.8,.95,1.05]);p=q;}}for(const x of [-0.16,0,.16])for(let i=0;i<8;i++)S(x+(rnd()-.5)*.12,.02,.09+rnd()*.07,.03+.02*rnd(),'#f3fbff');
  B(-0.56,.14,.14,.12,.18,'#cfd5d8',.2);B(.56,.12,.14,.12,.18,'#cfd5d8',.2);for(const x of [-0.56,.56]){for(const dx of [-0.04,.04])GL(x+dx,.25,x<0?.232:.212,[.04,.05,.004],[2.8,2,.7]);derrick(x,-0.24,.3,.05,'#e8e6e0',at(x,-0.24));}beam([-0.56,.72,-0.24],[.56,.72,-0.24],.004,'#3a3b3e');for(let i=-4;i<=4;i++)lamp(i*.11,-0.02-.16*(1-(i*.22)**2),.49,.011);for(let i=0;i<16;i++){const x=(i%2?1:-1)*(.56+.2*rnd()),z=-0.55+rnd()*.9;if(ed(c,c.x+x,c.z+z)>.08&&Math.abs(z)>.28)tree('pine',x,z,.2+.06*rnd(),pk(PINE));}},
 mag(){const P=[[-0.44,-0.22],[.44,-0.22],[0,-0.52]];C(0,-0.12,.2,.07,'#d9dde0');D(0,-0.12,.15,.13,'#3a4652',.11);M('trf',G2.ring,M2.lamp,0,.13,-0.12,[0,0,0],[.155,.155,.155],[.5,2.2,3.4]);for(const[x,z]of P){C(x,z,.15,.05,'#d9dde0');C(x,z,.045,.62,'#525a62',.09);for(let k=0;k<6;k++)M('coil',G2.ring2,k%2?M2.br:W,x,.17+k*.09,z,[0,0,0],[.125-.008*k,.125-.008*k,.125-.008*k],k%2?[1.3,1,.7]:'#e9edf0');M('S3g',G2.sph,M2.lamp,x,.77,z,[0,0,0],[.055,.055,.055],[.8,2.6,4]);beam([x,.1,z],[x*.35,.1,-0.12+(z+.12)*.35],.022,'#3a4652');}
  const arc=(a,b,h,col)=>{let p=null;for(let i=0;i<=14;i++){const t=i/14,q=[a[0]+(b[0]-a[0])*t,.77+h*Math.sin(Math.PI*t),a[1]+(b[1]-a[1])*t];p&&beam(p,q,.0075,col,M2.lamp);p=q;}};arc(P[0],P[1],.3,[.5,2,3.4]);arc(P[0],P[2],.2,[.5,2,3.4]);arc(P[1],P[2],.2,[.5,2,3.4]);for(const[s,k]of [[1,0],[-1,1]]){let p=null;for(let i=0;i<=12;i++){const t=i/12,a=-1.1+t*2.7,q=[s*(.44+.24*Math.cos(a)),.45+.32*Math.sin(-a+.4),-0.2];p&&beam(p,q,.006,[.4,1.5,2.8],M2.lamp);p=q;}}B(-0.5,.24,.2,.11,.13,'#e6e8ea');B(.5,.24,.2,.11,.13,'#e6e8ea');},
 neural(){const bl=[[-0.5,-0.3],[-0.58,.02],[-0.42,.28],[.5,-0.3],[.58,.02],[.42,.28],[-0.22,-0.6],[.22,-0.6]];bl.forEach(([x,z],i)=>{const h=.24+.1*((i*7)%3);B(x,z,.13,h,.13,'#161a26');for(let k=0;k<4;k++)GL(x,.08+k*h/4.4,z+.067,[.1,.014,.004],k%3==0?[2.4,.6,3.4]:[.4,2,3.2]);GL(x,.045+h,z,[.09,.006,.09],[.25,1.1,1.8]);});
  C(0,-0.12,.22,.05,'#2a3042');C(0,-0.12,.05,.2,'#3a4258',.09);const Y=.58,n=[];for(let i=0;i<34;i++){const y=1-(i+.5)/17,r=Math.sqrt(1-y*y),a=i*2.39996;n.push([.24*r*Math.cos(a),Y+.24*y,-0.12+.24*r*Math.sin(a)]);}n.forEach((p,i)=>{M('S3g',G2.sph,M2.lamp,p[0],p[1],p[2],[0,0,0],[.019,.019,.019],i%4==0?[3.2,.8,4]:[.7,2.6,4]);n.map((q,j)=>[Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]),j]).sort((a,b)=>a[0]-b[0]).slice(1,4).forEach(([,j])=>{if(j>i)beam(p,n[j],.0055,'#aebbd8');});});M('S3g',G2.sph,M2.lamp,0,Y,-0.12,[0,0,0],[.085,.085,.085],[1.6,1.2,3.6]);},
 mmv(){const R=[.62,.52,.42,.32],H0=.14;R.forEach((r,i)=>{M('oct',G2.oct,W,0,.03+i*H0,-0.12,[0,Math.PI/8,0],[r,H0,r],i%2?'#a39a8f':'#8b8279');M('oct',G2.oct,W,0,.03+(i+1)*H0-.012,-0.12,[0,Math.PI/8,0],[r*.99,.014,r*.99],'#c9c1b5');});M('S3g',G2.tube,M2.lamp,0,.03+4*H0,-0.12,[0,0,0],[.2,.008,.2],[4,1.2,.16]);M('trf',G2.ring2,W,0,.6,-0.12,[0,0,0],[.235,.3,.235],'#6a625a');
  for(const a of [.55,1.57+1.02,3.7,5.6]){const cx=Math.cos(a),sz=Math.sin(a);for(let i=0;i<4;i++){const r0=R[3-i]*.96;const y=.03+(4-i)*H0;beam([cx*(i?R[4-i]*.93:.2),y+.008,-0.12+sz*(i?R[4-i]*.93:.2)],[cx*r0,y+.008,-0.12+sz*r0],.03,[3.6,.9,.1],M2.lamp);beam([cx*r0,y,-0.12+sz*r0],[cx*r0*1.02,y-H0,-0.12+sz*r0*1.02],.026,[3,.6,.07],M2.lamp);}M('S3g',G2.tube,M2.lamp,cx*.7,.05,-0.12+sz*.66,[0,0,0],[.075,.012,.06],[3,.7,.08]);}
  smoke(0,-0.12,.62,{n:44,r:.09,g:1.6,h:.7,dx:.35,col:'#d9d0c8'});for(const[x,z]of [[-0.68,.1],[.68,.12]]){tank(x,z,.07,.18);pipeG(x,z,x*.75,z*.4,.16,.018,'#d59a2e');}ob('crane',.6,-0.5,.5,'#f2b01e',2.6);},
 mmine(){derrick(0,-0.12,.66,.15,'#e0a02c');C(0,-0.12,.1,.05,'#d8d8d4');pipeG(.05,-0.1,.5,-0.3,.2,.024,'#8d9196');tank(.56,-0.32,.09,.22,'#e6e6e2','#c9c9c6');tank(.6,-0.1,.07,.17,'#e6e6e2','#c9c9c6');for(const[x,z,r]of [[-0.54,-0.3,.12],[-0.62,-0.1,.085],[-0.46,-0.46,.08]])K(x,z,r,r*.85,'#5b6470');rover(-0.48,.24,.4,1.1,'#f2c23a');rover(.46,.3,2.6,1.1,'#f2c23a');lamp(-0.3,.1,.12);},
 mhab(){cd(-0.16,-0.24,.33);cd(.42,-0.12,.19);cd(-0.5,.22,.15);for(const[x,z,X,Z]of [[-0.1,-0.2,.4,-0.12],[-0.2,-0.1,-0.48,.2]])beam([x,.08,z],[X,.08,Z],.035,'#e4e4e0');for(let i=0;i<3;i++){C(.28+i*.14,-0.52+i*.06,.008,.09,'#a9acb0');M('pv',G2.panel,M2.pv,.28+i*.14,.14,-0.52+i*.06,[.6,.3,0],[.12,.012,.13],[1,1,1]);}pad(.44,.28,.13);C(-0.02,.2,.008,.3,'#ececE8');lamp(-0.02,.2,.36,.015,[4,.5,.3]);},
 mroad(){const f=x=>-0.14*Math.sin(x*2)+.02;for(let i=-3;i<=3;i++)for(const d of [-1,1]){const x=i*.23,z=f(x)+d*.21;if(ed(c,c.x+x,c.z+z)<.05)continue;C(x,z,.009,.13,'#d9d9d5');lamp(x,z,.19,.017,[3,2.2,.9]);}rover(-0.3,f(-0.3)+.075,.2,1.25);rover(.34,f(.34)-.07,3.3,1.25,'#e07b2c');for(let i=0;i<16;i++){const x=(rnd()*2-1)*.7,z=(rnd()*2-1)*.7;if(ed(c,c.x+x,c.z+z)>.08&&Math.abs(z-f(x))>.27&&H.free(x,z,.27))rock(x,z,.025+.04*rnd(),'#8d8c8c');}for(const[x,z]of [[-0.35,-0.42],[.3,-0.52]]){C(x,z,.012,.24,'#d9d9d5');M('B3',box,W,x,.24,z,[0,.2,0],[.17,.09,.012],'#2f7fb8');GL(x,.27,z+.008,[.1,.018,.004],[2,2.4,2.8]);}},
 mtrade(){pad(-0.24,-0.22,.34);ship(-0.24,-0.22,.1,1.75);const k=['#d5432f','#2f7fb8','#e6a92e','#4d9a4a','#e9e6de'];for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let l=0;l<3-((i+j)%3);l++)B(.36+i*.125,-0.36+j*.15,.105,.075,.135,k[(i*2+j+l*3)%5],.045+l*.076);ob('crane',.3,-0.58,.62,'#f2b01e',-0.7);win(-0.62,.18,.16,.18,.16,'#e9e6de',null,.4);M('dish',G2.dish,W,-0.62,.31,.18,[.7,.6,0],[.1,.1,.1],'#f4f4f0');pad(.5,.22,.13);ship(.5,.22,.09,.6);rover(-0.36,.32,.3,.9);},
 mhub(){win(0,-0.2,.3,.5,.26,'#cfd3d6');B(0,-0.2,.34,.03,.3,'#e0a02c',.54);B(.0,-0.2,.16,.12,.16,'#8d9196',.57);C(.1,-0.26,.03,.2,'#d5432f',.68);lamp(.1,-0.26,.9,.015,[4,.5,.3]);for(const[x,z]of [[-0.62,-0.3],[.62,-0.3],[-0.6,.2],[.6,.2]]){C(x,z,.12,.1,'#5f646b');K(x,z,.11,.09,z<0?'#a65f35':'#b9c3dc',.13);beam([x,.24,z],[x*.24,.44,-0.2+(z+.2)*.3],.028,'#e0a02c');C(x,z,.012,.2,'#44474c');const mx=x*.62,mz=-0.2+(z+.2)*.65;C(mx,mz,.012,.29,'#8d9196');}for(const x of [-0.3,-0.12,.12,.3])tank(x,-0.62,.075,.24,'#e6e6e2','#c9c9c6');pipeG(-0.3,-0.62,.3,-0.62,.3,.018,'#e0a02c');rover(-0.3,.18,.3,1,'#f2c23a');rover(.3,.2,2.7,1,'#f2c23a');},
 mtrain(){for(let i=-3;i<=3;i++){const x=i*.24;C(x,-0.12,.03,.17,'#a9acb0');}B(0,-0.12,1.62,.04,.1,'#d8d8d4',.2);GL(0,.21,-0.066,[1.6,.012,.004],[.5,1.8,3]);for(const[x,w]of [[-0.3,.26],[-0.02,.26],[.26,.26]]){M('B3',box,W,x,.245,-0.12,[0,0,0],[w,.1,.095],'#f4f2ec');GL(x,.295,-0.07,[w*.82,.03,.004],[2.6,2,.9]);GL(x,.258,-0.07,[w,.012,.004],[2.6,.35,.2]);}M('S3',G2.sph,W,.4,.295,-0.12,[0,0,0],[.09,.05,.047],'#f4f2ec');
  B(-0.1,-0.42,.9,.08,.42,'#c9c9c5');B(-0.1,.12,.7,.05,.22,'#c9c9c5');for(let i=0;i<5;i++)M('hoop',G2.hoop,W,-0.44+i*.17,.1,-0.2,[0,Math.PI/2,0],[.36,.46,.7],'#e9e9e4');M('roof',G2.vault,M2.glass,-0.1,.1,-0.2,[0,0,0],[.7,.46,.36],[1,1,1]);win(.52,-0.46,.17,.3,.17,'#e9e6de');M('S3g',G2.tube,M2.lamp,.52,.24,-0.372,[Math.PI/2,0,0],[.045,.006,.045],[2.4,2.2,1.6]);for(let i=0;i<6;i++)lamp(-0.4+i*.12,.2,.12,.012);},
 murban(){derrick(-0.3,-0.12,.44,.1,'#e0a02c');cd(.32,-0.22,.31);cd(.46,.24,.13);tower(.08,-0.6,.15,.42,1,'#e9eef0');tower(-0.16,-0.62,.13,.3,2,'#f0ece2');beam([-0.2,.14,-0.12],[.1,.1,-0.2],.028,'#e0a02c');for(let i=0;i<10;i++){const a=i*.628;lamp(-0.3+.38*Math.cos(a),-0.1+.38*Math.sin(a),.09,.013);}K(-0.66,.1,.08,.07,'#5b6470');rover(-0.36,.36,.3,1,'#f2c23a');}
 }};
const S3=Math.sqrt(3),AP=S3/2;
const PLANET_RADIUS=85,SHADOW_EXTENT=19;
const OCEAN_BASED=new Set(['ofarm','osanct','ocity','holland']);
// ---------- noise
function h2(x,y){let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
function vn(x,y){const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);
 return (h2(a,b)*(1-u)+h2(a+1,b)*u)*(1-v)+(h2(a,b+1)*(1-u)+h2(a+1,b+1)*u)*v}
function fbm(x,y,o=5){let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*vn(x,y);n+=a;a*=.5;const t=x*1.6-y*1.2+7.3;y=x*1.2+y*1.6+3.1;x=t;}return s/n}
function ridge(x,y,o=4){let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*(1-Math.abs(2*vn(x,y)-1));n+=a;a*=.5;const t=x*1.6-y*1.2+7.3;y=x*1.2+y*1.6+3.1;x=t;}return s/n}
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const L=h=>{const c=new T.Color(h);return [c.r,c.g,c.b]};
let seed=1;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
function crater(x,z,sc,dens){let h=0;const a=Math.floor(x/sc),b=Math.floor(z/sc);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const A=a+i,B=b+j;if(h2(A*7+3,B*5+1)>dens)continue;
 const cx=(A+.2+.6*h2(A,B+99))*sc,cz=(B+.2+.6*h2(A+55,B))*sc,r=sc*(.14+.26*h2(A+9,B+4)),d=Math.hypot(x-cx,z-cz)/r;
 if(d<1.7)h+=r*(d<1?-0.34+.5*d*d*d*d:.16*(1-ss(1,1.7,d)));}return h}
// ---------- detail per pixel
// The same noise as above, so that the shaders continue what the vertices start. Every octave fades out before it gets
// smaller than a pixel. `f` is the size of a pixel on the plane.
const CLOUD_LAYER=1; // the layer of three.js that has only the clouds and the lights
const NOISE=`
float h2(ivec2 p){int n=p.x*374761393+p.y*668265263;n=(n^int(uint(n)>>13))*1274126177;return float(uint(n)^(uint(n)>>16))/4294967296.;}
float vn(vec2 p){vec2 i=floor(p),u=p-i;ivec2 q=ivec2(i);u=u*u*u*(u*(u*6.-15.)+10.);return mix(mix(h2(q),h2(q+ivec2(1,0)),u.x),mix(h2(q+ivec2(0,1)),h2(q+ivec2(1,1)),u.x),u.y);}
float seen(float f){return 1.-smoothstep(.3,.9,f);}
float fbm(vec2 p,int o,float f){float s=0.,a=.5,n=0.;for(int i=0;i<o;i++){float k=seen(f);s+=a*(k>0.?mix(.5,vn(p),k):.5);n+=a;a*=.5;f*=2.;p=vec2(p.x*1.6-p.y*1.2+7.3,p.x*1.2+p.y*1.6+3.1);}return s/n;}
float pixel(vec2 p){return max(length(dFdx(p)),length(dFdy(p)));}
float cloud(vec2 p,int o,float f){float w=fbm(p*.5,3,f*.5)*1.5;return smoothstep(.52,.8,fbm(vec2(p.x*.5+w+9.,p.y*.8-w+4.),o,f*.8));}`;
// Bends the normal by the slope of the height H.
const BUMP=`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);
 normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(H)*r1+dFdy(H)*r2));}`;
/** Adds `color`, GLSL that changes diffuseColor and may set the height H, to a material of geometry made by surf(). */
function perPixel(m,key,color,t){
 m.customProgramCacheKey=()=>key;
 m.onBeforeCompile=s=>{s.uniforms.terra={value:t};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 info;varying vec2 plane;varying float open;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>\nopen=info.y;{float q=length(position.xz);plane=position.xz*(q<1e-6?1.:atan(q,position.y+${PLANET_RADIUS}.)*${PLANET_RADIUS}./q);}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float terra;varying vec2 plane;varying float open;'+NOISE)
   .replace('#include <color_fragment>','#include <color_fragment>\nfloat H=0.;{float f=pixel(plane);'+color+'}')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+BUMP);};
 return m}
// Clouds are at the same place in the terrain and the cloud layer; the sun moves their shadows to the right.
const SHADE='if(open>.01&&terra>.02)diffuseColor.rgb*=1.-.26*terra*open*cloud(plane-vec2(.42,.14),4,f);';
const GROUND=`vec3 c=diffuseColor.rgb;float top=max(c.r,max(c.g,c.b)),soil=smoothstep(.12,.4,(top-min(c.r,min(c.g,c.b)))/max(top,1e-3));
 float d=0.,w=3.,a=.5;for(int i=0;i<5;i++){float k=seen(f*w);if(k<=0.)break;float v=(vn(plane*w+float(i)*17.3)-.5)*k*a;d+=v;H+=v/w;w*=2.1;a*=.86;}
 float green=smoothstep(.02,.14,(c.g-c.r)/max(top,1e-3))*open,wood=smoothstep(.47,.62,fbm(plane*1.5+21.,4,f*1.5));
 float crowns=seen(f*11.)*(vn(plane*11.)-.5);
 c*=1.+green*(.09-.24*wood+wood*crowns*.6);H+=green*wood*crowns*.05;
 diffuseColor.rgb=c*(1.+soil*d*mix(1.05,.8,terra));H*=.42*soil;`+SHADE;
const WATER=`float d=0.,w=4.5;for(int i=0;i<3;i++){float k=seen(f*w);if(k<=0.)break;float v=(vn(vec2(plane.x*w,plane.y*w*1.7)+float(i)*9.1)-.5)*k;d+=v;H+=v/w*.05;w*=2.3;}diffuseColor.rgb*=1.+.16*d;`+SHADE;
const CLOUDS=`float k=cloud(plane,7,f);H=k*.05;diffuseColor.a*=k*terra;diffuseColor.rgb*=mix(.9,1.06,k);`;
// ---------- app
/**
 * Builds the whole three.js scene (terrain, tiles, markers, surroundings, lights).
 * Internal: use Board3D from board3d.js instead of calling this directly.
 */
function buildScene(o){
 const t=o.terraform,seedStart=77;seed=seedStart;
 const LC=(a,b)=>mix(L(a),L(b),t),TC=(a,b)=>new T.Color(...LC(a,b)),num=(a,b)=>a+(b-a)*t;
 const cells=o.cells,D=cells.D,mid=cells.mid,root=new T.Group();
 cells.forEach((c,i)=>{c.sd??=i;c.stage=o.cityStage;c.ow=OCEAN_BASED.has(c.sp);c.ft??=c.r<=mid-2?(c.i+c.r)%3==0?2:0:c.r>=mid+2?((c.i*2+c.r)%4==0?2:1):[1,0,2,1][(c.i*3+c.r)%4];});
 const rend=o.renderer,sc=new T.Scene();sc.add(root);
 const RAD=o.sheet?0:PLANET_RADIUS;
 // mapping plane->world, returns matrix basis
 function frame(x,z,h){ if(!RAD)return {p:[x,h,z],e1:[1,0,0],up:[0,1,0],e2:[0,0,1]};
  const q=Math.hypot(x,z)||1e-9,cx=x/q,cz=z/q,a=q/RAD,s=Math.sin(a),c=Math.cos(a);
  const up=[s*cx,c,s*cz],er=[c*cx,-s,c*cz],et=[-cz,0,cx];
  return {p:[up[0]*(RAD+h),up[1]*(RAD+h)-RAD,up[2]*(RAD+h)],up,e1:er.map((v,i)=>v*cx-et[i]*cz),e2:er.map((v,i)=>v*cz+et[i]*cx)}}
 function mat(x,z,h,rot=0,s=[1,1,1]){const f=frame(x,z,h),c=Math.cos(rot),n=Math.sin(rot),m=new T.Matrix4();
  const X=f.e1.map((v,i)=>(v*c+f.e2[i]*n)*s[0]),Y=f.up.map(v=>v*s[1]),Z=f.e2.map((v,i)=>(v*c-f.e1[i]*n)*s[2]);
  m.set(X[0],Y[0],Z[0],f.p[0],X[1],Y[1],Z[1],f.p[1],X[2],Y[2],Z[2],f.p[2],0,0,0,1);return m}
 const ed=(c,x,z,pred)=>{let m=9;for(let k=0;k<6;k++){if(pred&&c.nb[k]&&pred(c.nb[k]))continue;m=Math.min(m,AP-((x-c.x)*D[k][0]+(z-c.z)*D[k][1]));}return m};
 const nearest=(x,z)=>{const r=Math.round(z/1.5);let b=null,bd=9;for(const c of cells){if(Math.abs(c.r-mid-r)>1)continue;const d=(c.x-x)**2+(c.z-z)**2;if(d<bd){bd=d;b=c;}}
  if(!b)return null;return ed(b,x,z)>=0?b:null};
 // distance outside the board; exact only near it, which is all the callers need
 const reach2=Math.max(115,(Math.max(...cells.map(c=>Math.hypot(c.x,c.z)))+3.795)**2);
 const outDist=(x,z)=>{if(x*x+z*z>reach2)return 99;let m=99;for(const c of cells)m=Math.min(m,-ed(c,x,z));return m};
 function surf(pts,idx,fn,opt={}){ // fn(x,z)->[h,r,g,b]
  const n=pts.length/2,P=new Float32Array(n*3),Nn=new Float32Array(n*3),C=new Float32Array(n*(opt.rgba?4:3)),e=opt.e||.012,E=new Float32Array(n*2);
  for(let i=0;i<n;i++){const x=pts[2*i],z=pts[2*i+1],a=fn(x,z),hx=(fn(x+e,z)[0]-fn(x-e,z)[0])/(2*e),hz=(fn(x,z+e)[0]-fn(x,z-e)[0])/(2*e),f=frame(x,z,a[0]);
   P.set(f.p,3*i);let v=[0,1,2].map(k=>f.up[k]-hx*f.e1[k]-hz*f.e2[k]);const l=Math.hypot(...v);Nn.set(v.map(q=>q/l),3*i);
   if(opt.rgba)C.set([a[1],a[2],a[3],a[4]],4*i);else C.set([a[1],a[2],a[3]],3*i);E[2*i]=a[0];E[2*i+1]=a[5]||0;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Nn,3));
  g.setAttribute('color',new T.BufferAttribute(C,opt.rgba?4:3));g.setAttribute('info',new T.BufferAttribute(E,2));g.setIndex(idx);return g}
 function hexPts(c,n,sz){const pts=[],id={},idx=[];const A=[0,-1],B=[AP,-0.5]; // corner vectors, 60deg apart
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)if(Math.abs(i+j)<=n){id[i+','+j]=pts.length/2;pts.push(c.x+(i*A[0]+j*B[0])/n*sz,c.z+(i*A[1]+j*B[1])/n*sz);}
  const g=(i,j)=>id[i+','+j];
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const a=g(i,j),b=g(i+1,j),d=g(i,j+1),e=g(i+1,j+1);if(a==null&&e==null)continue;
   if(a!=null&&b!=null&&d!=null)idx.push(a,b,d);if(b!=null&&e!=null&&d!=null)idx.push(b,e,d);}
  // winding check
  {const [a,b,d]=idx;const cr=(pts[2*b]-pts[2*a])*(pts[2*d+1]-pts[2*a+1])-(pts[2*b+1]-pts[2*a+1])*(pts[2*d]-pts[2*a]);if(cr>0)for(let k=0;k<idx.length;k+=3){const t=idx[k];idx[k]=idx[k+1];idx[k+1]=t;}}
  return [pts,idx]}
 function skirt(c,sz,topf,bottom,colf,lev=14,seg=20){const P=[],N=[],C=[],I=[];
  for(let k=0;k<6;k++){const a0=(k*60-90)*Math.PI/180,a1=a0+Math.PI/3,am=(a0+a1)/2;const b0=P.length/3;
   for(let s=0;s<=seg;s++){const t=s/seg,x=c.x+sz*(Math.cos(a0)*(1-t)+Math.cos(a1)*t),z=c.z+sz*(Math.sin(a0)*(1-t)+Math.sin(a1)*t),ht=topf(x,z)[0];
    for(let l=0;l<=lev;l++){const h=ht+(bottom-ht)*l/lev,q=colf(x,z,h,ht),f=frame(x+Math.cos(am)*(q[3]||0),z+Math.sin(am)*(q[3]||0),h);P.push(...f.p);const nx=Math.cos(am),nz=Math.sin(am);N.push(...f.e1.map((v,i)=>v*nx+f.e2[i]*nz));C.push(q[0],q[1],q[2]);}}
   for(let s=0;s<seg;s++)for(let l=0;l<lev;l++){const a=b0+s*(lev+1)+l,b=a+lev+1;I.push(a,b,a+1,b,b+1,a+1);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g}
 // expensive terrain geometry survives between updates; see Board3D.update
 const cached=(key,make)=>{o.used.add(key);let g=o.cache.get(key);if(!g){g=make();g.userData.cached=true;o.cache.set(key,g);}return g};
 const cellKey=c=>[c.sd,c.kind,c.sp,c.kind=='C'?c.stage:0,c.oc,c.vol,c.noc,c.nb.map(n=>n?(isBas(n)?2:0)+(isO(n)?1:0):'-').join('')].join('|');
 const add=(g,m,cast=true,rec=true)=>{const q=new T.Mesh(g,m);q.castShadow=cast;q.receiveShadow=rec;root.add(q);return q};
 const inst={};const put=(key,geo,mt,m,col)=>{(inst[key]??={geo,mt,l:[]}).l.push([m,col]);};
 function flush(){for(const k in inst){const{geo,mt,l}=inst[k],q=new T.InstancedMesh(geo,mt,l.length);l.forEach(([m,c],i)=>{q.setMatrixAt(i,m);if(c)q.setColorAt(i,new T.Color(c[0],c[1],c[2]));});q.castShadow=!mt.userData?.ns;q.receiveShadow=true;q.frustumCulled=false;root.add(q);}}
 const std=(o)=>new T.MeshStandardMaterial({roughness:.85,...o});
 // ---------- icons
 function tex(draw,w=128,h=128){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
 
 const ic={
  p:g=>{g.fillStyle='#3fae3a';g.fillRect(0,0,128,128);g.fillStyle='#0f4a22';g.beginPath();g.moveTo(22,100);g.bezierCurveTo(10,30,60,18,112,22);g.bezierCurveTo(112,80,80,112,36,96);g.closePath();g.fill();g.strokeStyle='#5fd057';g.lineWidth=6;g.beginPath();g.moveTo(18,110);g.quadraticCurveTo(50,70,88,44);g.stroke();},
  s:g=>{g.fillStyle='#a8735a';g.fillRect(0,0,128,128);g.fillStyle='#3b2018';g.save();g.translate(64,64);g.rotate(-0.7);g.fillRect(-8,-30,16,78);g.fillRect(-32,-48,64,26);g.restore();},
  t:g=>{g.fillStyle='#3a3d45';g.fillRect(0,0,128,128);g.fillStyle='#ffd23e';g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?21:50;g.lineTo(64+r*Math.cos(a),66+r*Math.sin(a));}g.fill();},
  c:g=>{g.fillStyle='#0b0b10';g.fillRect(0,0,128,128);g.strokeStyle='#8d8fa3';g.lineWidth=7;g.strokeRect(4,4,120,120);const q=g.createRadialGradient(50,50,4,64,64,40);q.addColorStop(0,'#ffb072');q.addColorStop(.6,'#c44a22');q.addColorStop(1,'#3d1208');g.fillStyle=q;g.beginPath();g.arc(64,64,36,0,7);g.fill();}};
 const it={};const icon=k=>it[k]??=tex(ic[k]||(g=>{g.fillStyle='#d9cfc6';g.fillRect(0,0,128,128);const im=o.bonusIcons?.[k];if(im)g.drawImage(im,8,8,112,112);else {g.fillStyle='#4a4346';g.font='bold 84px sans-serif';g.textAlign='center';g.fillText('?',64,94);}}));
 const box=new T.BoxGeometry(1,1,1);box.translate(0,.5,0);
 function bonus(c,topH){const n=c.bonus.length,gap=n>2?1.24/n:.62,s=(n==1?.62:n==2?.54:.8/n)*1.08;c.bonus.forEach((b,i)=>{const x=c.x+(i-(n-1)/2)*gap,z=c.z,cd=b=='c';
   const side=std({color:{p:'#2c7d2a',s:'#7d503d',t:'#26282e',c:'#0b0b10'}[b]||'#4a4346',roughness:.6});
   const tm=std({map:icon(b),roughness:.55,emissive:'#ffffff',emissiveMap:icon(b),emissiveIntensity:.34});
   const m=new T.Mesh(box,[side,side,tm,side,side,side]);m.applyMatrix4(mat(x,z,topH(x,z)+(.0),0,[cd?s*.78:s,.05,cd?s*1.05:s]));m.castShadow=m.receiveShadow=true;root.add(m);});}
 // owner tokens
 
 const shp={};{const sh=(pts)=>{const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));s.closePath();return s};
  const w=.12,l=.33;shp.plus=sh([[-w,-l],[w,-l],[w,-w],[l,-w],[l,w],[w,w],[w,l],[-w,l],[-w,w],[-l,w],[-l,-w],[-w,-w]]);
  shp.triangle=sh([[-0.34,-0.26],[.34,-0.26],[0,.36]]);shp.diamond=sh([[0,-0.38],[.32,0],[0,.38],[-0.32,0]]);
  shp.star=sh([...Array(12)].map((_,i)=>{const a=Math.PI/2+i*Math.PI/6,r=i%2?.17:.38;return [r*Math.cos(a),r*Math.sin(a)]}));}
 function token(c,topH){if(!shp.circle){const ng=(n,r,a0)=>{const s=new T.Shape();for(let i=0;i<n;i++){const a=a0+i/n*2*Math.PI;i?s.lineTo(r*Math.cos(a),r*Math.sin(a)):s.moveTo(r*Math.cos(a),r*Math.sin(a));}s.closePath();return s};shp.circle=ng(28,.31,0);shp.square=ng(4,.4,Math.PI/4);}const x=c.x,z=c.z+(.57),h=topH(x,z);const mk=(s,dep,col,y,em)=>{const g=new T.ExtrudeGeometry((shp[c.owner.shape]||shp.circle),{depth:dep,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2});g.rotateX(-Math.PI/2);
   const m=new T.Mesh(g,std({color:col,roughness:.35,emissive:col,emissiveIntensity:em?.28:0}));m.applyMatrix4(mat(x,z,h+y,0,[s,1,s]));m.castShadow=m.receiveShadow=true;root.add(m);};
  mk(.9,.05,'#14090c',.03);mk(.67,.09,c.owner.color,.08,1);}
 // ---------- palettes / height fields
 const pal={lo:LC('#7a2f17','#4c6a2c'),hi:LC('#cf7a47','#87894a'),rock:LC('#5b2314','#7a5a3e'),out:LC('#a24c28','#5a7a33')};
 const isO=c=>c.kind=='O'||!!c.ow,isBas=c=>isO(c)||c.oc;
 const ground=(x,z)=>{const f=fbm(x*.9+40,z*.9+11),g=fbm(x*4+9,z*4-3,3),r=ridge(x*.55+3,z*.55+20);
  let col=mix(pal.lo,pal.hi,ss(.3,.72,f*.75+g*.25));col=mix(col,pal.rock,ss(.72,.9,r)*.55);const k=.82+.36*g;return [f,g,r,col.map(v=>v*k)]};
 
 
 function special(c,x,z,h,col){const q=Math.hypot(x-c.x,z-c.z);
  if(c.sp=='volc'){const k=q+.05*fbm(x*6,z*6,3);h+=.62*Math.exp(-((k/.42)**2))*1.0-.5*Math.exp(-((k/.16)**2));col=mix(L('#3a2a28'),L('#6e4a3a'),fbm(x*7,z*7,3));const a=Math.atan2(z-c.z,x-c.x),riv=ss(.82,.97,Math.cos(a*3+q*3+1))*ss(.75,.25,q)*ss(.1,.16,q);col=mix(col,L('#ff6a1a'),Math.max(riv,ss(.17,.1,q)));}
  if(c.sp=='mine'){const st=Math.floor(Math.min(q,.72)/.145);h+=(q<.72?-0.5+st*.105:0);const f=(q/.145)%1;col=mix(L('#7d5236'),L('#c08a58'),q<.72?.25+st*.13:.6).map(v=>v*(f<.15&&q<.72?.6:1));}
  if(c.sp=='nuke'){h+=q<.62?-0.2*(1-(q/.62)**2):.08*Math.exp(-(((q-.66)/.07)**2));col=mix(L('#574c33'),L('#8c7a4a'),fbm(x*8,z*8,3));const a=Math.atan2(z-c.z,x-c.x)+Math.PI/2;if(q<.56&&q>.17&&Math.cos(a*3)>.0)col=L('#f2c21a');if(q<.11)col=L('#f2c21a');}
  if(c.sp=='paw'){col=mix(L('#a9a24c'),L('#c9b765'),fbm(x*5,z*5,3));const P=[[0,.1,.23,.19],[-0.3,-0.14,.1,.13],[-0.11,-0.32,.1,.14],[.11,-0.32,.1,.14],[.3,-0.14,.1,.13]];for(const[a,b,rx,rz]of P)if(((x-c.x-a)/rx)**2+((z-c.z+.08-b)/rz)**2<1){col=L('#4a3218');h-=.035;}}
  if(c.sp=='mars'){col=mix(L('#a5532e'),L('#d0814f'),fbm(x*5,z*5,3));}
  return [h,col]}
 function special2(c,x,z,h,col,G,q){Math.atan2(z-c.z,x-c.x);const X=x-c.x,Z=z-c.z;
  if(c.sp=='volc'){const zz=Z+.1,qq=Math.hypot(X,zz),aa=Math.atan2(zz,X),rg=ridge(aa*2.2+9,qq*2.5+3,3);const cone=.86*Math.pow(Math.max(0,1-qq/.86),1.45);h=.04+cone+rg*.1*ss(.1,.35,qq)*ss(.85,.5,qq);if(qq<.17)h=.04+.86*Math.pow(1-.17/.86,1.45)-.16*ss(.17,.1,qq);
    col=mix(L('#2b211f'),L('#6b4738'),fbm(x*6,z*6,4)*.7+rg*.35);let lv=0;for(const[t,ln]of [[1.15,.8],[2.5,.6],[.1,.52],[-2.4,.4]]){let d=Math.atan2(Math.sin(aa-t-.32*Math.sin(qq*11+t*3)),Math.cos(aa-t-.32*Math.sin(qq*11+t*3)));const wd=.04+.035*vn(qq*9,t*5);lv=Math.max(lv,ss(wd,wd*.35,Math.abs(d)*qq)*ss(ln,ln-.14,qq)*ss(.12,.17,qq));}
    if(lv>.02){h-=.02*lv;col=mix(col,mix([1.1,.09,.01],[3.4,.95,.12],lv*(1-qq*.8)),lv);}if(qq<.13)col=[4.2,1.25,.18];return [h,col]}
  if(c.sp=='mine'){const zz=Z+.08,qq=Math.hypot(X,zz),aa=(Math.atan2(zz,X)/6.28319+1)%1,R0=.74,sp=.15,u=Math.min(R0,qq)/sp+aa,st=Math.floor(u),f=u-st;const lvl=Math.min(5,st);h=qq<R0?-0.62+lvl*.125+.125*ss(.86,1,f)*(st<5?1:0):.05;h=Math.min(h,.05)+(G[1]-.5)*.02;
    const lay=[L('#5d3b2a'),L('#8a5434'),L('#b67a48'),L('#9c5f3b'),L('#cf9a63'),L('#b98556')][Math.max(0,Math.min(5,st))];col=mix(lay,L('#e0b27c'),G[1]*.3).map(v=>v*(f>.84&&qq<R0?.55:1));if(qq<R0&&vn(x*13,z*13)>.86)col=L('#4fb3a4');if(qq<.13){h=-0.6;col=[.03,.32,.34];}return [h,col]}
  if(c.sp=='paw'){const g2=fbm(x*3+7,z*3+2,4);h=.05+(g2-.5)*.12;col=mix(mix(L('#8c9a3e'),L('#d0b45c'),g2),L('#6f8a35'),ss(.55,.75,G[1])*.6);let m=9;for(const[p,s,rx,rz]of [[0,.06,.27,.2],[-0.36,-0.16,.105,.135],[-0.13,-0.37,.105,.145],[.13,-0.37,.105,.145],[.36,-0.16,.105,.135]])m=Math.min(m,Math.hypot((X-p)/rx,(Z-s)/rz));m+=(G[1]-.5)*.12;if(m<1.32){col=mix(col,L('#e6d29a'),ss(1.32,1.18,m));h=mix([h],[.04],ss(1.35,1.1,m))[0]||.04;}if(m<1.06){h=.0;col=mix(L('#1b7fa6'),L('#58cfd6'),ss(.55,1.05,m));}return [h,col]}
  if(c.sp=='nuke'){const zz=Z+.1,qq=Math.hypot(X,zz),cr=ridge(x*2.6+5,z*2.6+8,3);h=.04+(G[0]-.5)*.12;col=mix(L('#3a352b'),L('#7a6b48'),G[0]*.6+G[1]*.5);if(qq>.56){const g=ss(.88,.95,cr);col=mix(col,[.25,1.9,.35],g);h-=.05*g;}
    return [h,col]}
h=.05;col=mix(L('#a5532e'),L('#c98055'),G[0]);return [h,col]}
 // ---------- V3 grounds: returns [h,col] or null
 const DRY=G=>mix(L('#8a3a1d'),L('#d48350'),ss(.3,.7,G[0]*.75+G[1]*.25)).map(v=>v*(.85+.3*G[1]));
 const MOON=G=>mix(L('#6d6e73'),L('#b4b3b2'),ss(.3,.7,G[0]*.6+G[1]*.4)).map(v=>v*(.85+.3*G[1]));
 const DRYS=new Set(['dust1','dust2','ero1','ero2','redcity','crash','mars','deimos','metast']),MOONS=new Set(['mmine','mhab','mroad','mtrade','mhub','mtrain','murban']);
 function g3(c,x,z,G){const X=x-c.x,Z=z-c.z,q=Math.hypot(X,Z),a=Math.atan2(Z,X),s=c.sp,n5=G[1]-.5;let h=.05,col;
  const pave=(A='#a9a59c',B='#cbc6ba',ln=.29)=>{const gx=Math.abs((X/ln+100.5)%1-.5),gz=Math.abs((Z/ln+100.5)%1-.5);return mix(mix(L(A),L(B),G[1]),L('#5d6064'),Math.max(ss(.44,.47,gx),ss(.44,.47,gz))*.6)};
  const earth=mix(L('#7d5236'),L('#c08a58'),G[0]*.6+G[1]*.4);
  switch(s){
   case 'comm':return [.05,mix(pave('#c9b9a4','#e6dac6',.2),L('#8e3f4c'),ss(.03,.015,Math.abs(q-.36)))];
   case 'ind':return [.05,mix(mix(L('#4b4a4b'),L('#77736d'),G[1]),L('#c79a2c'),(Math.abs(q-.76)<.012)*1)];
   case 'rights':{h=.05+.03*n5;col=earth;if(q<.2)col=L('#4a3022');return [h,col]}
   case 'noctis':{const m=Z+.02+.16*Math.sin(X*3.1+.6)+.05*(G[0]-.5),d=Math.abs(m+.12),D=ss(.27,.1,d);const st=Math.floor(D*4)/4*.8+D*.2;h=.1-.42*st;col=D<.03?pave():mix(L('#b0603a'),L('#6b2f22'),st).map(v=>v*(.85+.4*vn(h*40,2)));if(D>.93)col=mix(L('#2d5f8f'),L('#4f9fc4'),G[1]);return [h,col]}
   case 'mohole':{const zz=Z+.08,r=Math.hypot(X,zz);h=.05+.02*n5;col=earth.map(v=>v*.8);if(r<.5){h=.1;col=mix(L('#8c8a86'),L('#b6b2aa'),G[1]);}if(r<.4){const t=ss(.4,.3,r);h=.1-.42*t;col=mix(L('#5a3626'),[1.6,.38,.05],t*t).map(v=>v*(.7+.6*vn(h*34,1.5)));}if(r<.3){h=-0.32;col=mix([4,1.5,.25],[2.2,.5,.06],ss(0,.3,r+.2*(G[1]-.5)));}return [h,col]}
   case 'restr':return [.05,mix(L('#55575a'),L('#74767a'),G[1])];
   case 'bio':{const f=Math.abs((X/.13+50.5)%1-.5);h=.05+.02*ss(.2,.4,f);return [h,mix(L('#5b3b24'),L('#6da03a'),ss(.18,.3,f))]}
   case 'metast':case 'deimos':{const R=s=='deimos'?.62:.5,zz=Z+.1,r=Math.hypot(X,zz)/R,ry=.5+.5*Math.cos(a*11+3*vn(q*6,3));h=.05+(r<1?-0.3*(1-r*r):.16*Math.exp(-(((r-1.06)/.14)**2)))+.03*n5;col=DRY(G);col=mix(col,L('#2a1a16'),ss(1.5,.9,r)*(.45+.4*ry));if(s=='deimos'){const k=ridge(x*3+3,z*3,3);if(r<.95)col=mix(col,[3.2,.7,.08],ss(.82,.93,k)*ss(1,.7,r));}return [h,col]}
   case 'solar':return [.05+.02*n5,mix(L('#9b9a63'),L('#c6b987'),G[1])];
   case 'dust1':case 'dust2':{const w=.04*Math.sin((X*.8+Z)*22+6*G[0]);h=.06+w*.5;return [h,mix(DRY(G),L('#e2a878'),.35+w*5)]}
   case 'ero1':case 'ero2':{const sv=s=='ero2',r=ridge(X*1.25+c.sd*.7+2,Z*1.25+5,sv?4:3),t=ss(sv?.7:.7,sv?.88:.9,r+.02);h=.08-(sv?.4:.17)*t+(sv?.1:.04)*n5;const lay=vn(h*(sv?36:46)+3,2);return [h,mix(DRY(G),mix(L('#4a1c10'),L('#a85a34'),lay),t).map(v=>v*(1-(sv?.45:.2)*t))]}
   case 'msteel':case 'mtit':{const zz=Z+.12,r=Math.hypot(X*.95,zz),t=s=='mtit'?1:0,st=Math.min(3,Math.floor(r/.17));h=r<.6?-0.2+.075*st:.05;h+=.02*n5;return [h,mix(t?mix(L('#3d4048'),L('#7b8088'),G[1]):mix(L('#6e3b22'),L('#b5673a'),G[1]),L('#c9a070'),st/3*.4)]}
   case 'wet':{const m=fbm(X*2.6+4,Z*2.6+9,3);h=.0+.26*(m-.5)+.02*n5;h=Math.max(-0.06,h+.035);{const k=ss(.34,.2,Math.hypot(X,Z-.57));h=h*(1-k)+.06*k;}return [h,h<.03?mix(L('#2d5c4c'),L('#6d8a52'),(h+.06)/.09):mix(L('#4c7a30'),L('#93a848'),G[1])]}
   case 'redcity':return [.05,pave('#8a4a38','#b06a50',.2)];
   case 'crash':{const u=X*.86+Z*.5,v=-X*.5+Z*.86+.05,t=ss(.17,.05,Math.abs(v+.02*Math.sin(u*9)))*ss(-0.95,-0.7,u)*ss(.25,.1,u);h=.06-.14*t+.07*Math.exp(-(((Math.abs(v)-.2)/.05)**2))*ss(-0.8,-0.5,u)*ss(.4,.2,u)+.03*n5;return [h,mix(DRY(G),L('#33201a'),t*.85)]}
   case 'dam':{const v=X+.06*Math.sin(Z*5),W=.44+.06*n5,back=Z<-0.12,wall=Math.max(ss(W-.06,W+.1,Math.abs(v)),back?ss(.3,.2,ed(c,x,z)):0);h=wall*(.36*ss(.75,.15,Z)+.07)-(back?.1:.05)*(1-wall)+.05*n5;const rk=mix(L('#8a5a3c'),L('#c79666'),vn(h*22,3)*.7+G[1]*.3);return [h,wall>.93&&G[0]>.42?mix(L('#567f34'),L('#8fa04a'),G[1]):rk]}
   case 'mag':return [.05+.02*n5,mix(mix(L('#6e7278'),L('#94979b'),G[1]),L('#5fc7e8'),(Math.abs(q-.7)<.015)*.8)];
   case 'neural':{const k=Math.abs((a/6.28319*12+24.5)%1-.5);const ln=(k<.035/q*.25&&q>.3)||(Math.abs(q-.3)<.012)||(Math.abs(q-.6)<.012);return [.05,ln?[.35,1.6,2.4]:mix(L('#1d2230'),L('#2f3648'),G[1])]}
   case 'mmv':return [.05+.02*n5,mix(L('#5a4a42'),L('#87705f'),G[1])];
   case 'mmine':case 'murban':{const zz=Z+.1,r=Math.hypot(X+(s=='murban'?.3:0),zz),R0=s=='murban'?.36:.52,st=Math.floor(r/R0*4);h=r<R0?-0.24+.07*st:.05+.05*(G[0]-.5);return [h,r<R0?mix(L('#4c4d52'),L('#8f8f92'),st/4+.3*n5):MOON(G)]}
   case 'mroad':{const v=Z+.14*Math.sin(X*2)-.02,t=ss(.17,.15,Math.abs(v));h=.05+.09*(G[0]-.5)*(1-t)+crater(x*1+c.sd*5,z,.5,.5)*.5*(1-ss(.4,.2,Math.abs(v)));return [h,Math.abs(v)<.16?((Math.abs(v)<.012&&(X*7+50)%1<.55)?[1.1,.85,.2]:Math.abs(v)>.14?L('#d8d8d6'):mix(L('#3a3b40'),L('#4b4c52'),G[1])):MOON(G)]}
   case 'mhab':case 'mtrade':case 'mhub':case 'mtrain':{h=.05+(q>.62?.1*(G[0]-.5)+crater(x+c.sd*5,z,.45,.5)*.5:0);return [h,MOON(G).map(v=>v*(q<.62?1.08:1))]}
  }return null}
 // ---------- theme surfaces
 function topFn(c){
  return (x,z)=>{const G=ground(x,z),e=ed(c,x,z),wob=(fbm(x*3.1+70,z*3.1,3)-.5)*.26;
    let h=(G[0]-.5)*.34+(G[1]-.5)*.07+.05,col=G[3];if(t<1)h+=crater(x+100,z+40,1.1,.35)*.5*(1-t);
    if(isBas(c)){const eo=ed(c,x,z,isBas),w=ss(.02,.3,eo+wob);h=h*(1-w)+w*(-0.26+(G[1]-.5)*.06);
      col=c.oc?mix(col,mix(L('#1f5a78'),L('#4a93ad'),G[0]),w*.92):mix(mix(col,LC('#c79a70','#c9b98a'),ss(0,.4,w)),L('#0c3c5c'),ss(.5,.9,w));}
    else {const w=ss(.02,.2,e+wob*.6);
      if(c.kind=='F')col=mix(col,mix(L('#23501f'),L('#47752b'),G[0]),w);
      if(c.kind=='C'||c.kind=='K'){h=h*(1-w)+.04*w;col=mix(col,mix(L('#6d6a68'),L('#a39d94'),G[1]),w);}
      if(c.kind=='X'){const[a,b]=special(c,x,z,h*(1-w)+.04*w,col);h=h*(1-w)+a*w;col=mix(col,b,w);}
      if(c.vol)col=mix(col,L('#3d1c14'),w*.55);}
    if(!isBas(c)&&c.kind!='E'){const w=ss(.0,.16,e+wob*.45),q=Math.hypot(x-c.x,z-c.z);h=(G[0]-.5)*.34*(1-w)+.05*(1-w)+w*.05;col=G[3];
      if(c.kind=='F'){h+=w*((G[0]-.5)*.22+(G[1]-.5)*.05);col=mix(col,mix(L(c.ft==0?'#2c4a26':'#3c6428'),L(c.ft==0?'#4d6b35':'#7d9a3f'),G[0]*.6+G[1]*.4),w);
        if(c.ft==2){const pq=Math.hypot((x-c.x+.24)/1.25,z-c.z+.22)+.09*(fbm(x*4,z*4,2)-.5);h-=.13*ss(.34,.2,pq);col=mix(col,L('#c8b684'),ss(.36,.29,pq));}}
      else if(c.kind=='C'||c.kind=='K'){
        if(c.stage==1&&c.kind=='C'){const p=ss(.74,.6,q+.12*(G[0]-.5));col=mix(col,mix(LC('#b0704a','#a48e69'),L('#d3a27c'),G[1]),w*p*.8);}
        else {const gx=Math.abs(((x-c.x)/.29+100.5)%1-.5),gz=Math.abs(((z-c.z)/.29+100.5)%1-.5),st=Math.max(ss(.40,.45,gx),ss(.40,.45,gz));let k=mix(mix(L('#a9a59c'),L('#cbc6ba'),G[1]),L('#55585c'),st*.85);
          const rg=ss(.05,.02,Math.abs(q-.74));k=mix(k,L('#4a4d52'),rg);const pk=ss(.2,.17,Math.hypot(x-c.x-(c.sd%2?.36:-0.36),z-c.z-.2));k=mix(k,L('#5f9138'),pk);col=mix(col,k,ss(.05,.12,e));}}
      else {if(DRYS.has(c.sp))col=DRY(G);if(MOONS.has(c.sp))col=MOON(G);const[a,b]=g3(c,x,z,G)||special2(c,x,z,h,col,G);h=h*(1-w)+a*w;col=mix(col,b,w);}}
    return [h,...col]};
}
 // ---------- materials
 const surfMat=perPixel(std({vertexColors:true,roughness:.95,flatShading:false}),'ground',GROUND,t);
 const waterMat=perPixel(new T.MeshPhysicalMaterial({vertexColors:true,roughness:.36,clearcoat:.4,clearcoatRoughness:.08}),'water',WATER,t);
 const TOP=new Map();
 const n=o.sheet?o.quality.tileDetail:44,sz=1;
 for(const c of cells){const fn=topFn(c);TOP.set(c,(x,z)=>fn(x,z)[0]);const[p,i]=hexPts(c,!o.sheet&&'XF'.includes(c.kind)?o.quality.tileDetail:n,sz);
  add(cached('tile|'+t+'|'+cellKey(c),()=>surf(p,i,fn)),surfMat);
  if(isO(c)&&true){const eo=(x,z)=>ed(c,x,z,isO);const lv=-0.045;
   const wf=(x,z)=>{const e=eo(x,z),wv=(fbm(x*5+3,z*8,3)-.5)*(.02);const s=ss(.05,.5,e+(fbm(x*3,z*3,3)-.5)*.25);
     let col=mix(L('#3f9fae'),L('#0e4a78'),s);const foam=0;col=mix(col,[1,1,1],foam);
     return [lv+wv*(.8),...col]};
   const[p2,i2]=hexPts(c,24,sz);add(cached('water|'+cellKey(c),()=>surf(p2,i2,wf)),waterMat,false);
}
 }
 // ---------- props
 const cone=new T.ConeGeometry(1,1,9);cone.translate(0,.5,0);new T.IcosahedronGeometry(1,2);const cyl=new T.CylinderGeometry(1,1,1,16);cyl.translate(0,.5,0);
 
 const tint=(g,f)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,a=[];for(let i=0;i<p.count;i++){const v=f(p.getX(i),p.getY(i),p.getZ(i));a.push(...(v.length?v:[v,v,v]));}g.setAttribute('color',new T.Float32BufferAttribute(a,3));if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Array(p.count*2).fill(0),2));return g};
 const G2={};{const lump=(r,x,y,z,s)=>{const g=new T.IcosahedronGeometry(r,o.quality.foliageDetail),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),k=1+.34*(vn((a/r+3)*2.3+s,(b/r+3)*2.3+c/r*1.7+9)-.5);p.setXYZ(i,a*k+x,b*k*.88+y,c*k+z);}g.computeVertexNormals();return g};
  const wood=[.17,.10,.055],trunk=(h,r)=>{const g=new T.CylinderGeometry(r*.7,r,h,6);g.translate(0,h/2,0);return tint(g,()=>wood)};
  const cn=(r,h,y)=>{const g=new T.ConeGeometry(r,h,9,2);g.translate(0,y+h/2,0);return g};
  G2.pine=mergeGeometries([trunk(.25,.05),...[[.36,.42,.16],[.29,.38,.38],[.21,.36,.6]].map(q=>tint(cn(...q),(x,y,z)=>.55+.75*Math.hypot(x,z)/.36*.5+.42*y))]);
  G2.leaf=mergeGeometries([trunk(.35,.05),...[[.3,0,.55,0,1],[.23,.22,.45,.08,2],[.22,-0.2,.47,.1,3],[.21,.02,.44,-0.22,4],[.17,.05,.78,.03,5]].map(q=>tint(lump(...q),(x,y)=>.38+.95*Math.min(1,y)))]);
  G2.flat=mergeGeometries([trunk(.5,.05),tint(lump(.36,0,.0,0,6).scale(1,.3,1).translate(0,.55,0),(x,y)=>.3+1.1*y),tint(lump(.24,.2,0,.05,7).scale(1,.3,1).translate(0,.68,0),(x,y)=>.3+1.0*y)]);
  const bx=(w,h,d,x,y,z)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);return g};
  G2.beast=mergeGeometries([bx(.62,.28,.24,0,.42,0),bx(.13,.34,.14,.33,.62,0),bx(.26,.14,.14,.42,.8,0),bx(.08,.34,.08,.22,.16,.07),bx(.08,.34,.08,.22,.16,-0.07),bx(.08,.34,.08,-0.24,.16,.07),bx(.08,.34,.08,-0.24,.16,-0.07)].map(g=>tint(g,(x,y)=>.55+.6*y)));
  G2.crane=mergeGeometries([bx(.05,1,.05,0,.5,0),bx(.95,.045,.045,.26,.98,0),bx(.12,.1,.09,-0.2,.95,0),bx(.012,.42,.012,.6,.76,0),bx(.08,.06,.08,.6,.55,0),bx(.03,.2,.03,0,1.08,0)].map(g=>tint(g,()=>1)));
  G2.truck=mergeGeometries([tint(bx(.6,.26,.34,-0.1,.3,0),()=>1),tint(bx(.22,.34,.34,.34,.3,0),()=>[.9,.9,.95]),tint(bx(.8,.12,.3,0,.1,0),()=>.12)]);
  G2.half=new T.SphereGeometry(1,28,12,0,Math.PI*2,0,Math.PI/2);
  const arc=k=>{const g=new T.TorusGeometry(1.005,.015,5,28,Math.PI);g.rotateY(k*Math.PI/3);return g};const rg=(y)=>{const g=new T.TorusGeometry(Math.sqrt(1-y*y)*1.005,.02,5,36);g.rotateX(Math.PI/2);g.translate(0,y,0);return g};G2.ribs=mergeGeometries([arc(0),arc(1),arc(2),rg(.02)]);
  G2.taper=new T.CylinderGeometry(.62,1,1,20);G2.taper.translate(0,.5,0);G2.tube=new T.CylinderGeometry(1,1,1,12);G2.tube.translate(0,.5,0);G2.pipe=new T.CylinderGeometry(1,1,1,10).rotateZ(Math.PI/2);G2.sph=new T.IcosahedronGeometry(1,2);
  const ext=(pts,d=1)=>{const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return g};
  G2.prism=ext([[-0.5,0],[.5,0],[-0.5,1]]);G2.prism2=ext([[-0.5,0],[.5,0],[0,1]]);G2.pyr=new T.CylinderGeometry(0,1,1,4).translate(0,.5,0);G2.oct=new T.CylinderGeometry(.92,1,1,8).translate(0,.5,0);
  G2.dish=new T.SphereGeometry(1,20,8,0,6.2832,2.2,.95).translate(0,.8,0);G2.half2=new T.CylinderGeometry(1,1,1,20,1,false,-Math.PI/2,Math.PI).rotateX(Math.PI/2);G2.half2.scale(1,-1,1).scale(1,-1,1);{const p=G2.half2.attributes.position;let m=0;for(let i=0;i<p.count;i++)m+=p.getY(i);if(m<0)G2.half2.rotateZ(Math.PI);}
  G2.hoop=new T.TorusGeometry(1,.035,5,24,Math.PI);G2.vault=G2.half2.clone().rotateY(Math.PI/2);G2.ring=new T.TorusGeometry(1,.07,8,40).rotateX(Math.PI/2);G2.ring2=new T.TorusGeometry(1,.16,10,36).rotateX(Math.PI/2);
  G2.chunk=(()=>{let g=new T.IcosahedronGeometry(1,2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),d=p.getZ(i),k=.72+.55*vn(a*1.6+5+d,b*1.6+7-d*.8);p.setXYZ(i,a*k,b*k,d*k);}g.computeVertexNormals();return g})();
  G2.shard=new T.CylinderGeometry(.0,1,.3,6).translate(0,.85,0);G2.shard=mergeGeometries([G2.shard,new T.CylinderGeometry(1,.8,.7,6).translate(0,.35,0)]);
  G2.panel=new T.BoxGeometry(1,1,1);G2.row=tint((()=>{const g=new T.IcosahedronGeometry(1,2);return g})(),(x,y)=>.5+.5*Math.max(0,y));
  G2.hexs=new T.CylinderGeometry(1,1.05,1,6).translate(0,.5,0);G2.hexw=new T.CircleGeometry(1,6,Math.PI/6*3).rotateX(-Math.PI/2);G2.vane=new T.BoxGeometry(1,1,1).translate(0,.5,0);
  const poly=p=>{const s=new T.Shape();p.forEach((q,i)=>i?s.lineTo(q[0],-q[1]):s.moveTo(q[0],-q[1]));return new T.ShapeGeometry(s).rotateX(-Math.PI/2)};G2.dw=poly([[-0.55,.0],[.55,.0],[.55,-0.42],[0,-0.74],[-0.55,-0.42]]);G2.dwf=poly([[-0.5,-0.1],[.5,-0.1],[.5,.62],[0,.9],[-0.5,.62]]);
  G2.palm=mergeGeometries([tint(new T.CylinderGeometry(.03,.05,.7,6).translate(0,.35,0),()=>[.3,.2,.1]),...[0,1,2,3,4,5,6].map(i=>tint(new T.IcosahedronGeometry(1,1).scale(.24,.03,.07).rotateZ(-0.35).translate(.2,.68,0).rotateY(i*.9),(x,y)=>[.12,.36+.2*y,.07]))]);}
 const fac=(em)=>tex((g,w,h)=>{g.fillStyle=em?'#000':'#fff';g.fillRect(0,0,w,h);for(let j=0;j<9;j++)for(let i=0;i<5;i++){const on=h2(i*7+3,j*5+1)>num(.4,.8);if(em){if(on){g.fillStyle='#ffcf8a';g.fillRect(7+i*24,8+j*28,17,17);}}else {g.fillStyle=on?'#8fa0a8':'#48687e';g.fillRect(7+i*24,8+j*28,17,17);}}},128,256);
 const M2={tree:std({vertexColors:true,roughness:.9}),obj:std({vertexColors:true,roughness:.6}),wall:std({roughness:.5}),
  fac:[0,0,1,1,0,0],glass:new T.MeshPhysicalMaterial({color:'#a5dcf2',transparent:true,opacity:.34,roughness:.06,clearcoat:1,emissive:'#7fd6ee',emissiveIntensity:.1,depthWrite:false}),
  lamp:new T.MeshBasicMaterial({color:'#ffffff'}),smoke:new T.MeshStandardMaterial({color:'#d9d2cc',transparent:true,opacity:.17,roughness:1,depthWrite:false}),metal:std({flatShading:true,roughness:.28,metalness:.35}),dust:new T.MeshStandardMaterial({transparent:true,opacity:.2,roughness:1,depthWrite:false}),dust2:new T.MeshStandardMaterial({transparent:true,opacity:.3,roughness:1,depthWrite:false}),water:new T.MeshPhysicalMaterial({color:'#1f7fae',roughness:.14,clearcoat:.5}),pv:std({roughness:.25,map:tex((g,w,h)=>{g.fillStyle='#c9d3da';g.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<3;j++){g.fillStyle=(i+j)%2?'#173f86':'#1d4c9c';g.fillRect(4+i*31,5+j*41,27,36);}})}),br:std({color:'#c98a3c',roughness:.32,emissive:'#7a4312',emissiveIntensity:.25})};
 {M2.dust.userData.ns=M2.glass.userData.ns=M2.smoke.userData.ns=M2.lamp.userData.ns=true;const side=std({map:fac(0),emissiveMap:fac(1),emissive:'#ffb860',emissiveIntensity:num(1,.5),roughness:.35}),top=std({roughness:.7});M2.fac=[side,side,top,top,side,side];M2.facC=[side,top,top];}
 // ---------- V3 props
 const E3=new T.Euler(),Q3=new T.Quaternion();
 function props3(c,tp,H){const{at,lamp,tree,dome,tower,pk,LEAF,PINE}=H,s=c.sp,W=M2.wall,WL=-0.03;
  const M=(k,g,m,x,y,z,r,sz,col)=>{const l=new T.Matrix4().compose(new T.Vector3(0,0,0),Q3.setFromEuler(E3.set(r[0],r[1],r[2])),new T.Vector3(...sz));put(k,g,m,mat(c.x+x,c.z+z,y).multiply(l),Array.isArray(col)?col:L(col));};
  const gy=(x,z,y)=>y==null?at(x,z)-.01:y;
  const B=(x,z,w,h,d,col,y,r=0)=>M('B3',box,W,x,gy(x,z,y),z,[0,r,0],[w,h,d],col),C=(x,z,r,h,col,y,r2)=>M('C3',G2.tube,W,x,gy(x,z,y),z,[0,0,0],[r,h,r2||r],col),K=(x,z,r,h,col,y)=>M('K3',cone,W,x,gy(x,z,y),z,[0,0,0],[r,h,r],col),D=(x,z,r,h,col,y)=>M('D3',G2.half,W,x,gy(x,z,y),z,[0,0,0],[r,h,r],col),S=(x,y,z,r,col)=>M('S3',G2.sph,W,x,y,z,[0,0,0],Array.isArray(r)?r:[r,r,r],col),GL=(x,y,z,sz,col,r=0)=>M('G3',box,M2.lamp,x,y,z,[0,r,0],sz,col);
  const beam=(a,b,r,col,m)=>{const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length();const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());const mt=mat(c.x+a[0],c.z+a[2],a[1]).multiply(new T.Matrix4().compose(new T.Vector3(),q,new T.Vector3(r,l,r)));put(m?'bmL':'bm',G2.tube,m||W,mt,Array.isArray(col)?col:L(col));};
  const win=(x,z,w,h,d,col,y,r=0)=>M('fb',box,M2.fac,x,gy(x,z,y),z,[0,r,0],[w,h,d],col);
  const smoke=(x,z,y,o={})=>{const n=o.n||34;for(let i=0;i<n;i++){const t=i/n,r=(o.r||.035)*(1+(o.g||3)*t);M('smk',G2.sph,M2.smoke,x+(o.dx??.28)*t*t+(rnd()-.5)*r*1.2,y+(o.h||.55)*t,z-.08*t+(rnd()-.5)*r,[0,rnd()*6,0],[r,r*.85,r],o.col||'#e4dfd9');}};
  const rock=(x,z,r,col,y)=>M('rk3',new0,stdF,x,gy(x,z,y)+r*.3,z,[rnd()*3,rnd()*3,0],[r,r*.8,r],col);
  const ob=(k,x,z,sz,col,rot,y)=>put(k,G2[k],M2.obj,mat(c.x+x,c.z+z,gy(x,z,y),rot,[sz,sz,sz]),L(col));
  const pal=(x,z,sz,y)=>M('palm',G2.palm,M2.tree,x,gy(x,z,y),z,[0,rnd()*6,0],[sz,sz,sz],[1,1,1]);
  const derrick=(x,z,h,w,col,y0)=>{const y=gy(x,z,y0);for(const[i,j]of [[-1,-1],[1,-1],[1,1],[-1,1]]){beam([x+i*w,y,z+j*w],[x+i*w*.25,y+h,z+j*w*.25],.013,col);}for(let k=1;k<4;k++){const t=k/4,u=w*(1-.75*t);const p=[[-u,-u],[u,-u],[u,u],[-u,u]];for(let i=0;i<4;i++){const a=p[i],b=p[(i+1)%4];beam([x+a[0],y+h*t,z+a[1]],[x+b[0],y+h*t,z+b[1]],.009,col);const v=w*(1-.75*(t-.25)),e=[[-v,-v],[v,-v],[v,v],[-v,v]][i];beam([x+e[0],y+h*(t-.25),z+e[1]],[x+b[0],y+h*t,z+b[1]],.007,col);}}B(x,z,w*.8,.05,w*.8,col,y+h);lamp(x,z,y+h+.08,.018,[4,.5,.3]);};
  const pipeG=(x0,z0,x1,z1,y,r,col)=>beam([x0,y,z0],[x1,y,z1],r,col);
  const fence=(R,n,h,col,lampc)=>{for(let i=0;i<6;i++){const a=(i*60+30)*Math.PI/180,b=a+Math.PI/3,A=[R*Math.cos(a),R*Math.sin(a)],Bb=[R*Math.cos(b),R*Math.sin(b)];for(const y of [.35,.7,1])beam([A[0],.05+h*y,A[1]],[Bb[0],.05+h*y,Bb[1]],.006,col);for(let k=0;k<n;k++){const t=k/n;C(A[0]*(1-t)+Bb[0]*t,A[1]*(1-t)+Bb[1]*t,.011,h,col);}if(lampc)lamp(A[0],A[1],.05+h+.02,.018,lampc);}};
  const cd=(x,z,r,col='#a5dcf2')=>{const y=at(x,z);C(x,z,r*1.1,.07,'#e9e5dc',y-.02);C(x,z,r*.97,.02,'#6fa046',y+.05);for(let i=0;i<r*34;i++){const a=rnd()*6.28,q=r*.7*Math.sqrt(rnd());rnd()<.5?B(x+q*Math.cos(a),z+q*Math.sin(a),r*.22,r*(.2+.35*rnd()),r*.22,'#f4efe4',y+.06,a):M('leaf',G2.leaf,M2.tree,x+q*Math.cos(a),y+.06,z+q*Math.sin(a),[0,a,0],[r*.42,r*.42,r*.42],pk(LEAF));}M('gl',G2.half,M2.glass,x,y+.06,z,[0,0,0],[r,r*.85,r],[1,1,1]);M('ribs',G2.ribs,W,x,y+.06,z,[0,c.sd,0],[r,r*.85,r],'#f7f7f2');};
  const T3={
  comm(){for(const[x,z,w,h,k]of [[-0.02,-0.5,.24,.72,'#dfe8ee'],[-0.36,-0.4,.2,.5,'#f0dcc4'],[.34,-0.42,.2,.58,'#cfe0ea']]){win(x,z,w,h,w,k);GL(x,.05+h*.55,z+w*.52,[w*.7,.05,.012],x<-0.1?[3,.5,1.6]:x>.1?[.4,2.4,3]:[3,2,.4]);GL(x,.05+h*.3,z+w*.52,[w*.45,.035,.012],[2.6,1.6,.5]);}
    C(0,-0.06,.17,.06,'#7a3642');C(0,-0.06,.13,.06,'#e9dcc6',.1);M('coin',G2.tube,M2.br,0,.36,-0.085,[Math.PI/2,0,0],[.2,.05,.2],[2.4,1.75,.5]);M('coin',G2.tube,M2.br,0,.36,-0.032,[Math.PI/2,0,0],[.155,.012,.155],[1.7,1.1,.25]);M('coin',box,M2.br,0,.3,-0.012,[0,0,0],[.035,.13,.012],[3.2,2.6,1]);
    const cs=['#d9463e','#2f8fb8','#e6a92e','#4d9a4a','#a34a94'];[[-0.62,-0.08],[-0.6,.14],[-0.48,.34],[.62,-0.08],[.6,.14],[.48,.34],[-0.36,-0.06],[.36,-0.06]].forEach(([x,z],i)=>{const k=cs[i%5];B(x,z,.15,.09,.12,'#f1e8da');for(let j=0;j<5;j++)M('aw',box,W,x-.072+j*.036,.145,z+.02,[.35,0,0],[.036,.016,.17],j%2?'#ffffff':k);});for(let i=0;i<10;i++){const a=i*.63;lamp(.36*Math.cos(a),.36*Math.sin(a),.12,.014);}},
  ind(){for(const[x,z,h]of [[-0.5,-0.4,.72],[-0.3,-0.52,.85],[-0.1,-0.6,.72]]){for(let k=0;k<6;k++)C(x,z,.062-.004*k,h/6+.002,k%2&&k>1?'#c9402e':'#e9e2d6',.04+h/6*k);smoke(x,z,h+.06,{r:.045,g:2.6,h:.4,n:26,dx:.34,col:'#cfc8c2'});}
    for(let i=0;i<3;i++){const x=.2+i*.2;B(x,-0.36,.19,.2,.42,'#8a9aa3');M('saw',G2.prism,W,x,.24,-0.36,[0,0,0],[.19,.12,.42],'#b8c3c8');GL(x-.06,.14,-0.147,[.06,.04,.006],[2.6,1.6,.6]);}
    B(-0.36,-0.12,.42,.17,.24,'#9a5a3c');for(let i=0;i<4;i++)GL(-0.5+i*.095,.12,.002,[.05,.045,.006],[2.8,1.7,.5]);
    for(const[x,z]of [[.32,.08],[.54,.06],[.45,.26]]){C(x,z,.095,.15,'#dcd6ca');D(x,z,.095,.04,'#c2bbae',.19);}pipeG(-0.14,-0.1,.32,.02,.17,.022,'#d59a2e');pipeG(-0.14,-0.16,.32,-0.04,.13,.022,'#d59a2e');pipeG(.32,.08,.54,.06,.21,.016,'#8f9599');for(const x of [0,.14])C(x,-0.08,.014,.15,'#6a6d70');for(const[x,z]of [[-0.6,.2],[-0.46,.24]])ob('truck',x,z,.17,'#ffb52e',.4);for(const[x,z]of [[-0.68,.02],[-0.3,.2]])rock(x,z,.05,'#5c5d62');},
  rights(){derrick(0,-0.2,.95,.17,'#d8892a');C(0,-0.2,.03,.8,'#44474c');for(const[x,z,w]of [[-0.42,-0.3,.2],[.42,-0.34,.17]]){B(x,z,w,.12,.13,'#e6e0d2');B(x,z,w*1.1,.02,.15,'#b04a32',.17);}
    const P=[[-0.66,-0.32],[-0.7,.12],[-0.42,.44],[.42,.44],[.7,.12],[.66,-0.32],[0,-0.78]];P.forEach(([x,z],i)=>{C(x,z,.011,.3,'#efe9dc');B(x+.055,z,.1,.065,.008,i%2?'#e0452f':'#f4b62c',.27);const n=P[(i+1)%7];if(i!=2)beam([x,.17,z],[n[0],.17,n[1]],.005,'#f2d14a');});for(const[x,z,r]of [[.36,.06,.11],[.5,.14,.08],[.3,.2,.06]])K(x,z,r,r*.9,'#a65f35');ob('truck',-0.34,.1,.2,'#ffc02e',.3);},
  noctis(){const bl=['#f1ece2','#e2d3bd','#d5dde2','#c98a68'];for(let i=0;i<150;i++){const x=(rnd()*2-1)*.76,z=(rnd()*2-1)*.8;if(ed(c,c.x+x,c.z+z)<.15||!H.free(x,z,.33))continue;const y=at(x,z),y2=Math.min(at(x+.05,z),at(x-.05,z),at(x,z+.05),at(x,z-.05));if(y2<.06){if(rnd()<.35&&y>-0.25)GL(x,y+.01,z,[.022,.03,.022],[2.8,1.7,.6]);continue}const hh=.08+.12*rnd();B(Math.round(x/.115)*.115,Math.round(z/.115)*.115,.09,hh,.09,bl[Math.floor(rnd()*4)],.08);}
    tower(-0.26,-0.56,.2,.68,0,'#dfe9f2');tower(.12,-0.6,.18,.52,1,'#cfdcee');tower(-0.5,.24,.16,.4,1,'#dfe9f2');for(const x of [-0.36,.1,.48]){const z0=-0.14-.16*Math.sin(x*3.1+.6);B(x,z0,.07,.025,.56,'#e8e4da',.11);for(const d of [-0.24,.24])beam([x,.12,z0+d],[x,.34,z0],.008,'#f4f1ea');C(x,z0,.012,.24,'#f4f1ea',.12);lamp(x,z0,.37,.017,[.6,1.6,3]);}},
  mohole(){smoke(0,-0.08,.02,{n:26,r:.075,g:1.7,h:1.0,dx:.22,col:'#f7e6d6'});for(let i=0;i<16;i++){const a=i/16*6.283;lamp(.45*Math.cos(a),-0.08+.45*Math.sin(a),.12,.016,i%2?[4,.8,.2]:[3,2,.6]);}
    ob('crane',-0.6,-0.3,.66,'#f2b01e',.45);ob('crane',.62,-0.34,.6,'#f2b01e',2.7);for(const[x,z]of [[-0.62,.18],[.62,.16]]){C(x,z,.09,.2,'#c8c3b8');D(x,z,.09,.05,'#a9a498',.24);beam([x,.12,z],[x*.7,.12,z*.6],.022,'#c9502e');}for(const a of [.5,2.6]){const x=.4*Math.cos(a),z=-0.08+.4*Math.sin(a);beam([x,.12,z],[x*.75,-0.3,-0.08+(z+.08)*.75],.018,'#77797c');}B(0,-0.68,.34,.12,.12,'#8e9aa1');GL(0,.1,-0.618,[.26,.03,.004],[2.8,1.6,.5]);},
  restr(){H.disc(.44,.03,.05,-0.1,g=>{g.fillStyle='#e9e6df';g.fillRect(0,0,512,512);g.strokeStyle='#c8281f';g.lineWidth=66;g.beginPath();g.arc(256,256,205,0,7);g.stroke();g.beginPath();g.moveTo(110,110);g.lineTo(402,402);g.stroke();},'#6c6e71');fence(.8,5,.17,'#2c2e32',null);for(const[x,z,r]of [[-0.62,-0.36,.5],[.62,-0.36,-0.5],[-0.62,.34,2.4],[.62,.34,-2.4]]){for(const[i,j]of [[-1,-1],[1,-1],[1,1],[-1,1]])beam([x+i*.05,.05,z+j*.05],[x+i*.035,.34,z+j*.035],.009,'#3a3d42');B(x,z,.12,.08,.12,'#4a4e54',.34);M('pr',G2.pyr,W,x,.42,z,[0,Math.PI/4,0],[.1,.05,.1],'#25272b');GL(x-Math.sign(x)*.04,.37,z+.062,[.05,.03,.005],[4,3.6,2.4]);}
    B(0,-0.62,.4,.13,.16,'#34373c');GL(0,.08,-0.538,[.12,.06,.004],[3.4,.4,.3]);M('dish',G2.dish,W,.0,.33,-0.62,[.8,.5,0],[.13,.13,.13],'#dfe3e6');C(0,-0.62,.015,.16,'#8c9094',.17);},
  bio(){for(const[x,z]of [[-0.42,-0.16],[-0.12,-0.16],[.18,-0.16]]){M('gh',G2.half2,M2.glass,x,.06,z,[0,0,0],[.12,.15,.62],[.8,1,.85]);for(const d of [-0.31,-0.1,.1,.31])M('hoop',G2.hoop,W,x,.06,z+d,[0,0,0],[.122,.152,.122],'#f2f2ea');for(let i=0;i<9;i++)M('leaf',G2.leaf,M2.tree,x+(i%2-.5)*.09,.06,z-.26+i*.065,[0,i,0],[.11,.11,.11],pk(LEAF));}
    for(const[x,z,h]of [[.5,-0.4,.34],[.54,-0.16,.28],[.5,.08,.34]]){C(x,z,.095,.04,'#e8e4da');C(x,z,.078,h,[.35,1.35,.28],.09);C(x,z,.09,.03,'#e8e4da',.09+h);D(x,z,.085,.06,'#d5d2c8',.12+h);for(let k=1;k<3;k++)C(x,z,.083,.015,'#f3f1ea',.09+h*k/3);}pipeG(.5,-0.4,.5,.08,.42,.016,'#ddd9ce');pipeG(.18,-0.2,.5,-0.2,.1,.018,'#cfa23a');B(-0.42,.32,.2,.13,.14,'#e6e0d2');B(-0.42,.32,.22,.02,.16,'#4b8a3a',.18);for(const[x,z]of [[.42,.36],[.54,.3]])K(x,z,.08,.08,'#4a2f1e');},
  metast(){M('ast',G2.chunk,M2.metal,.0,.1,-0.12,[.5,.4,.3],[.33,.27,.3],'#c8ccd6');for(let i=0;i<20;i++){const a=rnd()*6.28,q=.38+.36*rnd(),x=q*Math.cos(a),z=-0.1+q*Math.sin(a);if(ed(c,c.x+x,c.z+z)<.08||!H.free(x,z,.28))continue;const r=.025+.045*rnd();M('ast2',G2.chunk,rnd()<.5?M2.metal:stdF,x,at(x,z)+r*.3,z,[rnd()*3,rnd()*3,0],[r,r,r],rnd()<.6?'#c8ccd6':'#5a3a30');}smoke(.12,-0.2,.3,{n:18,r:.04,g:2.4,h:.45,dx:.25});},
  solar(){for(let r=0;r<5;r++)for(let i=-3;i<=3;i++){const x=i*.2,z=-0.6+r*.24;if(ed(c,c.x+x,c.z+z)<.13||!H.free(x,z,.31)||(r==2&&i==0))continue;C(x,z,.012,.08,'#8c8f93');M('pv',G2.panel,M2.pv,x,.13,z,[.6,0,0],[.175,.015,.17],[1,1,1]);}
    const x=0,z=-0.12;C(x,z,.05,.42,'#efebe2');C(x,z,.075,.03,'#d5d0c5',.46);M('S3g',G2.sph,M2.lamp,x,.53,z,[0,0,0],[.055,.055,.055],[4,3.2,1.4]);},
  ofarm(){for(const[x,z,r]of [[-0.34,-0.28,.24],[.32,-0.36,.22],[.42,.1,.2],[-0.42,.2,.17],[0,.02,.15]]){M('trf',G2.ring,W,x,WL+.02,z,[0,0,0],[r,r,r],'#f0ece2');C(x,z,r*.96,.03,'#5a3a22',WL);const m=Math.floor(r/.055);for(let i=-m;i<=m;i++){const w=Math.sqrt(Math.max(0,(r*.86)**2-(i*.055)**2));if(w>.03)M('crop',G2.row,M2.tree,x,WL+.03,z+i*.055,[0,0,0],[w,.05,.017],i%2?[.35,.75,.16]:[.62,.86,.2]);}for(let i=0;i<4;i++)lamp(x+r*Math.cos(i*1.57+.8),z+r*Math.sin(i*1.57+.8),WL+.05,.014,[4,2.2,.4]);}
    beam([-0.2,WL+.03,-0.12],[-0.1,WL+.03,-0.05],.014,'#e7e2d6');beam([.18,WL+.03,-0.18],[.1,WL+.03,-0.08],.014,'#e7e2d6');beam([.15,WL+.03,.05],[.24,WL+.03,.07],.014,'#e7e2d6');M('hull',G2.sph,W,-0.02,WL,-0.56,[0,.4,0],[.12,.04,.045],'#d5432f');B(-0.03,-0.555,.06,.05,.04,'#f7f5ee',WL+.03,.4);},
  osanct(){for(let i=0;i<30;i++){const a=2.4+i/30*4.6,x=.42*Math.cos(a),z=-0.12+.38*Math.sin(a),r=.09+.03*Math.sin(i*2.3);M('S3',G2.sph,std0,x,WL-.02,z,[0,i,0],[r,.055,r],'#e8d6a0');if(i%2)M('S3b',G2.sph,std0,x,WL+.01,z,[0,i,0],[r*.65,.05,r*.65],'#6d9a3a');if(i%3==0)pal(x,z,.26,WL+.03);}
    M('lag',G2.tube,W,.0,WL-.01,-0.12,[0,0,0],[.33,.02,.29],[.12,.62,.62]);for(const[x,z,k]of [[-0.12,-0.2,'#ff7a5c'],[.1,-0.24,'#ffb35c'],[-0.02,-0.06,'#ff8fb0'],[.18,-0.08,'#ff7a5c'],[-0.2,-0.04,'#ffd36b']])for(let i=0;i<5;i++)K(x+(rnd()-.5)*.07,z+(rnd()-.5)*.07,.017,.05+.03*rnd(),k,WL);
    const wh=(x,z,r,sz)=>{M('S3',G2.sph,W,x,WL+.03*sz,z,[0,r,.25],[.17*sz,.065*sz,.075*sz],'#3c5a74');M('S3',G2.sph,W,x+.02*Math.cos(r),WL+.0,z,[0,r,.25],[.15*sz,.055*sz,.068*sz],'#dfe8ec');const tx=x-.24*sz*Math.cos(r),tz=z+.24*sz*Math.sin(r);for(const d of [-1,1])M('S3',G2.sph,W,tx,WL+.09*sz,tz+d*.045*sz,[d*.5,r+d*.5,0],[.035*sz,.012*sz,.07*sz],'#3c5a74');};wh(.6,.18,.5,1);wh(-0.5,.36,2.7,.8);smoke(.66,.14,.05,{n:8,r:.018,g:2,h:.14,dx:0,col:'#ffffff'});},
  dust1(){for(let i=0;i<90;i++){const t=i/90,a=t*11,q=.12+.5*t,r=.06+.07*rnd();M('dst',G2.sph,M2.dust,q*Math.cos(a),.08+.16*(1-t)+.08*rnd(),-0.08+q*.85*Math.sin(a),[0,a,0],[r*1.5,r*.6,r],pk(['#e9b284','#dca070','#f0c49a']));}for(let i=0;i<14;i++){const a=rnd()*6.28,q=.3+.4*rnd();rock(q*Math.cos(a),q*.8*Math.sin(a),.025+.025*rnd(),'#8a4a30');}},
  dust2(){for(let i=0;i<240;i++){const t=i/240,a=t*42+rnd()*.5,q=(.05+.42*Math.pow(t,1.5))*(.35+.65*Math.sqrt(rnd())),r=.05+.085*t;M('dst2',G2.sph,M2.dust2,q*Math.cos(a)+.12*t*t,.05+1.0*t,-0.12+q*.8*Math.sin(a),[0,a,0],[r*1.3,r*.7,r],pk(['#a86438','#c07a48','#8a4a2a']));}for(let i=0;i<80;i++){const a=rnd()*6.28,q=.25+.45*rnd(),r=.07+.07*rnd();M('dst2',G2.sph,M2.dust2,q*Math.cos(a),.07+.06*rnd(),-0.08+q*.85*Math.sin(a),[0,a,0],[r*1.5,r*.6,r],pk(['#b87446','#d09060']));}
    let p=[.2,.95,.02];for(const d of [[.06,-0.2,.03],[-0.09,-0.16,.03],[.09,-0.22,.02],[-0.05,-0.2,.03]]){const n=[p[0]+d[0],p[1]+d[1],p[2]+d[2]];beam(p,n,.012,[3,3.6,6],M2.lamp);p=n;}for(let i=0;i<12;i++){const a=rnd()*6.28,q=.3+.4*rnd();rock(q*Math.cos(a),q*.8*Math.sin(a),.03+.04*rnd(),'#6e3620');}},
  ero1(){for(let i=0;i<14;i++){const x=(rnd()*2-1)*.7,z=(rnd()*2-1)*.7;if(ed(c,c.x+x,c.z+z)>.1&&H.free(x,z,.28))rock(x,z,.02+.03*rnd(),'#a35a38');}for(const[x,z]of [[-0.4,-0.3],[.45,-0.2],[.5,.3]])for(let k=0;k<3;k++)B(x+k*.03,z-k*.03,.03,.1,.008,'#9c8a55',null,k);},
  ero2(){for(let i=0;i<34;i++){const x=(rnd()*2-1)*.75,z=(rnd()*2-1)*.75;if(ed(c,c.x+x,c.z+z)>.1&&H.free(x,z,.28))rock(x,z,.03+.06*rnd(),rnd()<.5?'#7a3a22':'#b56a42');}for(const[x,z,r]of [[-0.42,-0.28,.4],[.3,-0.42,-0.5],[.52,.1,.9]]){const y=at(x,z);M('slab',box,stdF,x,y,z,[.35,r,.3],[.26,.05,.2],'#a85a36');}for(const[x,z]of [[-0.1,-0.5],[-0.55,.2]]){beam([x,at(x,z),z],[x+.08,at(x,z)+.18,z+.03],.012,'#cfcac0');GL(x+.08,at(x,z)+.18,z+.03,[.07,.05,.01],[3,.6,.2]);}},
  msteel(){T3._mine('#b5622f','#7c4526','#d8892a');for(let j=0;j<3;j++)for(let i=0;i<4-j;i++)M('bmx',box,M2.metal,-0.52+i*.06+j*.03,.05+j*.045,.2,[0,0,0],[.045,.04,.3],'#b9b3ad');},
  mtit(){T3._mine('#c9cfe2','#6d7390','#5d82b8',1);for(let j=0;j<3;j++)for(let i=0;i<3-j;i++)M('ing',box,M2.metal,-0.52+i*.09+j*.045,.05+j*.05,.22,[0,.0,0],[.075,.045,.17],'#dfe4f4');lamp(-0.52,.22,.24,.014,[1,1.6,3.4]);},
  _mine(a,b,k,cry){for(let i=0;i<15;i++){const t=i*2.4,q=.05+.018*i,x=q*Math.cos(t),z=-0.14+q*Math.sin(t);if(cry){const h=.34-.017*i;M('cry',G2.shard,M2.metal,x,at(x,z)-.03,z,[.35*Math.sin(t),t,-0.35*Math.cos(t)],[.05,h,.05],i%4==3?'#f0cf5a':a);}else M('rk3',new0,stdF,x,at(x,z)+.05-.002*i+(i<4?.09:0),z,[t,t,0],[.1-.003*i,.09,.09],i%3?a:b);}
    derrick(.44,-0.36,.62,.11,k);ob('crane',-0.5,-0.42,.52,k,.3);ob('truck',.5,.14,.2,'#ffc02e',.9);for(const[x,z,r]of [[.36,.32,.08],[.56,.34,.06],[-0.7,-0.05,.07]])K(x,z,r,r*.9,b);},
  };
  Object.assign(T3,PROPS3B({c,at,lamp,tree,dome,tower,pk,LEAF,PINE,W,WL,M,B,C,K,D,S,GL,beam,win,smoke,rock,ob,pal,derrick,H,pipeG,fence,cd,ed,G2,M2,rnd,box,cone,std0,stdF,new0,L,mix,T3}));
  T3[s]&&T3[s]();}
 function props2(c,tp){const at=(x,z)=>tp(c.x+x,c.z+z),pt=(k,g,m,x,z,y,s,col,rot=0)=>put(k,g,m,mat(c.x+x,c.z+z,y,rot,Array.isArray(s)?s:[s,s,s]),col?L(col):[1,1,1]);
  let sv=seed;seed=1000+c.sd*7919;
  const free=(x,z,r=.33)=>Math.hypot(x,z-.57)>r;
  const lamp=(x,z,y,s=.022,col=[3,2,1])=>put('lamp',G2.sph,M2.lamp,mat(c.x+x,c.z+z,y,0,[s,s,s]),col);
  const tree=(kind,x,z,s,col)=>{const y=at(x,z)-.01;put(kind,G2[kind],M2.tree,mat(c.x+x,c.z+z,y,rnd()*6,[s,s*(.9+.3*rnd()),s]),col);};
  const PINE=['#2f6a35','#3c7a3a','#285a34','#4a8740'],LEAF=['#5e9a34','#76ad3d','#4b8a30','#8dbb48','#5a9238'];
  const pk=(a)=>L(a[Math.floor(rnd()*a.length)]).map(v=>v*(.8+.4*rnd()));
  if(c.kind=='F'){const t=c.ft,N0=t==0?64:t==1?46:40,md=t==0?.155:t==1?.2:.18;
   for(const[X,Z]of spots(c,N0,md,.1)){const x=X-c.x,z=Z-c.z;if(!free(x,z,.3))continue;if(t==2&&Math.hypot((x+.24)/1.25,z+.22)<.37)continue;const con=t==0?rnd()<.94:t==1?rnd()<.06:rnd()<.42;
    if(con){const s=.27+.15*rnd();let k=pk(PINE);if(c.r<=mid-3&&!o.sheet&&rnd()<.45)k=k.map(v=>v*.7+.16);tree('pine',x,z,s,k);}else {let k=pk(LEAF);if(rnd()<.02)k=L('#c9963a');tree('leaf',x,z,.25+.11*rnd(),k);}}
   if(t==2){const g=new T.CircleGeometry(1,40).rotateX(-Math.PI/2);const m=new T.Mesh(g,new T.MeshPhysicalMaterial({color:'#2391b8',roughness:.12,clearcoat:.5}));m.applyMatrix4(mat(c.x-.24,c.z-.22,at(-0.24,-0.22)+.05,0,[.4,1,.32]));m.receiveShadow=true;root.add(m);}
   for(let i=0;i<9;i++){const a=rnd()*6.28,q=.2+.1*rnd();const x=q*Math.cos(a)*1.3,z=.57+q*Math.sin(a);if(ed(c,c.x+x,c.z+z)>.1)pt('bush',G2.sph,std0,x,z,at(x,z)+.015,[.03,.024,.03],'#6d9440');}}
  const dome=(x,z,r)=>{const y=at(x,z);pt('base',G2.tube,M2.wall,x,z,y-.03,[r*1.1,.075,r*1.1],'#e9e5dc');pt('floor',G2.tube,M2.wall,x,z,y+.02,[r*.98,.035,r*.98],'#6fa046');
    for(let i=0;i<Math.round(r*36);i++){const a=rnd()*6.28,q=r*.72*Math.sqrt(rnd()),X=x+q*Math.cos(a),Z=z+q*Math.sin(a);if(rnd()<.42)put('cb',box,M2.fac,mat(c.x+X,c.z+Z,y+.05,a,[r*.2,r*(.25+.3*rnd()),r*.2]),L('#f4efe4'));else put('leaf',G2.leaf,M2.tree,mat(c.x+X,c.z+Z,y+.05,a,[r*.42,r*.42,r*.42]),pk(LEAF));}
    put('gl',G2.half,M2.glass,mat(c.x+x,c.z+z,y+.04,0,[r,r*.86,r]),[1,1,1]);put('ribs',G2.ribs,M2.wall,mat(c.x+x,c.z+z,y+.04,c.sd,[r,r*.86,r]),L('#f7f7f2'));for(let i=0;i<8;i++)lamp(x+r*1.1*Math.cos(i*.785),z+r*1.1*Math.sin(i*.785),y+.05,.014,[2.6,1.8,.9]);};
  const tower=(x,z,w,h,st,col)=>{const y=at(x,z)-.01,k=col||'#eef0ee';if(st==0){[[1,.55],[.76,.8],[.5,1]].forEach(([a,b],i,A)=>{const y0=i?A[i-1][1]:0;put('fb',box,M2.fac,mat(c.x+x,c.z+z,y+h*y0,0,[w*a,h*(b-y0),w*a]),L(k));});pt('sp',cone,M2.wall,x,z,y+h,[.012,h*.22,.012],'#dfe6ea');lamp(x,z,y+h*1.22,.012,[4,.6,.3]);}
    else if(st==1){put('fc',G2.taper,M2.facC,mat(c.x+x,c.z+z,y,rnd()*3,[w*.6,h,w*.6]),L(k));pt('cap',G2.half,M2.wall,x,z,y+h,[w*.372,w*.3,w*.372],'#9fd0e0');}
    else {put('fb',box,M2.fac,mat(c.x+x-w*.34,c.z+z,y,0,[w*.46,h,w*.9]),L(k));put('fb',box,M2.fac,mat(c.x+x+w*.34,c.z+z,y,0,[w*.46,h*.84,w*.9]),L(k));pt('br',box,M2.wall,x,z,y+h*.58,[w*.5,h*.06,w*.4],'#d6dde0');}};
  if(c.kind=='C'&&c.stage==1){const f=c.sd%2?-1:1;dome(f*-0.2,-0.2,.44);dome(f*.47,-0.02,.24);dome(f*-0.5,.36,.15);
   const link=(a,b,A,B)=>{const dx=A-a,dz=B-b,l=Math.hypot(dx,dz);put('ln',G2.pipe,M2.wall,mat(c.x+(a+A)/2,c.z+(b+B)/2,at((a+A)/2,(b+B)/2)+.035,Math.atan2(dz,dx),[l,.035,.035]),L('#dcd8ce'));};link(f*-0.2,-0.22,f*.44,-0.02);link(f*-0.2,-0.22,f*-0.47,.33);
   for(let i=0;i<3;i++)put('sol',box,M2.wall,mat(c.x+f*(.3+i*.13),c.z-.56+.07*i,at(f*.4,-0.45)+.05,.2,[.1,.018,.17]),L('#1f4f8f'));
   pt('pad',G2.tube,M2.wall,f*.36,.33,at(f*.36,.33),[.1,.03,.1],'#8b8f94');pt('rk',G2.tube,M2.wall,f*.36,.33,at(f*.36,.33)+.03,[.024,.13,.024],'#f6f3ec');pt('rt',cone,M2.wall,f*.36,.33,at(f*.36,.33)+.16,[.024,.06,.024],'#e0562e');
   pt('an',G2.tube,M2.wall,f*.02,.24,at(0,.24),[.009,.24,.009],'#eeeeee');lamp(f*.02,.24,at(0,.24)+.25,.014,[4,.5,.3]);}
  if(c.kind=='K'||(c.kind=='C'&&c.stage>1)){const K=c.kind=='K',big=c.stage==3||K,f=c.sd%2?-1:1;const used=[];const T2=(x,z,w,h,st,col)=>{used.push([x,z,w*.62]);tower(x,z,w,h,st,col);};
   if(K){T2(0,-0.2,.34,1.25,0,'#ffd27a');T2(-0.33,-0.1,.2,.72,1,'#f3ead2');T2(.33,-0.1,.2,.72,1,'#f3ead2');T2(-0.17,-0.52,.19,.62,2);T2(.19,-0.52,.19,.62,2);for(let i=0;i<14;i++){const a=i/14*6.283;lamp(.74*Math.cos(a),.74*Math.sin(a)*.98,at(.7*Math.cos(a),.7*Math.sin(a))+.05,.018,[3.2,2.1,.6]);}}
   else if(big){T2(f*-0.06,-0.3,.27,1.0,0);T2(f*.27,-0.2,.23,.78,1,'#dfeaf0');T2(f*-0.36,-0.12,.25,.64,2,'#f5e9da');T2(f*.06,.04,.18,.48,1,'#f2f2ec');}
   else {T2(f*.1,-0.26,.24,.6,1,'#e4edf0');T2(f*-0.22,-0.2,.22,.46,2,'#f5e9da');dome(f*-0.02,.12,.17);used.push([f*-0.02,.12,.2]);}
   for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const x=i*.29,z=j*.29;if(ed(c,c.x+x,c.z+z)<.2||!free(x,z,.32))continue;if(Math.hypot(x-(c.sd%2?.36:-0.36),z-.2)<.2){for(let q=0;q<3;q++)tree('leaf',x+(rnd()-.5)*.18,z+(rnd()-.5)*.18,.13+.05*rnd(),pk(LEAF));continue}
    for(const[a,b]of [[-0.062,-0.062],[.062,-0.062],[-0.062,.062],[.062,.062]]){const X=x+a,Z=z+b;if(used.some(u=>Math.hypot(u[0]-X,u[1]-Z)<u[2]+.05))continue;if(rnd()<.12)continue;const e2=Math.hypot(X,Z),hh=(.07+.13*rnd())*(big?1.35:1)*(1.25-e2*.6);put('low',box,M2.wall,mat(c.x+X,c.z+Z,at(X,Z)-.01,0,[.095,hh,.095]),L(['#f1ece2','#e6dccb','#d9e0e3','#cf9470','#f1ece2','#e9e4da','#c9d3d8','#efe6d6'][Math.floor(rnd()*8)]));}}}
  if(c.sp=='volc'){const y=at(0,-0.1);for(let i=0;i<70;i++){const t=i/70,s=.05+.17*t;put('smk',G2.sph,M2.smoke,mat(c.x+.5*t*t+(rnd()-.5)*(.05+.22*t),c.z-.1-.12*t+(rnd()-.5)*(.05+.2*t),y+.1+.85*t+(rnd()-.5)*.1,rnd()*6,[s,s*.85,s]),L(t<.12?'#ffb27a':'#e9e4df'));}
   for(let i=0;i<16;i++){const a=rnd()*6.28,q=.6+.2*rnd(),s=.02+.035*rnd();if(ed(c,c.x+q*Math.cos(a),c.z+q*Math.sin(a))>.08)pt('rock',new0,stdF,q*Math.cos(a),q*Math.sin(a),at(q*Math.cos(a),q*Math.sin(a)),s,'#3d302c',a);}}
  if(c.sp=='mine'){const ob=(k,x,z,s,col,rot)=>put(k,G2[k],M2.obj,mat(c.x+x,c.z+z,at(x,z),rot,[s,s,s]),L(col));ob('crane',-0.6,-0.36,.62,'#f2b01e',.5);ob('crane',.62,-0.3,.5,'#f2b01e',2.6);
   for(const[a,q]of [[.4,.3],[2.7,.42],[4.3,.52],[5.5,.4],[1.7,.33]]){const x=q*Math.cos(a),z=q*Math.sin(a)-.08;ob('truck',x,z,.15,'#ffc02e',a+1.57);}
   for(const[x,z]of [[-0.7,.05],[-0.62,.2]])pt('silo',G2.tube,M2.wall,x,z,at(x,z),[.06,.2,.06],'#dad6cc'),pt('silc',G2.half,M2.wall,x,z,at(x,z)+.2,[.06,.04,.06],'#b9b4a8');
   for(const[x,z,s]of [[.68,.12,.1],[.6,.27,.075]])pt('pile',cone,M2.wall,x,z,at(x,z)-.01,[s,s*.9,s],'#4fa99b');for(let i=0;i<9;i++){const a=i*.7;lamp(.78*Math.cos(a),.72*Math.sin(a)-.06,at(.74*Math.cos(a),.7*Math.sin(a))+.05,.015);}}
  if(c.sp=='paw'){for(const[x,z]of [[-0.66,-0.02],[-0.6,.24],[-0.44,-0.48],[.02,-0.66],[.47,-0.47],[.68,-0.02],[.6,.25],[-0.36,.36],[.38,.36]])put('flat',G2.flat,M2.tree,mat(c.x+x,c.z+z,at(x,z)-.01,x*9,[.34,.36,.34]),pk(['#7a9a3a','#8fae44','#6a8c34']));
   for(const[x,z,a]of [[-0.34,.12,.4],[-0.44,.09,.9],[.36,.14,2.6],[.0,-0.14,.2],[.24,-0.18,3.4],[-0.22,-0.2,5]])put('beast',G2.beast,M2.obj,mat(c.x+x,c.z+z,at(x,z),a,[.15,.15,.15]),L(['#c98d52','#8a5a34','#efe0c2'][Math.floor(rnd()*3)]));}
  const disc=(R,y0,hh,z0,draw,side)=>{const g=new T.CylinderGeometry(R,R*1.03,hh,72);const m=new T.Mesh(g,[std({color:side}),std({map:tex(draw,512,512),roughness:.6}),std({color:side})]);m.applyMatrix4(mat(c.x,c.z+z0,y0+hh/2,Math.PI));m.castShadow=m.receiveShadow=true;root.add(m);};
  if(c.kind=='X')props3(c,tp,{at,lamp,tree,dome,tower,pk,LEAF,PINE,free,disc});
  if(c.sp=='nuke')disc(.56,.0,.15,-0.1,g=>{g.fillStyle='#8d8b84';g.fillRect(0,0,512,512);g.fillStyle='#f0be20';g.beginPath();g.arc(256,256,226,0,7);g.fill();g.fillStyle='#17171a';for(let k=0;k<3;k++){const a=k*2.0944+Math.PI;g.beginPath();g.arc(256,256,208,a-.5236,a+.5236);g.arc(256,256,66,a+.5236,a-.5236,true);g.fill();}g.beginPath();g.arc(256,256,44,0,7);g.fill();},'#7d7b74');
  if(c.sp=='mars'){disc(.75,-0.02,.1,-0.06,g=>{g.fillStyle='#cdbba2';g.fillRect(0,0,512,512);g.strokeStyle='#8f7d68';g.lineWidth=4;for(let i=0;i<28;i++){const a=i*Math.PI/14;g.beginPath();g.moveTo(256,256);g.lineTo(256+256*Math.cos(a),256+256*Math.sin(a));g.stroke();}g.beginPath();g.arc(256,256,236,0,7);g.stroke();},'#a8967f');disc(.6,.06,.07,-0.06,g=>{g.fillStyle='#8a4630';g.fillRect(0,0,512,512);g.strokeStyle='#c98a3c';g.lineWidth=9;g.beginPath();g.arc(256,256,238,0,7);g.stroke();},'#6a3424');}
  if(c.sp=='nuke'){for(let i=0;i<14;i++){const a=i/14*6.283+.1,x=.66*Math.cos(a),z=.66*Math.sin(a)-.08;if(!free(x,z,.26)||ed(c,c.x+x,c.z+z)<.05)continue;pt('post',G2.tube,M2.wall,x,z,at(x,z)-.01,[.014,.13,.014],i%2?'#f2c21a':'#1c1c1e');lamp(x,z,at(x,z)+.14,.018,i%2?[4,.5,.2]:[3,2.2,.4]);}
   for(let i=0;i<7;i++){const a=2.6+i*.62,q=.78;const x=q*Math.cos(a),z=q*Math.sin(a);if(ed(c,c.x+x,c.z+z)<.07||z>.2)continue;pt('dead',cone,M2.wall,x,z,at(x,z),[.02,.24,.02],'#33291f');}}
  if(c.sp=='mars'){const y=.125,z0=-0.02;const P=(g,x,z,rot=0)=>{const m=new T.Mesh(g,M2.br);m.applyMatrix4(mat(c.x+x,c.z+z,y,rot));m.castShadow=m.receiveShadow=true;root.add(m);};const to=new T.TorusGeometry(.235,.065,12,48);to.rotateX(Math.PI/2);to.translate(0,.05,0);P(to,-0.09,z0);
   const bar=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),g=new T.BoxGeometry(l+.09,.12,.1);g.translate(0,.06,0);P(g,(x0+x1)/2,(z0+z1)/2,Math.atan2(z1-z0,x1-x0));};bar(.09,-0.2,.34,-0.45);bar(.13,-0.45,.34,-0.45);bar(.34,-0.45,.34,-0.24);
   for(let i=0;i<12;i++){const a=i/12*6.283+.26,x=.68*Math.cos(a),z=.68*Math.sin(a)-.06;if(!free(x,z,.27))continue;pt('ob',box,M2.wall,x,z,.07,[.05,.2,.05],'#e7dcc8',a);lamp(x,z,.28,.02,[3.4,1.7,.6]);}}
  seed=sv;}
 const std0=std({roughness:.9}),stdF=std({flatShading:true}),new0=new T.DodecahedronGeometry(1,0);
 const spots=(c,k,min,edge,avoid)=>{const a=[];for(let t=0;t<k*40&&a.length<k;t++){const x=c.x+(rnd()*2-1)*AP,z=c.z+(rnd()*2-1);if(ed(c,x,z)<edge)continue;if(a.some(q=>Math.hypot(q[0]-x,q[1]-z)<min))continue;a.push([x,z]);}return a};
 for(const c of cells){const tp=TOP.get(c);
  props2(c,tp);
  const th=(x,z)=>Math.max(tp(x,z),tp(x-.2,z),tp(x+.2,z),tp(x,z-.2),.05);
  if(c.bonus.length)bonus(c,()=>{let m=-9;for(let i=-6;i<=6;i++)for(let j=-3;j<=3;j++)m=Math.max(m,tp(c.x+i*.1,c.z+j*.1));return m});if(c.owner)token(c,th);}
 // ---------- surroundings
 let clouds;
 function polar(fn,mt,r1,nr,na,opt={}){if(o.cache.has(opt.key))return add(cached(opt.key),mt,opt.cast??true);const p=[],I=[];const r0=opt.r0||.01;for(let i=0;i<=nr;i++)for(let j=0;j<=na;j++){const r=r0+(r1-r0)*Math.pow(i/nr,opt.pw||1),a=j/na*2*Math.PI;p.push(r*Math.cos(a),r*Math.sin(a));}
  for(let i=0;i<nr;i++)for(let j=0;j<na;j++){const a=i*(na+1)+j,b=a+na+1;I.push(a,a+1,b,b,a+1,b+1);}return add(cached(opt.key,()=>surf(p,I,fn,opt)),mt,opt.cast??true)}
 if(o.sheet){for(const c of cells){const fn=topFn(c);add(skirt(c,1,fn,-0.34,(x,z,h,ht)=>{const d=ht-h,b=vn((h+.05*fbm(x*3,z*3,3))*16,2);const q=MOONS.has(c.sp)?mix(L('#4c4d52'),L('#8d8d90'),b):mix(L('#6e3a22'),L('#b87246'),b);return [...(d<.05?fn(x,z).slice(1,4).map(v=>v*.8):q),0]},16,16),surfMat);}}
 if(!o.sheet){const Rm=RAD*.76,SEA=-0.045-.35*(1-t);polar((x,z)=>{const c=nearest(x,z);if(c){let e2=9;for(let k=0;k<6;k++)if(!c.nb[k])e2=Math.min(e2,AP-((x-c.x)*D[k][0]+(z-c.z)*D[k][1]));if(e2>.12)return [-0.7,.1,.05,.03];const f=topFn(c)(x,z);return [f[0]-.5*ss(.0,.06,e2),f[1],f[2],f[3]]}
     const od=outDist(x,z),G=ground(x,z);let h=(G[0]-.5)*.34+(G[1]-.5)*.07+.05;const w=ss(.1,1.6,od);let col=G[3];
     if(t<1){h+=(1-t)*(crater(x+100,z+40,1.1,.35)*.5+crater(x+10,z+4,3.4,.5)*.3*w+w*(G[2]-.5)*.16);}
     if(t>0){const cont=.04+fbm(x*.33+8,z*.33+2,5)-.5-.05*Math.max(z,-9)*.35;h+=t*w*(cont*1.1-.02);const n=t*ss(-13,-24,z+3*(fbm(x*.3,z*.3,3)-.5));col=mix(col,L('#e9f1f5'),n);if(h<SEA+.065)col=mix(L('#c9b98a'),col,ss(SEA+.005,SEA+.095,h));}
     {const v=fbm(x*.11+31,z*.16+7,4),v2=fbm(x*.035+3,z*.06+5,3),k=1+w*((v-.5)*1.1+(v2-.5)*.9);col=mix(col,LC('#a5552f','#5f7a3c'),w*.35).map(q=>q*k);}
     return [h,...col,1,ss(-0.2,1.6,od)]},surfMat,Rm,o.quality.terrainRings,o.quality.terrainSegments,{e:.02,pw:1.7,key:'terrain|'+t+'|'+cells.filter(c=>c.nb.includes(null)).map(cellKey).join(';')});
   if(t>.02)polar((x,z)=>{const od=outDist(x,z);const s=fbm(x*.7,z*.7,4);return [(od<-0.05?-0.5:SEA)+(fbm(x*4,z*6,3)-.5)*.02,...mix(L('#1c6f94'),L('#0b3d6c'),ss(.3,.7,s)),1,ss(-0.2,1.6,od)]},waterMat,Rm,Math.round(o.quality.terrainRings*.68),Math.round(o.quality.terrainSegments*.82),{cast:false,r0:4,pw:1.7,key:'sea|'+t});
   // No depth test: the hills would cut hard edges into the soft clouds. Drawn before the glass and the smoke.
   const cl=new T.MeshStandardMaterial({vertexColors:true,transparent:true,roughness:1,depthWrite:false,depthTest:false});
   if(t>.02){clouds=polar((x,z)=>[.22,1,1,1,.86*ss(.3,2.2,outDist(x,z))],perPixel(cl,'clouds',CLOUDS,t),Rm,110,220,{rgba:true,cast:false,pw:1.5,key:'clouds'});clouds.renderOrder=-1;clouds.layers.set(CLOUD_LAYER);}
   // engraved grid
      const strips={};
   const strip=(c,k,w,col,op,inset)=>{if(!inset){w*=1.6;op=.62;}const a0=(k*60-30)*Math.PI/180,a1=a0+Math.PI/3,P=[],I=[],q=1-inset;for(let s=0;s<=16;s++){const t=s/16,x=(Math.cos(a0)*(1-t)+Math.cos(a1)*t),z=(Math.sin(a0)*(1-t)+Math.sin(a1)*t);for(const v of [q-w,q]){const X=c.x+x*v,Z=c.z+z*v;P.push(...frame(X,Z,Math.max(TOP.get(c)(X,Z),-0.04)+.03).p);}if(s<16){const b=s*2;I.push(b,b+1,b+2,b+1,b+3,b+2);}}
     const key=col+'|'+op,S=strips[key]??={col,op,P:[],I:[]},b0=S.P.length/3;S.P.push(...P);S.I.push(...I.map(v=>v+b0));};
   for(const c of cells)for(let k=0;k<6;k++){strip(c,k,.022,'#'+TC('#ffe0c8','#fffbe8').getHexString(),.42,0);if(c.oc)strip(c,k,.05,'#58c4f5',.95,.07);if(c.vol)strip(c,k,.05,'#ff9430',.95,.07);if(c.noc)strip(c,k,.05,'#ffffff',.95,.07);}
   for(const S of Object.values(strips)){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(S.P,3));g.setIndex(S.I);root.add(new T.Mesh(g,new T.MeshBasicMaterial({color:S.col,transparent:true,opacity:S.op,side:T.DoubleSide,depthWrite:false})));}}
 flush();
 // ---------- env + lights
 let envTarget;
 {const es=new T.Scene();const m=new T.ShaderMaterial({side:T.BackSide,uniforms:{a:{value:TC('#e0a98a','#a9cfe8')},b:{value:TC('#3a1d18','#3a4a52')}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 a,b;varying vec3 v;void main(){vec3 n=normalize(v);float t=smoothstep(-.2,.9,n.y);vec3 c=mix(b,a,t);c+=vec3(3.)*smoothstep(.93,.99,dot(n,normalize(vec3(-.5,.8,-.6))));gl_FragColor=vec4(c,1.);}'});
  es.add(new T.Mesh(new T.SphereGeometry(10,32,16),m));const pm=new T.PMREMGenerator(rend);envTarget=pm.fromScene(es,.03);sc.environment=envTarget.texture;sc.environmentIntensity=.12;pm.dispose();}
 const LD={d:[-0.62,.82,-0.2],i:3.4,c:'#fff2e0',s:.04,sky:1.35};
 const mk=(c,i)=>{const l=new T.DirectionalLight(c,i);l.castShadow=true;l.layers.enable(CLOUD_LAYER);l.shadow.mapSize.set(o.quality.shadowMap,o.quality.shadowMap);const q=l.shadow.camera;q.left=q.bottom=-SHADOW_EXTENT;q.right=q.top=SHADOW_EXTENT;q.near=1;q.far=60;l.shadow.bias=-6e-4;l.shadow.normalBias=.025;sc.add(l);sc.add(l.target);l.target.position.set(0,-2,0);return l};
 const sun=mk(LD.c,LD.i),sky=mk(TC('#ffd9c4','#cfe4ff'),LD.sky);
 return {scene:sc,envTarget,root,clouds,sun,sky,sunDir:new T.Vector3(...LD.d).normalize(),sunSpread:LD.s,cells,frame,topAt:(c,x,z)=>TOP.get(c)(x,z),nearest}}

export { PLANET_RADIUS, SHADOW_EXTENT, CLOUD_LAYER, buildScene };
