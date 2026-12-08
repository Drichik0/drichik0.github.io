const menuButton = document.querySelector('.menu-toggle');
const navigation = document.getElementById('main-nav');
const header = menuButton.closest('.site-header');

function setExpanded(expanded) {
    menuButton.setAttribute('aria-expanded', String(expanded));
}

menuButton.addEventListener('click', () => {
    setExpanded(menuButton.getAttribute('aria-expanded') !== 'true');
});

navigation.addEventListener('click', event => {
    if (event.target.closest('a')) setExpanded(false);
});

header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true' && menuButton.offsetWidth) {
        setExpanded(false);
        menuButton.focus();
    }
});

menuButton.hidden = false;
