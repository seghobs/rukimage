// DOM Elements
const promptInput = document.getElementById('prompt');
const modelSelect = document.getElementById('model');
const saveImageCheckbox = document.getElementById('saveImage');
const highQualityCheckbox = document.getElementById('highQuality');
const removeWatermarkCheckbox = document.getElementById('removeWatermark');
const useCustomSeedCheckbox = document.getElementById('useCustomSeed');
const customSeedInput = document.getElementById('customSeed');
const generateBtn = document.getElementById('generateBtn');
const loadingSection = document.getElementById('loadingSection');
const resultSection = document.getElementById('resultSection');
const generatedImage = document.getElementById('generatedImage');
const creationTime = document.getElementById('creationTime');
const usedModel = document.getElementById('usedModel');
const downloadBtn = document.getElementById('downloadBtn');
const shareBtn = document.getElementById('shareBtn');
const newImageBtn = document.getElementById('newImageBtn');
const imageGallery = document.getElementById('imageGallery');
const toastContainer = document.getElementById('toastContainer');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

// Modal Elements
const imageModal = document.getElementById('imageModal');
const modalImage = document.getElementById('modalImage');
const modalTitle = document.getElementById('modalTitle');
const modalPrompt = document.getElementById('modalPrompt');
const modalModel = document.getElementById('modalModel');
const modalTime = document.getElementById('modalTime');

// State
let currentImageData = null;
let generatedImages = [];

// Event Listeners
generateBtn.addEventListener('click', handleGenerateImage);
downloadBtn.addEventListener('click', handleDownload);
shareBtn.addEventListener('click', handleShare);
newImageBtn.addEventListener('click', handleNewImage);
clearHistoryBtn.addEventListener('click', handleClearHistory);

// Modal event listeners
document.addEventListener('DOMContentLoaded', () => {
    // Modal overlay click
    const modalOverlay = document.querySelector('.modal-overlay');
    if (modalOverlay) {
        modalOverlay.addEventListener('click', window.closeImageModal);
    }
    
    // Modal close button
    const modalCloseBtn = document.querySelector('.modal-close-btn');
    if (modalCloseBtn) {
        modalCloseBtn.addEventListener('click', window.closeImageModal);
    }
    
    // Modal download button
    const modalDownloadBtn = document.querySelector('.modal-btn.download-btn');
    if (modalDownloadBtn) {
        modalDownloadBtn.addEventListener('click', window.downloadModalImage);
    }
    
    // Modal share button
    const modalShareBtn = document.querySelector('.modal-btn.share-btn');
    if (modalShareBtn) {
        modalShareBtn.addEventListener('click', window.shareModalImage);
    }
    
    // Modal close button (footer)
    const modalCloseFooterBtn = document.querySelector('.modal-btn.close-btn');
    if (modalCloseFooterBtn) {
        modalCloseFooterBtn.addEventListener('click', window.closeImageModal);
    }
});

// Seed checkbox event listener
useCustomSeedCheckbox.addEventListener('change', function() {
    customSeedInput.disabled = !this.checked;
    if (this.checked) {
        customSeedInput.focus();
        // Rastgele seed değeri öner
        customSeedInput.value = Math.floor(Math.random() * 1000000);
    } else {
        customSeedInput.value = '';
    }
});

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadGeneratedImages();
    showToast('Rukimage AI Görüntü Oluşturucuya hoş geldiniz!', 'info');
});

// Main function to generate image
async function handleGenerateImage() {
    const prompt = promptInput.value.trim();
    const model = modelSelect.value;
    const saveImage = saveImageCheckbox.checked;
    const highQuality = highQualityCheckbox.checked;
    const removeWatermark = removeWatermarkCheckbox.checked;

    if (!prompt) {
        showToast('Lütfen bir görüntü açıklaması girin!', 'error');
        promptInput.focus();
        return;
    }

    // Show loading
    showLoading();
    
    try {
        // Simulate loading steps
        simulateLoadingSteps();
        
        // Call API
        const imageData = await generateImage(prompt, model, saveImage, highQuality, removeWatermark);
        
        // Hide loading and show result
        hideLoading();
        showResult(imageData);
        
        // Add to gallery
        addToGallery(imageData);
        
        showToast('Görüntü başarıyla oluşturuldu!', 'success');
        
    } catch (error) {
        hideLoading();
        showToast(`Hata: ${error.message}`, 'error');
        console.error('Image generation error:', error);
    }
}

// API call to generate image
async function generateImage(prompt, model, saveImage, highQuality, removeWatermark) {
    const apiUrl = '/api/generate-image';
    
    // Watermark kaldırma seçeneğine göre prompt'u ayarla
    let enhancedPrompt = prompt;
    if (removeWatermark) {
        enhancedPrompt = `${prompt}, no watermark, no text, no logo, no signature, no branding, clean image, professional quality, pure art`;
    }
    
    const requestData = {
        prompt: enhancedPrompt,
        model: model,
        save: saveImage,
        highQuality: highQuality
    };

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Görüntü oluşturulamadı');
        }

        const data = await response.json();
        return {
            ...data,
            prompt: prompt,
            model: model,
            timestamp: new Date(),
            id: Date.now()
        };

    } catch (error) {
        throw new Error(`API hatası: ${error.message}`);
    }
}

// Show loading section
function showLoading() {
    loadingSection.classList.remove('hidden');
    resultSection.classList.add('hidden');
    generateBtn.disabled = true;
    generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Oluşturuluyor...';
}

// Hide loading section
function hideLoading() {
    loadingSection.classList.add('hidden');
    generateBtn.disabled = false;
    generateBtn.innerHTML = '<i class="fas fa-wand-magic-sparkles"></i> Görüntü Oluştur';
}

// Simulate loading steps
function simulateLoadingSteps() {
    const steps = document.querySelectorAll('.step');
    let currentStep = 0;

    const stepInterval = setInterval(() => {
        if (currentStep < steps.length) {
            // Remove active from all steps
            steps.forEach(step => step.classList.remove('active'));
            
            // Add active to current step
            if (currentStep < steps.length) {
                steps[currentStep].classList.add('active');
            }
            
            currentStep++;
        } else {
            clearInterval(stepInterval);
        }
    }, 1500);
}

// Show result section
function showResult(imageData) {
    currentImageData = imageData;
    
    // Set image source - öncelik sırası: imageDataUrl > image > proxy > imageUrl
    if (imageData.imageDataUrl) {
        // En iyi seçenek: hazır data URL
        generatedImage.src = imageData.imageDataUrl;
    } else if (imageData.image) {
        // Base64 verisi varsa data URL oluştur
        generatedImage.src = `data:image/jpeg;base64,${imageData.image}`;
    } else if (imageData.imageUrl) {
        // Proxy üzerinden yükle (CORS sorunlarını çözer)
        const proxyUrl = `/api/proxy-image?url=${encodeURIComponent(imageData.imageUrl)}`;
        generatedImage.src = proxyUrl;
    }
    
    // Görüntü yükleme hatalarını yakala
    generatedImage.onerror = function() {
        console.error('Görüntü yüklenemedi:', imageData);
        showToast('Görüntü yüklenirken hata oluştu', 'error');
        
        // Fallback: placeholder göster
        this.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjhmOWZhIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkfDvHJuw7x0w5wgZ8O2c3RlcsOmbGVtZWRpPC90ZXh0Pjwvc3ZnPg==';
    };
    
    // Görüntü yüklendiğinde
    generatedImage.onload = function() {
        console.log('Görüntü başarıyla yüklendi');
    };
    
    // Set metadata
    creationTime.textContent = formatDate(imageData.timestamp);
    usedModel.textContent = getModelDisplayName(imageData.model);
    
    // Show result section
    resultSection.classList.remove('hidden');
    
    // Scroll to result
    resultSection.scrollIntoView({ behavior: 'smooth' });
}

// Handle download
function handleDownload() {
    if (!currentImageData) return;
    
    try {
        const link = document.createElement('a');
        link.href = generatedImage.src;
        link.download = `rukimage_ai_${Date.now()}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showToast('Görüntü indiriliyor...', 'success');
    } catch (error) {
        showToast('İndirme hatası!', 'error');
    }
}

// Handle share
function handleShare() {
    if (!currentImageData) return;
    
    if (navigator.share) {
        navigator.share({
            title: 'Rukimage AI Görüntüsü',
            text: `"${currentImageData.prompt}" - ${getModelDisplayName(currentImageData.model)} ile oluşturuldu`,
            url: window.location.href
        }).then(() => {
            showToast('Paylaşıldı!', 'success');
        }).catch(() => {
            showToast('Paylaşım iptal edildi', 'info');
        });
    } else {
        // Fallback: copy to clipboard
        const shareText = `"${currentImageData.prompt}" - ${getModelDisplayName(currentImageData.model)} ile oluşturuldu`;
        navigator.clipboard.writeText(shareText).then(() => {
            showToast('Metin panoya kopyalandı!', 'success');
        }).catch(() => {
            showToast('Paylaşım desteklenmiyor', 'error');
        });
    }
}

// Handle new image
function handleNewImage() {
    resultSection.classList.add('hidden');
    promptInput.value = '';
    promptInput.focus();
    showToast('Yeni görüntü oluşturmaya hazır!', 'info');
}

// Handle clear history
function handleClearHistory() {
    // Onay dialog'u göster
    if (confirm('Tüm görüntü geçmişi ve tarayıcı verileri silinecek. Bu işlem geri alınamaz. Devam etmek istiyor musunuz?')) {
        try {
                    // localStorage'dan galeri verilerini temizle
        localStorage.removeItem('rukimage_gallery');
            
            // Generated images array'ini temizle
            generatedImages = [];
            
            // Gallery display'i güncelle
            updateGalleryDisplay();
            
            // Result section'ı gizle
            resultSection.classList.add('hidden');
            
            // Form'u temizle
            promptInput.value = '';
            modelSelect.value = 'flux';
            saveImageCheckbox.checked = false;
            highQualityCheckbox.checked = false;
            useCustomSeedCheckbox.checked = false;
            customSeedInput.value = '';
            customSeedInput.disabled = true;
            
            // Toast mesajı göster
            showToast('Tüm geçmiş başarıyla temizlendi!', 'success');
            
            // Console'a log
            console.log('History cleared successfully');
            
        } catch (error) {
            console.error('Error clearing history:', error);
            showToast('Geçmiş temizlenirken hata oluştu!', 'error');
        }
    }
}

// Add image to gallery
function addToGallery(imageData) {
    generatedImages.unshift(imageData);
    
    // Keep only last 10 images
    if (generatedImages.length > 10) {
        generatedImages = generatedImages.slice(0, 10);
    }
    
    // Save to localStorage
    localStorage.setItem('rukimage_gallery', JSON.stringify(generatedImages));
    
    // Update gallery display
    updateGalleryDisplay();
}

// Load generated images from localStorage
function loadGeneratedImages() {
    const saved = localStorage.getItem('rukimage_gallery');
    if (saved) {
        try {
            generatedImages = JSON.parse(saved);
            updateGalleryDisplay();
        } catch (error) {
            console.error('Error loading gallery:', error);
        }
    }
}

// Update gallery display
function updateGalleryDisplay() {
    if (generatedImages.length === 0) {
        imageGallery.innerHTML = `
            <div class="gallery-placeholder">
                <i class="fas fa-images"></i>
                <p>Henüz görüntü oluşturulmadı</p>
                <span>İlk görüntünüzü oluşturmak için yukarıdaki formu kullanın</span>
            </div>
        `;
        return;
    }

    imageGallery.innerHTML = generatedImages.map(img => {
        let imageSrc;
        if (img.imageDataUrl) {
            imageSrc = img.imageDataUrl;
        } else if (img.image) {
            imageSrc = `data:image/jpeg;base64,${img.image}`;
        } else if (img.imageUrl) {
            // Proxy üzerinden yükle
            imageSrc = `/api/proxy-image?url=${encodeURIComponent(img.imageUrl)}`;
        }
        
        return `
            <div class="gallery-item" data-image-id="${img.id}">
                <img src="${imageSrc}" 
                     alt="${img.prompt}"
                     onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjhmOWZhIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMiIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkfDvHJuw7x0w5wgZ8O2c3RlcsOmbGVtZTwvdGV4dD48L3N2Zz4='">
                <div class="gallery-item-overlay">
                    <div class="gallery-item-info">
                        <p class="gallery-prompt">${truncateText(img.prompt, 30)}</p>
                        <span class="gallery-model">${getModelDisplayName(img.model)}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    // Add click event listeners to gallery items
    const galleryItems = imageGallery.querySelectorAll('.gallery-item');
    galleryItems.forEach(item => {
        item.addEventListener('click', function() {
            const imageId = this.getAttribute('data-image-id');
            if (imageId) {
                window.viewImage(imageId);
            }
        });
    });
}

// View image in gallery - Global scope'ta tanımla
window.viewImage = function(imageId) {
    console.log('viewImage called with ID:', imageId);
    const image = generatedImages.find(img => img.id == imageId);
    console.log('Found image:', image);
    if (image) {
        console.log('Opening modal for image:', image);
        window.openImageModal(image);
    } else {
        console.error('Image not found for ID:', imageId);
    }
}

// Open image modal - Global scope'ta tanımla
window.openImageModal = function(imageData) {
    console.log('openImageModal called with:', imageData);
    
    // Set modal content
    modalImage.src = imageData.imageDataUrl || 
                    (imageData.image ? `data:image/jpeg;base64,${imageData.image}` : '') ||
                    (imageData.imageUrl ? `/api/proxy-image?url=${encodeURIComponent(imageData.imageUrl)}` : '');
    
    modalPrompt.textContent = imageData.prompt;
    modalModel.textContent = getModelDisplayName(imageData.model);
    modalTime.textContent = formatDate(imageData.imageData?.timestamp || imageData.timestamp);
    
    // Set current image data for modal actions
    currentImageData = imageData;
    
    // Show modal
    imageModal.classList.remove('hidden');
    console.log('Modal should be visible now');
    
    // Prevent body scroll
    document.body.style.overflow = 'hidden';
    
    // Focus modal for keyboard navigation
    imageModal.focus();
}

// Close image modal - Global scope'ta tanımla
window.closeImageModal = function() {
    console.log('closeImageModal called');
    imageModal.classList.add('hidden');
    document.body.style.overflow = '';
    
    // Clear modal content
    modalImage.src = '';
    modalPrompt.textContent = '';
    modalModel.textContent = '';
    modalTime.textContent = '';
    console.log('Modal should be hidden now');
}

// Download image from modal - Global scope'ta tanımla
window.downloadModalImage = function() {
    if (!currentImageData) return;
    
    try {
        const link = document.createElement('a');
        link.href = modalImage.src;
        link.download = `rukimage_ai_${Date.now()}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showToast('Görüntü indiriliyor...', 'success');
    } catch (error) {
        showToast('İndirme hatası!', 'error');
    }
}

// Share image from modal - Global scope'ta tanımla
window.shareModalImage = function() {
    if (!currentImageData) return;
    
    if (navigator.share) {
        navigator.share({
            title: 'Rukimage AI Görüntüsü',
            text: `"${currentImageData.prompt}" - ${getModelDisplayName(currentImageData.model)} ile oluşturuldu`,
            url: window.location.href
        }).then(() => {
            showToast('Paylaşıldı!', 'success');
        }).catch(() => {
            showToast('Paylaşım iptal edildi', 'info');
        });
    } else {
        // Fallback: copy to clipboard
        const shareText = `"${currentImageData.prompt}" - ${getModelDisplayName(currentImageData.model)} ile oluşturuldu`;
        navigator.clipboard.writeText(shareText).then(() => {
            showToast('Metin panoya kopyalandı!', 'success');
        }).catch(() => {
            showToast('Paylaşım desteklenmiyor', 'error');
        });
    }
}

// Utility functions
function formatDate(date) {
    if (typeof date === 'string') {
        date = new Date(date);
    }
    return date.toLocaleString('tr-TR');
}

function getModelDisplayName(model) {
    const modelNames = {
        'flux': 'Flux (Genel)',
        'flux-realism': 'Flux Realism',
        'flux-cablyai': 'Flux CablyAI',
        'flux-anime': 'Flux Anime',
        'flux-3d': 'Flux 3D',
        'any-dark': 'Any Dark',
        'flux-pro': 'Flux Pro',
        'turbo': 'Turbo'
    };
    return modelNames[model] || model;
}

function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

// Toast notification system
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = getToastIcon(type);
    
    toast.innerHTML = `
        <i class="fas ${icon}"></i>
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 5000);
    
    // Remove on click
    toast.addEventListener('click', () => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    });
}

function getToastIcon(type) {
    const icons = {
        'success': 'fa-check-circle',
        'error': 'fa-exclamation-circle',
        'info': 'fa-info-circle',
        'warning': 'fa-exclamation-triangle'
    };
    return icons[type] || 'fa-info-circle';
}



// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter to generate
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleGenerateImage();
    }
    
    // Escape to close modal or clear form
    if (e.key === 'Escape') {
        if (!imageModal.classList.contains('hidden')) {
            window.closeImageModal();
        } else {
            promptInput.value = '';
            promptInput.focus();
        }
    }
});

// Auto-resize textarea
promptInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = this.scrollHeight + 'px';
});

// Form validation
promptInput.addEventListener('input', function() {
    const isValid = this.value.trim().length > 0;
    generateBtn.disabled = !isValid;
    
    if (isValid) {
        generateBtn.style.opacity = '1';
    } else {
        generateBtn.style.opacity = '0.6';
    }
});

// Initialize form state
promptInput.dispatchEvent(new Event('input'));
