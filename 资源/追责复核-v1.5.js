// v1.5 追责复核：完整继承 v1.3 闲鱼与小算盘复核，新增九讯云（采货侠）「九讯云退机」「九讯云拒绝」场景及置灰联动。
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
    name: '包装及配件缺失（无子级示例）',
    children: []
  }
];

function jxySubmittedKey(row) {
  return 'prototype:orders:v1.5:single-push:' + row['订单号'] + ':jiuxunyun:submitted';
}

function defaultJxySubmittedSample(row) {
  return {
    parentType: 'T100',
    childType: 'T102',
    tracingTypeLabels: ['屏幕与显示', '内屏漏液/黑斑/线条'],
    tracingTypeList: ['T100', 'T102'],
    tracingAmountYuan: '120.00',
    tracingAmountFen: 12000,
    tracingRemark: '签收拆包验机发现内屏右上角存在明显漏液黑斑，采货侠原质检报告未披露该重大瑕疵，申请追差120元。',
    picList: [
      { name: '验机亮屏漏液实拍_01.png', picUrl: '../资源/待审核售后-凭证截图.png' }
    ],
    videoList: [
      { videoUrl: 'https://oss-demo.shanhui.cn/qc-video/CHX20261201-unbox.mp4', videoDuration: 48 }
    ],
    version: Number(row['版本号'] || 1) || 1
  };
}

let jxyFormSeq = 0;
function buildJxyPushForm(row, initial, options = {}) {
  const seq = ++jxyFormSeq;
  const root = document.createElement('div');
  root.className = 'jxy-push-form';

  const typeWrap = document.createElement('div');
  typeWrap.className = 'order-review-field';
  const typeCaption = document.createElement('span');
  typeCaption.className = 'is-required';
  typeCaption.textContent = '追差类型（一级/二级级联）';
  const cascadeRow = document.createElement('div');
  cascadeRow.className = 'jxy-cascade-row';
  const parentSelect = document.createElement('select');
  parentSelect.setAttribute('aria-label', '追差一级类型');
  parentSelect.add(new Option('请选择一级追差类型', ''));
  for (const cat of JXY_TRACING_TYPES) {
    parentSelect.add(new Option(cat.name, cat.code));
  }
  const childSelect = document.createElement('select');
  childSelect.setAttribute('aria-label', '追差二级子类型');

  function syncChildOptions(selectedChild = '') {
    childSelect.replaceChildren();
    const cat = JXY_TRACING_TYPES.find(item => item.code === parentSelect.value);
    if (!cat) {
      childSelect.add(new Option('请先选择一级类型', ''));
      childSelect.disabled = true;
      return;
    }
    if (!cat.children.length) {
      childSelect.add(new Option('当前一级类型无子级（可直接提交）', ''));
      childSelect.disabled = true;
      return;
    }
    childSelect.disabled = false;
    childSelect.add(new Option('请选择二级子类型（必选到子级）', ''));
    for (const sub of cat.children) {
      childSelect.add(new Option(sub.name, sub.code));
    }
    if (selectedChild && cat.children.some(sub => sub.code === selectedChild)) {
      childSelect.value = selectedChild;
    }
  }
  if (initial?.parentType) parentSelect.value = initial.parentType;
  syncChildOptions(initial?.childType || '');
  parentSelect.addEventListener('change', () => syncChildOptions(''));

  cascadeRow.append(parentSelect, childSelect);
  const typeHint = document.createElement('p');
  typeHint.className = 'jxy-field-hint';
  typeHint.textContent = '数据来自采货侠「查看支持的追差类型（tracing-types）」接口；返回 childList 时必须选到二级子级。';
  typeWrap.append(typeCaption, cascadeRow, typeHint);
  root.append(typeWrap);

  const amountLabel = document.createElement('label');
  amountLabel.className = 'order-review-field';
  const amountTitle = document.createElement('span');
  amountTitle.className = 'is-required';
  amountTitle.textContent = options.isAppeal ? '申诉追差金额（元）' : '申请追差金额（元）';
  const amountInput = document.createElement('input');
  amountInput.type = 'number';
  amountInput.step = '0.01';
  amountInput.min = '0.01';
  amountInput.placeholder = '请输入追差金额（单位：元，如 120.00）';
  amountInput.value = initial?.tracingAmountYuan || '';
  const amountHint = document.createElement('p');
  amountHint.className = 'jxy-field-hint';
  function updateFenHint() {
    const val = Number(amountInput.value);
    if (Number.isFinite(val) && val > 0) {
      amountHint.textContent = `页面按元录入，提交接口时自动换算为分：tracingAmount = ${Math.round(val * 100)} 分`;
    } else {
      amountHint.textContent = '页面按元录入（保留两位小数），提交接口时系统自动换算为分（tracingAmount）。';
    }
  }
  amountInput.addEventListener('input', updateFenHint);
  updateFenHint();
  amountLabel.append(amountTitle, amountInput, amountHint);
  root.append(amountLabel);

  const remarkLabel = document.createElement('label');
  remarkLabel.className = 'order-review-field';
  const remarkTitle = document.createElement('span');
  remarkTitle.className = 'is-required';
  remarkTitle.textContent = '追差备注（tracingRemark）';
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

  // 图片凭证 picList（必填，最多 9 张）
  const picSection = document.createElement('div');
  picSection.className = 'order-review-field';
  const picTitle = document.createElement('span');
  picTitle.className = 'is-required';
  picTitle.textContent = '图片凭证（picList · 最多 9 张）';
  const picBox = document.createElement('div');
  picBox.className = 'jxy-evidence-box';
  const picHead = document.createElement('div');
  picHead.className = 'jxy-evidence-head';
  const picCount = document.createElement('span');
  const picBtns = document.createElement('div');
  picBtns.style.cssText = 'display:flex;gap:8px;align-items:center';
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.hidden = true;
  const uploadBtn = document.createElement('button');
  uploadBtn.type = 'button';
  uploadBtn.className = 'white';
  uploadBtn.textContent = '+ 本地选图';
  uploadBtn.onclick = () => fileInput.click();
  picBtns.append(fileInput, uploadBtn);
  picHead.append(picCount, picBtns);

  const picGrid = document.createElement('div');
  picGrid.className = 'jxy-pic-grid';
  const picUrlRow = document.createElement('div');
  picUrlRow.className = 'jxy-url-row';
  const picUrlInput = document.createElement('input');
  picUrlInput.type = 'url';
  picUrlInput.placeholder = '或粘贴验机差异图片 URL 后点击添加';
  picUrlInput.setAttribute('aria-label', '图片凭证链接');
  const addPicUrlBtn = document.createElement('button');
  addPicUrlBtn.type = 'button';
  addPicUrlBtn.className = 'white';
  addPicUrlBtn.textContent = '添加链接';
  picUrlRow.append(picUrlInput, addPicUrlBtn);

  const pics = Array.isArray(initial?.picList) ? initial.picList.map(p => ({ ...p })) : [];
  function renderPics() {
    picGrid.replaceChildren();
    pics.forEach((pic, idx) => {
      const tile = document.createElement('div');
      tile.className = 'jxy-pic-item';
      const img = document.createElement('img');
      img.src = pic.picUrl;
      img.alt = pic.name || ('图片凭证 ' + (idx + 1));
      img.onclick = () => openPrototypeImageViewer({ src: pic.picUrl, title: img.alt, trigger: img });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'jxy-pic-del';
      del.textContent = '×';
      del.setAttribute('aria-label', '删除图片凭证 ' + (idx + 1));
      del.onclick = () => { pics.splice(idx, 1); renderPics(); };
      tile.append(img, del);
      picGrid.append(tile);
    });
    picCount.textContent = `已添加 ${pics.length}/9 张（传入 picList[].picUrl, name）`;
    const full = pics.length >= 9;
    uploadBtn.disabled = full;
    addPicUrlBtn.disabled = full;
    picUrlInput.disabled = full;
  }
  addPicUrlBtn.onclick = () => {
    const val = picUrlInput.value.trim();
    if (!val || pics.length >= 9) return;
    pics.push({ name: `凭证图片_${pics.length + 1}.png`, picUrl: val });
    picUrlInput.value = '';
    renderPics();
  };
  fileInput.onchange = () => {
    const f = fileInput.files[0];
    if (!f || pics.length >= 9) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (pics.length < 9) {
        pics.push({ name: f.name, picUrl: reader.result });
        renderPics();
      }
    };
    reader.readAsDataURL(f);
    fileInput.value = '';
  };
  renderPics();
  picBox.append(picHead, picGrid, picUrlRow);
  picSection.append(picTitle, picBox);
  root.append(picSection);

  // 视频凭证 videoList（必填，支持多个）
  const videoSection = document.createElement('div');
  videoSection.className = 'order-review-field';
  const videoTitle = document.createElement('span');
  videoTitle.className = 'is-required';
  videoTitle.textContent = '视频凭证（videoList · 支持多条）';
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
    urlInput.placeholder = '粘贴拆包/验机视频 URL（videoList[].videoUrl）';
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
  const videoHint = document.createElement('p');
  videoHint.className = 'jxy-field-hint';
  videoHint.textContent = '注：九讯云接口文档标记 picList、videoList、tracingRemark 均为必填（是否可放宽为图片/视频二选一见 PRD 待确认问题）。';
  videoBox.append(videoRows, addVideoBtn, videoHint);
  videoSection.append(videoTitle, videoBox);
  root.append(videoSection);

  function payload() {
    const cat = JXY_TRACING_TYPES.find(item => item.code === parentSelect.value);
    const sub = cat?.children.find(item => item.code === childSelect.value);
    const amountVal = Number(amountInput.value || 0);
    const pendingPicUrl = picUrlInput.value.trim();
    const finalPics = pendingPicUrl && pics.length < 9
      ? [...pics, { name: `凭证图片_${pics.length + 1}.png`, picUrl: pendingPicUrl }]
      : pics.slice();
    return {
      parentType: parentSelect.value,
      childType: childSelect.value,
      tracingTypeLabels: [cat?.name, sub?.name].filter(Boolean),
      tracingTypeList: [parentSelect.value, childSelect.value].filter(Boolean),
      tracingAmountYuan: amountVal ? amountVal.toFixed(2) : '',
      tracingAmountFen: Math.round(amountVal * 100),
      tracingRemark: remarkInput.value.trim(),
      picList: finalPics,
      videoList: Array.from(videoRows.querySelectorAll('input'), el => el.value.trim())
        .filter(Boolean)
        .map(videoUrl => ({ videoUrl })),
      version: options.incrementVersion
        ? (Number(initial?.version || row['版本号'] || 1) || 1) + 1
        : (Number(row['版本号'] || initial?.version || 1) || 1)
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
      api.setMessage('该追差类型包含子级，必须选择到二级子类型');
      childSelect.focus();
      return false;
    }
    const val = Number(amountInput.value);
    if (!Number.isFinite(val) || val <= 0) {
      api.setMessage('请输入大于 0 的有效追差金额（元）');
      amountInput.focus();
      return false;
    }
    if (!remarkInput.value.trim()) {
      api.setMessage('请填写追差备注（tracingRemark 必填）');
      remarkInput.focus();
      return false;
    }
    const data = payload();
    if (!data.picList.length) {
      api.setMessage('请至少添加 1 张图片凭证（最多 9 张）');
      picUrlInput.focus();
      return false;
    }
    if (!data.videoList.length) {
      api.setMessage('请至少填写 1 条有效视频凭证链接（videoList 必填）');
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
  roField('申请追差类型', (submitted.tracingTypeLabels || ['屏幕与显示', '内屏漏液/黑斑/线条']).join(' / '));
  roField('申请追差金额（元）', '￥' + (submitted.tracingAmountYuan || '120.00') + `（接口传值 ${submitted.tracingAmountFen || 12000} 分 · 版本 V${submitted.version || 1}）`);
  roField('追差备注', submitted.tracingRemark || '—', true);
  const evTitle = document.createElement('p');
  evTitle.style.margin = '10px 0 6px';
  evTitle.textContent = '已提交图片与视频凭证';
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
    badge.textContent = '视频链接';
    tile.append(badge);
    tile.onclick = () => openConsultationVideo(vid.videoUrl, '视频凭证 ' + (idx + 1), tile);
    gallery.append(tile);
  }
  container.append(evTitle, gallery);
}

// 构建九讯云复核面板（type: 'jxy-return' | 'jxy-reject-open' | 'jxy-reject-locked'）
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
    const { group } = addSection('九讯云退机回传信息（auditResult=4）');
    const logisticsNo = row['退回物流单号'] && row['退回物流单号'] !== '—' ? row['退回物流单号'] : 'SF1234567890';
    const logisticsNode = document.createElement('span');
    logisticsNode.innerHTML = `<strong>${logisticsNo}</strong> <span class="jxy-badge jxy-badge-blue">同意退机后自动写入退货处理单</span>`;
    group.append(summaryList([
      ['处理结果', '退机-待结算（auditResult=4）', 'calculator-review-highlight'],
      ['采货侠回收单ID', row['采货侠回收单ID'] && row['采货侠回收单ID'] !== '—' ? row['采货侠回收单ID'] : '9800120261201002'],
      ['核定追差类型', '屏幕与显示 / 内屏漏液/黑斑/线条'],
      ['退回物流单号', logisticsNode],
      ['采货侠追差备注', '实物内屏存在漏液争议，渠道商申请退机处理，请寄回设备后结算退款。']
    ]));
    const banner = document.createElement('div');
    banner.className = 'jxy-alert-banner is-info';
    banner.textContent = '操作说明：点击「同意退机」将自动在【仓库管理 > 退货处理单】创建单据（关联单号取售后单号，无售后单则为空；回填退回物流单号），追责单转为「待处理」等待采货侠退机结算（auditResult=5）。若「不同意退机」，可在当前弹窗直接修改表单重新推送（version+1）或按不追责关闭。';
    group.append(banner);

    addSection('追责单基础信息').group.append(identity);

    const prevSec = addSection('我方推送九讯云的追差申请信息');
    renderJxyReadOnlySubmission(prevSec.group, submitted);
    const readOnlyChildren = [...prevSec.group.children];
    const editorForm = buildJxyPushForm(row, submitted, { incrementVersion: true });
    editorForm.element.hidden = true;
    prevSec.group.append(editorForm.element);

    controller.enableDeclineEdit = () => {
      const hl = group.querySelector('.calculator-review-highlight');
      if (hl) hl.textContent = '退机-待结算（我方不同意退机 · 修改后重新推送 V' + ((submitted.version || 1) + 1) + '）';
      prevSec.heading.textContent = '修改追差申请并重新推送（提交后 version 自动 +1）';
      for (const el of readOnlyChildren) el.hidden = true;
      editorForm.element.hidden = false;
    };
    controller.submitResend = api => {
      if (!editorForm.validate(api)) return false;
      const nextPayload = editorForm.payload();
      try { localStorage.setItem(jxySubmittedKey(row), JSON.stringify(nextPayload)); } catch (_) {}
      return true;
    };
  } else {
    const locked = mode === 'jxy-reject-locked';
    const { group } = addSection('九讯云拒绝追差回传信息（auditResult=6）');
    const deadlineNode = document.createElement('span');
    if (locked) {
      deadlineNode.innerHTML = `2026-12-01 14:00:00 <span class="jxy-badge jxy-badge-red">已截止 / 不可申诉</span>`;
    } else {
      deadlineNode.innerHTML = `${row['申诉截止时间'] && row['申诉截止时间'] !== '—' ? row['申诉截止时间'] : '2026-12-02 18:00:00'} <span class="jxy-badge jxy-badge-orange">剩余 22小时55分（距截止 ≤2h 机器人升级提醒）</span>`;
    }
    group.append(summaryList([
      ['处理结果', '拒绝追差（auditResult=6）', 'jxy-danger-highlight'],
      ['实际追差金额', '￥0.00（拒绝后采货侠返回 tracingAmount=0）'],
      ['采货侠回收单ID', row['采货侠回收单ID'] && row['采货侠回收单ID'] !== '—' ? row['采货侠回收单ID'] : '9800120261201003'],
      ['核定追差类型', '外观与边框 / 后盖碎裂/明显划痕'],
      ['采货侠拒绝备注', '报价质检报告已记录后盖细微划痕，举证角度不清晰，档位差异不存在。'],
      ['是否允许申诉', locked ? '否（appeal=false 或已超过 appealDeadline）' : '是（appeal=true，允许在截止前发起申诉）'],
      ['申诉截止时间', deadlineNode]
    ]));

    const banner = document.createElement('div');
    banner.className = 'jxy-alert-banner ' + (locked ? 'is-danger' : '');
    banner.textContent = locked
      ? '置灰拦截说明：当前单据 appeal=false 或已超过申诉截止时间（appealDeadline），「发起申诉」按钮置灰不可用；到达 appealDeadline 未处理时系统自动触发“不申诉”关闭追责单（处理方式=不追责）。'
      : '申诉与重推说明：当前处于申诉有效期内，可调整追差金额并补充清晰图片/视频举证后点击「发起申诉（optType=2，version+1）」或「重新推送」，提交后状态由待复核转为待处理。';
    group.append(banner);

    addSection('追责单基础信息').group.append(identity);

    if (locked) {
      const roSec = addSection('我方原追差申请信息（只读）');
      renderJxyReadOnlySubmission(roSec.group, submitted);
    } else {
      const editSec = addSection('发起申诉 / 重新推送表单（基于原申请回填，提交后 version 自动升至 V' + ((submitted.version || 1) + 1) + '）');
      const appealForm = buildJxyPushForm(row, submitted, { isAppeal: true, incrementVersion: true });
      editSec.group.append(appealForm.element);
      controller.submitAppealOrResend = api => {
        if (!appealForm.validate(api)) return false;
        const nextPayload = appealForm.payload();
        try { localStorage.setItem(jxySubmittedKey(row), JSON.stringify(nextPayload)); } catch (_) {}
        return true;
      };
    }
  }
  return content;
}

function createLinkedReturnOrder(row) {
  try {
    const key = 'prototype:return-processing:v1.5:created';
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    const orderNo = 'CR20261201' + String(existing.length + 9).padStart(3, '0');
    const afterSaleNo = row['售后工单单号'] && row['售后工单单号'] !== '—' ? row['售后工单单号'] : '';
    const logisticsNo = row['退回物流单号'] && row['退回物流单号'] !== '—' ? row['退回物流单号'] : 'SF1234567890';
    existing.unshift({
      '订单编号': orderNo,
      '订单状态': '待拣货',
      '发货类型': '回收退还',
      '关联单号': afterSaleNo,
      '客户名称': '九讯云（采货侠）',
      '联系人': '采货侠退货仓',
      '联系电话': '138****8800',
      '快递单号': logisticsNo,
      '地址': '广东省深圳市南山区采货侠指定退机收货仓',
      '数量': '1',
      '销售类型': '',
      '拣货单': '',
      '创建时间': '2026-12-01 19:05:00',
      '备注': `九讯云追责同意退机自动创建（采货侠单号：${row['采货侠单号'] || 'CHX20261201002'}）`,
      '仓位': row['单位'] || '深圳演示仓',
      '拍照图片': '',
      '条码': row['条码'] || 'DEMO-BAR-002',
      '实物码': 'SW-' + (row['订单号'] || '002')
    });
    localStorage.setItem(key, JSON.stringify(existing.slice(0, 10)));
    return orderNo;
  } catch (_) {
    return 'CR20261201009';
  }
}

function openOrderReview(row, forcedScenario) {
  const key = 'prototype:orders:v1.5:review:' + row['订单号'];
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch (_) {}

  const content = document.createElement('div');
  content.className = 'order-review-form';
  function makeIdentity(includeJxyMeta = false) {
    const identity = document.createElement('section');
    identity.className = 'single-push-summary';
    const baseFields = ['代理商', '实际差错价', '条码', '重大差错项'];
    if (includeJxyMeta) {
      baseFields.push('采货侠单号', '采货侠回收单ID');
    }
    for (const name of baseFields) {
      const item = document.createElement('div');
      const caption = document.createElement('span');
      caption.textContent = name + '：';
      item.append(caption, document.createTextNode(row[name] ?? '—'));
      identity.append(item);
    }
    return identity;
  }

  const identity = makeIdentity(false);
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
  let jxyReturnDeclined = false;
  let jxyRejectLocked = Boolean(row._jxyAppealExpired);
  let jxySubmitKind = 'appeal';

  const returnPanel = document.createElement('div');
  const returnStages = document.createElement('div');
  returnStages.className = 'calculator-return-stages';
  const returnReview = {};
  const decision = buildCalculatorConsultation(makeIdentity(false), row, 'return-decision', returnReview);
  const shipment = buildCalculatorConsultation(makeIdentity(false), row, 'return-shipment');
  returnPanel.append(decision, shipment);

  const jxyRejectPanel = document.createElement('div');
  const jxyRejectStages = document.createElement('div');
  jxyRejectStages.className = 'calculator-return-stages';
  const jxyRejectOpenView = buildJxyReviewPanel(makeIdentity(true), row, 'jxy-reject-open', jxyRejectOpenController);
  const jxyRejectLockedView = buildJxyReviewPanel(makeIdentity(true), row, 'jxy-reject-locked');
  jxyRejectPanel.append(jxyRejectOpenView, jxyRejectLockedView);

  const scenarioPanels = {
    '闲鱼复核': content,
    '小算盘协商': buildCalculatorConsultation(makeIdentity(false), row, 'consultation', consultationReview),
    '小算盘退货': returnPanel,
    '小算盘驳回': buildCalculatorConsultation(makeIdentity(false), row, 'rejection', rejectionReview),
    '九讯云退机': buildJxyReviewPanel(makeIdentity(true), row, 'jxy-return', jxyReturnController),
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
        if (jxyReturnDeclined) return jxyReturnController.submitResend(api);
        return true;
      }
      if (scenario === '九讯云拒绝') {
        if (jxyRejectLocked) {
          api.setMessage('当前单据 appeal=false 或已超过申诉截止时间，重新推送权限待与采货侠确认，请操作「不追责」');
          return false;
        }
        jxySubmitKind = 'resend';
        return jxyRejectOpenController.submitAppealOrResend(api);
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
        if (jxyReturnDeclined) {
          row['处理状态'] = '待处理';
          if (typeof render === 'function') render();
          showPrototypeMessage('已重新推送九讯云追差申请（version+1），状态转为待处理（模拟）');
        } else {
          const createdNo = createLinkedReturnOrder(row);
          row['处理状态'] = '待处理';
          if (typeof render === 'function') render();
          showPrototypeMessage(`已同意退机，自动创建退货处理单 ${createdNo} 并回填退回物流单号，状态转为待处理（模拟）`);
        }
      } else if (reason === 'confirm' && scenario === '九讯云拒绝') {
        row['处理状态'] = '待处理';
        if (typeof render === 'function') render();
        showPrototypeMessage('已重新推送九讯云追差申请（optType=1, version+1），状态转为待处理（模拟）');
      } else if (reason === 'jxy-appeal') {
        row['处理状态'] = '待处理';
        if (typeof render === 'function') render();
        showPrototypeMessage('已向九讯云发起申诉（optType=2, version+1），状态由待复核转为待处理（模拟）');
      } else if (reason === 'confirm') {
        finishReview('重新推送成功（模拟）');
      }
      if (reason === 'no-accountability') openNoAccountabilityRemark(msg => {
        if (scenario.startsWith('九讯云')) {
          row['处理状态'] = '已关闭';
          if (typeof render === 'function') render();
        }
        finishReview(msg);
      });
    }
  });
  modal.element.classList.add('order-review-modal');
  const confirm = modal.element.querySelector('.prototype-modal-footer .green');
  const cancel = modal.element.querySelector('.prototype-modal-footer .gray');

  // 九讯云「发起申诉（optType=2）」主按钮
  const jxyAppealBtn = document.createElement('button');
  jxyAppealBtn.type = 'button';
  jxyAppealBtn.textContent = '发起申诉（optType=2）';
  jxyAppealBtn.onclick = () => {
    if (jxyRejectLocked) {
      modal.setMessage('已超过申诉截止时间（appealDeadline）或采货侠不允许申诉（appeal=false），无法发起申诉');
      return;
    }
    jxySubmitKind = 'appeal';
    if (!jxyRejectOpenController.submitAppealOrResend(modal)) return;
    modal.close('jxy-appeal');
  };
  confirm.before(jxyAppealBtn);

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
  cancel.onclick = () => modal.close('no-accountability');

  const decline = document.createElement('button');
  decline.type = 'button';
  decline.className = 'gray';
  decline.textContent = '不同意';
  cancel.before(decline);
  decline.onclick = () => {
    if (scenario === '九讯云退机' && !jxyReturnDeclined) {
      jxyReturnDeclined = true;
      jxyReturnController.enableDeclineEdit();
      updateScenario();
      confirm.focus({preventScroll: true});
      return;
    }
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
  const jxyStages = ['可申诉（appeal=true · 未超期）', '不可申诉 / 已超期（按钮置灰）'].map((name, index) => selectButton(jxyRejectStages, name, () => {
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
    jxyAppealBtn.hidden = !isJxyReject;
    jxyAppealBtn.classList.toggle('jxy-btn-disabled', isJxyReject && jxyRejectLocked);
    jxyAppealBtn.title = jxyRejectLocked ? 'appeal=false 或已超过申诉截止时间，申诉按钮置灰' : '';

    decline.hidden = !(deciding || (isJxyReturn && !jxyReturnDeclined));
    decline.textContent = isJxyReturn ? '不同意退机' : '不同意';

    cancel.hidden = deciding || (returning && shipping);
    remark.placeholder = returning ? '请输入退货处理备注' : '请输入协商处理备注';
    remark.setCustomValidity('');

    confirm.classList.remove('jxy-btn-disabled');
    confirm.title = '';
    if (deciding) {
      confirm.textContent = '同意';
    } else if (returning && shipping) {
      confirm.textContent = '已发货';
    } else if (isJxyReturn && !jxyReturnDeclined) {
      confirm.textContent = '同意退机';
    } else if (isJxyReturn && jxyReturnDeclined) {
      confirm.textContent = '重新推送（version+1）';
    } else if (isJxyReject) {
      confirm.textContent = jxyRejectLocked ? '重新推送（待确认）' : '重新推送';
      if (jxyRejectLocked) {
        confirm.classList.add('jxy-btn-disabled');
        confirm.title = 'appeal=false 或已超期时是否允许重新推送待与采货侠确认，默认置灰';
      }
    } else {
      confirm.textContent = '重新推送';
    }
    cancel.textContent = '不追责';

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
  for (const reason of ['举证不充分', '复核后无差错', '采货侠拒绝追差认可原判']) {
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
