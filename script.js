document.addEventListener('DOMContentLoaded', () => {
    updateFooterDate();

    if (document.getElementById('langToggle')) {
        initLanguageToggle();
    }
    if (document.getElementById('typed-bio')) {
        typeWriter(document.getElementById('typed-bio'), 'Computer Networks and Cyber Security');
    }
    initCertificateViewer();
    initProjectsPage();
    initCertificatesPage();
    initQREnvelope();
});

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

function initLanguageToggle() {
    const langToggle = document.getElementById('langToggle');
    const translations = {
        ar: {
            instagram: 'انستغرام',
            twitter: 'تويتر',
            linkedin: 'لينكد إن',
            whatsapp: 'واتساب',
            telegram: 'تيليجرام',
            loveTest: 'هل تحبني',
            trustTest: 'هل تثق بي',
            funnyVid: 'اضحك شوي',
            github: 'جيتهاب',
            certificates: 'شهاداتي',
            projects: 'مشاريعي',
            studio: 'الاستديو'
        },
        en: {
            instagram: 'Instagram',
            twitter: 'Twitter',
            linkedin: 'LinkedIn',
            whatsapp: 'WhatsApp',
            telegram: 'Telegram',
            loveTest: 'Do U love me',
            trustTest: 'Do U trust me',
            funnyVid: 'Laugh a bit',
            github: 'GitHub',
            certificates: 'My Certificates',
            projects: 'My Projects',
            studio: 'Studio'
        }
    };

    let currentLang = 'ar';

    const savedLang = localStorage.getItem('language');
    if (savedLang) {
        currentLang = savedLang;
        document.documentElement.setAttribute('lang', currentLang);
        langToggle.querySelector('span').textContent = currentLang === 'ar' ? 'EN' : 'AR';
    }

    updateTexts(translations[currentLang], currentLang);

    langToggle.addEventListener('click', () => {
        currentLang = currentLang === 'ar' ? 'en' : 'ar';
        document.documentElement.setAttribute('lang', currentLang);
        langToggle.querySelector('span').textContent = currentLang === 'ar' ? 'EN' : 'AR';
        updateTexts(translations[currentLang], currentLang);
        updateFooterDate(currentLang);

        localStorage.setItem('language', currentLang);
    });
}

function updateTexts(texts, currentLang) {
    const devBanner = document.querySelector('.dev-banner');
    if (devBanner) {
        const arSpan = devBanner.querySelector('span[data-lang="ar"]');
        const enSpan = devBanner.querySelector('span[data-lang="en"]');
        if (arSpan && enSpan) {
            arSpan.style.display = currentLang === 'ar' ? 'block' : 'none';
            enSpan.style.display = currentLang === 'ar' ? 'none' : 'block';
        }
    }

    const buttons = document.querySelectorAll('.link-button');
    buttons.forEach(button => {
        if (button.href.includes('instagram')) button.childNodes[1].textContent = ` ${texts.instagram}`;
        if (button.href.includes('twitter')) button.childNodes[1].textContent = ` ${texts.twitter}`;
        if (button.href.includes('linkedin')) button.childNodes[1].textContent = ` ${texts.linkedin}`;
        if (button.href.includes('wa.me')) button.childNodes[1].textContent = ` ${texts.whatsapp}`;
        if (button.href.includes('t.me')) button.childNodes[1].textContent = ` ${texts.telegram}`;
        if (button.href.includes('github.com')) button.childNodes[1].textContent = ` ${texts.github}`;
        if (button.href.includes('certificates.html')) button.childNodes[1].textContent = ` ${texts.certificates}`;
        if (button.href.includes('projects.html')) button.childNodes[1].textContent = ` ${texts.projects}`;
        if (button.href.includes('studio.html')) {
            const arSpan = button.querySelector('span[data-lang="ar"]');
            const enSpan = button.querySelector('span[data-lang="en"]');
            if (currentLang === 'ar') {
                if (arSpan) arSpan.style.display = 'inline';
                if (enSpan) enSpan.style.display = 'none';
            } else {
                if (arSpan) arSpan.style.display = 'none';
                if (enSpan) enSpan.style.display = 'inline';
            }
        }
    });
    const questionButtons = document.querySelectorAll('.question-button');
    questionButtons.forEach(button => {
        const arSpan = button.querySelector('span[data-lang="ar"]');
        const enSpan = button.querySelector('span[data-lang="en"]');
        if (currentLang === 'ar') {
            arSpan.style.display = 'block';
            enSpan.style.display = 'none';
        } else {
            arSpan.style.display = 'none';
            enSpan.style.display = 'block';
        }
    });
}

function typeWriter(element, text, speed = 100) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        element.textContent = text;
        return;
    }
    let i = 0;
    element.textContent = '';
    function type() {
        if (i < text.length) {
            element.textContent = text.substring(0, i + 1);
            i++;
            setTimeout(type, speed);
        }
    }
    type();
}

function initCertificateViewer() {
    const modal = document.getElementById('certificateModal');
    const modalImg = document.getElementById('expandedCertificate');
    const closeBtn = document.getElementsByClassName('close')[0];
    const certificateImages = document.querySelectorAll('.certificate-image');

    if (!modal || !modalImg || !closeBtn || certificateImages.length === 0) {
        console.log('Certificate viewer elements not found');
        return;
    }

    certificateImages.forEach(img => {
        img.style.cursor = 'pointer';
        img.addEventListener('click', function () {
            modal.style.display = 'block';
            modalImg.src = this.src;
            modalImg.alt = this.alt || 'شهادة';
        });
    });

    closeBtn.addEventListener('click', function () {
        modal.style.display = 'none';
    });

    modal.addEventListener('click', function (event) {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') modal.style.display = 'none';
    });
}

function initCertificatesPage() {
    if (window.location.pathname.includes('certificates.html')) {
        const savedLang = localStorage.getItem('language') || 'ar';
        const htmlElement = document.documentElement;
        htmlElement.setAttribute('lang', savedLang);

        const certificatesTranslations = {
            ar: {
                backButton: 'العودة للصفحة الرئيسية',
                pageTitle: 'شهاداتي'
            },
            en: {
                backButton: 'Back to Home',
                pageTitle: 'My Certificates'
            }
        };

        const texts = certificatesTranslations[savedLang];

        document.querySelector('h1').textContent = texts.pageTitle;

        const backButton = document.querySelector('.back-button');
        if (backButton) {
            const icon = backButton.querySelector('i');
            backButton.textContent = '';
            backButton.appendChild(icon);
            backButton.appendChild(document.createTextNode(` ${texts.backButton}`));
        }

        updateFooterDate(savedLang);
    }
}

function initProjectsPage() {
    if (window.location.pathname.includes('projects.html')) {
        const savedLang = localStorage.getItem('language') || 'ar';
        const htmlElement = document.documentElement;
        htmlElement.setAttribute('lang', savedLang);

        const projectsTranslations = {
            ar: {
                backButton: 'العودة للصفحة الرئيسية',
                pageTitle: 'مشاريعي',
                viewCode: 'عرض الكود',
                viewProject: 'عرض المشروع'
            },
            en: {
                backButton: 'Back to Home',
                pageTitle: 'My Projects',
                viewCode: 'View Code',
                viewProject: 'View Project'
            }
        };

        const texts = projectsTranslations[savedLang];

        document.querySelector('h1').textContent = texts.pageTitle;

        const backButton = document.querySelector('.back-button');
        if (backButton) {
            const icon = backButton.querySelector('i');
            backButton.textContent = '';
            backButton.appendChild(icon);
            backButton.appendChild(document.createTextNode(` ${texts.backButton}`));
        }

        const projectLinks = document.querySelectorAll('.project-link');
        projectLinks.forEach(link => {
            const icon = link.querySelector('i');
            link.textContent = '';
            link.appendChild(icon);

            if (link.href.includes('github.com')) {
                link.appendChild(document.createTextNode(` ${texts.viewCode}`));
            } else {
                link.appendChild(document.createTextNode(` ${texts.viewProject}`));
            }
        });

        updateFooterDate(savedLang);
    }
}

function initQREnvelope() {
    const envelope = document.getElementById('envelope');
    if (!envelope) return;
    const toggle = () => {
        const isOpen = envelope.classList.toggle('open');
        envelope.setAttribute('aria-expanded', String(isOpen));
        if (isOpen && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            createPetals(envelope);
        }
    };
    envelope.addEventListener('click', toggle);
    envelope.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle();
        }
    });
}

function createPetals(parent) {
    const colors = ['#ff758c', '#ff7eb3', '#fad0c4', '#ff9a9e'];
    for (let i = 0; i < 20; i++) {
        const petal = document.createElement('div');
        petal.className = 'petal';

        const size = Math.random() * 12 + 8;
        petal.style.width = `${size}px`;
        petal.style.height = `${size}px`;

        petal.style.background = colors[Math.floor(Math.random() * colors.length)];

        petal.style.left = `${Math.random() * 80 + 10}%`;
        petal.style.top = `20%`;

        const sway = (Math.random() - 0.5) * 100;
        const rotation = Math.random() * 720 - 360;
        petal.style.setProperty('--sway', `${sway}px`);
        petal.style.setProperty('--rotation', `${rotation}deg`);

        const duration = Math.random() * 2 + 2;
        const delay = Math.random() * 0.5;
        petal.style.animation = `petal-fall ${duration}s ease-in-out ${delay}s forwards`;

        parent.appendChild(petal);

        setTimeout(() => {
            petal.remove();
        }, (duration + delay) * 1000);
    }
}
