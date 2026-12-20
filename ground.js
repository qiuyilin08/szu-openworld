// The two height channels allow a bridge and a walking surface underneath.
export function terrain(field){
 function index(x,z){
  if(x< -320||x>=480||z< -400||z>=400)return -8;
  return (Math.floor((z+400)*2)*1600+Math.floor((x+320)*2))*4;
 }
 function floor(x,z){return (field[index(x,z)+1]||0)*.05+.025}
 function surface(x,z,h){
  const k=index(x,z),e=field[k+2]*.05,base=floor(x,z);
  if(!field[k]&&!(e&&h>1.5))return null;
  if(e>0&&Math.abs(e-h)<.63&&e>base-.07){
   if(e>4&&field[k+3])return null;
   return e+.025;
  }
  if(h>1.6&&h-base>1.35)return null;
  if(!field[k]||base-h>.48)return null;
  return base;
 }
 return {floor,surface};
}

