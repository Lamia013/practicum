document.addEventListener("DOMContentLoaded", function () {
    //favorites
    loadFavorites();


    async function loadHTML(id, file) {

        const response = await fetch(file);

        const data = await response.text();

        document.getElementById(id).innerHTML = data;

    }

    loadHTML("header", "./navbar.html");
    loadHTML("footer", "./footer.html");
    updateFavoriteCount();
    //2.  Event details page
    eventDetails();

});

// 2. Event details page
function eventDetails() {

    let ticketPrice = 128;
    let ticketQuantity = 1;
    let ticketName = "Early bird ticket (back area)";

    // 1. Event information tabs

    window.showTab = function (tabId, selectedButton) {

        // CASE 1: Event information tabs
        // These are used on your event details HTML page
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

            document.getElementById(tabId).classList.remove("hidden");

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


        // CASE 2: Main navbar buttons

        // Hide all navbar tab contents
        document.querySelectorAll(".tab-content").forEach(tab => {
            tab.classList.add("hidden");
        });


        // Events button: Show Home first, then scroll to event
        if (tabId === "event") {

            document.getElementById("home").classList.remove("hidden");

            document.getElementById("event").scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }

        // Home, Venue, Contact, About
        else {

            document.getElementById(tabId).classList.remove("hidden");

        }


        // Reset navbar buttons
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


        // Highlight selected navbar button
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

        // Highlight selected ticket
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

        // Save selected ticket information
        ticketPrice = price;

        ticketName = selected.querySelector("p").textContent.trim();

        updateTotal();
    };


    // 4. Change ticket quantity
    window.changeQuantity = function (amount) {

        ticketQuantity += amount;

        if (ticketQuantity < 1) {
            ticketQuantity = 1;
        }

        if (ticketQuantity > 6) {
            ticketQuantity = 6;
        }

        document.getElementById("quantity").textContent =
            ticketQuantity;

        updateTotal();
    };


    // 5. Update total price
    function updateTotal() {

        let total = ticketPrice * ticketQuantity;

        document.getElementById("totalPrice").textContent =
            "৳" + total.toFixed(2);
    }


    // 6. Book ticket and go to seat selection
    window.purchaseTicket = function () {

        const params = new URLSearchParams({
            ticket: ticketName,
            price: ticketPrice,
            quantity: ticketQuantity
        });

        window.location.href =
            "seat-selection.html?" + params.toString();
    };


    // Initial total
    updateTotal();
}
// FAVORITES
// FAVORITES
function loadFavorites() {

    // Get saved favorites
    function getFavorites() {
        return JSON.parse(localStorage.getItem("favorites")) || [];
    }

    // Update heart appearance
    function updateHeart(button) {

        let favorites = getFavorites();

        let isFavorite = favorites.some(
            item => item.id === button.dataset.id
        );

        let heart = button.querySelector("i");

        if (!heart) return;

        if (isFavorite) {
            heart.classList.remove("fa-regular", "text-white/80");
            heart.classList.add("fa-solid", "text-red-300");
        } else {
            heart.classList.remove("fa-solid", "text-red-300");
            heart.classList.add("fa-regular", "text-white/80");
        }
    }

    // Make toggleFavorite globally accessible
    window.toggleFavorite = function (button) {

        let favorites = getFavorites();

        let event = {
            id: button.dataset.id,
            title: button.dataset.title,
            image: button.dataset.image
        };

        let index = favorites.findIndex(
            item => item.id === event.id
        );

        if (index === -1) {
            favorites.push(event);
        } else {
            favorites.splice(index, 1);
        }

        localStorage.setItem("favorites", JSON.stringify(favorites));

        updateHeart(button);
        updateFavoriteCount();
    };

    // Restore saved heart appearances
    document.querySelectorAll(".favorite-btn").forEach(button => {
        updateHeart(button);
    });

}


// Update navbar favorites count
function updateFavoriteCount() {

    let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

    let count = document.getElementById("favoriteCount");

    if (count) {
        count.textContent = favorites.length;
    }
}
