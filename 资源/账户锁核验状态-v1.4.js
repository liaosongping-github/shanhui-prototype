/* v1.4 ID 锁售后核验闭环跨端演示状态引擎（独立版本，不影响历史版本） */
(() => {
  const STORAGE_PREFIX = 'shanhui-idlock-verify-v14:';
  const MSG_LOAD = 'prototype-idlock-v14-load';
  const MSG_SAVE = 'prototype-idlock-v14-save';
  const MSG_STATE = 'prototype-idlock-v14-state';
  const MSG_NAV = 'prototype-idlock-v14-nav';
  const MSG_RESET = 'prototype-idlock-v14-reset';
  const SCHEMA_VERSION = 2;

  function rootHref() {
    try {
      if (window.prototypeContext && window.prototypeContext.root) {
        return String(window.prototypeContext.root);
      }
    } catch {}
    try {
      return new URL('../', location.href).href;
    } catch {
      return 'local';
    }
  }

  function storageKey() {
    return STORAGE_PREFIX + rootHref();
  }

  function nowText() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function shortTime(full) {
    const m = String(full || '').match(/^(\d{4})-(\d{2}-\d{2})\s+(\d{2}:\d{2})/);
    if (!m) return { date: '11-20', time: '15:49' };
    return { date: m[2], time: m[3] };
  }

  function expireTimeText(fromStr) {
    const base = fromStr ? new Date(String(fromStr).replace(' ', 'T')) : new Date();
    const t = Number.isNaN(base.getTime()) ? new Date() : base;
    const exp = new Date(t.getTime() + 7 * 24 * 60 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${exp.getFullYear()}-${pad(exp.getMonth() + 1)}-${pad(exp.getDate())} ${pad(exp.getHours())}:${pad(exp.getMinutes())}`;
  }

  function createInitialState(overrides) {
    const submittedAt = '2026-11-20 15:03:44';
    const auditedAt = '2026-11-20 15:48:12';
    const smsSentAt = '2026-11-20 15:49:00';
    const order = {
      orderNo: 'SHYP2026111400196051',
      recycleOrderNo: 'TCB2026111450042',
      barcode: 'TCB2026111450042-356',
      shipCode: '50042',
      imei: '353303225044586',
      model: '荣耀 Magic5 (5G)',
      grade: 'A3+',
      spec: '全网通 8G+256G 勃朗蓝 国行 外壳细微痕迹(划痕<20毫米，磕碰<3毫米) 屏幕有划痕（软划痕>10毫米或硬划痕<10毫米） 显示完美 正常零售机',
      shortSpec: '勃朗蓝 | 8G+256G | 全网通 | 国行 | 正常零售机',
      salesPrice: '888',
      recyclePrice: '723.0',
      orderDate: '2026-11-14',
      orderTime: '2026.11.14 18:29:25',
      customerName: '演示顾客',
      customerPhone: '****',
      buyerName: '演示买家',
      buyerPhone: '150****1395',
      storeName: '演示门店',
      clerkName: '演示店员',
      afterOrderNo: 'SH2026112000356',
      smsLink: 'https://shs.ink/test/8S4rA',
      channel: '实时竞拍',
      source: '闪云拍售后',
      greenChannel: true
    };
    const base = {
      schemaVersion: SCHEMA_VERSION,
      // 默认初始化为：买家已发起 ID 锁售后、初检通过（待检测）、已向店员发送首条填密短信
      stage: 'awaiting_clerk',
      // stage 枚举:
      // 'pending_audit'        -> 买家已发起ID锁售后，BOSS 待检测审核（兼容保留）
      // 'awaiting_clerk'       -> 默认起点：已发起ID锁售后且已给店员发短信，等待店员首次填写密码
      // 'awaiting_buyer_verify'-> 店员已提交/修改密码，BOSS 保持「待检测」，买家收到站内通知待核验
      // 'password_rejected'    -> 买家反馈密码不正确，BOSS 保持「待检测」，已短信通知店员重填
      // 'unlocked_closed'      -> 买家手动确认已解锁，闭环售后单（待检测->总部驳回）
      order,
      claim: {
        type: '补差',
        expectedAmount: '100',
        item: 'ID/账户锁无法解除',
        content: 'id',
        evidenceSrc: '../资源/账户锁密码-备注附图-v1.4.png',
        evidenceName: '账户锁凭证截图',
        submittedAt
      },
      audit: {
        result: '通过',
        note: '',
        operator: '演示审核员',
        auditedAt
      },
      unreadAfterSaleCount: 0,
      passwords: [],
      // 每项: { id, round, password, submittedAt, expireAt, status: 'pending'|'wrong'|'unlocked', verifiedAt }
      smsList: [
        {
          id: 'sms-init-1',
          kind: 'initial',
          round: 1,
          sentAt: smsSentAt,
          text: `【闪回收】您回收的${order.model}手机账户锁未解除（五位码：${order.shipCode}），请提供账户锁密码，超过24小时未处理，平台将进行追责！点击 ${order.smsLink} 填写密码！`,
          link: order.smsLink
        }
      ],
      notifications: [
        {
          id: 'hist-1',
          kind: 'history',
          title: '售后处理',
          time: '2026-11-20 09:00:04',
          text: '【闪回有品】您当前存在售后待处理订单，请及时前往处理',
          clickable: false
        },
        {
          id: 'hist-2',
          kind: 'history',
          title: '售后处理',
          time: '2026-11-19 09:00:06',
          text: '【闪回有品】您当前存在售后待处理订单，请及时前往处理',
          clickable: false
        },
        {
          id: 'hist-3',
          kind: 'history',
          title: '售后处理',
          time: '2026-11-18 09:00:09',
          text: '【闪回有品】您当前存在售后待处理订单，请及时前往处理',
          clickable: false
        }
      ],
      chatEvents: [
        {
          id: 'evt-init',
          role: 'assistant',
          time: smsSentAt,
          text: '您已发起【ID锁/账户锁】售后申请，平台会向店员推送索要ID锁/账户锁密码信息，店员上传后会展示在此，并给您推送消息，请您及时关注。店员超过48小时未上传正确密码信息，平台会受理您的售后申请。'
        }
      ],
      bossLogs: [
        {
          time: smsSentAt,
          operator: '系统操作',
          newStatus: '待检测',
          oldStatus: '待检测',
          remark: '您的【ID锁/账户锁】密码问题已同步店员',
          reason: ''
        },
        {
          time: auditedAt,
          operator: '演示审核员',
          newStatus: '待检测',
          oldStatus: '待检测审核',
          remark: '售后申请已受理，补差金额计算中，请耐心等待',
          reason: ''
        },
        {
          time: submittedAt,
          operator: order.buyerPhone,
          newStatus: '待检测审核',
          oldStatus: '',
          remark: '您的售后申请已提交检测审核，24h内出结果',
          reason: 'id'
        }
      ],
      progressList: [
        {
          time: smsSentAt,
          title: '您的【ID锁/账户锁】密码问题已同步店员',
          sub: ''
        },
        {
          time: auditedAt,
          title: '售后申请已受理，补差金额计算中，请耐心等待',
          sub: ''
        },
        {
          time: submittedAt,
          title: '您的售后申请已提交检测审核，24h内出结果',
          sub: ''
        }
      ]
    };
    if (overrides && typeof overrides === 'object') {
      return Object.assign(base, overrides);
    }
    return base;
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  let currentState = createInitialState();
  const listeners = new Set();

  function loadFromLocal() {
    try {
      const raw = localStorage.getItem(storageKey());
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.schemaVersion === SCHEMA_VERSION && parsed.stage && parsed.order) {
        return parsed;
      }
    } catch {}
    return null;
  }

  function saveToLocal(state) {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(state));
    } catch {}
  }

  function notifyListeners() {
    const snap = clone(currentState);
    listeners.forEach((fn) => {
      try { fn(snap); } catch {}
    });
  }

  function pushToParent(state) {
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage({ type: MSG_SAVE, key: storageKey(), state }, '*');
      } catch {}
    }
  }

  function persist(state) {
    currentState = clone(state);
    saveToLocal(currentState);
    pushToParent(currentState);
    notifyListeners();
    return clone(currentState);
  }

  function initSync() {
    const local = loadFromLocal();
    if (local) {
      currentState = local;
    } else {
      saveToLocal(currentState);
    }
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage({ type: MSG_LOAD, key: storageKey(), schemaVersion: SCHEMA_VERSION, state: currentState }, '*');
      } catch {}
    }
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || !event.data) return;
    if (event.data.type === MSG_STATE && event.data.state && event.data.state.schemaVersion === SCHEMA_VERSION) {
      currentState = clone(event.data.state);
      saveToLocal(currentState);
      notifyListeners();
    } else if (event.data.type === MSG_RESET) {
      resetDemo();
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey() || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue);
      if (parsed && parsed.schemaVersion === SCHEMA_VERSION) {
        currentState = parsed;
        notifyListeners();
      }
    } catch {}
  });

  function getBossStatus(state) {
    const s = state || currentState;
    if (s.stage === 'pending_audit') return '待检测审核';
    if (s.stage === 'unlocked_closed') return '总部驳回';
    return '待检测';
  }

  function getBuyerStatus(state) {
    const s = state || currentState;
    switch (s.stage) {
      case 'pending_audit': return '待审核';
      case 'awaiting_clerk': return '待检测';
      case 'awaiting_buyer_verify': return '待核验密码';
      case 'password_rejected': return '待店员重填';
      case 'unlocked_closed': return '总部驳回';
      default: return '处理中';
    }
  }

  function getStageMeta(state) {
    const s = state || currentState;
    const map = {
      pending_audit: {
        code: 'pending_audit',
        label: '待BOSS初检',
        short: '待检测审核',
        tone: 'warn'
      },
      awaiting_clerk: {
        code: 'awaiting_clerk',
        label: '已发短信 · 待店员填密',
        short: '待店员填密',
        tone: 'info'
      },
      awaiting_buyer_verify: {
        code: 'awaiting_buyer_verify',
        label: '店员已提交 · 待买家核验',
        short: '待买家核验',
        tone: 'primary'
      },
      password_rejected: {
        code: 'password_rejected',
        label: '密码不正确 · 待店员重填',
        short: '待店员重填',
        tone: 'danger'
      },
      unlocked_closed: {
        code: 'unlocked_closed',
        label: '已确认解锁 · 闭环完结',
        short: '已解锁闭环',
        tone: 'success'
      }
    };
    return map[s.stage] || map.awaiting_clerk;
  }

  function getLatestPassword(state) {
    const s = state || currentState;
    return s.passwords.length ? s.passwords[s.passwords.length - 1] : null;
  }

  // 兼容：买家发起 ID 锁售后
  function submitBuyerAfterSale(payload) {
    const ts = nowText();
    const next = createInitialState();
    if (payload?.expectedAmount) next.claim.expectedAmount = String(payload.expectedAmount).trim() || '100';
    if (payload?.content) next.claim.content = String(payload.content).trim() || 'id';
    if (payload?.evidenceSrc) next.claim.evidenceSrc = payload.evidenceSrc;
    if (payload?.evidenceName) next.claim.evidenceName = payload.evidenceName;
    next.claim.submittedAt = ts;
    return persist(next);
  }

  // 兼容：BOSS 初检通过（若从待检测审核进入）
  function approveInitialInspection(note) {
    const s = clone(currentState);
    if (s.stage !== 'pending_audit') return s;
    const ts = nowText();
    const cleanNote = String(note || '').trim();
    s.stage = 'awaiting_clerk';
    s.audit = {
      result: '通过',
      note: cleanNote,
      operator: '演示审核员',
      auditedAt: ts
    };
    s.smsList.push({
      id: 'sms-' + Date.now(),
      kind: 'initial',
      round: 1,
      sentAt: ts,
      text: `【闪回收】您回收的${s.order.model}手机账户锁未解除（五位码：${s.order.shipCode}），请提供账户锁密码，超过24小时未处理，平台将进行追责！点击 ${s.order.smsLink} 填写密码！`,
      link: s.order.smsLink
    });
    s.bossLogs.unshift(
      {
        time: ts,
        operator: '系统操作',
        newStatus: '待检测',
        oldStatus: '待检测',
        remark: '您的【ID锁/账户锁】密码问题已同步店员',
        reason: ''
      },
      {
        time: ts,
        operator: '演示审核员',
        newStatus: '待检测',
        oldStatus: '待检测审核',
        remark: '售后申请已受理，补差金额计算中，请耐心等待',
        reason: cleanNote
      }
    );
    s.progressList.unshift(
      {
        time: ts,
        title: '您的【ID锁/账户锁】密码问题已同步店员',
        sub: ''
      },
      {
        time: ts,
        title: '售后申请已受理，补差金额计算中，请耐心等待',
        sub: ''
      }
    );
    return persist(s);
  }

  // 店员提交或修改 ID 锁密码（工单保持「待检测」，推站内通知给买家）
  function submitClerkPassword(rawPassword) {
    const password = String(rawPassword || '').trim();
    if (!password) return clone(currentState);
    const s = clone(currentState);
    if (s.stage === 'unlocked_closed') return s;

    const ts = nowText();
    const round = s.passwords.length + 1;
    const isResubmit = round > 1;
    const recordId = 'pwd-' + round + '-' + Date.now();
    const expireAt = expireTimeText(ts);
    s.passwords.push({
      id: recordId,
      round,
      password,
      submittedAt: ts,
      expireAt,
      status: 'pending',
      verifiedAt: ''
    });
    s.stage = 'awaiting_buyer_verify';
    s.unreadAfterSaleCount = (s.unreadAfterSaleCount || 0) + 1;

    s.notifications.unshift({
      id: 'notif-' + recordId,
      kind: 'idlock',
      passwordId: recordId,
      round,
      title: '实时竞拍',
      time: ts,
      text: isResubmit
        ? `实时竞拍订单${s.order.model}，店员已重新发送ID锁/账户锁密码信息>>`
        : `实时竞拍订单${s.order.model}，店员发送了ID锁/账户锁密码信息>>`,
      clickable: true
    });

    s.chatEvents.push({
      id: 'evt-' + recordId,
      role: 'clerk-password',
      passwordId: recordId,
      round,
      time: ts,
      expireAt
    });

    s.bossLogs.unshift({
      time: ts,
      operator: s.order.clerkName,
      newStatus: '待检测',
      oldStatus: '待检测',
      remark: isResubmit
        ? `店员已重新上传密码，${password}`
        : `店员已上传密码，${password}`,
      reason: ''
    });

    s.progressList.unshift({
      time: ts,
      title: isResubmit
        ? `店员已重新上传密码，${password}`
        : `店员已上传密码，${password}`,
      sub: ''
    });

    return persist(s);
  }

  // 买家核验反馈「密码不正确」（直接提交，无需原因弹窗；工单保持「待检测」，短信通知店员重填）
  function rejectPasswordByBuyer() {
    const s = clone(currentState);
    if (s.stage !== 'awaiting_buyer_verify') return s;
    const latest = s.passwords[s.passwords.length - 1];
    if (!latest) return s;
    const ts = nowText();
    latest.status = 'wrong';
    latest.verifiedAt = ts;
    s.stage = 'password_rejected';
    s.unreadAfterSaleCount = Math.max(0, (s.unreadAfterSaleCount || 1) - 1);

    const nextRound = latest.round + 1;
    s.smsList.push({
      id: 'sms-retry-' + Date.now(),
      kind: 'retry',
      round: nextRound,
      sentAt: ts,
      text: `【闪回收】买家反馈您回收的${s.order.model}（五位码：${s.order.shipCode}）账户锁密码（${latest.password}）不正确，请核实后尽快修改！点击 ${s.order.smsLink} 重新填写密码！`,
      link: s.order.smsLink
    });

    s.bossLogs.unshift({
      time: ts,
      operator: s.order.buyerName,
      newStatus: '待检测',
      oldStatus: '待检测',
      remark: `买家反馈密码（${latest.password}）不正确，已短信通知店员重新修改`,
      reason: ''
    });

    s.progressList.unshift({
      time: ts,
      title: `买家反馈密码（${latest.password}）不正确，已通知店员重填`,
      sub: ''
    });

    return persist(s);
  }

  // 买家手动「确认已解锁」（闭环售后单，待检测 -> 总部驳回）
  function confirmUnlockedByBuyer() {
    const s = clone(currentState);
    if (s.stage !== 'awaiting_buyer_verify') return s;
    const latest = s.passwords[s.passwords.length - 1];
    if (!latest) return s;
    const ts = nowText();
    latest.status = 'unlocked';
    latest.verifiedAt = ts;
    s.stage = 'unlocked_closed';
    s.unreadAfterSaleCount = Math.max(0, (s.unreadAfterSaleCount || 1) - 1);

    s.bossLogs.unshift(
      {
        time: ts,
        operator: '系统操作',
        newStatus: '总部驳回',
        oldStatus: '待检测',
        remark: '售后驳回，商品不在售后受理范围内',
        reason: '买家已确认解锁'
      },
      {
        time: ts,
        operator: s.order.buyerName,
        newStatus: '待检测',
        oldStatus: '待检测',
        remark: `买家已确认解锁成功（密码：${latest.password}）`,
        reason: ''
      }
    );

    s.progressList.unshift(
      {
        time: ts,
        title: '售后驳回，商品不在售后受理范围内',
        sub: '买家已确认解锁'
      }
    );

    return persist(s);
  }

  function markNotificationsRead() {
    const s = clone(currentState);
    if (s.unreadAfterSaleCount > 0) {
      s.unreadAfterSaleCount = 0;
      return persist(s);
    }
    return s;
  }

  function resetDemo() {
    return persist(createInitialState());
  }

  // 跨产品/页面导航 helper（保留 release 与 review 模式）
  function navigateTo(product, pageId, extraParams) {
    const ctx = window.prototypeContext || { root: new URL('../', location.href).href, release: 'v1.4', review: false };
    const u = new URL('index.html', ctx.root);
    u.searchParams.set('product', product);
    u.searchParams.set('release', ctx.release || 'v1.4');
    u.searchParams.set('page', pageId);
    if (ctx.review) u.searchParams.set('mode', 'review');
    if (extraParams) {
      for (const [k, v] of Object.entries(extraParams)) {
        if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, String(v));
      }
    }
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage({
          type: MSG_NAV,
          product,
          pageId,
          release: ctx.release || 'v1.4',
          extraParams: extraParams || {}
        }, '*');
        return;
      } catch {}
    }
    window.top.location.href = u.href;
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  initSync();

  window.idLockVerifyStore = {
    getState: () => clone(currentState),
    getBossStatus,
    getBuyerStatus,
    getStageMeta,
    getLatestPassword,
    shortTime,
    submitBuyerAfterSale,
    approveInitialInspection,
    submitClerkPassword,
    rejectPasswordByBuyer,
    confirmUnlockedByBuyer,
    markNotificationsRead,
    resetDemo,
    navigateTo,
    subscribe
  };
})();
