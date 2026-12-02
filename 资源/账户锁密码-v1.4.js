/* v1.4 填写账户锁密码 H5 交互（接入跨端核验闭环状态，支持买家反馈错误后修改重提） */
(() => {
  const store = window.idLockVerifyStore;
  const phone = document.querySelector('.lock-phone');
  const form = document.getElementById('lock-form');
  const input = document.getElementById('lock-password');
  const inputHint = document.getElementById('lock-input-hint');
  const submit = document.getElementById('lock-submit');
  const footerTip = document.getElementById('lock-footer-tip');
  const historyCard = document.getElementById('lock-history-card');
  const historyList = document.getElementById('lock-history-list');
  const confirmOverlay = document.getElementById('lock-confirm-overlay');
  const confirmForm = document.getElementById('lock-confirm-form');
  const confirmInput = document.getElementById('lock-confirm-input');
  const confirmCancel = document.getElementById('lock-confirm-cancel');
  const modalTitle = document.getElementById('lock-modal-title');
  const successToast = document.getElementById('lock-success-toast');
  const successLabel = document.getElementById('lock-success-label');
  const toast = document.getElementById('lock-toast');
  const remarkBtn = document.getElementById('lock-remark-photo');
  const remarkImg = document.getElementById('lock-remark-img');
  const remarkText = document.getElementById('lock-remark-text');

  let toastTimer = null;
  let successTimer = null;
  let canSubmit = true;
  let lastStage = '';

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function showToast(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
  }

  function showSuccessToast(text) {
    successLabel.textContent = text || '提交成功';
    successToast.hidden = false;
    clearTimeout(successTimer);
    successTimer = setTimeout(() => { successToast.hidden = true; }, 2000);
  }

  function syncReadyState() {
    submit.classList.toggle('is-ready', canSubmit && input.value.trim().length > 0);
  }

  function renderState(state) {
    if (!state) return;
    const latest = store.getLatestPassword(state);
    remarkText.textContent = state.claim.content || 'id';
    if (state.claim.evidenceSrc) remarkImg.src = state.claim.evidenceSrc;

    submit.classList.remove('is-resubmit', 'is-done');
    if (state.stage === 'pending_audit' || state.stage === 'awaiting_clerk') {
      canSubmit = true;
      if (lastStage !== state.stage) input.value = '';
      input.disabled = false;
      input.placeholder = '请输入密码，或账号+密码';
      if (inputHint) inputHint.hidden = false;
      submit.disabled = false;
      submit.textContent = '提交';
      footerTip.hidden = true;
    } else if (state.stage === 'awaiting_buyer_verify') {
      canSubmit = false;
      input.value = latest ? latest.password : '';
      input.disabled = true;
      if (inputHint) inputHint.hidden = true;
      submit.disabled = true;
      submit.textContent = '已提交';
      footerTip.hidden = true;
    } else if (state.stage === 'password_rejected') {
      canSubmit = true;
      if (lastStage !== state.stage) input.value = '';
      input.disabled = false;
      input.placeholder = '请重新输入密码，或账号+密码';
      if (inputHint) inputHint.hidden = false;
      submit.disabled = false;
      submit.textContent = '修改并重新提交';
      submit.classList.add('is-resubmit');
      footerTip.hidden = false;
      footerTip.innerHTML = `<span class="is-alert">上次提交：${escapeHtml(latest ? latest.password : '')}</span>`;
    } else if (state.stage === 'unlocked_closed') {
      canSubmit = false;
      input.value = latest ? latest.password : '';
      input.disabled = true;
      if (inputHint) inputHint.hidden = true;
      submit.disabled = true;
      submit.textContent = '已确认解锁';
      submit.classList.add('is-done');
      footerTip.hidden = true;
    }

    lastStage = state.stage;
    syncReadyState();

    // 精简提交记录（仅在有提交记录后显示）
    if (state.passwords && state.passwords.length > 0) {
      historyCard.hidden = false;
      historyList.replaceChildren();
      state.passwords.slice().reverse().forEach((item) => {
        const li = document.createElement('li');
        li.className = 'lock-history-item';
        const tagMap = {
          pending: { cls: 'is-pending', label: '待核验' },
          wrong: { cls: 'is-wrong', label: '密码不正确' },
          unlocked: { cls: 'is-unlocked', label: '已解锁' }
        };
        const t = tagMap[item.status] || tagMap.pending;
        const short = store.shortTime(item.submittedAt);
        li.innerHTML = `
          <div class="lock-history-row">
            <div class="lock-history-main">
              <span class="lock-history-pwd">${escapeHtml(item.password)}</span>
              <span class="lock-history-time">${escapeHtml(short.date + ' ' + short.time)}</span>
            </div>
            <span class="lock-history-tag ${t.cls}">${t.label}</span>
          </div>
        `;
        historyList.append(li);
      });
    } else {
      historyCard.hidden = true;
    }
  }

  function openConfirmModal() {
    modalTitle.textContent = '请确认解锁信息';
    confirmInput.value = input.value.trim();
    confirmOverlay.hidden = false;
    confirmInput.focus();
  }

  function closeConfirmModal(restoreFocus = true) {
    if (confirmOverlay.hidden) return;
    confirmOverlay.hidden = true;
    if (restoreFocus && canSubmit) submit.focus();
  }

  input.addEventListener('input', syncReadyState);

  phone.querySelectorAll('.lock-copy').forEach((button) => {
    button.addEventListener('click', async () => {
      const value = button.dataset.copy || '';
      try { await navigator.clipboard.writeText(value); } catch {}
      showToast('已复制');
    });
  });

  if (remarkBtn) {
    remarkBtn.addEventListener('click', () => {
      const state = store.getState();
      if (typeof window.openPrototypeImageViewer === 'function') {
        window.openPrototypeImageViewer({
          src: state.claim.evidenceSrc || '../资源/账户锁密码-备注附图-v1.4.png',
          title: '备注附图',
          alt: '备注附图',
          trigger: remarkBtn
        });
      }
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    const password = input.value.trim();
    if (!password) {
      input.focus();
      showToast('请填写解锁信息');
      return;
    }
    openConfirmModal();
  });

  confirmCancel.addEventListener('click', () => closeConfirmModal(true));

  confirmOverlay.addEventListener('click', (event) => {
    if (event.target === confirmOverlay) closeConfirmModal(true);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !confirmOverlay.hidden) {
      event.stopPropagation();
      closeConfirmModal(true);
    }
  });

  confirmForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const confirmed = confirmInput.value.trim();
    if (!confirmed) {
      confirmInput.focus();
      showToast('请填写解锁信息');
      return;
    }
    const prevStage = store.getState().stage;
    store.submitClerkPassword(confirmed);
    closeConfirmModal(false);
    showSuccessToast(prevStage === 'password_rejected' ? '已重新提交' : '提交成功');
  });

  store.subscribe(renderState);
  renderState(store.getState());
})();
