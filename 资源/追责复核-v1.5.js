// v1.5 追责复核：完整继承 v1.3 闲鱼与小算盘复核，按追责对接流程图实现九讯云推送表单、退机填写退机地址、拒绝追差复核（允许申诉重推/不允许申诉仅不追责）。
const JXY_TRACING_TYPES = [
  {
    code: 'T100',
    name: '屏幕与显示',
    children: [
      { code: 'T101', name: '屏幕碎裂/崩角' },
      { code: 'T102', name: '内屏漏液/黑斑/线条' },
      { code: 'T103', name: '屏幕显示色差/老化' },
      { code: 'T104', name: '外屏重度划痕' }
    ]
  },
  {
    code: 'T200',
    name: '外观与边框',
    children: [
      { code: 'T201', name: '边框磕碰/掉漆变形' },
      { code: 'T202', name: '后盖碎裂/明显划痕' },
      { code: 'T203', name: '机身明显弯曲' }
    ]
  },
  {
    code: 'T300',
    name: '功能与主板',
    children: [
      { code: 'T301', name: '摄像头拍照黑斑/抖动' },
      { code: 'T302', name: '面容/指纹识别失灵' },
      { code: 'T303', name: '通话/扬声器音频异常' },
      { code: 'T304', name: '自动重启/不开机' }
    ]
  },
  {
    code: 'T400',
    name: '账号与拆修',
    children: [
      { code: 'T401', name: 'ID/账户锁未退出' },
      { code: 'T402', name: '私拆维修/非原装部件' }
    ]
  },
  {
    code: 'T500',
    name: '包装及配件缺失',
    children: []
  }
];

function mapJxyTracingType(row) {
  const diffText = String(row?.['重大差错项'] || '');
  if (diffText.includes('漏液') || diffText.includes('黑斑') || diffText.includes('线条')) {
    return { parentType: 'T100', childType: 'T102' };
  }
  if (diffText.includes('碎裂') || diffText.includes('崩角')) {
    return { parentType: 'T100', childType: 'T101' };
  }
  if (diffText.includes('色差') || diffText.includes('老化')) {
    return { parentType: 'T100', childType: 'T103' };
  }
  if (diffText.includes('屏幕划痕') || diffText.includes('外屏')) {
    return { parentType: 'T100', childType: 'T104' };
  }
  if (diffText.includes('后盖')) {
    return { parentType: 'T200', childType: 'T202' };
  }
  if (diffText.includes('边框') || diffText.includes('磕碰')) {
    return { parentType: 'T200', childType: 'T201' };
  }
  if (diffText.includes('弯曲')) {
    return { parentType: 'T200', childType: 'T203' };
  }
  if (diffText.includes('摄像头')) {
    return { parentType: 'T300', childType: 'T301' };
  }
  if (diffText.includes('面容') || diffText.includes('指纹')) {
    return { parentType: 'T300', childType: 'T302' };
  }
  if (diffText.includes('音频') || diffText.includes('通话') || diffText.includes('扬声器')) {
    return { parentType: 'T300', childType: 'T303' };
  }
  if (diffText.includes('重启') || diffText.includes('不开机')) {
    return { parentType: 'T300', childType: 'T304' };
  }
  if (diffText.includes('锁')) {
    return { parentType: 'T400', childType: 'T401' };
  }
  if (diffText.includes('拆修') || diffText.includes('维修')) {
    return { parentType: 'T400', childType: 'T402' };
  }
  return { parentType: 'T100', childType: 'T102' };
}

function jxySubmittedKey(row) {
  return 'prototype:orders:v1.5:single-push:' + row['订单号'] + ':jiuxunyun:submitted';
}

function defaultJxySubmittedSample(row) {
  const mapped = mapJxyTracingType(row);
  const cat = JXY_TRACING_TYPES.find(item => item.code === mapped.parentType);
  const sub = cat?.children.find(item => item.code === mapped.childType);
  return {
    parentType: mapped.parentType,
    childType: mapped.childType,
    tracingTypeLabels: [cat?.name, sub?.name].filter(Boolean),
    tracingTypeList: [mapped.parentType, mapped.childType].filter(Boolean),
    tracingAmountYuan: '120.00',
    tracingAmountFen: 12000,
    tracingRemark: row?.['追责原因'] && row['追责原因'] !== '—'
      ? row['追责原因']
      : '签收拆包验机发现内屏右上角存在明显漏液黑斑，原质检报告未记录该差异。',
    picList: [
      { name: '验机实拍_01.png', picUrl: '../资源/待审核售后-凭证截图.png' }
    ],
    videoList: [
      { videoUrl: 'https://oss-demo.shanhui.cn/qc-video/CHX20261201-unbox.mp4' }
    ]
  };
}

let jxyFormSeq = 0;
function buildJxyPushForm(row, initial) {
  const seq = ++jxyFormSeq;
  const root = document.createElement('div');
  root.className = 'jxy-push-form';

  const mapped = mapJxyTracingType(row);
  const initParent = initial?.parentType || mapped.parentType;
  const initChild = initial?.parentType ? (initial?.childType || '') : mapped.childType;

  // 追差类型：初始化按追责单差异项默认选中一级和二级，支持修改
  const typeWrap = document.createElement('div');
  typeWrap.className = 'order-review-field';
  const typeCaption = document.createElement('span');
  typeCaption.className = 'is-required';
  typeCaption.textContent = '追差类型';
  const cascadeRow = document.createElement('div');
  cascadeRow.className = 'jxy-cascade-row';
  const parentSelect = document.createElement('select');
  parentSelect.setAttribute('aria-label', '追差一级类型');
  parentSelect.add(new Option('请选择一级追差类型', ''));
  for (const cat of JXY_TRACING_TYPES) {
    parentSelect.add(new Option(cat.name, cat.code));
  }
  const childSelect = document.createElement('select');
  childSelect.setAttribute('aria-label', '追差二级类型');

  function syncChildOptions(selectedChild = '') {
    childSelect.replaceChildren();
    const cat = JXY_TRACING_TYPES.find(item => item.code === parentSelect.value);
    if (!cat) {
      childSelect.add(new Option('请先选择一级类型', ''));
      childSelect.disabled = true;
      return;
    }
    if (!cat.children.length) {
      childSelect.add(new Option('无二级类型', ''));
      childSelect.disabled = true;
      return;
    }
    childSelect.disabled = false;
    childSelect.add(new Option('请选择二级类型', ''));
    for (const sub of cat.children) {
      childSelect.add(new Option(sub.name, sub.code));
    }
    if (selectedChild && cat.children.some(sub => sub.code === selectedChild)) {
      childSelect.value = selectedChild;
    }
  }
  parentSelect.value = initParent;
  syncChildOptions(initChild);
  parentSelect.addEventListener('change', () => syncChildOptions(''));

  cascadeRow.append(parentSelect, childSelect);
  typeWrap.append(typeCaption, cascadeRow);
  root.append(typeWrap);

  // 申请追差金额（元）
  const amountLabel = document.createElement('label');
  amountLabel.className = 'order-review-field';
  const amountTitle = document.createElement('span');
  amountTitle.className = 'is-required';
  amountTitle.textContent = '申请追差金额（元）';
  const amountInput = document.createElement('input');
  amountInput.type = 'number';
  amountInput.step = '0.01';
  amountInput.min = '0.01';
  amountInput.placeholder = '请输入申请追差金额';
  amountInput.value = initial?.tracingAmountYuan || '';
  amountLabel.append(amountTitle, amountInput);
  root.append(amountLabel);

  // 追差备注
  const remarkLabel = document.createElement('label');
  remarkLabel.className = 'order-review-field';
  const remarkTitle = document.createElement('span');
  remarkTitle.className = 'is-required';
  remarkTitle.textContent = '追差备注';
  const remarkInput = document.createElement('textarea');
  remarkInput.rows = 3;
  remarkInput.placeholder = '请填写具体验机差异部位、与原质检报告不符说明（最多 500 字）';
  remarkInput.value = initial?.tracingRemark || '';
  const remarkFrame = document.createElement('span');
  remarkFrame.className = 'calculator-counted-control';
  const remarkCounter = document.createElement('small');
  remarkCounter.className = 'calculator-character-count';
  function updateRemarkCount() {
    const chars = Array.from(remarkInput.value);
    if (chars.length > 500) remarkInput.value = chars.slice(0, 500).join('');
    remarkCounter.textContent = Math.min(chars.length, 500) + '/500';
  }
  remarkInput.addEventListener('input', e => { if (!e.isComposing) updateRemarkCount(); });
  remarkInput.addEventListener('compositionend', updateRemarkCount);
  updateRemarkCount();
  remarkFrame.append(remarkInput, remarkCounter);
  remarkLabel.append(remarkTitle, remarkFrame);
  root.append(remarkLabel);

  // 图片凭证：参照视频凭证的多行链接添加/删除交互（最多 9 条）
  const picSection = document.createElement('div');
  picSection.className = 'order-review-field';
  const picTitle = document.createElement('span');
  picTitle.className = 'is-required';
  picTitle.textContent = '图片凭证';
  const picBox = document.createElement('div');
  picBox.className = 'jxy-evidence-box';
  const picRows = document.createElement('div');
  const addPicBtn = document.createElement('button');
  addPicBtn.type = 'button';
  addPicBtn.className = 'white';
  addPicBtn.style.marginTop = '6px';
  addPicBtn.textContent = '+ 添加图片链接';

  function syncPicLimit() {
    addPicBtn.disabled = picRows.children.length >= 9;
  }

  function addPicRow(entry = {}) {
    if (picRows.children.length >= 9) return;
    const rowEl = document.createElement('div');
    rowEl.className = 'jxy-url-row';
    const urlInput = document.createElement('input');
    urlInput.type = 'url';
    urlInput.name = 'jxy-pic-' + seq;
    urlInput.placeholder = '粘贴验机差异图片链接';
    urlInput.setAttribute('aria-label', '图片凭证链接');
    const rawUrl = entry.picUrl || '';
    urlInput.value = rawUrl === '../资源/待审核售后-凭证截图.png' ? new URL(rawUrl, location.href).href : rawUrl;
    rowEl.append(urlInput);
    if (picRows.children.length > 0) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'red';
      del.textContent = '删除';
      del.onclick = () => {
        rowEl.remove();
        syncPicLimit();
      };
      rowEl.append(del);
    }
    picRows.append(rowEl);
    syncPicLimit();
  }
  const initPics = Array.isArray(initial?.picList) && initial.picList.length ? initial.picList : [{}];
  initPics.slice(0, 9).forEach(p => addPicRow(p));
  addPicBtn.onclick = () => addPicRow({});
  picBox.append(picRows, addPicBtn);
  picSection.append(picTitle, picBox);
  root.append(picSection);

  // 视频凭证：多行链接添加/删除交互
  const videoSection = document.createElement('div');
  videoSection.className = 'order-review-field';
  const videoTitle = document.createElement('span');
  videoTitle.className = 'is-required';
  videoTitle.textContent = '视频凭证';
  const videoBox = document.createElement('div');
  videoBox.className = 'jxy-evidence-box';
  const videoRows = document.createElement('div');
  const addVideoBtn = document.createElement('button');
  addVideoBtn.type = 'button';
  addVideoBtn.className = 'white';
  addVideoBtn.style.marginTop = '6px';
  addVideoBtn.textContent = '+ 添加视频链接';

  function addVideoRow(entry = {}) {
    const rowEl = document.createElement('div');
    rowEl.className = 'jxy-url-row';
    const urlInput = document.createElement('input');
    urlInput.type = 'url';
    urlInput.name = 'jxy-video-' + seq;
    urlInput.placeholder = '粘贴拆包/验机视频链接';
    urlInput.setAttribute('aria-label', '视频凭证链接');
    urlInput.value = entry.videoUrl || '';
    rowEl.append(urlInput);
    if (videoRows.children.length > 0) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'red';
      del.textContent = '删除';
      del.onclick = () => rowEl.remove();
      rowEl.append(del);
    }
    videoRows.append(rowEl);
  }
  const initVideos = Array.isArray(initial?.videoList) && initial.videoList.length ? initial.videoList : [{}];
  initVideos.forEach(v => addVideoRow(v));
  addVideoBtn.onclick = () => addVideoRow({});
  videoBox.append(videoRows, addVideoBtn);
  videoSection.append(videoTitle, videoBox);
  root.append(videoSection);

  function payload() {
    const cat = JXY_TRACING_TYPES.find(item => item.code === parentSelect.value);
    const sub = cat?.children.find(item => item.code === childSelect.value);
    const amountVal = Number(amountInput.value || 0);
    const finalPics = Array.from(picRows.querySelectorAll('input'), el => el.value.trim())
      .filter(Boolean)
      .slice(0, 9)
      .map((picUrl, idx) => ({ name: `凭证图片_${idx + 1}.png`, picUrl }));
    const finalVideos = Array.from(videoRows.querySelectorAll('input'), el => el.value.trim())
      .filter(Boolean)
      .map(videoUrl => ({ videoUrl }));
    return {
      parentType: parentSelect.value,
      childType: childSelect.value,
      tracingTypeLabels: [cat?.name, sub?.name].filter(Boolean),
      tracingTypeList: [parentSelect.value, childSelect.value].filter(Boolean),
      tracingAmountYuan: amountVal ? amountVal.toFixed(2) : '',
      tracingAmountFen: Math.round(amountVal * 100),
      tracingRemark: remarkInput.value.trim(),
      picList: finalPics,
      videoList: finalVideos
    };
  }

  function validate(api) {
    const cat = JXY_TRACING_TYPES.find(item => item.code === parentSelect.value);
    if (!cat) {
      api.setMessage('请选择一级追差类型');
      parentSelect.focus();
      return false;
    }
    if (cat.children.length && !childSelect.value) {
      api.setMessage('请选择二级追差类型');
      childSelect.focus();
      return false;
    }
    const val = Number(amountInput.value);
    if (!Number.isFinite(val) || val <= 0) {
      api.setMessage('请输入大于 0 的申请追差金额');
      amountInput.focus();
      return false;
    }
    if (!remarkInput.value.trim()) {
      api.setMessage('请填写追差备注');
      remarkInput.focus();
      return false;
    }
    const data = payload();
    if (!data.picList.length) {
      api.setMessage('请至少填写 1 条图片凭证链接');
      picRows.querySelector('input')?.focus();
      return false;
    }
    if (!data.videoList.length) {
      api.setMessage('请至少填写 1 条视频凭证链接');
      videoRows.querySelector('input')?.focus();
      return false;
    }
    return true;
  }

  return { element: root, payload, validate };
}

function openConsultationVideo(src, title, trigger) {
  const dialog = document.createElement('dialog');
  dialog.className = 'consultation-video-viewer';
  dialog.setAttribute('aria-label', title);
  const video = document.createElement('video');
  video.src = src;
  video.controls = true;
  video.playsInline = true;
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '关闭';
  close.onclick = () => dialog.close();
  const feedback = document.createElement('p');
  feedback.hidden = true;
  video.addEventListener('error', () => {
    feedback.hidden = false;
    feedback.textContent = '视频无法播放，请检查链接是否有效。';
  });
  dialog.addEventListener('close', () => {
    video.pause();
    dialog.remove();
    trigger?.focus();
  }, {once: true});
  dialog.append(close, video, feedback);
  document.body.append(dialog);
  dialog.showModal();
  close.focus();
}

function buildCalculatorConsultation(identity, row, scenario, returnReview) {
  const content = document.createElement('div');
  content.className = 'order-review-form';
  let submitted = null;
  try {
    submitted = JSON.parse(localStorage.getItem(calculatorSubmittedKey(row)));
  } catch (_) {}
  submitted ||= {
    differ_price: '100.00',
    differ_data: [{title: '边框差异', remark: '实物边框有磕碰，报价时的质检报告未记录',
      images: [{type: 'image', url: '../资源/待审核售后-凭证截图.png'}]}]
  };
  function section(title) {
    const group = document.createElement('section');
    group.className = 'consultation-review-section';
    const heading = document.createElement('h3');
    heading.textContent = title;
    content.append(heading, group);
    return group;
  }
  function field(group, title, value, multiline = false) {
    const label = document.createElement('label');
    label.className = 'order-review-field';
    const control = document.createElement(multiline ? 'textarea' : 'input');
    if (multiline) control.rows = 2;
    control.readOnly = true;
    control.value = value;
    label.append(document.createTextNode(title), control);
    group.append(label);
  }
  function reviewSummary(entries, className) {
    const list = document.createElement('dl');
    list.className = className;
    for (const [name, value] of entries) {
      const pair = document.createElement('div');
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = name;
      description.textContent = value;
      if (name === '处理结果' || name === '协商金额') description.classList.add('calculator-review-highlight');
      pair.append(term, description);
      list.append(pair);
    }
    return list;
  }
  function renderReturnRecipient(group) {
    const card = document.createElement('div');
    card.className = 'calculator-return-recipient';
    const title = document.createElement('h4');
    title.textContent = '退货收件信息';
    card.append(title, reviewSummary([
      ['收货人', '演示收货人'],
      ['联系电话', '138****0000'],
      ['退货地址', '广东省深圳市南山区演示收货地址']
    ], 'calculator-return-recipient-details'));
    group.append(card);
  }
  if (scenario === 'consultation') {
    const group = section('小算盘协商信息');
    group.append(reviewSummary([
      ['处理结果', '协商（待协商）'],
      ['协商金额', '￥80.00'],
      ['协商备注', '实物存在边框磕碰，建议补差 ￥80.00。']
    ], 'calculator-review-summary'));
  } else if (scenario === 'return-decision') {
    const group = section('小算盘退货申请');
    group.append(reviewSummary([['处理结果', '退货（发起退货申请）'], ['申请说明', '客户申请退回设备。']], 'calculator-review-summary'));
    renderReturnRecipient(group);
  } else if (scenario === 'return-shipment') {
    const group = section('小算盘退货地址');
    group.append(reviewSummary([['处理结果', '退货（寄回机器）']], 'calculator-review-summary'));
    renderReturnRecipient(group);
  } else {
    const group = section('小算盘驳回信息');
    group.append(reviewSummary([
      ['处理结果', '驳回（已驳回）'],
      ['驳回原因', '报价时的质检报告已记录该划痕。']
    ], 'calculator-review-summary'));
  }
  section('追责单基础信息').append(identity);
  const previous = section('我方推送小算盘的申诉差异信息');
  field(previous, '申请追差金额', submitted.differ_price);
  for (const item of submitted.differ_data) {
    field(previous, '标题', item.title);
    field(previous, '描述', item.remark, true);
    const label = document.createElement('p');
    label.textContent = '凭证';
    const gallery = document.createElement('div');
    gallery.className = 'consultation-evidence';
    for (const [index, evidence] of item.images.entries()) {
      const isVideo = evidence.type === 'video';
      const title = (isVideo ? '视频' : '图片') + '凭证 ' + (index + 1);
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.setAttribute('aria-label', '预览' + title);
      const media = document.createElement(isVideo ? 'video' : 'img');
      if (isVideo) {
        media.preload = 'metadata';
        media.muted = true;
        media.playsInline = true;
      } else {
        media.alt = title;
        media.loading = 'lazy';
      }
      const badge = document.createElement('span');
      badge.textContent = isVideo ? '▶ 视频' : '图片';
      media.addEventListener('error', () => {
        media.hidden = true;
        badge.textContent = isVideo ? '视频预览不可用' : '图片加载失败';
      });
      tile.append(media, badge);
      media.src = evidence.url;
      tile.onclick = () => {
        if (isVideo) openConsultationVideo(evidence.url, title, tile);
        else openPrototypeImageViewer({src: evidence.url, title, trigger: tile});
      };
      gallery.append(tile);
    }
    previous.append(label, gallery);
  }
  if (returnReview) {
    const form = buildCalculatorPushForm(row, submitted);
    const editor = form.element;
    editor.hidden = scenario !== 'rejection';
    const readOnlyFields = [...previous.children];
    previous.append(editor);
    if (scenario === 'rejection') {
      for (const field of readOnlyFields) field.hidden = true;
    }
    returnReview.enable = () => {
      content.querySelector('.calculator-review-highlight').textContent = scenario === 'consultation' ? '协商（我方不同意协商）' : '退货（我方不同意退货）';
      for (const field of readOnlyFields) field.hidden = true;
      editor.hidden = false;
    };
    returnReview.submit = api => {
      if (!form.validate(api)) return false;
      const payload = form.payload();
      try { localStorage.setItem(calculatorSubmittedKey(row), JSON.stringify(payload)); } catch (_) {
        api.setMessage('无法保存重新推送的信息，请重试');
        return false;
      }
      return true;
    };
  }

  return content;
}

function calculatorSubmittedKey(row) {
  return 'prototype:orders:v1.5:single-push:' + row['订单号'] + ':xiaosuanpan:submitted';
}

function renderJxyReadOnlySubmission(container, submitted) {
  function roField(title, val, multiline = false) {
    const label = document.createElement('label');
    label.className = 'order-review-field';
    const ctrl = document.createElement(multiline ? 'textarea' : 'input');
    if (multiline) ctrl.rows = 2;
    ctrl.readOnly = true;
    ctrl.value = val;
    label.append(document.createTextNode(title), ctrl);
    container.append(label);
  }
  roField('追差类型', (submitted.tracingTypeLabels || ['屏幕与显示', '内屏漏液/黑斑/线条']).join(' / '));
  roField('申请追差金额（元）', '￥' + (submitted.tracingAmountYuan || '120.00'));
  roField('追差备注', submitted.tracingRemark || '—', true);
  const evTitle = document.createElement('p');
  evTitle.style.margin = '10px 0 6px';
  evTitle.textContent = '已提交凭证';
  const gallery = document.createElement('div');
  gallery.className = 'consultation-evidence';
  for (const [idx, pic] of (submitted.picList || []).entries()) {
    const tile = document.createElement('button');
    tile.type = 'button';
    const img = document.createElement('img');
    img.src = pic.picUrl;
    img.alt = pic.name || ('图片凭证 ' + (idx + 1));
    const badge = document.createElement('span');
    badge.textContent = '图片';
    tile.append(img, badge);
    tile.onclick = () => openPrototypeImageViewer({ src: pic.picUrl, title: img.alt, trigger: tile });
    gallery.append(tile);
  }
  for (const [idx, vid] of (submitted.videoList || []).entries()) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.style.cssText = 'padding:8px;font-size:12px;color:#1766ad;text-align:center;line-height:1.4';
    tile.textContent = '▶ 视频凭证 ' + (idx + 1);
    const badge = document.createElement('span');
    badge.textContent = '视频';
    tile.append(badge);
    tile.onclick = () => openConsultationVideo(vid.videoUrl, '视频凭证 ' + (idx + 1), tile);
    gallery.append(tile);
  }
  container.append(evTitle, gallery);
}

// 构建九讯云复核面板（mode: 'jxy-return' | 'jxy-reject-open' | 'jxy-reject-locked'）
function buildJxyReviewPanel(identity, row, mode, controller = {}) {
  const content = document.createElement('div');
  content.className = 'order-review-form';
  let submitted = null;
  try { submitted = JSON.parse(localStorage.getItem(jxySubmittedKey(row))); } catch (_) {}
  submitted ||= defaultJxySubmittedSample(row);

  function addSection(titleText) {
    const heading = document.createElement('h3');
    heading.textContent = titleText;
    const group = document.createElement('section');
    group.className = 'consultation-review-section';
    content.append(heading, group);
    return { heading, group };
  }
  function summaryList(entries) {
    const dl = document.createElement('dl');
    dl.className = 'calculator-review-summary';
    for (const [dtText, ddContent, cls] of entries) {
      const pair = document.createElement('div');
      const dt = document.createElement('dt');
      dt.textContent = dtText;
      const dd = document.createElement('dd');
      if (cls) dd.className = cls;
      if (ddContent instanceof Node) dd.append(ddContent);
      else dd.textContent = ddContent;
      pair.append(dt, dd);
      dl.append(pair);
    }
    return dl;
  }

  if (mode === 'jxy-return') {
    const { group } = addSection('九讯云退机信息');
    group.append(summaryList([
      ['处理结果', '退机-待结算', 'calculator-review-highlight'],
      ['运营备注', row['九讯云备注'] || '实物内屏存在漏液争议，审核结果为退机，请填写退机地址安排寄回。']
    ]));

    // 退机地址填写表单（对齐流程图：线下沟通退机地址 -> 复核并填写退机地址 -> 生成退货处理单）
    const addrSec = addSection('填写退机地址');
    const addrGrid = document.createElement('div');
    addrGrid.className = 'jxy-address-grid';

    function addrField(caption, name, placeholder, required = true, multiline = false) {
      const label = document.createElement('label');
      label.className = 'order-review-field';
      const title = document.createElement('span');
      if (required) title.className = 'is-required';
      title.textContent = caption;
      const ctrl = document.createElement(multiline ? 'textarea' : 'input');
      ctrl.name = name;
      if (multiline) ctrl.rows = 2;
      else ctrl.type = 'text';
      ctrl.placeholder = placeholder;
      ctrl.required = required;
      label.append(title, ctrl);
      return { label, ctrl };
    }

    const recipient = addrField('收货人', 'return_recipient', '请输入退机收货人姓名', true);
    const phone = addrField('联系电话', 'return_phone', '请输入退机收货人联系电话', true);
    const address = addrField('退机地址', 'return_address', '请输入线下沟通确认的完整退机地址', true, true);
    const remark = addrField('复核备注', 'return_remark', '选填，可补充退机沟通说明', false);
    addrGrid.append(recipient.label, phone.label);
    addrSec.group.append(addrGrid, address.label, remark.label);

    addSection('追责单基础信息').group.append(identity);

    const prevSec = addSection('我方推送九讯云的追差信息');
    renderJxyReadOnlySubmission(prevSec.group, submitted);

    controller.submitReturnAddress = api => {
      if (!recipient.ctrl.value.trim()) {
        api.setMessage('请填写退机收货人');
        recipient.ctrl.focus();
        return null;
      }
      if (!phone.ctrl.value.trim()) {
        api.setMessage('请填写联系电话');
        phone.ctrl.focus();
        return null;
      }
      if (!address.ctrl.value.trim()) {
        api.setMessage('请填写退机地址');
        address.ctrl.focus();
        return null;
      }
      return {
        recipient: recipient.ctrl.value.trim(),
        phone: phone.ctrl.value.trim(),
        address: address.ctrl.value.trim(),
        remark: remark.ctrl.value.trim()
      };
    };
  } else {
    const locked = mode === 'jxy-reject-locked';
    const { group } = addSection('九讯云驳回信息');
    const deadlineNode = document.createElement('span');
    if (locked) {
      const expiredTime = row._jxyAppealExpired && row['申诉截止时间'] && row['申诉截止时间'] !== '—'
        ? row['申诉截止时间']
        : '2026-12-01 14:00:00';
      deadlineNode.innerHTML = `${expiredTime} <span class="jxy-badge jxy-badge-red">已截止</span>`;
    } else {
      deadlineNode.textContent = !row._jxyAppealExpired && row['申诉截止时间'] && row['申诉截止时间'] !== '—'
        ? row['申诉截止时间']
        : '2026-12-04 18:00:00';
    }
    group.append(summaryList([
      ['处理结果', '拒绝追差', 'jxy-danger-highlight'],
      ['运营备注', row['九讯云备注'] || '报价质检报告已记录后盖细微划痕，举证角度不清晰，档位差异不存在。'],
      ['是否允许申诉', locked ? '不允许' : '允许'],
      ['申诉截止时间', locked ? deadlineNode : deadlineNode]
    ]));

    addSection('追责单基础信息').group.append(identity);

    if (locked) {
      const roSec = addSection('我方推送九讯云的追差信息');
      renderJxyReadOnlySubmission(roSec.group, submitted);
    } else {
      const editSec = addSection('修改追责单');
      const appealForm = buildJxyPushForm(row, submitted);
      editSec.group.append(appealForm.element);
      controller.submitResend = api => {
        if (!appealForm.validate(api)) return false;
        const nextPayload = appealForm.payload();
        try { localStorage.setItem(jxySubmittedKey(row), JSON.stringify(nextPayload)); } catch (_) {}
        return true;
      };
    }
  }
  return content;
}

function createLinkedReturnOrder(row, addressInfo = {}) {
  try {
    const key = 'prototype:return-processing:v1.5:created';
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    const orderNo = 'CR20261203' + String(existing.length + 1).padStart(3, '0');
    const afterSaleNo = row['售后工单单号'] && row['售后工单单号'] !== '—' ? row['售后工单单号'] : '';
    const nowText = '2026-12-03 16:30:00';
    existing.unshift({
      '订单编号': orderNo,
      '订单状态': '待拣货',
      '发货类型': '回收退还',
      '关联单号': afterSaleNo,
      '客户名称': '九讯云（采货侠）',
      '联系人': addressInfo.recipient || '演示收货人',
      '联系电话': addressInfo.phone || '138****8800',
      '快递单号': '',
      '地址': addressInfo.address || '广东省深圳市南山区演示退机地址',
      '数量': '1',
      '销售类型': '',
      '拣货单': '',
      '创建时间': nowText,
      '备注': addressInfo.remark || `九讯云退机复核生成（采货侠单号：${row['采货侠单号'] || 'CHX20261201002'}）`,
      '仓位': row['单位'] || '深圳演示仓',
      '拍照图片': '',
      '条码': row['条码'] || 'DEMO-BAR-002',
      '实物码': 'SW-' + (row['订单号'] || '002')
    });
    localStorage.setItem(key, JSON.stringify(existing.slice(0, 10)));
    return orderNo;
  } catch (_) {
    return 'CR20261203001';
  }
}

function openOrderReview(row, forcedScenario) {
  const key = 'prototype:orders:v1.5:review:' + row['订单号'];
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch (_) {}

  const content = document.createElement('div');
  content.className = 'order-review-form';
  function makeIdentity() {
    const identity = document.createElement('section');
    identity.className = 'single-push-summary';
    for (const name of ['代理商', '实际差错价', '条码', '重大差错项']) {
      const item = document.createElement('div');
      const caption = document.createElement('span');
      caption.textContent = name + '：';
      item.append(caption, document.createTextNode(row[name] ?? '—'));
      identity.append(item);
    }
    return identity;
  }

  const identity = makeIdentity();
  const controls = new Map();
  function field(parent, name, tag = 'input', settings = {}) {
    const label = document.createElement('label');
    label.className = 'order-review-field';
    const caption = document.createElement('span');
    caption.textContent = name + '：';
    if (settings.required) caption.className = 'is-required';
    const control = document.createElement(tag);
    if (settings.options) {
      control.add(new Option('请选择' + name, ''));
      for (const option of settings.options) control.add(new Option(option, option));
    }
    if (tag === 'textarea') control.rows = 2;
    control.required = Boolean(settings.required);
    control.readOnly = Boolean(settings.readOnly);
    control.value = settings.readOnly ? settings.value : saved.fields?.[name] ?? '';
    if (settings.placeholder) control.placeholder = settings.placeholder;
    if (!settings.readOnly) controls.set(name, control);
    label.append(caption, control);
    parent.append(label);
    return control;
  }

  const rejection = document.createElement('section');
  rejection.className = 'order-review-rejection';
  field(rejection, '闲鱼拒绝原因', 'input', {readOnly: true, value: row['闲鱼拒绝原因'] ?? '问题不存在/举证不清晰（示例）'});
  field(rejection, '闲鱼拒绝原因描述', 'input', {readOnly: true, value: row['闲鱼拒绝原因描述'] ?? '不同意售后（示例）'});
  const demo = document.createElement('p');
  demo.className = 'order-review-demo';
  demo.textContent = '下拉枚举及选项映射为演示数据';
  content.append(identity, rejection, demo);

  const amount = field(content, '退差金额', 'input', {required: true});
  amount.type = 'number'; amount.min = '0'; amount.step = '0.01';
  field(content, '售后原因', 'select', {required: true, options: ['质检报告不符']});
  field(content, '追责原因', 'textarea', {readOnly: true, value: row['追责原因'] ?? '—'});

  const mappings = [
    {name: '明显弯曲', rows: [['屏幕外观完美', '屏幕外观完美'], ['屏幕划痕', '屏幕外观完美']]},
    {name: '屏幕划痕', rows: [['屏幕有划痕', '屏幕外观有瑕疵']]}
  ];
  const cards = Array.isArray(saved.cards) ? saved.cards : [{mapping: 0, selected: null, images: [], video: ''}];
  const selector = document.createElement('select');
  selector.setAttribute('aria-label', '追责选项');
  selector.add(new Option('请选择追责选项', ''));
  mappings.forEach((mapping, index) => selector.add(new Option(mapping.name, String(index))));
  const add = document.createElement('button');
  add.type = 'button'; add.textContent = '添加';
  const picker = document.createElement('div');
  picker.className = 'order-review-picker';
  picker.append(document.createTextNode('追责选项：'), selector, add);
  const list = document.createElement('div');
  content.append(picker, list);
  field(content, '处理类型', 'select', {required: true, options: ['补差']});
  field(content, '全程视频链接', 'input', {placeholder: '请输入全程视频链接'});
  field(content, '备注', 'textarea');

  const panels = document.createElement('div');
  const names = ['闲鱼复核', '小算盘协商', '小算盘退货', '小算盘驳回', '九讯云退机', '九讯云拒绝'];
  const consultationReview = {};
  const rejectionReview = {};
  const jxyReturnController = {};
  const jxyRejectOpenController = {};
  let consultationDeclined = false;
  let returnDeclined = false;
  let jxyRejectLocked = Boolean(row._jxyAppealExpired);
  let lastReturnAddress = null;

  const returnPanel = document.createElement('div');
  const returnStages = document.createElement('div');
  returnStages.className = 'calculator-return-stages';
  const returnReview = {};
  const decision = buildCalculatorConsultation(makeIdentity(), row, 'return-decision', returnReview);
  const shipment = buildCalculatorConsultation(makeIdentity(), row, 'return-shipment');
  returnPanel.append(decision, shipment);

  const jxyRejectPanel = document.createElement('div');
  const jxyRejectStages = document.createElement('div');
  jxyRejectStages.className = 'calculator-return-stages';
  const jxyRejectOpenView = buildJxyReviewPanel(makeIdentity(), row, 'jxy-reject-open', jxyRejectOpenController);
  const jxyRejectLockedView = buildJxyReviewPanel(makeIdentity(), row, 'jxy-reject-locked');
  jxyRejectPanel.append(jxyRejectOpenView, jxyRejectLockedView);

  const scenarioPanels = {
    '闲鱼复核': content,
    '小算盘协商': buildCalculatorConsultation(makeIdentity(), row, 'consultation', consultationReview),
    '小算盘退货': returnPanel,
    '小算盘驳回': buildCalculatorConsultation(makeIdentity(), row, 'rejection', rejectionReview),
    '九讯云退机': buildJxyReviewPanel(makeIdentity(), row, 'jxy-return', jxyReturnController),
    '九讯云拒绝': jxyRejectPanel
  };
  panels.append(...Object.values(scenarioPanels));

  let scenario = forcedScenario || row._reviewDefaultScenario || names[0];
  if (!names.includes(scenario)) scenario = names[0];
  let shipping = false;

  const modal = openPrototypeModal({
    title: '复核',
    content: panels,
    width: 920,
    confirmText: '重新推送',
    cancelText: '不追责',
    onConfirm(api) {
      if (scenario === '小算盘协商' && consultationDeclined) return consultationReview.submit(api);
      if (scenario === '小算盘退货' && !shipping && returnDeclined) return returnReview.submit(api);
      if (scenario === '小算盘协商' || (scenario === '小算盘退货' && !shipping)) {
        return validateReviewInput(remark, '请输入处理备注');
      }
      if (scenario === '小算盘退货') return validateReviewInput(tracking, '请输入快递单号');
      if (scenario === '小算盘驳回') return rejectionReview.submit(api);
      if (scenario === '九讯云退机') {
        const addrInfo = jxyReturnController.submitReturnAddress(api);
        if (!addrInfo) return false;
        lastReturnAddress = addrInfo;
        return true;
      }
      if (scenario === '九讯云拒绝') {
        if (jxyRejectLocked) {
          api.setMessage('当前订单不允许申诉，请操作「不追责」');
          return false;
        }
        return jxyRejectOpenController.submitResend(api);
      }
      for (const [name, control] of controls) {
        if (control.checkValidity()) continue;
        api.setMessage('请填写有效的' + name);
        control.reportValidity();
        return false;
      }
      return true;
    },
    onClose(reason) {
      if (reason === 'confirm' && scenario === '小算盘协商') {
        showPrototypeMessage(consultationDeclined ? '重新推送成功（模拟）' : '已同意协商（模拟）');
      } else if (reason === 'confirm' && scenario === '小算盘退货') {
        showPrototypeMessage(shipping ? '已提交快递单号（模拟）' : returnDeclined ? '重新推送成功（模拟）' : '已同意退货（模拟）');
      } else if (reason === 'confirm' && scenario === '九讯云退机') {
        const createdNo = createLinkedReturnOrder(row, lastReturnAddress || {});
        row['处理状态'] = '待处理';
        row['订单状态'] = '待退还';
        row['退机地址'] = `${lastReturnAddress.recipient} / ${lastReturnAddress.phone} / ${lastReturnAddress.address}`;
        if (typeof render === 'function') render();
        showPrototypeMessage(`已确认退机并生成退货处理单 ${createdNo}，回收订单状态更为待退还（模拟）`);
      } else if (reason === 'confirm' && scenario === '九讯云拒绝') {
        row['处理状态'] = '待处理';
        row['采货侠审核结果'] = '审核中';
        if (typeof render === 'function') render();
        showPrototypeMessage('重新推送成功，追责单状态转为待处理（模拟）');
      } else if (reason === 'confirm') {
        finishReview('重新推送成功（模拟）');
      }
      if (reason === 'no-accountability') openNoAccountabilityRemark(msg => {
        if (scenario.startsWith('九讯云')) {
          row['处理状态'] = '已关闭';
          row['处理方式'] = '不追责';
          if (typeof render === 'function') render();
        }
        finishReview(msg);
      });
    }
  });
  modal.element.classList.add('order-review-modal');
  const confirm = modal.element.querySelector('.prototype-modal-footer .green');
  const cancel = modal.element.querySelector('.prototype-modal-footer .gray');

  const remarkField = document.createElement('label');
  remarkField.className = 'consultation-review-remark';
  remarkField.hidden = true;
  const remarkCaption = document.createElement('span');
  remarkCaption.textContent = '备注';
  const remark = document.createElement('input');
  remark.type = 'text';
  remark.name = 'remark';
  remark.required = true;
  remark.placeholder = '请输入协商处理备注';
  remarkField.append(remarkCaption, remark);
  confirm.before(remarkField);

  const trackingField = remarkField.cloneNode(true);
  trackingField.querySelector('span').textContent = '快递单号';
  const tracking = trackingField.querySelector('input');
  tracking.name = 'back_tracking_no';
  tracking.placeholder = '请输入京东或顺丰快递单号';
  tracking.value = '';
  confirm.before(trackingField);

  function validateReviewInput(input, message) {
    if (input.value.trim()) return true;
    input.setCustomValidity(message);
    input.focus();
    input.reportValidity();
    return false;
  }
  for (const input of [remark, tracking]) {
    input.addEventListener('input', () => input.setCustomValidity(''));
  }
  cancel.onclick = () => {
    if (scenario === '九讯云退机') {
      modal.close('cancel');
      return;
    }
    modal.close('no-accountability');
  };

  const decline = document.createElement('button');
  decline.type = 'button';
  decline.className = 'gray';
  decline.textContent = '不同意';
  cancel.before(decline);
  decline.onclick = () => {
    if (!validateReviewInput(remark, '请输入处理备注')) return;
    if (scenario === '小算盘协商' && !consultationDeclined) {
      consultationDeclined = true;
      consultationReview.enable();
    } else if (scenario === '小算盘退货' && !shipping && !returnDeclined) {
      returnDeclined = true;
      returnReview.enable();
    } else return;
    updateScenario();
    confirm.focus({preventScroll: true});
  };

  const switcher = document.createElement('div');
  switcher.className = 'single-push-switcher';
  switcher.setAttribute('aria-label', '切换复核场景');
  const panel = document.createElement('div');
  panel.className = 'single-push-panel';
  while (modal.element.firstChild) panel.append(modal.element.firstChild);
  modal.element.classList.add('single-push-modal', 'consultation-review-modal');
  modal.element.append(switcher, returnStages, jxyRejectStages, panel);

  function selectButton(container, name, run) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.onclick = run;
    container.append(button);
    return button;
  }
  const tabs = names.map(name => selectButton(switcher, name, () => {
    scenario = name;
    updateScenario();
  }));
  const stages = ['是否同意退货', '填写快递单号'].map((name, index) => selectButton(returnStages, name, () => {
    shipping = index === 1;
    updateScenario();
  }));
  const jxyStages = ['允许申诉', '不允许申诉'].map((name, index) => selectButton(jxyRejectStages, name, () => {
    jxyRejectLocked = index === 1;
    updateScenario();
  }));

  function updateScenario() {
    const returning = scenario === '小算盘退货';
    const isJxyReturn = scenario === '九讯云退机';
    const isJxyReject = scenario === '九讯云拒绝';

    returnStages.hidden = !returning;
    jxyRejectStages.hidden = !isJxyReject;

    const deciding = (scenario === '小算盘协商' && !consultationDeclined) || (returning && !shipping && !returnDeclined);
    for (const [name, view] of Object.entries(scenarioPanels)) view.hidden = scenario !== name;
    decision.hidden = shipping;
    shipment.hidden = !shipping;
    jxyRejectOpenView.hidden = jxyRejectLocked;
    jxyRejectLockedView.hidden = !jxyRejectLocked;

    remarkField.hidden = !deciding;
    trackingField.hidden = !(returning && shipping);
    decline.hidden = !deciding;
    decline.textContent = '不同意';

    cancel.hidden = deciding || (returning && shipping);
    remark.placeholder = returning ? '请输入退货处理备注' : '请输入协商处理备注';
    remark.setCustomValidity('');

    confirm.hidden = isJxyReject && jxyRejectLocked;
    confirm.classList.remove('jxy-btn-disabled');
    confirm.title = '';
    if (deciding) {
      confirm.textContent = '同意';
    } else if (returning && shipping) {
      confirm.textContent = '已发货';
    } else if (isJxyReturn) {
      confirm.textContent = '确认退机';
    } else {
      confirm.textContent = '重新推送';
    }
    cancel.textContent = isJxyReturn ? '取消' : '不追责';

    for (const [buttons, active] of [
      [tabs, names.indexOf(scenario)],
      [stages, Number(shipping)],
      [jxyStages, Number(jxyRejectLocked)]
    ]) {
      buttons.forEach((button, index) => {
        button.className = index === active ? '' : 'white';
        button.setAttribute('aria-pressed', String(index === active));
      });
    }
    modal.setMessage('');
    panel.querySelector('.prototype-modal-body').scrollTop = 0;
  }
  updateScenario();

  function finishReview(message) {
    try { localStorage.removeItem(key); } catch (_) {}
    showPrototypeMessage(message);
  }

  add.onclick = () => {
    if (selector.value === '') { modal.setMessage('请先选择追责选项'); selector.focus(); return; }
    const mapping = Number(selector.value);
    if (cards.some(card => card.mapping === mapping)) { modal.setMessage('此追责选项已添加'); return; }
    cards.push({mapping, selected: null, images: [], video: ''});
    selector.value = '';
    modal.setMessage('');
    renderCards();
  };

  function renderCards() {
    list.replaceChildren();
    cards.forEach((card, index) => {
      const mapping = mappings[card.mapping];
      if (!mapping) return;
      const section = document.createElement('section');
      section.className = 'order-review-card';
      const heading = document.createElement('div');
      heading.className = 'order-review-card-header';
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'red'; remove.textContent = '删除';
      remove.onclick = () => { cards.splice(index, 1); renderCards(); add.focus(); };
      heading.append(document.createTextNode('追责选项 ' + (index + 1)), remove);
      const table = document.createElement('table');
      const header = table.createTHead().insertRow();
      for (const title of ['选择', '追责选项', '映射选项', '闲鱼选项']) {
        const th = document.createElement('th'); th.scope = 'col'; th.textContent = title; header.append(th);
      }
      const body = table.createTBody();
      mapping.rows.forEach(([mapped, platform], choice) => {
        const tr = body.insertRow();
        const radio = document.createElement('input');
        radio.type = 'radio'; radio.name = 'order-review-mapping-' + index;
        radio.checked = card.selected === choice;
        radio.setAttribute('aria-label', '选择' + mapped);
        radio.onchange = () => { card.selected = choice; };
        tr.insertCell().append(radio);
        for (const value of [mapping.name, mapped, platform]) tr.insertCell().textContent = value;
      });
      const evidence = document.createElement('div');
      evidence.className = 'order-review-evidence';
      evidence.append(document.createTextNode('图片补充证据：'));
      card.images.forEach((src, photoIndex) => {
        const preview = document.createElement('div');
        preview.className = 'order-review-preview';
        const image = document.createElement('img'); image.src = src; image.alt = '补充证据 ' + (photoIndex + 1);
        const clear = document.createElement('button'); clear.type = 'button'; clear.className = 'red'; clear.textContent = '×';
        clear.setAttribute('aria-label', '删除图片 ' + (photoIndex + 1));
        clear.onclick = () => { card.images.splice(photoIndex, 1); renderCards(); };
        preview.append(image, clear); evidence.append(preview);
      });
      const upload = document.createElement('input');
      upload.type = 'file'; upload.accept = 'image/*'; upload.hidden = true;
      const choose = document.createElement('button');
      choose.type = 'button'; choose.className = 'white'; choose.textContent = '+ 添加图片';
      choose.disabled = card.images.length >= 9;
      choose.onclick = () => upload.click();
      upload.onchange = () => {
        const file = upload.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) { modal.setMessage('请选择图片文件'); return; }
        choose.disabled = true;
        const reader = new FileReader();
        reader.onload = () => {
          if (!modal.element.open || !cards.includes(card) || card.images.length >= 9) return;
          card.images.push(reader.result);
          renderCards();
        };
        reader.onerror = () => { choose.disabled = false; modal.setMessage('图片读取失败'); };
        reader.readAsDataURL(file);
      };
      evidence.append(upload, choose, document.createTextNode(card.images.length + '/9'));
      const video = document.createElement('label');
      video.className = 'order-review-field';
      const link = document.createElement('input');
      link.placeholder = '请输入视频链接'; link.value = card.video;
      link.oninput = () => { card.video = link.value; };
      video.append(document.createTextNode('视频补充证据：'), link);
      section.append(heading, table, evidence, video);
      list.append(section);
    });
  }
  renderCards();
}

function openNoAccountabilityRemark(finishReview) {
  const content = document.createElement('div');
  content.className = 'order-review-field';
  const label = document.createElement('span');
  label.textContent = '备注：';

  const quickRemark = document.createElement('select');
  quickRemark.setAttribute('aria-label', '快捷备注');
  quickRemark.add(new Option('快捷备注', ''));
  for (const reason of ['举证不充分', '复核后无差错', '认可渠道商判责结果']) {
    quickRemark.add(new Option(reason + '（示例）', reason));
  }

  const extraRemark = document.createElement('textarea');
  extraRemark.rows = 2;
  extraRemark.placeholder = '补充备注';
  extraRemark.setAttribute('aria-label', '补充备注');
  content.append(label, quickRemark, extraRemark);

  const modal = openPrototypeModal({title: '不追责备注', content, width: 760,
    confirmText: '确认备注', cancelText: '不备注',
    onConfirm(api) {
      if (quickRemark.value || extraRemark.value.trim()) return true;
      api.setMessage('请选择快捷备注或填写补充备注');
      quickRemark.focus();
      return false;
    },
    onClose(reason) {
      if (reason === 'confirm') finishReview('已按不追责处理并备注，状态转为已关闭（模拟）');
      if (reason === 'without-remark') finishReview('已按不追责处理，状态转为已关闭（模拟）');
    }
  });
  modal.element.querySelector('.prototype-modal-footer .gray').onclick = () => modal.close('without-remark');
}
