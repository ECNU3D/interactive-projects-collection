// Both the photo archive and the offline viewers use the same character routes.
// All folder and Blender paths are relative to review/.
const REVIEW_CHARACTERS = {
  B01: {
    folder: '', blend: '../blender/kabutack',
    matches: {
      normal:{front:['bg-0','k-20','r-9'],right:['k-21'],back:['k-22'],left:['k-23'],quarter:['r-12'],rear:['r-13']},
      super:{front:['br-4','k-61','r-22'],right:['k-62'],back:['k-63'],left:['k-64'],quarter:['r-25','k-59'],rear:['r-26','k-60']}
    }
  },
  B02: {
    folder: 'b02/', blend: '../blender/b02/kuwagiro',
    matches: {
      normal:{
        front:['bg-1','sn-2','e27-5','cards-33','q-32','e27-10','e27-12','e27-15','e27-18','cards-9'],
        quarter:['e27-6','l-3'],right:['l-3'],left:['l-3'],rear:['e27-7'],back:['e27-7']
      },
      super:{
        front:['br-7','ss-2','e27-29','cards-27','q-21','cards-10','e27-25'],
        quarter:['e27-22','e27-26'],right:['e27-26'],left:['e27-26'],rear:['e27-23'],back:['e27-23']
      }
    }
  },
  B04: {
    folder: 'b04/', blend: '../blender/b04/ganiran',
    matches: {
      normal:{
        front:['bg-4','pj-9','q-33','cards-17','b-12','gg-4','e30-22','e30-18'],
        quarter:['sn-3','e30-8','sina-1'],right:['sn-3','e30-8','e30-18'],left:['e30-9'],
        rear:['e30-9'],back:['gg-5']
      },
      super:{
        front:['bf-0','q-23','cards-18','b-13','e30-23'],
        quarter:['ss-3','gg-7','a-6','v-5'],right:['a-7','gg-7'],left:['gg-8','e30-35'],
        rear:['gg-8','b-14','e30-35'],back:['v-6']
      }
    }
  },
  B05: {
    folder: 'b05/', blend: '../blender/b05/spydon',
    matches: {
      normal:{
        front:['bg-5','sn-4','q-34','cards-15','e30-12','s-4'],
        quarter:['e30-13','s-5','e30-16'],right:['e30-13'],left:['e30-16'],
        rear:['e30-14'],back:['s-4']
      },
      super:{
        front:['bf-1','q-24','cards-16','s-6','e30-30','e30-31'],
        quarter:['bf-1','ss-4','e30-38','s-7','e30-41'],right:['e30-38','bf-1'],left:['e30-39'],
        rear:['e30-39'],back:['s-6']
      }
    }
  },
  B08: {
    folder: 'b08/', blend: '../blender/b08/cobrander',
    matches: {
      normal:{
        front:['bg-8','sn-8','pc-3','c-9','c-15','l-51','q-37'],
        quarter:['c-13','pc-6','b-6'],right:['c-11','c-16'],left:['c-12','pc-4','pc-9'],
        rear:['c-14','pj-6','pc-5','b-7','l-50'],back:['c-10','v-2']
      },
      super:{
        front:['bf-2','c-22','c-31','cards-14','b-8','q-27'],
        quarter:['c-26','ss-8','c-29','c-35','l-31'],right:['c-25'],left:['c-25'],
        rear:['c-27'],back:['c-23','c-24']
      }
    }
  }
};

// Build mode-specific photo choices from the local index. Keep alternate angles
// available when the only reference is a composite, a close-up or a group photo.
(() => {
  const directions={
    front:['正面','斜前','特写'],quarter:['斜前','正面','侧面'],right:['右侧','侧面','斜前'],
    back:['背面','斜后','侧面'],rear:['斜后','背面','侧面'],left:['左侧','侧面','斜后']
  };
  const details={
    B03:['飞行与合体','普通形态','合体形态','飞行形态'],
    B06:['车轮与超级变换','普通形态','超级形态','车轮形态'],
    B07:['腹舱与超级变换'],B09:['鲨首与超级变换'],
    B10:['开翼与致意','立定','叉腰'],REF:['记分与换装','蓝白版','红白版'],
    SUP:['眼柄与滚轮','驻车','就绪'],AP717:['敬礼与引导','待命','叉腰'],
    DK:['工程机变形','工程机','人形'],TJ:['鲨形变换','鲨形','人形'],
    ARENA:['四角合围','收翼','合围'],WORK:['巡检与举铲','巡检','就位'],
    EARTH:['合体演示','单体','合体'],SKY:['飞行动作','起势','收势'],SEA:['触腕动作','起势','收势']
  };
  for(const robot of ROBOTS){
    const {id,code,hero,modes}=robot;
    if(!details[code])continue;
    const [title,normal='普通形态',end='超级形态',extra]=details[code];
    const poses=modes.length===1;
    const labels=extra?{normal,extra,super:end}:{normal,super:end};
    const forms={normal:modes[0],extra:code==='B03'?'飞行':'车轮',super:code==='B03'?'合体':modes[1]||modes[0]};
    const matches={};
    for(const k of Object.keys(labels)){
      const form=forms[k],primary=hero[modes.indexOf(form)]||(code==='B03'?'tt-8':null);
      const candidates=PHOTOS.flatMap(p=>{
        const entry=p.entries.find(([who,mode])=>who===id&&mode===form);
        return entry?[{key:p.id,views:entry[2],group:p.entries.length>1,
          otherPose:code==='B03'&&form==='合体'&&p.entries.some(([id,mode])=>id===1&&mode==='普通')}]:[];
      });
      matches[k]={};
      for(const [name,views] of Object.entries(directions)){
        const rank=p=>{
          const n=views.findIndex(view=>p.views.includes(view));
          const featured=p.key===primary;
          if(featured&&name==='front')return -1;
          return (n===-1?3:n)*4+(p.group?2:0)+(featured?0:1)+(p.otherPose?12:0);
        };
        matches[k][name]=[...candidates].sort((a,b)=>rank(a)-rank(b)).map(p=>p.key);
      }
    }
    const folder=code.toLowerCase();
    REVIEW_CHARACTERS[code]={folder:folder+'/',blend:'../blender/'+(folder==='work'?'worker':folder)+'/'+folder,
      title,labels,matches,poses,change:poses?'动作演示':code==='REF'?'换装演示':'变形演示',
      pair:poses?'双姿态':code==='REF'?'双版本':'双形态'};
  }
})();

