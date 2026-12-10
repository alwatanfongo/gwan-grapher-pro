(function () {
  const CATEGORY_GRIDS = {
    birthday: "events-grid",
    mascot: "mascot-extra",
    studio: "studio-extra"
  };
  const WEDDING_GRIDS = {
    moments: "moments-grid",
    portrait: "portraits-grid",
    ceremony: "ceremony-grid"
  };

  function showWedding(name) {
    const sub = WEDDING_GRIDS[name] ? name : "moments";
    document.querySelectorAll(".subcat").forEach(function (tab) {
      const on = tab.dataset.sub === sub;
      tab.classList.toggle("on", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll(".subpanel").forEach(function (panel) {
      panel.hidden = panel.dataset.sub !== sub;
    });
  }

  function weddingFromHash(hash) {
    if (hash === "#portraits") return "portrait";
    if (hash === "#ceremony") return "ceremony";
    if (hash === "#weddings") return "moments";
    return "";
  }

  document.querySelectorAll(".subcat").forEach(function (tab) {
    tab.addEventListener("click", function () {
      showWedding(tab.dataset.sub);
      const hash = tab.dataset.sub === "portrait" ? "#portraits" : tab.dataset.sub === "ceremony" ? "#ceremony" : "#weddings";
      if (location.hash !== hash) history.replaceState(null, "", hash);
    });
  });
  window.addEventListener("hashchange", function () {
    const sub = weddingFromHash(location.hash);
    if (sub) showWedding(sub);
  });
  const opening = weddingFromHash(location.hash);
  if (opening) showWedding(opening);

  document.getElementById("year").textContent = String(new Date().getFullYear());

  const nav = document.getElementById("site-nav");
  const menuBtn = document.querySelector(".menu-toggle");
  const menuLabel = menuBtn.querySelector(".menu-label");

  function setMenu(open) {
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuLabel.textContent = open ? "Close" : "Menu";
  }

  menuBtn.addEventListener("click", function () {
    setMenu(!nav.classList.contains("open"));
  });
  nav.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      setMenu(false);
      const sub = weddingFromHash(link.getAttribute("href"));
      if (sub) showWedding(sub);
    });
  });

  const links = Array.prototype.slice.call(nav.querySelectorAll("a"));
  const sections = links.map(function (link) {
    return document.querySelector(link.getAttribute("href"));
  }).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const id = "#" + entry.target.id;
        links.forEach(function (link) {
          link.classList.toggle("active", link.getAttribute("href") === id);
        });
      });
    }, { rootMargin: "-45% 0px -45% 0px", threshold: 0.01 });
    sections.forEach(function (section) { spy.observe(section); });
  }

  const box = document.getElementById("lightbox");
  const big = box.querySelector("img");
  const caption = document.getElementById("lb-caption");
  const counter = document.getElementById("lb-count");
  let group = [];
  let index = 0;
  let lastFocus = null;

  function show(next) {
    if (!group.length) return;
    index = (next + group.length) % group.length;
    const item = group[index];
    const thumb = item.querySelector("img");
    big.src = item.dataset.full || (thumb ? thumb.src : "");
    big.alt = thumb ? thumb.alt : "Expanded photograph";
    caption.textContent = big.alt;
    counter.textContent = (index + 1) + " / " + group.length;
  }

  function openAt(button) {
    const grid = button.closest(".grid");
    group = Array.prototype.slice.call(grid.querySelectorAll(".photo"));
    index = group.indexOf(button);
    lastFocus = button;
    show(index);
    box.classList.add("open");
    box.setAttribute("aria-hidden", "false");
    document.body.classList.add("lb-open");
    box.querySelector(".close").focus();
  }

  function closeBox() {
    box.classList.remove("open");
    box.setAttribute("aria-hidden", "true");
    document.body.classList.remove("lb-open");
    big.removeAttribute("src");
    if (lastFocus) lastFocus.focus();
  }

  document.body.addEventListener("click", function (event) {
    const button = event.target.closest(".photo");
    if (!button) return;
    openAt(button);
  });
  box.querySelector(".close").addEventListener("click", closeBox);
  box.querySelector(".prev").addEventListener("click", function () { show(index - 1); });
  box.querySelector(".next").addEventListener("click", function () { show(index + 1); });
  box.addEventListener("click", function (event) { if (event.target === box) closeBox(); });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (box.classList.contains("open")) closeBox();
      else if (nav.classList.contains("open")) setMenu(false);
    }
    if (!box.classList.contains("open")) return;
    if (event.key === "ArrowRight") show(index + 1);
    if (event.key === "ArrowLeft") show(index - 1);
    if (event.key === "Tab") {
      const focusable = Array.prototype.slice.call(box.querySelectorAll("button"));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  let touchX = null;
  box.addEventListener("touchstart", function (event) {
    touchX = event.changedTouches[0].clientX;
  }, { passive: true });
  box.addEventListener("touchend", function (event) {
    if (touchX == null) return;
    const dx = event.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(dx < 0 ? index + 1 : index - 1);
    touchX = null;
  }, { passive: true });

  document.body.addEventListener("play", function (event) {
    if (!event.target || event.target.tagName !== "VIDEO") return;
    document.querySelectorAll("video").forEach(function (video) {
      if (video !== event.target) video.pause();
    });
  }, true);

  const form = document.getElementById("enquire");
  const formStatus = document.getElementById("form-status");
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    if (!name) {
      formStatus.textContent = "Please add your name.";
      return;
    }
    const lines = [
      "Hello GWAN GRAPHER PRO,",
      "I would like to enquire about: " + data.get("service"),
      "Name: " + name
    ];
    const date = String(data.get("date") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const message = String(data.get("message") || "").trim();
    if (date) lines.push("Event date: " + date);
    if (phone) lines.push("Phone: " + phone);
    if (message) lines.push("Message: " + message);
    const url = "https://wa.me/" + whatsappDigits() + "?text=" + encodeURIComponent(lines.join("\n"));
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    link.click();
    formStatus.textContent = "WhatsApp should open with your message. If it does not, use the WhatsApp button below.";
  });

  function whatsappDigits() {
    const node = document.querySelector("[data-whatsapp]");
    const raw = node ? node.getAttribute("data-whatsapp") : "255676664589";
    const digits = String(raw).replace(/\D/g, "");
    return digits || "255676664589";
  }

  function safeHttps(value) {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:") return "";
      return url.toString();
    } catch (error) {
      return "";
    }
  }

  function photoButton(row) {
    const button = document.createElement("button");
    button.className = "photo";
    button.type = "button";
    button.dataset.full = row.url;
    const img = document.createElement("img");
    img.src = row.url;
    img.alt = row.title || "GWAN GRAPHER PRO photograph";
    img.loading = "lazy";
    img.decoding = "async";
    button.appendChild(img);
    return button;
  }

  function videoCard(row) {
    const card = document.createElement("div");
    card.className = "video-card";
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "none";
    const source = document.createElement("source");
    source.src = row.url;
    source.type = String(row.url || "").indexOf(".webm") !== -1 ? "video/webm" : "video/mp4";
    video.appendChild(source);
    const title = document.createElement("strong");
    title.textContent = row.title || "Wedding film";
    const copy = document.createElement("p");
    copy.textContent = row.description || "";
    card.appendChild(video);
    card.appendChild(title);
    card.appendChild(copy);
    return card;
  }

  function setText(id, value) {
    if (typeof value !== "string" || !value.trim()) return;
    const node = document.getElementById(id);
    if (node) node.textContent = value.trim();
  }

  function setTags(id, tags) {
    if (!Array.isArray(tags) || !tags.length) return;
    const node = document.getElementById(id);
    if (!node) return;
    const clean = tags.map(function (tag) { return String(tag).trim(); }).filter(Boolean).slice(0, 16);
    if (!clean.length) return;
    node.replaceChildren();
    clean.forEach(function (tag) {
      const span = document.createElement("span");
      span.textContent = tag;
      node.appendChild(span);
    });
  }

  function applyServices(services) {
    if (!services || typeof services !== "object") return;
    setText("intro-text", services.intro);
    setText("mascot-body", services.mascotBody);
    setText("studio-body", services.studioBody);
    setText("studio-kicker", services.studioKicker);
    setTags("mascot-tags", services.mascotTags);
    setTags("studio-tags", services.studioTags);
  }

  function applyContact(contact) {
    if (!contact || typeof contact !== "object") return;
    const tel = String(contact.phoneTel || "").replace(/[^\d+]/g, "");
    const display = String(contact.phoneDisplay || "").trim();
    const email = String(contact.email || "").trim();
    const whatsapp = String(contact.whatsapp || "").replace(/\D/g, "");
    if (display && tel) {
      document.querySelectorAll('a[href^="tel:"]').forEach(function (link) {
        link.href = "tel:" + tel;
        if (link.closest(".contact-details")) link.textContent = display;
      });
    }
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      document.querySelectorAll('a[href^="mailto:"]').forEach(function (link) {
        link.href = "mailto:" + email;
        if (link.closest(".contact-details")) link.textContent = email;
      });
    }
    if (whatsapp) {
      document.documentElement.setAttribute("data-whatsapp", whatsapp);
      document.querySelectorAll('a[href*="wa.me/"]').forEach(function (link) {
        const current = new URL(link.href);
        const next = new URL("https://wa.me/" + whatsapp);
        const text = current.searchParams.get("text");
        if (text) next.searchParams.set("text", text);
        link.href = next.toString();
      });
    }
  }

  function applySocial(profiles, urls) {
    if (!Array.isArray(profiles)) return;
    profiles.forEach(function (profile) {
      if (!profile || !profile.id) return;
      const card = document.querySelector('[data-profile="' + profile.id + '"]');
      if (!card) return;
      const name = card.querySelector("h3");
      const username = card.querySelector(".username");
      const copy = card.querySelector(".profile-copy");
      const photo = card.querySelector(".profile-photo");
      const visit = card.querySelector(".visit");
      if (name && profile.name) name.textContent = String(profile.name).slice(0, 80);
      if (username) {
        const handle = String(profile.username || "").trim();
        username.hidden = !handle;
        username.textContent = handle;
      }
      if (copy && profile.description) copy.textContent = String(profile.description).slice(0, 400);
      const href = safeHttps(profile.url);
      if (visit && href) visit.href = href;
      const photoSrc = resolveAsset(profile.profileImage);
      if (photo && photoSrc) {
        photo.src = photoSrc;
        photo.alt = (profile.name || "Profile") + " picture";
      }
      const previews = card.querySelector(".profile-previews");
      if (previews && Array.isArray(profile.previews)) {
        const sources = profile.previews.map(function (item) {
          return resolveAsset(item);
        }).filter(Boolean).slice(0, 3);
        if (sources.length) {
          previews.replaceChildren();
          sources.forEach(function (src, position) {
            const img = document.createElement("img");
            img.src = src;
            img.alt = (profile.name || "Profile") + " preview " + (position + 1);
            img.loading = "lazy";
            img.decoding = "async";
            previews.appendChild(img);
          });
        }
      }
    });
  }

  function resolveAsset(value) {
    if (typeof value !== "string") return "";
    if (/^(images|videos)\//.test(value)) return value;
    if (/^\/uploads\/[a-z]+\/[0-9a-f-]{36}\.[a-z0-9]+$/.test(value)) return value;
    return "";
  }

  async function loadManaged() {
    const response = await fetch("/api/content", { headers: { Accept: "application/json" } });
    if (!response.ok) return;
    const data = await response.json();
    if (!data || !data.configured) return;
    (data.media || []).forEach(function (row) {
      if (!row.url || row.category === "social") return;
      if (row.kind === "video") {
        if (row.category === "wedding" || row.category === "films") {
          const films = document.getElementById("video-cards");
          if (films) films.appendChild(videoCard(row));
        } else {
          const extra = document.getElementById(CATEGORY_GRIDS[row.category] || "");
          if (extra) {
            extra.classList.add("has-items");
            extra.appendChild(videoCard(row));
          }
        }
        return;
      }
      let gridId = CATEGORY_GRIDS[row.category] || (row.category === "films" ? "" : "");
      if (row.category === "wedding") gridId = WEDDING_GRIDS[row.subcategory] || WEDDING_GRIDS.moments;
      const grid = document.getElementById(gridId || "");
      if (!grid) return;
      grid.classList.add("has-items");
      grid.appendChild(photoButton(row));
    });
    const events = document.getElementById("events-grid");
    const eventsEmpty = document.getElementById("events-empty");
    if (events && eventsEmpty) eventsEmpty.hidden = events.classList.contains("has-items");
    applyServices(data.services);
    applyContact(data.contact);
    applySocial(data.social);
  }

  loadManaged().catch(function (error) {
    console.warn("Published studio content could not be loaded. The built-in page is still showing.", error && error.message ? error.message : error);
  });
})();
