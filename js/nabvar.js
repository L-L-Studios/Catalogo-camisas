// nabvar.js — Navbar con popup móvil (optimizado: scroll pasivo, sin trabajo extra por cuadro)
document.addEventListener("DOMContentLoaded", function () {
    const toggler = document.getElementById("navbarToggler");
    const popup = document.getElementById("navPopup");
    const navbar = document.getElementById("navbar");

    function cerrarPopup() {
        toggler?.classList.remove("opened");
        popup?.classList.remove("active");
    }

    if (toggler && popup) {
        toggler.addEventListener("click", e => {
            e.stopPropagation();
            toggler.classList.toggle("opened");
            popup.classList.toggle("active");
        });

        popup.addEventListener("click", e => {
            const link = e.target.closest(".popup-link, .popup-contacto");
            if (!link) return;
            cerrarPopup();
            if (link.classList.contains("popup-contacto")) {
                document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
            }
        });

        document.addEventListener("click", e => {
            if (!toggler.contains(e.target) && !popup.contains(e.target)) cerrarPopup();
        });
        document.addEventListener("keydown", e => { if (e.key === "Escape") cerrarPopup(); });
    }

    // Cambia el estilo del navbar al bajar. Solo toca el DOM cuando el estado cambia.
    if (navbar) {
        let scrolled = null;
        let pendiente = false;
        const revisar = () => {
            const s = window.scrollY > window.innerHeight * 0.15;
            if (s !== scrolled) {
                scrolled = s;
                navbar.classList.toggle("scrolled", s);
            }
            pendiente = false;
        };
        window.addEventListener("scroll", () => {
            if (!pendiente) { pendiente = true; requestAnimationFrame(revisar); }
        }, { passive: true });
        revisar();
    }

    // Aparecer al hacer scroll (se deja de observar cuando ya apareció)
    const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (en.isIntersecting) {
                en.target.classList.add("show");
                io.unobserve(en.target);
            }
        });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach(el => io.observe(el));
});