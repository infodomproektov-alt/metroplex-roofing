(() => {
  const uk = document.documentElement.lang.toLowerCase().startsWith('uk');
  const messages = uk ? {
    sending: 'Надсилаємо заявку…',
    success: 'Заявку отримано. Ми зв’яжемося з вами.',
    failure: 'Не вдалося надіслати заявку. Зателефонуйте або напишіть у Telegram.'
  } : {
    sending: 'Отправляем заявку…',
    success: 'Заявка получена. Мы свяжемся с вами.',
    failure: 'Не удалось отправить заявку. Позвоните или напишите в Telegram.'
  };
  window.dataLayer = window.dataLayer || [];
  document.querySelectorAll('[data-lead-form]').forEach(form => {
    const status = form.querySelector('.form-status');
    const btn = form.querySelector('button[type="submit"]');
    if (!status || !btn) return;
    let started = false;
    let sending = false;
    const track = event => window.dataLayer.push({event, form_id: form.id || 'lead_form'});
    form.addEventListener('focusin', () => {
      if (!started) { started = true; track('form_start'); }
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (sending || !form.reportValidity()) return;
      sending = true;
      btn.disabled = true;
      form.setAttribute('aria-busy', 'true');
      status.textContent = messages.sending;
      track('form_submit_attempt');
      const mayCountLead = window.metroplexAnalytics?.mayCountLead() === true;
      try {
        const fd = new FormData(form);
        fd.set('page', location.href);
        fd.set('language', document.documentElement.lang);
        fd.set('utm', location.search);
        const res = await fetch('/.netlify/functions/send-lead', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(Object.fromEntries(fd))
        });
        const data = await res.json();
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
