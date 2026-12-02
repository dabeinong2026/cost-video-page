(function () {
  'use strict';

  var CFG = window.APP_CONFIG || {};
  var ACCESS_CODE = String(CFG.accessCode || '').toUpperCase();
  var videos = CFG.videos || [];
  var REMEMBER_MS = (CFG.rememberDays || 7) * 24 * 60 * 60 * 1000;
  var STORAGE_KEY = 'video_access_expire';

  var els = {
    gate: document.getElementById('view-gate'),
    list: document.getElementById('view-list'),
    player: document.getElementById('view-player'),
    codeInput: document.getElementById('codeInput'),
    verifyBtn: document.getElementById('verifyBtn'),
    errorMsg: document.getElementById('errorMsg'),
    logoutBtn: document.getElementById('logoutBtn'),
    videoList: document.getElementById('videoList'),
    listMeta: document.getElementById('listMeta'),
    listEmpty: document.getElementById('listEmpty'),
    backBtn: document.getElementById('backBtn'),
    videoPlayer: document.getElementById('videoPlayer'),
    playerTitle: document.getElementById('playerTitle'),
    playerDesc: document.getElementById('playerDesc'),
    playerError: document.getElementById('playerError')
  };

  document.getElementById('brandName').textContent = CFG.brandName || '操作视频中心';
  document.getElementById('subtitle').textContent = CFG.subtitle || '请输入提取码观看操作视频';
  document.getElementById('codeHint').textContent = (CFG.codeHint || '提取码联系管理员获取') + '（' + (CFG.rememberDays || 7) + ' 天内有效）';
  document.title = CFG.brandName || '操作视频中心';

  // 微信内置浏览器检测：提示用外部浏览器打开（github.io 视频在微信内受限）
  var ua = navigator.userAgent.toLowerCase();
  if (ua.indexOf('micromessenger') !== -1) {
    var tip = document.getElementById('wechatTip');
    if (tip) tip.hidden = false;
  }

  function show(view) {
    [els.gate, els.list, els.player].forEach(function (v) { v.classList.remove('active'); });
    view.classList.add('active');
    window.scrollTo(0, 0);
  }

  function setError(msg) { els.errorMsg.textContent = msg || ''; }

  function isVerified() {
    try {
      var exp = Number(localStorage.getItem(STORAGE_KEY) || 0);
      return exp > Date.now();
    } catch (e) { return false; }
  }

  function markVerified() {
    try { localStorage.setItem(STORAGE_KEY, String(Date.now() + REMEMBER_MS)); } catch (e) {}
  }

  function verifyCode() {
    var code = els.codeInput.value.trim().toUpperCase();
    if (!code) { setError('请输入提取码'); return; }
    if (!ACCESS_CODE) { setError('网页未配置提取码，请联系管理员'); return; }
    if (code !== ACCESS_CODE) { setError('提取码错误，请重新输入'); return; }

    setError('');
    markVerified();
    renderList();
    show(els.list);
  }

  function renderList() {
    els.videoList.innerHTML = '';
    els.listMeta.textContent = '共 ' + videos.length + ' 个视频 · ' + (CFG.rememberDays || 7) + ' 天内免输码';
    els.listEmpty.hidden = videos.length > 0;

    videos.forEach(function (video, index) {
      var card = document.createElement('div');
      card.className = 'video-card';
      var num = String(index + 1).padStart(2, '0');
      var thumbInner = video.cover
        ? '<img src="' + escapeAttr(video.cover) + '" alt="">'
        : '<div class="play-icon"><svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg></div>';

      card.innerHTML =
        '<div class="video-thumb">' + thumbInner +
          '<span class="thumb-num">' + num + '</span>' +
          (video.duration ? '<span class="duration">' + escapeHtml(video.duration) + '</span>' : '') +
        '</div>' +
        '<div class="video-body">' +
          '<h3>' + escapeHtml(video.title) + '</h3>' +
          '<p>' + escapeHtml(video.desc || '') + '</p>' +
        '</div>';
      card.addEventListener('click', function () { openPlayer(video); });
      els.videoList.appendChild(card);
    });
  }

  function stopPlayback() {
    els.videoPlayer.pause();
    els.videoPlayer.removeAttribute('src');
    els.videoPlayer.load();
  }

  function openPlayer(video) {
    els.playerTitle.textContent = video.title;
    els.playerDesc.textContent = video.desc || '';
    els.playerError.hidden = true;
    show(els.player);

    var url = String(video.url || '');
    if (!url || url.indexOf('REPLACE_WITH') === 0) {
      showPlayerError('请先在 config.js 里把视频地址换成你自己的视频直链');
      return;
    }
    els.videoPlayer.src = url;
    els.videoPlayer.load();
  }

  function showPlayerError(msg) {
    els.playerError.textContent = msg;
    els.playerError.hidden = false;
  }

  function logout() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    els.codeInput.value = '';
    setError('');
    stopPlayback();
    show(els.gate);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function escapeAttr(s) { return escapeHtml(s); }

  els.verifyBtn.addEventListener('click', verifyCode);
  els.codeInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') verifyCode(); });
  els.logoutBtn.addEventListener('click', logout);
  els.backBtn.addEventListener('click', function () {
    stopPlayback();
    renderList();
    show(els.list);
  });
  els.videoPlayer.addEventListener('error', function () {
    if (els.videoPlayer.src) showPlayerError('视频加载失败，请检查链接是否有效或联系管理员');
  });

  if (isVerified()) {
    renderList();
    show(els.list);
  }
})();
