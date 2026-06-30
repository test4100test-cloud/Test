/**
 * Menu navigation module for Joumana Cooks.
 *
 * Handles:
 *  - Highlighting the active category nav link as sections scroll into view.
 *  - Smooth-scrolling to the target section when a nav link is clicked.
 */

/**
 * Set up an IntersectionObserver that toggles the "active" class on the
 * category-nav links whenever a section-banner scrolls into view.
 *
 * @param {NodeList|Element[]} sections  - Elements to observe (`.section-banner`).
 * @param {NodeList|Element[]} navLinks  - Nav links whose `href` matches `#<section.id>`.
 * @param {Element}            nav       - The `.cat-nav` container (used to auto-scroll the active link into view).
 * @param {object}             [observerOptions] - Custom IntersectionObserver options.
 * @returns {IntersectionObserver} The created observer instance.
 */
function initSectionObserver(sections, navLinks, nav, observerOptions) {
  const options = observerOptions || { threshold: 0.4, rootMargin: '-80px 0px -50% 0px' };

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        var id = entry.target.id;
        navLinks.forEach(function (link) {
          link.classList.toggle('active', link.getAttribute('href') === '#' + id);
        });
        var activeLink = nav.querySelector('.active');
        if (activeLink && activeLink.scrollIntoView) {
          activeLink.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      }
    });
  }, options);

  sections.forEach(function (s) {
    observer.observe(s);
  });

  return observer;
}

/**
 * Attach click handlers to nav links for smooth scrolling.
 *
 * @param {NodeList|Element[]} navLinks - The category-nav anchor elements.
 * @param {Element}            nav      - The `.cat-nav` element (its height offsets the scroll target).
 */
function initNavClickHandlers(navLinks, nav) {
  navLinks.forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var href = link.getAttribute('href');
      var target = document.querySelector(href);
      if (!target) return;
      var y = target.getBoundingClientRect().top + window.pageYOffset - nav.offsetHeight - 8;
      window.scrollTo({ top: y, behavior: 'smooth' });
    });
  });
}

/**
 * Parse a price string like "1,260,000 L.L" and return the numeric value.
 *
 * @param {string} priceStr - e.g. "1,260,000 L.L"
 * @returns {number|null} The parsed number, or null if unparseable.
 */
function parsePrice(priceStr) {
  if (!priceStr || typeof priceStr !== 'string') return null;
  var cleaned = priceStr.replace(/[^0-9]/g, '');
  if (cleaned === '') return null;
  return parseInt(cleaned, 10);
}

/**
 * Collect all menu items from the DOM.
 *
 * @returns {{ name: string, price: number|null, section: string }[]}
 */
function collectMenuItems() {
  var items = [];
  var currentSection = '';

  var banners = document.querySelectorAll('.section-banner');
  var bannerIds = [];
  banners.forEach(function (b) { bannerIds.push(b.id); });

  var cards = document.querySelectorAll('.menu-card, .section-banner');
  cards.forEach(function (el) {
    if (el.classList.contains('section-banner')) {
      currentSection = el.id;
      return;
    }
    var nameEl = el.querySelector('.card-name');
    var priceEl = el.querySelector('.card-price');
    if (nameEl) {
      items.push({
        name: nameEl.textContent.trim(),
        price: priceEl ? parsePrice(priceEl.textContent.trim()) : null,
        section: currentSection
      });
    }
  });
  return items;
}

/**
 * Filter menu items by section id.
 *
 * @param {{ name: string, price: number|null, section: string }[]} items
 * @param {string} sectionId
 * @returns {{ name: string, price: number|null, section: string }[]}
 */
function filterBySection(items, sectionId) {
  return items.filter(function (item) { return item.section === sectionId; });
}

/**
 * Bootstrap all menu interactivity. Called on DOMContentLoaded or directly.
 */
function initMenu() {
  var sections = document.querySelectorAll('.section-banner');
  var navLinks = document.querySelectorAll('.cat-nav a');
  var nav = document.querySelector('.cat-nav');

  if (sections.length && navLinks.length && nav) {
    initSectionObserver(sections, navLinks, nav);
    initNavClickHandlers(navLinks, nav);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    initSectionObserver: initSectionObserver,
    initNavClickHandlers: initNavClickHandlers,
    parsePrice: parsePrice,
    collectMenuItems: collectMenuItems,
    filterBySection: filterBySection,
    initMenu: initMenu
  };
}
