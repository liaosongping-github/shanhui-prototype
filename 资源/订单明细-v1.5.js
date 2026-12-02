// v1.5 订单详情：继承 v1.1 现网复刻结构，对九讯云已结算追责单演示「付款详细信息」插入补差金额及回收总价联动。
function openOrderDetails(row, {onPush, onReview, showPush = true, showAccountability = true} = {}) {
  const opener = document.activeElement;
  const dialog = document.createElement('dialog'); dialog.className = 'order-detail';
  dialog.setAttribute('aria-label','订单详情');
  const header = document.createElement('header'); header.className='order-detail-header';
  const title=document.createElement('h2'); title.textContent='订单详情';
  const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','关闭订单详情');
  const exit=()=>{dialog.close();dialog.remove();if(opener?.isConnected)opener.focus();};
  close.onclick=exit;dialog.addEventListener('cancel',e=>{e.preventDefault();exit();});header.append(title,close);
  const body=document.createElement('div');body.className='order-detail-content';
  function breadcrumb() {
    const line=document.createElement('div');line.className='detail-breadcrumb';line.append(document.createTextNode('商务处理 > 订单追责　'));
    const fav=document.createElement('button');fav.type='button';fav.className='detail-favorite';fav.textContent='☆ 收藏';
    fav.onclick=()=>{fav.textContent=fav.textContent==='☆ 收藏'?'★ 已收藏':'☆ 收藏';};line.append(fav);return line;
  }
  function button(name, color='white', action) {
    const b=document.createElement('button');b.type='button';b.textContent=name;b.className=color;b.onclick=action||(()=>pending(name+' / '+row['订单号']));return b;
  }
  body.append(breadcrumb());
  const actions=document.createElement('div');actions.className='detail-actions';
  if (showAccountability) actions.append(button('追责处理','outline',()=>openAccountability(row)));
  actions.append(button('追责备注',''));
  if (row['处理状态'] === '待复核' && onReview) actions.append(button('复核','orange',()=>onReview(row)));
  const pushCurrentOrder = showPush && onPush && (() => onPush(row, dialog));
  if (pushCurrentOrder) {
    const pushBtn = button('推送', '', pushCurrentOrder);
    if (row._pushBlockedReason) {
      pushBtn.classList.add('jxy-btn-disabled');
      pushBtn.title = row._pushBlockedReason;
      pushBtn.onclick = () => showPrototypeMessage(row._pushBlockedReason, 'warning');
    }
    actions.append(pushBtn);
  }
  body.append(actions);
  body.append(breadcrumb(), createOrderAfterSalesRules());
  const tools=document.createElement('div');tools.className='detail-tools';
  const primary=['推送','5.2修改退货金额','成本明细','价格追溯','控价明细','统一发货','点击解锁'];
  for(const name of [...primary,'付款特殊处理','异常订单不锁工号','店员补差','添加快递费','修改运单号','查看渠道政策','打印实物码','打印条码','AI机器人追溯','提交投诉','状态回退','退货退款(订单作废)','业务豁免选项']) {
    if (name === '推送' && !showPush) continue;
    const toolBtn = button(name,primary.includes(name)?'':name==='AI机器人追溯'?'green':['状态回退','退货退款(订单作废)'].includes(name)?'gray':'white', name === '推送' ? pushCurrentOrder : undefined);
    if (name === '推送' && row._pushBlockedReason) {
      toolBtn.classList.add('jxy-btn-disabled');
      toolBtn.title = row._pushBlockedReason;
      toolBtn.onclick = () => showPrototypeMessage(row._pushBlockedReason, 'warning');
    }
    tools.append(toolBtn);
  }
  body.append(tools);
  const info=document.createElement('section');info.className='detail-info';
  function group(name, columns) {
    const section=document.createElement('section');section.className='detail-info-group';
    const heading=document.createElement('div');heading.className='detail-group-name';heading.textContent=name;section.append(heading);
    const grid=document.createElement('div');grid.className='detail-info-grid';
    for(const names of columns) {
      const col=document.createElement('div');
      for(const field of names) {
        const item=document.createElement('div');item.className='detail-field';
        const label=document.createElement('span');label.textContent=field+'：';
        const value=document.createElement('span');
        const aliases={'门店名称':'门店','店员姓名':'店员','门店电话':'店员电话','订单编号':'订单号','订单条码':'条码','第三方单号':'第三方单号','订单日期':'下单时间','原IMEI':'原始IMEI号','手机型号':'机型名称','订单备注':'追责备注','成交价格':'成交价','前端检测价':'前端检测价','回收总价':'回收总价'};
        value.textContent=row[aliases[field]||field]??'—';
        if(['审核记录','极简模式'].includes(field)){const link=button('点击查看','detail-link',()=>pending(field));value.replaceChildren(link);}
        item.append(label,value);col.append(item);
      }
      grid.append(col);
    }
    section.append(grid);info.append(section);
  }
  group('门店信息',[['门店名称'],['店员姓名'],['门店电话'],['单位'],[]]);
  group('订单信息',[
    ['ID','三方原始单号','到仓日期','顾客估价','新检测等级','IMEI','店员发货','审核记录','申诉状态','极简模式'],
    ['订单编号','订单日期','当前位置','门店估价','差错级别','原IMEI','收货单号','扩展信息','议价难度','原快递单号'],
    ['订单条码','更新日期','箱码','后端检测价','成交价格','订单备注','身份证号','销售标签','回收单类型','初始产线'],
    ['实物码','订单状态','箱名','前端检测价','回收总价','机器数量','包裹附件','平台ID','支付宝交易流水号','业务订单类型'],
    ['第三方单号','检测人员','箱内码','检测级别','手机型号','发货单号','付款状态','退款金额','线上简易估价','IMEI2']
  ]);
  group('客户信息',[['订单类型','收款方式'],['订单来源','收款账户'],['顾客姓名'],['顾客电话'],['碎屏保障服务活动抵扣券码']]);
  body.append(info);
  for (const name of ['收货仓库','图片信息','回收映射报告','新检测模板报告','线下订单需发放奖励及服务费政策（绿色为执行的政策）','5.0盈利成本政策（绿色为执行的政策）','日志信息（'+row['订单号']+'）','付款详细信息','增值业务付款详细信息','优惠券信息','特殊固定增值']) {
    const section=document.createElement('details');section.className='detail-section';
    const summary=document.createElement('summary');summary.textContent=name;
    section.append(summary);
    if (name === '付款详细信息' && row['归属渠道'] === '九讯云（采货侠）') {
      section.open = true;
      const wrap = document.createElement('div');
      wrap.style.padding = '10px 12px';
      const tip = document.createElement('p');
      tip.className = 'jxy-field-hint';
      tip.style.marginBottom = '8px';
      tip.textContent = '九讯云回调 auditResult=3（同意追差-已结算）/ auditResult=5（退机-已结算）后，自动插入店员补差金额记录并重算回收总价：';
      const tbl = document.createElement('table');
      tbl.className = 'jxy-detail-log-table';
      tbl.innerHTML = `
        <thead>
          <tr><th>款项类型</th><th>付款方向</th><th>金额（元）</th><th>关联平台/单号</th><th>结算时间</th><th>状态说明</th></tr>
        </thead>
        <tbody>
          <tr><td>首笔回收款</td><td>支出</td><td>￥2,500.00</td><td>${row['采货侠单号'] || 'CHX20261201008'}</td><td>2026-12-01 10:15:00</td><td>原订单成交打款</td></tr>
          <tr style="background:#f0f9eb;font-weight:600"><td>店员补差（九讯云追差结算）</td><td>冲抵/追回</td><td>-￥100.00</td><td>recycleOrderId: ${row['采货侠回收单ID'] || '9800120261201008'}</td><td>${row['结算时间'] || '2026-12-01 16:40:12'}</td><td>auditResult=3 自动写入，同步更新订单回收价格为 ￥2,400.00</td></tr>
        </tbody>`;
      wrap.append(tip, tbl);
      section.append(wrap);
    } else {
      const note=document.createElement('p');note.textContent='截图未展示本区内容，待补充现网资料。';
      section.append(note);
    }
    body.append(section);
  }
  dialog.append(header,body);document.body.append(dialog);dialog.showModal();close.focus();
}

function createOrderAfterSalesRules() {
  const rules = document.createElement('section');
  rules.className = 'detail-rules detail-rules-example';
  rules.setAttribute('aria-label', '三方售后规则（演示数据）');
  rules.innerHTML = `
    <header class="detail-rules-heading">
      <h3>三方售后规则</h3>
      <button type="button" class="detail-rules-link" aria-expanded="false" aria-controls="detail-rules-preview-hint">查看完整三方售后规则</button>
    </header>
    <p id="detail-rules-preview-hint" class="muted" hidden>完整规则的查看方式待核对。</p>
    <p>申请时间：2026-12-01 14:15:15</p>
    <p>重大差错：显示不正常；漏液或线条</p>
    <p>售后时效：签收待验机（state=76）且不超过采货侠追差截止时间（tracingAllowLimit）
      <span class="detail-rules-deadline">截止时间：2026-12-03 18:00:00 <strong class="detail-supported">（时效内）</strong></span>
    </p>
    <p>申诉规则：拒绝追差且 appeal=true 时允许在 appealDeadline 前发起申诉（optType=2）</p>
    <p>售后范围：屏幕与显示；外观与边框；功能与主板 <span class="detail-supported">（支持）</span></p>`;
  const link = rules.querySelector('.detail-rules-link');
  const hint = rules.querySelector('#detail-rules-preview-hint');
  link.onclick = () => {
    hint.hidden = !hint.hidden;
    link.setAttribute('aria-expanded', String(!hint.hidden));
  };
  return rules;
}
