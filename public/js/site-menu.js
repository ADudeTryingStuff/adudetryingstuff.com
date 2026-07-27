(function () {
  const menu = document.querySelector("[data-site-menu]");
  const toggle = document.querySelector("[data-site-menu-toggle]");
  const backdrop = document.querySelector("[data-site-menu-backdrop]");

  if (!menu || !toggle || !backdrop) {
    return;
  }

  const closeButtons = menu.querySelectorAll("[data-site-menu-close]");
  const panelButtons = menu.querySelectorAll("[data-site-menu-panel-target]");
  const panels = menu.querySelectorAll("[data-site-menu-panel]");
  const initialPanel = menu.dataset.siteMenuInitialPanel || "main";
  const mobileQuery = window.matchMedia("(max-width: 760px)");
  const backgroundElements = Array.from(
    document.querySelectorAll(".skip-link, .site-header, .site-main, .site-footer")
  ).filter(function (element) {
    return !menu.contains(element);
  });
  const focusableSelector = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])"
  ].join(",");
  let returnFocus = toggle;

  document.body.classList.add("site-menu-is-ready");

  function setPanel(panelName) {
    panels.forEach(function (panel) {
      const isActive = panel.dataset.siteMenuPanel === panelName;

      panel.hidden = !isActive;
      panel.classList.toggle("is-active", isActive);
    });

    panelButtons.forEach(function (button) {
      if (button.hasAttribute("aria-expanded")) {
        button.setAttribute(
          "aria-expanded",
          String(button.dataset.siteMenuPanelTarget === panelName)
        );
      }
    });
  }

  function getFocusableElements(container) {
    return Array.from(container.querySelectorAll(focusableSelector)).filter(
      function (element) {
        return element.getClientRects().length > 0;
      }
    );
  }

  function setBackgroundInert(isInert) {
    backgroundElements.forEach(function (element) {
      element.inert = isInert;
    });
  }

  function focusPanel(panelName) {
    const panel = Array.from(panels).find(function (candidate) {
      return candidate.dataset.siteMenuPanel === panelName;
    });

    if (!panel) {
      return;
    }

    window.requestAnimationFrame(function () {
      const firstControl = getFocusableElements(panel)[0];

      if (firstControl) {
        firstControl.focus();
      }
    });
  }

  function setOpen(isOpen, shouldRestoreFocus) {
    const wasOpen = menu.classList.contains("is-open");

    if (isOpen) {
      returnFocus = document.activeElement || toggle;
      setPanel(initialPanel);
    }

    menu.inert = !isOpen;
    menu.classList.toggle("is-open", isOpen);
    menu.setAttribute("aria-hidden", String(!isOpen));
    toggle.setAttribute("aria-expanded", String(isOpen));
    backdrop.hidden = !isOpen;
    document.body.classList.toggle("site-menu-is-open", isOpen);
    setBackgroundInert(isOpen);

    if (isOpen) {
      window.requestAnimationFrame(function () {
        const firstControl = getFocusableElements(menu)[0];

        if (firstControl) {
          firstControl.focus();
        }
      });
    } else if (wasOpen && shouldRestoreFocus !== false) {
      const focusTarget = returnFocus && returnFocus.isConnected
        ? returnFocus
        : toggle;

      focusTarget.focus();
    }
  }

  toggle.addEventListener("click", function () {
    setOpen(!menu.classList.contains("is-open"));
  });

  closeButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      setOpen(false);
    });
  });

  panelButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      const panelName = button.dataset.siteMenuPanelTarget;

      setPanel(panelName);
      focusPanel(panelName);
    });
  });

  backdrop.addEventListener("click", function () {
    setOpen(false);
  });

  menu.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      setOpen(false, false);
    });
  });

  document.addEventListener("keydown", function (event) {
    if (!menu.classList.contains("is-open")) {
      return;
    }

    if (event.key === "Escape") {
      setOpen(false);
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const focusableElements = getFocusableElements(menu);

    if (!focusableElements.length) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    const focusIsInside = menu.contains(document.activeElement);

    if (
      event.shiftKey &&
      (!focusIsInside || document.activeElement === firstElement)
    ) {
      event.preventDefault();
      lastElement.focus();
    } else if (
      !event.shiftKey &&
      (!focusIsInside || document.activeElement === lastElement)
    ) {
      event.preventDefault();
      firstElement.focus();
    }
  });

  function closeOnDesktop(event) {
    if (!event.matches) {
      setOpen(false, menu.contains(document.activeElement));
    }
  }

  if (mobileQuery.addEventListener) {
    mobileQuery.addEventListener("change", closeOnDesktop);
  } else {
    mobileQuery.addListener(closeOnDesktop);
  }
})();
