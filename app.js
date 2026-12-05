// ============================================================================
// KX VAULT — MAIN APPLICATION CONTROLLER (LUXURY MOTION-SITES EDITION)
// ============================================================================
window.KXApp = (function () {
  let state = {
    view: "all",
    selectedAlbumId: null,
    search: "",
    sort: "newest",
    billingCycle: "monthly",
    smartHD: true,
    files: [],
    albums: [],
    lightboxItem: null
  };

  // 100% Reliable Offline-Safe Rich SVG Art Thumbnails for Demo Mode
  function makeDemoThumb(title, subtitle, c1, c2) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="640" height="420" fill="url(#g)"/>
      <circle cx="520" cy="95" r="130" fill="rgba(255,255,255,0.10)"/>
      <circle cx="110" cy="360" r="160" fill="rgba(255,255,255,0.07)"/>
      <rect x="38" y="295" width="564" height="86" rx="18" fill="rgba(5,8,20,0.58)"/>
      <text x="64" y="335" fill="#ffffff" font-family="sans-serif" font-size="24" font-weight="700">${title}</text>
      <text x="64" y="364" fill="#cbd5e1" font-family="sans-serif" font-size="16">${subtitle}</text>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  const DEMO_FILES = [
    {
      id: "demo-1",
      title: "Physics_Optics_Lab_Experiment.jpg",
      file_type: "photo",
      size_bytes: 1850000,
      storage_provider: "cloudinary",
      file_url: makeDemoThumb("Optics & Laser Lab", "Class 12 Practical • Smart HD WebP", "#1d4ed8", "#0f172a"),
      thumb_url: makeDemoThumb("Optics & Laser Lab", "Class 12 Practical • Smart HD WebP", "#1d4ed8", "#0f172a"),
      album_id: "alb-1",
      is_favorite: true,
      is_trashed: false,
      created_at: new Date().toISOString()
    },
    {
      id: "demo-2",
      title: "Annual_Day_Stage_Memory.jpg",
      file_type: "photo",
      size_bytes: 2140000,
      storage_provider: "cloudinary",
      file_url: makeDemoThumb("Annual Day Stage", "School Event Memory • Saved in Cloud", "#7c3aed", "#0f172a"),
      thumb_url: makeDemoThumb("Annual Day Stage", "School Event Memory • Saved in Cloud", "#7c3aed", "#0f172a"),
      album_id: "alb-2",
      is_favorite: false,
      is_trashed: false,
      created_at: new Date(Date.now() - 86400000).toISOString()
    },
    {
      id: "demo-3",
      title: "Electromagnetic_Induction_Demo.mp4",
      file_type: "video",
      size_bytes: 18400000,
      storage_provider: "cloudinary",
      file_url: "",
      thumb_url: makeDemoThumb("EMI Practical Video", "1080p HD Stream • 02:14", "#0f766e", "#090d16"),
      album_id: "alb-1",
      is_favorite: true,
      is_trashed: false,
      created_at: new Date(Date.now() - 120000000).toISOString()
    },
    {
      id: "demo-4",
      title: "Class12_Electrostatics_Master_Notes.pdf",
      file_type: "document",
      size_bytes: 4250000,
      storage_provider: "supabase",
      file_url: "#",
      thumb_url: "",
      album_id: "alb-1",
      is_favorite: true,
      is_trashed: false,
      created_at: new Date(Date.now() - 172800000).toISOString()
    }
  ];

  const DEMO_ALBUMS = [
    { id: "alb-1", name: "Class 12 Physics" },
    { id: "alb-2", name: "Personal Memories" }
  ];

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return b + " B";
    if (b < 1048576) return (b / 1024).toFixed(1) + " KB";
    if (b < 1073741824) return (b / 1048576).toFixed(2) + " MB";
    return (b / 1073741824).toFixed(2) + " GB";
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  function toast(msg, type = "info") {
    const host = document.getElementById("toast-host");
    if (!host) return;
    const el = document.createElement("div");
    const styles = {
      success: "bg-emerald-500/15 text-emerald-200 border-emerald-500/40",
      error: "bg-rose-500/15 text-rose-200 border-rose-500/40",
      info: "bg-slate-900/90 text-slate-100 border-slate-700/80"
    };
    el.className = `px-4 py-3 rounded-2xl border shadow-2xl backdrop-blur-2xl text-xs font-semibold flex items-center gap-2.5 transition-all duration-300 ${styles[type] || styles.info}`;
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      setTimeout(() => el.remove(), 280);
    }, 3600);
  }

  function showAppShell(user) {
    if (window.KXFX) window.KXFX.stop();
    document.getElementById("auth-gate")?.classList.add("hidden");
    document.getElementById("app-shell")?.classList.remove("hidden");
    const emailEl = document.getElementById("user-email-badge");
    if (emailEl) emailEl.textContent = user?.email || "";
    const demoBanner = document.getElementById("demo-mode-pill");
    if (demoBanner) demoBanner.classList.toggle("hidden", !window.KXAuth.isDemo());
    refreshIcons();
  }

  function showAuthGate() {
    document.getElementById("app-shell")?.classList.add("hidden");
    document.getElementById("auth-gate")?.classList.remove("hidden");
    if (window.KXFX) window.KXFX.start();
    refreshIcons();
  }

  async function loadData() {
    if (window.KXAuth.isDemo()) {
      state.files = [...DEMO_FILES];
      state.albums = [...DEMO_ALBUMS];
      render();
      return;
    }
    const sb = window.KXAuth.getClient();
    const [filesRes, albumsRes] = await Promise.all([
      sb.from("vault_files").select("*").order("created_at", { ascending: false }),
      sb.from("vault_albums").select("*").order("created_at", { ascending: true })
    ]);
    if (filesRes.error) throw filesRes.error;
    if (albumsRes.error) throw albumsRes.error;
    state.files = filesRes.data || [];
    state.albums = albumsRes.data || [];
    render();
  }

  function getFilteredFiles() {
    const q = state.search.trim().toLowerCase();
    let list = state.files.filter((f) => {
      if (state.view === "trash") return !!f.is_trashed;
      if (f.is_trashed) return false;
      if (state.view === "favorites") return !!f.is_favorite;
      if (state.view === "photo" || state.view === "video" || state.view === "document") {
        if (f.file_type !== state.view) return false;
      }
      if (state.view === "albums" && state.selectedAlbumId) {
        if (f.album_id !== state.selectedAlbumId) return false;
      }
      if (q && !(f.title || "").toLowerCase().includes(q)) return false;
      return true;
    });

    if (state.sort === "largest") {
      list.sort((a, b) => (b.size_bytes || 0) - (a.size_bytes || 0));
    } else if (state.sort === "name") {
      list.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    } else {
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    return list;
  }

  function updateStatsAndMeter() {
    const active = state.files.filter((f) => !f.is_trashed);
    const usedBytes = state.files.reduce((acc, f) => acc + (Number(f.size_bytes) || 0), 0);
    const quotaBytes = (window.KX_CONFIG.DEFAULT_QUOTA_GB || 25) * 1073741824;
    const pct = Math.min(100, Math.max(2, (usedBytes / quotaBytes) * 100));

    const textEl = document.getElementById("storage-meter-text");
    const barEl = document.getElementById("storage-meter-bar");
    if (textEl) textEl.textContent = `${formatBytes(usedBytes)} / ${window.KX_CONFIG.DEFAULT_QUOTA_GB} GB`;
    if (barEl) barEl.style.width = `${pct.toFixed(1)}%`;

    const sTotal = document.getElementById("stat-total");
    const sMedia = document.getElementById("stat-media");
    const sDocs = document.getElementById("stat-docs");
    const sSaved = document.getElementById("stat-saved");
    if (sTotal) sTotal.textContent = String(active.length);
    if (sMedia) sMedia.textContent = String(active.filter((f) => f.file_type === "photo" || f.file_type === "video").length);
    if (sDocs) sDocs.textContent = String(active.filter((f) => f.file_type === "document").length);
    if (sSaved) sSaved.textContent = formatBytes(usedBytes * 2.2);
  }

  function renderPlans() {
    const grid = document.getElementById("plans-grid");
    if (!grid) return;
    const isYearly = state.billingCycle === "yearly";
    const mBtn = document.getElementById("bill-monthly-btn");
    const yBtn = document.getElementById("bill-yearly-btn");
    if (mBtn && yBtn) {
      mBtn.className = `px-4 py-1.5 rounded-lg transition ${!isYearly ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30" : "text-slate-400 hover:text-white"}`;
      yBtn.className = `px-4 py-1.5 rounded-lg transition ${isYearly ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30" : "text-slate-400 hover:text-white"}`;
    }

    grid.innerHTML = (window.KX_CONFIG.PLANS || [])
      .map((p) => {
        const price = isYearly ? p.yearly : p.monthly;
        const unit = price === 0 ? "Forever" : isYearly ? "/ year" : "/ month";
        const isBest = p.id === "pro";
        return `
          <div class="relative rounded-3xl p-6 border ${isBest ? "border-indigo-500/80 bg-gradient-to-b from-indigo-500/15 to-slate-900/90 shadow-2xl shadow-indigo-600/15" : "border-white/10 bg-slate-900/60"} backdrop-blur-xl flex flex-col justify-between transition hover:-translate-y-1">
            <div>
              <div class="flex items-center justify-between mb-4">
                <span class="text-base font-bold text-white">${esc(p.name)}</span>
                <span class="text-[10px] tracking-wider font-extrabold px-2.5 py-1 rounded-full ${isBest ? "bg-indigo-500 text-white" : "bg-white/10 text-slate-300"}">${esc(p.badge)}</span>
              </div>
              <div class="text-3xl font-extrabold text-white tracking-tight mb-1">${price === 0 ? "₹0" : "₹" + price} <span class="text-xs font-medium text-slate-400">${unit}</span></div>
              <div class="text-xs font-semibold text-indigo-300 mb-5">${p.gb} GB Encrypted Cloud</div>
              <ul class="space-y-2.5 text-xs text-slate-300 mb-6">
                ${p.features.map((ft) => `<li class="flex items-start gap-2"><i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"></i><span>${esc(ft)}</span></li>`).join("")}
              </ul>
            </div>
            <button onclick="KXApp.requestUpgrade('${esc(p.id)}')" class="w-full py-2.5 rounded-xl font-bold text-xs transition ${price === 0 ? "bg-white/5 text-slate-400 border border-white/10 cursor-default" : "bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white shadow-lg shadow-indigo-600/25"}">
              ${price === 0 ? "Current Active Plan" : "Upgrade to " + esc(p.name)}
            </button>
          </div>
        `;
      })
      .join("");
    refreshIcons();
  }

  function renderAlbumsBar() {
    const bar = document.getElementById("albums-bar");
    if (!bar) return;
    if (state.view !== "albums") {
      bar.classList.add("hidden");
      return;
    }
    bar.classList.remove("hidden");
    bar.innerHTML =
      `<button onclick="KXApp.selectAlbum(null)" class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${!state.selectedAlbumId ? "bg-indigo-600 text-white border-indigo-400" : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"}">All Albums</button>` +
      state.albums
        .map(
          (a) =>
            `<button onclick="KXApp.selectAlbum('${esc(a.id)}')" class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${state.selectedAlbumId === a.id ? "bg-indigo-600 text-white border-indigo-400" : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"}">${esc(a.name)}</button>`
        )
        .join("") +
      `<button onclick="KXApp.createAlbum()" class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition inline-flex items-center gap-1.5"><i data-lucide="folder-plus" class="w-3.5 h-3.5"></i> New Album</button>`;
  }

  function render() {
    updateStatsAndMeter();

    document.querySelectorAll("[data-nav]").forEach((btn) => {
      const active = btn.getAttribute("data-nav") === state.view;
      btn.classList.toggle("bg-indigo-500/20", active);
      btn.classList.toggle("text-white", active);
      btn.classList.toggle("border-indigo-500/40", active);
      btn.classList.toggle("text-slate-400", !active);
      btn.classList.toggle("border-transparent", !active);
    });

    const plansSec = document.getElementById("plans-section");
    const gallerySec = document.getElementById("gallery-section");
    const statsStrip = document.getElementById("bento-stats");
    if (state.view === "plans") {
      plansSec?.classList.remove("hidden");
      gallerySec?.classList.add("hidden");
      statsStrip?.classList.add("hidden");
      renderPlans();
      return;
    }
    plansSec?.classList.add("hidden");
    gallerySec?.classList.remove("hidden");
    statsStrip?.classList.remove("hidden");
    renderAlbumsBar();

    const titles = {
      all: "All Private Files",
      photo: "Photos Gallery",
      video: "HD Videos",
      document: "Private Documents",
      favorites: "Favorites",
      albums: "Private Albums",
      trash: "Recently Deleted"
    };
    const head = document.getElementById("view-title");
    if (head) head.textContent = titles[state.view] || "All Private Files";

    const grid = document.getElementById("media-grid");
    if (!grid) return;
    const items = getFilteredFiles();

    if (!items.length) {
      grid.innerHTML = `
        <div class="col-span-full py-16 text-center border border-dashed border-white/15 rounded-3xl bg-white/[0.02]">
          <div class="w-14 h-14 mx-auto mb-3 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
            <i data-lucide="cloud-upload" class="w-7 h-7"></i>
          </div>
          <p class="text-base font-bold text-white mb-1">Your vault section is empty</p>
          <p class="text-xs text-slate-400">Drag &amp; drop files anywhere or click "+ Upload Files" to save securely in the cloud.</p>
        </div>`;
      refreshIcons();
      return;
    }

    grid.innerHTML = items
      .map((item) => {
        const preview =
          item.file_type === "photo"
            ? `<img src="${esc(item.thumb_url || item.file_url)}" loading="lazy" alt="${esc(item.title)}" class="w-full h-44 object-cover group-hover:scale-105 transition duration-500"/>`
            : item.file_type === "video"
            ? `<div class="w-full h-44 bg-slate-950 flex items-center justify-center relative">
                 ${item.thumb_url ? `<img src="${esc(item.thumb_url)}" loading="lazy" class="w-full h-full object-cover opacity-80 group-hover:scale-105 transition duration-500"/>` : ""}
                 <div class="absolute inset-0 flex items-center justify-center"><span class="w-12 h-12 rounded-full bg-white/90 text-slate-950 flex items-center justify-center shadow-2xl"><i data-lucide="play" class="w-5 h-5 fill-slate-950 ml-0.5"></i></span></div>
               </div>`
            : `<div class="w-full h-44 bg-gradient-to-br from-indigo-950/90 via-slate-900 to-slate-950 flex flex-col items-center justify-center gap-2.5">
                 <div class="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300"><i data-lucide="file-text" class="w-6 h-6"></i></div>
                 <span class="px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-[10px] font-bold tracking-wider">PRIVATE PDF</span>
               </div>`;

        const actions =
          state.view === "trash"
            ? `<button onclick="event.stopPropagation(); KXApp.restoreItem('${esc(item.id)}')" class="flex-1 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-semibold">Restore</button>
               <button onclick="event.stopPropagation(); KXApp.permanentDelete('${esc(item.id)}')" class="flex-1 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold">Delete</button>`
            : `${item.file_type === "photo" ? `<button onclick="event.stopPropagation(); KXApp.openEditor('${esc(item.id)}')" class="flex-1 py-1.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 text-xs font-semibold inline-flex items-center justify-center gap-1"><i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i> Edit</button>` : ""}
               <button onclick="event.stopPropagation(); KXApp.shareItem('${esc(item.id)}')" class="flex-1 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1"><i data-lucide="share-2" class="w-3.5 h-3.5"></i> Share</button>
               <button onclick="event.stopPropagation(); KXApp.moveToTrash('${esc(item.id)}')" title="Move to Trash" class="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`;

        return `
          <div onclick="KXApp.openLightbox('${esc(item.id)}')" class="group cursor-pointer rounded-2xl overflow-hidden border border-white/10 bg-slate-900/65 hover:border-indigo-400/50 hover:shadow-2xl hover:shadow-indigo-600/10 transition-all duration-300 flex flex-col">
            <div class="relative overflow-hidden bg-slate-950">
              ${preview}
              <span class="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-slate-950/75 backdrop-blur-md text-[10px] font-bold text-emerald-400 border border-emerald-500/30 inline-flex items-center gap-1"><i data-lucide="cloud-check" class="w-3 h-3"></i> Saved</span>
              ${state.view !== "trash" ? `<button onclick="event.stopPropagation(); KXApp.toggleFav('${esc(item.id)}')" class="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/10 flex items-center justify-center transition hover:scale-110 ${item.is_favorite ? "text-rose-400" : "text-slate-300"}"><i data-lucide="heart" class="w-3.5 h-3.5 ${item.is_favorite ? "fill-rose-400" : ""}"></i></button>` : ""}
            </div>
            <div class="p-3.5 flex-1 flex flex-col justify-between gap-3">
              <div>
                <p class="text-xs font-bold text-white truncate" title="${esc(item.title)}">${esc(item.title)}</p>
                <p class="text-[11px] text-slate-400 mt-0.5">${formatBytes(item.size_bytes)} • ${new Date(item.created_at).toLocaleDateString()}</p>
              </div>
              <div class="flex items-center gap-1.5">${actions}</div>
            </div>
          </div>`;
      })
      .join("");
    refreshIcons();
  }

  async function handleFileSelect(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const progWrap = document.getElementById("upload-progress-wrap");
    const progBar = document.getElementById("upload-progress-bar");
    const progLabel = document.getElementById("upload-progress-label");
    progWrap?.classList.remove("hidden");

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (progLabel) progLabel.textContent = `Uploading (${i + 1}/${files.length}): ${f.name}`;
      if (progBar) progBar.style.width = "12%";

      try {
        if (window.KXAuth.isDemo()) {
          if (progBar) progBar.style.width = "100%";
          const ft = window.KXStorage.detectFileType(f);
          const url = URL.createObjectURL(f);
          state.files.unshift({
            id: "demo-" + Date.now() + i,
            title: f.name,
            file_type: ft,
            size_bytes: f.size,
            storage_provider: "cloudinary",
            file_url: url,
            thumb_url: ft === "photo" ? url : "",
            album_id: state.selectedAlbumId,
            is_favorite: false,
            is_trashed: false,
            created_at: new Date().toISOString()
          });
        } else {
          const saved = await window.KXStorage.uploadFile(f, {
            smartHD: state.smartHD,
            albumId: state.selectedAlbumId,
            onProgress: (p) => { if (progBar) progBar.style.width = p + "%"; }
          });
          state.files.unshift(saved);
        }
        toast(`Saved in Cloud ✓ (${f.name}) — Safe to delete from phone!`, "success");
      } catch (err) {
        toast("Upload failed: " + (err.message || err), "error");
      }
    }

    setTimeout(() => progWrap?.classList.add("hidden"), 600);
    render();
  }

  async function openLightbox(id) {
    const item = state.files.find((f) => f.id === id);
    if (!item) return;
    state.lightboxItem = item;
    const modal = document.getElementById("lightbox-modal");
    const stage = document.getElementById("lightbox-stage");
    const title = document.getElementById("lightbox-title");
    if (!modal || !stage) return;

    title.textContent = item.title;
    stage.innerHTML = `<div class="text-slate-400 text-sm">Decrypting secure media...</div>`;
    modal.classList.remove("hidden");

    try {
      const url = await window.KXStorage.getFreshFileUrl(item);
      if (item.file_type === "photo") {
        stage.innerHTML = `<img src="${esc(url)}" class="max-h-[76vh] max-w-full rounded-2xl shadow-2xl object-contain"/>`;
      } else if (item.file_type === "video") {
        stage.innerHTML = url
          ? `<video src="${esc(url)}" controls autoplay playsinline class="max-h-[76vh] max-w-full rounded-2xl shadow-2xl"></video>`
          : `<div class="text-center p-8 bg-slate-900/90 rounded-3xl border border-white/10 max-w-md"><p class="text-white font-bold mb-2">${esc(item.title)}</p><p class="text-xs text-slate-400">Upload a real MP4/MOV video to stream in full HD right here.</p></div>`;
      } else {
        stage.innerHTML = `
          <div class="text-center p-8 bg-slate-900/90 rounded-3xl border border-white/10 max-w-md">
            <div class="w-14 h-14 mx-auto mb-4 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300"><i data-lucide="file-text" class="w-7 h-7"></i></div>
            <p class="text-white font-bold mb-1">${esc(item.title)}</p>
            <p class="text-xs text-slate-400 mb-5">${formatBytes(item.size_bytes)} • Private Encrypted Document</p>
            <a href="${esc(url)}" target="_blank" rel="noopener" class="inline-block px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs">Open / Download Document</a>
          </div>`;
        refreshIcons();
      }
    } catch (err) {
      stage.innerHTML = `<p class="text-rose-400 text-sm">${esc(err.message)}</p>`;
    }
  }

  function closeLightbox() {
    document.getElementById("lightbox-modal")?.classList.add("hidden");
    const stage = document.getElementById("lightbox-stage");
    if (stage) stage.innerHTML = "";
    state.lightboxItem = null;
  }

  async function openEditor(id) {
    const item = state.files.find((f) => f.id === id);
    if (!item) return;
    try {
      const url = await window.KXStorage.getFreshFileUrl(item);
      window.KXEditor.open(item, url);
    } catch (err) {
      toast("Could not open editor: " + err.message, "error");
    }
  }

  async function saveEditedPhoto() {
    const btn = document.getElementById("ed-save-btn");
    if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
    try {
      const file = await window.KXEditor.exportFile();
      window.KXEditor.close();
      await handleFileSelect([file]);
    } catch (err) {
      toast("Save failed: " + err.message, "error");
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "Save Copy to Cloud"; }
    }
  }

  async function shareItem(id) {
    const item = state.files.find((f) => f.id === id);
    if (!item) return;
    try {
      const url = await window.KXStorage.getFreshFileUrl(item);
      if (navigator.share) {
        await navigator.share({ title: item.title, text: "Shared from " + window.KX_CONFIG.APP_NAME, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast("Secure link copied! Paste in WhatsApp to share.", "success");
      }
    } catch (_) {}
  }

  async function toggleFav(id) {
    const item = state.files.find((f) => f.id === id);
    if (!item) return;
    item.is_favorite = !item.is_favorite;
    render();
    if (!window.KXAuth.isDemo()) {
      await window.KXAuth.getClient().from("vault_files").update({ is_favorite: item.is_favorite }).eq("id", id);
    }
  }

  async function moveToTrash(id) {
    const item = state.files.find((f) => f.id === id);
    if (!item) return;
    item.is_trashed = true;
    item.trashed_at = new Date().toISOString();
    render();
    toast("Moved to Trash (recoverable anytime).", "info");
    if (!window.KXAuth.isDemo()) {
      await window.KXAuth.getClient().from("vault_files").update({ is_trashed: true, trashed_at: item.trashed_at }).eq("id", id);
    }
  }

  async function restoreItem(id) {
    const item = state.files.find((f) => f.id === id);
    if (!item) return;
    item.is_trashed = false;
    render();
    toast("File restored to gallery ✓", "success");
    if (!window.KXAuth.isDemo()) {
      await window.KXAuth.getClient().from("vault_files").update({ is_trashed: false, trashed_at: null }).eq("id", id);
    }
  }

  async function permanentDelete(id) {
    state.files = state.files.filter((f) => f.id !== id);
    render();
    toast("Deleted permanently.", "info");
    if (!window.KXAuth.isDemo()) {
      await window.KXAuth.getClient().from("vault_files").delete().eq("id", id);
    }
  }

  async function createAlbum() {
    const name = prompt("Enter new Private Album name (e.g., Family, Class 12 Physics):");
    if (!name || !name.trim()) return;
    if (window.KXAuth.isDemo()) {
      state.albums.push({ id: "alb-" + Date.now(), name: name.trim() });
      render();
      return;
    }
    const { data, error } = await window.KXAuth.getClient()
      .from("vault_albums")
      .insert({ name: name.trim(), created_by: window.KXAuth.getUser()?.email || "" })
      .select()
      .single();
    if (error) return toast(error.message, "error");
    state.albums.push(data);
    render();
    toast("Album created ✓", "success");
  }

  function requestUpgrade(planId) {
    const plan = (window.KX_CONFIG.PLANS || []).find((p) => p.id === planId);
    if (!plan || plan.monthly === 0) return;
    const price = state.billingCycle === "yearly" ? `₹${plan.yearly}/year` : `₹${plan.monthly}/month`;
    const text = encodeURIComponent(`Hi Kartik! Please upgrade my ${window.KX_CONFIG.APP_NAME} storage to ${plan.name} (${plan.gb} GB — ${price}).`);
    window.open(`https://wa.me/${window.KX_CONFIG.UPGRADE_CONTACT_WHATSAPP}?text=${text}`, "_blank");
  }

  function togglePwVisibility() {
    const inp = document.getElementById("login-password");
    if (!inp) return;
    inp.type = inp.type === "password" ? "text" : "password";
  }

  function setView(v) { state.view = v; render(); }
  function selectAlbum(id) { state.selectedAlbumId = id; render(); }
  function setSearch(q) { state.search = q; render(); }
  function setSort(s) { state.sort = s; render(); }
  function setBillingCycle(c) { state.billingCycle = c; renderPlans(); }
  function toggleSmartHD(checked) { state.smartHD = !!checked; }

  async function boot() {
    document.title = window.KX_CONFIG.APP_NAME;
    document.querySelectorAll(".brand-name").forEach((el) => (el.textContent = window.KX_CONFIG.APP_NAME));
    const demoBtn = document.getElementById("demo-preview-btn");
    if (demoBtn) demoBtn.classList.toggle("hidden", !window.KX_CONFIG.ALLOW_DEMO_PREVIEW);

    window.KXAuth.init();
    try {
      const user = await window.KXAuth.checkSession();
      if (user) {
        showAppShell(user);
        await loadData();
      } else {
        showAuthGate();
      }
    } catch (err) {
      showAuthGate();
      toast(err.message, "error");
    }

    const form = document.getElementById("login-form");
    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const idVal = document.getElementById("login-identifier").value;
        const pwVal = document.getElementById("login-password").value;
        const btn = document.getElementById("login-submit-btn");
        btn.disabled = true;
        btn.textContent = "Decrypting & Unlocking...";
        try {
          const user = await window.KXAuth.signInWithCredentials(idVal, pwVal);
          showAppShell(user);
          await loadData();
          toast("Welcome back! Private Vault unlocked ✓", "success");
        } catch (err) {
          toast(err.message || "Invalid credentials", "error");
        } finally {
          btn.disabled = false;
          btn.textContent = "Unlock Private Vault";
        }
      });
    }

    // Drag & drop upload support anywhere on workspace
    document.addEventListener("dragover", (e) => e.preventDefault());
    document.addEventListener("drop", (e) => {
      e.preventDefault();
      if (!document.getElementById("app-shell")?.classList.contains("hidden") && e.dataTransfer?.files?.length) {
        handleFileSelect(e.dataTransfer.files);
      }
    });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    refreshIcons();
  }

  async function loginGoogle() {
    try {
      await window.KXAuth.signInWithGoogle();
    } catch (err) {
      toast(err.message || "Google Sign-In not configured yet.", "error");
    }
  }

  async function startDemo() {
    const u = window.KXAuth.enterDemoMode();
    showAppShell(u);
    await loadData();
    toast("Interactive Demo Preview active — test Gallery, Editor & Plans!", "info");
  }

  async function logout() {
    await window.KXAuth.signOut();
    showAuthGate();
    toast("Vault locked securely ✓", "info");
  }

  async function promptChangePassword() {
    const pw = prompt("Enter your new private vault password (min 6 chars):");
    if (!pw) return;
    try {
      await window.KXAuth.changePassword(pw);
      toast("Password updated successfully ✓", "success");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  return {
    boot, setView, selectAlbum, setSearch, setSort, setBillingCycle, toggleSmartHD,
    handleFileSelect, openLightbox, closeLightbox, openEditor, saveEditedPhoto,
    shareItem, toggleFav, moveToTrash, restoreItem, permanentDelete, createAlbum,
    requestUpgrade, togglePwVisibility, loginGoogle, startDemo, logout, promptChangePassword
  };
})();

document.addEventListener("DOMContentLoaded", () => window.KXApp.boot());
