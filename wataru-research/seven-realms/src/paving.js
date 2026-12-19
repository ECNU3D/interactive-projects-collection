// Hand-drawn linework for each town seal. Coordinates are in a 24 × 24 tile.
const seals=[
 [
 'M3 2H21M12 2V5C6 7 19 9 12 11S17 15 12 17V20M8 18Q12 25 16 18',
 'M12 2A10 10 0 1 1 11.99 2M5 5Q13 12 5 19M19 5Q11 12 19 19M6 10L10 9M6 14L10 15M14 9L18 10M14 15L18 14',
 'M4 21V10A8 8 0 0 1 20 10V21L16 18L12 21L8 18ZM9 10V12M15 10V12',
 'M3 7L9 3Q12 9 15 3L21 7L19 11L16 10L20 21H4L8 10L5 11ZM8 14H16M12 14L9 18M12 14L15 18',
 'M3 22V4Q8 1 12 4T21 4V15Q16 18 12 15T3 15M9 3V14M15 5V16M3 9C11 4 13 14 21 10',
 'M7 21H17M5 18H19L22 9L16 12L12 5L8 12L2 9ZM12 13V15M12 2V3'
 ],[
 'M12 22V12M6 17Q-1 14 5 8Q4 3 10 4Q15 0 17 6Q25 8 20 14Q18 17 16 17M8 10L12 14L17 9M4 22H20',
 'M9 3H15V6H9ZM10 6V9Q2 12 6 19Q12 24 18 19Q22 12 14 9V6M7 14H17M12 15V18M10 16.5H14',
 'M2 14Q12 12 22 14Q20 22 12 21T2 14M7 10C10 6 4 7 7 3M12 10C15 6 9 7 12 3M17 10C20 6 14 7 17 3',
 'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',
 'M12 8C1 1 0 20 9 21L12 20L15 21C24 20 23 1 12 8L10 3M12 7Q14 1 19 3Q18 7 12 7',
 'M12 2Q14 9 17 10L18 7Q25 17 15 21Q17 17 12 13Q8 17 9 21Q-1 17 5 9L7 12Q11 10 12 2Z'
 ],[
 'M12 6A6 6 0 1 1 11.99 6M12 1V3M12 21V23M1 12H3M21 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
 'M8 21A6 6 0 1 1 8.01 21M7 13V13.3M10 14V14.3M8 16V16.3M15 20H20Q23 16 19 10L20 5A3 3 0 0 0 14 5L15 10M15 7H19',
 'M3 12A9 9 0 1 1 3 12.01M4 12H20M8 7V17M16 7V17M12 4V8M12 16V20',
 'M3 20H21M6 20V10M18 20V10M10 20V10M14 20V10M2 9H22L12 3ZM12 6V6.2',
 'M5 18V6Q5 3 12 3T19 6V18ZM5 11H19M12 4V11M8 14H9M15 14H16M8 18L4 22M16 18L20 22',
 'M2 19Q8 14 14 17T22 19M5 21H19M12 16Q10 11 14 8M14 8Q11 2 5 7Q9 6 14 8Q18 2 21 7Q18 6 14 8Q19 8 19 13M6 12Q8 8 14 8'
 ],[
 'M3 5L7 3L10 8L7 11Q8 15 13 17L16 14L21 17L19 21Q7 22 3 5ZM14 4Q20 4 20 11M14 8Q16 8 16 11',
 'M4 11V21H20V11M2 9L5 3H19L22 9Q19 13 15 9Q12 13 9 9Q5 13 2 9ZM10 21V14H15V21M9 4V9M15 4V9',
 'M18 16Q7 16 9 4A9 9 0 1 0 18 16ZM18 3V10M14 6.5H22',
 'M2 7H8L10 4H15L17 7H22V20H2ZM12 9A4.5 4.5 0 1 1 11.99 9M18 10H19',
 'M12 1V23M2 6L22 18M2 18L22 6M9 3L12 6L15 3M9 21L12 18L15 21M3 10L6 8L5 5M19 19L18 16L21 14M3 14L6 16L5 19M19 5L18 8L21 10',
 'M4 8H20V21H4ZM2 8V12H22V8ZM12 8C2 8 7 -2 12 8C17 -2 22 8 12 8V21'
 ],[
 'M6 10Q9 9 8 5T14 4L21 7V10H14L15 13L10 18H6L3 21L4 14L6 10ZM13 7V7.2M11 13L19 15L20 19M8 18V21',
 'M12 2Q21 13 18 18A7 7 0 0 1 6 18Q3 13 12 2ZM9 14Q8 17 12 18',
 'M3 5H21V18H3ZM7 21H17M12 18V21M8 9L6 12L8 14M16 9L18 12L16 14M13 9L11 14',
 'M2 13Q7 8 11 8L9 4L16 8L21 5V19L16 16Q7 19 2 13ZM7 12H7.2M3 14H9M12 11V14',
 'M2 20V10L9 6V11L15 7V13H18V4H21V20ZM5 15H7M11 15H13M18 1H21',
 'M3 21H21M6 21L8 9H16L18 21M6 9V3H9V6H11V3H13V6H15V3H18V9ZM12 12V14M11 21V17H13V21'
 ],[
 'M6 20L3 11Q2 5 8 5Q12 0 16 5Q22 5 21 11L18 20ZM8 7L11 18M12 5V18M16 7L13 18',
 'M2 12Q7 6 12 12T22 12M2 18Q7 12 12 18T22 18M2 6Q7 0 12 6T22 6',
 'M3 13Q6 6 15 12L18 11L17 7L22 9L21 14Q12 26 3 16ZM7 14V14.2M10 8Q11 4 7 4M12 8Q12 4 15 4',
 'M12 1L14 10L23 12L14 14L12 23L10 14L1 12L10 10ZM4 4L6 6M18 18L20 20',
 'M3 21H21M5 21V12H19V21M3 12Q12 9 12 3Q12 9 21 12ZM10 21V17A2 2 0 0 1 14 17V21',
 'M3 18H21L17 12H13V9H16V4H8V14H3ZM4 21H20M3 9H5M2 13H5M11 6H13'
 ],[
 'M3 21H21M5 21V14H19V21M3 14L8 10H16L21 14M8 10V7M16 10V7M5 7L12 2L19 7ZM10 21V17H14V21',
 'M4 3L20 19M20 3L4 19M3 14L10 21M21 14L14 21M4 3L9 4L20 15M20 3L15 4L4 15',
 'M3 5H21L18 9L21 14H3L6 9ZM7 14V21M17 14V21M11 7V12M8 9H15',
 'M3 9L7 4H17L21 9L12 21ZM3 9H21M12 21L8 9L12 4L16 9Z',
 'M4 3H20M4 21H20M6 3C6 12 10 9 12 12C14 9 18 12 18 3M6 21C6 12 10 15 12 12C14 15 18 12 18 21M9 7H15M9 19L12 16L15 19',
 'M12 3Q22 1 21 11Q19 21 6 21Q14 15 9 13Q1 6 12 3ZM13 6A2 2 0 1 1 12.99 6'
 ]
]

const colors=[
 ['ad4734','296a67','493566','ba4970','384957','ad4d2a'],
 ['247357','a23e60','206877','4c438c','a14432','862d43'],
 ['a73d25','2e5479','69443d','2c655f','713746','46736a'],
 ['6a526f','2c7396','8f4a6f','374e83','3979a7','be5a64'],
 ['874236','136d82','325786','364964','974830','594575'],
 ['a34a67','226979','316192','4f4887','147978','32516e'],
 ['442c66','843447','293558','9c493b','535185','155954']
]
export function paving(ctx,s,L){
 const j=s.i,tint='#'+colors[L-1][j],gold=L===4?'#ddfbff':'#f5ce79',paper='#fff5ca'
 ctx.save();ctx.translate(s.x,s.z)
 function path(r,sides=64){
   ctx.beginPath()
   for(let i=0;i<=sides;i++){
      const a=2*Math.PI*(i+.5)/sides
      ctx.lineTo(Math.sin(a)*r,Math.cos(a)*r)
   }
   ctx.closePath()
 }
 function band(r,w,col,sides){
   path(r,sides);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()
 }
 ctx.lineJoin='round'
 band(9.52,.77,tint);band(9.86,.1,gold);band(9.14,.12,paper)
 const sides=[8,10,12,6,8,16][j]
 const n=[12,18,16,12,24,16,20][L-1]
 if(s.theme==='baseball'||s.theme==='sumo'){
   path(8.86);ctx.fillStyle='#67965a';ctx.fill()
   if(s.theme==='baseball'){
      path(8.46,4);ctx.fillStyle='#cf9261';ctx.fill();band(8.46,.15,paper,4)
   }else band(7,.45,gold)
 }
 if(s.theme==='racing'){
   for(let j=0;j<2;j++)for(let i=0;i<72;i++){
      ctx.fillStyle=(i+j)%2?'#35394c':'#fbecc9';ctx.fillRect(-.372,7.69+.7*j,.774,.72)
      ctx.rotate(Math.PI/36)
   }
 }
 ctx.save()
 for(let i=0;i<n;i++){
    ctx.rotate(Math.PI*2/n)
    const rr=Math.PI/n
    ctx.fillStyle=i%2?'#fffbea26':tint+'14'
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,9,Math.PI/2-rr,Math.PI/2+rr);ctx.fill()
    ctx.strokeStyle=tint+'36';ctx.lineWidth=.05;ctx.beginPath();ctx.moveTo(0,3.5);ctx.lineTo(0,9);ctx.stroke()
    if(s.theme==='racing')continue
    ctx.fillStyle=i%2?tint+'aa':tint;ctx.beginPath()
    if(L===2||L===6){
       ctx.ellipse(0,8.27,.38,.71,i%2?.47:-.47,0,2*Math.PI)
    }else if(L===5){
       ctx.fillRect(-.43,7.93,.86,1.35)
    }else {
       ctx.moveTo(-.52,8.52);ctx.lineTo(0,7.32);ctx.lineTo(.52,8.52);ctx.lineTo(0,9.14)
    }
    ctx.closePath();ctx.fill()
 }
 ctx.restore()
 for(let r of [5.27,7.14])band(r,.088,tint+'72',L===5?8:64)
 for(let i=0;i<sides;i++){
   ctx.rotate(Math.PI*2/sides)
   ctx.beginPath();ctx.moveTo(-.45,3.63);ctx.lineTo(0,i%2?4.6:5.12);ctx.lineTo(.45,3.63)
   ctx.fillStyle=tint;ctx.fill()
 }
 path(3.8,sides);ctx.fillStyle=tint;ctx.fill();band(3.81,.108,gold,sides)
 band(3.21,.077,gold);band(3.36,.05,paper)
 ctx.scale(.228,.228);ctx.translate(-12,-12)
 ctx.lineWidth=1.5;ctx.strokeStyle=paper;ctx.lineCap='round'
 ctx.stroke(new Path2D(seals[L-1][j]));ctx.restore()
}
