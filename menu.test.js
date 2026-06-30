/**
 * @jest-environment jsdom
 */

const {
  initSectionObserver,
  initNavClickHandlers,
  parsePrice,
  collectMenuItems,
  filterBySection,
  initMenu
} = require('./menu');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Build a minimal DOM that mirrors the real index.html structure. */
function buildMenuDOM() {
  document.body.innerHTML = `
    <nav class="cat-nav">
      <div class="cat-nav-inner">
        <a href="#mains" class="active"><span class="nav-icon">M</span>Mains</a>
        <a href="#salads"><span class="nav-icon">S</span>Salads</a>
        <a href="#sandwiches"><span class="nav-icon">W</span>Sandwiches</a>
      </div>
    </nav>

    <div class="section-banner" id="mains">
      <div class="section-banner-overlay">
        <div class="section-banner-title">Main Dishes</div>
      </div>
    </div>
    <section class="menu-section">
      <div class="menu-card">
        <div class="card-info"><div class="card-name">Grilled Chicken</div></div>
        <div class="card-price">990,000 L.L</div>
      </div>
      <div class="menu-card">
        <div class="card-info"><div class="card-name">Potato Gratin</div></div>
        <div class="card-price">720,000 L.L</div>
      </div>
    </section>

    <div class="section-banner" id="salads">
      <div class="section-banner-overlay">
        <div class="section-banner-title">Salads</div>
      </div>
    </div>
    <section class="menu-section">
      <div class="menu-card">
        <div class="card-info"><div class="card-name">Caesar Salad</div></div>
      </div>
      <div class="menu-card">
        <div class="card-info"><div class="card-name">Greek Salad</div></div>
        <div class="card-price">850,000 L.L</div>
      </div>
    </section>

    <div class="section-banner" id="sandwiches">
      <div class="section-banner-overlay">
        <div class="section-banner-title">Sandwiches</div>
      </div>
    </div>
    <section class="menu-section">
      <div class="menu-card">
        <div class="card-info"><div class="card-name">Labneh Sandwich</div></div>
        <div class="card-price">265,000 L.L</div>
      </div>
    </section>
  `;
}

// ---------------------------------------------------------------------------
// Mock IntersectionObserver (jsdom does not implement it)
// ---------------------------------------------------------------------------

let observerCallback;
let observerOptions;
let observedElements;

beforeEach(() => {
  observedElements = [];
  global.IntersectionObserver = jest.fn(function (cb, opts) {
    observerCallback = cb;
    observerOptions = opts;
    this.observe = jest.fn(function (el) { observedElements.push(el); });
    this.unobserve = jest.fn();
    this.disconnect = jest.fn();
  });
});

afterEach(() => {
  document.body.innerHTML = '';
  jest.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// parsePrice
// ---------------------------------------------------------------------------

describe('parsePrice', () => {
  test('parses a standard Lebanese pound string', () => {
    expect(parsePrice('990,000 L.L')).toBe(990000);
  });

  test('parses a price with millions', () => {
    expect(parsePrice('1,260,000 L.L')).toBe(1260000);
  });

  test('returns null for empty string', () => {
    expect(parsePrice('')).toBeNull();
  });

  test('returns null for null input', () => {
    expect(parsePrice(null)).toBeNull();
  });

  test('returns null for undefined input', () => {
    expect(parsePrice(undefined)).toBeNull();
  });

  test('returns null for non-string input', () => {
    expect(parsePrice(42)).toBeNull();
  });

  test('returns null for a string with no digits', () => {
    expect(parsePrice('L.L')).toBeNull();
  });

  test('handles a plain numeric string', () => {
    expect(parsePrice('500000')).toBe(500000);
  });
});

// ---------------------------------------------------------------------------
// collectMenuItems
// ---------------------------------------------------------------------------

describe('collectMenuItems', () => {
  beforeEach(buildMenuDOM);

  test('collects all menu-card items', () => {
    const items = collectMenuItems();
    expect(items.length).toBe(5);
  });

  test('each item has name, price, and section', () => {
    const items = collectMenuItems();
    items.forEach((item) => {
      expect(item).toHaveProperty('name');
      expect(item).toHaveProperty('price');
      expect(item).toHaveProperty('section');
    });
  });

  test('items without a price element have price null', () => {
    const items = collectMenuItems();
    const caesar = items.find((i) => i.name === 'Caesar Salad');
    expect(caesar.price).toBeNull();
  });

  test('items with a price element have a numeric price', () => {
    const items = collectMenuItems();
    const grilled = items.find((i) => i.name === 'Grilled Chicken');
    expect(grilled.price).toBe(990000);
  });

  test('assigns correct section ids', () => {
    const items = collectMenuItems();
    const mains = items.filter((i) => i.section === 'mains');
    const salads = items.filter((i) => i.section === 'salads');
    const sandwiches = items.filter((i) => i.section === 'sandwiches');
    expect(mains.length).toBe(2);
    expect(salads.length).toBe(2);
    expect(sandwiches.length).toBe(1);
  });

  test('returns empty array when no menu cards exist', () => {
    document.body.innerHTML = '<div></div>';
    expect(collectMenuItems()).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// filterBySection
// ---------------------------------------------------------------------------

describe('filterBySection', () => {
  test('filters items by section id', () => {
    const items = [
      { name: 'A', price: 100, section: 'mains' },
      { name: 'B', price: 200, section: 'salads' },
      { name: 'C', price: 300, section: 'mains' }
    ];
    expect(filterBySection(items, 'mains')).toEqual([
      { name: 'A', price: 100, section: 'mains' },
      { name: 'C', price: 300, section: 'mains' }
    ]);
  });

  test('returns empty array when no items match', () => {
    const items = [{ name: 'A', price: 100, section: 'mains' }];
    expect(filterBySection(items, 'drinks')).toEqual([]);
  });

  test('returns empty array for empty input', () => {
    expect(filterBySection([], 'mains')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// initSectionObserver
// ---------------------------------------------------------------------------

describe('initSectionObserver', () => {
  beforeEach(buildMenuDOM);

  test('creates an IntersectionObserver with default options', () => {
    const sections = document.querySelectorAll('.section-banner');
    const navLinks = document.querySelectorAll('.cat-nav a');
    const nav = document.querySelector('.cat-nav');

    initSectionObserver(sections, navLinks, nav);

    expect(IntersectionObserver).toHaveBeenCalledTimes(1);
    expect(observerOptions).toEqual({ threshold: 0.4, rootMargin: '-80px 0px -50% 0px' });
  });

  test('accepts custom observer options', () => {
    const sections = document.querySelectorAll('.section-banner');
    const navLinks = document.querySelectorAll('.cat-nav a');
    const nav = document.querySelector('.cat-nav');
    const custom = { threshold: 0.5, rootMargin: '0px' };

    initSectionObserver(sections, navLinks, nav, custom);
    expect(observerOptions).toEqual(custom);
  });

  test('observes every section-banner element', () => {
    const sections = document.querySelectorAll('.section-banner');
    const navLinks = document.querySelectorAll('.cat-nav a');
    const nav = document.querySelector('.cat-nav');

    initSectionObserver(sections, navLinks, nav);
    expect(observedElements.length).toBe(sections.length);
  });

  test('toggles active class on nav links when a section intersects', () => {
    const sections = document.querySelectorAll('.section-banner');
    const navLinks = document.querySelectorAll('.cat-nav a');
    const nav = document.querySelector('.cat-nav');

    initSectionObserver(sections, navLinks, nav);

    // Simulate "salads" section coming into view
    observerCallback([{ isIntersecting: true, target: sections[1] }]);

    const saladsLink = nav.querySelector('a[href="#salads"]');
    const mainsLink = nav.querySelector('a[href="#mains"]');

    expect(saladsLink.classList.contains('active')).toBe(true);
    expect(mainsLink.classList.contains('active')).toBe(false);
  });

  test('ignores entries that are not intersecting', () => {
    const sections = document.querySelectorAll('.section-banner');
    const navLinks = document.querySelectorAll('.cat-nav a');
    const nav = document.querySelector('.cat-nav');

    initSectionObserver(sections, navLinks, nav);

    // Mains is initially active
    expect(nav.querySelector('a[href="#mains"]').classList.contains('active')).toBe(true);

    // Non-intersecting entry should not change anything
    observerCallback([{ isIntersecting: false, target: sections[1] }]);
    expect(nav.querySelector('a[href="#mains"]').classList.contains('active')).toBe(true);
    expect(nav.querySelector('a[href="#salads"]').classList.contains('active')).toBe(false);
  });

  test('scrolls the active nav link into view', () => {
    const sections = document.querySelectorAll('.section-banner');
    const navLinks = document.querySelectorAll('.cat-nav a');
    const nav = document.querySelector('.cat-nav');

    // Spy on scrollIntoView for the salads link
    const saladsLink = nav.querySelector('a[href="#salads"]');
    saladsLink.scrollIntoView = jest.fn();

    initSectionObserver(sections, navLinks, nav);
    observerCallback([{ isIntersecting: true, target: sections[1] }]);

    expect(saladsLink.scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest'
    });
  });

  test('returns the observer instance', () => {
    const sections = document.querySelectorAll('.section-banner');
    const navLinks = document.querySelectorAll('.cat-nav a');
    const nav = document.querySelector('.cat-nav');

    const observer = initSectionObserver(sections, navLinks, nav);
    expect(observer).toBeDefined();
    expect(observer.observe).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// initNavClickHandlers
// ---------------------------------------------------------------------------

describe('initNavClickHandlers', () => {
  beforeEach(buildMenuDOM);

  test('prevents default link behavior on click', () => {
    const navLinks = document.querySelectorAll('.cat-nav a');
    const nav = document.querySelector('.cat-nav');
    window.scrollTo = jest.fn();

    initNavClickHandlers(navLinks, nav);

    const event = new Event('click', { bubbles: true, cancelable: true });
    jest.spyOn(event, 'preventDefault');
    navLinks[0].dispatchEvent(event);

    expect(event.preventDefault).toHaveBeenCalled();
  });

  test('calls window.scrollTo with the correct offset', () => {
    const navLinks = document.querySelectorAll('.cat-nav a');
    const nav = document.querySelector('.cat-nav');

    // Mock layout values
    const target = document.querySelector('#salads');
    jest.spyOn(target, 'getBoundingClientRect').mockReturnValue({ top: 400 });
    Object.defineProperty(window, 'pageYOffset', { value: 100, writable: true });
    Object.defineProperty(nav, 'offsetHeight', { value: 50, writable: true, configurable: true });
    window.scrollTo = jest.fn();

    initNavClickHandlers(navLinks, nav);

    const saladsLink = nav.querySelector('a[href="#salads"]');
    saladsLink.click();

    // y = 400 + 100 - 50 - 8 = 442
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 442, behavior: 'smooth' });
  });

  test('does not throw when target element does not exist', () => {
    document.body.innerHTML = `
      <nav class="cat-nav">
        <a href="#nonexistent">Missing</a>
      </nav>
    `;
    const navLinks = document.querySelectorAll('.cat-nav a');
    const nav = document.querySelector('.cat-nav');

    initNavClickHandlers(navLinks, nav);

    expect(() => {
      navLinks[0].click();
    }).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// initMenu (integration-level)
// ---------------------------------------------------------------------------

describe('initMenu', () => {
  test('sets up observer and click handlers when DOM has required elements', () => {
    buildMenuDOM();
    expect(() => initMenu()).not.toThrow();
    // Observer should have been created
    expect(IntersectionObserver).toHaveBeenCalledTimes(1);
  });

  test('does not throw on an empty DOM', () => {
    document.body.innerHTML = '';
    expect(() => initMenu()).not.toThrow();
    expect(IntersectionObserver).not.toHaveBeenCalled();
  });

  test('does not create observer when nav element is missing', () => {
    document.body.innerHTML = '<div class="section-banner" id="x"></div>';
    expect(() => initMenu()).not.toThrow();
    expect(IntersectionObserver).not.toHaveBeenCalled();
  });
});
