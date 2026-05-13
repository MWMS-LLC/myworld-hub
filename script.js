// Hamburger Menu Toggle
const hamburger = document.getElementById('hamburger');
const menuOverlay = document.getElementById('menuOverlay');
const menuClose = document.getElementById('menuClose');

// Open menu
hamburger.addEventListener('click', () => {
    menuOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
});

// Close menu
function closeMenu() {
    menuOverlay.classList.remove('active');
    document.body.style.overflow = '';
}

menuClose.addEventListener('click', closeMenu);

// Close menu when clicking outside
menuOverlay.addEventListener('click', (e) => {
    if (e.target === menuOverlay) {
        closeMenu();
    }
});

// Close menu on escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOverlay.classList.contains('active')) {
        closeMenu();
    }
});

// Close menu when clicking on menu links
const menuLinks = document.querySelectorAll('.menu-items a');
menuLinks.forEach(link => {
    link.addEventListener('click', () => {
        closeMenu();
    });
});
