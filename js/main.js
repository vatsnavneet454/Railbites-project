
document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // MOBILE NAVIGATION
    // =====================================

    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", () => {

            const isOpen = navLinks.classList.toggle("active");

            menuToggle.setAttribute(
                "aria-label",
                isOpen ? "Close menu" : "Open menu"
            );

            menuToggle.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

        });

        navLinks.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", () => {

                navLinks.classList.remove("active");

                menuToggle.setAttribute("aria-expanded", "false");
                menuToggle.setAttribute("aria-label", "Open menu");

            });

        });

        document.addEventListener("click", event => {

            if (
                !navLinks.contains(event.target) &&
                !menuToggle.contains(event.target)
            ) {

                navLinks.classList.remove("active");

                menuToggle.setAttribute("aria-expanded", "false");
                menuToggle.setAttribute("aria-label", "Open menu");

            }

        });

    }

    // =====================================
    // AUTOMATIC FOOTER YEAR
    // =====================================

    const yearElement = document.getElementById("year");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    // =====================================
    // HEADER SCROLL EFFECT
    // =====================================

    const header = document.querySelector(".site-header");

    if (header) {

        window.addEventListener("scroll", () => {

            header.classList.toggle(
                "header-scrolled",
                window.scrollY > 40
            );

        }, { passive: true });

    }

    // =====================================
    // LOGIN AND REGISTER POPUPS
    // =====================================

    const loginModal = document.getElementById("loginModal");
    const registerModal = document.getElementById("registerModal");

    const loginEmail = document.getElementById("loginEmail");
    const registerName = document.getElementById("registerName");
    const registerRole = document.getElementById("registerRole");

    function closeModal(modal) {

        if (!modal) return;

        modal.classList.remove("active");
        modal.setAttribute("aria-hidden", "true");

        const anotherModalIsOpen =
            document.querySelector(".rb-modal.active");

        if (!anotherModalIsOpen) {
            document.body.classList.remove("rb-modal-open");
        }

    }

    function openModal(modal, focusElement) {

        if (!modal) return;

        // Close both popups first
        closeModal(loginModal);
        closeModal(registerModal);

        modal.classList.add("active");
        modal.setAttribute("aria-hidden", "false");

        document.body.classList.add("rb-modal-open");

        // Focus the first appropriate field
        setTimeout(() => {

            if (focusElement) {
                focusElement.focus();
            }

        }, 200);

    }

    // =====================================
    // OPEN LOGIN
    // =====================================

    document.querySelectorAll("[data-open-login]").forEach(button => {

        button.addEventListener("click", event => {

            event.preventDefault();

            openModal(loginModal, loginEmail);

        });

    });

    // =====================================
    // OPEN REGISTRATION
    // =====================================

    document.querySelectorAll("[data-open-register]").forEach(button => {

        button.addEventListener("click", event => {

            event.preventDefault();

            // Read role from the clicked link
            const selectedRole =
                button.dataset.role || "passenger";

            // Automatically select the correct role
            if (registerRole) {

                const allowedRoles = [
                    "passenger",
                    "vendor",
                    "expert"
                ];

                registerRole.value = allowedRoles.includes(selectedRole)
                    ? selectedRole
                    : "passenger";

            }

            openModal(registerModal, registerName);

        });

    });

    // =====================================
    // CLOSE POPUPS
    // =====================================

    document.querySelectorAll("[data-close-modal]").forEach(button => {

        button.addEventListener("click", () => {

            const modalType = button.dataset.closeModal;

            if (modalType === "login") {
                closeModal(loginModal);
            }

            if (modalType === "register") {
                closeModal(registerModal);
            }

        });

    });

    // =====================================
    // ESCAPE KEY
    // =====================================

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closeModal(loginModal);
            closeModal(registerModal);

        }

    });

    // =====================================
    // CLOSE MOBILE MENU ON RESIZE
    // =====================================

    window.addEventListener("resize", () => {

        if (window.innerWidth > 760 && navLinks) {

            navLinks.classList.remove("active");

            if (menuToggle) {

                menuToggle.setAttribute("aria-expanded", "false");
                menuToggle.setAttribute("aria-label", "Open menu");

            }

        }

    });

});
