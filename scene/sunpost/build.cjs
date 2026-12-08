// Bake joint-local signed-distance surfaces with the Ink Studio checkout used by Greenway.
const fs = require("node:fs"), path = require("node:path");
const ink = require(path.resolve(process.argv[2])).load();
const out = path.resolve(__dirname, "../../output/sunpost");
const parts = {};
const pigments = ["f7e5c7","ef8856","e39a5c","364153","5e807e","955e56","e5c19b","aa7460","6c5152"];
function part(name, color, depth, coords, res=.012) {
  const vertices=coords.trim().split(/\s+/).map(pair=>pair.split(",").map(Number));
  const loop=[];
  for(let i=0;i<vertices.length;i++){
    const at=n=>vertices[(i+n+vertices.length)%vertices.length];
    const [a,b,c,d]=[-1,0,1,2].map(at);
    for(let k=0;k<5;k++){
      const t=k/5;
      loop.push(b.map((v,j)=>.5*(2*v+(-a[j]+c[j])*t+(2*a[j]-5*v+4*c[j]-d[j])*t*t+
        (-a[j]+3*v-3*c[j]+d[j])*t*t*t)));
    }
  }
  const builder=ink.makeBuilder(63,pigments.map(s=>parseInt(s,16))), sculpt=ink.KIT.sculpt(ink.makeSculpt(builder));
  const shape=sculpt.puff([loop],[0,0,0],depth*2,{r:[color]}, {res});
  sculpt.bake();const {count,data}=builder.finish({});
  if(!count)throw Error("Empty part "+name);
  const buf=Buffer.alloc(count*9),e=.00045;
  for(let i=0;i<count;i++){
    const [x,y,z]=data.subarray(i*16,i*16+3);
    for(const [j,v] of [x,y,z].entries())buf.writeInt16LE(Math.round(v*16000),i*9+2*j);
    const n=[shape.sd(x+e,y,z)-shape.sd(x-e,y,z),shape.sd(x,y+e,z)-shape.sd(x,y-e,z),shape.sd(x,y,z+e)-shape.sd(x,y,z-e)];
    const len=Math.hypot(...n)||1;
    n.forEach((v,j)=>buf.writeInt8(Math.round(127*v/len),i*9+6+j));
  }
  parts[name]={color:"#"+pigments[color],res,count,bytes:buf.toString("base64")};
}
part("mask",0,.144,"-.206,.082 -.173,.185 -.085,.235 .023,.241 .113,.210 .162,.150 .169,.083 .219,.045 .284,.020 .298,-.012 .268,-.049 .228,-.065 .194,-.097 .138,-.142 .041,-.160 -.045,-.143 -.116,-.114 -.215,-.132 -.192,-.083 -.250,-.087 -.217,-.033 -.244,-.018 -.207,.020",.008);
part("ear",0,.050,"-.049,-.018 -.084,.099 -.100,.277 -.088,.443 -.047,.579 .008,.663 .038,.642 .077,.495 .090,.335 .078,.194 .041,.029 .020,-.025",.009);
part("neck",0,.09,"-.081,-.068 -.09,.081 -.052,.103 .066,.099 .083,.058 .075,-.077");
part("jacket",1,.141,"-.172,.487 -.097,.548 .061,.544 .159,.485 .166,.365 .126,.211 .152,.083 .175,-.032 .104,-.103 -.077,-.116 -.204,-.092 -.225,-.056 -.179,.134 -.160,.263 -.205,.387");
part("collar",4,.154,"-.220,.054 -.137,.097 -.008,.089 .123,.071 .171,.018 .116,-.038 .077,-.145 .040,-.169 .008,-.096 -.117,-.022 -.210,-.007");
part("scarf",4,.020,"-.004,.035 -.155,.060 -.283,.045 -.446,.086 -.509,.061 -.434,.031 -.475,.001 -.355,-.019 -.181,-.036 -.019,-.014");
part("tail",0,.104,"-.160,.033 -.141,.085 -.092,.127 -.094,.151 -.035,.138 .021,.151 .046,.112 .102,.095 .123,.026 .104,-.06 .045,-.097 -.036,-.103 -.107,-.069");
part("thigh",6,.096,"-.065,.028 .065,.024 .103,-.067 .113,-.181 .088,-.283 .078,-.397 .066,-.438 -.051,-.443 -.089,-.395 -.081,-.296 -.117,-.209 -.115,-.098");
part("shin",3,.071,"-.056,.038 .066,.029 .079,-.039 .060,-.128 .054,-.235 .044,-.337 .032,-.387 -.046,-.388 -.058,-.296 -.080,-.198 -.084,-.099");
part("hock",7,.065,"-.041,.019 .044,.027 .062,-.061 .061,-.13 .043,-.193 -.042,-.189 -.063,-.115 -.057,-.039");
part("foot",8,.072,"-.055,.080 -.016,.109 .050,.089 .095,.046 .185,.027 .221,-.012 .208,-.040 .105,-.047 -.012,-.045 -.071,-.031 -.071,.016");
part("sleeve",1,.09,"-.061,.036 .062,.037 .095,-.031 .090,-.128 .065,-.250 .054,-.289 -.060,-.288 -.085,-.195 -.092,-.089");
part("cuff",4,.067,"-.047,.028 .050,.018 .065,-.035 .050,-.120 .044,-.225 -.040,-.226 -.063,-.144 -.065,-.055");
part("paw",0,.052,"-.043,.047 .041,.046 .059,.012 .070,-.03 .061,-.072 .038,-.083 .010,-.107 -.023,-.104 -.055,-.078 -.062,-.008");
part("satchel",7,.052,"-.145,.081 -.103,.117 .101,.109 .140,.080 .137,-.085 .096,-.121 -.097,-.123 -.146,-.092",.009);
part("flap",2,.019,"-.141,.066 -.089,.084 .093,.079 .139,.053 .125,-.031 .022,-.076 -.085,-.053 -.140,-.022",.008);
part("strap",8,.017,"-.023,.243 .012,.251 .027,.238 .026,-.232 .009,-.251 -.024,-.236",.008);
fs.mkdirSync(out,{recursive:true});
const read=name=>fs.readFileSync(path.join(__dirname,name),"utf8");
let html=read("page.html").replace("/* BAKED */",()=>JSON.stringify(parts));
for(const name of ["actor","vista","sound","game"])html=html.replace("/* "+name+" */",()=>read(name+".js"));
fs.writeFileSync(path.join(out,"sunpost.html"),html);
console.log(Object.keys(parts).length,"parts,",Object.values(parts).reduce((n,p)=>n+p.count,0),"Ink samples");
