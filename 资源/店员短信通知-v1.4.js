/* v1.4 店员短信通知页（还原 iOS 短信界面，并在买家反馈密码不正确后自动追加重填短信） */
(() => {
  const store = window.idLockVerifyStore;
  const body = document.getElementById('sms-body');
  const toast = document.getElementById('sms-toast');
  let toastTimer = null;

  function showToast(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2000);
  }

  function render(state) {
    if (!state) return;
    body.replaceChildren();

    const list = state.smsList || [];
    list.forEach((sms, idx) => {
      const timeBlock = document.createElement('div');
      timeBlock.className = 'sms-meta-time';
      timeBlock.innerHTML = `${idx === 0 ? '信息 · 短信<br>' : ''}${sms.sentAt}`;
      body.append(timeBlock);

      const wrap = document.createElement('div');
      wrap.className = 'sms-bubble-wrap';

      const bubble = document.createElement('div');
      bubble.className = 'sms-bubble';
      const parts = sms.text.split(sms.link);
      bubble.append(document.createTextNode(parts[0] || ''));
      const linkBtn = document.createElement('button');
      linkBtn.type = 'button';
      linkBtn.className = 'sms-link-btn';
      linkBtn.textContent = sms.link;
      linkBtn.onclick = () => store.navigateTo('h5', 'account-lock-password');
      bubble.append(linkBtn);
      if (parts[1]) bubble.append(document.createTextNode(parts[1]));
      wrap.append(bubble);

      body.append(wrap);
    });

    const safetyTip = document.createElement('div');
    safetyTip.className = 'sms-safety-tip';
    safetyTip.textContent = '若未预期会收到来自未知发件人的这则信息，其可能为垃圾信息。';
    body.append(safetyTip);

    const actions = document.createElement('div');
    actions.className = 'sms-safety-actions';
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'is-red';
    delBtn.textContent = '删除';
    delBtn.onclick = () => showToast('演示短信不可删除，点击蓝色链接可填写密码');
    const knownBtn = document.createElement('button');
    knownBtn.type = 'button';
    knownBtn.className = 'is-blue';
    knownBtn.textContent = '标记为已知发件人';
    knownBtn.onclick = () => showToast('已标记为已知发件人（演示）');
    actions.append(delBtn, knownBtn);
    body.append(actions);

    body.scrollTop = body.scrollHeight;
  }

  const backBtn = document.getElementById('sms-go-boss');
  if (backBtn) backBtn.onclick = () => store.navigateTo('boss', 'after-sales-orders');

  store.subscribe(render);
  render(store.getState());
})();
