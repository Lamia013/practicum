document.addEventListener("DOMContentLoaded", function () {

    //1.  Landing page
    landingPageImage();
    //2.  Event details page
    eventDetails();

});

//1.  Landing page
function landingPageImage() {
    const slider = document.getElementById("slider");
    const dots = document.getElementById("dots");

    // Stop if slider doesn't exist on this page
    if (!slider || !dots) return;

    // Images
    const images = [
        "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=1200",
        "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1200",
        "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200",
        "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1200",
        "https://images.unsplash.com/photo-1472214103451-9374bd1c798e?w=1200"
    ];

    let currentIndex = 0;
    let autoSlide;


    // Create images
    function renderSlides() {

        slider.innerHTML = "";

        images.forEach((image, index) => {

            const img = document.createElement("img");

            img.src = image;

            img.className = `
                    absolute
                    object-cover
                    rounded-2xl
                    shadow-xl
                    transition-all
                    duration-[600ms]
                     ease-in-out
                `;

            img.style.height = "65%";

            slider.appendChild(img);

        });

        renderDots();
        updateSlides();
    }


    // Update image positions
    function updateSlides() {

        const slides = slider.children;
        const total = images.length;

        Array.from(slides).forEach((slide, index) => {

            let position = (index - currentIndex + total) % total;

            // Main image
            if (position === 0) {
                slide.style.width = "95%";
                slide.style.transform = "translateX(0) scale(1)";
                slide.style.zIndex = 30;
                slide.style.opacity = 1;
                slide.style.filter = "brightness(1)";
            }

            // Upcoming image on right
            else if (position === 1) {
                slide.style.width = "30%";
                slide.style.transform = "translateX(145%) scale(0.85)";
                slide.style.zIndex = 20;
                slide.style.opacity = 0.8;
                slide.style.filter = "brightness(0.75)";
            }

            // Previous image on left
            else if (position === total - 1) {
                slide.style.width = "30%";
                slide.style.transform = "translateX(-145%) scale(0.85)";
                slide.style.zIndex = 20;
                slide.style.opacity = 0.8;
                slide.style.filter = "brightness(0.75)";
            }

            // Remaining images
            else {
                slide.style.width = "25%";
                slide.style.transform = "translateX(0) scale(0.65)";
                slide.style.zIndex = 10;
                slide.style.opacity = 0;
                slide.style.filter = "brightness(0.5)";
            }
        });

        updateDots();
    }

    // Create dots
    function renderDots() {

        dots.innerHTML = "";

        images.forEach((_, index) => {

            const dot = document.createElement("button");

            dot.className = `
                    w-1 h-full rounded-full
                    transition-all duration-300
                    bg-gray-300
                `;

            dot.onclick = () => {
                currentIndex = index;
                updateSlides();
                restartAutoSlide();
            };

            dot.onmouseenter = () => {
                currentIndex = index;
                updateSlides();
                restartAutoSlide();
            };
            dots.appendChild(dot);

        });

    }


    // Update active dot
    function updateDots() {

        Array.from(dots.children).forEach((dot, index) => {

            if (index === currentIndex) {

                dot.className = "w-6 h-1 rounded-full bg-[#587795] transition-all duration-300";

            } else {

                dot.className = "w-6 h-1 rounded-full bg-gray-300 transition-all duration-300";

            }

        });

    }


    // Next image
    function nextSlide() {

        currentIndex = (currentIndex + 1) % images.length;

        updateSlides();

        restartAutoSlide();

    }


    // Previous image
    function prevSlide() {

        currentIndex = (currentIndex - 1 + images.length) % images.length;

        updateSlides();

        restartAutoSlide();

    }


    // Automatic slideshow
    function startAutoSlide() {

        autoSlide = setInterval(() => {

            currentIndex = (currentIndex + 1) % images.length;

            updateSlides();

        }, 4000);

    }


    // Restart automatic slideshow after manual interaction
    function restartAutoSlide() {

        clearInterval(autoSlide);

        startAutoSlide();

    }


    // Initialize
    renderSlides();

    startAutoSlide();
}
//2.  Event details page
function eventDetails() {

    let ticketPrice = 128;
    let ticketQuantity = 1;

    // 1. Event information tabs
    window.showTab = function (tabId, selectedButton) {

        // Hide all tab contents
        document.querySelectorAll(".tab-content").forEach(tab => {
            tab.classList.add("hidden");
        });

        // Show selected tab
        document.getElementById(tabId).classList.remove("hidden");

        // Reset all tab buttons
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

        // Highlight selected button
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

            // Remove previous check icon
            date.querySelector("i")?.remove();
        });

        // Highlight selected date
        selected.classList.remove("border-[#E8E7E3]");

        selected.classList.add(
            "border-[#B18D58]",
            "bg-[#B18D58]/5",
            "text-[#B18D58]"
        );

        // Add check icon
        selected.insertAdjacentHTML(
            "beforeend",
            '<i class="fa-solid fa-circle-check ml-1"></i>'
        );
    };


    // 3. Select ticket
    window.selectTicket = function (selected, price) {

        // Reset all ticket options
        document.querySelectorAll(".ticket-option").forEach(ticket => {

            ticket.classList.remove(
                "border-[#B18D58]",
                "bg-[#B18D58]/5"
            );

            ticket.classList.add("border-[#E8E7E3]");

            // Reset ticket icons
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

        // Update selected ticket icon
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

        // Update ticket price
        ticketPrice = price;

        updateTotal();

        // Redirect to seat selection page
        window.location.href =
            `seat-selection.html?price=${ticketPrice}&quantity=${ticketQuantity}`;
    };


    // 4. Change ticket quantity
    window.changeQuantity = function (amount) {

        ticketQuantity += amount;

        // Minimum 1, maximum 6
        if (ticketQuantity < 1) {
            ticketQuantity = 1;
        }

        if (ticketQuantity > 6) {
            ticketQuantity = 6;
        }

        // Update quantity display
        document.getElementById("quantity").textContent = ticketQuantity;

        updateTotal();
    };


    // 5. Update total price
    function updateTotal() {

        let total = ticketPrice * ticketQuantity;

        document.getElementById("totalPrice").textContent =
            "৳" + total.toFixed(2);
    }


    // 6. Purchase ticket
    window.purchaseTicket = function () {

        let total = ticketPrice * ticketQuantity;

        alert(
            "Ticket Price: ৳" + ticketPrice +
            "\nQuantity: " + ticketQuantity +
            "\nTotal: ৳" + total.toFixed(2)
        );
    };


    // Initial total price
    updateTotal();
}