// ============================================================================
// KX VAULT — MODULAR STORAGE ADAPTER (CLOUDINARY + SUPABASE PRIVATE BUCKET)
// Handles Visually-Lossless Smart-HD WebP Compression + Chunked Progress Upload
// ============================================================================
window.KXStorage = (function () {
  function detectFileType(file) {
    const mime = (file.type || "").toLowerCase();
    const name = (file.name || "").toLowerCase();
    if (mime.startsWith("image/") || /\.(jpg|jpeg|png|webp|gif|heic|avif)$/.test(name)) return "photo";
    if (mime.startsWith("video/") || /\.(mp4|mov|webm|mkv|m4v)$/.test(name)) return "video";
    return "document";
  }

  // Visually lossless Smart-HD WebP optimization (keeps 100% original resolution, 90% quality)
  async function smartOptimizeImage(file) {
    if (detectFileType(file) !== "photo") return file;
    if (file.type === "image/gif" || file.size < 250 * 1024) return file;
    return new Promise((resolve) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0);
          canvas.toBlob(
            (blob) => {
              URL.revokeObjectURL(objUrl);
              if (blob && blob.size < file.size) {
                const base = file.name.replace(/\.[^.]+$/, "");
                resolve(new File([blob], base + ".webp", { type: "image/webp" }));
              } else {
                resolve(file);
              }
            },
            "image/webp",
            0.90
          );
        } catch (_) {
          URL.revokeObjectURL(objUrl);
          resolve(file);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });
  }

  // Direct browser-to-Cloudinary XHR upload with real-time % progress
  function uploadToCloudinary(file, fileType, onProgress) {
    const cfg = window.KX_CONFIG;
    const resourceType = fileType === "video" ? "video" : "image";
    const endpoint = `https://api.cloudinary.com/v1_1/${cfg.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const fd = new FormData();
      fd.append("file", file);
      fd.append("upload_preset", cfg.CLOUDINARY_UPLOAD_PRESET);
      fd.append("folder", cfg.CLOUDINARY_FOLDER || "kx_vault");

      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable && typeof onProgress === "function") {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });

      xhr.onload = () => {
        try {
          const res = JSON.parse(xhr.responseText || "{}");
          if (xhr.status >= 200 && xhr.status < 300 && res.secure_url) {
            const thumb =
              fileType === "photo"
                ? res.secure_url.replace("/upload/", "/upload/w_480,c_limit,f_auto,q_auto:best/")
                : res.secure_url.replace("/upload/", "/upload/so_1,w_480,c_limit/").replace(/\.[^.]+$/, ".jpg");
            resolve({
              storage_provider: "cloudinary",
              storage_path: res.public_id,
              file_url: res.secure_url,
              thumb_url: thumb,
              size_bytes: res.bytes || file.size
            });
          } else {
            reject(new Error(res?.error?.message || "Cloudinary upload failed (check unsigned preset 'kx_vault_unsigned')."));
          }
        } catch (err) {
          reject(err);
        }
      };
      xhr.onerror = () => reject(new Error("Network error uploading to Cloudinary."));
      xhr.open("POST", endpoint);
      xhr.send(fd);
    });
  }

  // Private Supabase Storage upload for PDFs & Documents
  async function uploadToSupabaseDocs(file, onProgress) {
    const sb = window.KXAuth.getClient();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${Date.now()}_${safeName}`;
    if (typeof onProgress === "function") onProgress(25);
    const { error } = await sb.storage
      .from(window.KX_CONFIG.DOCS_BUCKET)
      .upload(path, file, { cacheControl: "3600", upsert: false });
    if (error) throw error;
    if (typeof onProgress === "function") onProgress(100);
    return {
      storage_provider: "supabase",
      storage_path: path,
      file_url: "",
      thumb_url: "",
      size_bytes: file.size
    };
  }

  async function getFreshFileUrl(record) {
    if (record.storage_provider === "cloudinary" && record.file_url) {
      return record.file_url;
    }
    if (window.KXAuth.isDemo()) return record.file_url || "";
    const sb = window.KXAuth.getClient();
    const { data, error } = await sb.storage
      .from(window.KX_CONFIG.DOCS_BUCKET)
      .createSignedUrl(record.storage_path, 600);
    if (error) throw error;
    return data.signedUrl;
  }

  async function uploadFile(rawFile, { smartHD = true, albumId = null, onProgress } = {}) {
    const fileType = detectFileType(rawFile);
    const fileToSend = smartHD && fileType === "photo" ? await smartOptimizeImage(rawFile) : rawFile;

    let uploaded;
    if (fileType === "photo" || fileType === "video") {
      uploaded = await uploadToCloudinary(fileToSend, fileType, onProgress);
    } else {
      uploaded = await uploadToSupabaseDocs(fileToSend, onProgress);
    }

    const sb = window.KXAuth.getClient();
    const user = window.KXAuth.getUser();
    const row = {
      title: rawFile.name,
      file_type: fileType,
      mime_type: fileToSend.type || rawFile.type || "application/octet-stream",
      size_bytes: uploaded.size_bytes,
      storage_provider: uploaded.storage_provider,
      storage_path: uploaded.storage_path,
      file_url: uploaded.file_url,
      thumb_url: uploaded.thumb_url,
      album_id: albumId || null,
      uploaded_by: user?.email || ""
    };

    const { data, error } = await sb.from("vault_files").insert(row).select().single();
    if (error) throw error;
    return data;
  }

  return {
    detectFileType,
    smartOptimizeImage,
    uploadFile,
    getFreshFileUrl
  };
})();
