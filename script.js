(function () {
  'use strict';

  const header = document.getElementById('header');
  const menuBtn = document.getElementById('menuBtn');
  const nav = document.querySelector('.header__nav');
  const fixedCta = document.getElementById('fixedCta');
  const hero = document.getElementById('hero');

  // Header scroll effect
  function onScroll() {
    if (window.scrollY > 60) {
      header.classList.add('header--scrolled');
    } else {
      header.classList.remove('header--scrolled');
    }

    // Fixed CTA visibility (mobile)
    if (hero && fixedCta) {
      const heroBottom = hero.offsetTop + hero.offsetHeight;
      if (window.scrollY > heroBottom - 100) {
        fixedCta.classList.add('fixed-cta--visible');
      } else {
        fixedCta.classList.remove('fixed-cta--visible');
      }
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu toggle
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      nav.classList.toggle('header__nav--open');
    });

    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('header__nav--open');
      });
    });
  }

  // Scroll animations
  const animatedElements = document.querySelectorAll('[data-aos]');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry, index) {
          if (entry.isIntersecting) {
            setTimeout(function () {
              entry.target.classList.add('aos-animate');
            }, index * 80);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );

    animatedElements.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    animatedElements.forEach(function (el) {
      el.classList.add('aos-animate');
    });
  }

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;

      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        const headerHeight = header ? header.offsetHeight : 0;
        const top = target.getBoundingClientRect().top + window.scrollY - headerHeight;
        window.scrollTo({ top: top, behavior: 'smooth' });
      }
    });
  });

  // FAQ: close others when one opens
  const faqItems = document.querySelectorAll('.faq__item');
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (item.open) {
        faqItems.forEach(function (other) {
          if (other !== item && other.open) {
            other.open = false;
          }
        });
      }
    });
  });

  // Contact form → Google Apps Script
  const GAS_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyuXlX0wjNbDzq3v4nuLdwpZaMz60aZe6HBCLxucn14VwzZrMLdllnCbvRJBF1zF7KmSg/exec';

  const contactForm = document.getElementById('contactForm');
  const formSubmit = document.getElementById('formSubmit');
  const formError = document.getElementById('formError');
  const formSuccess = document.getElementById('formSuccess');

  if (contactForm) {
    contactForm.addEventListener('submit', async function (e) {
      e.preventDefault();

      formError.hidden = true;
      formError.textContent = '';
      contactForm.querySelectorAll('.is-invalid').forEach(function (el) {
        el.classList.remove('is-invalid');
      });

      const formData = {
        name: contactForm.name.value.trim(),
        email: contactForm.email.value.trim(),
        cafeName: contactForm.cafeName.value.trim(),
        plan: contactForm.plan.value,
        message: contactForm.message.value.trim()
      };

      if (!formData.name) {
        showFormError('お名前を入力してください。', contactForm.name);
        return;
      }
      if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        showFormError('有効なメールアドレスを入力してください。', contactForm.email);
        return;
      }
      if (!formData.message) {
        showFormError('ご相談内容を入力してください。', contactForm.message);
        return;
      }

      if (GAS_ENDPOINT === 'YOUR_GAS_WEB_APP_URL_HERE') {
        showFormError('GASのWebアプリURLが未設定です。script.js の GAS_ENDPOINT を設定してください。');
        return;
      }

      formSubmit.disabled = true;
      formSubmit.textContent = '送信中...';

      try {
        const params = new URLSearchParams();
        Object.keys(formData).forEach(function (key) {
          params.append(key, formData[key]);
        });

        const response = await fetch(GAS_ENDPOINT, {
          method: 'POST',
          mode: 'cors',
          body: params
        });

        const text = await response.text();
        let result;

        try {
          result = JSON.parse(text);
        } catch (parseErr) {
          console.error('GAS response:', text);
          throw new Error('サーバーからの応答が不正です。GASの再デプロイを確認してください。');
        }

        if (result.status === 'success' && result.row) {
          contactForm.hidden = true;
          formSuccess.hidden = false;
        } else {
          throw new Error(result.message || '送信に失敗しました。');
        }
      } catch (err) {
        console.error('Form submit error:', err);
        showFormError(err.message || '送信に失敗しました。時間をおいて再度お試しください。');
        formSubmit.disabled = false;
        formSubmit.innerHTML = '無料相談する<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';
      }
    });
  }

  function showFormError(message, field) {
    formError.textContent = message;
    formError.hidden = false;
    if (field) {
      field.classList.add('is-invalid');
      field.focus();
    }
  }
})();
