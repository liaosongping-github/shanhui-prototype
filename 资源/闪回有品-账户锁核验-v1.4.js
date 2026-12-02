/* v1.4 闪回有品 ID 锁售后核验闭环多页统一交互逻辑（由 data-v14-page 驱动） */
(() => {
  const store = window.idLockVerifyStore;
  if (!store) return;

  const pageType = document.body.dataset.v14Page || '';
  const phone = document.querySelector('.phone');
  let toastTimer = null;

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function showToast(text) {
    if (!phone) return;
    phone.querySelector('.toast')?.remove();
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = text;
    phone.append(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), 2200);
  }

  // 共用：查看并核验账户锁密码弹窗（供「沟通详情」与「售后详情」共同调用）
  function openPasswordVerifyModal(passwordRecord) {
    if (!phone) return;
    phone.querySelector('.verify-overlay')?.remove();

    const state = store.getState();
    const record = passwordRecord || store.getLatestPassword(state);
    if (!record) {
      showToast('店员暂未上传账户锁密码');
      return;
    }

    const overlay = document.createElement('div');
    overlay.className = 'verify-overlay';
    const dialog = document.createElement('div');
    dialog.className = 'verify-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', '核验ID锁/账户锁密码');
    overlay.append(dialog);
    phone.append(overlay);

    const isLatestPending = state.stage === 'awaiting_buyer_verify' && state.passwords[state.passwords.length - 1]?.id === record.id && record.status === 'pending';

    function close() {
      overlay.remove();
      document.removeEventListener('keydown', onKeyDown);
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });

    function renderMainView() {
      const statusBadge = record.status === 'unlocked'
        ? '<span class="v14-chip is-unlocked">已确认解锁</span>'
        : record.status === 'wrong'
          ? '<span class="v14-chip is-wrong">已反馈不正确</span>'
          : '<span class="v14-chip is-pending">待核验</span>';

      const hintHtml = isLatestPending
        ? '<p class="verify-hint is-emphasis">请先使用该密码解锁设备，确认成功后再点击「确认已解锁」</p>'
        : (record.status === 'wrong'
          ? '<p class="verify-hint">该密码已反馈不正确，请以店员最新提供的密码为准。</p>'
          : '<p class="verify-hint">已确认使用该密码成功解锁。</p>');

      const isLongPwd = String(record.password || '').length > 14 || String(record.password || '').includes('\n');

      dialog.innerHTML = `
        <div class="verify-head">
          <h3>ID锁/账户锁密码核验 ${statusBadge}</h3>
          <button type="button" class="verify-close" aria-label="关闭弹窗">×</button>
        </div>
        <p class="verify-desc">
          您发起售后的 <b>${escapeHtml(state.order.model)}</b>，店员反馈的 ID锁/账户锁密码为：
        </p>
        <div class="verify-pwd-box">
          <span class="verify-pwd-code${isLongPwd ? ' is-long' : ''}">${escapeHtml(record.password)}</span>
          <button type="button" class="verify-copy-btn" id="verify-copy">复制密码</button>
        </div>
        ${hintHtml}
        ${isLatestPending ? `
          <div class="verify-actions">
            <button type="button" class="verify-btn is-wrong" id="verify-wrong">密码不正确</button>
            <button type="button" class="verify-btn is-ok" id="verify-unlock">确认已解锁</button>
          </div>
        ` : `
          <div class="verify-actions">
            <button type="button" class="verify-btn is-outline" id="verify-close-only">关闭</button>
          </div>
        `}
      `;

      dialog.querySelector('.verify-close').onclick = close;
      dialog.querySelector('#verify-copy').onclick = async () => {
        try { await navigator.clipboard.writeText(record.password); } catch {}
        showToast('密码已复制');
      };
      const wrongBtn = dialog.querySelector('#verify-wrong');
      if (wrongBtn) {
        wrongBtn.onclick = () => {
          store.rejectPasswordByBuyer();
          close();
          showToast('已反馈密码不正确，已通知店员重填');
        };
      }
      const unlockBtn = dialog.querySelector('#verify-unlock');
      if (unlockBtn) unlockBtn.onclick = renderUnlockConfirmView;
      const closeOnly = dialog.querySelector('#verify-close-only');
      if (closeOnly) closeOnly.onclick = close;
    }

    function renderUnlockConfirmView() {
      dialog.innerHTML = `
        <div class="verify-head">
          <h3>确认已成功解锁？</h3>
          <button type="button" class="verify-close" aria-label="关闭弹窗">×</button>
        </div>
        <div class="verify-confirm-box">
          确认已使用该密码成功解锁？确认后将关闭本次售后单。
        </div>
        <div class="verify-actions">
          <button type="button" class="verify-btn is-neutral" id="verify-back-main">再检查一下</button>
          <button type="button" class="verify-btn is-ok" id="verify-submit-unlock">确定已解锁</button>
        </div>
      `;
      dialog.querySelector('.verify-close').onclick = close;
      dialog.querySelector('#verify-back-main').onclick = renderMainView;
      dialog.querySelector('#verify-submit-unlock').onclick = () => {
        store.confirmUnlockedByBuyer();
        close();
        showToast('已确认解锁，售后单已关闭');
      };
    }

    renderMainView();
  }

  // 页面1：质检报告 v1.4
  function initReportPage() {
    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.onclick = async () => {
        try { await navigator.clipboard.writeText(btn.dataset.copy); } catch {}
        showToast('已复制');
      };
    });
    const startBtn = document.getElementById('report-start-aftersale');
    if (startBtn) {
      startBtn.onclick = () => {
        showToast('当前演示已默认发起 ID 锁售后');
        setTimeout(() => store.navigateTo('youpin', 'youpin-service-detail'), 250);
      };
    }
    const backBtn = document.getElementById('report-back');
    if (backBtn) backBtn.onclick = () => store.navigateTo('youpin', 'youpin-messages');
    document.querySelectorAll('[data-pending]').forEach((btn) => {
      btn.onclick = () => showToast(btn.dataset.pending + '：本轮聚焦 ID 锁售后核验闭环');
    });
  }

  // 页面2：发起售后 v1.4（已从 v1.4 菜单移除，保留文件兼容）
  function initAfterSalePage() {
    const amountInput = document.getElementById('af-amount');
    const itemBtn = document.getElementById('af-items');
    const itemLabel = document.getElementById('af-item-label');
    const contentInput = document.getElementById('af-content');
    const fileInput = document.getElementById('af-file');
    const previews = document.getElementById('af-previews');
    const submitBtn = document.getElementById('af-submit');
    const sheetOverlay = document.getElementById('af-sheet-overlay');
    if (!submitBtn) return;

    let selectedItem = '';
    let evidenceSrc = '';
    let evidenceName = '';

    function renderPreview() {
      previews.replaceChildren();
      if (!evidenceSrc) return;
      const img = document.createElement('img');
      img.src = evidenceSrc;
      img.alt = evidenceName || '售后凭证';
      img.style.cursor = 'zoom-in';
      img.onclick = () => {
        if (window.openPrototypeImageViewer) {
          window.openPrototypeImageViewer({ src: evidenceSrc, title: '售后凭证', alt: img.alt, trigger: img });
        }
      };
      previews.append(img);
    }

    function updateSubmitReady() {
      const ok = Boolean(selectedItem && amountInput.value.trim() && contentInput.value.trim());
      submitBtn.classList.toggle('af-submit-ready', ok);
    }

    itemBtn.onclick = () => { sheetOverlay.hidden = false; };
    sheetOverlay.onclick = (e) => { if (e.target === sheetOverlay) sheetOverlay.hidden = true; };
    document.getElementById('af-sheet-close').onclick = () => { sheetOverlay.hidden = true; };
    document.querySelectorAll('.af-sheet-option').forEach((opt) => {
      opt.onclick = () => {
        selectedItem = opt.dataset.item;
        itemLabel.textContent = selectedItem;
        itemLabel.style.color = '#222';
        document.querySelectorAll('.af-sheet-option').forEach((o) => o.classList.toggle('is-selected', o === opt));
        sheetOverlay.hidden = true;
        updateSubmitReady();
      };
    });

    document.getElementById('af-use-sample').onclick = () => {
      selectedItem = 'ID/账户锁无法解除';
      itemLabel.textContent = selectedItem;
      itemLabel.style.color = '#222';
      amountInput.value = '100';
      contentInput.value = 'id';
      evidenceSrc = '../资源/账户锁密码-备注附图-v1.4.png';
      evidenceName = '示例账户锁凭证';
      renderPreview();
      updateSubmitReady();
      showToast('已填入示例 ID 锁申诉内容与凭证');
    };

    fileInput.onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        evidenceSrc = reader.result;
        evidenceName = file.name;
        renderPreview();
      };
      reader.readAsDataURL(file);
    };

    amountInput.oninput = updateSubmitReady;
    contentInput.oninput = updateSubmitReady;

    submitBtn.onclick = () => {
      if (!selectedItem) { showToast('请选择申诉项'); return; }
      if (!amountInput.value.trim()) { showToast('请填写期望补差金额'); amountInput.focus(); return; }
      if (!contentInput.value.trim()) { showToast('请填写申诉内容'); contentInput.focus(); return; }
      store.submitBuyerAfterSale({
        expectedAmount: amountInput.value.trim(),
        content: contentInput.value.trim(),
        evidenceSrc: evidenceSrc || '../资源/账户锁密码-备注附图-v1.4.png',
        evidenceName: evidenceName || '账户锁凭证截图'
      });
      showToast('售后申请已提交');
      setTimeout(() => store.navigateTo('youpin', 'youpin-service-detail'), 350);
    };

    document.getElementById('af-back').onclick = () => store.navigateTo('youpin', 'youpin-report');
  }

  // 页面3：消息 v1.4
  function initMessagesPage() {
    const afterBadge = document.getElementById('msg-aftersale-badge');
    const afterSummary = document.getElementById('msg-aftersale-summary');
    const afterTag = document.getElementById('msg-aftersale-tag');

    function render(state) {
      const latestNotif = state.notifications?.[0];
      const count = state.unreadAfterSaleCount || 0;
      afterBadge.textContent = count > 99 ? '99+' : String(count);
      afterBadge.hidden = count <= 0;
      afterSummary.textContent = latestNotif ? latestNotif.text : '【闪回有品】您当前存在售后待处理订单，请及时前往处理';
      if (afterTag) afterTag.hidden = true;
    }

    document.getElementById('msg-row-aftersale').onclick = () => store.navigateTo('youpin', 'youpin-aftersale-messages');
    document.querySelectorAll('[data-pending]').forEach((b) => {
      b.onclick = () => showToast(b.dataset.pending + '：本轮聚焦「售后通知」ID 锁核验流程');
    });
    document.querySelectorAll('[data-v14-nav]').forEach((a) => {
      a.onclick = (e) => {
        e.preventDefault();
        const target = a.dataset.v14Nav;
        if (target === 'messages') return;
        showToast(a.textContent.trim() + '：本轮 v1.4 仅纳入 ID 锁售后相关页面');
      };
    });

    store.subscribe(render);
    render(store.getState());
  }

  // 页面4：售后消息 v1.4
  function initAfterSaleMessagesPage() {
    const listEl = document.getElementById('aftersale-notif-list');

    function render(state) {
      listEl.replaceChildren();
      const pwdMap = Object.fromEntries((state.passwords || []).map((p) => [p.id, p]));
      (state.notifications || []).forEach((item) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'v14-notif-card' + (item.kind === 'idlock' ? ' is-highlight' : '');
        let chipHtml = '';
        if (item.kind === 'idlock') {
          const pwd = pwdMap[item.passwordId];
          if (pwd?.status === 'pending') chipHtml = '<span class="v14-chip is-pending">待核验</span>';
          else if (pwd?.status === 'wrong') chipHtml = '<span class="v14-chip is-wrong">已反馈不正确</span>';
          else if (pwd?.status === 'unlocked') chipHtml = '<span class="v14-chip is-unlocked">已确认解锁</span>';
        }
        card.innerHTML = `
          <div class="v14-notif-head">
            <span class="v14-notif-title">${escapeHtml(item.title)} ${chipHtml}</span>
            <span class="v14-notif-time">${escapeHtml(item.time)}</span>
          </div>
          <div class="v14-notif-body">
            <span>${escapeHtml(item.text)}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
          </div>
        `;
        card.onclick = () => {
          if (item.clickable) {
            store.markNotificationsRead();
            store.navigateTo('youpin', 'youpin-chat-detail');
          } else {
            showToast('该历史通知与本轮演示工单无关');
          }
        };
        listEl.append(card);
      });
    }

    document.getElementById('notif-back').onclick = () => store.navigateTo('youpin', 'youpin-messages');
    store.subscribe(render);
    render(store.getState());
  }

  // 页面5：沟通详情 v1.4（含密码查看与核验弹窗）
  function initChatDetailPage() {
    const feed = document.getElementById('chat-dynamic-events');
    const scrollBox = document.getElementById('chat-scroll');

    function render(state) {
      feed.replaceChildren();
      const pwdMap = Object.fromEntries((state.passwords || []).map((p) => [p.id, p]));
      const latestPwd = store.getLatestPassword(state);

      (state.chatEvents || []).forEach((evt) => {
        if (evt.role === 'assistant') {
          const row = document.createElement('div');
          row.className = 'chat-msg';
          row.innerHTML = `
            <div class="chat-avatar is-helper">助手</div>
            <div class="chat-msg-col">
              <span class="chat-sender">小助手</span>
              <div class="chat-bubble">${escapeHtml(evt.text)}</div>
            </div>
          `;
          feed.append(row);
        } else if (evt.role === 'clerk-password') {
          const pwd = pwdMap[evt.passwordId];
          if (!pwd) return;
          const isCurrentPending = state.stage === 'awaiting_buyer_verify' && latestPwd?.id === pwd.id;
          const chipHtml = pwd.status === 'unlocked'
            ? '<span class="v14-chip is-unlocked">已确认解锁</span>'
            : pwd.status === 'wrong'
              ? '<span class="v14-chip is-wrong">已反馈不正确</span>'
              : '<span class="v14-chip is-pending">待核验</span>';

          const row = document.createElement('div');
          row.className = 'chat-msg';
          row.innerHTML = `
            <div class="chat-avatar is-clerk">店员</div>
            <div class="chat-msg-col">
              <span class="chat-sender">店员</span>
              <div class="chat-bubble chat-pwd-card">
                <div class="chat-pwd-head">
                  <strong>ID锁/账户锁密码：******</strong>
                  ${chipHtml}
                </div>
                <div class="chat-pwd-meta">（${escapeHtml(pwd.expireAt)}后失效）</div>
                <div class="chat-pwd-foot">
                  <button type="button" class="chat-view-btn${isCurrentPending ? ' is-primary' : ''}">${isCurrentPending ? '查看核验' : '查看'}</button>
                </div>
              </div>
            </div>
          `;
          row.querySelector('.chat-view-btn').onclick = () => openPasswordVerifyModal(pwd);
          feed.append(row);
        }
      });

      if (scrollBox) scrollBox.scrollTop = scrollBox.scrollHeight;
    }

    document.getElementById('chat-back').onclick = () => store.navigateTo('youpin', 'youpin-aftersale-messages');
    document.getElementById('chat-refresh').onclick = () => {
      render(store.getState());
      showToast('已刷新');
    };
    document.getElementById('chat-copy-imei').onclick = async () => {
      try { await navigator.clipboard.writeText(store.getState().order.imei); } catch {}
      showToast('已复制');
    };
    document.getElementById('chat-cta').onclick = () => showToast('本演示聚焦 ID 锁密码核验闭环');

    store.subscribe(render);
    render(store.getState());
  }

  // 页面6：售后详情 v1.4
  function initServiceDetailPage() {
    const body = document.getElementById('detail-body');
    const footer = document.getElementById('detail-footer');

    function render(state) {
      const buyerStatus = store.getBuyerStatus(state);
      const latestPwd = store.getLatestPassword(state);
      const needsVerify = state.stage === 'awaiting_buyer_verify' && latestPwd;

      const progressItems = (state.progressList || []).map((item, index) => {
        const t = store.shortTime(item.time);
        return `
          <li>
            <time>${escapeHtml(t.date)}<br>${escapeHtml(t.time)}</time>
            <span class="sd-dot">${index === 0 ? '✓' : ''}</span>
            <p>
              ${escapeHtml(item.title)}
              ${item.sub ? `<span class="sd-progress-sub">${escapeHtml(item.sub)}</span>` : ''}
            </p>
          </li>
        `;
      }).join('');

      body.innerHTML = `
        <section class="sd-panel">
          <div class="sd-model">
            <strong><em>${escapeHtml(state.order.grade)}</em> ${escapeHtml(state.order.model)}</strong>
            <span>(${escapeHtml(state.order.orderDate)})</span>
            <span class="detail-red">${escapeHtml(buyerStatus)}</span>
          </div>
          <p class="sd-description">${escapeHtml(state.order.spec)}</p>
          <div class="sd-product-price">
            <span>¥${escapeHtml(state.order.salesPrice)}<span class="sd-green-badge">绿通</span></span>
            <button type="button" id="sd-order">订单信息</button>
          </div>
        </section>
        <section class="sd-panel sd-rows">
          <div><b>申诉类型</b><span>${escapeHtml(state.claim.type)}（期望补差金额 <em>${escapeHtml(state.claim.expectedAmount)}</em>元）</span></div>
        </section>
        <section class="sd-panel">
          <h2>申诉项</h2>
          <div class="sd-tags"><span>${escapeHtml(state.claim.item)}</span></div>
        </section>
        <section class="sd-panel">
          <h2>申诉内容</h2>
          <div class="sd-description-box">${escapeHtml(state.claim.content)}</div>
        </section>
        <section class="sd-panel">
          <h2>售后凭证</h2>
          <button type="button" class="sd-evidence-image" id="sd-evidence-btn" style="margin-left:0;" aria-label="放大查看售后凭证">
            <img src="${escapeHtml(state.claim.evidenceSrc)}" alt="售后凭证">
          </button>
        </section>
        <section class="sd-panel sd-progress">
          <h2>售后进度</h2>
          <ol>${progressItems}</ol>
        </section>
      `;

      const evidenceBtn = document.getElementById('sd-evidence-btn');
      if (evidenceBtn) {
        evidenceBtn.onclick = () => {
          if (window.openPrototypeImageViewer) {
            window.openPrototypeImageViewer({ src: state.claim.evidenceSrc, title: '售后凭证', alt: '售后凭证', trigger: evidenceBtn });
          }
        };
      }
      const orderBtn = document.getElementById('sd-order');
      if (orderBtn) orderBtn.onclick = () => store.navigateTo('youpin', 'youpin-report');

      footer.className = 'sd-footer';
      if (needsVerify) {
        footer.innerHTML = `
          <button type="button" id="sd-foot-chat">沟通详情</button>
          <button type="button" id="sd-foot-verify" style="color:#fff;background:#28b594;border:0;">核验账户锁密码</button>
        `;
        document.getElementById('sd-foot-chat').onclick = () => store.navigateTo('youpin', 'youpin-chat-detail');
        document.getElementById('sd-foot-verify').onclick = () => openPasswordVerifyModal(latestPwd);
      } else {
        footer.innerHTML = `
          <button type="button" data-foot-pending="联系客服">联系客服</button>
          <button type="button" id="sd-foot-chat">沟通详情</button>
          <button type="button" data-foot-pending="运费补差申请">运费补差申请</button>
        `;
        document.getElementById('sd-foot-chat').onclick = () => store.navigateTo('youpin', 'youpin-chat-detail');
        footer.querySelectorAll('[data-foot-pending]').forEach((b) => {
          b.onclick = () => showToast(b.dataset.footPending + '：后续流程待提供');
        });
      }
    }

    document.getElementById('detail-back').onclick = () => store.navigateTo('youpin', 'youpin-report');
    document.getElementById('detail-refresh').onclick = () => {
      render(store.getState());
      showToast('已刷新');
    };

    store.subscribe(render);
    render(store.getState());
  }

  switch (pageType) {
    case 'report': initReportPage(); break;
    case 'aftersale': initAfterSalePage(); break;
    case 'messages': initMessagesPage(); break;
    case 'aftersale-messages': initAfterSaleMessagesPage(); break;
    case 'chat-detail': initChatDetailPage(); break;
    case 'service-detail': initServiceDetailPage(); break;
  }
})();
