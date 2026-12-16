// Basalt sill, two staggered runs around each back lantern. X is the span
// coordinate; caps leave the sightline to the falls clear over the drain.
import {V,mul} from './math.js';
import {STONE,IRON,cap,edges} from './mesh.js';
const basalt=[.103,.132,.135], grey=[.177,.201,.198], patina=[.118,.132,.089];
const east=[
 [6.61,7.31,.565,.382],[7.32,7.88,.426,.251],
 [8.66,9.57,.377,.333],[9.58,10.33,.467,.293],[10.34,11.36,.594,.414]
];
const west=[
 [6.95,7.86,.565,.338],[7.87,8.56,.471,.368],[8.57,9.18,.367,.261],
 [10.08,10.78,.452,.356],[10.79,12.02,.588,.442]
];
export function courtSill(g,s){
 const z=-4.372;
 const seats=s>0?east:west;
 for(let i=0;i<seats.length;i++){
  let [a,b,top,bite]=seats[i];
  // A cut stone is a stack of closed eight-sided contours. Rounded corners
  // are different at either end. The broken right arris carries into the cap.
  const x=(a+b)*s/2,half=(b-a)/2,drop=(i===1||i===3)?.023:.011;
  const row=(h,trim,r)=>{
   const w=half-trim;
   const cut=.049+.017*i,heel=bite*.12;
   return [[-w+cut,r],[w-heel,r],[w,r-heel],[w,-r+cut],[w-cut,-r],[-w+heel,-r],[-w,-r+heel],[-w,r-cut]].map(([u,v],j)=>
     V(x+u,h-(j===1||j===2?drop:0),z+v));
  };
  const courses=[
   [-.062,.024,.194,.54], [.244,.024,.194,.7],
   [top-.105,.025,.193,.74],[top-.085,.042,.176,.57],[top-.075,.034,.166,.46],
   [top-.056,.009,.21,.8],[top-.027,.009,.21,.97],[top,.031,.183,1]
  ];
  // The shortest course still has positive thickness above the base.
  const rings=courses.map(([y,t,r])=>row(y,t,r));
  cap(g,rings[0],basalt,STONE,false,.56,1.27);
  for(let k=1;k<rings.length;k++)edges(g,rings[k-1],rings[k],
   mul(k<5?basalt:grey,.91+.053*(i%3)),STONE,courses[k][3],1.27);
  cap(g,rings.at(-1),grey,STONE,true,.96,1.27);
  // Patinated lozenges set into the four end stones.
  if(i===0||i===4){
   const u=x+half*(s*(i===0?-.18:.23)),f=z+.197,y=top-.17;
   const lozenge=(d,depth)=>[[0,d],[d*1.78,0],[0,-d],[-d*1.78,0]].map(([dx,dy])=>V(u+dx,y+dy,f+depth));
   const A=lozenge(.05,-.016),B=lozenge(.035,.002);
   edges(g,B,A,patina,IRON,.81,2.1);
   cap(g,B,patina,IRON,false,.84,2.1);
   cap(g,A,patina,IRON,true,.68,2.1);
  }
 }
}
