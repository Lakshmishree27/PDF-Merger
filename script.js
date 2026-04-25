/**
 * Pro PDF Tools - Client-Side Logic
 * Uses pdf-lib for PDF manipulation and JSZip for downloading multiple files.
 */

// --- Global State ---
let mergeFiles = [];
let splitFile = null;
const MAX_FILE_SIZE_MB = 50;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

// --- DOM Elements ---
const views = {
    merge: document.getElementById('view-merge'),
    split: document.getElementById('view-split')
};
const btns = {
    mergeView: document.getElementById('btn-merge-view'),
    splitView: document.getElementById('btn-split-view'),
    themeToggle: document.getElementById('theme-toggle'),
    themeIcon: document.getElementById('theme-icon')
};
const alertsContainer = document.getElementById('alerts-container');

// Merge UI Elements
const mergeDropZone = document.getElementById('merge-drop-zone');
const mergeFileInput = document.getElementById('merge-file-input');
const mergeListContainer = document.getElementById('merge-list-container');
const mergeFileList = document.getElementById('merge-file-list');
const mergeBtn = document.getElementById('btn-merge-action');
const mergeProgress = document.getElementById('merge-progress-container');
const mergeProgressBar = document.getElementById('merge-progress-bar');

// Split UI Elements
const splitDropZone = document.getElementById('split-drop-zone');
const splitFileInput = document.getElementById('split-file-input');
const splitOptionsContainer = document.getElementById('split-options-container');
const splitFilename = document.getElementById('split-filename');
const splitFileMeta = document.getElementById('split-file-meta');
const splitRangesInput = document.getElementById('split-ranges');
const splitBtn = document.getElementById('btn-split-action');
const splitProgress = document.getElementById('split-progress-container');
const splitProgressBar = document.getElementById('split-progress-bar');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initDragAndDrop(mergeDropZone, mergeFileInput, handleMergeFiles);
    initDragAndDrop(splitDropZone, splitFileInput, handleSplitFile);
    initSortable();
});

// --- UI Navigation ---
function switchView(viewName) {
    if (viewName === 'merge') {
        views.merge.classList.replace('d-none', 'active-view');
        views.split.classList.replace('active-view', 'd-none');
        
        btns.mergeView.classList.replace('btn-transparent', 'btn-light');
        btns.mergeView.classList.replace('text-white', 'text-dark');
        btns.mergeView.classList.add('active');
        
        btns.splitView.classList.replace('btn-light', 'btn-transparent');
        btns.splitView.classList.replace('text-dark', 'text-white');
        btns.splitView.classList.remove('active');
    } else {
        views.split.classList.replace('d-none', 'active-view');
        views.merge.classList.replace('active-view', 'd-none');
        
        btns.splitView.classList.replace('btn-transparent', 'btn-light');
        btns.splitView.classList.replace('text-white', 'text-dark');
        btns.splitView.classList.add('active');
        
        btns.mergeView.classList.replace('btn-light', 'btn-transparent');
        btns.mergeView.classList.replace('text-dark', 'text-white');
        btns.mergeView.classList.remove('active');
    }
}

// --- Theme Management ---
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);

    btns.themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-bs-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
    });
}

function setTheme(theme) {
    document.documentElement.setAttribute('data-bs-theme', theme);
    localStorage.setItem('theme', theme);
    if (theme === 'dark') {
        btns.themeIcon.classList.replace('bi-moon-fill', 'bi-sun-fill');
        btns.themeToggle.classList.replace('btn-outline-dark', 'btn-outline-light');
    } else {
        btns.themeIcon.classList.replace('bi-sun-fill', 'bi-moon-fill');
        btns.themeToggle.classList.replace('btn-outline-light', 'btn-outline-dark');
        // Fix nav button colors for light theme
        if(!document.querySelector('.navbar').classList.contains('bg-primary')){
           btns.themeToggle.classList.add('btn-outline-light');
           btns.themeToggle.classList.remove('btn-outline-dark');
        }
    }
}

// --- Drag & Drop Setup ---
function initDragAndDrop(dropZone, fileInput, fileHandler) {
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
    });

    dropZone.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        if (files.length) fileHandler(files);
    }, false);

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) fileHandler(e.target.files);
        fileInput.value = ''; // Reset input
    });
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

// --- Utility Functions ---
function formatBytes(bytes, decimals = 2) {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function showAlert(message, type = 'success') {
    const id = Date.now();
    const alertHtml = `
        <div id="alert-${id}" class="alert alert-${type} alert-dismissible fade show shadow-sm" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;
    alertsContainer.insertAdjacentHTML('beforeend', alertHtml);
    setTimeout(() => {
        const alertElement = document.getElementById(`alert-${id}`);
        if (alertElement) {
            const bsAlert = new bootstrap.Alert(alertElement);
            bsAlert.close();
        }
    }, 5000);
}

function validatePDF(file) {
    if (file.type !== 'application/pdf') {
        showAlert(`File "${file.name}" is not a PDF.`, 'danger');
        return false;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
        showAlert(`File "${file.name}" exceeds the ${MAX_FILE_SIZE_MB}MB limit.`, 'danger');
        return false;
    }
    return true;
}

function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

// --- MERGE LOGIC ---

function handleMergeFiles(files) {
    let added = 0;
    Array.from(files).forEach(file => {
        if (validatePDF(file)) {
            // Assign a unique ID to keep track after sorting
            file.uniqueId = generateId();
            mergeFiles.push(file);
            added++;
        }
    });

    if (added > 0) {
        updateMergeUI();
    }
}

function updateMergeUI() {
    if (mergeFiles.length === 0) {
        mergeDropZone.classList.remove('d-none');
        mergeListContainer.classList.add('d-none');
        return;
    }

    mergeDropZone.classList.add('d-none');
    mergeListContainer.classList.remove('d-none');
    
    mergeFileList.innerHTML = '';
    mergeFiles.forEach((file) => {
        const li = document.createElement('li');
        li.className = 'list-group-item d-flex justify-content-between align-items-center bg-white';
        if(document.documentElement.getAttribute('data-bs-theme') === 'dark') {
            li.classList.add('bg-dark', 'text-light', 'border-secondary');
            li.classList.remove('bg-white');
        }
        li.dataset.id = file.uniqueId;
        
        li.innerHTML = `
            <div class="d-flex align-items-center gap-3 text-truncate">
                <i class="bi bi-grip-vertical text-muted fs-5 cursor-grab"></i>
                <i class="bi bi-file-pdf text-danger fs-4"></i>
                <div class="text-truncate">
                    <span class="d-block fw-medium text-truncate">${file.name}</span>
                    <small class="text-muted">${formatBytes(file.size)}</small>
                </div>
            </div>
            <button class="btn btn-sm btn-outline-danger border-0 rounded-circle" onclick="removeMergeFile('${file.uniqueId}')" title="Remove">
                <i class="bi bi-x-lg"></i>
            </button>
        `;
        mergeFileList.appendChild(li);
    });
}

function removeMergeFile(id) {
    mergeFiles = mergeFiles.filter(f => f.uniqueId !== id);
    updateMergeUI();
}

function clearMergeFiles() {
    mergeFiles = [];
    updateMergeUI();
}

function initSortable() {
    new Sortable(mergeFileList, {
        animation: 150,
        ghostClass: 'sortable-ghost',
        dragClass: 'sortable-drag',
        handle: '.bi-grip-vertical',
        onEnd: function () {
            // Reorder the mergeFiles array based on the new DOM order
            const newOrderIds = Array.from(mergeFileList.children).map(li => li.dataset.id);
            const reorderedFiles = [];
            newOrderIds.forEach(id => {
                const file = mergeFiles.find(f => f.uniqueId === id);
                if (file) reorderedFiles.push(file);
            });
            mergeFiles = reorderedFiles;
        }
    });
}

async function processMerge() {
    if (mergeFiles.length < 2) {
        showAlert('Please select at least two PDF files to merge.', 'warning');
        return;
    }

    try {
        setLoading(mergeBtn, mergeProgress, mergeProgressBar, true);
        updateProgress(mergeProgressBar, 10);

        const { PDFDocument } = PDFLib;
        const mergedPdf = await PDFDocument.create();

        for (let i = 0; i < mergeFiles.length; i++) {
            const file = mergeFiles[i];
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await PDFDocument.load(arrayBuffer);
            const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
            copiedPages.forEach((page) => mergedPdf.addPage(page));
            
            updateProgress(mergeProgressBar, 10 + ((i + 1) / mergeFiles.length) * 70);
        }

        updateProgress(mergeProgressBar, 90);
        const mergedPdfFile = await mergedPdf.save();
        updateProgress(mergeProgressBar, 100);

        downloadBlob(mergedPdfFile, 'merged_document.pdf', 'application/pdf');
        showAlert('PDFs merged successfully!', 'success');

    } catch (error) {
        console.error("Merge error:", error);
        showAlert('Failed to merge PDFs. The files might be corrupted or encrypted.', 'danger');
    } finally {
        setTimeout(() => setLoading(mergeBtn, mergeProgress, mergeProgressBar, false), 1000);
    }
}

// --- SPLIT LOGIC ---

async function handleSplitFile(files) {
    const file = files[0];
    if (!file || !validatePDF(file)) return;

    try {
        splitDropZone.classList.add('d-none');
        splitOptionsContainer.classList.remove('d-none');
        
        splitFilename.textContent = file.name;
        splitFileMeta.textContent = `Loading... • ${formatBytes(file.size)}`;
        
        splitFile = file;

        // Load to get page count
        const arrayBuffer = await file.arrayBuffer();
        const { PDFDocument } = PDFLib;
        const pdfDoc = await PDFDocument.load(arrayBuffer);
        const pageCount = pdfDoc.getPageCount();
        
        splitFileMeta.textContent = `${pageCount} Pages • ${formatBytes(file.size)}`;
        splitFile.pageCount = pageCount;
        splitFile.arrayBuffer = arrayBuffer; // Cache for processing

    } catch (error) {
        console.error("Error reading split file:", error);
        showAlert('Could not read the PDF file. It might be corrupted or encrypted.', 'danger');
        clearSplitFile();
    }
}

function clearSplitFile() {
    splitFile = null;
    splitOptionsContainer.classList.add('d-none');
    splitDropZone.classList.remove('d-none');
    splitRangesInput.value = '';
}

/**
 * Parses user input like "1-3, 5, 8-10" into an array of objects:
 * [{start: 0, end: 2}, {start: 4, end: 4}, {start: 7, end: 9}] (0-indexed)
 */
function parseRanges(input, maxPages) {
    if (!input.trim()) {
        // If empty, extract all pages individually
        return Array.from({length: maxPages}, (_, i) => ({start: i, end: i}));
    }

    const ranges = [];
    const parts = input.split(',').map(p => p.trim());

    for (const part of parts) {
        if (!part) continue;
        
        if (part.includes('-')) {
            const [startStr, endStr] = part.split('-');
            let start = parseInt(startStr) - 1;
            let end = parseInt(endStr) - 1;
            
            if (isNaN(start) || isNaN(end) || start < 0 || end >= maxPages || start > end) {
                throw new Error(`Invalid range: ${part}. Pages must be between 1 and ${maxPages}.`);
            }
            ranges.push({start, end});
        } else {
            let page = parseInt(part) - 1;
            if (isNaN(page) || page < 0 || page >= maxPages) {
                throw new Error(`Invalid page number: ${part}. Pages must be between 1 and ${maxPages}.`);
            }
            ranges.push({start: page, end: page});
        }
    }
    return ranges;
}

async function processSplit() {
    if (!splitFile) return;

    let ranges;
    try {
        ranges = parseRanges(splitRangesInput.value, splitFile.pageCount);
    } catch (e) {
        showAlert(e.message, 'warning');
        return;
    }

    if (ranges.length === 0) {
        showAlert('Please enter valid page ranges to split.', 'warning');
        return;
    }

    try {
        setLoading(splitBtn, splitProgress, splitProgressBar, true);
        updateProgress(splitProgressBar, 10);

        const { PDFDocument } = PDFLib;
        const sourcePdf = await PDFDocument.load(splitFile.arrayBuffer);
        
        const generatedPdfs = [];

        // If it's a single combined range extraction, output one PDF.
        // If multiple distinct ranges or individual pages, output a ZIP.
        // Let's create a separate PDF for EACH range specified.
        
        for (let i = 0; i < ranges.length; i++) {
            const range = ranges[i];
            const newPdf = await PDFDocument.create();
            
            // Generate array of indices for this range
            const indices = [];
            for (let p = range.start; p <= range.end; p++) {
                indices.push(p);
            }
            
            const copiedPages = await newPdf.copyPages(sourcePdf, indices);
            copiedPages.forEach((page) => newPdf.addPage(page));
            
            const pdfBytes = await newPdf.save();
            const rangeStr = range.start === range.end ? `${range.start + 1}` : `${range.start + 1}-${range.end + 1}`;
            generatedPdfs.push({
                name: `${splitFile.name.replace('.pdf', '')}_part_${rangeStr}.pdf`,
                bytes: pdfBytes
            });
            
            updateProgress(splitProgressBar, 10 + ((i + 1) / ranges.length) * 70);
        }

        updateProgress(splitProgressBar, 90);

        if (generatedPdfs.length === 1) {
            // Download as single PDF
            downloadBlob(generatedPdfs[0].bytes, generatedPdfs[0].name, 'application/pdf');
        } else {
            // Download as ZIP
            const zip = new JSZip();
            generatedPdfs.forEach(pdf => {
                zip.file(pdf.name, pdf.bytes);
            });
            const zipBlob = await zip.generateAsync({type:"blob"});
            
            // Helper to download blob object directly
            const url = URL.createObjectURL(zipBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${splitFile.name.replace('.pdf', '')}_split.zip`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }

        updateProgress(splitProgressBar, 100);
        showAlert('PDF split successfully!', 'success');

    } catch (error) {
        console.error("Split error:", error);
        showAlert('Failed to split PDF. Ensure the file is not encrypted.', 'danger');
    } finally {
        setTimeout(() => setLoading(splitBtn, splitProgress, splitProgressBar, false), 1000);
    }
}

// --- Helpers ---

function setLoading(btn, progressContainer, progressBar, isLoading) {
    if (isLoading) {
        btn.disabled = true;
        const icon = btn.querySelector('i');
        if (icon) {
            icon.dataset.originalClass = icon.className;
            icon.className = 'spinner-border spinner-border-sm';
        }
        progressContainer.classList.remove('d-none');
        updateProgress(progressBar, 0);
    } else {
        btn.disabled = false;
        const icon = btn.querySelector('i');
        if (icon && icon.dataset.originalClass) {
            icon.className = icon.dataset.originalClass;
        }
        setTimeout(() => {
            progressContainer.classList.add('d-none');
            updateProgress(progressBar, 0);
        }, 500);
    }
}

function updateProgress(bar, percentage) {
    bar.style.width = `${percentage}%`;
}

function downloadBlob(data, filename, type) {
    const blob = new Blob([data], { type: type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
