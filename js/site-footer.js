(function () {
  function localize() {
    var lang = window.I18N && I18N.get();
    var labels = {en:['About (Korean)','Privacy','Terms (Korean)','Contact (Korean)','© Saerok'],ja:['サイト紹介（韓国語）','プライバシー','利用規約（韓国語）','お問い合わせ（韓国語）','© サエロク']}[lang];
    var footer = document.querySelector('[data-site-footer]');
    if (!labels || !footer) return;
    Array.from(footer.children).forEach(function (item,i) {item.textContent = labels[i];});
    footer.children[1].href = '/' + lang + '/privacy/';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',localize);
  else localize();
})();
