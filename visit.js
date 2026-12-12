// 방문 수만 센다. 쿠키를 쓰지 않고, 본 페이지와 들어오기 전 사이트의 도메인만 보낸다
if (location.hostname === 'beerfriend.co') {
  const from = document.referrer ? new URL(document.referrer).hostname : '';
  navigator.sendBeacon('https://t.beerfriend.co/v', JSON.stringify({ page: location.pathname, from }));
}
