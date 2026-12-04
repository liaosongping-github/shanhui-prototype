// 回收订单查询 v1.4：按 2026-12-03 三张截图 1:1 复刻筛选区、冻结操作列与列表字段（全部采用脱敏演示数据）。
(function () {
  function pending(title) {
    const p = document.createElement('p');
    p.textContent = '该操作的弹窗、字段、权限及打印/导出规则尚未提供截图或说明，当前为本地演示。';
    showPrototypeDialog(title + ' · 待核实', p);
  }

  mountPrototypeHeader(document.querySelector('.boss-top'), {
    onAction: pending,
    units: [
      '深圳闪回科技有限公司',
      '闪回收总仓',
      '异常到货仓',
      '追责仓',
      '回收事业部',
      '闪回华强1号店'
    ]
  });

  const PRINTER_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 5.5V2.6h7.6v2.9M3.8 11.4H2.4V6.6c0-.6.5-1.1 1.1-1.1h9c.6 0 1.1.5 1.1 1.1v4.8h-1.4M4.4 9.5h7.2v4H4.4v-4Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><circle cx="11.4" cy="7.6" r="0.7" fill="currentColor"/></svg>';
  const CALENDAR_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M5 1.8v2.4M11 1.8v2.4M2 6.2h12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>';
  const CLOCK_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.8" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M8 4.8V8l2.2 1.4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const selectOptions = {
    单位: ['闪回收总仓', '深圳演示仓', '异常到货仓', '追责仓', '闪回华强1号店'],
    付款状态: ['作废', '已付款', '待付款', '已退款'],
    状态: ['已作废', '待发货', '签收待验机', '待入库', '已入库', '回收完成', '待退还', '已退还'],
    核算单位: ['深圳闪回科技有限公司', '赣州闪回科技有限公司', '浙江闪回科技有限公司', '深圳天海优品科技有限公司']
  };

  // 按截图 1 精确还原六行筛选布局
  const filterRows = [
    [
      { label: '单位', name: '单位', type: 'select' },
      { label: '门店名称', name: '门店名称', type: 'text' },
      { label: '第三方单号', name: '第三方单号', type: 'text' },
      { label: '三方原始单号', name: '三方原始单号', type: 'text' }
    ],
    [
      { label: '订单号', name: '订单号', type: 'text' },
      { label: '客户姓名', name: '客户姓名', type: 'text' },
      { label: '联系电话', name: '联系电话', type: 'text' },
      { label: '条码', name: '条码', type: 'text' }
    ],
    [
      { label: '实物码', name: '实物码', type: 'text' },
      { label: '快递单号', name: '快递单号', type: 'text' },
      { label: '地址信息', name: '地址信息', type: 'text' },
      { label: 'IMEI', name: 'IMEI', type: 'text' }
    ],
    [
      { label: '手机型号', name: '手机型号', type: 'text' },
      { label: '检测详情', name: '检测详情', type: 'text' },
      { label: '付款状态', name: '付款状态', type: 'select' },
      { label: '状态', name: '状态', type: 'select' }
    ],
    [
      { label: '开始时间', name: '开始时间', type: 'date' },
      { label: '结束时间', name: '结束时间', type: 'date' },
      { label: '平台ID', name: '平台ID', type: 'text' }
    ],
    [
      { label: '到货日期', name: '到货日期', type: 'date-range' },
      { label: '发货码', name: '发货码', type: 'text' },
      { label: '核算单位', name: '核算单位', type: 'select' }
    ]
  ];

  // 按三张截图顺序列出全部 20 列（操作列置于第一列并冻结在左侧）
  const columns = [
    { key: '操作', width: 204 },
    { key: '核算单位', width: 165 },
    { key: '单位', width: 115 },
    { key: '订单编号', width: 168 },
    { key: '条码', width: 185 },
    { key: '实物码', width: 135 },
    { key: '快递单号', width: 130 },
    { key: '收货单号', width: 130 },
    { key: '原物流单号', width: 130 },
    { key: '箱名', width: 100 },
    { key: '箱内码', width: 100 },
    { key: '机器数量', width: 95 },
    { key: '机型名称', width: 165 },
    { key: 'IMEI', width: 168 },
    { key: '渠道名称', width: 180 },
    { key: '状态', width: 100 },
    { key: '付款状态', width: 100 },
    { key: '申诉状态', width: 100 },
    { key: '创建日期', width: 168 },
    { key: '到货日期', width: 168 }
  ];

  // 脱敏演示数据（贴合截图节奏：前两行已作废且条码/实物码为空，第三行待发货已付款带条码）
  const seedRows = [
    {
      '核算单位': '深圳闪回科技有限公司',
      '单位': '闪回收总仓',
      '订单编号': 'DEMO-TCB20261203001',
      '条码': '',
      '实物码': '',
      '快递单号': '',
      '收货单号': '',
      '原物流单号': '',
      '箱名': '',
      '箱内码': '',
      '机器数量': '1',
      '机型名称': 'iPhone 13',
      'IMEI': '860000000000001',
      '渠道名称': '演示渠道S2507_门店01',
      '状态': '已作废',
      '付款状态': '作废',
      '申诉状态': '',
      '创建日期': '2026-12-03 18:45:34',
      '到货日期': '',
      '门店名称': '演示门店01',
      '第三方单号': 'TP20261203001',
      '三方原始单号': 'ORI20261203001',
      '客户姓名': '演示客户甲',
      '联系电话': '138****0001',
      '地址信息': '广东省深圳市南山区演示地址1号',
      '检测详情': '常规验机演示',
      '平台ID': 'PL1001',
      '发货码': ''
    },
    {
      '核算单位': '深圳闪回科技有限公司',
      '单位': '闪回收总仓',
      '订单编号': 'DEMO-TCB20261203002',
      '条码': '',
      '实物码': '',
      '快递单号': '',
      '收货单号': '',
      '原物流单号': '',
      '箱名': '',
      '箱内码': '',
      '机器数量': '1',
      '机型名称': 'iPhone 13',
      'IMEI': '860000000000002',
      '渠道名称': '演示品牌门店S1185',
      '状态': '已作废',
      '付款状态': '作废',
      '申诉状态': '',
      '创建日期': '2026-12-03 18:45:17',
      '到货日期': '',
      '门店名称': '演示门店02',
      '第三方单号': 'TP20261203002',
      '三方原始单号': 'ORI20261203002',
      '客户姓名': '演示客户乙',
      '联系电话': '138****0002',
      '地址信息': '广东省深圳市福田区演示地址2号',
      '检测详情': '常规验机演示',
      '平台ID': 'PL1002',
      '发货码': ''
    },
    {
      '核算单位': '深圳闪回科技有限公司',
      '单位': '闪回收总仓',
      '订单编号': 'DEMO-TCB20261203003',
      '条码': 'DEMO-TCB20261203003-539',
      '实物码': '',
      '快递单号': '',
      '收货单号': '',
      '原物流单号': '',
      '箱名': '',
      '箱内码': '',
      '机器数量': '1',
      '机型名称': 'iPhone 13 新品',
      'IMEI': '',
      '渠道名称': '演示测试渠道',
      '状态': '待发货',
      '付款状态': '已付款',
      '申诉状态': '',
      '创建日期': '2026-12-03 18:40:39',
      '到货日期': '',
      '门店名称': '演示测试门店',
      '第三方单号': 'TP20261203003',
      '三方原始单号': 'ORI20261203003',
      '客户姓名': '演示客户丙',
      '联系电话': '138****0003',
      '地址信息': '广东省深圳市宝安区演示地址3号',
      '检测详情': '新品未拆封演示',
      '平台ID': 'PL1003',
      '发货码': 'FH20261203003'
    }
  ];

  const extraModels = [
    'iPhone 15 Pro 256G',
    'Xiaomi 14 Pro 16G+512G',
    'Huawei Mate 60 Pro',
    'Redmi K70 Pro 12G+256G',
    'OPPO Find X7 12G+256G',
    'vivo X100 12G+256G',
    'iPhone 14 Pro Max 256G',
    'Honor Magic6 16G+256G'
  ];
  const extraStatuses = ['签收待验机', '已入库', '回收完成', '待发货', '待退还', '已退还'];
  const extraPayments = ['已付款', '待付款', '已付款', '已退款'];

  const records = [
    ...seedRows,
    ...Array.from({ length: 15 }, (_, idx) => {
      const num = idx + 4;
      const pad = String(num).padStart(3, '0');
      const day = String(Math.max(1, 3 - (idx % 3))).padStart(2, '0');
      const hasArrived = idx % 3 !== 0;
      return {
        '核算单位': selectOptions.核算单位[idx % selectOptions.核算单位.length],
        '单位': selectOptions.单位[idx % selectOptions.单位.length],
        '订单编号': `DEMO-TCB202612${day}${pad}`,
        '条码': `DEMO-TCB202612${day}${pad}-${500 + num}`,
        '实物码': `SW-DEMO-${pad}`,
        '快递单号': hasArrived ? `SF202612${day}${pad}` : '',
        '收货单号': hasArrived ? `SH202612${day}${pad}` : '',
        '原物流单号': hasArrived ? `YL202612${day}${pad}` : '',
        '箱名': hasArrived ? `演示箱-${(idx % 5) + 1}` : '',
        '箱内码': hasArrived ? `XN-${pad}` : '',
        '机器数量': '1',
        '机型名称': extraModels[idx % extraModels.length],
        'IMEI': `860000000000${pad}`,
        '渠道名称': `演示渠道_${pad}`,
        '状态': extraStatuses[idx % extraStatuses.length],
        '付款状态': extraPayments[idx % extraPayments.length],
        '申诉状态': idx % 4 === 0 ? '申诉中' : '',
        '创建日期': `2026-12-${day} 1${idx % 9}:2${idx % 6}:10`,
        '到货日期': hasArrived ? `2026-12-${day} 16:30:00` : '',
        '门店名称': `演示门店${pad}`,
        '第三方单号': `TP202612${day}${pad}`,
        '三方原始单号': `ORI202612${day}${pad}`,
        '客户姓名': `演示客户${num}`,
        '联系电话': `138****${String(1000 + num)}`,
        '地址信息': `广东省深圳市南山区演示街道${num}号`,
        '检测详情': idx % 2 === 0 ? '屏幕轻微划痕' : '成色良好',
        '平台ID': `PL${1000 + num}`,
        '发货码': `FH202612${day}${pad}`
      };
    })
  ];

  // 渲染筛选表单
  const filterGrid = document.getElementById('recycle-filter-grid');
  const controls = {};
  filterRows.forEach((rowDef, rowIndex) => {
    const rowEl = document.createElement('div');
    rowEl.className = 'recycle-filter-row' + (rowIndex === 5 ? ' is-arrival-row' : '');
    for (const def of rowDef) {
      const wrapper = document.createElement('label');
      wrapper.className = 'recycle-field';
      const caption = document.createElement('span');
      caption.textContent = def.label;
      wrapper.append(caption);

      if (def.type === 'select') {
        const select = document.createElement('select');
        select.name = def.name;
        select.setAttribute('aria-label', def.label);
        select.add(new Option('请选择', ''));
        for (const opt of selectOptions[def.name] || []) {
          select.add(new Option(opt, opt));
        }
        controls[def.name] = select;
        wrapper.append(select);
      } else if (def.type === 'date') {
        const box = document.createElement('span');
        box.className = 'recycle-date-box';
        box.innerHTML = CALENDAR_SVG;
        const input = document.createElement('input');
        input.type = 'date';
        input.name = def.name;
        input.setAttribute('aria-label', def.label);
        controls[def.name] = input;
        box.append(input);
        wrapper.append(box);
      } else if (def.type === 'date-range') {
        const box = document.createElement('span');
        box.className = 'recycle-date-box';
        box.innerHTML = CLOCK_SVG;
        const startInput = document.createElement('input');
        startInput.type = 'date';
        startInput.name = def.name + '起';
        startInput.setAttribute('aria-label', def.label + '开始');
        const sep = document.createElement('span');
        sep.className = 'recycle-range-sep';
        sep.textContent = '-';
        const endInput = document.createElement('input');
        endInput.type = 'date';
        endInput.name = def.name + '止';
        endInput.setAttribute('aria-label', def.label + '结束');
        controls[def.name + '起'] = startInput;
        controls[def.name + '止'] = endInput;
        box.append(startInput, sep, endInput);
        wrapper.append(box);
      } else {
        const input = document.createElement('input');
        input.type = 'text';
        input.name = def.name;
        input.setAttribute('aria-label', def.label);
        controls[def.name] = input;
        wrapper.append(input);
      }
      rowEl.append(wrapper);
    }
    filterGrid.append(rowEl);
  });

  // 渲染表头与列宽
  const colgroup = document.getElementById('recycle-colgroup');
  const headRow = document.createElement('tr');
  for (const col of columns) {
    const colEl = document.createElement('col');
    colEl.style.width = col.width + 'px';
    colgroup.append(colEl);
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = col.key;
    headRow.append(th);
  }
  document.getElementById('recycle-head').append(headRow);

  // 36 行回收映射报告（按截图 1:1 复刻选项结构、差异红字高亮与脱敏示例）
  function buildMappingReportRows(modelName) {
    const model = modelName || 'iPhone 11 Pro Max';
    return [
      [1, '机型', model, model, model, model, model, model, [], '', ''],
      [2, '型号', '全网通（A2220）', '全网通（A2220）', '全网通（A2220）', '全网通（A2220）', '全网通（A2220）', '全网通（A2220）', [], '', ''],
      [3, '存储容量', '256G', '256G', '256G', '256G', '256G', '256G', [], '', ''],
      [4, '颜色', '金色', '金色', '深空灰色', '深空灰色', '深空灰色', '深空灰色', [4, 5, 6, 7], '', ''],
      [5, '开机', '能开机', '能开机', '能开机', '能开机', '能开机', '能开机', [], '', ''],
      [6, 'ID锁', '无锁或已解锁', '无锁或已解锁', '无锁或已解锁', '无锁或已解锁（无锁）', '无锁或已解锁（无锁）', '无锁或已解锁（无锁）', [], '', ''],
      [7, '保修', '过保（保修期≤1个月）', '过保（保修期≤1个月）', '过保（保修期≤1个月）', '过保（保修期≤1个月）', '过保（保修期≤1个月）', '过保（保修期≤1个月）\n（激活时间:2019-10-22,到期时间:2020-10-22）', [], '', ''],
      [8, '购买渠道', '国行', '国行', '国行', '国行', '国行', '国行', [], '', ''],
      [9, '中框外观', '外观轻微划痕/无磕碰', '外观轻微划痕/无磕碰', '外壳多处划痕/小磕', '外观轻微划痕/无磕碰（外壳轻微划痕[划痕>20毫米，磕碰<3毫米]）', '外观轻微划痕/无磕碰（外壳轻微划痕[划痕>20毫米，磕碰<3毫米]）', '外壳多处划痕/小磕（外壳划痕/小磕/轻微掉色（划痕>20毫米，磕碰3-5毫米））', [4, 7], '', ''],
      [10, '摄像头镜片', '摄像头镜片正常', '摄像头镜片正常', '摄像头镜片正常', '摄像头镜片正常', '摄像头镜片正常', '摄像头镜片正常', [], '', ''],
      [11, '机身弯曲情况', '机身无弯曲', '机身无弯曲', '机身无弯曲', '机身无弯曲', '机身无弯曲', '机身无弯曲', [], '', ''],
      [12, '屏幕外观', '屏幕轻微使用痕迹', '屏幕轻微使用痕迹', '屏幕轻微使用痕迹', '屏幕轻微使用痕迹（屏幕明显划痕<10mm）', '屏幕轻微使用痕迹（屏幕明显划痕<10mm）', '屏幕轻微使用痕迹（屏幕有划痕（软划痕>10毫米或硬划痕<10毫米））', [], '', ''],
      [13, '屏幕显示', '显示完美无瑕疵', '显示完美无瑕疵', '显示完美无瑕疵', '显示完美无瑕疵（显示完美）', '显示完美无瑕疵（显示完美）', '显示完美无瑕疵（显示完美）', [], '', ''],
      [14, '触屏失灵', '触屏正常', '触屏正常', '触屏正常', '触屏正常', '触屏正常', '触屏正常', [], '', ''],
      [15, '原装屏', '屏幕无维修', '屏幕无维修', '外屏维修/脱胶/气泡', '外屏维修/脱胶/气泡', '外屏维修/脱胶/气泡', '外屏维修/脱胶/气泡', [4, 5, 6, 7], '', ''],
      [16, '通话', '正常通话', '正常通话', '正常通话', '正常通话', '正常通话', '正常通话', [], '', ''],
      [17, 'WIFI/蓝牙', 'WIFI/蓝牙正常', 'WIFI/蓝牙正常', 'WIFI/蓝牙正常', 'WIFI/蓝牙正常', 'WIFI/蓝牙正常', 'WIFI/蓝牙正常', [], '', ''],
      [18, '拆修或故障', '无拆修无故障', '无拆修无故障', '无拆修无故障', '无拆修无故障（主板无维修）', '无拆修无故障（主板无维修）', '无拆修无故障（主板无维修）', [], '', ''],
      [19, '网络锁', '非网络锁', '非网络锁', '非网络锁', '非网络锁', '非网络锁', '非网络锁', [], '', ''],
      [20, '摄像头', '摄像头正常', '摄像头正常', '摄像头有斑', '摄像头有斑（后摄像头拍照有斑）', '摄像头有斑（后摄像头拍照有斑）', '摄像头有斑（后摄像头拍照有斑）', [4, 5, 6, 7], '', ''],
      [21, '按键', '按键正常', '按键正常', '按键正常', '按键正常', '按键正常', '按键正常', [], '', ''],
      [22, '充电', '充电或电池异常/更换电池', '充电或电池异常/更换电池', '充电或电池异常/更换电池', '充电或电池异常/更换电池（电池维修，更换品牌电池）', '充电或电池异常/更换电池（电池维修，更换品牌电池）', '充电或电池异常/更换电池（电池维修）', [], '', ''],
      [23, 'Face ID功能', 'Face ID正常', 'Face ID正常', 'Face ID正常', 'Face ID正常（面容正常）', 'Face ID正常（面容正常）', 'Face ID正常（面容正常）', [], '', ''],
      [24, '成色', '二手', '二手', '二手', '二手', '二手', '二手', [], '', ''],
      [25, '电池健康度', '电池健康度≤80%', '电池健康度≤80%', '', '电池健康度<95%（95%<电池健康度≤99%）', '电池健康度<95%（95%<电池健康度≤99%）', '', [5, 6], '', ''],
      [26, '是否可恢复出厂设置', '', '', '可激活', '可激活（已激活，可还原）', '可激活（已激活，可还原）', '可激活（已激活，可还原）', [4, 5, 6, 7], '', ''],
      [27, '数据连接', '', '', '', '正常连接电脑', '正常连接电脑', '', [5, 6], '', ''],
      [28, '进水或受潮', '无进水或受潮', '无进水或受潮', '无进水或受潮', '无进水或受潮（机身无进水）', '无进水或受潮（机身无进水）', '无进水或受潮（机身无进水）', [], '', ''],
      [29, '光线/距离感应', '光线/距离感应正常', '光线/距离感应正常', '光线/距离感应正常', '光线/距离感应正常', '光线/距离感应正常', '光线/距离感应正常', [], '', ''],
      [30, '指南针功能', '指南针功能正常', '指南针功能正常', '指南针功能正常', '指南针功能正常', '指南针功能正常', '指南针功能正常', [], '', ''],
      [31, '声音功能', '声音功能正常', '声音功能正常', '声音功能正常', '声音功能正常', '声音功能正常', '声音功能正常', [], '', ''],
      [32, 'NFC', 'NFC正常', 'NFC正常', 'NFC正常', 'NFC正常', 'NFC正常', 'NFC正常', [], '', ''],
      [33, '振动', '振动正常', '振动正常', '振动正常', '振动正常', '振动正常', '振动正常', [], '', ''],
      [34, '闪光灯', '闪光灯正常', '闪光灯正常', '闪光灯正常', '闪光灯正常', '闪光灯正常', '闪光灯正常', [], '', ''],
      [35, '重力感应', '重力感应正常', '重力感应正常', '重力感应正常', '重力感应正常', '重力感应正常', '重力感应正常', [], '', ''],
      [36, '商品来源', '正常零售机', '正常零售机', '正常零售机', '正常零售机', '正常零售机', '正常零售机', [], '', '']
    ];
  }

  function openOrderDetailModal(row) {
    const opener = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.className = 'order-detail recycle-order-detail';
    dialog.setAttribute('aria-label', '订单详情');

    const header = document.createElement('header');
    header.className = 'order-detail-header';
    const title = document.createElement('h2');
    title.textContent = '订单详情';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', '关闭订单详情');
    const exit = () => {
      dialog.close();
      dialog.remove();
      if (opener?.isConnected) opener.focus();
    };
    closeBtn.onclick = exit;
    dialog.addEventListener('cancel', e => { e.preventDefault(); exit(); });
    header.append(title, closeBtn);

    const body = document.createElement('div');
    body.className = 'order-detail-content';

    // 顶部操作工具栏（两行右对齐，严格按截图按钮与配色复刻）
    const toolbar = document.createElement('div');
    toolbar.className = 'recycle-detail-toolbar';
    const row1Btns = [
      ['推送', 'is-blue'],
      ['5.2修改退货金额', 'is-soft-blue'],
      ['成本明细', 'is-blue'],
      ['价格追溯', 'is-blue'],
      ['控价明细', 'is-blue'],
      ['统一发货', 'is-blue'],
      ['点击解锁', 'is-blue'],
      ['付款特殊处理', ''],
      ['店员补差', ''],
      ['添加快递费', ''],
      ['修改运单号', ''],
      ['查看渠道政策', ''],
      ['打印实物码', ''],
      ['打印条码', '']
    ];
    const row2Btns = [
      ['AI机器人追溯', 'is-green'],
      ['提交投诉', ''],
      ['状态回退', 'is-gray'],
      ['退货退款(订单作废)', 'is-gray'],
      ['业务豁免选项', '']
    ];
    for (const btnRowDef of [row1Btns, row2Btns]) {
      const btnRow = document.createElement('div');
      btnRow.className = 'recycle-detail-toolbar-row';
      for (const [label, cls] of btnRowDef) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        if (cls) b.className = cls;
        b.onclick = () => pending(label + ' / ' + row['订单编号']);
        btnRow.append(b);
      }
      toolbar.append(btnRow);
    }
    body.append(toolbar);

    // 灰底 4 列基础信息卡片（门店信息 / 订单信息 / 客户信息）
    const infoCard = document.createElement('section');
    infoCard.className = 'detail-info';

    function makeInfoGroup(groupTitle, fieldEntries) {
      const group = document.createElement('section');
      group.className = 'detail-info-group';
      const nameEl = document.createElement('div');
      nameEl.className = 'detail-group-name';
      nameEl.textContent = groupTitle;
      const grid = document.createElement('div');
      grid.className = 'recycle-detail-info-grid';

      for (const [labelText, valueText, isLink] of fieldEntries) {
        const cell = document.createElement('div');
        cell.className = 'detail-field';
        const label = document.createElement('span');
        label.textContent = labelText + '：';
        const value = document.createElement('span');
        if (isLink) {
          const linkBtn = document.createElement('button');
          linkBtn.type = 'button';
          linkBtn.className = 'detail-link';
          linkBtn.textContent = valueText;
          linkBtn.onclick = () => pending(labelText + ' / ' + row['订单编号']);
          value.append(linkBtn);
        } else {
          value.textContent = valueText ?? '';
        }
        cell.append(label, value);
        grid.append(cell);
      }
      group.append(nameEl, grid);
      infoCard.append(group);
    }

    const orderNo = row['订单编号'] || 'DEMO-TCB20261203001';
    const barcode = row['条码'] || (orderNo + '-156');
    const shipNo = row['快递单号'] || 'SF0000000000001';
    const recvNo = row['收货单号'] || shipNo;

    makeInfoGroup('门店信息', [
      ['门店名称', row['门店名称'] || '演示门店'],
      ['店员姓名', '线上默认'],
      ['店员电话', row['联系电话'] || '138****0000'],
      ['单位', row['单位'] || '深圳演示仓']
    ]);

    makeInfoGroup('订单信息', [
      ['ID', '100385156'],
      ['订单编号', orderNo],
      ['订单条码', barcode],
      ['实物码', row['实物码'] || ''],

      ['第三方单号', row['第三方单号'] || 'TP202612030001'],
      ['三方原始单号', row['三方原始单号'] || ''],
      ['订单日期', row['创建日期'] || '2026-12-03 12:14:15'],
      ['更新日期', '2026-12-03 18:46:07'],

      ['订单状态', row['状态'] || '已入库'],
      ['检测人员', '演示检测员'],
      ['到仓日期', row['到货日期'] || '2026-12-03 16:24:36'],
      ['当前位置', row['单位'] || '深圳演示仓'],

      ['箱码', 'A20261203001'],
      ['箱名', row['箱名'] || '演示-第85箱'],
      ['箱内码', row['箱内码'] || '57'],
      ['顾客估价', '682'],

      ['门店估价', '682'],
      ['后端检测价', '336'],
      ['前端检测价', '336'],
      ['检测级别', 'D2'],

      ['新检测等级', ''],
      ['差错级别', '差错不追责'],
      ['成交价格', '682'],
      ['回收总价', '745.1'],

      ['手机型号', row['机型名称'] || 'iPhone 11 Pro Max'],
      ['IMEI', row['IMEI'] || '860000000000001'],
      ['原IMEI', row['IMEI'] || '860000000000001'],
      ['订单备注', '转账成功'],

      ['机器数量', (row['机器数量'] || '1') + '/1'],
      ['发货单号', shipNo],
      ['店员发货', '1 台'],
      ['收货单号', recvNo],

      ['包裹附件', ''],
      ['付款状态', row['付款状态'] || '已付款'],
      ['审核记录', '点击查看', true],
      ['检测录像', '点击查看', true],

      ['扩展信息', ''],
      ['销售标签', '复检,复检,追责不成功，备注：非售后范围（包容规则、无价差、细微瑕疵等）【无价差驳回】划痕小磕及黑斑无价差；标准差异：外屏维修不看屏幕摄像头泡棉缺失；复核反馈拆机之后的痕迹 不认可'],
      ['平台ID', row['平台ID'] || ''],
      ['退款金额', ''],

      ['申诉状态', row['申诉状态'] || '超时未申诉'],
      ['回收单类型', '普通回收'],
      ['支付宝交易流水号', ''],
      ['线上简易估价', ''],

      ['极简模式', '点击查看', true],
      ['原快递单号', row['原物流单号'] || ''],
      ['初始产线', '闲鱼拍场'],
      ['业务订单类型', ''],

      ['IMEI2', row['IMEI'] ? row['IMEI'].replace(/1$/, '2') : '']
    ]);

    makeInfoGroup('客户信息', [
      ['订单类型', ''],
      ['订单来源', '']
    ]);

    body.append(infoCard);

    // 14 个折叠面板（严格按截图顺序，默认展开「回收映射报告」）
    const sectionNames = [
      '收货仓库',
      '图片信息',
      '转转拍照',
      '快递照片',
      '回收映射报告',
      '新检测模板报告',
      '三方报告',
      '线下订单需发放奖励及服务费政策（绿色为执行的政策）',
      '5.0盈利成本政策（绿色为执行的政策）',
      '日志信息（' + orderNo + '）',
      '付款详细信息',
      '增值业务付款详细信息',
      '优惠券信息',
      '特殊固定增值'
    ];

    for (const secName of sectionNames) {
      const details = document.createElement('details');
      details.className = 'detail-section';
      const summary = document.createElement('summary');
      summary.textContent = secName;
      details.append(summary);

      if (secName === '回收映射报告') {
        details.open = true;
        const wrap = document.createElement('div');
        wrap.className = 'recycle-mapping-wrap';

        const modelTitle = document.createElement('div');
        modelTitle.className = 'recycle-mapping-title';
        const displayModel = row['机型名称'] || 'iPhone 11 Pro Max';
        modelTitle.innerHTML = `<span>顾客自选手机型号：${displayModel}</span><span>检测手机型号：${displayModel}</span>`;
        wrap.append(modelTitle);

        const scroll = document.createElement('div');
        scroll.className = 'recycle-mapping-scroll';
        const tbl = document.createElement('table');
        tbl.className = 'recycle-mapping-table';

        const headers = [
          ['#', '36px'],
          ['选项名称', '104px'],
          ['顾客选项', '118px'],
          ['总部修改', '118px'],
          ['实际情况', '118px'],
          ['2026-11-24 演示检测员 正常检测(336元)', '156px', '闲鱼检测'],
          ['2026-11-24 演示检测员 复检(336元)', '156px', '闲鱼检测'],
          ['2026-11-24 演示检测员 优品检测(336元)', '140px'],
          ['备注情况', '76px'],
          ['检测价差', '70px'],
          ['差异图片', '54px'],
          ['亏损图片', '68px']
        ];
        const theadRow = tbl.createTHead().insertRow();
        for (const [text, w, badgeText] of headers) {
          const th = document.createElement('th');
          th.scope = 'col';
          th.style.width = w;
          th.textContent = text;
          if (badgeText) {
            th.className = 'has-corner-badge';
            const badge = document.createElement('span');
            badge.className = 'recycle-th-badge';
            badge.textContent = badgeText;
            th.append(badge);
          }
          theadRow.append(th);
        }

        const tbody = tbl.createTBody();
        for (const item of buildMappingReportRows(displayModel)) {
          const tr = tbody.insertRow();
          const diffCols = new Set(item[8]);
          for (let colIdx = 0; colIdx < 8; colIdx++) {
            const td = tr.insertCell();
            td.textContent = String(item[colIdx] ?? '');
            td.style.whiteSpace = 'pre-line';
            if (diffCols.has(colIdx)) td.className = 'is-diff';
          }
          // 备注情况、检测价差
          tr.insertCell().textContent = item[9];
          tr.insertCell().textContent = item[10];

          // 差异图片 >
          const diffImgTd = tr.insertCell();
          const arrowBtn = document.createElement('button');
          arrowBtn.type = 'button';
          arrowBtn.className = 'recycle-mapping-arrow';
          arrowBtn.textContent = '>';
          arrowBtn.setAttribute('aria-label', '查看' + item[1] + '差异图片');
          arrowBtn.onclick = () => pending('差异图片 · ' + item[1]);
          diffImgTd.append(arrowBtn);

          // 亏损图片 拍照
          const lossTd = tr.insertCell();
          const photoBtn = document.createElement('button');
          photoBtn.type = 'button';
          photoBtn.className = 'recycle-mapping-photo';
          photoBtn.textContent = '拍照';
          photoBtn.onclick = () => pending('亏损图片拍照 · ' + item[1]);
          lossTd.append(photoBtn);
        }

        scroll.append(tbl);
        wrap.append(scroll);

        const footerInfo = document.createElement('div');
        footerInfo.className = 'recycle-mapping-footer';
        footerInfo.innerHTML = `
          <p><strong>隐私数据：</strong>已做数据清除</p>
          <p><strong>检测详情：</strong>全网通（A2220）,256G,深空灰色,过保（保修期≤1个月）（激活时间:2019-10-22,到期时间:2020-10-22）,国行,外壳划痕/小磕/轻微掉色（划痕&gt;20毫米，磕碰3-5毫米）,屏幕有划痕（软划痕&gt;10毫米或硬划痕&lt;10毫米）,显示完美,外屏维修/脱胶/气泡,后摄像头拍照有斑,电池维修,后壳无维修,已激活，可还原,正常零售机</p>`;
        wrap.append(footerInfo);

        details.append(wrap);
      } else {
        const note = document.createElement('p');
        note.textContent = '截图未展开本区内容，待补充现网资料。';
        details.append(note);
      }
      body.append(details);
    }

    dialog.append(header, body);
    document.body.append(dialog);
    dialog.showModal();
    closeBtn.focus();
  }

  function makeOpButton(label, { primary = false, printer = false, onClick }) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'recycle-op-btn' + (primary ? ' is-primary' : '');
    if (printer) {
      btn.innerHTML = PRINTER_SVG + '<span>' + label + '</span>';
    } else {
      btn.textContent = label;
    }
    btn.onclick = onClick;
    return btn;
  }

  let visible = records.slice();
  let page = 1;
  let pageSize = 10;

  const renderPager = createPrototypePagination(document.getElementById('pagination'), {
    pageSizes: [10, 20, 50, 100],
    onChange(nextPage, nextSize, restoreFocus) {
      if (nextPage === page && nextSize === pageSize) return;
      page = nextPage;
      pageSize = nextSize;
      renderRows();
      renderPager({ total: visible.length, page, pageSize }, restoreFocus);
      document.querySelector('.recycle-table-scroll').scrollTop = 0;
    }
  });

  function renderRows() {
    const tbody = document.getElementById('recycle-rows');
    tbody.replaceChildren();
    const offset = (page - 1) * pageSize;
    const pageRows = visible.slice(offset, offset + pageSize);

    for (const row of pageRows) {
      const tr = document.createElement('tr');
      const opsTd = document.createElement('td');
      const opsWrap = document.createElement('div');
      opsWrap.className = 'recycle-ops';

      const row1 = document.createElement('div');
      row1.className = 'recycle-ops-row';
      row1.append(
        makeOpButton('详情', { primary: true, onClick: () => openOrderDetailModal(row) }),
        makeOpButton('实物码', { printer: true, onClick: () => pending('打印实物码 / ' + row['订单编号']) }),
        makeOpButton('条码', { printer: true, onClick: () => pending('打印条码 / ' + row['订单编号']) })
      );

      const row2 = document.createElement('div');
      row2.className = 'recycle-ops-row';
      row2.append(
        makeOpButton('英文条码', { printer: true, onClick: () => pending('打印英文条码 / ' + row['订单编号']) }),
        makeOpButton('打印配件条码', { printer: true, onClick: () => pending('打印配件条码 / ' + row['订单编号']) })
      );

      const row3 = document.createElement('div');
      row3.className = 'recycle-ops-row';
      row3.append(
        makeOpButton('检测报告', { onClick: () => pending('检测报告 / ' + row['订单编号']) })
      );

      opsWrap.append(row1, row2, row3);
      opsTd.append(opsWrap);
      tr.append(opsTd);

      for (const col of columns.slice(1)) {
        const td = document.createElement('td');
        const val = row[col.key] || '';
        td.textContent = val;
        if (val) td.title = val;
        tr.append(td);
      }
      tbody.append(tr);
    }

    if (!pageRows.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = columns.length;
      td.className = 'recycle-empty-cell';
      td.textContent = '暂无符合条件的模拟记录，请调整筛选条件';
      tr.append(td);
      tbody.append(tr);
    }
  }

  function updateSummary(activePairs) {
    const box = document.getElementById('recycle-search-summary');
    box.replaceChildren(document.createTextNode('搜索条件:'));
    for (const [k, v] of activePairs) {
      const tag = document.createElement('span');
      tag.className = 'recycle-summary-tag';
      tag.textContent = `${k}：${v}`;
      box.append(tag);
    }
    if (activePairs.length) {
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'recycle-summary-clear';
      clearBtn.textContent = '清空条件';
      clearBtn.onclick = () => {
        document.getElementById('recycle-query-form').reset();
        runQuery();
      };
      box.append(clearBtn);
    }
  }

  const fieldAlias = {
    订单号: '订单编号',
    手机型号: '机型名称'
  };

  function runQuery() {
    const startVal = controls['开始时间'].value;
    const endVal = controls['结束时间'].value;
    if (startVal && endVal && startVal > endVal) {
      showPrototypeMessage('开始时间应早于或等于结束时间', 'warning');
      return;
    }
    const arrStart = controls['到货日期起'].value;
    const arrEnd = controls['到货日期止'].value;
    if (arrStart && arrEnd && arrStart > arrEnd) {
      showPrototypeMessage('到货开始日期应早于或等于结束日期', 'warning');
      return;
    }

    const activePairs = [];
    for (const [name, ctrl] of Object.entries(controls)) {
      const val = ctrl.value.trim();
      if (val) activePairs.push([name, val]);
    }

    visible = records.filter(row => {
      for (const [name, val] of activePairs) {
        if (name === '开始时间') {
          if (!row['创建日期'] || row['创建日期'].slice(0, 10) < val) return false;
          continue;
        }
        if (name === '结束时间') {
          if (!row['创建日期'] || row['创建日期'].slice(0, 10) > val) return false;
          continue;
        }
        if (name === '到货日期起') {
          if (!row['到货日期'] || row['到货日期'].slice(0, 10) < val) return false;
          continue;
        }
        if (name === '到货日期止') {
          if (!row['到货日期'] || row['到货日期'].slice(0, 10) > val) return false;
          continue;
        }
        const key = fieldAlias[name] || name;
        const actual = String(row[key] || '');
        if (controls[name].tagName === 'SELECT') {
          if (actual !== val) return false;
        } else if (!actual.toLowerCase().includes(val.toLowerCase())) {
          return false;
        }
      }
      return true;
    });

    page = 1;
    updateSummary(activePairs);
    renderRows();
    renderPager({ total: visible.length, page, pageSize });
    document.querySelector('.recycle-table-scroll').scrollTop = 0;
  }

  document.getElementById('recycle-query-form').addEventListener('submit', e => {
    e.preventDefault();
    runQuery();
  });

  document.getElementById('recycle-export').addEventListener('click', () => pending('导出'));

  const favBtn = document.getElementById('favorite');
  favBtn.addEventListener('click', () => {
    const active = favBtn.getAttribute('aria-pressed') === 'true';
    favBtn.setAttribute('aria-pressed', String(!active));
    favBtn.textContent = active ? '☆ 收藏' : '★ 已收藏';
  });

  renderRows();
  renderPager({ total: visible.length, page, pageSize });
})();
