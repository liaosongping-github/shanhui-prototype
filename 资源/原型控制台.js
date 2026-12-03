(() => {
  const config=window.prototypeConfig, q=new URLSearchParams(location.search), review=q.get('mode')==='review';
  const assetRoot=document.currentScript?.src?new URL('../',document.currentScript.src):new URL('./',location.href);
  const directMode=!!window.prototypeDirectMode||/\/v-[0-9a-f]{8,}\/$/.test(assetRoot.pathname);
  const selector=document.getElementById('version'), frame=document.getElementById('preview');
  const demoBar=document.getElementById('v14-demo-bar');
  const local=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  let annotationKey,frameReady=false,syncAvailable=false;
  const visibilityKey='prototype-annotation-visible:'+new URL('./',location.href).href;
  let annotationsVisible=true;
  try{annotationsVisible=localStorage.getItem(visibilityKey)!=='false';}catch{}
  const notesExpandedKey='prototype-notes-expanded:'+new URL('./',location.href).href;
  let notesExpanded=true;
  try{notesExpanded=localStorage.getItem(notesExpandedKey)!=='false';}catch{}
  const buttons={annotations:document.getElementById('annotations'),edit:document.getElementById('edit'),share:document.getElementById('share'),sync:document.getElementById('sync'),syncShanhs:document.getElementById('sync-shanhs')};
  const syncButtons=()=>[buttons.sync,buttons.syncShanhs].filter(Boolean);
  const setSyncDisabled=disabled=>{for(const btn of syncButtons())btn.disabled=disabled;};
  let release=(q.get('release')||q.get('version')||config.releases.at(-1)).toLowerCase(), pageId=q.get('page');
  let product=q.get('product')||config.pages.find(p=>p.id===pageId)?.product||'boss';
  const safeReplaceState=u=>{try{history.replaceState(null,'',u);}catch{}};
  const notice=text=>{
    const n=document.getElementById('notice');n.textContent=text;n.hidden=!text;
    if(text){
      const close=document.createElement('button');close.type='button';close.className='notice-close';close.textContent='×';
      close.setAttribute('aria-label','关闭提示');close.title='关闭提示';
      close.onclick=()=>{n.hidden=true;};n.append(close);
    }
  };
  const url=(root)=>{const u=new URL(directMode?'./':'index.html',root);u.searchParams.set('release',release);u.searchParams.set('page',pageId);u.searchParams.set('product',product);for(const key of ['order','from','origin','service'])if(q.get(key)&&['youpin-detail','youpin-report','youpin-aftersale','youpin-services','youpin-service-detail'].includes(pageId))u.searchParams.set(key,q.get(key));if(['youpin-orders','youpin-detail','youpin-report','youpin-aftersale','youpin-services','youpin-service-detail'].includes(pageId)&&q.get('tab'))u.searchParams.set('tab',q.get('tab'));return u;};
  if((!config.releases.includes(release)&&release!=='all')||(review&&release==='all')){document.querySelector('header').hidden=true;frame.hidden=true;if(demoBar)demoBar.hidden=true;notice('该迭代版本不存在，请使用有效版本链接。');return;}
  selector.replaceChildren(new Option('全部（各页最新版）','all'),...config.releases.map(id=>new Option(config.releaseNames?.[id]||id.toUpperCase(),id)));
  selector.value=release;selector.hidden=review;
  for(const id of ['edit','share','sync','syncShanhs'])if(buttons[id])buttons[id].hidden=review;

  const idLockKey='shanhui-idlock-verify-v14:'+new URL('./',location.href).href;
  const IDLOCK_SCHEMA_VERSION=2;
  let idLockState=null;
  function readSavedIdLockState(){
    try{
      const raw=localStorage.getItem(idLockKey);
      if(!raw)return null;
      const parsed=JSON.parse(raw);
      if(parsed&&parsed.schemaVersion===IDLOCK_SCHEMA_VERSION&&parsed.stage)return parsed;
    }catch{}
    return null;
  }
  idLockState=readSavedIdLockState();

  function getIdLockMeta(state){
    const stage=state?.stage||'awaiting_clerk';
    const map={
      pending_audit:{label:'待检测审核',tone:'warn',boss:'待检测审核',nextPage:'after-sales-orders',guide:'待BOSS初检'},
      awaiting_clerk:{label:'待店员填密',tone:'info',boss:'待检测',nextPage:'account-lock-sms',guide:'已发填密短信，点短链填写密码'},
      awaiting_buyer_verify:{label:'待买家核验',tone:'primary',boss:'待检测',nextPage:'youpin-messages',guide:'工单保持待检测，去买家端核验'},
      password_rejected:{label:'待店员重填',tone:'danger',boss:'待检测',nextPage:'account-lock-sms',guide:'已重发短信，店员修改重提'},
      unlocked_closed:{label:'已解锁闭环',tone:'success',boss:'总部驳回',nextPage:'after-sales-orders',guide:'已确认解锁，工单转为总部驳回'}
    };
    return map[stage]||map.awaiting_clerk;
  }

  const idLockFlowPages=['after-sales-orders','account-lock-sms','account-lock-password','youpin-messages','youpin-aftersale-messages','youpin-chat-detail','youpin-service-detail','youpin-report'];

  function renderDemoBar(){
    if(!demoBar)return;
    const show=release==='v1.4'&&idLockFlowPages.includes(pageId);
    demoBar.hidden=!show;
    if(!show)return;
    const state=idLockState||readSavedIdLockState();
    const meta=getIdLockMeta(state);
    const pwds=state?.passwords||[];
    const latestPwd=pwds.length?pwds[pwds.length-1]:null;
    const pwdInfo=latestPwd?` · 最新密码 ${latestPwd.password}（第${latestPwd.round}次）`:'';
    demoBar.replaceChildren();

    const metaBox=document.createElement('div');
    metaBox.className='v14-demo-meta';
    const badge=document.createElement('span');
    badge.className='v14-demo-badge is-'+meta.tone;
    badge.textContent=meta.label;
    const summary=document.createElement('span');
    summary.className='v14-demo-summary';
    summary.textContent=`演示流程（条码 TCB2026111450042-356 · BOSS：${meta.boss}${pwdInfo}）· ${meta.guide}`;
    metaBox.append(badge,summary);

    const stepsBox=document.createElement('div');
    stepsBox.className='v14-demo-steps';
    const flowSteps=[
      {label:'1. 店员短信',product:'h5',pageId:'account-lock-sms'},
      {label:'2. 填密码H5',product:'h5',pageId:'account-lock-password'},
      {label:'3. 买家消息',product:'youpin',pageId:'youpin-messages'},
      {label:'4. 沟通核验',product:'youpin',pageId:'youpin-chat-detail'},
      {label:'5. 售后详情',product:'youpin',pageId:'youpin-service-detail'}
    ];
    flowSteps.forEach((step,idx)=>{
      if(idx>0){
        const arrow=document.createElement('span');
        arrow.className='v14-demo-arrow';
        arrow.textContent='→';
        stepsBox.append(arrow);
      }
      const btn=document.createElement('button');
      btn.type='button';
      const isCurrent=pageId===step.pageId||(step.pageId==='youpin-messages'&&pageId==='youpin-aftersale-messages');
      const isNext=meta.nextPage===step.pageId;
      btn.className='v14-demo-step'+(isCurrent?' is-current':'')+(isNext?' is-next':'');
      btn.textContent=step.label;
      btn.onclick=()=>switchPage(step.product,step.pageId);
      stepsBox.append(btn);
    });

    const sep=document.createElement('span');
    sep.className='v14-demo-sep';
    stepsBox.append(sep);

    const bossBtn=document.createElement('button');
    bossBtn.type='button';
    bossBtn.className='v14-demo-step'+(pageId==='after-sales-orders'?' is-current':'')+(meta.nextPage==='after-sales-orders'?' is-next':'');
    bossBtn.textContent=`BOSS工单(${meta.boss})`;
    bossBtn.onclick=()=>switchPage('boss','after-sales-orders');
    stepsBox.append(bossBtn);

    const resetBtn=document.createElement('button');
    resetBtn.type='button';
    resetBtn.className='v14-demo-reset';
    resetBtn.textContent='重置演示';
    resetBtn.onclick=()=>{
      idLockState=null;
      try{localStorage.removeItem(idLockKey);}catch{}
      try{frame.contentWindow.postMessage({type:'prototype-idlock-v14-reset'},'*');}catch{}
      renderDemoBar();
      notice('已重置 v1.4 演示数据至初始状态（已发起ID锁售后，已向店员发送首条填密短信）。');
    };
    stepsBox.append(resetBtn);

    demoBar.append(metaBox,stepsBox);
  }

  function switchPage(nextProduct,nextPageId){
    if(dirty&&!confirm('当前页有未保存标注，确定切换页面？草稿会保留。'))return;
    dirty=false;
    if(nextProduct)product=nextProduct;
    if(nextPageId)pageId=nextPageId;
    load();
  }

  function updateToolbar(){
    const all=release==='all';
    buttons.annotations.hidden=all;
    buttons.edit.hidden=all||review;
    buttons.share.hidden=all||review;
    for(const btn of syncButtons())btn.hidden=all||review||!syncAvailable;
  }
  function load(){
    updateToolbar();notice('');
    buttons.annotations.textContent=annotationsVisible?'隐藏改动标注':'显示改动标注';
    frameReady=false;buttons.edit.disabled=true;setSyncDisabled(true);
    const availableEntries=config.pages.flatMap(page=>{const version=release==='all'?config.releases.slice().reverse().map(id=>page.versions.find(v=>v.id===id)).find(Boolean):page.versions.find(v=>v.id===release);return version?[{page,version}]:[];});
    if(availableEntries.length&&!availableEntries.some(({page})=>(page.product||'boss')===product)){
      product=(availableEntries.find(({page})=>page.id===pageId)||availableEntries[0]).page.product||'boss';
    }
    const entries=availableEntries.filter(({page})=>(page.product||'boss')===product);
    const entry=entries.find(e=>e.page.id===pageId)||entries[0];
    if(!entry){frame.hidden=true;document.getElementById('title').textContent=(config.products?.find(p=>p.id===product)?.name||product);notice('本产品在此版本暂无相关页面。');if(document.getElementById('empty-product'))document.getElementById('empty-product').hidden=false;renderDemoBar();safeReplaceState(url(location.href));return;}if(document.getElementById('empty-product'))document.getElementById('empty-product').hidden=true;
    annotationKey=entry.page.id+'@'+entry.version.id;
    frame.hidden=false;pageId=entry.page.id;document.getElementById('title').textContent=((config.products?.find(p=>p.id===product)?.name||'BOSS系统')+' · ')+entry.page.name+' · '+(config.releaseNames?.[entry.version.id]||entry.version.id.toUpperCase());
    const target=new URL(entry.version.path,assetRoot);if(q.get('tab')&&['youpin-orders','youpin-detail','youpin-report','youpin-aftersale','youpin-services','youpin-service-detail'].includes(entry.page.id))target.searchParams.set('tab',q.get('tab'));for(const key of ['order','from','origin','service'])if(q.get(key)&&['youpin-detail','youpin-report','youpin-aftersale','youpin-services','youpin-service-detail'].includes(entry.page.id))target.searchParams.set(key,q.get(key));if(['youpin-services','youpin-service-detail'].includes(entry.page.id)){try{target.searchParams.set('serviceChanges',localStorage.getItem('prototype-service-state-v1:'+new URL('./',location.href).href)||'{}');}catch{}}if(!directMode)target.searchParams.set('toolbar','parent');target.searchParams.set('product',product);target.searchParams.set('release',release);target.searchParams.set('annotations',String(q.has('annotations')?q.get('annotations')!=='false':annotationsVisible));target.searchParams.set('notesExpanded',String(q.has('notesExpanded')?q.get('notesExpanded')!=='false':notesExpanded));if(review)target.searchParams.set('mode','review');
    if(directMode){location.replace(target.href);return;}
    frame.src=target.href;
    buttons.share.hidden=review||release==='all';renderDemoBar();const address=url(location.href);if(review)address.searchParams.set('mode','review');safeReplaceState(address);
  }
  window.addEventListener('message',e=>{if(e.source!==frame.contentWindow||e.data?.type!=='prototype-order-tab'||!['youpin-orders','youpin-services','youpin-service-detail'].includes(pageId))return;if(!['all','pay','ship','receive','done','closed','timeout','audit','accepting','confirm','remit','send','processing','finished','rejected','cancelled'].includes(e.data.tab))return;q.set('tab',e.data.tab);safeReplaceState(url(location.href));});
  const serviceStateKey='prototype-service-state-v1:'+new URL('./',location.href).href;
  window.addEventListener('message',e=>{if(e.source!==frame.contentWindow||e.data?.type!=='prototype-service-submit')return;const value=e.data.value;if(!value||!/^service-\d+$/.test(value.id)||!['processing','remit'].includes(value.state))return;try{const saved=JSON.parse(localStorage.getItem(serviceStateKey)||'{}');saved[value.id]=value;localStorage.setItem(serviceStateKey,JSON.stringify(saved));frame.contentWindow.postMessage({type:'prototype-service-result',ok:true,id:value.id,state:value.state},'*');}catch{frame.contentWindow.postMessage({type:'prototype-service-result',ok:false},'*');}});
  window.addEventListener('message',e=>{
    if(e.source!==frame.contentWindow||!e.data)return;
    if(e.data.type==='prototype-idlock-v14-load'){
      const saved=readSavedIdLockState();
      if(saved){
        idLockState=saved;
        frame.contentWindow.postMessage({type:'prototype-idlock-v14-state',state:saved},'*');
      }else if(e.data.state&&e.data.state.schemaVersion===IDLOCK_SCHEMA_VERSION){
        idLockState=e.data.state;
        try{localStorage.setItem(idLockKey,JSON.stringify(idLockState));}catch{}
      }
      renderDemoBar();
    }else if(e.data.type==='prototype-idlock-v14-save'&&e.data.state){
      if(e.data.state.schemaVersion===IDLOCK_SCHEMA_VERSION){
        idLockState=e.data.state;
        try{localStorage.setItem(idLockKey,JSON.stringify(idLockState));}catch{}
        renderDemoBar();
      }
    }else if(e.data.type==='prototype-idlock-v14-nav'&&e.data.pageId){
      switchPage(e.data.product,e.data.pageId);
    }
  });
  function send(action){frame.contentWindow.postMessage({type:'prototype-v3-command',action},'*');}
  let dirty=false,editing=false,syncBusy=false,syncTarget='github',syncTimeout;
  const store=window.prototypeStore;
  store.ready.then(session=>{syncAvailable=!!session||!!store.fileMode;updateToolbar();});
  async function monitorSync(){
    try{
      const result=await store.status();notice(result.message);
      if(result.state==='running'){setTimeout(monitorSync,1500);return;}
      syncBusy=false;setSyncDisabled(!frameReady);
      if(result.state==='done'&&result.url){
        const target=result.target||syncTarget;
        const link=document.createElement('a');link.href=result.url;link.target='_blank';link.rel='noopener';
        link.textContent=target==='shanhs'?' 打开闪回公网原型':' 打开公网原型';
        document.getElementById('notice').append(link);
      }
    }catch{
      syncBusy=false;setSyncDisabled(!frameReady);
      const targetName=syncTarget==='shanhs'?'闪回公网':'GitHub 仓库';
      notice(`无法获取同步状态，请检查本地服务和${targetName}，勿直接认定同步失败或成功。`);
    }
  }
  async function startSync(target){
    if(store.fileMode||store.isLocal)try{notice('正在连接保存助手…');await store.connect(true);}catch(error){notice(error.message);return;}
    if(syncBusy)return;
    syncBusy=true;syncTarget=target;setSyncDisabled(true);
    const targetName=target==='shanhs'?'闪回公网':'GitHub';
    notice(`正在保存当前页标注，随后同步${targetName}…`);send('sync');
    syncTimeout=setTimeout(()=>{syncBusy=false;setSyncDisabled(!frameReady);notice('页面未响应保存，请刷新后重试。尚未开始同步。');},20000);
  }
  buttons.sync.onclick=()=>startSync('github');
  if(buttons.syncShanhs)buttons.syncShanhs.onclick=()=>startSync('shanhs');
  window.addEventListener('message',async event=>{
    if(event.source!==frame.contentWindow||event.data?.type!=='prototype-v3-saved'||!syncBusy)return;
    clearTimeout(syncTimeout);
    if(!event.data.ok){syncBusy=false;setSyncDisabled(!frameReady);return;}
    try{await store.sync(syncTarget);monitorSync();}catch(error){syncBusy=false;setSyncDisabled(!frameReady);notice('同步未开始：'+error.message);}
  });
  buttons.annotations.onclick=()=>send('annotations');buttons.edit.onclick=async()=>{
    if((store.fileMode||store.isLocal)&&editing){buttons.edit.disabled=true;try{notice('正在连接保存助手…');await store.connect(true);}catch(error){buttons.edit.disabled=false;notice(error.message);return;}}
    send('edit');
  };selector.onchange=()=>{if(dirty&&!confirm('当前页有未保存标注，确定切换版本？草稿会保留。')){selector.value=release;return;}dirty=false;release=selector.value;load();};
  buttons.share.onclick=async()=>{
    if(dirty){notice('当前页还有未保存标注，请先点击“保存标注到项目”，再复制链接。');return;}
    const link=url(location.href);
    link.searchParams.set('mode','review');
    const label=local?'本地链接':'版本链接';
    try{
      await navigator.clipboard.writeText(link.href);
      notice('已复制'+label+'。');
    }catch{
      notice('无法自动复制，请按 Ctrl+C 复制已选中的'+label+'：');
      const field=document.createElement('input');
      field.readOnly=true;field.value=link.href;field.size=60;
      field.setAttribute('aria-label',label);
      document.getElementById('notice').append(field);
      field.focus();field.select();
    }
  };
  window.addEventListener('message',e=>{if(release==='all'||e.source!==frame.contentWindow||e.data?.type!=='prototype-v3-state')return;frameReady=true;editing=!!e.data.editing;buttons.edit.disabled=!!e.data.saving;setSyncDisabled(syncBusy);dirty=!!e.data.dirty;annotationsVisible=!!e.data.annotations;if(typeof e.data.notesExpanded==='boolean'){notesExpanded=e.data.notesExpanded;try{localStorage.setItem(notesExpandedKey,String(notesExpanded));}catch{}}try{localStorage.setItem(visibilityKey,String(annotationsVisible));}catch{}buttons.edit.textContent=e.data.saving?'正在保存…':editing?'保存标注到项目':'编辑标注';buttons.annotations.textContent=annotationsVisible?'隐藏改动标注':'显示改动标注';if(e.data.notice)notice(e.data.notice);});load();
})();
