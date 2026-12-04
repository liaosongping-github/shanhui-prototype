// v1.5 订单追责：继承 v1.3 全部能力，按追责对接流程图实现九讯云（采货侠）发起追差、补差、退货与驳回全流程交互。
const fields = '归属渠道|采货侠单号|采货侠回收单ID|采货侠审核结果|实际追差金额|申诉截止时间|条码|代理商|处理状态|极简订单类型|单位|门店省|闪回省|客户|门店|店员|店员电话|机型名称|追责原因|成交价|前端检测价|前端检测价差|重大差错价差|实际差错价|第三方单号|三方原始单号|原始IMEI号|门店第三方编码|追责业务类型|订单号|下单时间|进入追责时间|签收时间|拆包监控-选填|三方议价金额|差错金额追回状态|是否明星机|是否优质订单|三方保价兜底|申诉原因|渠道类型|核算单位|手动检测方式|订单状态|闲鱼订单类型|追责类型|触发规则|三星后付费订单|仓位名称|是否极简订单|极简买家|追责备注|预估价|重大差错项|差异明细项|重大差错附件|上次操作时间|申诉状态|下单方式|申诉图片|渠道人员驳回图片|渠道人员驳回原因|驳回详情原因|终审判责人|审核人|审核时间|处理人|处理时间|售后工单单号|售后检测人员|主单号|业务类型|售后标签'.split('|');
let columns = fields.slice();
const selected = new Set();
const columnWidths = new Map();

function configureColumnWidths() {
  const specialWidths = {
    '归属渠道': 130,
    '采货侠单号': 155,
    '采货侠回收单ID': 160,
    '采货侠审核结果': 175,
    '实际追差金额': 115,
    '申诉截止时间': 160,
    '条码': 155
  };
  configurePrototypeTableColumns(document.querySelector('.table-scroll table'), [
    { key: '选择', width: 44, minWidth: 44 },
    { key: '操作', width: 600, minWidth: 600 },
    ...columns.map(key => ({ key, width: specialWidths[key] || 140, minWidth: 44 }))
  ], columnWidths);
}

const filterOptions = {
  归属渠道: ['九讯云（采货侠）', '小算盘', '闲鱼', '小米零售通', '其他'],
  订单状态: '签收待验机|暂停收货|回收完成|退机中|已作废|异常状态|已退还|估价|待上传图片|客户提交|立即回收|已上门|收货拆包|发货提醒|待议价|待退还|已入库（此状态已弃用）|待入库|追责-待入库|追责判断|待追责|待审核|已入库|待发货|已销售|其他出库|销售结算|上门中|物流异常|待复检|待检测确定|待议价确认|预订单|询价中|待确认|预约待回收|待退货退款|待验机|快速询价状态|待退款|待toc复检'.split('|'),
  处理状态: ['待审核', '待处理', '已完成', '待复核', '已关闭'],
  追责类型: ['回收追责', '售后追责', '协助追差'],
  订单类型: ['正常订单', '保值订单', '九讯云竞价平台', '繁星竞价平台', 'vivo竞价平台', '苏宁竞价平台'],
  闲鱼订单类型: ['闲鱼兜底', '闲鱼追责'],
  核算单位: ['深圳闪回科技有限公司', '赣州闪回科技有限公司', '深圳天海优品科技有限公司', '深圳闪吉科技有限公司', '深圳闪新软件技术服务有限公司', 'Shanhui Technology Holding Limited', '浙江闪回科技有限公司'],
  追责业务类型: ['闪回-追责', '闪回-回收商追责', '回收商-追责', '回收商-追责-荣耀垫付'],
  是否优质订单: ['是', '否'],
  三方保价兜底: ['是', '否']
};

const unitTree = [{
  label: '深圳闪回科技有限公司',
  expanded: true,
  children: [
    { label: '闪回华强1号店', hasHiddenChildren: true },
    { label: '柜台销售109' },
    { label: '回收事业部', hasHiddenChildren: true },
    { label: 'ID锁仓' },
    { label: '测试组织单位' }
  ]
}];
const multipleFilters = new Set(['归属渠道', '订单状态', '处理状态', '追责类型', '订单类型', '追责业务类型']);

const jxyPresetRows = [
  {
    '订单号': 'DEMO-001',
    '条码': 'CB2026120191193-001',
    '归属渠道': '九讯云（采货侠）',
    '代理商': '小米零售通（1001）',
    '采货侠单号': 'CHX20261201001',
    '采货侠回收单ID': '9800120261201001',
    '采货侠审核结果': '待推送追差',
    '实际追差金额': '—',
    '申诉截止时间': '—',
    '处理状态': '待审核',
    '订单状态': '签收待验机',
    '机型名称': 'Xiaomi 14 Pro 16G+512G',
    '成交价': '2500.00',
    '回收总价': '2500.00',
    '实际差错价': '￥120.00',
    '重大差错项': '屏幕与显示 / 内屏漏液',
    '追责原因': '签收拆包验机发现内屏右上角漏液黑斑，原报告未记录',
    '售后工单单号': 'SRO20261201001',
    '_jxyLogScenario': '九讯云-补差流程'
  },
  {
    '订单号': 'DEMO-002',
    '条码': 'CB2026120191193-002',
    '归属渠道': '九讯云（采货侠）',
    '代理商': '小米零售通（1001）',
    '采货侠单号': 'CHX20261201002',
    '采货侠回收单ID': '9800120261201002',
    '采货侠审核结果': '退机-待结算',
    '实际追差金额': '—',
    '申诉截止时间': '—',
    '处理状态': '待复核',
    '订单状态': '签收待验机',
    '机型名称': 'Redmi K70 Pro 12G+256G',
    '成交价': '1850.00',
    '回收总价': '1850.00',
    '实际差错价': '￥120.00',
    '重大差错项': '屏幕与显示 / 内屏漏液',
    '追责原因': '内屏漏液差异，九讯云审核结果为退机，请线下沟通退机地址后复核录入',
    '九讯云备注': '实物内屏存在漏液争议，审核结果为退机，请填写退机地址安排寄回。',
    '售后工单单号': 'SRO20261201002',
    '_reviewDefaultScenario': '九讯云退机',
    '_jxyLogScenario': '九讯云-退货流程'
  },
  {
    '订单号': 'DEMO-003',
    '条码': 'CB2026120191193-003',
    '归属渠道': '九讯云（采货侠）',
    '代理商': '小米零售通（1001）',
    '采货侠单号': 'CHX20261201003',
    '采货侠回收单ID': '9800120261201003',
    '采货侠审核结果': '拒绝追差',
    '实际追差金额': '￥0.00',
    '申诉截止时间': '2026-12-04 18:00:00',
    '处理状态': '待复核',
    '订单状态': '签收待验机',
    '机型名称': 'iPhone 15 Pro 256G',
    '成交价': '4980.00',
    '回收总价': '4980.00',
    '实际差错价': '￥150.00',
    '重大差错项': '外观与边框 / 后盖划痕',
    '追责原因': '后盖明显划痕，九讯云首次拒绝追差，允许在截止时间前修改后重新推送',
    '九讯云备注': '报价质检报告已记录后盖细微划痕，举证角度不清晰，档位差异不存在。',
    '_reviewDefaultScenario': '九讯云拒绝',
    '_jxyAppealExpired': false,
    '_jxyLogScenario': '九讯云-驳回重推'
  },
  {
    '订单号': 'DEMO-004',
    '条码': 'CB2026120191193-004',
    '归属渠道': '九讯云（采货侠）',
    '代理商': '小米零售通（1001）',
    '采货侠单号': 'CHX20261201004',
    '采货侠回收单ID': '9800120261201004',
    '采货侠审核结果': '拒绝追差',
    '实际追差金额': '￥0.00',
    '申诉截止时间': '2026-12-01 14:00:00',
    '处理状态': '待复核',
    '订单状态': '签收待验机',
    '机型名称': 'Xiaomi 13 Ultra 16G+512G',
    '成交价': '3100.00',
    '回收总价': '3100.00',
    '实际差错价': '￥100.00',
    '重大差错项': '外观与边框 / 边框磕碰',
    '追责原因': '九讯云拒绝追差且不允许申诉，需按不追责关闭',
    '九讯云备注': '复判维持原判结果，不支持继续申诉。',
    '_reviewDefaultScenario': '九讯云拒绝',
    '_jxyAppealExpired': true,
    '_jxyLogScenario': '九讯云-驳回不追责'
  },
  {
    '订单号': 'DEMO-005',
    '条码': 'CB2026120191193-005',
    '归属渠道': '九讯云（采货侠）',
    '代理商': '小米零售通（1001）',
    '采货侠单号': 'CHX20261201005',
    '采货侠回收单ID': '9800120261201005',
    '采货侠审核结果': '同意补差-待结算',
    '申请追差金额': '￥120.00',
    '实际追差金额': '￥100.00',
    '申诉截止时间': '—',
    '处理状态': '待处理',
    '订单状态': '签收待验机',
    '机型名称': 'OPPO Find X7 12G+256G',
    '成交价': '2300.00',
    '回收总价': '2300.00',
    '实际差错价': '￥120.00',
    '重大差错项': '屏幕与显示 / 屏幕划痕',
    '追责原因': '屏幕重度划痕，九讯云已同意补差 ￥100.00，等待线下退款结算',
    '_jxyLogScenario': '九讯云-补差流程'
  },
  {
    '订单号': 'DEMO-006',
    '条码': 'CB2026120191193-006',
    '归属渠道': '九讯云（采货侠）',
    '代理商': '小米零售通（1001）',
    '采货侠单号': 'CHX20261201006',
    '采货侠回收单ID': '9800120261201006',
    '采货侠审核结果': '同意补差-已结算',
    '申请追差金额': '￥120.00',
    '实际追差金额': '￥100.00',
    '处理方式': '店员补差',
    '结算时间': '2026-12-01 16:40:12',
    '申诉截止时间': '—',
    '处理状态': '已完成',
    '订单状态': '回收完成',
    '机型名称': 'iPhone 14 Pro Max 256G',
    '成交价': '2500.00',
    '回收总价': '2400.00',
    '实际差错价': '￥120.00',
    '重大差错项': '屏幕与显示 / 屏幕显示色差',
    '追责原因': '屏幕显示色差，我方申请追差 120.00 元，九讯云核定补差结算 100.00 元',
    '_jxyPaymentType': 'compensation',
    '_jxyLogScenario': '九讯云-补差流程'
  },
  {
    '订单号': 'DEMO-007',
    '条码': 'CB2026120191193-007',
    '归属渠道': '九讯云（采货侠）',
    '代理商': '小米零售通（1001）',
    '采货侠单号': 'CHX20261201007',
    '采货侠回收单ID': '9800120261201007',
    '采货侠审核结果': '退机-已结算',
    '申请追差金额': '￥120.00',
    '实际追差金额': '￥1850.00',
    '处理方式': '退回门店',
    '退机地址': '张先生 / 138****8800 / 广东省深圳市南山区科技园退机收货点',
    '结算时间': '2026-12-02 15:20:00',
    '申诉截止时间': '—',
    '处理状态': '已完成',
    '订单状态': '已退还',
    '机型名称': 'Honor Magic6 16G+256G',
    '成交价': '1850.00',
    '回收总价': '0.00',
    '实际差错价': '￥120.00',
    '重大差错项': '功能与主板 / 摄像头黑斑',
    '追责原因': '摄像头黑斑差异，已寄件退还并完成退机退款结算',
    '_jxyPaymentType': 'return',
    '_jxyLogScenario': '九讯云-退货流程'
  },
  {
    '订单号': 'DEMO-008',
    '条码': 'CB2026120191193-008',
    '归属渠道': '九讯云（采货侠）',
    '代理商': '小米零售通（1001）',
    '采货侠单号': 'CHX20261201008',
    '采货侠回收单ID': '9800120261201008',
    '采货侠审核结果': '待推送追差',
    '实际追差金额': '—',
    '申诉截止时间': '—',
    '处理状态': '待审核',
    '订单状态': '回收完成',
    '机型名称': 'vivo X100 12G+256G',
    '成交价': '2450.00',
    '回收总价': '2450.00',
    '实际差错价': '￥90.00',
    '重大差错项': '外观与边框 / 边框磕碰',
    '_pushBlockedReason': '该回收单已确认收货，不支持发起追差',
    '_jxyLogScenario': '九讯云-补差流程'
  }
];

const records = Array.from({length: 500}, (_, i) => {
  const row = Object.fromEntries(fields.map(name => [name, '—']));
  Object.assign(row, {
    '归属渠道': i % 3 === 0 ? '小算盘' : '闲鱼',
    '极简订单类型': '演示类型',
    '单位': i % 2 ? '演示仓乙' : '演示仓甲',
    '门店省': i % 2 ? '浙江省' : '广东省',
    '闪回省': '广东省',
    '条码': `DEMO-BAR-${String(i + 1).padStart(3, '0')}`,
    '代理商': '演示代理商',
    '客户': '演示客户',
    '门店': `演示门店${i + 1}`,
    '店员': '演示店员',
    '店员电话': '138****0000',
    '机型名称': '演示机型',
    '订单号': `DEMO-${String(i + 1).padStart(3, '0')}`,
    '处理状态': '待审核',
    '订单状态': '演示状态',
    '下单时间': '2026-12-01 10:00:00',
    '进入追责时间': '2026-12-01 12:00:00',
    '核算单位': '演示单位',
    '是否优质订单': i % 2 ? '是' : '否',
    '三方保价兜底': i % 2 ? '否' : '是',
    '审核人': '演示审核人',
    '追责业务类型': '演示业务',
    '追责类型': '演示追责类型',
    '闲鱼订单类型': '演示订单类型',
    '极简买家': '演示买家'
  });
  for (const name of Object.keys(filterOptions)) {
    if (name === '归属渠道') continue;
    const options = filterOptions[name];
    row[name] = options[i % options.length];
  }
  row['订单状态'] = ['待审核', '待确认', '预约待回收', '待退货退款'][i % 4];
  row['单位'] = unitTree[0].children[i % unitTree[0].children.length].label;
  const day = String(i % 28 + 1).padStart(2, '0');
  row['下单时间'] = `2026-11-${day} 10:00:00`;
  row['进入追责时间'] = `2026-11-${day} 12:00:00`;
  if (i < jxyPresetRows.length) {
    Object.assign(row, jxyPresetRows[i]);
  }
  return row;
});

let visible = records;
let page = 1;
let pageSize = 10;
const pagination = createPrototypePagination(document.getElementById('pagination'), {
  pageSizes: [10, 20, 50, 100],
  onChange(nextPage, nextSize, restoreFocus) {
    if (nextPage === page && nextSize === pageSize) return;
    page = nextPage;
    pageSize = nextSize;
    render();
    pagination({ total: visible.length, page, pageSize }, restoreFocus);
    document.querySelector('.table-scroll').scrollTop = 0;
  }
});

// 新增九讯云筛选项：归属渠道、采货侠单号、采货侠回收单ID
const filterLines = [
  ['归属渠道', '采货侠单号', '采货侠回收单ID', '处理状态'],
  ['单位', '订单号', '条码', '订单状态'],
  ['追责类型', '订单类型', '闲鱼订单类型', '联系电话'],
  ['开始时间', '结束时间', '进入追责开始时间', '进入追责结束时间'],
  ['核算单位', '追责业务类型', '是否优质订单', '三方保价兜底'],
  ['极简买家', '审核人']
];
const textFields = ['订单号', '条码', '联系电话', '极简买家', '审核人', '采货侠单号', '采货侠回收单ID'];
const inputs = {};
for (const names of filterLines) {
  const line = document.createElement('div');
  line.className = 'filter-line';
  for (const name of names) {
    const isText = textFields.includes(name);
    const field = document.createElement(isText ? 'label' : 'div');
    field.className = 'filter-field';
    field.append(document.createTextNode(name));
    if (isText) {
      const input = document.createElement('input');
      if (name === '采货侠单号' || name === '采货侠回收单ID') input.placeholder = '请输入' + name;
      inputs[name] = input;
      field.append(input);
    } else {
      const control = name.includes('时间') ? prototypeFilters.date(name) : prototypeFilters.choice({
        name,
        options: filterOptions[name],
        tree: name === '单位' ? unitTree : undefined,
        multiple: multipleFilters.has(name),
        initial: []
      });
      inputs[name] = control;
      field.append(control.element);
    }
    line.append(field);
  }
  document.getElementById('filter-fields').append(line);
}

const actions = [['查询',''],['表头排序','orange'],['⬇ 导出','gray'],['⬇ 导出全部','gray'],['新增追责','green'],['追责撤回','red'],['⬆ 导入强制追责单','gray'],['☁ 模板','white'],['⬆ 导入差错价','gray'],['☁ 模板','white'],['⬆ 导入追责原因','gray'],['☁ 模板','white'],['⬆ 资金池批量追责','gray'],['☁ 模板','white'],['⬆ 手工导入追责单','gray'],['☁ 模板','white'],['⬆ 导入店员补差','gray'],['☁ 模板','white'],['⬆ 导入不追责','gray'],['☁ 模板','white']];
function pending(title) {
  const p = document.createElement('p');
  p.textContent = '该操作的弹窗、字段、权限和提交规则尚未提供，等待截图或操作说明后复刻。当前为本地演示。';
  showPrototypeDialog(title + ' · 待核实', p);
}

mountPrototypeHeader(document.querySelector('.boss-top'), {
  onAction: pending,
  units: ['深圳闪回科技有限公司','闪回华强1号店','柜台销售109','回收事业部','顺丰检测中心-停用','闪回收总仓','异常到货仓','追责仓','闪回华强3号店','借机仓','转转2.0售后退货仓','转转质检仓']
});

for (const [name, color] of actions) {
  const b = document.createElement('button');
  b.textContent = name;
  b.className = color;
  b.type = name === '查询' ? 'submit' : 'button';
  if (name === '表头排序') b.onclick = editColumns;
  else if (name !== '查询') b.onclick = () => pending(name);
  document.getElementById('toolbar').append(b);
}
const batchPush = document.createElement('button');
batchPush.type = 'button'; batchPush.textContent = '批量推送'; batchPush.id = 'batch-push'; batchPush.dataset.change = 'C02';
batchPush.onclick = openBatchPush;
document.getElementById('toolbar').append(batchPush);

function openBatchPush() {
  const content = document.createElement('div');
  const count = document.createElement('p'); count.textContent = '已选订单 ' + selected.size + ' 条';
  const roles = document.createElement('div'); roles.className = 'accountability-options'; roles.dataset.change = 'C02';
  for (const role of ['推送城市经理&省经理','推送客户负责人','推送店长','推送店员']) {
    const label = document.createElement('label'); const check = document.createElement('input');
    check.type = 'checkbox'; check.checked = true; check.value = role;
    label.append(check, document.createTextNode(role)); roles.append(label);
  }
  content.append(count, roles);
  openPrototypeModal({title:'批量推送',content,width:660,onConfirm(modal) {
    if (!selected.size) { modal.setMessage('请先勾选需要推送的订单'); return false; }
    if (!roles.querySelector('input:checked')) { modal.setMessage('请至少选择一个推送角色'); return false; }
    showPrototypeMessage('推送追责订单成功（模拟）'); return true;
  }});
}

function render() {
  const offset = (page - 1) * pageSize;
  const pageRows = visible.slice(offset, offset + pageSize);
  const header = document.createElement('tr');
  const checkHead = document.createElement('th');
  const all = document.createElement('input');
  all.type = 'checkbox';
  all.className = 'check';
  all.setAttribute('aria-label', '选择当前页');
  all.disabled = !pageRows.length;
  all.checked = pageRows.length > 0 && pageRows.every(row => selected.has(row['订单号']));
  all.indeterminate = !all.checked && pageRows.some(row => selected.has(row['订单号']));
  all.onchange = () => {
    for (const row of pageRows) {
      if (all.checked) selected.add(row['订单号']);
      else selected.delete(row['订单号']);
    }
    render();
  };
  checkHead.append(all);
  header.append(checkHead);
  for (const name of ['操作', ...columns]) {
    const th = document.createElement('th');
    th.textContent = name;
    header.append(th);
  }
  document.getElementById('head').replaceChildren(header);
  const body = document.getElementById('rows');
  body.replaceChildren();
  for (const row of pageRows) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    const c = document.createElement('input');
    c.type = 'checkbox';
    c.className = 'check';
    c.checked = selected.has(row['订单号']);
    c.setAttribute('aria-label', '选择 ' + row['订单号']);
    c.onchange = () => {
      if (c.checked) selected.add(row['订单号']);
      else selected.delete(row['订单号']);
      render();
    };
    td.append(c);
    tr.append(td);

    const ops = document.createElement('td');
    const status = row['处理状态'];
    const canPush = status === '待处理' || status === '待审核';
    const canReview = status === '待复核';
    const canHandle = canPush || canReview;
    const rowActions = [
      ['查看明细', () => openOrderDetails(row, {onPush: openSinglePush, onReview: openOrderReview, showPush: canPush, showAccountability: canHandle})]
    ];
    if (canHandle) rowActions.push(['追责处理', () => openAccountability(row), 'C01']);
    rowActions.push(
      ['追责备注', () => pending('追责备注 / ' + row['订单号'])],
      ['日志', () => openOrderLog(row)]
    );
    if (canPush) rowActions.push(['推送', () => {
      if (row._pushBlockedReason) {
        showPrototypeMessage(row._pushBlockedReason, 'warning');
        return;
      }
      openSinglePush(row);
    }, 'C03', Boolean(row._pushBlockedReason)]);
    if (canReview) rowActions.push(['复核', () => openOrderReview(row), 'C04']);
    if (['待审核', '待复核', '已完成', '已关闭'].includes(status)) {
      rowActions.push(['追责详情', () => openAccountabilityDetails(row)]);
    }

    for (const [label, handler, change, blocked] of rowActions) {
      const button = document.createElement('button');
      button.textContent = label;
      if (change) button.dataset.change = change;
      if (change === 'C01') button.className = 'outline';
      if (change === 'C04') button.className = 'orange';
      if (blocked) {
        button.classList.add('jxy-btn-disabled');
        button.title = row._pushBlockedReason;
        button.setAttribute('aria-disabled', 'true');
      }
      button.onclick = handler;
      ops.append(button);
    }
    tr.append(ops);
    for (const name of columns) {
      const cell = document.createElement('td');
      cell.textContent = row[name];
      cell.title = row[name];
      tr.append(cell);
    }
    body.append(tr);
  }
  if (!visible.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = columns.length + 2;
    td.textContent = '暂无符合条件的模拟记录，请调整筛选条件';
    tr.append(td);
    body.append(tr);
  }
  configureColumnWidths();
  document.getElementById('count').textContent = selected.size ? '已选 ' + selected.size + ' 条' : '';
}

document.getElementById('query-form').onsubmit = e => {
  e.preventDefault();
  for (const pair of [['开始时间','结束时间'],['进入追责开始时间','进入追责结束时间']]) {
    if (inputs[pair[0]].value && inputs[pair[1]].value && inputs[pair[0]].value > inputs[pair[1]].value) {
      document.getElementById('result-note').textContent = '开始时间应早于或等于结束时间（演示校验）';
      return;
    }
  }
  visible = records.filter(row => Object.entries(inputs).every(([key, input]) => {
    if (input.values) {
      const values = input.values;
      if (!values.length) return true;
      if (key === '单位' && values.includes(unitTree[0].label)) {
        return unitTree[0].children.some(unit => unit.label === row[key]);
      }
      return values.includes(row[key]);
    }
    const value = input.value.trim();
    if (!value) return true;
    if (key.includes('时间')) {
      const date = row[key.startsWith('进入追责') ? '进入追责时间' : '下单时间'].slice(0, 10);
      return key.includes('结束') ? date <= value : date >= value;
    }
    const name = key === '联系电话' ? '店员电话' : key;
    return String(row[name] || '').includes(value);
  }));
  page = 1;
  selected.clear();
  document.getElementById('result-note').textContent = '查询已完成 · 本地模拟筛选；真实筛选口径待核实';
  render();
  pagination({ total: visible.length, page, pageSize });
  document.querySelector('.table-scroll').scrollTop = 0;
};

function editColumns() {
  const box = document.createElement('div');
  const note = document.createElement('p');
  note.textContent = '演示交互，真实排序弹窗待核实。上下移动调整当前预览；刷新后恢复原始字段顺序。';
  box.append(note);
  const list = document.createElement('div');
  box.append(list);
  function draw() {
    list.replaceChildren();
    columns.forEach((name, index) => {
      const row = document.createElement('div');
      row.className = 'column-row';
      const label = document.createElement('label');
      label.textContent = `${index + 1}. ${name}`;
      row.append(label);
      for (const [text, delta] of [['上移', -1], ['下移', 1]]) {
        const b = document.createElement('button');
        b.textContent = text;
        b.disabled = index + delta < 0 || index + delta >= columns.length;
        b.onclick = () => {
          [columns[index], columns[index + delta]] = [columns[index + delta], columns[index]];
          draw();
          render();
        };
        row.append(b);
      }
      list.append(row);
    });
  }
  draw();
  showPrototypeDialog('表头排序 · 演示', box);
}
document.getElementById('favorite').onclick = e => {
  e.preventDefault();
  e.currentTarget.textContent = e.currentTarget.textContent.includes('已收藏') ? '☆ 收藏' : '★ 已收藏（本次演示）';
};
render();
pagination({ total: visible.length, page, pageSize });

function openAccountability(row) {
  const content = document.createElement('div');
  const options = document.createElement('div'); options.className = 'accountability-options'; options.dataset.change = 'C01';
  const labels = ['退回门店','不结算服务费','扣服务费','店员补差','不追责','免责不结服务费','免责结服务费','扣门店服务费','追责不扣服务费','客户免责额度','SAAS追责','先行退三方'];
  for (const name of labels) {
    const label = document.createElement('label'); const input = document.createElement('input');
    input.type = 'checkbox'; input.value = name;
    input.disabled = false;
    label.append(input, document.createTextNode(name)); options.append(label);
  }
  const remark = document.createElement('label'); remark.className = 'accountability-remark';
  remark.textContent = '备注：'; const textarea = document.createElement('textarea'); textarea.rows = 2; remark.append(textarea);
  content.append(options, remark);
  openPrototypeModal({title: '追责处理', content, width: 1050, onConfirm() {
    return true;
  }});
}

function getJxyLogScenarios() {
  return {
    '九讯云-补差流程': [
      ['演示操作员', '推送追责单至九讯云\n追差类型：屏幕与显示 / 屏幕显示色差 ｜ 申请追差金额：￥120.00\n追责单状态：待审核 → 待处理', '2026-12-01 14:20:00'],
      ['九讯云（转转）', '追差审核结果：审核中\n追责单状态保持「待处理」', '2026-12-01 14:25:10'],
      ['九讯云（转转）', '追差审核结果：同意补差-待结算\n实际追差金额：￥100.00\n运营备注：核实存在屏幕色差，同意补差 100 元，等待线下退款', '2026-12-01 15:10:05'],
      ['九讯云（转转）', '追差审核结果：同意补差-已结算\n实际追差金额：￥100.00\n运营备注：线下补差退款已完成', '2026-12-01 16:40:15'],
      ['系统', '补差结算完成处理\n追责单状态：待处理 → 已完成 ｜ 处理方式：店员补差 ｜ 补差金额：￥100.00\n回收订单-付款明细插入补差明细，并更新回收订单回收金额为 ￥2400.00', '2026-12-01 16:40:15']
    ],
    '九讯云-退货流程': [
      ['演示操作员', '推送追责单至九讯云\n追差类型：屏幕与显示 / 内屏漏液/黑斑/线条 ｜ 申请追差金额：￥120.00\n追责单状态：待审核 → 待处理', '2026-12-01 11:00:00'],
      ['九讯云（转转）', '追差审核结果：审核中\n追责单状态保持「待处理」', '2026-12-01 11:10:00'],
      ['九讯云（转转）', '追差审核结果：退机-待结算\n运营备注：内屏漏液差异审核为退机，请填写退机地址安排寄回\n追责单状态：待处理 → 待复核', '2026-12-01 11:30:00'],
      ['演示操作员', '复核并填写退机地址\n收货人：张先生 ｜ 联系电话：138****8800 ｜ 退机地址：广东省深圳市南山区科技园退机收货点\n追责单状态：待复核 → 待处理 ｜ 已生成退货处理单（CR20261201001） ｜ 回收订单状态更为「待退还」', '2026-12-01 11:45:00'],
      ['仓库操作员', '退货处理单（CR20261201001）寄件退还\n寄回快递单号：SF9876543210（由客服线下发给九讯云跟进退款）', '2026-12-01 16:00:00'],
      ['九讯云（转转）', '追差审核结果：退机-已结算\n运营备注：退机签收并已完成线下退款', '2026-12-02 15:20:00'],
      ['系统', '退机结算完成处理\n追责单状态：待处理 → 已完成 ｜ 处理方式：退回门店\n回收订单-付款明细插入退货退款明细，并更新回收订单回收金额', '2026-12-02 15:20:00']
    ],
    '九讯云-驳回重推': [
      ['演示操作员', '推送追责单至九讯云\n追差类型：外观与边框 / 后盖碎裂/明显划痕 ｜ 申请追差金额：￥150.00\n追责单状态：待审核 → 待处理', '2026-12-01 13:00:00'],
      ['九讯云（转转）', '追差审核结果：拒绝追差\n是否允许申诉：允许 ｜ 申诉截止时间：2026-12-04 18:00:00\n运营备注：举证角度不清晰，档位差异不存在\n追责单状态：待处理 → 待复核', '2026-12-01 13:40:00'],
      ['演示操作员', '复核操作：修改追责单并重新推送（申诉）\n调整申请追差金额为 ￥120.00，补充清晰图片及视频凭证\n追责单状态：待复核 → 待处理', '2026-12-01 14:15:00'],
      ['九讯云（转转）', '追差审核结果：审核中', '2026-12-01 14:30:00'],
      ['九讯云（转转）', '追差审核结果：同意补差-已结算\n实际追差金额：￥120.00', '2026-12-01 16:05:00'],
      ['系统', '补差结算完成处理\n追责单状态：待处理 → 已完成 ｜ 处理方式：店员补差 ｜ 补差金额：￥120.00', '2026-12-01 16:05:00']
    ],
    '九讯云-驳回不追责': [
      ['演示操作员', '推送追责单至九讯云\n追差类型：外观与边框 / 边框磕碰/掉漆变形 ｜ 申请追差金额：￥100.00\n追责单状态：待审核 → 待处理', '2026-11-30 10:00:00'],
      ['九讯云（转转）', '追差审核结果：拒绝追差\n是否允许申诉：不允许\n运营备注：复判维持原判结果，不支持继续申诉\n追责单状态：待处理 → 待复核', '2026-11-30 14:00:00'],
      ['演示操作员', '复核操作：不追责\n追责单状态：待复核 → 已关闭 ｜ 处理方式：不追责', '2026-11-30 15:10:00']
    ],
    '小算盘-补差': [
      ['演示操作员', '推送小算盘\n标题：主屏幕差异\n描述：实物主屏幕碎裂，报价时的质检报告未记录', '2026-11-25 10:00:00'],
      ['小算盘', '小算盘处理结果：已审核待补差\n补差金额：￥100.00', '2026-11-25 10:15:00'],
      ['小算盘', '小算盘处理结果：补差已支付。\n补差金额：￥100.00', '2026-11-25 10:30:00'],
      ['系统', '小算盘已支付\n状态从待处理转为已完成\n处理结果为“店员补差”', '2026-11-25 10:30:00']
    ]
  };
}

function openOrderLog(row, initialTabName) {
  const isJxy = row['归属渠道'] === '九讯云（采货侠）' || row === records[0];
  const scenarios = isJxy ? getJxyLogScenarios() : {};
  const table = document.createElement('table');
  table.style.cssText = 'width:100%;min-width:0;table-layout:fixed';
  const header = table.createTHead().insertRow();
  for (const [title, width] of [['操作人', '18%'], ['操作内容', '58%'], ['操作时间', '24%']]) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = title;
    cell.style.width = width;
    header.append(cell);
  }
  const body = table.createTBody();
  function renderLogs(sample) {
    body.replaceChildren();
    for (const log of sample) {
      const entry = body.insertRow();
      for (const text of log) {
        const cell = entry.insertCell();
        cell.textContent = text;
        cell.style.cssText = 'white-space:pre-line;overflow-wrap:anywhere;text-align:left;line-height:1.6';
      }
    }
    if (!sample.length) {
      const empty = body.insertRow().insertCell();
      empty.colSpan = 3;
      empty.textContent = '暂无日志';
      empty.style.cssText = 'text-align:center;height:60px;color:#909399';
    }
  }
  const scenarioKeys = Object.keys(scenarios);
  const preferred = initialTabName || row._jxyLogScenario;
  const activeKey = preferred && scenarios[preferred] ? preferred : (scenarioKeys[0] || '');
  renderLogs(scenarios[activeKey] || []);
  const modal = openPrototypeModal({title: '日志', content: table, width: 820});
  modal.element.querySelector('.prototype-modal-footer').style.display = 'none';
  if (scenarioKeys.length) {
    const switcher = document.createElement('div');
    switcher.className = 'single-push-switcher';
    switcher.setAttribute('aria-label', '切换日志案例');
    const panel = document.createElement('div');
    panel.className = 'single-push-panel';
    while (modal.element.firstChild) panel.append(modal.element.firstChild);
    modal.element.classList.add('single-push-modal');
    modal.element.append(switcher, panel);
    const buttons = Object.entries(scenarios).map(([name, logs]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name;
      button.onclick = () => {
        for (const tab of buttons) {
          tab.className = tab === button ? '' : 'white';
          tab.setAttribute('aria-pressed', String(tab === button));
        }
        renderLogs(logs);
        table.closest('.prototype-modal-body').scrollTop = 0;
      };
      button.className = name === activeKey ? '' : 'white';
      button.setAttribute('aria-pressed', String(name === activeKey));
      switcher.append(button);
      return button;
    });
  }
}

let calculatorPushFormSequence = 0;
function buildCalculatorPushForm(row, initial) {
  const calculator = document.createElement('div');
  const formSequence = ++calculatorPushFormSequence;
  function calculatorField(parent, caption, name, value = '', type = 'text') {
    const label = document.createElement('label');
    label.className = 'order-review-field';
    const title = document.createElement('span');
    title.className = 'is-required';
    title.textContent = caption;
    const input = document.createElement(type === 'textarea' ? 'textarea' : 'input');
    input.name = name;
    if (type === 'textarea') input.rows = 4;
    else input.type = type;
    input.required = true;
    input.value = value;
    label.append(title, input);
    parent.append(label);
    return input;
  }

  const amount = calculatorField(calculator, '申请追差金额', 'differ_price', initial?.differ_price, 'number');
  amount.step = '0.01';
  amount.min = '0';
  const dealPrice = Number(row['成交价']);
  if (Number.isFinite(dealPrice) && row['成交价'] !== '') amount.max = String(dealPrice);

  const action = (title, run) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.onclick = run;
    return button;
  };
  const value = initial?.differ_data?.[0] || {};
  const item = document.createElement('section');
  const heading = document.createElement('h3');
  heading.textContent = '差异说明及凭证';
  item.append(heading);

  function countedField(caption, name, text, limit, type) {
    const input = calculatorField(item, caption, name, text, type);
    const counter = document.createElement('small');
    counter.className = 'calculator-character-count';
    function updateCount() {
      const characters = Array.from(input.value);
      if (characters.length > limit) input.value = characters.slice(0, limit).join('');
      counter.textContent = Math.min(characters.length, limit) + '/' + limit;
    }
    input.addEventListener('input', event => { if (!event.isComposing) updateCount(); });
    input.addEventListener('compositionend', updateCount);
    const frame = document.createElement('span');
    frame.className = 'calculator-counted-control';
    input.before(frame);
    frame.append(input, counter);
    updateCount();
  }

  countedField('标题', 'title', value.title, 30, 'text');
  countedField('描述', 'remark', value.remark, 140, 'textarea');
  const evidenceTitle = document.createElement('h4');
  evidenceTitle.innerHTML = '<span style="color:#f56c6c" aria-hidden="true">* </span>凭证';
  const evidence = document.createElement('div');
  item.append(evidenceTitle, evidence);
  let evidenceIndex = 0;
  function textAction(title, run, color = '#189efa') {
    const button = action(title, run);
    button.style.cssText = 'background:none;border:0;color:' + color + ';padding:4px 0;white-space:nowrap';
    return button;
  }
  const addButton = textAction('+添加', () => addEvidence({}, true));
  function placeAddButton() {
    evidence.lastElementChild.lastElementChild.prepend(addButton);
  }
  function addEvidence(entry = {}, focusNew = false) {
    const line = document.createElement('div');
    const fieldsEl = document.createElement('div');
    fieldsEl.style.cssText = 'display:flex;align-items:center;gap:12px';
    const operations = document.createElement('div');
    operations.style.cssText = 'display:flex;justify-content:center;gap:16px;margin:4px 0 10px';
    const url = document.createElement('input');
    url.type = 'url';
    url.required = true;
    url.placeholder = '粘贴图片或视频链接';
    url.setAttribute('aria-label', url.placeholder);
    url.value = entry.url || '';
    if (url.value === '../资源/待审核售后-凭证截图.png') url.value = new URL(url.value, location.href).href;
    url.style.cssText = 'flex:1;min-width:0;padding:7px 8px;border:1px solid #dcdfe6;border-radius:4px';
    const group = 'calculator-evidence-' + formSequence + '-' + ++evidenceIndex;
    for (const [caption, kind] of [['图片', 'image'], ['视频', 'video']]) {
      const label = document.createElement('label');
      label.style.cssText = 'display:inline-flex;align-items:center;gap:4px;white-space:nowrap';
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = group;
      radio.value = kind;
      radio.required = true;
      radio.checked = entry.type === kind;
      radio.style.cssText = 'width:14px;height:14px;margin:0;flex:none';
      label.append(radio, document.createTextNode(caption));
      fieldsEl.append(label);
    }
    fieldsEl.append(url);
    if (evidence.children.length) operations.append(textAction('-删除', () => {
      const restoreFocus = operations.contains(addButton);
      line.remove();
      placeAddButton();
      if (restoreFocus) addButton.focus();
    }, '#f56c6c'));
    line.append(fieldsEl, operations);
    evidence.append(line);
    placeAddButton();
    if (focusNew) url.focus();
  }
  for (const entry of value.images?.length ? value.images : [{}]) addEvidence(entry);

  calculator.append(item);

  function calculatorPayload() {
    return {
      differ_price: amount.value,
      differ_data: [{
        title: item.querySelector('[name="title"]').value.trim(),
        remark: item.querySelector('[name="remark"]').value.trim(),
        images: Array.from(evidence.children, line => ({
          url: line.querySelector('input[type="url"]').value.trim(),
          type: line.querySelector('input:checked')?.value || ''
        }))
      }]
    };
  }
  function validate(api) {
    for (const control of calculator.querySelectorAll('input, textarea, select')) {
      if (!control.value.trim() || !control.checkValidity()) {
        api.setMessage('请检查必填项、金额、凭证链接和凭证类型');
        control.focus();
        return false;
      }
    }
    return true;
  }
  return {element: calculator, payload: calculatorPayload, validate};
}

function openSinglePush(row, detailDialog, initialMode, demoPrefillJxy = false) {
  const content = document.createElement('div');
  const key = 'prototype:orders:v1.5:single-push:' + row['订单号'];
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(key) || 'null'); } catch (_) {}

  const identity = document.createElement('section');
  identity.className = 'single-push-summary';
  identity.setAttribute('aria-label', '追责订单基础信息');
  for (const name of ['代理商', '实际差错价', '条码', '重大差错项']) {
    const item = document.createElement('div');
    const caption = document.createElement('span');
    caption.textContent = name + '：';
    const value = document.createElement('span');
    value.textContent = row[name] ?? '—';
    item.append(caption, value);
    identity.append(item);
  }

  const switcher = document.createElement('div');
  switcher.className = 'single-push-switcher';
  switcher.setAttribute('aria-label', '切换推送类型');

  const normal = document.createElement('div');
  normal.className = 'accountability-options';
  for (const role of ['推送城市经理&省经理','推送客户负责人','推送店长','推送店员']) {
    const label = document.createElement('label'), check = document.createElement('input');
    check.type = 'checkbox'; check.checked = true; check.value = role;
    label.append(check, document.createTextNode(role)); normal.append(label);
  }

  const third = document.createElement('div');
  const controls = {};
  const required = ['退差金额','售后原因','处理类型'];
  for (const name of ['退差金额','售后原因','追责原因','处理类型','全程视频链接','备注']) {
    const label = document.createElement('label'); label.style.cssText = 'display:block;margin:18px 0';
    const caption = document.createElement('span'); caption.textContent = (required.includes(name) ? '* ' : '') + name + '：';
    caption.style.cssText = 'display:block;margin-bottom:8px';
    const control = document.createElement(['追责原因','备注'].includes(name) ? 'textarea' : ['售后原因','处理类型'].includes(name) ? 'select' : 'input');
    control.style.cssText = 'box-sizing:border-box;width:100%;padding:10px;border:1px solid #dcdfe6;border-radius:4px;background:white;color:#606266';
    control.setAttribute('aria-label',name); control.required = required.includes(name);
    if (control.tagName === 'SELECT') {
      for (const [value,text] of [['','请选择'+name],['demo','演示选项（真实枚举待确认）']]) {
        const option = document.createElement('option'); option.value=value; option.textContent=text; control.append(option);
      }
    } else if (control.tagName === 'TEXTAREA') control.rows = 2;
    if (name === '退差金额') { control.type='number'; control.step='0.01'; control.min='0'; }
    if (name === '全程视频链接') control.placeholder = '请输入全程视频链接';
    if (name === '追责原因') { control.readOnly=true; control.style.background='#f5f7fa'; }
    control.value = name === '追责原因' ? (row[name] || '') : (saved?.[name] || '');
    controls[name]=control; label.append(caption,control); third.append(label);
  }

  const calculatorKey = key + ':xiaosuanpan';
  let calculatorDraft = null;
  try { calculatorDraft = JSON.parse(localStorage.getItem(calculatorKey)); } catch (_) {}
  const calculatorForm = buildCalculatorPushForm(row, calculatorDraft);
  const {element: calculator, payload: calculatorPayload} = calculatorForm;

  const jxyDraftKey = key + ':jiuxunyun';
  let jxyDraft = null;
  try { jxyDraft = JSON.parse(localStorage.getItem(jxyDraftKey)); } catch (_) {}
  if (demoPrefillJxy && !jxyDraft) jxyDraft = defaultJxySubmittedSample(row);
  const jxyContainer = document.createElement('div');
  const jxyForm = buildJxyPushForm(row, jxyDraft);
  jxyContainer.append(jxyForm.element);

  content.append(identity, normal, third, calculator, jxyContainer);

  let mode = initialMode ?? (row['归属渠道'] === '九讯云（采货侠）' ? 3 : saved ? 1 : calculatorDraft ? 2 : 0);
  const buttons = [];

  const modal = openPrototypeModal({
    title: '推送',
    content,
    width: 900,
    onConfirm(api) {
      if (mode === 0 && !normal.querySelector('input:checked')) { api.setMessage('请至少选择一个推送角色'); return false; }
      if (mode === 1) {
        for (const name of required) {
          if (!controls[name].value.trim() || !controls[name].checkValidity()) {
            api.setMessage('请填写有效的'+name); controls[name].focus(); return false;
          }
        }
        try { localStorage.removeItem(key); } catch (_) {}
      }
      if (mode === 2) {
        if (!calculatorForm.validate(api)) return false;
        try {
          localStorage.setItem(calculatorSubmittedKey(row), JSON.stringify(calculatorPayload()));
          localStorage.removeItem(calculatorKey);
        } catch (_) {}
      }
      if (mode === 3) {
        if (!jxyForm.validate(api)) return false;
        const finalData = jxyForm.payload();
        try {
          localStorage.setItem(jxySubmittedKey(row), JSON.stringify(finalData));
          localStorage.removeItem(jxyDraftKey);
        } catch (_) {}
        row['处理状态'] = '待处理';
        row['采货侠审核结果'] = '审核中';
        row['申请追差金额'] = '￥' + finalData.tracingAmountYuan;
        render();
      }
      return true;
    },
    onClose(reason) {
      if (reason !== 'confirm') return;
      const region = document.querySelector('.prototype-message-region');
      if (detailDialog?.open && region && region.parentElement !== detailDialog) {
        detailDialog.append(region);
        detailDialog.addEventListener('close', () => {
          if (region.parentElement !== detailDialog) return;
          region.replaceChildren();
          document.body.append(region);
        }, {once: true});
      }
      showPrototypeMessage(mode === 3 ? '推送追责订单成功，状态转为待处理（模拟）' : '推送追责订单成功（模拟）');
    }
  });
  modal.element.classList.add('single-push-modal');
  const panel = document.createElement('div');
  panel.className = 'single-push-panel';
  while (modal.element.firstChild) panel.append(modal.element.firstChild);
  modal.element.append(switcher, panel);

  const footer = modal.element.querySelector('.prototype-modal-footer');
  const draft = document.createElement('button');
  draft.type = 'button';
  draft.textContent = '暂存草稿';
  draft.onclick = () => {
    try {
      const data = mode === 3
        ? jxyForm.payload()
        : mode === 2
          ? calculatorPayload()
          : Object.fromEntries(Object.entries(controls).map(([name,control])=>[name,control.value]));
      const storageKey = mode === 3 ? jxyDraftKey : mode === 2 ? calculatorKey : key;
      localStorage.setItem(storageKey, JSON.stringify(data));
      modal.setMessage('草稿已暂存，未推送');
    } catch (_) { modal.setMessage('草稿保存失败，请保留当前内容后重试'); }
  };
  footer.prepend(draft);

  function update() {
    normal.hidden = mode !== 0;
    third.hidden = mode !== 1;
    calculator.hidden = mode !== 2;
    jxyContainer.hidden = mode !== 3;
    draft.hidden = mode === 0;
    buttons.forEach((button, index) => {
      button.className = (index === mode) ? '' : 'white';
      button.setAttribute('aria-pressed', String(index === mode));
    });
    modal.setMessage('');
  }
  ['非第三方', '第三方', '第三方(小算盘)', '第三方(九讯云)'].forEach((name, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.onclick = () => { mode = index; update(); };
    buttons.push(button);
    switcher.append(button);
  });
  update();
  return modal;
}

// 追责详情：对九讯云记录展示基础信息、申请与实际追差金额、审核结果、处理方式、退机地址与对应业务日志。
function openAccountabilityDetails(row) {
  const content = document.createElement('div');
  content.className = 'order-review-form';
  const identity = document.createElement('section');
  identity.className = 'single-push-summary';
  for (const name of ['代理商', '实际差错价', '条码', '重大差错项']) {
    const item = document.createElement('div');
    const sp = document.createElement('span');
    sp.textContent = name + '：';
    item.append(sp, document.createTextNode(row[name] ?? '—'));
    identity.append(item);
  }
  content.append(identity);

  if (row['归属渠道'] === '九讯云（采货侠）') {
    const compare = document.createElement('div');
    compare.className = 'jxy-amount-compare';
    const applyAmt = row['申请追差金额'] && row['申请追差金额'] !== '—' ? row['申请追差金额'] : '￥120.00';
    const auditAmt = row['实际追差金额'] && row['实际追差金额'] !== '—' ? row['实际追差金额'] : '—';
    compare.innerHTML = `
      <div class="jxy-amount-box"><span>申请追差金额</span><strong>${applyAmt}</strong></div>
      <div class="jxy-amount-box is-actual"><span>实际追差金额</span><strong>${auditAmt}</strong></div>
      <div class="jxy-amount-box"><span>当前审核结果</span><strong>${row['采货侠审核结果'] || '—'}</strong></div>`;
    content.append(compare);

    const metaSec = document.createElement('section');
    metaSec.className = 'consultation-review-section';
    const dl = document.createElement('dl');
    dl.className = 'calculator-review-summary';
    const detailPairs = [
      ['追差类型', row['重大差错项'] || '—'],
      ['处理方式', row['处理方式'] || '—'],
      ['退机地址', row['退机地址'] || '—'],
      ['结算时间', row['结算时间'] || '—'],
      ['申诉截止时间', row['申诉截止时间'] || '—'],
      ['追责原因及备注', row['追责原因'] || '—']
    ];
    for (const [k, v] of detailPairs) {
      const div = document.createElement('div');
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      div.append(dt, dd); dl.append(div);
    }
    metaSec.append(dl);
    content.append(metaSec);

    const logHeading = document.createElement('h3');
    logHeading.textContent = '追责处理日志';
    const logTable = document.createElement('table');
    logTable.className = 'jxy-detail-log-table';
    const thead = logTable.createTHead().insertRow();
    for (const colTitle of ['操作时间', '操作人', '操作内容']) {
      const th = document.createElement('th');
      th.textContent = colTitle;
      thead.append(th);
    }
    const tbody = logTable.createTBody();
    const scenarios = getJxyLogScenarios();
    const logs = (scenarios[row._jxyLogScenario] || scenarios['九讯云-补差流程'] || []).slice().reverse();
    for (const [operator, text, time] of logs) {
      const tr = tbody.insertRow();
      tr.insertCell().textContent = time;
      tr.insertCell().textContent = operator;
      tr.insertCell().textContent = text;
    }
    content.append(logHeading, logTable);
  } else {
    function field(parent, name, multiline = false, value = row[name]) {
      const label = document.createElement('label');
      label.className = 'order-review-field';
      const caption = document.createElement('span');
      caption.textContent = name + '：';
      if (['退差金额', '售后原因', '处理类型'].includes(name)) caption.className = 'is-required';
      const control = document.createElement(multiline ? 'textarea' : 'input');
      control.readOnly = true;
      control.setAttribute('aria-label', name);
      if (multiline) control.rows = 2;
      control.value = value && value !== '—' ? value : '未提供';
      label.append(caption, control); parent.append(label);
    }
    field(content, '退差金额');
    field(content, '售后原因');
    field(content, '追责原因', true);
    field(content, '追责选项');
    const cards = Array.isArray(row['追责选项明细']) ? row['追责选项明细'] : [{}];
    cards.forEach((card, index) => {
      const section = document.createElement('section'); section.className = 'order-review-card';
      const heading = document.createElement('div'); heading.className = 'order-review-card-header';
      heading.textContent = '追责选项 ' + (index + 1);
      const table = document.createElement('table');
      const header = table.createTHead().insertRow();
      for (const name of ['追责选项', '映射选项', '闲鱼选项']) {
        const th = document.createElement('th'); th.scope = 'col'; th.textContent = name; header.append(th);
      }
      const tr = table.createTBody().insertRow();
      for (const name of ['追责选项', '映射选项', '闲鱼选项']) tr.insertCell().textContent = card[name] || '未提供';
      const evidence = document.createElement('div'); evidence.className = 'order-review-evidence';
      evidence.textContent = '图片补充证据：未提供';
      section.append(heading, table, evidence);
      field(section, '视频补充证据', false, card['视频补充证据']);
      content.append(section);
    });
    field(content, '处理类型');
    field(content, '全程视频链接');
    field(content, '备注', true);
  }

  const modal = openPrototypeModal({title: '追责详情', content, width: 920});
  modal.element.classList.add('order-review-modal');
  modal.element.querySelector('.prototype-modal-footer').remove();
}

// 暴露原型状态快捷触发入口供评审与截图核验
window.__prototypeJxyDemo = {
  records,
  openPush(index = 0, prefill = false) {
    return openSinglePush(records[index], null, 3, prefill);
  },
  openReview(index = 1, scenarioName) {
    openOrderReview(records[index], scenarioName);
  },
  openDetail(index = 5) {
    openAccountabilityDetails(records[index]);
  },
  openOrderFullDetail(index = 5) {
    openOrderDetails(records[index], { onPush: openSinglePush, onReview: openOrderReview, showPush: false, showAccountability: false });
  },
  openLog(tabName = '九讯云-补差流程') {
    openOrderLog(records[0], tabName);
  }
};
