(function () {
  const CATEGORY_GRIDS = {
    wedding: "weddings-grid",
    birthday: "events-grid",
    mascot: "mascot-extra",
    studio: "studio-extra"
  };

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
    link.addEventListener("click", function () { setMenu(false); });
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

  function isStoragePath(value) {
    return typeof value === "string" && /^[a-z]+\/[0-9a-f-]{36}\.[a-z0-9]+$/.test(value);
  }

  function isLocalAsset(value) {
    return typeof value === "string" && /^(images|videos)\//.test(value);
  }

  function configured() {
    const config = window.GWAN_CONFIG || {};
    if (!config.supabaseUrl || !config.supabaseAnonKey || String(config.supabaseAnonKey).length < 20) return false;
    try {
      const url = new URL(config.supabaseUrl);
      if (url.protocol === "https:") return true;
      const local = location.hostname === "127.0.0.1" || location.hostname === "localhost";
      return local && url.protocol === "http:";
    } catch (error) {
      return false;
    }
  }

  function client() {
    if (!configured() || !window.supabase || !window.supabase.createClient) return null;
    return window.supabase.createClient(window.GWAN_CONFIG.supabaseUrl, window.GWAN_CONFIG.supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  }

  function photoButton(row, src) {
    const button = document.createElement("button");
    button.className = "photo";
    button.type = "button";
    button.dataset.full = src;
    const img = document.createElement("img");
    img.src = src;
    img.alt = row.title || "GWAN GRAPHER PRO photograph";
    img.loading = "lazy";
    img.decoding = "async";
    button.appendChild(img);
    if (row.description) button.dataset.description = row.description;
    return button;
  }

  function videoCard(row, src) {
    const card = document.createElement("div");
    card.className = "video-card";
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "none";
    const source = document.createElement("source");
    source.src = src;
    source.type = String(row.storage_path || "").endsWith(".webm") ? "video/webm" : "video/mp4";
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
      const photoSrc = resolveAsset(profile.profileImage, urls);
      if (photo && photoSrc) {
        photo.src = photoSrc;
        photo.alt = (profile.name || "Profile") + " picture";
      }
      const previews = card.querySelector(".profile-previews");
      if (previews && Array.isArray(profile.previews)) {
        const sources = profile.previews.map(function (item) {
          return resolveAsset(item, urls);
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

  function resolveAsset(value, urls) {
    if (isLocalAsset(value)) return value;
    if (isStoragePath(value) && urls && urls[value]) return urls[value];
    return "";
  }

  async function signedMap(supabase, paths) {
    const unique = paths.filter(function (path, position) {
      return isStoragePath(path) && paths.indexOf(path) === position;
    });
    const map = {};
    if (!unique.length) return map;
    const { data, error } = await supabase.storage.from("gwan-media").createSignedUrls(unique, 60 * 60 * 6);
    if (error || !data) throw error || new Error("Signed addresses were not returned.");
    data.forEach(function (item) {
      if (item && item.path && item.signedUrl && !item.error) map[item.path] = item.signedUrl;
    });
    return map;
  }

  async function loadManaged() {
    const supabase = client();
    if (!supabase) return;
    const content = await supabase.from("site_content").select("data").eq("id", "managed").maybeSingle();
    if (content.error) throw content.error;
    const media = await supabase.from("media").select("id,kind,category,title,description,storage_path,sort_order").eq("published", true).order("sort_order", { ascending: true }).order("created_at", { ascending: false });
    if (media.error) throw media.error;
    const rows = (media.data || []).filter(function (row) {
      return row.category !== "social";
    });
    const data = content.data ? content.data.data : null;
    const wanted = [];
    rows.forEach(function (row) { wanted.push(row.storage_path); });
    if (data && Array.isArray(data.social)) {
      data.social.forEach(function (profile) {
        if (profile.profileImage) wanted.push(profile.profileImage);
        if (Array.isArray(profile.previews)) profile.previews.forEach(function (item) { wanted.push(item); });
      });
    }
    const urls = await signedMap(supabase, wanted);
    rows.forEach(function (row) {
      const src = urls[row.storage_path];
      if (!src || row.category === "social") return;
      if (row.kind === "video") {
        if (row.category === "wedding" || row.category === "films") {
          const films = document.getElementById("video-cards");
          if (films) films.appendChild(videoCard(row, src));
        } else {
          const extra = document.getElementById(CATEGORY_GRIDS[row.category] || "");
          if (extra) {
            extra.classList.add("has-items");
            extra.appendChild(videoCard(row, src));
          }
        }
        return;
      }
      const grid = document.getElementById(CATEGORY_GRIDS[row.category] || (row.category === "films" ? "weddings-grid" : ""));
      if (!grid) return;
      grid.classList.add("has-items");
      grid.appendChild(photoButton(row, src));
    });
    const events = document.getElementById("events-grid");
    const eventsEmpty = document.getElementById("events-empty");
    if (events && eventsEmpty) eventsEmpty.hidden = events.classList.contains("has-items");
    if (data) {
      applyServices(data.services);
      applyContact(data.contact);
      applySocial(data.social, urls);
    }
  }

  loadManaged().catch(function (error) {
    console.warn("Published studio content could not be loaded. The built-in page is still showing.", error && error.message ? error.message : error);
  });
})();
