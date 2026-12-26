// 包月充电解锁。赛车工坊、过山车工坊、珠峰三款共用同一份代码。
// getApi(name) 返回支持该能力的 Toy SDK，不支持时返回 null。
//
// 状态 state：
//   idle      还没查询          checking  正在查询
//   open      已充电            locked    已查到，没有充到这一档
//   login     没有登录          retry     没查成（网络、限流、没授权）
//   off       当前页面不支持（预览页、本地版）
// 只有 open 才能放出充电内容，只有 locked 才引导付款。
export const PRICE=600 // 单位是分，600 = 6 元
export function createCharge(getApi,minPrice=PRICE){
  let state='idle',pending=null,panel=null,watching=false,last=0
  const subs=new Set()
  const set=next=>{if(next===state)return;state=next;for(const f of [...subs])f(state)}
  const read=r=>{
    if(r?.status==='ok')return r.data?.unlocked===true?'open':'locked'
    if(r?.status==='unauthorized')return 'login'
    return r?.status==='unsupported'?'off':'retry'
  }
  async function run(){
    set('checking');last=Date.now()
    try{
      const api=await getApi('getChargeUnlock')
      if(!api){set('off');return state}
      panel=await getApi('openChargePanel')
      const result=await api.getChargeUnlock({minPrice})
      // 从收银台切回来时由 SDK 自动重查，这里只接收结果，不轮询。
      if(!watching&&typeof api.onChargeUnlockChange==='function'){
        watching=true
        api.onChargeUnlockChange(r=>{
          const next=read(r)
          // 已经解锁以后，没查成的结果不会把内容重新锁上。
          if(state==='open'&&next!=='locked')return
          set(next)
        })
      }
      set(read(result))
    }catch(e){
      set(e?.type==='not_logged_in'?'login':e?.type==='unsupported'?'off':'retry')
    }
    return state
  }
  return {
    get state(){return state},
    get unlocked(){return state==='open'},
    // 打开首页或充电内容时调用。查到结果后在页面内复用。
    check(){
      if(state==='open'||state==='locked')return Promise.resolve(state)
      return pending??=run().finally(()=>{pending=null})
    },
    // 玩家点「重新查询」时调用，两次之间至少隔 4 秒。
    retry(){
      if(Date.now()-last<4000)return Promise.resolve(state)
      return pending??=run().finally(()=>{pending=null})
    },
    // 必须直接在点击事件里调用，前面不能有 await。返回 false 表示没有拉起收银台。
    pay(){
      if(state!=='locked'||!panel)return false
      try{Promise.resolve(panel.openChargePanel({minPrice})).catch(()=>{});return true}catch{return false}
    },
    onChange(f){subs.add(f);return()=>subs.delete(f)}
  }
}
// 各状态显示的文字。action：pay 去充电，retry 重新查询，空字符串表示不显示按钮。
export function chargeCopy(state,yuan=PRICE/100){
  switch(state){
    case 'open':return {title:'充电内容已解锁',note:'谢谢你的充电。',button:'',action:''}
    case 'locked':return {title:`${yuan} 元包月充电后解锁`,note:'充一次电，赛车工坊、过山车工坊、珠峰攀登模拟器的充电内容都能玩。充完切回这里会自动解锁，当前进度不会丢。',button:`去充电 · ${yuan} 元档`,action:'pay'}
    case 'login':return {title:'请先登录 B 站',note:'登录后才能查询充电状态。已经充过电的话不用重复付款。',button:'重新查询',action:'retry'}
    case 'retry':return {title:'暂时没有查到充电状态',note:'请稍后再试。已经充过电的话不用重复付款。',button:'重新查询',action:'retry'}
    case 'off':return {title:'当前页面不能解锁充电内容',note:'请在 B 站打开正式发布的 Toy。预览页和本地版不支持充电。',button:'',action:''}
    default:return {title:'正在查询充电状态',note:'请稍等。',button:'',action:''}
  }
}
