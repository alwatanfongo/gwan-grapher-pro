(function () {
  const CATEGORIES = [
    ["wedding", "Wedding gallery"],
    ["birthday", "Birthday & events"],
    ["films", "Wedding videos"],
    ["mascot", "Mascot hire"],
    ["studio", "Studio equipment"],
    ["social", "Profile image"]
  ];
  const PUBLIC_CATEGORIES = CATEGORIES.filter(function (item) { return item[0] !== "social"; });
  const SUBCATEGORIES = [
    ["moments", "Wedding Moments"],
    ["portrait", "Bridal Portrait"],
    ["ceremony", "Wedding Ceremony"]
  ];
  const MAX_BYTES = 50 * 1024 * 1024;
  const MIME = {
    "image/jpeg": true,
    "image/png": true,
    "image/webp": true,
    "image/gif": true,
    "video/mp4": true,
    "video/webm": true
  };
  const PROFILES = [
    {
      id: "instagram-photo",
      name: "GWAN GRAPHER PRO",
      username: "@gwan_grapher_pro",
      url: "https://www.instagram.com/gwan_grapher_pro?lqvp=MXkwcmp6ZnJ4OXhvcg==",
      description: "Wedding photography, portraits and films from Dar es Salaam.",
      profileImage: "images/wedding-moment-01.webp",
      previews: ["images/wedding-moment-02.webp", "images/bride-portrait-01.webp", "images/ceremony-01.jpg"]
    },
    {
      id: "facebook",
      name: "GWAN GRAPHER PRO",
      username: "",
      url: "https://www.facebook.com/share/1FowTEMAM1/?mibextid=wwXIfr",
      description: "Photographs and stories from weddings, portraits and celebrations.",
      profileImage: "images/couple-portrait-02.webp",
      previews: ["images/couple-portrait-01.webp", "images/wedding-moment-04.webp", "images/bride-portrait-02.webp"]
    },
    {
      id: "instagram-mascot",
      name: "GWAN FUN MASCOT",
      username: "@gwan_mascots",
      url: "https://www.instagram.com/gwan_mascots?hvrq=MWU1enhtc3F5YWswMw==",
      description: "Mascot hire for birthdays, weddings, schools and events in Dar es Salaam.",
      profileImage: "images/gwan-fun-mascot-logo.webp",
      previews: ["images/gwan-fun-mascot-promo.webp", "images/gwan-studio-rental-promo.jpg"]
    }
  ];
  const DEFAULT_PAGE = {
    contact: {
      phoneDisplay: "0676 664 589",
      phoneTel: "+255676664589",
      email: "oberty677@gmail.com",
      whatsapp: "255676664589"
    },
    services: {
      intro: "From the quiet details to the biggest celebrations, we preserve the real moments and beautiful memories that make every wedding unique.",
      mascotBody: "We provide mascot rental services to make celebrations more exciting, memorable and fun for children and guests across Dar es Salaam.",
      studioBody: "Tunatoa huduma ya kukodisha vifaa vya kisasa kwa ajili ya wedding coverage, live display, video production na matukio mbalimbali.",
      studioKicker: "FANYA TUKIO LAKO LIONEKANE KAMA SHOW YA TV",
      mascotTags: ["Birthday Parties", "Weddings", "School Parties", "Graduations", "Gift Giving", "Corporate Events"],
      studioTags: ["Camera NX / Sony NX100", "Gimbal", "Microphones", "TV 55 inches", "TV 65 inches", "Camera Stand & Tripod", "Studio / Event Lights", "Drones", "Audio Mixer"]
    }
  };
  const state = { rows: [], confirmDelete: "", page: null, profiles: null };

  function $(id) { return document.getElementById(id); }
  function status(id, text, kind) {
    const node = $(id);
    node.textContent = text || "";
    node.className = "status " + (kind || "");
  }
  function subcategoryLabel(value) {
    const found = SUBCATEGORIES.filter(function (item) { return item[0] === value; })[0];
    return found ? found[1] : "";
  }
  function syncSubcategory(categoryValue) {
    const wedding = categoryValue === "wedding";
    $("subcategory-label").hidden = !wedding;
    $("upload-subcategory").required = wedding;
  }
  function categoryLabel(value) {
    const found = CATEGORIES.filter(function (item) { return item[0] === value; })[0];
    return found ? found[1] : value;
  }
  function csrf() {
    const match = document.cookie.match(/(?:^|; )gwan_csrf=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : "";
  }
  function fileError(file) {
    if (!file) return "Choose a photo or video first.";
    if (file.type && !MIME[file.type]) return "Use a JPG, PNG, WEBP, GIF, MP4 or WEBM file. Nothing was uploaded.";
    if (file.size > MAX_BYTES) return "This file is over 50 MB. Compress it and try again. Nothing was uploaded.";
    return "";
  }
  function previewSrc(value) {
    if (!value) return "";
    if (/^(images|videos)\//.test(value) || /^\/uploads\//.test(value)) return value;
    return "";
  }
  async function api(path, options) {
    const opts = options || {};
    const method = opts.method || "GET";
    const headers = { Accept: "application/json" };
    if (method !== "GET") headers["X-CSRF-Token"] = csrf();
    let body = opts.body;
    if (body && !(body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    const response = await fetch(path, { method: method, headers: headers, body: body, credentials: "same-origin" });
    const data = await response.json().catch(function () { return {}; });
    if (!response.ok) throw new Error(data.error || "The request failed.");
    return data;
  }
  function uploadFile(file, fields, onProgress) {
    const problem = fileError(file);
    if (problem) return Promise.reject(new Error(problem));
    return new Promise(function (resolve, reject) {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/media");
      xhr.withCredentials = true;
      xhr.setRequestHeader("Accept", "application/json");
      xhr.setRequestHeader("X-CSRF-Token", csrf());
      xhr.upload.onprogress = function (event) {
        if (event.lengthComputable && onProgress) onProgress(Math.round(event.loaded / event.total * 100));
      };
      xhr.onload = function () {
        let data = {};
        try { data = JSON.parse(xhr.responseText || "{}"); } catch (error) { data = {}; }
        if (xhr.status >= 200 && xhr.status < 300) resolve(data.media);
        else reject(new Error(data.error || "Upload failed."));
      };
      xhr.onerror = function () {
        reject(new Error("The upload failed because the network connection dropped. Nothing on the website was changed."));
      };
      const body = new FormData();
      body.append("file", file);
      body.append("title", fields.title);
      body.append("description", fields.description || "");
      body.append("category", fields.category);
      if (fields.category === "wedding") body.append("subcategory", fields.subcategory || "");
      xhr.send(body);
    });
  }
  function fillSelect(select, includeSocial) {
    const items = includeSocial ? CATEGORIES : PUBLIC_CATEGORIES;
    select.replaceChildren();
    items.forEach(function (item) {
      const option = document.createElement("option");
      option.value = item[0];
      option.textContent = item[1];
      select.appendChild(option);
    });
  }
  function renderRows() {
    const list = $("media-list");
    const filter = $("filter").value;
    const rows = state.rows.filter(function (row) { return filter === "all" || row.category === filter; });
    list.replaceChildren();
    if (!rows.length) {
      const empty = document.createElement("p");
      empty.className = "hint";
      empty.textContent = "No files in this category yet.";
      list.appendChild(empty);
      return;
    }
    rows.forEach(function (row) {
      const card = document.createElement("article");
      card.className = "media-card";
      const media = document.createElement(row.kind === "video" ? "video" : "img");
      if (row.kind === "video") {
        media.controls = true;
        media.playsInline = true;
        media.preload = "metadata";
        media.src = row.url;
      } else {
        media.src = row.url;
        media.alt = row.title;
      }
      const body = document.createElement("div");
      const heading = document.createElement("h3");
      heading.textContent = row.title;
      const meta = document.createElement("p");
      meta.className = "meta";
      meta.textContent = categoryLabel(row.category) + (row.category === "wedding" && subcategoryLabel(row.subcategory) ? " · " + subcategoryLabel(row.subcategory) : "") + " · " + (row.published ? "Published" : "Unpublished") + " · " + (row.kind === "video" ? "Video" : "Photo");
      const copy = document.createElement("p");
      copy.textContent = row.description || "No description yet.";
      body.appendChild(heading);
      body.appendChild(meta);
      body.appendChild(copy);
      const form = document.createElement("form");
      form.className = "edit-form";
      form.innerHTML = '<label>Title<input name="title" required maxlength="140"></label><label>Description<textarea name="description" maxlength="800" rows="3"></textarea></label><label>Category<select name="category"></select></label><label class="sub-field">Wedding subcategory<select name="subcategory"><option value="">Choose one</option><option value="moments">Wedding Moments</option><option value="portrait">Bridal Portrait</option><option value="ceremony">Wedding Ceremony</option></select></label><label>Order<input name="sort_order" type="number" step="1"></label>';
      form.querySelector('[name="title"]').value = row.title;
      form.querySelector('[name="description"]').value = row.description || "";
      form.querySelector('[name="sort_order"]').value = String(row.sortOrder || 0);
      const select = form.querySelector('[name="category"]');
      fillSelect(select, true);
      select.value = row.category;
      const subField = form.querySelector(".sub-field");
      const subSelect = form.querySelector('[name="subcategory"]');
      subSelect.value = row.subcategory || "";
      function showSub() {
        const wedding = select.value === "wedding";
        subField.hidden = !wedding;
        subSelect.required = wedding;
      }
      showSub();
      select.addEventListener("change", showSub);
      const actions = document.createElement("div");
      actions.className = "row-actions";
      const save = document.createElement("button");
      save.type = "submit";
      save.className = "btn";
      save.textContent = "Save details";
      const publish = document.createElement("button");
      publish.type = "button";
      publish.className = "btn";
      publish.textContent = row.published ? "Unpublish" : "Publish";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn btn-line";
      remove.textContent = state.confirmDelete === row.id ? "Confirm delete" : "Delete";
      actions.appendChild(save);
      actions.appendChild(publish);
      actions.appendChild(remove);
      form.appendChild(actions);
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        saveDetails(form, row.id);
      });
      publish.addEventListener("click", function () { togglePublished(row); });
      remove.addEventListener("click", function () { destroy(row); });
      card.appendChild(media);
      card.appendChild(body);
      card.appendChild(form);
      list.appendChild(card);
    });
  }
  function fillPageForm() {
    const page = state.page || DEFAULT_PAGE;
    $("phone-display").value = page.contact.phoneDisplay || "";
    $("phone-tel").value = page.contact.phoneTel || "";
    $("email").value = page.contact.email || "";
    $("whatsapp").value = page.contact.whatsapp || "";
    $("intro").value = page.services.intro || "";
    $("mascot-body").value = page.services.mascotBody || "";
    $("studio-body").value = page.services.studioBody || "";
    $("studio-kicker").value = page.services.studioKicker || "";
    $("mascot-tags").value = (page.services.mascotTags || []).join(", ");
    $("studio-tags").value = (page.services.studioTags || []).join(", ");
  }
  function field(label, type, value, name) {
    const wrap = document.createElement("label");
    wrap.appendChild(document.createTextNode(label));
    const input = document.createElement("input");
    input.type = type;
    input.name = name;
    input.value = value;
    input.maxLength = type === "url" ? 300 : 80;
    wrap.appendChild(input);
    return wrap;
  }
  function fillProfileForm() {
    const wrap = $("profile-forms");
    wrap.replaceChildren();
    (state.profiles || PROFILES).forEach(function (profile) {
      const card = document.createElement("article");
      card.className = "panel";
      const title = document.createElement("h3");
      title.textContent = profile.name || "Profile";
      const photo = document.createElement("img");
      photo.className = "avatar";
      photo.alt = "";
      const src = previewSrc(profile.profileImage);
      if (src) photo.src = src;
      const name = field("Business name", "text", profile.name || "", "name");
      const username = field("Username", "text", profile.username || "", "username");
      const url = field("Profile link", "url", profile.url || "", "url");
      const description = document.createElement("label");
      description.appendChild(document.createTextNode("Description"));
      const area = document.createElement("textarea");
      area.name = "description";
      area.maxLength = 400;
      area.rows = 3;
      area.value = profile.description || "";
      description.appendChild(area);
      const profileFile = document.createElement("label");
      profileFile.appendChild(document.createTextNode("Replace profile picture"));
      const profileInput = document.createElement("input");
      profileInput.type = "file";
      profileInput.name = "profileFile";
      profileInput.accept = "image/jpeg,image/png,image/webp,image/gif";
      profileFile.appendChild(profileInput);
      const previewLabel = document.createElement("p");
      previewLabel.className = "hint";
      previewLabel.textContent = "Preview photos (" + ((profile.previews || []).length) + " saved). Choose up to 3 images to replace them.";
      const previews = document.createElement("div");
      previews.className = "thumbs";
      (profile.previews || []).forEach(function (item) {
        const thumb = document.createElement("img");
        const thumbSrc = previewSrc(item);
        if (thumbSrc) thumb.src = thumbSrc;
        thumb.alt = "";
        previews.appendChild(thumb);
      });
      const previewFile = document.createElement("label");
      previewFile.appendChild(document.createTextNode("Replace preview photos"));
      const previewInput = document.createElement("input");
      previewInput.type = "file";
      previewInput.name = "previewFiles";
      previewInput.accept = "image/jpeg,image/png,image/webp,image/gif";
      previewInput.multiple = true;
      previewFile.appendChild(previewInput);
      card.appendChild(title);
      card.appendChild(photo);
      card.appendChild(name);
      card.appendChild(username);
      card.appendChild(url);
      card.appendChild(description);
      card.appendChild(profileFile);
      card.appendChild(previewLabel);
      card.appendChild(previews);
      card.appendChild(previewFile);
      wrap.appendChild(card);
      profileInput.addEventListener("change", function () {
        const file = profileInput.files && profileInput.files[0];
        const problem = file ? fileError(file) : "";
        if (problem) {
          status("profile-status", problem, "bad");
          profileInput.value = "";
          return;
        }
        if (file) photo.src = URL.createObjectURL(file);
      });
    });
  }
  async function refresh() {
    const media = await api("/api/media");
    state.rows = media.media || [];
    const site = await api("/api/site");
    const data = site.site;
    state.page = data || JSON.parse(JSON.stringify(DEFAULT_PAGE));
    state.profiles = data && Array.isArray(data.social) && data.social.length ? data.social : JSON.parse(JSON.stringify(PROFILES));
    if (data && data.contact) state.page.contact = data.contact;
    if (data && data.services) state.page.services = data.services;
    fillPageForm();
    fillProfileForm();
    renderRows();
  }
  async function saveDetails(form, id) {
    const title = form.querySelector('[name="title"]').value.trim();
    const category = form.querySelector('[name="category"]').value;
    const subcategory = form.querySelector('[name="subcategory"]').value;
    if (!title) {
      status("media-status", "A title is required. Nothing was changed.", "bad");
      return;
    }
    if (category === "wedding" && !subcategory) {
      status("media-status", "Choose Wedding Moments, Bridal Portrait or Wedding Ceremony. Nothing was changed.", "bad");
      return;
    }
    try {
      await api("/api/media/" + id, {
        method: "PATCH",
        body: {
          title: title,
          description: form.querySelector('[name="description"]').value.trim(),
          category: category,
          subcategory: category === "wedding" ? subcategory : null,
          sortOrder: Number(form.querySelector('[name="sort_order"]').value || 0)
        }
      });
      status("media-status", "Details saved.", "ok");
      await refresh();
    } catch (error) {
      status("media-status", error.message, "bad");
    }
  }
  async function togglePublished(row) {
    try {
      await api("/api/media/" + row.id, { method: "PATCH", body: { published: !row.published } });
      status("media-status", row.published ? "Unpublished. It no longer appears on the public site." : "Published. It appears when the public page is opened again.", "ok");
      await refresh();
    } catch (error) {
      status("media-status", error.message, "bad");
    }
  }
  async function destroy(row) {
    if (state.confirmDelete !== row.id) {
      state.confirmDelete = row.id;
      renderRows();
      status("media-status", "Click Confirm delete to remove this file permanently.", "bad");
      return;
    }
    state.confirmDelete = "";
    try {
      await api("/api/media/" + row.id, { method: "DELETE" });
      status("media-status", "Deleted.", "ok");
      await refresh();
    } catch (error) {
      status("media-status", error.message, "bad");
    }
  }
  function pagePayload() {
    return {
      contact: {
        phoneDisplay: $("phone-display").value.trim(),
        phoneTel: $("phone-tel").value.trim(),
        email: $("email").value.trim(),
        whatsapp: $("whatsapp").value.replace(/\D/g, "")
      },
      services: {
        intro: $("intro").value.trim(),
        mascotBody: $("mascot-body").value.trim(),
        studioBody: $("studio-body").value.trim(),
        studioKicker: $("studio-kicker").value.trim(),
        mascotTags: $("mascot-tags").value.split(",").map(function (item) { return item.trim(); }).filter(Boolean),
        studioTags: $("studio-tags").value.split(",").map(function (item) { return item.trim(); }).filter(Boolean)
      }
    };
  }
  function collectProfiles(current) {
    return Array.prototype.slice.call($("profile-forms").children).map(function (card, index) {
      const base = current[index] || PROFILES[index];
      return {
        id: base.id,
        name: card.querySelector('[name="name"]').value.trim() || base.name,
        username: card.querySelector('[name="username"]').value.trim(),
        url: card.querySelector('[name="url"]').value.trim() || base.url,
        description: card.querySelector('[name="description"]').value.trim(),
        profileImage: base.profileImage,
        previews: (base.previews || []).slice(0, 3)
      };
    });
  }
  function showApp(email) {
    $("setup").hidden = true;
    $("login-panel").hidden = true;
    $("app").hidden = false;
    $("logout").hidden = false;
    $("who").textContent = email;
  }
  function showLogin() {
    $("setup").hidden = true;
    $("login-panel").hidden = false;
    $("app").hidden = true;
    $("logout").hidden = true;
  }
  function showSetup() {
    $("setup").hidden = false;
    $("login-panel").hidden = true;
    $("app").hidden = true;
    $("logout").hidden = true;
  }
  function bindUpload() {
    const input = $("file");
    const preview = $("local-preview");
    input.addEventListener("change", function () {
      const file = input.files && input.files[0];
      preview.replaceChildren();
      const problem = file ? fileError(file) : "";
      if (problem) {
        status("upload-status", problem, "bad");
        input.value = "";
        return;
      }
      status("upload-status", "", "");
      if (!file) return;
      if (file.type.indexOf("video/") === 0) {
        const video = document.createElement("video");
        video.controls = true;
        video.playsInline = true;
        video.src = URL.createObjectURL(file);
        preview.appendChild(video);
      } else {
        const img = document.createElement("img");
        img.alt = "Upload preview";
        img.src = URL.createObjectURL(file);
        preview.appendChild(img);
      }
    });
    $("upload-form").addEventListener("submit", async function (event) {
      event.preventDefault();
      const file = input.files && input.files[0];
      const problem = fileError(file);
      if (problem) {
        status("upload-status", problem, "bad");
        return;
      }
      const title = $("upload-title").value.trim();
      const category = $("upload-category").value;
      const subcategory = $("upload-subcategory").value;
      if (!title) {
        status("upload-status", "Add a title before uploading.", "bad");
        return;
      }
      if (category === "wedding" && !subcategory) {
        status("upload-status", "Choose Wedding Moments, Bridal Portrait or Wedding Ceremony. Nothing was uploaded.", "bad");
        return;
      }
      const button = $("upload-button");
      button.disabled = true;
      $("progress").hidden = false;
      $("progress-bar").style.width = "0%";
      $("progress").setAttribute("aria-valuenow", "0");
      try {
        await uploadFile(file, {
          title: title,
          description: $("upload-description").value.trim(),
          category: category,
          subcategory: subcategory
        }, function (percent) {
          $("progress-bar").style.width = percent + "%";
          $("progress").setAttribute("aria-valuenow", String(percent));
        });
        status("upload-status", "Uploaded as an unpublished draft. Publish it when you want it on the website.", "ok");
        $("upload-form").reset();
        fillSelect($("upload-category"), false);
        syncSubcategory($("upload-category").value);
        preview.replaceChildren();
        await refresh();
      } catch (error) {
        status("upload-status", error.message, "bad");
      } finally {
        button.disabled = false;
        $("progress").hidden = true;
      }
    });
  }
  function bindPage() {
    $("page-form").addEventListener("submit", async function (event) {
      event.preventDefault();
      const payload = pagePayload();
      payload.social = $("profile-forms").children.length ? collectProfiles(state.profiles || PROFILES) : (state.profiles || PROFILES);
      try {
        await api("/api/site", { method: "PUT", body: payload });
        status("page-status", "Saved. Reload the public website to see the text and contact details.", "ok");
        await refresh();
      } catch (error) {
        status("page-status", error.message, "bad");
      }
    });
  }
  function bindProfiles() {
    $("profile-save").addEventListener("click", async function () {
      const button = $("profile-save");
      button.disabled = true;
      status("profile-status", "Saving profile cards…", "");
      try {
        const cards = Array.prototype.slice.call($("profile-forms").children);
        const next = collectProfiles(state.profiles || PROFILES);
        for (let index = 0; index < cards.length; index += 1) {
          const profileFile = cards[index].querySelector('[name="profileFile"]').files[0];
          if (profileFile) {
            const stored = await uploadFile(profileFile, { title: next[index].name + " profile", category: "social" }, function () {});
            next[index].profileImage = stored.url;
          }
          const previewFiles = Array.prototype.slice.call(cards[index].querySelector('[name="previewFiles"]').files || []).slice(0, 3);
          if (previewFiles.length) {
            const paths = [];
            for (let fileIndex = 0; fileIndex < previewFiles.length; fileIndex += 1) {
              const stored = await uploadFile(previewFiles[fileIndex], { title: next[index].name + " preview " + (fileIndex + 1), category: "social" }, function () {});
              paths.push(stored.url);
            }
            next[index].previews = paths;
          }
        }
        const page = state.page || DEFAULT_PAGE;
        await api("/api/site", {
          method: "PUT",
          body: { contact: page.contact, services: page.services, social: next }
        });
        status("profile-status", "Profile cards saved. Reload the public website to see them.", "ok");
        await refresh();
      } catch (error) {
        status("profile-status", error.message || "The profile cards were not saved.", "bad");
      } finally {
        button.disabled = false;
      }
    });
  }
  function bindTabs() {
    document.querySelectorAll(".tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        document.querySelectorAll(".tab").forEach(function (item) {
          const on = item === tab;
          item.classList.toggle("on", on);
          item.setAttribute("aria-selected", on ? "true" : "false");
        });
        document.querySelectorAll(".pane").forEach(function (pane) {
          pane.hidden = pane.id !== "pane-" + tab.dataset.pane;
        });
      });
    });
  }
  async function boot() {
    fillSelect($("upload-category"), false);
    syncSubcategory($("upload-category").value);
    $("upload-category").addEventListener("change", function () {
      syncSubcategory($("upload-category").value);
    });
    fillSelect($("filter"), true);
    const all = document.createElement("option");
    all.value = "all";
    all.textContent = "All categories";
    $("filter").prepend(all);
    $("filter").value = "all";
    $("filter").addEventListener("change", renderRows);
    let session = null;
    try {
      session = await api("/api/session");
    } catch (error) {
      showSetup();
      return;
    }
    if (!session.configured) {
      showSetup();
      return;
    }
    bindTabs();
    bindUpload();
    bindPage();
    bindProfiles();
    $("login-form").addEventListener("submit", async function (event) {
      event.preventDefault();
      status("login-status", "Checking the owner account…", "");
      try {
        const result = await api("/api/login", {
          method: "POST",
          body: { email: $("login-email").value.trim(), password: $("login-password").value }
        });
        $("login-password").value = "";
        showApp(result.email);
        await refresh();
      } catch (error) {
        status("login-status", error.message, "bad");
      }
    });
    $("logout").addEventListener("click", async function () {
      try { await api("/api/logout", { method: "POST", body: {} }); } catch (error) { /* still leave the desk */ }
      showLogin();
      status("login-status", "Signed out.", "ok");
    });
    if (session.email) {
      showApp(session.email);
      try { await refresh(); } catch (error) { status("media-status", error.message, "bad"); }
    } else showLogin();
  }
  document.addEventListener("DOMContentLoaded", function () { boot(); });
})();
