// DOM Elements
const imageUpload = document.getElementById('imageUpload');
const stickerCanvas = document.getElementById('stickerCanvas');
const ctx = stickerCanvas.getContext('2d');
const stickerCanvasWrapper = document.getElementById('stickerCanvasWrapper');
const textOverlayLayer = document.getElementById('textOverlayLayer');

// Controls
const outlineColorInput = document.getElementById('outlineColor');
const outlineWidthInput = document.getElementById('outlineWidth');
const shadowIntensityInput = document.getElementById('shadowIntensity');

// Shape Controls
const shapeOptions = document.querySelectorAll('.shape-option');
let currentShape = 'rect'; // rect, circle, heart

// Decor Controls
const decoBtns = document.querySelectorAll('.deco-btn');

// Text Controls
const stickerTextInput = document.getElementById('stickerText');
const fontFamilySelect = document.getElementById('fontFamily');
const textColorInput = document.getElementById('textColor');
const addTextBtn = document.getElementById('addTextBtn');

// Action Buttons
const saveStickerBtn = document.getElementById('saveStickerBtn');
const downloadBtn = document.getElementById('downloadBtn');
const clearBtn = document.getElementById('clearBtn');
const galleryToggle = document.getElementById('galleryToggle');
const communityModal = document.getElementById('communityModal');
const closeModal = document.querySelector('.close-modal');

// Sheet
const stickerSheet = document.getElementById('stickerSheet');
const printSheetBtn = document.getElementById('printSheetBtn');
const clearSheetBtn = document.getElementById('clearSheetBtn');
const savedStickersList = document.getElementById('savedStickersList');

// State
let uploadedImage = null;
let CANVAS_SIZE = 450;
let decorations = []; // Array to store decorations mainly for rendering if we moved to canvas-only, but here they are DOM elements

// Initialize Canvas
stickerCanvas.width = CANVAS_SIZE;
stickerCanvas.height = CANVAS_SIZE;

// --- 1. Image Upload & Rendering ---

imageUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            uploadedImage = new Image();
            uploadedImage.onload = () => {
                renderCanvas();
            };
            uploadedImage.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }
});

// Shape Selection
shapeOptions.forEach(opt => {
    opt.addEventListener('click', () => {
        shapeOptions.forEach(s => s.classList.remove('active'));
        opt.classList.add('active');
        currentShape = opt.dataset.shape;
        renderCanvas();
    });
});

function drawHeart(ctx, x, y, width, height) {
    const topCurveHeight = height * 0.3;
    ctx.beginPath();
    ctx.moveTo(x + width / 2, y + height / 5);
    ctx.bezierCurveTo(
        x + width / 2, y,
        x, y,
        x, y + topCurveHeight
    );
    ctx.bezierCurveTo(
        x, y + (height + topCurveHeight) / 2,
        x + width / 2, y + height,
        x + width / 2, y + height
    );
    ctx.bezierCurveTo(
        x + width / 2, y + height,
        x + width, y + (height + topCurveHeight) / 2,
        x + width, y + topCurveHeight
    );
    ctx.bezierCurveTo(
        x + width, y,
        x + width / 2, y,
        x + width / 2, y + height / 5
    );
    ctx.closePath();
}

function renderCanvas() {
    // Clear canvas
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    if (!uploadedImage) {
        ctx.font = "24px Quicksand";
        ctx.fillStyle = "#ccc";
        ctx.textAlign = "center";
        ctx.fillText("Upload an image to start! 🌸", CANVAS_SIZE / 2, CANVAS_SIZE / 2);
        return;
    }

    const outlineWidth = parseInt(outlineWidthInput.value);
    const outlineColor = outlineColorInput.value;
    const shadowIntensity = parseInt(shadowIntensityInput.value);

    // Calculate aspect ratio
    const maxSize = CANVAS_SIZE * 0.65; // Leave room for border
    let w = uploadedImage.width;
    let h = uploadedImage.height;

    // Scale Down
    if (w > h) {
        if (w > maxSize) {
            h *= maxSize / w;
            w = maxSize;
        }
    } else {
        if (h > maxSize) {
            w *= maxSize / h;
            h = maxSize;
        }
    }

    // For shape cropping, we assume a square box for circle/heart logic usually working on center
    // Let's force it into a square frame if shape is not rect, or just crop center?
    // Let's just fit the image as usual and mask it.

    const x = (CANVAS_SIZE - w) / 2;
    const y = (CANVAS_SIZE - h) / 2;

    ctx.save();

    // -- 1. Create the Shape Path (for both Clip and Outline) --
    // We'll define a function to trace the path
    function traceShape() {
        ctx.beginPath();
        if (currentShape === 'circle') {
            const centerX = x + w / 2;
            const centerY = y + h / 2;
            const radius = Math.min(w, h) / 2;
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        } else if (currentShape === 'heart') {
            drawHeart(ctx, x, y, w, h);
        } else {
            // Rectangle (Rounded)
            ctx.roundRect(x, y, w, h, 20);
        }
        ctx.closePath();
    }


    // -- 2. Draw Outline (Background Layer) --
    if (outlineWidth > 0) {
        traceShape();
        ctx.lineWidth = outlineWidth * 2; // Stroke is centered, so we need double to show fully outside if we weren't clipping.
        // But here we want a bubbly outline.
        // Trick: Draw the shape filled with outline color, larger than image.

        ctx.shadowColor = outlineColor;
        // Multiple shadows to create solid stroke feel
        ctx.shadowBlur = outlineWidth;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        ctx.fillStyle = outlineColor;

        // We draw the shape slightly larger? Or just rely on shadow/stroke.
        // Let's use LineJoin argument
        ctx.lineJoin = 'round';
        ctx.strokeStyle = outlineColor;
        ctx.stroke();
        ctx.fill(); // Fill the background of the sticker with white/color
    }

    // -- 3. Drop Shadow for the whole sticker --
    if (shadowIntensity > 0) {
        // We need another layer effectively, or just apply shadow to the previous stroke.
        // Canvas shadow applies to everything drawn.
        // Let's reset and draw a shadow layer behind if possible, but simplest is:
        // The stroke above already has shadow properties? 
        // Actually, let's turn off previous shadow and add a real drop shadow to the "container"
        ctx.shadowColor = "rgba(0,0,0,0.2)";
        ctx.shadowBlur = shadowIntensity * 3;
        ctx.shadowOffsetX = 5;
        ctx.shadowOffsetY = 8;

        // Redraw outline just to cast shadow?
        ctx.stroke();
        ctx.fill();
    }

    // Reset Shadow for Image
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    // -- 4. Clip & Draw Image --
    // Clip needs to happen exactly on the shape
    traceShape();
    ctx.clip(); // Restrict drawing to shape

    ctx.drawImage(uploadedImage, x, y, w, h);

    ctx.restore();
}

// Live Updates
[outlineColorInput, outlineWidthInput, shadowIntensityInput].forEach(input => {
    input.addEventListener('input', renderCanvas);
});


// --- 2. Decorations & Text (Draggables) ---

// Helper to add draggable items
function addDraggableItem(content, type = 'text', styles = {}) {
    const div = document.createElement('div');
    div.classList.add('draggable-item');

    if (type === 'text') {
        div.textContent = content;
        div.style.fontFamily = styles.fontFamily || 'sans-serif';
        div.style.color = styles.color || '#000';
        div.style.fontSize = '28px';
        div.style.fontWeight = 'bold';
    } else if (type === 'emoji') {
        div.textContent = content;
        div.style.fontSize = '40px';
    }

    // Center it initially
    div.style.left = '50%';
    div.style.top = '50%';
    div.style.transform = 'translate(-50%, -50%)';

    // Delete Handle
    const deleteBtn = document.createElement('span');
    deleteBtn.innerHTML = '&times;';
    deleteBtn.classList.add('delete-handle');
    deleteBtn.title = "Remove";
    deleteBtn.onclick = (e) => {
        e.stopPropagation();
        div.remove();
    };
    div.appendChild(deleteBtn);

    makeElementDraggable(div);
    textOverlayLayer.appendChild(div);
}

// Add Text
addTextBtn.addEventListener('click', () => {
    const text = stickerTextInput.value.trim();
    if (!text) return;
    addDraggableItem(text, 'text', {
        fontFamily: fontFamilySelect.value,
        color: textColorInput.value
    });
    stickerTextInput.value = '';
});

// Add Decor
decoBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        addDraggableItem(btn.textContent, 'emoji');
    });
});


function makeElementDraggable(elmnt) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;

    elmnt.onmousedown = dragMouseDown;

    function dragMouseDown(e) {
        e = e || window.event;
        e.preventDefault();

        // Remove active class from others
        document.querySelectorAll('.draggable-item').forEach(t => t.classList.remove('active'));
        elmnt.classList.add('active');

        pos3 = e.clientX;
        pos4 = e.clientY;
        document.onmouseup = closeDragElement;
        document.onmousemove = elementDrag;
    }

    function elementDrag(e) {
        e = e || window.event;
        e.preventDefault();
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;

        elmnt.style.top = (elmnt.offsetTop - pos2) + "px";
        elmnt.style.left = (elmnt.offsetLeft - pos1) + "px";
        elmnt.style.transform = 'none';
    }

    function closeDragElement() {
        document.onmouseup = null;
        document.onmousemove = null;
    }
}

// Click outside
stickerCanvasWrapper.addEventListener('click', (e) => {
    if (e.target.id === 'stickerCanvasWrapper' || e.target.id === 'stickerCanvas') {
        document.querySelectorAll('.draggable-item').forEach(t => t.classList.remove('active'));
    }
});


// --- 3. Save & Export ---

async function generateFinalStickerImage() {
    renderCanvas(); // Ensure clean state

    // We need to bake the HTML overlays onto the canvas to export as one image
    // Note: To draw emoji text on Canvas exactly like DOM is tricky due to font rendering diffs.
    // For a robust sticker generator, html2canvas is usually preferred, but we are using Vanilla JS Canvas approach.
    // We will approximate the position of the DOM elements and draw them on canvas.

    ctx.save();
    const items = textOverlayLayer.querySelectorAll('.draggable-item');

    items.forEach(el => {
        // Get Styles
        const style = window.getComputedStyle(el);
        const fontSize = style.fontSize;
        const fontFamily = style.fontFamily;
        const color = style.color;

        // Get Text (removing the delete button content)
        // Accessing first child text node is safer
        let txt = "";
        el.childNodes.forEach(node => {
            if (node.nodeType === 3) txt += node.nodeValue;
        });

        const rect = el.getBoundingClientRect();
        const parentRect = stickerCanvasWrapper.getBoundingClientRect();

        const x = rect.left - parentRect.left + (rect.width / 2); // center text?
        // Canvas fills text from bottom-left usually, or center if text-align
        const y = rect.top - parentRect.top + (rect.height / 1.5); // approximate baseline

        ctx.font = `bold ${fontSize} ${fontFamily}`;
        ctx.fillStyle = color;
        ctx.textAlign = "center";
        ctx.fillText(txt, x, y);
    });
    ctx.restore();

    return stickerCanvas.toDataURL('image/png');
}

saveStickerBtn.addEventListener('click', async () => {
    if (!uploadedImage) {
        alert("Make a sticker first! 🌸");
        return;
    }

    const dataUrl = await generateFinalStickerImage();

    // Save
    const myPack = JSON.parse(localStorage.getItem('myStickerPack')) || [];
    myPack.push(dataUrl);
    localStorage.setItem('myStickerPack', JSON.stringify(myPack));

    refreshSavedStickers();

    saveStickerBtn.textContent = "✨ Saved!";
    setTimeout(() => saveStickerBtn.textContent = "💖 Save to Pack", 2000);
});

downloadBtn.addEventListener('click', async () => {
    const dataUrl = await generateFinalStickerImage();
    const link = document.createElement('a');
    link.download = 'kawaii-sticker.png';
    link.href = dataUrl;
    link.click();
});

clearBtn.addEventListener('click', () => {
    uploadedImage = null;
    textOverlayLayer.innerHTML = '';
    renderCanvas();
    imageUpload.value = '';
    currentShape = 'rect';
    shapeOptions.forEach(s => s.classList.remove('active'));
    shapeOptions[0].classList.add('active');
});

// --- 4. Sticker Sheet Logic (FIXED) ---

function refreshSavedStickers() {
    savedStickersList.innerHTML = '';
    const myPack = JSON.parse(localStorage.getItem('myStickerPack')) || [];

    myPack.reverse().forEach((src, idx) => {
        const img = document.createElement('img');
        img.src = src;
        img.classList.add('saved-sticker');

        // Make Draggable
        img.draggable = true;

        img.addEventListener('dragstart', (e) => {
            // Important: We must set data so Drop knows what it is
            e.dataTransfer.setData("text/plain", src);
            e.dataTransfer.effectAllowed = "copy";
        });

        img.addEventListener('dblclick', () => {
            if (confirm("Delete this sticker?")) {
                const realIdx = myPack.length - 1 - idx; // because we reversed
                const originalPack = JSON.parse(localStorage.getItem('myStickerPack'));
                originalPack.splice(realIdx, 1);
                localStorage.setItem('myStickerPack', JSON.stringify(originalPack));
                refreshSavedStickers();
            }
        });

        savedStickersList.appendChild(img);
    });
}

// Initial Load
refreshSavedStickers();

// Drop Zone Logic
stickerSheet.addEventListener('dragover', (e) => {
    e.preventDefault(); // Necessary to allow dropping
    e.dataTransfer.dropEffect = "copy";
});

stickerSheet.addEventListener('drop', (e) => {
    e.preventDefault();

    const src = e.dataTransfer.getData("text/plain");

    if (src) {
        const img = document.createElement('img');
        img.src = src;
        img.classList.add('sheet-sticker');
        img.style.width = "120px";

        // Position relative to sheet
        const rect = stickerSheet.getBoundingClientRect();

        // Calculate position relative to scroll
        const x = e.clientX - rect.left - 60; // center offset
        const y = e.clientY - rect.top - 60 + stickerSheet.scrollTop;

        img.style.left = `${x}px`;
        img.style.top = `${y}px`;

        // Enable moving once on sheet
        addSheetDraggableLogic(img);

        stickerSheet.appendChild(img);
    }
});

function addSheetDraggableLogic(img) {
    img.onmousedown = function (event) {
        // Prevent default drag since we are handling position manually now
        event.preventDefault();

        let shiftX = event.clientX - img.getBoundingClientRect().left;
        let shiftY = event.clientY - img.getBoundingClientRect().top;

        const sheetRect = stickerSheet.getBoundingClientRect();

        img.style.zIndex = 1000;

        function moveAt(pageX, pageY) {
            // New coordinates relative to stickerSheet container
            // We must account for scroll of the container
            let left = pageX - shiftX - sheetRect.left;
            let top = pageY - shiftY - sheetRect.top + stickerSheet.scrollTop;

            img.style.left = left + 'px';
            img.style.top = top + 'px';
        }

        function onMouseMove(event) {
            moveAt(event.clientX, event.clientY);
        }

        document.addEventListener('mousemove', onMouseMove);

        img.onmouseup = function () {
            document.removeEventListener('mousemove', onMouseMove);
            img.onmouseup = null;
            img.style.zIndex = '';
        };
    };

    // Double click to remove from sheet
    img.ondblclick = function () {
        img.remove();
    };
}


clearSheetBtn.addEventListener('click', () => {
    if (confirm("Clear the whole sheet?")) {
        stickerSheet.innerHTML = '';
    }
});

printSheetBtn.addEventListener('click', () => {
    window.print();
});


// --- 5. Community Gallery ---
galleryToggle.addEventListener('click', () => {
    communityModal.classList.remove('hidden');
    loadCommunityStickers();
});

closeModal.addEventListener('click', () => {
    communityModal.classList.add('hidden');
});

function loadCommunityStickers() {
    const grid = document.getElementById('communityGrid');
    grid.innerHTML = '';

    const myPack = JSON.parse(localStorage.getItem('myStickerPack')) || [];

    if (myPack.length === 0) {
        grid.innerHTML = "<p style='width:100%; text-align:center;'>No stickers yet! Go make some! 🎨</p>";
    }

    myPack.forEach(src => {
        const img = document.createElement('img');
        img.src = src;
        img.classList.add('saved-sticker');
        grid.appendChild(img);
    });
}
