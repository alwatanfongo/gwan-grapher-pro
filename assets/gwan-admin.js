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
  const MAX_BYTES = 50 * 1024 * 1024;
  const MIME = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "video/mp4": "mp4",
    "video/webm": "webm"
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

  const state = { rows: [], urls: {}, confirmDelete: "", page: null, profiles: null };

  function $(id) { return document.getElementById(id); }
  function status(id, text, kind) {
    const node = $(id);
    node.textContent = text || "";
    node.className = "status " + (kind || "");
  }
  function categoryLabel(value) {
    const found = CATEGORIES.filter(function (item) { return item[0] === value; })[0];
    return found ? found[1] : value;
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
  function storageError(xhr) {
    try {
      const body = JSON.parse(xhr.responseText);
      return body.message || body.error || body.msg || ("Upload failed (" + xhr.status + ").");
    } catch (error) {
      return xhr.responseText ? xhr.responseText.slice(0, 240) : ("Upload failed (" + xhr.status + ").");
    }
  }
  function fileError(file) {
    if (!file) return "Choose a photo or video first.";
    if (!MIME[file.type]) return "Use a JPG, PNG, WEBP, GIF, MP4 or WEBM file. Nothing was uploaded.";
    if (file.size > MAX_BYTES) return "This file is over 50 MB. Compress it and try again. Nothing was uploaded.";
    return "";
  }
  function isStoragePath(value) {
    return typeof value === "string" && /^[a-z]+\/[0-9a-f-]{36}\.[a-z0-9]+$/.test(value);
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

  async function signedUrls(client, paths) {
    const unique = paths.filter(function (path, index) {
      return isStoragePath(path) && paths.indexOf(path) === index;
    });
    if (!unique.length) return {};
    const { data, error } = await client.storage.from("gwan-media").createSignedUrls(unique, 60 * 60);
    if (error) throw error;
    const map = {};
    (data || []).forEach(function (item) {
      if (item && item.path && item.signedUrl && !item.error) map[item.path] = item.signedUrl;
    });
    return map;
  }

  function previewSrc(path) {
    if (!path) return "";
    if (/^(images|videos)\//.test(path)) return path;
    return state.urls[path] || "";
  }

  function xhrUpload(token, path, file, onProgress) {
    const base = String(window.GWAN_CONFIG.supabaseUrl).replace(/\/$/, "");
    const url = base + "/storage/v1/object/gwan-media/" + path.split("/").map(encodeURIComponent).join("/");
    return new Promise(function (resolve, reject) {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);
      xhr.setRequestHeader("Authorization", "Bearer " + token);
      xhr.setRequestHeader("apikey", window.GWAN_CONFIG.supabaseAnonKey);
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
      xhr.setRequestHeader("x-upsert", "false");
      xhr.upload.onprogress = function (event) {
        if (event.lengthComputable && onProgress) onProgress(Math.round(event.loaded / event.total * 100));
      };
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else reject(new Error(storageError(xhr)));
      };
      xhr.onerror = function () {
        reject(new Error("The upload failed because the network connection dropped. Nothing on the website was changed."));
      };
      xhr.send(file);
    });
  }

  async function storeFile(client, file, category, title, onProgress) {
    const problem = fileError(file);
    if (problem) throw new Error(problem);
    const session = (await client.auth.getSession()).data.session;
    if (!session) throw new Error("Your login has expired. Sign in again. Nothing was uploaded.");
    const path = category + "/" + crypto.randomUUID() + "." + MIME[file.type];
    await xhrUpload(session.access_token, path, file, onProgress);
    const row = {
      kind: file.type.indexOf("video/") === 0 ? "video" : "photo",
      category: category,
      title: title,
      description: "",
      storage_path: path,
      published: category === "social",
      sort_order: 0
    };
    const inserted = await client.from("media").insert(row).select().single();
    if (inserted.error) {
      await client.storage.from("gwan-media").remove([path]);
      throw new Error(inserted.error.message || "The catalogue could not be saved, so the uploaded file was removed.");
    }
    return inserted.data;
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
      const img = document.createElement(row.kind === "video" ? "video" : "img");
      const src = state.urls[row.storage_path];
      if (src) {
        if (row.kind === "video") {
          img.controls = true;
          img.playsInline = true;
          img.preload = "metadata";
          img.src = src;
        } else img.src = src;
      }
      img.alt = row.title;
      const body = document.createElement("div");
      const heading = document.createElement("h3");
      heading.textContent = row.title;
      const meta = document.createElement("p");
      meta.className = "meta";
      meta.textContent = categoryLabel(row.category) + " · " + (row.published ? "Published" : "Unpublished") + " · " + (row.kind === "video" ? "Video" : "Photo");
      const copy = document.createElement("p");
      copy.textContent = row.description || "No description yet.";
      body.appendChild(heading);
      body.appendChild(meta);
      body.appendChild(copy);
      const form = document.createElement("form");
      form.className = "edit-form";
      form.innerHTML = '<label>Title<input name="title" required maxlength="140"></label><label>Description<textarea name="description" maxlength="800" rows="3"></textarea></label><label>Category<select name="category"></select></label><label>Order<input name="sort_order" type="number" step="1"></label>';
      form.querySelector('[name="title"]').value = row.title;
      form.querySelector('[name="description"]').value = row.description || "";
      form.querySelector('[name="sort_order"]').value = String(row.sort_order || 0);
      const select = form.querySelector('[name="category"]');
      fillSelect(select, true);
      select.value = row.category;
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
      card.appendChild(img);
      card.appendChild(body);
      card.appendChild(form);
      list.appendChild(card);
    });
  }

  async function refresh(client) {
    const result = await client.from("media").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false });
    if (result.error) throw result.error;
    state.rows = result.data || [];
    state.urls = await signedUrls(client, state.rows.map(function (row) { return row.storage_path; }));
    const content = await client.from("site_content").select("data").eq("id", "managed").maybeSingle();
    if (content.error) throw content.error;
    const data = content.data && content.data.data ? content.data.data : null;
    state.page = data || JSON.parse(JSON.stringify(DEFAULT_PAGE));
    state.profiles = data && Array.isArray(data.social) ? data.social : JSON.parse(JSON.stringify(PROFILES));
    if (data && data.social) {
      const paths = [];
      data.social.forEach(function (profile) {
        if (profile.profileImage) paths.push(profile.profileImage);
        (profile.previews || []).forEach(function (item) { paths.push(item); });
      });
      const extra = await signedUrls(client, paths);
      Object.keys(extra).forEach(function (key) { state.urls[key] = extra[key]; });
    }
    fillPageForm();
    fillProfileForm();
    renderRows();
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

  function fillProfileForm() {
    const wrap = $("profile-forms");
    wrap.replaceChildren();
    (state.profiles || PROFILES).forEach(function (profile, index) {
      const card = document.createElement("article");
      card.className = "panel";
      card.dataset.index = String(index);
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
      description.textContent = "Description";
      const area = document.createElement("textarea");
      area.name = "description";
      area.maxLength = 400;
      area.rows = 3;
      area.value = profile.description || "";
      description.appendChild(area);
      const profileFile = document.createElement("label");
      profileFile.textContent = "Replace profile picture";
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
      previewFile.textContent = "Replace preview photos";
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

  async function saveDetails(form, id) {
    const client = window.__gwanClient;
    const title = form.querySelector('[name="title"]').value.trim();
    if (!title) {
      status("media-status", "A title is required. Nothing was changed.", "bad");
      return;
    }
    const update = await client.from("media").update({
      title: title,
      description: form.querySelector('[name="description"]').value.trim(),
      category: form.querySelector('[name="category"]').value,
      sort_order: Number(form.querySelector('[name="sort_order"]').value || 0)
    }).eq("id", id);
    if (update.error) {
      status("media-status", update.error.message, "bad");
      return;
    }
    status("media-status", "Details saved.", "ok");
    await refresh(client);
  }

  async function togglePublished(row) {
    const client = window.__gwanClient;
    const update = await client.from("media").update({ published: !row.published }).eq("id", row.id);
    if (update.error) {
      status("media-status", update.error.message, "bad");
      return;
    }
    status("media-status", row.published ? "Unpublished. It no longer appears on the public site." : "Published. It appears when the public page is opened again.", "ok");
    await refresh(client);
  }

  async function destroy(row) {
    if (state.confirmDelete !== row.id) {
      state.confirmDelete = row.id;
      renderRows();
      status("media-status", "Click Confirm delete to remove this file permanently.", "bad");
      return;
    }
    state.confirmDelete = "";
    const client = window.__gwanClient;
    const removed = await client.from("media").delete().eq("id", row.id);
    if (removed.error) {
      status("media-status", removed.error.message, "bad");
      return;
    }
    const storage = await client.storage.from("gwan-media").remove([row.storage_path]);
    if (storage.error) {
      status("media-status", "Removed from the catalogue, but storage returned: " + storage.error.message, "bad");
    } else {
      status("media-status", "Deleted.", "ok");
    }
    await refresh(client);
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

  async function enter(client, session) {
    const owner = await client.from("admins").select("id,email").eq("id", session.user.id).maybeSingle();
    if (owner.error) {
      status("login-status", "The owner list could not be read. If this is a new project, run supabase/schema.sql. " + owner.error.message, "bad");
      return;
    }
    if (!owner.data) {
      await client.auth.signOut();
      showLogin();
      status("login-status", "This account is not the website owner. No public registration is available.", "bad");
      return;
    }
    window.__gwanClient = client;
    showApp(owner.data.email);
    try {
      await refresh(client);
    } catch (error) {
      status("media-status", error.message || "The catalogue could not be loaded.", "bad");
    }
  }

  function bindUpload(client) {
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
      if (!title) {
        status("upload-status", "Add a title before uploading.", "bad");
        return;
      }
      const button = $("upload-button");
      button.disabled = true;
      $("progress").hidden = false;
      $("progress-bar").style.width = "0%";
      $("progress").setAttribute("aria-valuenow", "0");
      try {
        const row = await storeFile(client, file, $("upload-category").value, title, function (percent) {
          $("progress-bar").style.width = percent + "%";
          $("progress").setAttribute("aria-valuenow", String(percent));
        });
        const description = $("upload-description").value.trim();
        if (description) {
          const described = await client.from("media").update({ description: description }).eq("id", row.id);
          if (described.error) throw described.error;
        }
        status("upload-status", "Uploaded as an unpublished draft. Publish it when you want it on the website.", "ok");
        $("upload-form").reset();
        fillSelect($("upload-category"), false);
        preview.replaceChildren();
        await refresh(client);
      } catch (error) {
        status("upload-status", error.message || "Upload failed.", "bad");
      } finally {
        button.disabled = false;
        $("progress").hidden = true;
      }
    });
  }

  function bindPage(client) {
    $("page-form").addEventListener("submit", async function (event) {
      event.preventDefault();
      const contact = {
        phoneDisplay: $("phone-display").value.trim(),
        phoneTel: $("phone-tel").value.trim(),
        email: $("email").value.trim(),
        whatsapp: $("whatsapp").value.replace(/\D/g, "")
      };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) {
        status("page-status", "Enter a valid email address. Nothing was saved.", "bad");
        return;
      }
      if (!contact.whatsapp || !contact.phoneDisplay || !contact.phoneTel) {
        status("page-status", "Phone and WhatsApp are required. Nothing was saved.", "bad");
        return;
      }
      const services = {
        intro: $("intro").value.trim(),
        mascotBody: $("mascot-body").value.trim(),
        studioBody: $("studio-body").value.trim(),
        studioKicker: $("studio-kicker").value.trim(),
        mascotTags: $("mascot-tags").value.split(",").map(function (item) { return item.trim(); }).filter(Boolean),
        studioTags: $("studio-tags").value.split(",").map(function (item) { return item.trim(); }).filter(Boolean)
      };
      const social = collectProfilesFromForm(state.profiles || PROFILES);
      const saved = await client.from("site_content").upsert({ id: "managed", data: { contact: contact, services: services, social: social } });
      if (saved.error) {
        status("page-status", saved.error.message, "bad");
        return;
      }
      status("page-status", "Saved. Reload the public website to see the text and contact details.", "ok");
      await refresh(client);
    });
  }

  function collectProfilesFromForm(current) {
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

  function bindProfiles(client) {
    $("profile-save").addEventListener("click", async function () {
      const button = $("profile-save");
      button.disabled = true;
      status("profile-status", "Saving profile cards…", "");
      try {
        const cards = Array.prototype.slice.call($("profile-forms").children);
        const next = collectProfilesFromForm(state.profiles || PROFILES);
        for (let index = 0; index < cards.length; index += 1) {
          const profileFile = cards[index].querySelector('[name="profileFile"]').files[0];
          if (profileFile) {
            const stored = await storeFile(client, profileFile, "social", next[index].name + " profile", function () {});
            next[index].profileImage = stored.storage_path;
          }
          const previewFiles = Array.prototype.slice.call(cards[index].querySelector('[name="previewFiles"]').files || []).slice(0, 3);
          if (previewFiles.length) {
            const paths = [];
            for (let fileIndex = 0; fileIndex < previewFiles.length; fileIndex += 1) {
              const stored = await storeFile(client, previewFiles[fileIndex], "social", next[index].name + " preview " + (fileIndex + 1), function () {});
              paths.push(stored.storage_path);
            }
            next[index].previews = paths;
          }
          try {
            const check = new URL(next[index].url);
            if (check.protocol !== "https:") throw new Error("bad");
          } catch (error) {
            throw new Error("Each profile link must start with https://. Nothing was published.");
          }
        }
        const page = state.page || DEFAULT_PAGE;
        const saved = await client.from("site_content").upsert({
          id: "managed",
          data: { contact: page.contact, services: page.services, social: next }
        });
        if (saved.error) throw saved.error;
        status("profile-status", "Profile cards saved. Reload the public website to see them.", "ok");
        await refresh(client);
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

  async function boot(existing) {
    fillSelect($("upload-category"), false);
    fillSelect($("filter"), true);
    const all = document.createElement("option");
    all.value = "all";
    all.textContent = "All categories";
    $("filter").prepend(all);
    $("filter").value = "all";
    $("filter").addEventListener("change", renderRows);
    if (!configured() || !window.supabase || !window.supabase.createClient) {
      $("setup").hidden = false;
      $("login-panel").hidden = true;
      $("app").hidden = true;
      return;
    }
    const client = existing || window.supabase.createClient(window.GWAN_CONFIG.supabaseUrl, window.GWAN_CONFIG.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
    });
    $("setup").hidden = true;
    $("login-form").addEventListener("submit", async function (event) {
      event.preventDefault();
      status("login-status", "Checking the owner account…", "");
      const result = await client.auth.signInWithPassword({
        email: $("login-email").value.trim(),
        password: $("login-password").value
      });
      if (result.error || !result.data.session) {
        status("login-status", result.error ? result.error.message : "Email or password was not accepted.", "bad");
        return;
      }
      $("login-password").value = "";
      await enter(client, result.data.session);
    });
    $("logout").addEventListener("click", async function () {
      await client.auth.signOut();
      showLogin();
      status("login-status", "Signed out.", "ok");
    });
    bindTabs();
    bindUpload(client);
    bindPage(client);
    bindProfiles(client);
    const session = await client.auth.getSession();
    if (session.data.session) await enter(client, session.data.session);
    else showLogin();
  }

  document.addEventListener("DOMContentLoaded", function () { boot(); });
})();
