/* 仅供 V1.4 三方售后进度查询页本地演示，不调用真实业务接口。 */
(() => {
  const COPY_ICON = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4.5" width="8.5" height="9" rx="1.4"/><path d="M11 4.5V3.4A1.4 1.4 0 0 0 9.6 2H3.9A1.4 1.4 0 0 0 2.5 3.4v7.2A1.4 1.4 0 0 0 3.9 12H5"/></svg>';
  const CHECK_ICON = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.2 3 3 6-6.2"/></svg>';
  const CROSS_ICON = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4.5 4.5 11.5 11.5M11.5 4.5l-7 7"/></svg>';

  // 演示用脱敏数据：以「三方原始单号」为唯一精确查询键；
  // 基本信息仅保留三方原始单号、售后方式、商品机型、申请时间；
  // 进展明细仅呈现操作日志中的操作时间、新状态、备注与原因（不含操作人与旧状态）。
  const TICKETS_BY_ORIGINAL_ORDER = {
    JD2026111700188: [
      {
        originalOrderNo: 'JD2026111700188',
        afterOrder: 'SH2026110650166',
        model: 'iPhone 12 (128G)',
        method: '调价',
        status: '待总部处理',
        tone: 'info',
        appliedAt: '2026-11-27 17:15:37',
        updatedAt: '2026-11-30 11:09:50',
        stepStage: 3,
        stepTimes: ['11-27 17:15', '11-28 17:32', '处理中', '', ''],
        logs: [
          {
            time: '2026-11-30 11:09:50',
            status: '待总部处理',
            remark: '不同意补差',
            reason: ''
          },
          {
            time: '2026-11-29 11:51:12',
            status: '待客户确认',
            remark: '售后补差金额：40.00元，请确认。超48h未确认，补差金额将自动生效。',
            reason: ''
          },
          {
            time: '2026-11-28 21:49:25',
            status: '待总部处理',
            remark: '商品已寄回出库，请注意签收',
            reason: ''
          },
          {
            time: '2026-11-28 17:32:29',
            status: '待总部处理',
            remark: '检测完成',
            reason: ''
          },
          {
            time: '2026-11-28 16:40:55',
            status: '待检测',
            remark: '售后收货拆包完成，已进入复检队列',
            reason: ''
          },
          {
            time: '2026-11-27 19:17:27',
            status: '待收货',
            remark: '快递已寄出，单号：SF0207071900001',
            reason: ''
          },
          {
            time: '2026-11-27 17:31:40',
            status: '待填写单号',
            remark: '售后申请已受理，请把机器寄至平台检测，48小时内填写快递单号',
            reason: '请寄回机器进行复检核实。核实后进行补差，机器原返寄回。（暗拍仅做补差）如复检发现无申诉问题，则售后失败、机器原返寄回。'
          },
          {
            time: '2026-11-27 17:15:37',
            status: '待检测审核',
            remark: '您的售后申请已提交检测审核，24h内出结果',
            reason: '外观划痕/功能异常待核实，发起售后申请。'
          }
        ]
      }
    ],
    JD2026111700194: [
      {
        originalOrderNo: 'JD2026111700194',
        afterOrder: 'SH2026110649834',
        model: 'iPhone 13 (128G)',
        method: '调价',
        status: '待客户确认',
        tone: 'warn',
        appliedAt: '2026-11-16 16:04:36',
        updatedAt: '2026-11-17 14:03:05',
        stepStage: 4,
        stepTimes: ['11-16 16:04', '11-17 10:02', '11-17 14:03', '待确认', ''],
        logs: [
          {
            time: '2026-11-17 14:03:05',
            status: '待客户确认',
            remark: '售后补差金额：66.00元，请确认。超48h未确认，补差金额将自动生效。',
            reason: ''
          },
          {
            time: '2026-11-17 10:02:48',
            status: '待总部处理',
            remark: '检测完成',
            reason: ''
          },
          {
            time: '2026-11-16 17:54:54',
            status: '待检测',
            remark: '该机器已触发前置售后，售后客服受理中，请耐心等待',
            reason: ''
          },
          {
            time: '2026-11-16 16:04:36',
            status: '待检测审核',
            remark: '您的售后申请已提交检测审核，24h内出结果',
            reason: ''
          }
        ]
      }
    ],
    JD2026111700311: [
      {
        originalOrderNo: 'JD2026111700311',
        afterOrder: 'SH2026111346128',
        model: '小米14 (256G)',
        method: '退货',
        status: '待检测',
        tone: 'info',
        appliedAt: '2026-11-15 10:06:12',
        updatedAt: '2026-11-17 09:22:18',
        stepStage: 2,
        stepTimes: ['11-15 10:06', '检测中', '', '', ''],
        logs: [
          {
            time: '2026-11-17 09:22:18',
            status: '待检测',
            remark: '售后收货拆包完成，已安排实物复检',
            reason: ''
          },
          {
            time: '2026-11-15 18:10:02',
            status: '待收货',
            remark: '快递已寄出，单号：SF2026111546128',
            reason: ''
          },
          {
            time: '2026-11-15 14:18:40',
            status: '待填写单号',
            remark: '售后申请已受理，请把机器寄至平台检测，48小时内填写快递单号',
            reason: '请按退货地址寄回机器复检，核实属实后按退货退款流程处理。'
          },
          {
            time: '2026-11-15 10:06:12',
            status: '待检测审核',
            remark: '您的售后申请已提交检测审核，24h内出结果',
            reason: ''
          }
        ]
      }
    ],
    JD2026111700410: [
      {
        originalOrderNo: 'JD2026111700410',
        afterOrder: 'SH2026110650170',
        model: 'iPhone 12 (128G)',
        method: '调价',
        status: '待检测审核',
        tone: 'warn',
        appliedAt: '2026-11-17 11:18:26',
        updatedAt: '2026-11-17 11:18:26',
        stepStage: 1,
        stepTimes: ['11-17 11:18', '待审核', '', '', ''],
        logs: [
          {
            time: '2026-11-17 11:18:26',
            status: '待检测审核',
            remark: '您的售后申请已提交检测审核，24h内出结果',
            reason: ''
          }
        ]
      }
    ],
    ALI2026111700203: [
      {
        originalOrderNo: 'ALI2026111700203',
        afterOrder: 'SH2026111517026',
        model: 'iPhone 14 Pro (256G)',
        method: '补差',
        status: '已完成',
        tone: 'success',
        appliedAt: '2026-11-14 14:32:51',
        updatedAt: '2026-11-16 10:06:46',
        stepStage: 5,
        stepTimes: ['11-14 14:32', '11-15 09:54', '11-15 16:03', '11-15 18:10', '11-16 10:06'],
        logs: [
          {
            time: '2026-11-16 10:06:46',
            status: '已完成',
            remark: '补差金额已发放至余额，请查收～',
            reason: ''
          },
          {
            time: '2026-11-15 18:10:20',
            status: '客户确认',
            remark: '补差金额已确认，等待财务打款，请耐心等待',
            reason: ''
          },
          {
            time: '2026-11-15 16:03:05',
            status: '待客户确认',
            remark: '售后补差金额：100.00元，请确认。超48h未确认，补差金额将自动生效。',
            reason: ''
          },
          {
            time: '2026-11-15 09:54:54',
            status: '待总部处理',
            remark: '检测完成',
            reason: ''
          },
          {
            time: '2026-11-14 14:32:51',
            status: '待检测审核',
            remark: '您的售后申请已提交检测审核，24h内出结果',
            reason: ''
          }
        ]
      }
    ],
    PAI2026111700086: [
      {
        originalOrderNo: 'PAI2026111700086',
        afterOrder: 'SH2026111053981',
        model: 'iPhone 13 Pro (256G)',
        method: '补差',
        status: '总部驳回',
        tone: 'danger',
        appliedAt: '2026-11-15 11:28:05',
        updatedAt: '2026-11-16 16:42:10',
        stepStage: 5,
        rejected: true,
        stepTimes: ['11-15 11:28', '11-15 16:10', '11-16 14:20', '—', '11-16 16:42'],
        logs: [
          {
            time: '2026-11-16 16:42:10',
            status: '总部驳回',
            remark: '售后申请未通过审核，已驳回',
            reason: '出库原质检报告及照片已明确披露中框外观划痕，不符合差异补差条件。'
          },
          {
            time: '2026-11-16 14:20:33',
            status: '待总部处理',
            remark: '检测完成',
            reason: ''
          },
          {
            time: '2026-11-15 16:10:15',
            status: '待检测',
            remark: '售后客服已受理，正在比对出库质检记录与申诉凭证',
            reason: ''
          },
          {
            time: '2026-11-15 11:28:05',
            status: '待检测审核',
            remark: '您的售后申请已提交检测审核，24h内出结果',
            reason: ''
          }
        ]
      }
    ],
    ZZ2026111700128: [
      {
        originalOrderNo: 'ZZ2026111700128',
        afterOrder: 'SH2026111452701',
        model: '华为 Mate 50 (256G)',
        method: '调价',
        status: '待总部处理',
        tone: 'info',
        appliedAt: '2026-11-15 17:06:33',
        updatedAt: '2026-11-17 11:12:09',
        stepStage: 3,
        stepTimes: ['11-15 17:06', '11-16 15:22', '处理中', '', ''],
        logs: [
          {
            time: '2026-11-17 11:12:09',
            status: '待总部处理',
            remark: '检测完成',
            reason: ''
          },
          {
            time: '2026-11-16 15:22:41',
            status: '待检测',
            remark: '补充凭证初审已受理，正在复核功能故障视频',
            reason: ''
          },
          {
            time: '2026-11-15 17:06:33',
            status: '待检测审核',
            remark: '您的售后申请已提交检测审核，24h内出结果',
            reason: ''
          }
        ]
      },
      {
        originalOrderNo: 'ZZ2026111700128',
        afterOrder: 'SH2026111252701',
        model: '华为 Mate 50 (256G)',
        method: '调价',
        status: '总部驳回',
        tone: 'danger',
        appliedAt: '2026-11-12 10:15:20',
        updatedAt: '2026-11-13 14:40:00',
        stepStage: 5,
        rejected: true,
        stepTimes: ['11-12 10:15', '11-12 16:30', '11-13 11:00', '—', '11-13 14:40'],
        logs: [
          {
            time: '2026-11-13 14:40:00',
            status: '总部驳回',
            remark: '凭证信息不完整，本次申请已驳回',
            reason: '首次提交的故障视频未拍清串码与异常画面，请补充完整一镜到底视频后重新申请。'
          },
          {
            time: '2026-11-12 16:30:12',
            status: '待检测',
            remark: '初审已受理，正在复核申诉视频',
            reason: ''
          },
          {
            time: '2026-11-12 10:15:20',
            status: '待检测审核',
            remark: '您的售后申请已提交检测审核，24h内出结果',
            reason: ''
          }
        ]
      }
    ],
    SHYP2026111400196051: [
      {
        originalOrderNo: 'SHYP2026111400196051',
        afterOrder: 'SH2026112000356',
        model: '荣耀 Magic5 (5G)',
        method: '调价',
        status: '待检测',
        tone: 'info',
        appliedAt: '2026-11-20 15:03:44',
        updatedAt: '2026-11-20 15:08:12',
        stepStage: 2,
        stepTimes: ['11-20 15:03', '核验中', '', '', ''],
        logs: [
          {
            time: '2026-11-20 15:08:12',
            status: '待检测',
            remark: '已触发账户锁协助解锁流程并通知门店提供解锁密码',
            reason: ''
          },
          {
            time: '2026-11-20 15:03:44',
            status: '待检测审核',
            remark: '您的售后申请已提交检测审核，24h内出结果',
            reason: 'ID/账户锁无法解除'
          }
        ]
      }
    ]
  };

  // 建立大小写不敏感的精确查找索引（严格禁止模糊/前缀匹配）
  const ORDER_LOOKUP = new Map(
    Object.entries(TICKETS_BY_ORIGINAL_ORDER).map(([key, list]) => [key.toUpperCase(), list])
  );

  const form = document.getElementById('ext-query-form');
  const inputGroup = document.getElementById('ext-input-group');
  const input = document.getElementById('ext-order-input');
  const clearBtn = document.getElementById('ext-clear-btn');
  const submitBtn = document.getElementById('ext-submit-btn');
  const errorBox = document.getElementById('ext-query-error');

  const emptySection = document.getElementById('ext-empty');
  const emptyOrderNo = document.getElementById('ext-empty-order-no');
  const retryBtn = document.getElementById('ext-retry-btn');

  const resultSection = document.getElementById('ext-result');
  const multiBar = document.getElementById('ext-multi-bar');
  const multiText = document.getElementById('ext-multi-text');
  const multiTabs = document.getElementById('ext-multi-tabs');

  const statusBadge = document.getElementById('ext-status-badge');
  const updatedAtEl = document.getElementById('ext-updated-at');
  const stepperEl = document.getElementById('ext-stepper');
  const infoGrid = document.getElementById('ext-info-grid');
  const timelineEl = document.getElementById('ext-timeline');
  const toastEl = document.getElementById('ext-toast');

  let currentOrderNo = '';
  let currentTickets = [];
  let currentTicketIndex = 0;
  let queryTimer = null;
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2000);
  }

  async function copyText(text, label) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('fallback');
      }
      showToast(`已复制${label}：${text}`);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.append(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        showToast(`已复制${label}：${text}`);
      } catch {
        showToast('自动复制失败，请手动选中复制');
      }
      textarea.remove();
    }
  }

  function setError(message) {
    if (!message) {
      errorBox.textContent = '';
      errorBox.hidden = true;
      inputGroup.classList.remove('is-error');
      input.removeAttribute('aria-invalid');
      return;
    }
    errorBox.textContent = message;
    errorBox.hidden = false;
    inputGroup.classList.add('is-error');
    input.setAttribute('aria-invalid', 'true');
  }

  function syncClearVisibility() {
    clearBtn.hidden = !input.value.length;
  }

  function validateOrderInput(rawValue) {
    const trimmed = String(rawValue || '').trim();
    if (!trimmed) {
      return { ok: false, message: '请输入三方原始单号后再查询。' };
    }
    // 严格拦截多单号拼接（换行、空格、中英文逗号、分号、顿号、竖线、斜杠）
    if (/[\s,，;；、|/]/.test(trimmed)) {
      return {
        ok: false,
        message: '仅支持通过三方原始单号单笔精确查询，请勿一次输入多个单号或包含空格、逗号等分隔符。'
      };
    }
    if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) {
      return {
        ok: false,
        message: '三方原始单号格式有误，仅支持字母、数字、连字符或下划线。'
      };
    }
    return { ok: true, value: trimmed };
  }

  function renderStepper(ticket) {
    const labels = ticket.rejected
      ? ['提交售后', '审核/检测', '总部处理', '结果确认', '总部驳回']
      : ['提交售后', '审核/检测', '总部处理', '结果确认', '处理完成'];

    stepperEl.replaceChildren();
    labels.forEach((label, idx) => {
      const stepNum = idx + 1;
      const li = document.createElement('li');
      li.className = 'ext-step';

      const node = document.createElement('span');
      node.className = 'ext-step-node';

      if (ticket.rejected) {
        if (stepNum < 4) {
          li.classList.add('is-done');
          if (stepNum === 3) li.classList.add('is-rejected-prev');
          node.innerHTML = CHECK_ICON;
        } else if (stepNum === 4) {
          li.classList.add('is-rejected-prev');
          node.textContent = '—';
        } else {
          li.classList.add('is-rejected');
          node.innerHTML = CROSS_ICON;
        }
      } else if (stepNum < ticket.stepStage || (ticket.stepStage === 5 && stepNum === 5)) {
        li.classList.add('is-done');
        node.innerHTML = CHECK_ICON;
      } else if (stepNum === ticket.stepStage) {
        li.classList.add('is-current');
        node.textContent = String(stepNum);
      } else {
        node.textContent = String(stepNum);
      }

      const nameEl = document.createElement('span');
      nameEl.className = 'ext-step-label';
      nameEl.textContent = label;

      const timeEl = document.createElement('span');
      timeEl.className = 'ext-step-time';
      timeEl.textContent = ticket.stepTimes?.[idx] || '';

      li.append(node, nameEl, timeEl);
      stepperEl.append(li);
    });
  }

  function renderInfoGrid(ticket) {
    // 按评审要求精简，仅保留 4 个基础字段
    const fields = [
      { label: '三方原始单号', value: ticket.originalOrderNo, mono: true, copyLabel: '三方原始单号' },
      { label: '售后方式', value: ticket.method },
      { label: '商品机型', value: ticket.model },
      { label: '申请时间', value: ticket.appliedAt, mono: true }
    ];

    infoGrid.replaceChildren();
    for (const field of fields) {
      const item = document.createElement('div');
      item.className = 'ext-info-item';
      const dt = document.createElement('dt');
      dt.textContent = field.label;
      const dd = document.createElement('dd');

      const textSpan = document.createElement('span');
      textSpan.textContent = field.value;
      if (field.mono) textSpan.className = 'ext-mono';
      dd.append(textSpan);

      if (field.copyLabel) {
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'ext-copy-btn';
        copyBtn.setAttribute('aria-label', '复制' + field.copyLabel);
        copyBtn.title = '复制' + field.copyLabel;
        copyBtn.innerHTML = COPY_ICON;
        copyBtn.onclick = () => copyText(field.value, field.copyLabel);
        dd.append(copyBtn);
      }

      item.append(dt, dd);
      infoGrid.append(item);
    }
  }

  function renderTimeline(ticket) {
    timelineEl.replaceChildren();
    (ticket.logs || []).forEach((entry, index) => {
      const li = document.createElement('li');
      li.className = 'ext-timeline-item' + (index === 0 ? ' is-latest is-' + (ticket.tone || 'info') : '');

      const dot = document.createElement('span');
      dot.className = 'ext-timeline-dot';
      dot.setAttribute('aria-hidden', 'true');

      const head = document.createElement('div');
      head.className = 'ext-timeline-head';

      const statusEl = document.createElement('span');
      statusEl.className = 'ext-timeline-status';
      statusEl.textContent = entry.status;
      head.append(statusEl);

      if (index === 0) {
        const latestTag = document.createElement('span');
        latestTag.className = 'ext-timeline-latest-tag';
        latestTag.textContent = '最新进展';
        head.append(latestTag);
      }

      const timeEl = document.createElement('span');
      timeEl.className = 'ext-timeline-time';
      timeEl.textContent = entry.time;
      head.append(timeEl);

      const body = document.createElement('div');
      body.className = 'ext-timeline-body';

      if (entry.remark) {
        const remarkEl = document.createElement('p');
        remarkEl.className = 'ext-timeline-remark';
        const tag = document.createElement('span');
        tag.className = 'ext-timeline-field-tag';
        tag.textContent = '备注';
        remarkEl.append(tag, document.createTextNode(entry.remark));
        body.append(remarkEl);
      }

      if (entry.reason) {
        const reasonEl = document.createElement('p');
        reasonEl.className = 'ext-timeline-reason';
        const tag = document.createElement('span');
        tag.className = 'ext-timeline-field-tag';
        tag.textContent = '原因';
        reasonEl.append(tag, document.createTextNode(entry.reason));
        body.append(reasonEl);
      }

      li.append(dot, head, body);
      timelineEl.append(li);
    });
  }

  function renderMultiBar() {
    if (currentTickets.length <= 1) {
      multiBar.hidden = true;
      multiTabs.replaceChildren();
      return;
    }
    multiBar.hidden = false;
    multiText.textContent = `该三方原始单号共关联 ${currentTickets.length} 条售后记录，默认展示最新一条：`;
    multiTabs.replaceChildren();
    currentTickets.forEach((ticket, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ext-multi-tab';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(idx === currentTicketIndex));
      btn.textContent = `${idx === 0 ? '最新记录' : '历史记录 ' + idx}（${ticket.status}）`;
      btn.onclick = () => {
        if (idx === currentTicketIndex) return;
        currentTicketIndex = idx;
        renderMultiBar();
        renderTicketDetail(currentTickets[currentTicketIndex]);
      };
      multiTabs.append(btn);
    });
  }

  function renderTicketDetail(ticket) {
    statusBadge.className = 'ext-status-badge is-' + (ticket.tone || 'info');
    statusBadge.textContent = ticket.status;
    updatedAtEl.textContent = '最新更新：' + ticket.updatedAt;

    renderStepper(ticket);
    renderInfoGrid(ticket);
    renderTimeline(ticket);
  }

  function showIdle() {
    currentOrderNo = '';
    currentTickets = [];
    currentTicketIndex = 0;
    emptySection.hidden = true;
    resultSection.hidden = true;
  }

  function executeQuery(rawOrderNo, options = {}) {
    const check = validateOrderInput(rawOrderNo);
    if (!check.ok) {
      setError(check.message);
      input.focus();
      return;
    }

    setError('');
    const queryOrder = check.value;
    input.value = queryOrder;
    syncClearVisibility();

    clearTimeout(queryTimer);
    submitBtn.disabled = true;
    submitBtn.textContent = '查询中…';

    const delay = options.instant ? 0 : 180;
    queryTimer = setTimeout(() => {
      submitBtn.disabled = false;
      submitBtn.textContent = '查询进展';

      currentOrderNo = queryOrder;
      const matched = ORDER_LOOKUP.get(queryOrder.toUpperCase());

      if (!matched || !matched.length) {
        currentTickets = [];
        currentTicketIndex = 0;
        resultSection.hidden = true;
        emptyOrderNo.textContent = queryOrder;
        emptySection.hidden = false;
        return;
      }

      currentTickets = matched;
      currentTicketIndex = Math.min(options.keepIndex ? currentTicketIndex : 0, matched.length - 1);
      emptySection.hidden = true;
      resultSection.hidden = false;

      renderMultiBar();
      renderTicketDetail(currentTickets[currentTicketIndex]);
    }, delay);
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    executeQuery(input.value);
  });

  input.addEventListener('input', () => {
    syncClearVisibility();
    if (!errorBox.hidden) setError('');
  });

  // 粘贴多行单号时即时拦截并给出明确单笔查询提示
  input.addEventListener('paste', event => {
    const pasted = event.clipboardData?.getData('text') || '';
    if (/[\r\n]/.test(pasted.trim())) {
      event.preventDefault();
      const firstLine = pasted.trim().split(/[\r\n]+/)[0].trim();
      input.value = firstLine;
      syncClearVisibility();
      setError('检测到粘贴了多行内容：本页仅支持单笔精确查询，已仅保留首行单号，请核对后查询。');
    }
  });

  clearBtn.addEventListener('click', () => {
    input.value = '';
    syncClearVisibility();
    setError('');
    showIdle();
    input.focus();
  });

  retryBtn.addEventListener('click', () => {
    input.value = '';
    syncClearVisibility();
    setError('');
    showIdle();
    input.focus();
  });

  // 支持通过 URL 参数 ?orderNo=... 直达指定演示单号
  const initialOrderNo = new URLSearchParams(location.search).get('orderNo');
  if (initialOrderNo && initialOrderNo.trim()) {
    executeQuery(initialOrderNo, { instant: true });
  } else {
    syncClearVisibility();
    showIdle();
  }
})();
