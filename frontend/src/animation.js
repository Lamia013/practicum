
document.addEventListener("DOMContentLoaded", function () {
    // Load old HTML header and footer only if their containers exist.
    loadHTML("header", "./navbar.html");
    loadHTML("footer", "./footer.html");

    // Initialize favorites only on pages that use the old HTML system.
    loadFavorites();
    updateFavoriteCount();

    // Initialize old event details functionality only when its elements exist.
    if (
        document.querySelector(".info-tab") ||
        document.querySelector(".ticket-option") ||
        document.getElementById("totalPrice")
    ) {
        eventDetails();
    }
});


// ================= LOAD HTML =================

async function loadHTML(id, file) {
    const container = document.getElementById(id);

    // Do nothing if this element does not exist.
    // React pages may not have these old HTML containers.
    if (!container) return;

    try {
        const response = await fetch(file);

        if (!response.ok) {
            throw new Error(`Failed to load ${file}: ${response.status}`);
        }

        const data = await response.text();

        // Check again in case the page changed while fetching.
        const currentContainer = document.getElementById(id);

        if (currentContainer) {
            currentContainer.innerHTML = data;
            updateFavoriteCount();
        }
    } catch (error) {
        console.error("HTML loading error:", error);
    }
}


// ================= EVENT DETAILS =================

function eventDetails() {
    let ticketPrice = 128;
    let ticketQuantity = 1;
    let ticketName = "Early bird ticket (back area)";


    // 1. Event information tabs

    window.showTab = function (tabId, selectedButton) {
        if (!selectedButton) return;

        const target = document.getElementById(tabId);

        if (!target) return;

        document.querySelectorAll(".info-tab").forEach(button => {
            button.classList.remove(
                "text-[#587795]",
                "font-semibold",
                "border-[#B18D58]"
            );

            button.classList.add(
                "text-[#999999]",
                "font-medium",
                "border-transparent"
            );
        });

        if (selectedButton.classList.contains("info-tab")) {
            document.querySelectorAll(".tab-content").forEach(tab => {
                tab.classList.add("hidden");
            });

            target.classList.remove("hidden");

            selectedButton.classList.remove(
                "text-[#999999]",
                "font-medium",
                "border-transparent"
            );

            selectedButton.classList.add(
                "text-[#587795]",
                "font-semibold",
                "border-[#B18D58]"
            );

            return;
        }

        document.querySelectorAll(".tab-content").forEach(tab => {
            tab.classList.add("hidden");
        });

        if (tabId === "event") {
            const home = document.getElementById("home");

            if (home) {
                home.classList.remove("hidden");
            }

            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        } else {
            target.classList.remove("hidden");
        }

        document.querySelectorAll(".nav-tab").forEach(button => {
            button.classList.remove(
                "text-[#587795]",
                "after:w-full"
            );

            button.classList.add(
                "text-[#424B56]",
                "after:w-0"
            );
        });

        selectedButton.classList.remove(
            "text-[#424B56]",
            "after:w-0"
        );

        selectedButton.classList.add(
            "text-[#587795]",
            "after:w-full"
        );
    };


    // 2. Select event date

    window.selectDate = function (selected) {
        if (!selected) return;

        document.querySelectorAll(".date-option").forEach(date => {
            date.classList.remove(
                "border-[#B18D58]",
                "bg-[#B18D58]/5",
                "text-[#B18D58]"
            );

            date.classList.add("border-[#E8E7E3]");

            date.querySelector("i")?.remove();
        });

        selected.classList.remove("border-[#E8E7E3]");

        selected.classList.add(
            "border-[#B18D58]",
            "bg-[#B18D58]/5",
            "text-[#B18D58]"
        );

        selected.insertAdjacentHTML(
            "beforeend",
            '<i class="fa-solid fa-circle-check ml-1"></i>'
        );
    };


    // 3. Select ticket

    window.selectTicket = function (selected, price) {
        if (!selected) return;

        document.querySelectorAll(".ticket-option").forEach(ticket => {
            ticket.classList.remove(
                "border-[#B18D58]",
                "bg-[#B18D58]/5"
            );

            ticket.classList.add("border-[#E8E7E3]");

            const icon = ticket.querySelector(".ticket-icon");

            if (icon) {
                icon.classList.remove(
                    "fa-solid",
                    "fa-circle-check",
                    "text-[#B18D58]"
                );

                icon.classList.add(
                    "fa-regular",
                    "fa-circle",
                    "text-[#AAAAAA]"
                );
            }
        });

        selected.classList.remove("border-[#E8E7E3]");

        selected.classList.add(
            "border-[#B18D58]",
            "bg-[#B18D58]/5"
        );

        const icon = selected.querySelector(".ticket-icon");

        if (icon) {
            icon.classList.remove(
                "fa-regular",
                "fa-circle",
                "text-[#AAAAAA]"
            );

            icon.classList.add(
                "fa-solid",
                "fa-circle-check",
                "text-[#B18D58]"
            );
        }

        ticketPrice = Number(price) || 0;

        ticketName =
            selected.querySelector("p")?.textContent?.trim() ||
            ticketName;

        updateTotal();
    };


    // 4. Change ticket quantity

    window.changeQuantity = function (amount) {
        ticketQuantity += Number(amount) || 0;

        ticketQuantity = Math.max(
            1,
            Math.min(6, ticketQuantity)
        );

        const quantityElement = document.getElementById("quantity");

        if (quantityElement) {
            quantityElement.textContent = ticketQuantity;
        }

        updateTotal();
    };


    // 5. Update total price

    function updateTotal() {
        const totalElement = document.getElementById("totalPrice");

        // React pages may not contain this old HTML element.
        if (!totalElement) return;

        const total = ticketPrice * ticketQuantity;

        totalElement.textContent = "৳" + total.toFixed(2);
    }


    // 6. Book ticket

    window.purchaseTicket = function () {
        const params = new URLSearchParams({
            ticket: ticketName,
            price: String(ticketPrice),
            quantity: String(ticketQuantity)
        });

        window.location.href =
            "seat-selection.html?" + params.toString();
    };


    updateTotal();
}


// ================= FAVORITES =================

function loadFavorites() {
    function getFavorites() {
        try {
            const saved = JSON.parse(
                localStorage.getItem("favorites") || "[]"
            );

            return Array.isArray(saved) ? saved : [];
        } catch {
            return [];
        }
    }


    function updateHeart(button) {
        const favorites = getFavorites();

        const isFavorite = favorites.some(
            item => item.id === button.dataset.id
        );

        const heart = button.querySelector("i");

        if (!heart) return;

        if (isFavorite) {
            heart.classList.remove(
                "fa-regular",
                "text-white/80"
            );

            heart.classList.add(
                "fa-solid",
                "text-red-300"
            );
        } else {
            heart.classList.remove(
                "fa-solid",
                "text-red-300"
            );

            heart.classList.add(
                "fa-regular",
                "text-white/80"
            );
        }
    }


    window.toggleFavorite = function (button) {
        if (!button) return;

        const favorites = getFavorites();

        const event = {
            id: button.dataset.id,
            title: button.dataset.title,
            image: button.dataset.image
        };

        const index = favorites.findIndex(
            item => item.id === event.id
        );

        if (index === -1) {
            favorites.push(event);
        } else {
            favorites.splice(index, 1);
        }

        localStorage.setItem(
            "favorites",
            JSON.stringify(favorites)
        );

        updateHeart(button);
        updateFavoriteCount();
    };


    document.querySelectorAll(".favorite-btn").forEach(button => {
        updateHeart(button);
    });
}


// ================= FAVORITE COUNT =================

function updateFavoriteCount() {
    let favorites = [];

    try {
        const saved = JSON.parse(
            localStorage.getItem("favorites") || "[]"
        );

        favorites = Array.isArray(saved) ? saved : [];
    } catch {
        favorites = [];
    }

    const count = document.getElementById("favoriteCount");

    if (count) {
        count.textContent = favorites.length;
    }
}
