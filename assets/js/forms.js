(() => {
  // Keep this closed vocabulary identical in forms.js and send-lead.js.
  // Free-form tracking values can contain personal data.
  function safeUtm(raw) {
    if (typeof raw !== 'string' || raw.length > 2048) return '';
    const params = new URLSearchParams(raw);
    const safe = new URLSearchParams();
    const allowed = {
      utm_source: ['google', 'bing', 'facebook', 'instagram', 'telegram', 'youtube', 'meta', 'linkedin', 'newsletter'],
      utm_medium: ['cpc', 'ppc', 'organic', 'social', 'paid_social', 'referral', 'email', 'display'],
      utm_campaign: ['brand', 'roofing', 'pvh', 'pvc', 'commercial', 'kharkiv', 'metroplex']
    };
    for (const [key, values] of Object.entries(allowed)) {
      const entries = params.getAll(key);
      if (entries.length === 1 && values.includes(entries[0].toLowerCase())) {
        safe.set(key, entries[0].toLowerCase());
      }
    }
    return safe.toString();
  }

  function safePage(raw) {
    if (typeof raw !== 'string') return '';
    try {
      const url = new URL(raw);
      if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
      if (!/^(?:metroplex-krovlya\.kh\.ua|(?:[a-z0-9-]+--)?metroplex-roofing\.netlify\.app)$/.test(url.hostname)) return '';
      if (!/^\/(?:ru|uk)\/(?:uslugi\/|posluhy\/)?(?:[a-z-]+(?:\.html)?)?$/.test(url.pathname)) return '';
      return url.origin + url.pathname;
    } catch {
      return '';
    }
  }

  function isLeadPhone(value) {
    if (typeof value !== 'string' || !value || value.length > 48 ||
        !/^\+?[0-9 \t\u00a0\u202f().-]+$/.test(value)) return false;
    const compact = value.replace(/[ \t\u00a0\u202f().-]/g, '');
    if (/^0[1-9][0-9]{8}$/.test(compact)) return true;
    const international = compact.startsWith('00') ? '+' + compact.slice(2) : compact;
    if (international.startsWith('+380')) return /^\+380[0-9]{9}$/.test(international);
    return /^\+[1-9][0-9]{7,14}$/.test(international);
  }
  const uk = document.documentElement.lang.toLowerCase().startsWith('uk');
  const messages = uk ? {
    invalidPhone: 'Вкажіть повний номер телефону, наприклад +380 XX XXX XX XX.',
    sending: 'Надсилаємо заявку…',
    success: 'Заявку отримано. Ми зв’яжемося з вами.',
    failure: 'Не вдалося надіслати заявку. Зателефонуйте або напишіть у Telegram.'
  } : {
    invalidPhone: 'Укажите полный номер телефона, например +380 XX XXX XX XX.',
    sending: 'Отправляем заявку…',
    success: 'Заявка получена. Мы свяжемся с вами.',
    failure: 'Не удалось отправить заявку. Позвоните или напишите в Telegram.'
  };
  window.dataLayer = window.dataLayer || [];
  document.querySelectorAll('[data-lead-form]').forEach(form => {
    const status = form.querySelector('.form-status');
    const btn = form.querySelector('button[type="submit"]');
    if (!status || !btn) return;
    const phone = form.querySelector('input[name="phone"]');
    phone?.addEventListener('input', () => phone.setCustomValidity(''));
    let started = false;
    let sending = false;
    const track = event => window.dataLayer.push({event, form_id: form.id || 'lead_form'});
    form.addEventListener('focusin', () => {
      if (!started) { started = true; track('form_start'); }
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (sending) return;
      if (phone) {
        const value = phone.value.trim();
        phone.setCustomValidity(!value || isLeadPhone(value) ? '' : messages.invalidPhone);
      }
      if (!form.reportValidity()) return;
      sending = true;
      btn.disabled = true;
      form.setAttribute('aria-busy', 'true');
      status.textContent = messages.sending;
      track('form_submit_attempt');
      const mayCountLead = window.metroplexAnalytics?.mayCountLead() === true;
      try {
        const fd = new FormData(form);
        fd.set('page', safePage(location.href));
        fd.set('language', document.documentElement.lang);
        fd.set('utm', safeUtm(location.search));
        const res = await fetch('/.netlify/functions/send-lead', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(Object.fromEntries(fd))
        });
        const data = await res.json();
        if (data.error === 'phone_invalid') {
          status.textContent = messages.invalidPhone;
          track('form_submit_error');
          return;
        }
        if (!res.ok || data.ok !== true) throw new Error('send_failed');
        status.textContent = messages.success;
        if (!fd.get('website')) {
          track('form_submit_success');
          if (mayCountLead && data.delivered === true) {
            try { window.metroplexAnalytics?.leadDelivered(); } catch (_) {}
          }
        }
        form.reset();
        started = false;
      } catch (err) {
        status.textContent = messages.failure;
        track('form_submit_error');
      } finally {
        sending = false;
        btn.disabled = false;
        form.removeAttribute('aria-busy');
      }
    });
  });
})();
