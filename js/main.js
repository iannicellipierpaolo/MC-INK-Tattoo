"use strict";

/*
 * CONFIGURAZIONE
 * I contatti restano vuoti finché non vengono forniti recapiti reali.
 * Le foto di Lavori si aggiungono nel contenitore #works-track in index.html.
 * Tutti i percorsi sono relativi a index.html.
 */
const siteConfig = {
    contacts: {
        primary: "",
        instagram: ""
    }
};

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const mobileNavigation = window.matchMedia("(max-width: 900px)");
const header = document.querySelector(".site-header");
const navigation = document.querySelector(".site-nav");
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = [...document.querySelectorAll("[data-section]")];
const sectionIds = ["home", "lavori", "stili", "artista", "contatti"];
const sections = sectionIds.map((id) => document.getElementById(id));

function initializeContacts() {
    document.querySelectorAll("[data-contact]").forEach((contact) => {
        const destination = siteConfig.contacts[contact.dataset.contact]?.trim();

        if (!destination) {
            return;
        }

        if (!/^(https:\/\/|mailto:|tel:)/i.test(destination)) {
            console.warn("MC INK: usa un URL https, mailto o tel per i contatti.");
            return;
        }

        if (contact.matches("button")) {
            contact.addEventListener("click", () => window.location.assign(destination));
        } else {
            contact.href = destination;
            contact.removeAttribute("aria-disabled");
        }
    });
}

function setMenu(open, returnFocus = false) {
    const shouldOpen = open && mobileNavigation.matches;

    document.body.classList.toggle("menu-open", shouldOpen);
    menuToggle.setAttribute("aria-expanded", String(shouldOpen));
    menuToggle.setAttribute("aria-label", shouldOpen ? "Chiudi il menu" : "Apri il menu");
    navigation.inert = mobileNavigation.matches && !shouldOpen;

    if (shouldOpen) {
        navigation.querySelector("a").focus({ preventScroll: true });
    } else if (returnFocus) {
        menuToggle.focus({ preventScroll: true });
    }
}

function initializeNavigation() {
    navigation.inert = mobileNavigation.matches;

    menuToggle.addEventListener("click", () => {
        const open = menuToggle.getAttribute("aria-expanded") === "true";
        setMenu(!open);
    });

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener("click", () => {
            setMenu(false);

            if (mobileNavigation.matches && link.closest(".site-nav")) {
                const target = document.getElementById(link.hash.slice(1));

                if (target) {
                    target.setAttribute("tabindex", "-1");
                    target.focus({ preventScroll: true });
                }
            }
        });
    });

    document.addEventListener("keydown", (event) => {
        if (menuToggle.getAttribute("aria-expanded") !== "true") {
            return;
        }

        if (event.key === "Escape") {
            setMenu(false, true);
        }

        if (event.key !== "Tab") {
            return;
        }

        const focusable = [menuToggle, ...navigation.querySelectorAll("a[href]")];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });

    mobileNavigation.addEventListener("change", () => setMenu(false));
}

function initializeCarousel(trackId, controlsPrefix, slideSelector, { mouseDrag = false } = {}) {
    const track = document.getElementById(trackId);
    const previous = document.getElementById(`${controlsPrefix}-previous`);
    const next = document.getElementById(`${controlsPrefix}-next`);
    const announcement = document.getElementById(`${controlsPrefix}-announcement`);
    const slides = [...track.querySelectorAll(slideSelector)];
    let current = 0;
    let scrollFrame = 0;
    let drag = null;

    function slidePosition(index) {
        const maxScroll = track.scrollWidth - track.clientWidth;

        return Math.min(slides[index].offsetLeft, maxScroll);
    }

    function nearestIndex() {
        let nearest = 0;
        let distance = Infinity;

        slides.forEach((slide, index) => {
            const candidate = Math.abs(track.scrollLeft - slidePosition(index));

            if (candidate < distance) {
                nearest = index;
                distance = candidate;
            }
        });

        return nearest;
    }

    function updateControls(announce = false) {
        const index = nearestIndex();
        const changed = current !== index;
        const scrollable = track.scrollWidth > track.clientWidth;

        current = index;
        previous.disabled = !scrollable || current === 0;
        next.disabled = !scrollable || current === slides.length - 1;

        if (announce && changed) {
            const description = slides[current].querySelector("img").alt;
            announcement.textContent = `${current + 1} di ${slides.length}. ${description}`;
        }
    }

    function goTo(index) {
        const boundedIndex = Math.max(0, Math.min(slides.length - 1, index));

        track.scrollTo({
            left: slidePosition(boundedIndex),
            behavior: motionPreference.matches ? "instant" : "smooth"
        });
    }

    previous.addEventListener("click", () => goTo(current - 1));
    next.addEventListener("click", () => goTo(current + 1));

    track.addEventListener("keydown", (event) => {
        const movements = {
            ArrowLeft: current - 1,
            ArrowRight: current + 1,
            Home: 0,
            End: slides.length - 1
        };

        if (event.key in movements) {
            event.preventDefault();
            goTo(movements[event.key]);
        }
    });

    track.addEventListener("scroll", () => {
        if (scrollFrame) {
            return;
        }

        scrollFrame = requestAnimationFrame(() => {
            updateControls(true);
            scrollFrame = 0;
        });
    }, { passive: true });

    // Il touch usa lo scorrimento nativo; il mouse può trascinare le immagini.
    track.addEventListener("pointerdown", (event) => {
        if (!mouseDrag || event.pointerType !== "mouse" || event.button !== 0) {
            return;
        }

        drag = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startScroll: track.scrollLeft,
            moved: false
        };

        track.setPointerCapture(event.pointerId);
    });

    track.addEventListener("pointermove", (event) => {
        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }

        const delta = event.clientX - drag.startX;

        if (Math.abs(delta) > 4) {
            drag.moved = true;
            track.classList.add("is-dragging");
            track.scrollLeft = drag.startScroll - delta;
        }
    });

    function endDrag(event) {
        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }

        const shouldSnap = drag.moved;
        const index = nearestIndex();
        drag = null;
        track.classList.remove("is-dragging");

        if (track.hasPointerCapture(event.pointerId)) {
            track.releasePointerCapture(event.pointerId);
        }

        if (shouldSnap) {
            goTo(index);
        }
    }

    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
    track.addEventListener("lostpointercapture", endDrag);

    function updateLayout() {
        const scrollable = track.scrollWidth > track.clientWidth;

        track.tabIndex = scrollable ? 0 : -1;
        track.scrollTo({ left: slidePosition(current), behavior: "instant" });
        updateControls();
    }

    const resizeObserver = new ResizeObserver(updateLayout);

    resizeObserver.observe(track);
    updateLayout();
}

function initializeReveals() {
    if (motionPreference.matches || !("IntersectionObserver" in window)) {
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.08,
        rootMargin: "0px 0px -20px 0px"
    });

    const targets = [
        ["[data-reveal]", "reveal-ready"],
        ["[data-ink]", "ink-ready"]
    ];

    targets.forEach(([selector, className]) => {
        document.querySelectorAll(selector).forEach((element) => {
            element.classList.add(className);
            observer.observe(element);
        });
    });

}

function initializeScrollState() {
    let scheduled = false;

    function update() {
        const headerHeight = header.offsetHeight;
        const readingLine = headerHeight + Math.min(120, window.innerHeight * 0.15);
        let activeSection = "home";

        sections.forEach((section) => {
            if (section.getBoundingClientRect().top <= readingLine) {
                activeSection = section.id;
            }
        });

        const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 12;

        if (atBottom && window.scrollY > 0) {
            activeSection = window.location.hash === "#artista" ? "artista" : "contatti";
        }

        navLinks.forEach((link) => {
            if (link.dataset.section === activeSection) {
                link.setAttribute("aria-current", "location");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        scheduled = false;
    }

    function scheduleUpdate() {
        if (!scheduled) {
            scheduled = true;
            requestAnimationFrame(update);
        }
    }

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("hashchange", scheduleUpdate);
    motionPreference.addEventListener("change", scheduleUpdate);
    update();
}

initializeContacts();
initializeNavigation();
initializeCarousel("works-track", "work", ".work-slide", { mouseDrag: true });
initializeCarousel("styles-track", "style", ".style-poster");
initializeReveals();
initializeScrollState();
