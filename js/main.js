"use strict";

/*
 * CONFIGURAZIONE
 * I contatti restano vuoti finché non vengono forniti recapiti reali.
 * La terza foto si aggiunge compilando thirdWork.image e thirdWork.alt.
 * Tutti i percorsi sono relativi a index.html.
 */
const siteConfig = {
    contacts: {
        primary: "",
        instagram: ""
    },
    thirdWork: {
        image: "",
        alt: "",
        label: "Realismo"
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
    document.querySelectorAll("[data-contact]").forEach((link) => {
        const destination = siteConfig.contacts[link.dataset.contact]?.trim();

        if (!destination) {
            link.removeAttribute("href");
            link.setAttribute("aria-disabled", "true");
            return;
        }

        if (!/^(https:\/\/|mailto:|tel:)/i.test(destination)) {
            console.warn("MC INK: usa un URL https, mailto o tel per i contatti.");
            return;
        }

        link.href = destination;
        link.removeAttribute("aria-disabled");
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

function initializeWorks() {
    const track = document.getElementById("works-track");
    const previous = document.getElementById("work-previous");
    const next = document.getElementById("work-next");
    const style = document.getElementById("work-style");
    const progress = document.getElementById("work-progress");
    const announcement = document.getElementById("work-announcement");
    const third = siteConfig.thirdWork;

    if (third.image.trim() && third.alt.trim()) {
        const slide = document.createElement("figure");
        const image = document.createElement("img");

        slide.className = "work-slide";
        slide.dataset.style = third.label || "Realismo";
        slide.setAttribute("role", "group");
        slide.setAttribute("aria-roledescription", "diapositiva");
        image.src = third.image;
        image.alt = third.alt;
        image.width = 1254;
        image.height = 1254;
        image.loading = "lazy";
        image.decoding = "async";
        image.draggable = false;
        slide.append(image);
        track.append(slide);
    }

    const slides = [...track.querySelectorAll(".work-slide")];
    let current = 0;
    let scrollFrame = 0;
    let drag = null;

    slides.forEach((slide, index) => {
        const description = slide.querySelector("img").alt;
        slide.setAttribute("aria-label", `${index + 1} di ${slides.length} — ${description}`);
    });

    progress.setAttribute("aria-valuemax", String(slides.length));

    function nearestIndex() {
        let nearest = 0;
        let distance = Infinity;

        slides.forEach((slide, index) => {
            const candidate = Math.abs(track.scrollLeft - slide.offsetLeft);

            if (candidate < distance) {
                nearest = index;
                distance = candidate;
            }
        });

        return nearest;
    }

    function updateControls(announce = false) {
        const changed = current !== nearestIndex();
        current = nearestIndex();
        previous.disabled = current === 0;
        next.disabled = current === slides.length - 1;
        style.textContent = slides[current].dataset.style;
        progress.setAttribute("aria-valuenow", String(current + 1));
        progress.querySelector("span").style.transform = `scaleX(${(current + 1) / slides.length})`;

        if (announce && changed) {
            announcement.textContent = `Lavoro ${current + 1} di ${slides.length}. ${style.textContent}.`;
        }
    }

    function goTo(index) {
        const boundedIndex = Math.max(0, Math.min(slides.length - 1, index));

        track.scrollTo({
            left: slides[boundedIndex].offsetLeft,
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
        if (event.pointerType !== "mouse" || event.button !== 0) {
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

    const resizeObserver = new ResizeObserver(() => {
        track.scrollTo({ left: slides[current].offsetLeft, behavior: "instant" });
        updateControls();
    });

    resizeObserver.observe(track);
    updateControls();
}

function initializeReveals() {
    if (motionPreference.matches || !("IntersectionObserver" in window)) {
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");

                if (entry.target.classList.contains("artist-content")) {
                    entry.target.querySelector("[data-dragon]").classList.add("is-visible");
                }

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

    document.querySelector("[data-dragon]").classList.add("dragon-ready");
    observer.observe(document.querySelector(".artist-content"));
}

function initializeScrollState() {
    const hero = document.getElementById("home");
    const artist = document.getElementById("artista");
    const dragon = document.querySelector(".dragon-motion");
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

        header.classList.toggle("is-scrolled", hero.getBoundingClientRect().bottom <= headerHeight + 2);

        navLinks.forEach((link) => {
            if (link.dataset.section === activeSection) {
                link.setAttribute("aria-current", "location");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        if (!motionPreference.matches && !mobileNavigation.matches) {
            const rect = artist.getBoundingClientRect();

            if (rect.top < window.innerHeight && rect.bottom > 0) {
                const amount = Math.max(-16, Math.min(16, (window.innerHeight * 0.5 - rect.top) * 0.025));
                dragon.style.setProperty("--dragon-offset", `${Math.round(amount)}px`);
            }
        } else {
            dragon.style.removeProperty("--dragon-offset");
        }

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
initializeWorks();
initializeReveals();
initializeScrollState();
