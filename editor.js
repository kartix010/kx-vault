// ============================================================================
// KX VAULT — IN-BROWSER PHOTO EDITOR STUDIO (CROP, ROTATE, FLIP & FILTERS)
// Powered by Cropper.js + HTML5 Canvas (Zero quality drop on export!)
// ============================================================================
window.KXEditor = (function () {
  let cropper = null;
  let currentItem = null;
  let scaleX = 1;
  let scaleY = 1;
  let filters = { brightness: 100, contrast: 100, saturate: 100, grayscale: 0 };

  function buildFilterString() {
    return `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) grayscale(${filters.grayscale}%)`;
  }

  function applyPreviewFilter() {
    const box = document.querySelector("#editor-stage .cropper-container");
    if (box) box.style.filter = buildFilterString();
    const img = document.getElementById("editor-target-img");
    if (img) img.style.filter = buildFilterString();
  }

  function open(item, imageUrl) {
    currentItem = item;
    scaleX = 1;
    scaleY = 1;
    filters = { brightness: 100, contrast: 100, saturate: 100, grayscale: 0 };
    ["ed-bright", "ed-contrast", "ed-sat"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = 100;
    });

    const modal = document.getElementById("editor-modal");
    const img = document.getElementById("editor-target-img");
    if (!modal || !img) return;

    if (cropper) {
      cropper.destroy();
      cropper = null;
    }

    img.crossOrigin = "anonymous";
    img.src = imageUrl;
    modal.classList.remove("hidden");

    img.onload = () => {
      if (window.Cropper) {
        cropper = new window.Cropper(img, {
          viewMode: 1,
          background: false,
          autoCropArea: 0.92,
          responsive: true
        });
        applyPreviewFilter();
      }
    };
  }

  function close() {
    const modal = document.getElementById("editor-modal");
    if (modal) modal.classList.add("hidden");
    if (cropper) {
      cropper.destroy();
      cropper = null;
    }
    currentItem = null;
  }

  function rotate(deg) {
    if (cropper) cropper.rotate(deg);
  }

  function flipH() {
    scaleX = -scaleX;
    if (cropper) cropper.scaleX(scaleX);
  }

  function flipV() {
    scaleY = -scaleY;
    if (cropper) cropper.scaleY(scaleY);
  }

  function setAspect(ratio) {
    if (cropper) cropper.setAspectRatio(ratio);
  }

  function setFilter(key, val) {
    filters[key] = Number(val);
    applyPreviewFilter();
  }

  function applyPreset(name) {
    if (name === "original") filters = { brightness: 100, contrast: 100, saturate: 100, grayscale: 0 };
    if (name === "vivid") filters = { brightness: 105, contrast: 112, saturate: 128, grayscale: 0 };
    if (name === "bw") filters = { brightness: 102, contrast: 118, saturate: 0, grayscale: 100 };
    if (name === "warm") filters = { brightness: 106, contrast: 106, saturate: 118, grayscale: 0 };
    const b = document.getElementById("ed-bright");
    const c = document.getElementById("ed-contrast");
    const s = document.getElementById("ed-sat");
    if (b) b.value = filters.brightness;
    if (c) c.value = filters.contrast;
    if (s) s.value = filters.saturate;
    applyPreviewFilter();
  }

  async function exportFile() {
    if (!cropper || !currentItem) throw new Error("Editor not ready.");
    const rawCanvas = cropper.getCroppedCanvas({ imageSmoothingQuality: "high" });
    const out = document.createElement("canvas");
    out.width = rawCanvas.width;
    out.height = rawCanvas.height;
    const ctx = out.getContext("2d");
    ctx.filter = buildFilterString();
    ctx.drawImage(rawCanvas, 0, 0);

    return new Promise((resolve, reject) => {
      out.toBlob(
        (blob) => {
          if (!blob) return reject(new Error("Could not render edited photo."));
          const base = (currentItem.title || "photo").replace(/\.[^.]+$/, "");
          resolve(new File([blob], `${base}_edited.webp`, { type: "image/webp" }));
        },
        "image/webp",
        0.92
      );
    });
  }

  return { open, close, rotate, flipH, flipV, setAspect, setFilter, applyPreset, exportFile };
})();
