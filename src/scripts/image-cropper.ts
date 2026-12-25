export interface CropOptions {
  aspectRatio: number;
  file: File;
}

export interface AutoAdjustOptions {
  file: File;
  aspectRatio?: number;
  aspectLabel?: string;
  maxBytes: number;
  maxDimension?: number;
  tolerance?: number;
  allowManualCrop?: boolean;
  outputMime?: "image/jpeg" | "image/webp";
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function loadImageFromFile(file: File): Promise<{ img: HTMLImageElement; objectUrl: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, objectUrl });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to read image file"));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Failed to process image"))),
      mime,
      quality
    );
  });
}

async function renderAdjustedImage(
  img: HTMLImageElement,
  options: { aspectRatio?: number; maxDimension: number; maxBytes: number; outputMime: string }
): Promise<{ blob: Blob; width: number; height: number }> {
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;

  let sx = 0;
  let sy = 0;
  let sw = natW;
  let sh = natH;

  if (options.aspectRatio && options.aspectRatio > 0) {
    const currentRatio = natW / natH;
    if (currentRatio > options.aspectRatio) {
      sw = Math.round(natH * options.aspectRatio);
      sx = Math.round((natW - sw) / 2);
    } else if (currentRatio < options.aspectRatio) {
      sh = Math.round(natW / options.aspectRatio);
      sy = Math.round((natH - sh) / 2);
    }
  }

  let scale = Math.min(1, options.maxDimension / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  const drawAtScale = (s: number) => {
    const targetW = Math.max(1, Math.round(sw * s));
    const targetH = Math.max(1, Math.round(sh * s));
    canvas.width = targetW;
    canvas.height = targetH;
    if (options.outputMime === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetW, targetH);
    } else {
      ctx.clearRect(0, 0, targetW, targetH);
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
    return { width: targetW, height: targetH };
  };

  let dims = drawAtScale(scale);
  let blob = await canvasToBlob(canvas, options.outputMime, 0.9);

  // Iteratively lower quality, then gently scale down if needed to fit strictly under maxBytes
  let quality = 0.85;
  while (blob.size > options.maxBytes && quality >= 0.45) {
    blob = await canvasToBlob(canvas, options.outputMime, quality);
    quality -= 0.1;
  }

  while (blob.size > options.maxBytes && Math.max(dims.width, dims.height) > 400) {
    scale *= 0.82;
    dims = drawAtScale(scale);
    blob = await canvasToBlob(canvas, options.outputMime, 0.78);
    if (blob.size > options.maxBytes) {
      blob = await canvasToBlob(canvas, options.outputMime, 0.6);
    }
  }

  return { blob, width: dims.width, height: dims.height };
}

/**
 * Checks if an uploaded image matches the target aspect ratio and max byte size.
 * If it already fits, returns the original File unchanged.
 * Otherwise, shows a preview modal asking the user to auto-adjust (center-crop + resize + compress),
 * optionally offering manual crop or cancel.
 */
export async function autoAdjustImageIfNeeded(options: AutoAdjustOptions): Promise<File | null> {
  const {
    file,
    aspectRatio,
    aspectLabel,
    maxBytes,
    maxDimension = 1080,
    tolerance = 0.03,
    allowManualCrop = false,
    outputMime = "image/jpeg",
  } = options;

  const { img, objectUrl } = await loadImageFromFile(file);
  const currentRatio = img.naturalWidth / img.naturalHeight;
  const wrongRatio = Boolean(
    aspectRatio && Math.abs(currentRatio - aspectRatio) / aspectRatio > tolerance
  );
  const tooLarge = file.size > maxBytes;
  const tooBigDims = Math.max(img.naturalWidth, img.naturalHeight) > maxDimension && tooLarge;

  if (!wrongRatio && !tooLarge && !tooBigDims) {
    URL.revokeObjectURL(objectUrl);
    return file;
  }

  let adjusted: { blob: Blob; width: number; height: number };
  try {
    adjusted = await renderAdjustedImage(img, {
      aspectRatio,
      maxDimension,
      maxBytes,
      outputMime,
    });
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }

  const adjustedPreviewUrl = URL.createObjectURL(adjusted.blob);
  const ext = outputMime === "image/webp" ? ".webp" : ".jpg";
  const adjustedFile = new File(
    [adjusted.blob],
    file.name.replace(/\.[^.]+$/, "") + ext,
    { type: outputMime }
  );

  const ratioText = aspectLabel || (aspectRatio ? `${aspectRatio.toFixed(2)}:1` : "original ratio");
  const issues: string[] = [];
  if (wrongRatio) issues.push(`ratio is ${img.naturalWidth}×${img.naturalHeight} (expected ${ratioText})`);
  if (tooLarge) issues.push(`size is ${formatBytes(file.size)} (max ${formatBytes(maxBytes)})`);

  return new Promise<File | null>((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "fixed inset-0 z-[100000] flex items-center justify-center p-4";
    overlay.style.background = "rgba(15, 23, 42, 0.72)";
    overlay.style.backdropFilter = "blur(6px)";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");

    const modal = document.createElement("div");
    modal.className = "bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden text-left font-sans";

    const header = document.createElement("div");
    header.className = "px-6 pt-5 pb-3 border-b border-slate-100 flex items-start justify-between gap-4";
    const titleWrap = document.createElement("div");
    const title = document.createElement("h3");
    title.className = "text-base font-extrabold text-slate-900";
    title.textContent = "Adjust Image Automatically?";
    const subtitle = document.createElement("p");
    subtitle.className = "text-xs text-slate-500 mt-1 leading-relaxed";
    subtitle.textContent = `Selected image ${issues.join(" and ")}. We can adjust it automatically for you.`;
    titleWrap.appendChild(title);
    titleWrap.appendChild(subtitle);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center text-lg leading-none cursor-pointer shrink-0";
    closeBtn.setAttribute("aria-label", "Cancel");
    closeBtn.textContent = "×";
    header.appendChild(titleWrap);
    header.appendChild(closeBtn);

    const body = document.createElement("div");
    body.className = "px-6 py-4 space-y-4";

    const previewGrid = document.createElement("div");
    previewGrid.className = "grid grid-cols-2 gap-3";

    const makeCard = (label: string, src: string, meta: string, highlight = false) => {
      const card = document.createElement("div");
      card.className = `rounded-2xl border p-2.5 space-y-2 ${
        highlight ? "border-emerald-300 bg-emerald-50/50" : "border-slate-200 bg-slate-50"
      }`;
      const badge = document.createElement("div");
      badge.className = `text-[10px] font-extrabold uppercase tracking-wider ${
        highlight ? "text-emerald-700" : "text-slate-500"
      }`;
      badge.textContent = label;
      const box = document.createElement("div");
      box.className = "w-full aspect-square rounded-xl bg-slate-900/5 overflow-hidden flex items-center justify-center";
      const preview = document.createElement("img");
      preview.src = src;
      preview.alt = label;
      preview.className = "max-w-full max-h-full object-contain";
      box.appendChild(preview);
      const metaEl = document.createElement("div");
      metaEl.className = "text-[11px] font-semibold text-slate-600 text-center";
      metaEl.textContent = meta;
      card.appendChild(badge);
      card.appendChild(box);
      card.appendChild(metaEl);
      return card;
    };

    previewGrid.appendChild(
      makeCard(
        "Original",
        objectUrl,
        `${img.naturalWidth}×${img.naturalHeight} • ${formatBytes(file.size)}`,
        false
      )
    );
    previewGrid.appendChild(
      makeCard(
        "Auto-Adjusted",
        adjustedPreviewUrl,
        `${adjusted.width}×${adjusted.height} • ${formatBytes(adjusted.blob.size)}`,
        true
      )
    );
    body.appendChild(previewGrid);

    const footer = document.createElement("div");
    footer.className = "px-6 pb-5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2";

    const cleanup = () => {
      document.removeEventListener("keydown", onKeyDown);
      URL.revokeObjectURL(objectUrl);
      URL.revokeObjectURL(adjustedPreviewUrl);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        cleanup();
        resolve(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer";
    cancelBtn.textContent = "Cancel";
    cancelBtn.onclick = () => { cleanup(); resolve(null); };
    closeBtn.onclick = () => { cleanup(); resolve(null); };
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) { cleanup(); resolve(null); }
    });

    footer.appendChild(cancelBtn);

    if (allowManualCrop && aspectRatio) {
      const manualBtn = document.createElement("button");
      manualBtn.type = "button";
      manualBtn.className = "px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 transition-all cursor-pointer";
      manualBtn.textContent = "Manual Crop";
      manualBtn.onclick = async () => {
        cleanup();
        try {
          const blob = await openCropModal({ aspectRatio, file });
          const croppedFile = new File(
            [blob],
            file.name.replace(/\.[^.]+$/, "") + ".jpg",
            { type: "image/jpeg" }
          );
          if (croppedFile.size > maxBytes) {
            const { img: cImg, objectUrl: cUrl } = await loadImageFromFile(croppedFile);
            try {
              const compressed = await renderAdjustedImage(cImg, {
                aspectRatio,
                maxDimension,
                maxBytes,
                outputMime: "image/jpeg",
              });
              resolve(
                new File([compressed.blob], croppedFile.name, { type: "image/jpeg" })
              );
            } finally {
              URL.revokeObjectURL(cUrl);
            }
          } else {
            resolve(croppedFile);
          }
        } catch {
          resolve(null);
        }
      };
      footer.appendChild(manualBtn);
    }

    const acceptBtn = document.createElement("button");
    acceptBtn.type = "button";
    acceptBtn.className = "px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-sm";
    acceptBtn.textContent = "Auto-Adjust & Use";
    acceptBtn.onclick = () => {
      cleanup();
      resolve(adjustedFile);
    };
    footer.appendChild(acceptBtn);

    modal.appendChild(header);
    modal.appendChild(body);
    modal.appendChild(footer);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    acceptBtn.focus();
  });
}

export function openCropModal(options: CropOptions): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const overlay = document.createElement("div");
        overlay.className = "fixed inset-0 z-[100000] flex items-center justify-center";
        overlay.style.background = "rgba(0,0,0,0.6)";

        const modal = document.createElement("div");
        modal.className = "bg-white rounded-2xl shadow-2xl flex flex-col";
        modal.style.width = "min(90vw, 800px)";
        modal.style.maxHeight = "90vh";

        const header = document.createElement("div");
        header.className = "flex items-center justify-between px-6 pt-5 pb-3 border-b border-slate-200";
        const title = document.createElement("h3");
        title.className = "text-base font-bold text-slate-800";
        title.textContent = "Crop Image";
        const closeBtn = document.createElement("button");
        closeBtn.className = "text-slate-400 hover:text-slate-600 text-xl leading-none cursor-pointer";
        closeBtn.innerHTML = "&times;";
        header.appendChild(title);
        header.appendChild(closeBtn);

        const cropContainer = document.createElement("div");
        cropContainer.className = "relative overflow-hidden bg-slate-900 mx-auto w-full";
        const displayW = Math.min(img.naturalWidth, 700);
        const displayH = Math.min(img.naturalHeight, 500);
        cropContainer.style.width = `${displayW}px`;
        cropContainer.style.height = `${displayH}px`;
        cropContainer.style.maxWidth = "100%";
        cropContainer.style.maxHeight = "55vh";

        const imageEl = document.createElement("img");
        imageEl.src = img.src;
        imageEl.className = "block select-none";
        imageEl.style.width = "100%";
        imageEl.style.height = "100%";
        imageEl.style.objectFit = "contain";
        imageEl.draggable = false;

        const cropWindow = document.createElement("div");
        cropWindow.className = "absolute cursor-move select-none";
        cropWindow.style.boxShadow = "0 0 0 9999px rgba(0,0,0,0.5)";
        cropWindow.style.border = "2px solid #fff";
        cropWindow.style.borderRadius = options.aspectRatio === 1 ? "50%" : "4px";

        const scale = Math.min(displayW / img.naturalWidth, displayH / img.naturalHeight);
        const renderedW = img.naturalWidth * scale;
        const renderedH = img.naturalHeight * scale;
        const offsetX = (displayW - renderedW) / 2;
        const offsetY = (displayH - renderedH) / 2;

        let cw = renderedW * 0.85;
        let ch = cw / options.aspectRatio;
        if (ch > renderedH * 0.85) {
          ch = renderedH * 0.85;
          cw = ch * options.aspectRatio;
        }
        let cx = offsetX + (renderedW - cw) / 2;
        let cy = offsetY + (renderedH - ch) / 2;

        function updateCropRect() {
          cropWindow.style.left = `${cx}px`;
          cropWindow.style.top = `${cy}px`;
          cropWindow.style.width = `${cw}px`;
          cropWindow.style.height = `${ch}px`;
        }
        updateCropRect();

        let dragging = false;
        let dragStartX = 0;
        let dragStartY = 0;
        let dragOrigCX = 0;
        let dragOrigCY = 0;

        const onMouseMove = (e: MouseEvent) => {
          if (!dragging) return;
          const dx = e.clientX - dragStartX;
          const dy = e.clientY - dragStartY;
          let newCX = dragOrigCX + dx;
          let newCY = dragOrigCY + dy;
          newCX = Math.max(offsetX, Math.min(offsetX + renderedW - cw, newCX));
          newCY = Math.max(offsetY, Math.min(offsetY + renderedH - ch, newCY));
          cx = newCX;
          cy = newCY;
          updateCropRect();
        };

        const onMouseUp = () => {
          if (dragging) {
            dragging = false;
            cropWindow.style.cursor = "move";
          }
        };

        const cleanupModal = () => {
          document.removeEventListener("mousemove", onMouseMove);
          document.removeEventListener("mouseup", onMouseUp);
          if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        };

        cropWindow.addEventListener("mousedown", (e) => {
          dragging = true;
          dragStartX = e.clientX;
          dragStartY = e.clientY;
          dragOrigCX = cx;
          dragOrigCY = cy;
          cropWindow.style.cursor = "grabbing";
          e.preventDefault();
        });

        document.addEventListener("mousemove", onMouseMove);
        document.addEventListener("mouseup", onMouseUp);

        closeBtn.onclick = () => { cleanupModal(); reject(new Error("Cancelled")); };

        cropContainer.appendChild(imageEl);
        cropContainer.appendChild(cropWindow);

        const info = document.createElement("p");
        info.className = "text-[11px] text-slate-500 px-6 pt-3 pb-1";
        info.textContent = `Drag the crop area to frame your image. Aspect ratio: ${options.aspectRatio.toFixed(2)}:1`;

        const footer = document.createElement("div");
        footer.className = "flex items-center justify-end gap-3 px-6 pb-5 pt-3 border-t border-slate-200";

        const cancelBtn = document.createElement("button");
        cancelBtn.className = "px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer border border-slate-200";
        cancelBtn.textContent = "Cancel";
        cancelBtn.onclick = () => { cleanupModal(); reject(new Error("Cancelled")); };

        const cropBtn = document.createElement("button");
        cropBtn.className = "px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-sm";
        cropBtn.textContent = "Crop & Save";
        cropBtn.onclick = () => {
          const canvas = document.createElement("canvas");
          const naturalCropX = Math.round((cx - offsetX) / scale);
          const naturalCropY = Math.round((cy - offsetY) / scale);
          const naturalCropW = Math.round(cw / scale);
          const naturalCropH = Math.round(ch / scale);

          canvas.width = naturalCropW;
          canvas.height = naturalCropH;

          const ctx = canvas.getContext("2d")!;
          ctx.drawImage(
            img,
            naturalCropX,
            naturalCropY,
            naturalCropW,
            naturalCropH,
            0,
            0,
            naturalCropW,
            naturalCropH
          );

          canvas.toBlob((blob) => {
            cleanupModal();
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error("Failed to crop image"));
            }
          }, "image/jpeg", 0.92);
        };

        footer.appendChild(cancelBtn);
        footer.appendChild(cropBtn);

        modal.appendChild(header);
        modal.appendChild(cropContainer);
        modal.appendChild(info);
        modal.appendChild(footer);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);
      };
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(options.file);
  });
}
