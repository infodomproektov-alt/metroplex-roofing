(()=>{const h=document.querySelector('.header');addEventListener('scroll',()=>h?.classList.toggle('scrolled',scrollY>18));const b=document.querySelector('.burger'),m=document.querySelector('.mobile-nav');b?.addEventListener('click',()=>{const o=m.classList.toggle('open');b.setAttribute('aria-expanded',String(o));document.body.style.overflow=o?'hidden':''});m?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{m.classList.remove('open');document.body.style.overflow=''}));})();

(function(){
  function isUk(){
    return (document.documentElement.lang || '').toLowerCase().indexOf('uk') === 0 || (window.location.pathname || '').indexOf('/uk/') !== -1;
  }
  function normalizePhoneHref(phoneTel){
    if(!phoneTel) return '';
    return 'tel:' + String(phoneTel).replace(/[^+0-9]/g,'');
  }
  function applySiteSettings(settings){
    if(!settings) return;
    var langUk = isUk();
    var phoneText = settings.phone_display || '';
    var phoneHref = normalizePhoneHref(settings.phone_tel || phoneText);
    var address = langUk ? settings.address_uk : settings.address_ru;
    var officeTitle = langUk ? settings.office_title_uk : settings.office_title_ru;
    var workingHours = langUk ? settings.working_hours_uk : settings.working_hours_ru;

    if(phoneHref){
      document.querySelectorAll('a[href^="tel:"]').forEach(function(a){
        a.setAttribute('href', phoneHref);
        if(phoneText && !a.classList.contains('mobile-contact-btn')) a.textContent = phoneText;
      });
    }
    if(settings.telegram_url){
      document.querySelectorAll('a[href*="t.me"], a.mobile-contact-btn--telegram').forEach(function(a){
        a.setAttribute('href', settings.telegram_url);
        a.setAttribute('target','_blank');
        a.setAttribute('rel','noopener');
        if(settings.telegram_label && a.classList.contains('mobile-contact-btn')) a.textContent = settings.telegram_label;
      });
    }
    if(address){
      document.querySelectorAll('.footer-contacts .footer-links span').forEach(function(el){ el.textContent = address; });
      document.querySelectorAll('[data-contact-address]').forEach(function(el){ el.textContent = address; });
    }
    if(officeTitle){
      document.querySelectorAll('[data-contact-office-title]').forEach(function(el){ el.textContent = officeTitle; });
    }
    if(phoneText){
      document.querySelectorAll('[data-contact-phone-text]').forEach(function(el){ el.textContent = phoneText; });
    }
    if(workingHours){
      document.querySelectorAll('[data-contact-hours]').forEach(function(el){ el.textContent = workingHours; });
    }
    if(settings.email){
      document.querySelectorAll('[data-contact-email]').forEach(function(el){
        el.textContent = settings.email;
        if(el.tagName && el.tagName.toLowerCase() === 'a') el.href = 'mailto:' + settings.email;
      });
    }
  }
  document.addEventListener('DOMContentLoaded', function(){
    fetch('/assets/data/site-settings.json', {cache:'no-store'})
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(applySiteSettings)
      .catch(function(){});
  });
})();


// v98: analytics-ready interaction events. Works when GTM/GA is connected later.
(function(){
  window.dataLayer = window.dataLayer || [];
  function pushEvent(name, params){ window.dataLayer.push(Object.assign({event:name}, params||{})); }
  document.addEventListener('click', function(e){
    var a=e.target.closest('a'); if(!a) return;
    var href=a.getAttribute('href')||'';
    if(href.indexOf('tel:')===0) pushEvent('click_phone',{link_url:href});
    if(href.indexOf('tg:')===0 || href.indexOf('t.me')!==-1) pushEvent('click_telegram',{link_url:href});
    if(a.closest('.service-feature')) pushEvent('view_service_click',{link_url:href,link_text:(a.textContent||'').trim()});
    if(a.closest('.home-real-works') || href.indexOf('works.html')!==-1) pushEvent('view_portfolio_click',{link_url:href});
  },{passive:true});
})();

// MET-GA4: optional first-party preferences; Google Analytics is off by default.
(() => {
  const id = 'G-D2L2LWBJ7B';
  const host = 'metroplex-krovlya.kh.ua';
  const layer = 'metroplexGaData';
  const key = 'metroplex.analytics.v1';
  const maxAge = 180 * 86400000;
  const disabled = 'ga-disable-' + id;
  const production = location.protocol === 'https:' && location.hostname === host;
  const uk = document.documentElement.lang.toLowerCase().startsWith('uk');
  const adsOff = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  let choice = readChoice(), loaded = false, viewed = false, panel, settings;
  window[disabled] = true;

  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (saved && ['allow', 'deny'].includes(saved.value) &&
          Number.isFinite(saved.at) && saved.at <= Date.now() && Date.now() - saved.at < maxAge) return saved.value;
    } catch (_) {}
    return null;
  }
  function tag() { window[layer].push(arguments); }
  function originOnly(url) {
    try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.origin + '/' : ''; }
    catch (_) { return ''; }
  }
  function page() {
    let pathname = '/';
    try {
      const url = new URL(document.querySelector('link[rel="canonical"]').href);
      if (url.origin === location.origin && /^\/(?:ru|uk)\/(?:[a-z0-9-]+\/)*(?:[a-z0-9-]+\.html)?$/i.test(url.pathname)) pathname = url.pathname;
    } catch (_) {}
    return { page_location: location.origin + pathname, page_referrer: originOnly(document.referrer) };
  }
  function enable() {
    if (!production || choice !== 'allow') return;
    window[disabled] = false;
    if (!loaded) {
      loaded = true;
      window[layer] = [];
      tag('consent', 'default', { ...adsOff, analytics_storage: 'denied' });
      tag('consent', 'update', { ...adsOff, analytics_storage: 'granted' });
      tag('js', new Date());
      tag('config', id, { ...page(), send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id + '&l=' + layer;
      script.referrerPolicy = 'no-referrer';
      document.head.append(script);
    } else {
      tag('consent', 'update', { ...adsOff, analytics_storage: 'granted' });
    }
    if (!viewed) {
      viewed = true;
      tag('event', 'page_view', { ...page(), send_to: id });
    }
  }
  function disable() {
    window[disabled] = true;
    if (!production) return;
    if (loaded) tag('consent', 'update', { ...adsOff, analytics_storage: 'denied' });
    try {
      for (const entry of document.cookie.split(';')) {
        const name = entry.split('=')[0].trim();
        if (name === '_ga' || /^_ga_[A-Z0-9]+$/.test(name)) {
          document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
          document.cookie = name + '=; Max-Age=0; Path=/; Domain=' + host + '; Secure; SameSite=Lax';
        }
      }
    } catch (_) {}
  }
  function select(value) {
    choice = value;
    try { localStorage.setItem(key, JSON.stringify({ value, at: Date.now() })); } catch (_) {}
    value === 'allow' ? enable() : disable();
    panel.hidden = true;
    settings.setAttribute('aria-expanded', 'false');
    settings.focus({ preventScroll: true });
  }
  window.metroplexAnalytics = Object.freeze({
    mayCountLead: () => production && choice === 'allow' && loaded && !window[disabled],
    leadDelivered: () => {
      if (!production || choice !== 'allow' || !loaded || window[disabled]) return;
      tag('event', 'generate_lead', { ...page(), send_to: id, method: 'contact_form' });
    }
  });
  function mount() {
    const top = document.querySelector('main');
    if (!top) return;
    const style = document.createElement('style');
    style.textContent = '.mp-analytics{box-sizing:border-box;background:#f3f5f7;color:#17212b;padding:12px clamp(16px,4vw,56px);font-size:14px;line-height:1.45}.mp-analytics[hidden]{display:none!important}.mp-analytics p{margin:0 0 6px}.mp-analytics a{color:#234b72;text-decoration:underline}.mp-analytics-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.mp-analytics button{border:1px solid #17212b;border-radius:5px;background:#fff;color:#17212b;padding:7px 12px;min-height:44px;font:inherit;cursor:pointer}.mp-analytics button:focus-visible,[data-analytics-settings]:focus-visible{outline:3px solid #3366a1;outline-offset:2px}[data-analytics-settings]{background:transparent;color:inherit;border:none;padding:6px;text-decoration:underline;font:inherit;min-height:44px;cursor:pointer}';
    document.head.append(style);
    panel = document.createElement('section');
    panel.id = 'mp-analytics-options';
    panel.className = 'mp-analytics';
    panel.setAttribute('aria-label', uk ? 'Налаштування аналітики' : 'Настройки аналитики');
    panel.hidden = choice !== null;
    const text = document.createElement('p');
    text.textContent = uk ? 'За вашою згодою Google Analytics враховує відвідування й успішні звернення. Без згоди сайт і форма працюють.' : 'С вашего согласия Google Analytics учитывает посещения и успешные заявки. Без согласия сайт и форма работают.';
    const privacy = document.createElement('a');
    privacy.href = uk ? '/uk/privacy-policy.html#analytics-cookies' : '/ru/privacy-policy.html#analytics-cookies';
    privacy.textContent = uk ? 'Політика конфіденційності' : 'Политика конфиденциальности';
    const actions = document.createElement('div');
    actions.className = 'mp-analytics-actions';
    for (const [value, label] of [['allow', uk ? 'Дозволити аналітику' : 'Разрешить аналитику'], ['deny', uk ? 'Відмовитися' : 'Отказаться']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.analyticsChoice = value;
      button.textContent = label;
      button.addEventListener('click', () => select(value));
      actions.append(button);
    }
    panel.append(text, privacy, actions);
    top.before(panel);
    const header = document.querySelector('.header');
    const keepConsentBelowHeader = () => {
      const css = header && getComputedStyle(header);
      const fixedHeight = css?.position === 'fixed'
        ? header.getBoundingClientRect().height + Math.max(0, parseFloat(css.top) || 0)
        : 0;
      panel.style.paddingTop = (Math.ceil(fixedHeight) + 12) + 'px';
    };
    keepConsentBelowHeader();
    window.addEventListener('resize', keepConsentBelowHeader, { passive: true });
    if (header && typeof ResizeObserver === 'function') new ResizeObserver(keepConsentBelowHeader).observe(header);
    settings = document.createElement('button');
    settings.type = 'button';
    settings.dataset.analyticsSettings = '';
    settings.setAttribute('aria-controls', panel.id);
    settings.setAttribute('aria-expanded', String(!panel.hidden));
    settings.textContent = uk ? 'Налаштування аналітики' : 'Настройки аналитики';
    settings.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      settings.setAttribute('aria-expanded', String(!panel.hidden));
      if (!panel.hidden) panel.querySelector('button').focus();
    });
    (document.querySelector('.footer .container') || document.querySelector('footer') || top).append(settings);
    if (choice === 'allow') enable();
    else disable();
    window.addEventListener('storage', e => {
      if (e.key !== key && e.key !== null) return;
      const next = readChoice();
      if (choice === next) return;
      choice = next;
      choice === 'allow' ? enable() : disable();
      panel.hidden = choice !== null;
      settings.setAttribute('aria-expanded', String(!panel.hidden));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();

