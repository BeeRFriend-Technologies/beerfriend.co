// 제휴 문의: 콘솔(t.beerfriend.co)로 보내고, 실제로 접수된 뒤에만 감사 페이지로 간다
(() => {
  const form = document.getElementById('inquiry-form');
  if (!form) return;
  const status = document.getElementById('inquiry-status');
  const button = form.querySelector('[type="submit"]');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = '보내는 중입니다.';
    try {
      const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
      if (response.ok) { location.href = '/thanks.html'; return; }
      status.textContent = (await response.json().catch(() => ({}))).error || '보내지 못했습니다. hello@beerfriend.co로 메일을 보내 주세요.';
    } catch {
      status.textContent = '보내지 못했습니다. hello@beerfriend.co로 메일을 보내 주세요.';
    }
    window.turnstile?.reset(); // 토큰은 한 번만 쓸 수 있다
    button.disabled = false;
  });
})();
