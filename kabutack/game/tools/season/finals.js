export default {
  1:async a=>{
    for(const t of [1.50,3.36,5.00]){await a.at(t);await a.tap(738,460)}
  },
  52:async a=>{
    for(let k=0;k<7;k++){
      const y=155+[0,2,1,2,0,2,1][k]*146;
      await a.tap(103+k*112,y);
      await a.wait(340);
      await a.tap(150+k*112,y);
      await a.wait(430);
    }
  }
}
