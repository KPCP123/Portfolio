/* =============================================================
   PORTFOLIO SCRIPT
   -------------------------------------------------------------
   Plain vanilla JavaScript, no libraries or build tools.
   Everything is wrapped in small, named functions and only runs
   after the page has loaded, so it's easy to read top to bottom:

   1. Respect "reduce motion" setting
   2. Typewriter effect for the terminal intro line
   3. ASCII banner line-by-line reveal
   4. Mobile nav toggle
   5. Active nav link on scroll + smooth scroll close on mobile
   6. Scroll-reveal animations for content blocks
   7. Contact form validation + "send" via mailto
   8. Copy-to-clipboard for the email address
   9. Footer year
   ============================================================= */

document.addEventListener("DOMContentLoaded", () => {
  // ---- 1. Respect "reduce motion" ----
  // If the visitor's OS/browser is set to reduce motion, we skip the
  // typewriter/reveal animations entirely and just show the final content.
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  initTypewriter(prefersReducedMotion);
  initAsciiReveal(prefersReducedMotion);
  initMobileNav();
  initActiveNavHighlight();
  initScrollReveal(prefersReducedMotion);
  initContactForm();
  initCopyButton();
  initFooterYear();
});

/* ---------------------------------------------------------------
   2. TYPEWRITER EFFECT
   Animates the "$ whoami" terminal line by typing it out one
   character at a time. The full text is already in the HTML, so
   we grab it, clear the element, then type it back in with a timer.
--------------------------------------------------------------- */
function initTypewriter(prefersReducedMotion) {
  const el = document.querySelector("[data-typewriter] .terminal-text");
  if (!el) return;

  const fullText = el.textContent;

  if (prefersReducedMotion) {
    // Skip the animation, just show the text as-is.
    return;
  }

  el.textContent = "";
  el.classList.add("is-typing");

  let index = 0;
  const typingSpeedMs = 70;

  function typeNextCharacter() {
    if (index < fullText.length) {
      el.textContent += fullText.charAt(index);
      index += 1;
      setTimeout(typeNextCharacter, typingSpeedMs);
    } else {
      // Typing finished — the blinking cursor is added by CSS
      // (see .terminal-text.is-typing::after in style.css).
    }
  }

  typeNextCharacter();
}

/* ---------------------------------------------------------------
   3. ASCII BANNER REVEAL
   The <pre class="ascii-banner"> holds hand-drawn ASCII block art.
   We split it into lines and fade each one in with a short delay
   between lines, so the banner "builds" itself on load.
--------------------------------------------------------------- */
function initAsciiReveal(prefersReducedMotion) {
  const banner = document.querySelector("[data-ascii]");
  if (!banner) return;

  const lines = banner.textContent.split("\n");

  if (prefersReducedMotion) {
    // Leave the plain text as-is — no animation needed.
    return;
  }

  // Rebuild the banner as one <span class="ascii-line"> per row so we
  // can animate each row independently with CSS (.is-visible triggers
  // the "rise" keyframe defined in style.css).
  banner.innerHTML = "";
  lines.forEach((lineText) => {
    const lineEl = document.createElement("span");
    lineEl.className = "ascii-line";
    lineEl.textContent = lineText;
    banner.appendChild(lineEl);
  });

  const lineEls = banner.querySelectorAll(".ascii-line");
  const delayBetweenLinesMs = 90;
  const startDelayMs = 350; // let the typewriter line start first

  lineEls.forEach((lineEl, i) => {
    setTimeout(() => {
      lineEl.classList.add("is-visible");
    }, startDelayMs + i * delayBetweenLinesMs);
  });
}

/* ---------------------------------------------------------------
   4. MOBILE NAV TOGGLE
   Shows/hides the nav menu on small screens and keeps the
   aria-expanded attribute in sync for screen readers.
--------------------------------------------------------------- */
function initMobileNav() {
  const toggleBtn = document.getElementById("navToggle");
  const nav = document.getElementById("primaryNav");
  if (!toggleBtn || !nav) return;

  toggleBtn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
    toggleBtn.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  });

  // Close the menu automatically once a link is clicked (mobile UX nicety)
  nav.querySelectorAll("[data-nav-link]").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
      toggleBtn.setAttribute("aria-label", "Open menu");
    });
  });
}

/* ---------------------------------------------------------------
   5. ACTIVE NAV LINK ON SCROLL
   Uses IntersectionObserver to detect which section is currently
   in view and highlights the matching nav link.
--------------------------------------------------------------- */
function initActiveNavHighlight() {
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll("[data-nav-link]");
  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const id = entry.target.getAttribute("id");
        navLinks.forEach((link) => {
          const isMatch = link.getAttribute("href") === `#${id}`;
          link.classList.toggle("is-active", isMatch);
        });
      });
    },
    {
      // Trigger when a section occupies the middle band of the viewport
      rootMargin: "-40% 0px -50% 0px",
      threshold: 0,
    }
  );

  sections.forEach((section) => observer.observe(section));
}

/* ---------------------------------------------------------------
   6. SCROLL-REVEAL ANIMATIONS
   Fades and slides content blocks into place as they enter the
   viewport. We add the ".reveal" class in JS (rather than HTML)
   so the content is always visible if JavaScript fails to load.
--------------------------------------------------------------- */
function initScrollReveal(prefersReducedMotion) {
  if (prefersReducedMotion) return;

  const targets = document.querySelectorAll(
    ".window-card, .fact-list, .project-card, .skill-group, .contact-form"
  );
  if (!targets.length) return;

  targets.forEach((el) => el.classList.add("reveal"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target); // animate once, then leave it alone
        }
      });
    },
    { threshold: 0.15 }
  );

  targets.forEach((el) => observer.observe(el));
}

/* ---------------------------------------------------------------
   7. CONTACT FORM
   Validates the form fields with plain JavaScript (no library),
   shows inline error messages, and — once valid — sends the data
   to Web3Forms, which forwards it straight to the portfolio
   owner's inbox. No backend server needed on our end, and it
   works for every visitor regardless of what's installed on
   their computer (unlike a mailto: link).
--------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;

  const nameInput = document.getElementById("name");
  const emailInput = document.getElementById("email");
  const messageInput = document.getElementById("message");
  const statusEl = document.getElementById("formStatus");
  const submitBtn = form.querySelector("button[type='submit']");

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    statusEl.textContent = "";
    statusEl.classList.remove("is-error");

    let isValid = true;

    isValid = validateField(
      nameInput,
      "nameError",
      nameInput.value.trim().length > 0,
      "Please enter your name."
    ) && isValid;

    isValid = validateField(
      emailInput,
      "emailError",
      emailPattern.test(emailInput.value.trim()),
      "Please enter a valid email address."
    ) && isValid;

    isValid = validateField(
      messageInput,
      "messageError",
      messageInput.value.trim().length > 0,
      "Please write a short message."
    ) && isValid;

    if (!isValid) {
      statusEl.textContent = "Please fix the highlighted fields above.";
      statusEl.classList.add("is-error");
      return;
    }

    // Send the form data to Web3Forms so it lands in the owner's
    // inbox — no backend server needed on our end.
    statusEl.textContent = "Sending your message…";
    statusEl.classList.remove("is-error");
    submitBtn.disabled = true;

    try {
      const formData = new FormData(form);
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();

      if (result.success) {
        statusEl.textContent = "Thanks! Your message has been sent.";
        statusEl.classList.remove("is-error");
        form.reset();
      } else {
        statusEl.textContent = "Something went wrong. Please try emailing me directly.";
        statusEl.classList.add("is-error");
      }
    } catch (error) {
      statusEl.textContent = "Something went wrong. Please try emailing me directly.";
      statusEl.classList.add("is-error");
    } finally {
      submitBtn.disabled = false;
    }
  });

  // Clear a field's error as soon as the visitor starts fixing it
  [nameInput, emailInput, messageInput].forEach((input) => {
    input.addEventListener("input", () => {
      const field = input.closest(".form-field");
      const errorEl = field.querySelector(".form-error");
      field.classList.remove("has-error");
      errorEl.textContent = "";
    });
  });

  function validateField(input, errorId, isFieldValid, errorMessage) {
    const field = input.closest(".form-field");
    const errorEl = document.getElementById(errorId);

    if (isFieldValid) {
      field.classList.remove("has-error");
      errorEl.textContent = "";
      return true;
    }

    field.classList.add("has-error");
    errorEl.textContent = errorMessage;
    return false;
  }
}

/* ---------------------------------------------------------------
   8. COPY EMAIL TO CLIPBOARD
   A small convenience button next to the email address.
--------------------------------------------------------------- */
function initCopyButton() {
  const copyBtn = document.querySelector("[data-copy]");
  if (!copyBtn) return;

  copyBtn.addEventListener("click", async () => {
    const textToCopy = copyBtn.getAttribute("data-copy");

    try {
      await navigator.clipboard.writeText(textToCopy);
      copyBtn.textContent = "Copied!";
      copyBtn.classList.add("is-copied");
    } catch (err) {
      // Clipboard API can fail (e.g. unsupported browser, no permission).
      // Fail quietly and let the visitor copy the text manually.
      copyBtn.textContent = "Copy failed";
    }

    setTimeout(() => {
      copyBtn.textContent = "Copy";
      copyBtn.classList.remove("is-copied");
    }, 2000);
  });
}

/* ---------------------------------------------------------------
   9. FOOTER YEAR
   Keeps the copyright year correct without manual edits.
--------------------------------------------------------------- */
function initFooterYear() {
  const yearEl = document.getElementById("year");
  if (!yearEl) return;
  yearEl.textContent = new Date().getFullYear();
}