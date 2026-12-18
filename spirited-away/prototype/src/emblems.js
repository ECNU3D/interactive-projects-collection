// Pocket-sized ink drawings. Each icon is self-contained, including its washes.
// No shared SVG ids — multiple copies can appear in the journal and the HUD.
const ink='#55392c',brown='#905435',bronze='#be7634',gold='#f2b949',honey='#ffdf84'
const red='#cc4933',crimson='#8f3229',poppy='#f47a48',blush='#ffa987'
const sea='#438881',pine='#21585a',mint='#95c9a3',aqua='#9ed7d6',sky='#61b5ca'
const violet='#8462a0',plum='#523555',lilac='#bf9ecb',paper='#fff4d5',white='#fffdf0'
const p=(d,c,s=ink,w=2.1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const fill=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
const line=(d,s=ink,w=1.6)=>p(d,'none',s,w)
const dot=(x,y,r,c,s='none',w=1.7)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const group=(t,a)=>'<g transform="'+t+'">'+a+'</g>'
const turn=(a,x,y,b)=>group('rotate('+a+' '+x+' '+y+')',b)
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const shift=(x,y,b,s=1)=>group('translate('+x+' '+y+') scale('+s+')',b)
const gleam=(x,y,s=1)=>shift(x,y,fill('M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9',bronze)+fill('M0-6L1 0 0 6-1 0Z',gold),s)
const flower=(x,y,s,c=paper)=>shift(x,y,times(5,i=>turn(i*72,0,0,dot(0,-4,3.1,c)))+dot(0,0,2,gold),s)
const thread=d=>line(d,crimson,5.5)+line(d,poppy,2.7)
const candy=(x,y,s,c)=>shift(x,y,p('M0-10L4-6 8-6 8-2 10 2 6 4 5 9 1 8-3 10-6 6-10 4-8 0-10-5-4-6Z',c,ink,1.6)+fill('M-6-3L0-6 3-2-2-3-5 2Z',paper),s)
const art={
 bell:turn(-12,50,50,
  p('M40 38V29C40 15 59 16 60 28V38L54 36V28Q50 21 46 28V37Z',gold)+
  p('M47 23C38-2 14 6 18 17Q19 26 47 23ZM40 20C32 13 23 12 24 17Q24 21 40 20Z',red,crimson)+
  p('M49 23C65-2 81 7 79 16Q78 25 49 23ZM55 20C64 14 72 10 73 15Q72 19 55 20Z',red,crimson)+
  thread('M48 22C35 31 24 24 17 38M49 22Q72 21 83 38')+
  p('M43 18Q49 14 54 19L52 27Q47 29 42 23Z',poppy,crimson)+
  p('M22 61C21 46 31 31 49 31C67 30 78 44 79 59C81 75 71 89 54 90C34 93 22 79 22 61Z',gold)+
  fill('M24 57Q26 35 46 33Q32 40 33 55L33 69Q32 78 45 87Q23 82 24 57Z',honey)+
  fill('M71 42Q76 56 67 69T35 85Q50 92 64 85Q85 74 75 50Z',bronze)+
  p('M21 56Q52 62 79 54Q85 55 80 62Q54 70 21 63Q16 59 21 56Z',honey)+
  line('M22 61Q54 68 80 59',bronze,2)+
  line('M32 69Q38 74 48 78Q58 74 68 68M48 78L48 89',ink,3.3)+dot(33,70,4,ink)+dot(67,69,4,ink)+
  line('M32 48Q35 41 42 40',white,3.7)+dot(29,52,1.8,white)+flower(56,46,.91,red)+
  line('M69 78L71 75M63 82L67 79',brown))+gleam(84,26,.83),
 clover:line('M49 46Q53 76 76 92',pine,4.5)+line('M49 46Q53 76 76 92',mint,1.8)+
  turn(-14,49,44,times(4,i=>turn(i*90,49,44,
   p('M49 45C44 38 23 32 24 19C24 7 41 4 49 17C58 4 74 11 72 23C70 34 55 39 49 45Z',[sea,'#7daa69',sea,'#8abb72'][i],pine)+
   fill('M49 40C44 34 27 29 27 19C27 12 41 9 48 19Z',i%2?'#b8cf76':mint)+
   fill('M48 37L34 25 45 30 49 27 55 30 67 25 50 39Z',i%2?mint:'#75b898')+
   line('M49 43L49 20M49 32L37 22M49 28L56 22',pine,1.4)+
   line('M30 17L34 14M59 15L63 16',paper,2.5))))+
  dot(49,44,4.1,honey,pine)+gleam(86,78)+gleam(16,8,.65),
 shell:turn(-10,50,50,
  p('M43 64L14 49C5 42 8 28 18 27Q17 16 29 16Q36 6 48 13Q57 7 66 16Q79 14 81 28C90 30 94 42 85 48L60 66Z',blush)+
  fill('M46 61L16 31Q20 41 39 58ZM48 58L26 19Q24 27 48 58ZM49 58L43 13Q40 19 49 58ZM53 57L61 15Q67 19 53 57ZM55 58L79 30Q78 39 55 58Z',paper)+
  line('M18 27L44 57M29 16L47 55M49 13L50 46M66 16L54 53M81 28L58 57',bronze)+
  p('M12 58Q47 43 87 56Q92 62 86 67Q88 77 77 77Q74 86 63 84Q51 95 38 85Q28 87 24 79Q13 79 13 70Q6 67 12 58Z','#f6b9a2')+
  fill('M12 60Q47 42 86 59Q74 74 50 74Q23 74 12 60Z','#b04e44')+
  line('M15 61Q45 49 82 59',crimson,2.1)+
  dot(48,54,17,white,ink,2)+
  fill('M33 53Q36 65 47 65Q58 65 64 52C65 74 34 76 33 53Z','#e2a8ac')+
  fill('M38 51Q42 40 57 43Q43 33 38 51Z','#bed8cf')+dot(42,47,3,white)+
  line('M14 66Q48 87 86 64',paper,3.4)+line('M24 79L21 73M38 85L35 78M63 84L65 78M77 77L79 72',red))+
  gleam(76,38)+gleam(27,37,.72),
 fish:line('M47 6V26M46 54Q46 63 55 71',ink,1.9)+
  p('M48 65L67 62Q68 75 83 84L63 94Q51 84 48 65Z',paper)+
  fill('M50 67L64 65Q68 76 77 83L64 90Q55 82 50 67Z',aqua)+flower(63,78,.92,poppy)+
  p('M63 42C74 29 82 27 92 28L85 40Q81 45 75 45Q88 49 88 62Q73 60 62 50Z',poppy)+
  line('M66 46L84 33M71 48L83 56',red,2.5)+
  p('M30 25Q39 12 58 17L53 27Z',red)+
  p('M9 45Q9 25 31 21C54 17 70 30 69 47Q66 63 37 64Q8 64 9 45Z',sky,pine,2.4)+
  fill('M12 43C18 58 49 61 67 42C65 64 15 73 12 43Z',aqua)+
  fill('M35 24Q48 22 61 32Q47 31 34 41Q37 29 35 24Z',aqua)+
  line('M32 28Q44 47 30 55M44 29Q49 32 46 37M52 32Q57 36 54 41M59 36Q64 41 60 46',pine)+
  p('M40 45Q53 37 56 51Q45 52 40 45Z',poppy)+
  dot(21,41,6,paper,ink)+dot(20,41,3.5,ink)+dot(19,40,1.3,white)+
  line('M18 32Q23 27 29 27',white,3.4)+dot(32,26,1.4,white)+
  line('M16 56Q36 64 62 56',white,2.3)+
  dot(48,66,4,gold,ink)+dot(23,74,2,aqua,pine,1)+dot(12,68,3.2,white,sea,1.4),
 lantern:turn(7,50,50,
  line('M39 18Q39 5 49 5T61 18',ink,2.5)+
  p('M43 80L40 94L56 95L55 79Z',red)+line('M46 84L45 93M51 84L51 94',honey,1.4)+
  p('M34 14H66V24H34ZM35 73H65V82H35Z',pine)+
  p('M35 20L64 20C79 26 85 39 82 55Q80 70 64 76H36Q18 70 17 50Q16 28 35 20Z',red)+
  fill('M40 22Q15 46 41 74H55Q71 48 54 22Z',poppy)+
  fill('M27 30Q13 53 29 68L34 70Q23 47 33 27ZM65 23Q83 53 60 74Q97 51 65 23Z',crimson)+
  times(7,i=>shift(0,26+7*i,line('M'+[27,21,19,18,18,21,28][i]+' 0Q50 7 '+[72,78,80,81,81,78,72][i]+' 0',crimson,1.3)))+
  line('M37 18H63M38 79H62',gold,2.1)+
  flower(49,47,2,paper)+flower(68,60,.86,honey)+flower(32,36,.74,honey)+
  line('M26 42L25 48M29 57L31 61M61 27L63 31',blush,2.2)),
 coal:p('M25 42Q19 45 20 34Q28 24 50 24Q74 24 80 36L72 49Z','#322f38')+
  candy(32,28,.95,sky)+candy(47,20,1.16,poppy)+candy(64,27,1.22,gold)+candy(25,37,1.12,gold)+
  candy(43,36,1.23,mint)+candy(58,43,1.17,blush)+candy(69,37,.97,lilac)+
  p('M16 35Q33 44 49 40Q69 47 83 32L77 51L71 55C92 76 72 91 51 89C19 91 10 75 28 55L21 50Z','#383b43')+
  fill('M29 58L39 57Q20 85 51 87Q13 84 29 58ZM24 44L46 48L29 50Z','#646974')+
  fill('M62 61Q87 77 53 87Q68 80 62 61Z','#1d2832')+
  line('M25 53Q47 60 74 52',ink,6)+line('M25 53Q47 60 74 52',gold,3.2)+
  line('M51 55Q34 59 38 67Q43 70 51 55Q71 57 65 64Q61 68 51 55L46 76M51 57L58 73',honey,2.5)+
  dot(51,56,4,red,ink)+gleam(12,23,.75)+gleam(80,13,.98),
 tag:turn(15,50,50,
  thread('M47 40C29 20 41 9 47 7Q54 6 57 14Q65 22 49 38')+
  p('M26 30L36 22H64L74 30V90Q74 93 71 93H29L25 89Z',brown)+
  p('M25 29L35 21H63L72 29V89H25Z',mint)+
  p('M30 31L37 26H61L67 31V84H30Z','#eac081',pine,1.7)+
  fill('M32 48L36 41L40 67L40 82H32ZM54 28L58 28L63 60L61 79Z','#f9dba0')+
  dot(48,33,4,ink)+line('M49 32Q52 29 53 19',red,3.6)+
  line('M36 65Q50 73 61 65Q57 79 49 79Q40 78 36 65Z',pine,2.6)+
  line('M40 61C34 56 46 52 42 48M49 61C43 54 54 49 50 44M57 61C52 56 62 53 59 48',red,3.1)+
  dot(29,33,1.7,paper)+dot(63,31,1.7,paper)+line('M27 84L27 79M69 73L69 83',paper,1.7)),
 key:turn(42,50,50,
  p('M46 37H55L56 85L52 92L45 88L45 81L32 81L32 72H38V67H32V60L45 61Z',gold)+
  fill('M51 46L54 45L54 84L52 88ZM34 78H46V73L34 76Z',bronze)+
  line('M48 45L48 77',paper,2)+
  p('M47 44Q25 43 29 26Q30 19 38 19Q34 6 49 6Q65 5 62 18Q74 20 72 33Q69 45 47 44Z',gold)+
  p('M49 35Q33 39 37 28Q38 24 45 25Q41 14 50 14Q57 14 55 25Q67 22 64 31Q63 38 49 35Z',paper,brown,2)+
  line('M32 31Q31 24 38 23M43 12L49 9',white,2.5)+
  p('M42 43H58V51H42Z',bronze)+line('M44 46H56',honey,2.8))+
  thread('M75 22C66 22 63 7 76 11Q83 12 75 22Q86 16 90 30Q89 36 75 22M75 23Q82 46 69 51')+
  dot(75,22,4,red,ink)+gleam(21,34,.92),
 comb:turn(-19,50,50,
  p('M9 51Q16 20 50 20Q86 22 91 52L86 64Q50 55 14 64Z',crimson)+
  times(12,i=>shift(17+i*6,54+.005*(i*6-33)**2,
   p('M-2-2L2-2L1.7 17Q0 24-1.7 17Z',red,ink,1.25)))+
  p('M10 46Q20 17 50 17Q82 18 90 47L86 57Q47 49 14 57Z',red)+
  fill('M14 49Q24 18 59 20Q27 26 23 52Z',poppy)+
  line('M16 52Q49 45 85 52M21 36Q32 23 49 21',honey,2.4)+
  line('M26 45Q50 43 68 27M55 36L52 30M51 39L72 41',ink,2.2)+
  flower(64,31,1.12,honey)+flower(45,39,.94,paper)+flower(73,41,.67,honey)+
  dot(34,38,2,gold)+dot(57,45,1.5,gold)),
 leaf:turn(17,50,50,
  p('M49 94L49 66L26 82L31 69L9 66L14 59L4 48L25 50L11 23L24 29L25 23L40 40L39 21L44 24L49 5L55 22L60 17L58 41L73 22L75 29L90 21L74 49L96 43L85 58L92 61L69 67L77 80L53 69L54 94Z',red,ink,2.1)+
  fill('M49 61L48 15L53 28L50 61L30 34L18 31L34 54L10 51L21 59L31 61L38 69Z',poppy)+
  fill('M51 61L81 30L62 56L92 46L61 63L69 74Z','#dc752f')+
  line('M50 88L50 25M50 64L24 35M50 64L20 56M51 65L40 71M51 64L76 36M51 64L80 55M53 65L66 72',honey,1.9)+
  line('M33 45L33 39M39 60L32 62M50 41L54 35M63 51L70 48',crimson,1.4)),
 spool:turn(-14,50,50,
  p('M22 70Q14 82 31 85Q50 89 70 84Q84 81 78 70L68 65H34Z',bronze)+
  p('M25 65Q45 55 72 64Q89 73 69 78Q51 84 30 78Q18 74 25 65Z','#f0ba79')+
  p('M29 23H70V70Q55 82 29 70Z',violet,plum)+
  fill('M34 25H46L43 74L34 71Z',lilac)+fill('M61 26L69 24L69 69L61 73Z','#65436f')+
  times(7,i=>shift(0,30+i*6,line('M31 0Q47 8 68 1',i%2?plum:'#e0c8e1',1.5)))+
  line('M30 52Q47 59 69 40M31 62Q49 72 68 57',plum,3)+
  line('M30 51Q47 58 69 39M31 61Q49 71 68 56',lilac,2)+
  p('M21 20C22 5 79 6 79 20V27C73 41 22 37 21 27Z',bronze)+
  p('M21 20C21 7 78 7 79 20C78 33 22 33 21 20Z',honey)+
  p('M41 19C42 14 60 15 60 20C60 25 42 25 41 19Z',brown)+
  line('M28 20Q32 15 38 16',paper,2.5))+
  line('M70 55C98 54 95 84 77 92M70 55C95 46 87 82 73 69Q67 64 70 55',violet,3),
 shoe:turn(-24,50,50,
  p('M10 51Q8 75 19 76L81 76Q93 71 90 53Z',paper)+
  p('M11 50C11 39 23 30 44 39Q59 43 75 25Q90 22 88 54L88 65Q56 72 13 65Z','#ec7765')+
  fill('M12 54Q36 59 58 49C68 47 73 37 86 34L86 61Q59 67 14 62Z',red)+
  p('M40 42Q65 44 74 29Q64 55 40 48Z',paper,crimson)+
  p('M10 56Q30 64 50 59T89 55L89 64Q65 70 45 70L12 65Z',white)+
  p('M10 57Q8 36 36 37Q47 46 47 59Q22 61 10 57Z',blush)+
  p('M40 36L53 31L61 51Q58 57 49 55Z','#ffaf9c')+
  dot(54,49,3,gold,ink)+line('M17 48Q20 42 29 42M65 62L80 60',paper,3)+
  line('M21 71L28 71M35 73L42 73M65 72L76 71',crimson,2.2))+
  gleam(24,32,.85)+gleam(34,20,.61),
 gate:p('M15 83V30H33V14H66V30H85V83Z','#e0704d')+
  fill('M16 42L23 46V79H16ZM60 17H65L64 37L84 40V82H76L73 44L60 40Z',red)+
  p('M8 37L25 24H34V35L31 39H8ZM67 24H75L92 37L69 39L66 35Z',sea)+
  p('M28 17L48 6H52L71 17L68 20H30Z',pine)+
  line('M12 35L26 26M37 16L50 10M72 28L86 36',mint,2.4)+
  dot(50,29,7,paper,brown,2)+line('M49 24V29L53 30',ink,1.9)+
  p('M26 82V64C27 30 73 30 74 64V82Z','#cd9d6f')+
  p('M31 82V64C32 38 68 38 69 64V82Z','#332d34')+
  fill('M37 81V65Q40 49 56 49Q31 45 32 69V81Z',brown)+
  line('M26 63H31M69 63H74M33 47L37 51M66 47L62 51M46 41V46M54 41V46',brown,1.7)+
  p('M40 82L48 68H52L68 82L78 90Q46 86 29 93Z','#eabe8c',brown,1.8)+
  line('M49 71L45 81L41 84M62 84L55 77',paper,2)+
  p('M7 83Q4 77 9 70Q4 66 8 59L14 62Q14 48 20 49Q26 51 22 68Q33 67 30 81Z',sea,pine)+
  p('M71 83Q67 78 73 73Q71 67 77 65Q81 65 83 71C85 48 98 61 90 72Q99 76 92 83Z',mint,pine)+
  line('M13 78L10 70M16 74L18 58M19 79L25 73',mint,2.8)+line('M80 81L77 74M85 79L89 66',sea,2.5),
 bridge:dot(53,36,22,honey,bronze,1.6)+
  line('M14 25H43M24 20H37M55 38H83',white,3)+
  line('M11 77Q26 73 50 77T91 76M21 84Q31 81 42 83T76 82M35 88H60',sea,2.5)+
  line('M35 72L52 70M52 88L69 86M17 80H27',gold,2.6)+
  p('M9 65Q45 29 91 63V76Q50 43 10 77Z',crimson)+
  p('M9 59Q48 23 91 58V66Q46 34 9 68Z',red)+
  line('M15 59Q50 33 85 58',honey,2)+
  times(7,i=>shift(12+i*12.6,27+2.05*(i-3)**2,
   p('M-2 16V-1H2V16Z',red,ink,1.7)+dot(0,-2,2.9,gold,ink,1.5)))+
  line('M10 49Q48 13 90 48',ink,6.2)+line('M10 49Q48 13 90 48',poppy,3)+
  line('M10 55Q48 19 90 54',crimson,2.2)+
  p('M6 75V49H15V77ZM85 76V49H94V75Z',red)+
  p('M5 49L11 41L16 49ZM84 49L89 41L95 49Z',gold)+gleam(80,17,.8),
 spring:p('M13 50Q20 30 36 42C48 51 42 66 61 64Q76 61 75 48Q86 52 84 67Q92 66 94 60C95 81 70 90 50 88Q23 86 10 65L20 68Q13 62 13 50Z',sky,pine)+
  fill('M14 66Q52 101 91 69Q83 86 53 86Q25 86 14 66Z',sea)+
  p('M49 7C44 24 27 34 29 49C29 73 68 75 70 50Q72 38 58 22Z',aqua,pine,2.5)+
  fill('M51 19C59 38 68 40 63 52C59 63 43 65 35 54Q43 58 53 50Q62 42 51 19Z',sky)+
  line('M38 46Q37 42 44 33',white,4)+dot(40,53,2.4,white)+
  p('M13 45Q25 28 33 55C42 85 77 66 80 56Q69 81 44 78C18 74 25 46 13 45Z',paper,pine,1.7)+
  p('M16 30C10 25 13 15 20 20Q25 23 23 34ZM75 35C69 28 79 14 85 24Q87 31 75 35Z',aqua,pine,1.8)+
  dot(90,43,3,sky,pine)+dot(8,55,2,white,sea)+dot(31,13,2.5,aqua,pine)+gleam(59,42,.82)+gleam(80,11,.68),
 seal:turn(13,50,50,
  p('M30 72Q22 63 34 60L66 58Q77 60 70 70L59 82Z',gold)+
  p('M22 65H78V81L50 92L22 81Z',bronze)+
  p('M22 65L50 55L78 65L50 76Z',honey)+
  fill('M24 67L48 77V87L24 79Z',gold)+
  line('M23 77L50 88L77 77',crimson,4.6)+
  p('M35 63Q41 58 38 49C17 43 26 15 43 15Q48 2 56 12Q70 9 73 25Q86 34 73 45Q60 45 62 57L67 62Q58 72 35 63Z',sea,pine,2.6)+
  fill('M37 46Q17 29 44 17Q50 7 56 16L58 23Q35 23 37 46Z',mint)+
  p('M45 36C41 20 61 15 67 22Q71 26 69 33Q82 32 75 39Q70 44 57 39L53 47L40 49Q41 43 45 36Z',mint,pine,2)+
  p('M47 27Q41 26 42 17Q49 17 53 24Z',gold)+
  dot(63,29,2.4,ink)+dot(73,36,1.6,ink)+line('M39 54Q48 58 60 54M32 28L34 24',paper,2.8)+
  line('M36 60Q47 65 62 60',gold,3.2)+line('M28 73L41 78',honey,2.7))+
  gleam(17,43,.89)+gleam(76,9,.73),
 rail:line('M9 74H91M15 82L38 80M56 86Q68 82 90 83M41 90H55',sea,2.5)+
  line('M33 72L18 92M59 73L73 92',ink,4.5)+line('M33 72L18 92M59 73L73 92',bronze,2.2)+
  p('M48 21L50 14L67 7H81L68 14L65 24Z',paper,ink,2.2)+
  p('M68 26V19Q72 17 80 21L87 32L85 65L68 75Z',crimson)+
  p('M69 31L84 35L84 52L69 54Z',pine)+
  line('M77 33V53',gold,2.4)+line('M70 59L84 55',honey,2.4)+
  p('M17 72V31Q18 21 26 21L60 21Q69 22 70 30V71Z',red)+
  p('M15 28Q14 15 28 15L63 15Q80 15 86 29L71 27Z',sea)+
  p('M21 32H65V51H21Z',aqua)+
  fill('M22 33L40 33L23 46ZM45 50L61 33L64 33L64 38L54 50Z',paper)+
  line('M22 48L31 44L42 47L53 43L64 47',sea,2.2)+
  line('M43 33L43 50',ink,4)+line('M18 56H69',honey,3)+
  p('M34 18H52V25H34Z',honey)+dot(27,64,4,paper,ink)+dot(59,64,4,paper,ink)+
  p('M21 70H65V76H21Z',pine)+p('M38 70H49V79H38Z','#706256')+
  line('M19 22L24 19M9 86H14M76 78H86',mint,2.4)+gleam(9,54,.92),
 teapot:p('M67 49C69 26 96 32 94 49Q94 66 73 73L70 66Q86 60 86 48Q85 37 71 51Z',sea,pine,2.5)+
  p('M28 69Q16 67 5 33L16 35Q22 45 34 45Z',mint,pine)+
  line('M6 34L17 36',gold,3.2)+
  p('M26 42C13 57 21 77 38 84H67Q89 69 75 44Q67 35 51 36Q34 35 26 42Z',sea,pine,2.6)+
  fill('M35 43Q12 61 38 80L53 81Q36 61 54 45Z',mint)+
  fill('M69 42Q90 63 65 82H51Q78 74 69 42Z',pine)+
  line('M36 78Q52 83 66 78',gold,2.7)+
  line('M39 72Q56 64 60 50M49 65L50 57M56 63L63 68',ink,2.3)+
  flower(59,55,1.3,paper)+flower(44,66,.92,honey)+flower(64,66,.77,blush)+
  p('M25 40Q51 18 77 40Q60 47 25 40Z',mint,pine)+
  line('M27 40Q49 46 75 40',gold,2.5)+dot(51,29,5,gold,ink)+
  line('M30 54L34 50M29 60L30 63M36 37L44 34',paper,2.7)+
  line('M22 29C11 20 31 19 24 11M33 24C26 18 45 15 39 7',sea,2.2),
 moon:dot(56,45,34,honey,ink,2.2)+
  fill('M37 19A32 32 0 1 0 83 27C98 76 19 83 37 19Z',gold)+
  line('M31 33Q35 23 46 20',white,3.8)+dot(52,19,2,white)+
  dot(65,33,5,gold)+dot(57,38,2.6,gold)+dot(71,41,2.3,gold)+
  p('M8 67Q6 57 17 56Q12 48 23 46Q25 34 38 39Q46 43 41 51Q51 48 51 58H63Q70 59 67 67Z',paper,pine,2)+
  fill('M10 65Q23 56 34 58Q39 54 39 48Q48 55 47 61H60L65 65Z',aqua)+
  line('M10 69H56M13 74H29M13 58Q33 54 32 47',sea,2.2)+
  p('M36 82Q34 74 48 74H69Q70 65 78 69Q77 61 86 62Q95 64 90 74Q96 75 94 82Z',aqua,pine)+
  line('M48 79H77M52 87H83M41 87H45',sea,2.3)+
  gleam(15,25,1.2)+gleam(24,11,.59)+gleam(91,16,.79),
 ribbon:turn(-15,50,50,
  p('M40 45Q44 61 13 72L26 75L24 88Q58 69 51 47Z',violet,plum)+
  p('M48 47Q62 73 80 68L73 77L76 89Q51 85 45 49Z',lilac,plum)+
  fill('M42 53Q45 62 23 71L28 72Q42 67 46 52ZM54 57Q61 68 72 71L68 75L70 81Q59 75 54 57Z','#dec1df')+
  p('M47 49Q27 64 16 53C-3 33 19 10 33 22Q46 34 47 49Z',violet,plum,2.6)+
  p('M54 46Q67 13 83 20Q97 30 88 50Q79 65 54 46Z',violet,plum,2.6)+
  p('M43 44Q23 31 15 42Q11 28 24 26Q36 25 43 44ZM58 43Q72 23 86 39Q85 25 77 25Q66 25 58 43Z',lilac,plum,1.8)+
  fill('M20 45Q32 37 41 47Q23 56 20 45ZM61 45Q72 36 82 44Q76 52 61 45Z',plum)+
  line('M18 35L22 31M68 31L75 27M41 59L34 68M55 57L62 67',paper,2)+
  p('M43 37Q49 34 56 38L57 53Q48 57 41 53Z',lilac,plum)+
  flower(49,45,.88,honey))+gleam(75,64,1.09)+gleam(43,15,.81),
 book:turn(-12,50,50,
  p('M19 14H81V89H23Q16 89 16 81V19Z',pine)+
  p('M19 66L78 65V84H22Q15 82 19 66Z',paper)+
  line('M27 81H75M45 78H62',bronze,1.5)+
  p('M19 11H78Q81 11 81 15V74H24Q17 75 16 81V16Z',sea)+
  fill('M18 16L27 13H34V72H24L18 75Z',pine)+
  line('M29 14V72M38 18H74V67H38Z',honey,1.8)+
  line('M22 19H33M22 26H33M22 60H33M22 67H33',gold,2)+
  p('M49 77H62V95L55 89L49 94Z',red)+
  p('M56 28Q76 35 57 57Q38 45 56 28Z',mint,pine,1.8)+
  line('M56 59V35M55 47L49 42M56 44L62 39',pine,1.9)+
  flower(67,56,.84,blush)+line('M42 24H52M42 29H46',paper,2)),
 camera:turn(8,50,50,
  p('M17 24H33V35H17ZM39 28L44 18H63L68 28Z',gold)+
  line('M22 26V31M27 26V31',brown,1.5)+
  p('M11 29Q48 27 87 29Q92 29 92 34V76Q92 80 86 80H14Q8 80 8 75V34Q8 29 11 29Z','#dfad72')+
  p('M9 41H91V73H9Z',sea)+
  fill('M10 42H28V72H10ZM73 42H89V72H73Z',pine)+
  line('M16 47V65M22 47V65M79 47V65M85 47V65',sea,2)+
  p('M67 31H85V39H67Z',pine)+line('M71 35H76',white,2.7)+
  dot(17,35,3,red,ink)+dot(51,54,24,gold,ink,2.4)+dot(51,54,19,paper,ink)+dot(51,54,15,pine,ink)+
  fill('M39 51Q47 68 64 55Q63 66 50 67Q37 64 39 51Z',sea)+
  dot(46,48,4,white)+dot(56,58,2.4,aqua)+line('M29 77L37 77M15 32H29',paper,2))+
  gleam(84,19,.95)+gleam(72,10,.63),
 star:turn(-9,50,50,
  p('M50 10Q53 8 55 14L65 35L91 39Q96 41 92 46L73 63L77 87Q76 92 71 89L50 77L28 89Q22 91 23 86L27 62L9 44Q5 39 11 38L35 35L46 12Z',gold,ink,2.5)+
  fill('M50 11L50 52L37 37ZM12 41L49 52L28 61ZM50 53L36 69L26 86L49 74ZM51 52L73 86L70 62ZM52 52L88 41L63 37Z',honey)+
  fill('M51 51L64 36L52 13ZM11 43L29 62L25 85L34 61ZM51 54L50 75L74 87Z','#db8b35')+
  line('M44 27L40 36L30 39M25 40L21 41M69 41L78 43',white,3)+
  dot(50,53,8,red,brown,2.2)+dot(48,51,2.4,blush))+
  gleam(12,24,.98)+gleam(73,14,.86)+gleam(90,73,1.02),
 stamp:p('M16 85V56H22V35H35V20H64V36H78V56H84V85Z',red)+
  p('M67 40V11H78V49Z',crimson)+
  p('M65 11L78 10L79 15H65Z',gold)+
  p('M31 21Q45 16 50 6Q55 16 69 21L65 25H34Z',pine)+
  p('M12 41Q30 39 34 28Q50 34 66 28Q70 39 88 41L80 47H20Z',sea)+
  p('M7 59Q22 55 24 49H76Q78 55 93 59L85 65H15Z',pine)+
  line('M35 20L50 12L64 21M21 41Q37 37 39 32M59 32Q68 39 78 41M13 59H87',mint,2)+
  line('M21 44H79M16 62H84M18 84H82',gold,2.5)+
  times(6,i=>shift(24+i*9.2,46,p('M0 0H6V8H0Z',honey,ink,1.3)))+
  times(2,i=>shift(21+i*45,68,p('M0 0H12V11H0Z',honey,ink,1.6)+line('M6 0V11M0 6H12',brown,1.3)))+
  p('M37 85V72Q50 57 63 72V85Z',ink)+
  p('M33 71L49 57L67 71L62 73L49 65L38 73Z',gold)+
  p('M42 85V74Q50 66 58 74V85Z',poppy)+line('M50 71V85',ink,2)+
  dot(50,31,10,honey,ink,2.5)+flower(50,31,1.02,red)+
  line('M11 66V78M89 66V78',brown,2.4)+dot(11,72,6,poppy,crimson,2)+dot(89,72,6,poppy,crimson,2)+
  line('M10 70V74M88 70V74',honey,2),
}

export function emblem(id) {
 const drawing = Object.prototype.hasOwnProperty.call(art,id) ? art[id] : art.star
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false" fill="none" stroke-linecap="round" stroke-linejoin="round">'+drawing+'</svg>'
}
