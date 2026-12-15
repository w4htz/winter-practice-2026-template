
'use strict';

const leadForm = document.querySelector('#lead-form');

if (leadForm) {
  const params = new URLSearchParams(window.location.search);
  const status = document.querySelector('#form-status');

  function fillUtm() {
    document.querySelector('#utm_source').value =
      params.get('utm_source') || 'direct';

    document.querySelector('#utm_medium').value =
      params.get('utm_medium') || 'none';

    document.querySelector('#utm_campaign').value =
      params.get('utm_campaign') || 'not_set';

    const utmContent = document.querySelector('#utm_content');
    if (utmContent) {
      utmContent.value = params.get('utm_content') || '';
    }
  }

  fillUtm();

  leadForm.addEventListener('submit', (event) => {
    const requestId = document.querySelector('#request_id');

    if (!requestId.value) {
      requestId.value = 'REQ-' + crypto.randomUUID().toUpperCase();
    }

    if (typeof gtag === 'function') {
      gtag('event', 'generate_lead', {
        lead_source: 'contact_form'
      });
    }

    status.textContent =
      'Заявка отправлена на обработку. Проверьте Google Таблицу. ID: ' +
      requestId.value;
  });

  leadForm.addEventListener('reset', () => {
    setTimeout(() => {
      document.querySelector('#request_id').value = '';
      fillUtm();
      status.textContent = 'Можно отправлять новую заявку.';
    }, 0);
  });
}

const programCta = document.querySelector('#program-cta');

if (programCta) {
  programCta.addEventListener('click', () => {
    document.querySelector('#program-preview').hidden = false;

    if (typeof gtag === 'function') {
      gtag('event', 'cta_click', {
        button_name: 'program',
        page_section: 'hero'
      });
    }
  });
}
