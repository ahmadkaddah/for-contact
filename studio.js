document.addEventListener('DOMContentLoaded', () => {
    initStudio();
    updateFooterDate();
});

// Firebase web config identifies the project; it is not a secret.
// Real protection comes from Firebase Auth + Realtime Database / Storage rules
// (see FIREBASE_SECURITY_SETUP.md). Never put an admin password in this file.
const firebaseConfig = {
    apiKey: "AIzaSyBmFFKL9k_FwSgl9CwOIlDa44UYgXs1YWc",
    authDomain: "forportfolio-12e53.firebaseapp.com",
    databaseURL: "https://forportfolio-12e53-default-rtdb.firebaseio.com",
    projectId: "forportfolio-12e53",
    storageBucket: "forportfolio-12e53.firebasestorage.app",
    messagingSenderId: "591432636",
    appId: "1:591432636:web:0d18618bb760f25529b9b9",
    measurementId: "G-01HJRPCM28"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();
const auth = firebase.auth();
const storage = firebase.storage();

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1600;
const ALLOWED_IMAGE_HOSTS = [
    'res.cloudinary.com',
    'firebasestorage.googleapis.com',
    'storage.googleapis.com'
];

let currentImages = [];
let currentImageIndex = 0;
let isAdminLoggedIn = false;
let galleryLoaded = false;
let scrollObserver;

function initStudio() {
    const savedLang = localStorage.getItem('language') || 'ar';
    document.documentElement.setAttribute('lang', savedLang);

    setupScrollObserver();
    setupAuthListener();
    loadGallery();
    setupEventListeners();
    setupGalleryListeners();
    initLanguageToggle();
}

function setupAuthListener() {
    auth.onAuthStateChanged((user) => {
        isAdminLoggedIn = Boolean(user);
        document.body.classList.toggle('is-admin', isAdminLoggedIn);
        if (isAdminLoggedIn) {
            showAdminControls();
        } else {
            showLoginButton();
        }
        if (galleryLoaded) displayGallery(currentImages);
    });
}

function showLoginButton() {
    const adminLoginBtn = document.getElementById('adminLoginBtn');
    const uploadSection = document.getElementById('uploadSection');
    if (adminLoginBtn) adminLoginBtn.style.display = 'block';
    if (uploadSection) uploadSection.style.display = 'none';
}

function showAdminControls() {
    const adminLoginBtn = document.getElementById('adminLoginBtn');
    const uploadSection = document.getElementById('uploadSection');
    if (adminLoginBtn) adminLoginBtn.style.display = 'none';
    if (uploadSection) uploadSection.style.display = 'block';
}

function setupEventListeners() {
    const adminLoginBtn = document.getElementById('adminLoginBtn');
    const loginModal = document.getElementById('loginModal');
    const loginClose = document.querySelector('.login-close');
    const loginSubmitBtn = document.getElementById('loginSubmitBtn');
    const passwordToggle = document.getElementById('passwordToggle');
    const adminEmail = document.getElementById('adminEmail');
    const adminPassword = document.getElementById('adminPassword');
    const imageUpload = document.getElementById('imageUpload');
    const logoutBtn = document.getElementById('logoutBtn');

    const closeLogin = () => {
        if (loginModal) loginModal.style.display = 'none';
        const loginError = document.getElementById('loginError');
        if (loginError) loginError.style.display = 'none';
        if (adminPassword) adminPassword.value = '';
    };

    if (adminLoginBtn) {
        adminLoginBtn.addEventListener('click', () => {
            if (loginModal) loginModal.style.display = 'block';
            if (adminEmail) adminEmail.focus();
        });
    }
    if (loginClose) loginClose.addEventListener('click', closeLogin);
    if (loginSubmitBtn) loginSubmitBtn.addEventListener('click', handleLogin);
    [adminEmail, adminPassword].forEach((input) => {
        if (input) input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleLogin();
        });
    });
    if (passwordToggle && adminPassword) {
        passwordToggle.addEventListener('click', () => {
            const show = adminPassword.getAttribute('type') === 'password';
            adminPassword.setAttribute('type', show ? 'text' : 'password');
            const icon = passwordToggle.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-eye', show);
                icon.classList.toggle('fa-eye-slash', !show);
            }
        });
    }
    if (imageUpload) imageUpload.addEventListener('change', handleImageUpload);
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            try { await auth.signOut(); } catch (error) { /* UI updates via auth listener */ }
        });
    }
    if (loginModal) {
        loginModal.addEventListener('click', (e) => {
            if (e.target === loginModal) closeLogin();
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        closeLogin();
        const imageModal = document.getElementById('imageModal');
        if (imageModal) imageModal.style.display = 'none';
    });
}

async function handleLogin() {
    const adminEmail = document.getElementById('adminEmail');
    const adminPassword = document.getElementById('adminPassword');
    const loginError = document.getElementById('loginError');
    const loginModal = document.getElementById('loginModal');
    const loginSubmitBtn = document.getElementById('loginSubmitBtn');
    const email = adminEmail ? adminEmail.value.trim() : '';
    const password = adminPassword ? adminPassword.value : '';

    if (!email || !password) {
        if (loginError) loginError.style.display = 'flex';
        return;
    }
    if (loginSubmitBtn) loginSubmitBtn.disabled = true;
    try {
        await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
        await auth.signInWithEmailAndPassword(email, password);
        if (loginModal) loginModal.style.display = 'none';
        if (adminPassword) adminPassword.value = '';
        if (loginError) loginError.style.display = 'none';
    } catch (error) {
        if (loginError) loginError.style.display = 'flex';
        if (adminPassword) adminPassword.value = '';
    } finally {
        if (loginSubmitBtn) loginSubmitBtn.disabled = false;
    }
}

function setupGalleryListeners() {
    const galleryClose = document.querySelector('.gallery-close');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const imageModal = document.getElementById('imageModal');

    if (galleryClose) {
        galleryClose.addEventListener('click', () => {
            if (imageModal) imageModal.style.display = 'none';
        });
    }
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (currentImageIndex > 0) {
                currentImageIndex--;
                updateModalImage();
            }
        });
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (currentImageIndex < currentImages.length - 1) {
                currentImageIndex++;
                updateModalImage();
            }
        });
    }
    if (imageModal) {
        imageModal.addEventListener('click', (e) => {
            if (e.target === imageModal) imageModal.style.display = 'none';
        });
    }
}

async function handleImageUpload(event) {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    if (!auth.currentUser) {
        showErrorMessage('سجّل الدخول أولاً قبل رفع الصور.');
        event.target.value = '';
        return;
    }

    const uploadInfo = document.getElementById('uploadInfo');
    if (uploadInfo) {
        uploadInfo.style.display = 'flex';
        uploadInfo.style.justifyContent = 'center';
    }

    let successCount = 0;
    try {
        for (const file of files) {
            await uploadImage(file);
            successCount++;
        }
        if (successCount > 0) showSuccessMessage(successCount);
    } catch (error) {
        showErrorMessage('فشل رفع الصور. تأكد أنك مسجل الدخول وأن قواعد Firebase مضبوطة.');
    } finally {
        if (uploadInfo) uploadInfo.style.display = 'none';
        event.target.value = '';
    }
}

async function uploadImage(file) {
    if (!file.type.startsWith('image/')) {
        throw new Error('Only image files are allowed.');
    }
    if (file.size > MAX_UPLOAD_BYTES) {
        throw new Error('Image is larger than 10MB.');
    }

    const prepared = await prepareImage(file);
    const extension = prepared.type === 'image/webp' ? 'webp'
        : prepared.type === 'image/png' ? 'png'
        : prepared.type === 'image/gif' ? 'gif' : 'jpg';
    const random = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
    const storageRef = storage.ref(`studio/${Date.now()}-${random}.${extension}`);
    await storageRef.put(prepared, { contentType: prepared.type });
    const url = await storageRef.getDownloadURL();

    try {
        await db.ref('gallery/images').push({
            url,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });
    } catch (error) {
        try { await storageRef.delete(); } catch (cleanupError) { /* avoid orphan if possible */ }
        throw error;
    }
}

// Shrink large photos in the browser before upload to save space and bandwidth.
// GIFs are kept as-is so animation is not lost.
async function prepareImage(file) {
    if (file.type === 'image/gif' || !window.createImageBitmap) return file;
    try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
        if (scale === 1 && file.size < 800 * 1024) {
            bitmap.close();
            return file;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82));
        return blob || file;
    } catch (error) {
        return file;
    }
}

function isAllowedImageUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && ALLOWED_IMAGE_HOSTS.includes(url.hostname);
    } catch (error) {
        return false;
    }
}

function loadGallery() {
    const galleryContainer = document.getElementById('galleryContainer');
    if (!galleryContainer) return;

    showSkeletons(galleryContainer, 6);

    db.ref('gallery/images').orderByChild('timestamp').once('value', (snapshot) => {
        const images = [];
        if (snapshot.exists()) {
            snapshot.forEach((childSnapshot) => {
                const imageData = childSnapshot.val();
                if (imageData && isAllowedImageUrl(imageData.url)) {
                    images.push({
                        id: childSnapshot.key,
                        url: imageData.url,
                        timestamp: imageData.timestamp || 0
                    });
                }
            });
        }
        currentImages = shuffleArray(images);
        galleryLoaded = true;
        updateGalleryStats(currentImages);
        displayGallery(currentImages);
    }, () => {
        galleryLoaded = true;
        showGalleryMessage('حدث خطأ في تحميل الصور.', 'Error loading images.');
    });

    db.ref('gallery/images').on('child_added', (snapshot) => {
        if (!galleryLoaded) return;
        const imageData = snapshot.val();
        if (!imageData || !isAllowedImageUrl(imageData.url)) return;
        if (!currentImages.some((img) => img.id === snapshot.key)) {
            currentImages.unshift({ id: snapshot.key, url: imageData.url, timestamp: imageData.timestamp || 0 });
            updateGalleryStats(currentImages);
            displayGallery(currentImages);
        }
    });

    db.ref('gallery/images').on('child_removed', (snapshot) => {
        currentImages = currentImages.filter((img) => img.id !== snapshot.key);
        updateGalleryStats(currentImages);
        if (galleryLoaded) displayGallery(currentImages);
    });
}

function showSkeletons(container, count) {
    container.textContent = '';
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
        const skeleton = document.createElement('div');
        skeleton.className = 'gallery-item skeleton-card';
        fragment.appendChild(skeleton);
    }
    container.appendChild(fragment);
}

function showGalleryMessage(arText, enText) {
    const galleryContainer = document.getElementById('galleryContainer');
    if (!galleryContainer) return;
    galleryContainer.textContent = '';
    const box = document.createElement('div');
    box.className = 'empty-gallery';
    const icon = document.createElement('i');
    icon.className = 'fas fa-images';
    icon.setAttribute('aria-hidden', 'true');
    const ar = document.createElement('p');
    ar.dataset.lang = 'ar';
    ar.textContent = arText;
    const en = document.createElement('p');
    en.dataset.lang = 'en';
    en.textContent = enText;
    box.append(icon, ar, en);
    galleryContainer.appendChild(box);
    applyLanguageVisibility();
}

function updateGalleryStats(images) {
    const statsContainer = document.getElementById('galleryStats');
    if (!statsContainer) return;

    if (images.length > 0) {
        statsContainer.style.display = 'flex';
        document.getElementById('totalImages').textContent = images.length;
        const timestamps = images.map((img) => img.timestamp).filter(Boolean);
        if (timestamps.length > 0) {
            const currentLang = document.documentElement.getAttribute('lang') || 'ar';
            document.getElementById('lastUpdate').textContent = new Date(Math.max(...timestamps))
                .toLocaleDateString(currentLang === 'ar' ? 'ar-JO' : 'en-GB',
                    { year: 'numeric', month: 'short', day: 'numeric' });
        }
    } else {
        statsContainer.style.display = 'none';
    }
}

function optimizedImageUrl(url) {
    if (url.includes('res.cloudinary.com') && url.includes('/upload/') && !url.includes('f_auto,q_auto')) {
        return url.replace('/upload/', '/upload/f_auto,q_auto,w_600/');
    }
    return url;
}

function displayGallery(images) {
    const galleryContainer = document.getElementById('galleryContainer');
    if (!galleryContainer) return;

    if (images.length === 0) {
        showGalleryMessage('لا توجد صور في المعرض بعد', 'No images in gallery yet');
        return;
    }

    const fragment = document.createDocumentFragment();

    images.forEach((image, index) => {
        const imageCard = document.createElement('div');
        imageCard.className = 'gallery-item scroll-reveal img-loading';
        imageCard.tabIndex = 0;

        const inner = document.createElement('div');
        inner.className = 'gallery-item-inner';
        const front = document.createElement('div');
        front.className = 'gallery-item-front';
        const back = document.createElement('div');
        back.className = 'gallery-item-back';

        const url = optimizedImageUrl(image.url);
        const img = document.createElement('img');
        img.dataset.src = url;
        img.alt = 'صورة من الاستديو';
        img.className = 'lazy-img';
        img.decoding = 'async';
        front.appendChild(img);

        const expandBtn = document.createElement('button');
        expandBtn.type = 'button';
        expandBtn.className = 'expand-image-btn';
        expandBtn.setAttribute('aria-label', 'تكبير الصورة');
        const expandIcon = document.createElement('i');
        expandIcon.className = 'fas fa-expand';
        expandIcon.setAttribute('aria-hidden', 'true');
        expandBtn.appendChild(expandIcon);
        expandBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            currentImageIndex = index;
            showImageModal(image.url);
        });
        front.appendChild(expandBtn);

        if (isAdminLoggedIn) {
            const deleteBtn = document.createElement('button');
            deleteBtn.type = 'button';
            deleteBtn.className = 'delete-image-btn';
            deleteBtn.setAttribute('aria-label', 'حذف الصورة');
            const deleteIcon = document.createElement('i');
            deleteIcon.className = 'fas fa-trash';
            deleteIcon.setAttribute('aria-hidden', 'true');
            deleteBtn.appendChild(deleteIcon);
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm('هل أنت متأكد من حذف هذه الصورة؟')) deleteImage(image);
            });
            front.appendChild(deleteBtn);
        }

        const flipHint = document.createElement('div');
        flipHint.className = 'flip-hint';
        const infoIcon = document.createElement('i');
        infoIcon.className = 'fas fa-info';
        infoIcon.setAttribute('aria-hidden', 'true');
        flipHint.appendChild(infoIcon);
        front.appendChild(flipHint);

        const backContent = document.createElement('div');
        backContent.className = 'back-content';
        const backIcon = document.createElement('i');
        backIcon.className = 'fas fa-info-circle';
        backIcon.setAttribute('aria-hidden', 'true');
        backContent.appendChild(backIcon);
        backContent.appendChild(detailRow('التاريخ:', 'Date:',
            new Date(image.timestamp || Date.now()).toLocaleDateString('en-GB')));
        const sizeValue = detailRow('الحجم:', 'Size:', '...');
        sizeValue.querySelector('.detail-value').classList.add('image-size');
        backContent.appendChild(sizeValue);
        back.appendChild(backContent);

        inner.append(front, back);
        imageCard.appendChild(inner);

        const toggleFlip = () => {
            const wasFlipped = imageCard.classList.contains('flipped');
            document.querySelectorAll('.gallery-item.flipped').forEach((card) => {
                if (card !== imageCard) card.classList.remove('flipped');
            });
            imageCard.classList.toggle('flipped');
            if (!wasFlipped && !imageCard.dataset.sizeLoaded) {
                const sizeEl = imageCard.querySelector('.image-size');
                fetch(url, { method: 'HEAD' })
                    .then((response) => {
                        const size = response.headers.get('content-length');
                        if (sizeEl) sizeEl.textContent = size ? formatBytes(size) : 'Unknown';
                        imageCard.dataset.sizeLoaded = 'true';
                    })
                    .catch(() => {
                        if (sizeEl) sizeEl.textContent = 'Unknown';
                        imageCard.dataset.sizeLoaded = 'true';
                    });
            }
        };
        imageCard.addEventListener('click', toggleFlip);
        imageCard.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleFlip();
            }
        });

        fragment.appendChild(imageCard);
    });

    galleryContainer.textContent = '';
    galleryContainer.appendChild(fragment);
    applyLanguageVisibility();

    if (scrollObserver) {
        galleryContainer.querySelectorAll('.gallery-item').forEach((card) => scrollObserver.observe(card));
    }
}

function detailRow(arLabel, enLabel, value) {
    const row = document.createElement('div');
    row.className = 'detail-row';
    const label = document.createElement('span');
    label.className = 'detail-label';
    const ar = document.createElement('span');
    ar.dataset.lang = 'ar';
    ar.textContent = arLabel;
    const en = document.createElement('span');
    en.dataset.lang = 'en';
    en.textContent = enLabel;
    label.append(ar, en);
    const val = document.createElement('span');
    val.className = 'detail-value';
    val.style.fontFamily = 'sans-serif';
    val.style.direction = 'ltr';
    val.textContent = value;
    row.append(label, val);
    return row;
}

function showImageModal(imageUrl) {
    const imageModal = document.getElementById('imageModal');
    const modalImage = document.getElementById('modalImage');
    if (!imageModal || !modalImage || !isAllowedImageUrl(imageUrl)) return;
    modalImage.src = imageUrl;
    modalImage.alt = 'صورة من الاستديو بحجم كبير';
    imageModal.style.display = 'block';
    updateModalNav();
}

function updateModalNav() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    if (prevBtn) prevBtn.style.display = currentImageIndex > 0 ? 'block' : 'none';
    if (nextBtn) nextBtn.style.display = currentImageIndex < currentImages.length - 1 ? 'block' : 'none';
}

function updateModalImage() {
    const modalImage = document.getElementById('modalImage');
    const image = currentImages[currentImageIndex];
    if (!modalImage || !image || !isAllowedImageUrl(image.url)) return;
    modalImage.src = image.url;
    updateModalNav();
}

async function deleteImage(image) {
    if (!auth.currentUser) {
        showErrorMessage('سجّل الدخول أولاً قبل حذف الصور.');
        return;
    }
    try {
        await db.ref(`gallery/images/${image.id}`).remove();
        // New uploads live in Firebase Storage; remove the file too.
        // Older Cloudinary files can only be removed from the Cloudinary console.
        if (image.url.includes('firebasestorage.googleapis.com') || image.url.includes('storage.googleapis.com')) {
            try { await storage.refFromURL(image.url).delete(); } catch (error) { /* entry already removed */ }
        }
    } catch (error) {
        showErrorMessage('حدث خطأ أثناء حذف الصورة.');
    }
}

function showSuccessMessage(count) {
    const message = document.createElement('div');
    message.className = 'upload-success-message';
    const icon = document.createElement('i');
    icon.className = 'fas fa-check-circle';
    icon.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    const currentLang = document.documentElement.getAttribute('lang') || 'ar';
    text.textContent = currentLang === 'ar'
        ? `تم رفع ${count} صورة بنجاح`
        : `Successfully uploaded ${count} image(s)`;
    message.append(icon, text);
    document.body.appendChild(message);
    setTimeout(() => message.classList.add('show'), 100);
    setTimeout(() => {
        message.classList.remove('show');
        setTimeout(() => message.remove(), 300);
    }, 3000);
}

function setupScrollObserver() {
    scrollObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                const img = entry.target.querySelector('img[data-src]');
                if (img) {
                    img.addEventListener('load', () => {
                        img.classList.add('loaded');
                        entry.target.classList.remove('img-loading');
                    }, { once: true });
                    img.addEventListener('error', () => {
                        entry.target.classList.remove('img-loading');
                    }, { once: true });
                    img.src = img.dataset.src;
                    img.removeAttribute('data-src');
                }
                entry.target.classList.add('active');
                observer.unobserve(entry.target);
            }
        });
    }, { root: null, rootMargin: '300px', threshold: 0.01 });
}

function showErrorMessage(text) {
    const errorMsg = document.createElement('div');
    errorMsg.className = 'upload-error-message';
    const icon = document.createElement('i');
    icon.className = 'fas fa-exclamation-circle';
    icon.setAttribute('aria-hidden', 'true');
    const span = document.createElement('span');
    span.textContent = text;
    errorMsg.append(icon, span);
    document.body.appendChild(errorMsg);
    setTimeout(() => errorMsg.classList.add('show'), 100);
    setTimeout(() => {
        errorMsg.classList.remove('show');
        setTimeout(() => errorMsg.remove(), 300);
    }, 4000);
}

function updateFooterDate(lang = 'ar') {
    const footerDateElement = document.getElementById('currentYear');
    if (!footerDateElement) return;
    const formattedDate = new Date().toLocaleDateString(
        lang === 'ar' ? 'ar-JO' : 'en-US',
        { year: 'numeric', month: 'long', day: 'numeric' }
    );
    footerDateElement.textContent = '';
    const line = document.createElement('div');
    line.append(document.createTextNode('Ahmad Kaddah'), document.createElement('br'),
        document.createTextNode(formattedDate));
    const madeIn = document.createElement('div');
    madeIn.className = 'made-in-container';
    const madeInText = document.createElement('span');
    madeInText.className = 'made-in-text';
    madeInText.textContent = lang === 'ar' ? 'صنع في سورية' : 'Made in Syria';
    const flag = document.createElement('span');
    flag.className = 'syrian-flag';
    madeIn.append(madeInText, flag);
    footerDateElement.append(line, madeIn);
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function applyLanguageVisibility() {
    const lang = document.documentElement.getAttribute('lang') || 'ar';
    document.querySelectorAll('[data-lang="ar"]').forEach((el) => {
        el.style.display = lang === 'ar' ? '' : 'none';
    });
    document.querySelectorAll('[data-lang="en"]').forEach((el) => {
        el.style.display = lang === 'en' ? '' : 'none';
    });
}

function initLanguageToggle() {
    const savedLang = localStorage.getItem('language') || 'ar';
    document.documentElement.setAttribute('lang', savedLang);
    applyLanguageVisibility();

    const langToggle = document.getElementById('langToggle');
    if (!langToggle) return;
    const langSpan = langToggle.querySelector('span');
    if (langSpan) langSpan.textContent = savedLang === 'ar' ? 'EN' : 'AR';

    langToggle.addEventListener('click', () => {
        const currentLang = document.documentElement.getAttribute('lang');
        const newLang = currentLang === 'ar' ? 'en' : 'ar';
        document.documentElement.setAttribute('lang', newLang);
        localStorage.setItem('language', newLang);
        updateFooterDate(newLang);
        updateGalleryStats(currentImages);
        if (langSpan) langSpan.textContent = newLang === 'ar' ? 'EN' : 'AR';
        applyLanguageVisibility();
    });
}

function formatBytes(bytes, decimals = 2) {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
