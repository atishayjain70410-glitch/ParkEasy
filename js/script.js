/* =========================================================
   PARKEASY - FRONTEND INTEGRATION
   Vanilla JavaScript | HTML | CSS | Express | MongoDB
========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    const API = window.ParkEasyAPI;

    if (!API) {
        console.error("ParkEasyAPI is not loaded. Check js/api.js.");
        return;
    }

    /* =====================================================
       1. HELPERS
    ===================================================== */

    const $ = (selector, parent = document) => parent.querySelector(selector);
    const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

    let parkingLots = [];
    let myBookings = [];
    let selectedLot = null;
    let selectedSlot = null;
    let currentFilter = "all";
    let searchText = "";
    let currentUser = API.getSavedUser() || {};

    function escapeHTML(value = "") {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[character]));
    }

    function getList(response) {
        if (Array.isArray(response)) return response;
        if (Array.isArray(response?.data)) return response.data;
        if (Array.isArray(response?.data?.parkingLots)) return response.data.parkingLots;
        if (Array.isArray(response?.data?.bookings)) return response.data.bookings;
        if (Array.isArray(response?.parkingLots)) return response.parkingLots;
        if (Array.isArray(response?.bookings)) return response.bookings;
        if (Array.isArray(response?.results)) return response.results;
        return [];
    }

    function getObject(response) {
        return response?.data || response?.user || response || {};
    }

    function money(value) {
        return "₹" + Number(value || 0).toLocaleString("en-IN");
    }

    function showMessage(message) {
        let toast = $(".pe-toast");

        if (!toast) {
            toast = document.createElement("div");
            toast.className = "pe-toast";
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(toast.hideTimeout);

        toast.hideTimeout = setTimeout(() => {
            toast.classList.remove("show");
        }, 3500);
    }

    function addToastStyles() {
        if ($("#pe-toast-styles")) return;

        const style = document.createElement("style");
        style.id = "pe-toast-styles";

        style.textContent = `
            .pe-toast {
                position: fixed;
                bottom: 25px;
                right: 25px;
                background: #23332F;
                color: white;
                padding: 14px 20px;
                border-radius: 10px;
                font-size: 13px;
                z-index: 99999;
                opacity: 0;
                transform: translateY(15px);
                pointer-events: none;
                transition: .3s ease;
                box-shadow: 0 8px 25px rgba(0,0,0,.15);
                max-width: calc(100vw - 40px);
            }

            .pe-toast.show {
                opacity: 1;
                transform: translateY(0);
            }

            .parking-slot.selected-slot {
                background: #187F78 !important;
                color: white !important;
                border-color: #187F78 !important;
            }

            .parking-slot.selected-slot i {
                color: white;
            }

            .parking-slot {
                transition: .2s ease;
            }

            .parking-slot:disabled {
                cursor: not-allowed;
                opacity: .65;
            }

            .filter-button.active {
                background: #E6F4F1;
                color: #187F78;
                border-color: #CDE7E0;
            }

            .pe-empty-state {
                text-align: center;
                padding: 30px;
                color: #777;
                grid-column: 1/-1;
            }

            .pe-loading {
                padding: 20px;
                text-align: center;
                color: #777;
            }
        `;

        document.head.appendChild(style);
    }

    addToastStyles();

    function getTodayString() {
        const today = new Date();

        return [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, "0"),
            String(today.getDate()).padStart(2, "0")
        ].join("-");
    }

    function formatDate(dateString) {
        if (!dateString) return "-";

        const date = new Date(dateString);

        if (Number.isNaN(date.getTime())) return dateString;

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    function formatTime(dateString) {
        if (!dateString) return "-";

        const date = new Date(dateString);

        if (Number.isNaN(date.getTime())) return dateString;

        return date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function getBookingStatus(booking) {
        const status = String(booking.bookingStatus || booking.status || "")
            .toLowerCase();

        if (status === "cancelled") return "cancelled";
        if (status === "completed") return "completed";

        const endTime = new Date(booking.endTime);

        if (endTime < new Date()) return "completed";

        return "upcoming";
    }

    function statusBadge(status) {
        const normalized = String(status).toLowerCase();

        const label = normalized.charAt(0).toUpperCase() +
            normalized.slice(1);

        return `<span class="status-badge ${escapeHTML(normalized)}">${escapeHTML(label)}</span>`;
    }

    function getLotName(lot) {
        return lot?.name || lot?.parkingLot?.name || "Parking Location";
    }

    function getLotAddress(lot) {
        return lot?.address || lot?.parkingLot?.address || lot?.city || "";
    }

    function getLotId(lot) {
        return lot?._id || lot?.id;
    }

    function getLotSlots(lot) {
        return Array.isArray(lot?.slots) ? lot.slots : [];
    }

    function getLotPrice(lot, vehicleType = "Car") {
        const slots = getLotSlots(lot);

        const matching = slots.filter(slot => {
            const type = String(slot.slotType || slot.type || "").toLowerCase();

            if (vehicleType === "Bike" || vehicleType === "Scooter") {
                return type === "bike";
            }

            if (vehicleType === "EV") {
                return type === "ev";
            }

            return type === "car" || type === "disabled";
        });

        if (matching.length) {
            return Math.min(...matching.map(slot => Number(slot.pricePerHour || 0)));
        }

        return Number(lot?.pricePerHour || lot?.hourlyRate || 0);
    }

    function getAvailableCount(lot) {
        if (typeof lot?.availableSlots === "number") {
            return lot.availableSlots;
        }

        return getLotSlots(lot).filter(slot =>
            String(slot.status).toLowerCase() === "available"
        ).length;
    }

    function getTotalCount(lot) {
        if (typeof lot?.totalSlots === "number") {
            return lot.totalSlots;
        }

        return getLotSlots(lot).length;
    }

    function getRating(lot) {
        return Number(lot?.rating || 0);
    }

    function getParkingImageClass(index) {
        const classes = ["city-image", "metro-image", "business-image"];
        return classes[index % classes.length];
    }

    function getVehicleSlotType(vehicleType) {
        if (vehicleType === "Bike" || vehicleType === "Scooter") return "Bike";
        if (vehicleType === "EV") return "EV";
        return "Car";
    }

    function getSelectedVehicleType() {
        const form = $(".booking-form");
        const select = form?.querySelectorAll("select")[1];
        return select?.value || "Car";
    }

    function getDurationHours() {
        const durationSelect = $(".booking-form")?.querySelectorAll("select")[2];

        if (!durationSelect) return 1;

        const selectedText = durationSelect.value || durationSelect.options[durationSelect.selectedIndex]?.text || "";

        const match = selectedText.match(/\d+/);

        return Math.max(1, Number(match?.[0] || 1));
    }

    function getBookingDateTime() {
        const form = $(".booking-form");

        if (!form) return null;

        const dateInput = form.querySelector("input[type='date']");
        const timeInput = form.querySelector("input[type='time']");

        if (!dateInput?.value || !timeInput?.value) return null;

        return new Date(`${dateInput.value}T${timeInput.value}:00`);
    }

    function getBookingEndDateTime() {
        const start = getBookingDateTime();

        if (!start) return null;

        const end = new Date(start);

        end.setHours(end.getHours() + getDurationHours());

        return end;
    }

    function getFormVehicleNumber() {
        const form = $(".booking-form");
        const inputs = form?.querySelectorAll("input");

        return inputs?.find?.(input => input.type === "text")?.value ||
            [...(inputs || [])].find(input => input.type === "text")?.value ||
            "";
    }

    function setPageHeadingDate() {
        const eyebrow = $(".welcome-section .eyebrow");

        if (eyebrow) {
            eyebrow.textContent = new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                month: "long",
                day: "numeric"
            }).toUpperCase();
        }
    }

    /* =====================================================
       2. NAVIGATION
    ===================================================== */

    const navLinks = $$(".nav-item");

    function updateNavigation() {
        const currentPage = window.location.hash || "#dashboard";

        navLinks.forEach(link => {
            link.classList.toggle(
                "active",
                link.getAttribute("href") === currentPage
            );
        });

        const breadcrumb = $(".breadcrumb strong");

        if (breadcrumb) {
            const activeLink = $(`.nav-item[href="${currentPage}"]`);

            if (activeLink) {
                breadcrumb.textContent = activeLink.textContent.trim();
            } else {
                breadcrumb.textContent = currentPage
                    .replace("#", "")
                    .replace(/-/g, " ");
            }
        }
    }

    window.addEventListener("hashchange", updateNavigation);
    updateNavigation();


    /* =====================================================
       3. MOBILE SIDEBAR
    ===================================================== */

    const sidebar = $(".sidebar");

    $$(".menu-toggle, .mobile-menu-button").forEach(button => {
        button.addEventListener("click", () => {
            sidebar?.classList.toggle("mobile-open");
        });
    });

    document.addEventListener("click", event => {
        if (
            sidebar &&
            sidebar.classList.contains("mobile-open") &&
            !sidebar.contains(event.target) &&
            !event.target.closest(".menu-toggle") &&
            !event.target.closest(".mobile-menu-button")
        ) {
            sidebar.classList.remove("mobile-open");
        }
    });


    /* =====================================================
       4. PASSWORD VISIBILITY
    ===================================================== */

    $$(".password-toggle").forEach(button => {
        button.addEventListener("click", () => {
            const input = button.parentElement.querySelector("input");
            if (!input) return;

            const icon = button.querySelector("i");

            if (input.type === "password") {
                input.type = "text";
                icon?.classList.replace("fa-eye", "fa-eye-slash");
                button.setAttribute("aria-label", "Hide password");
            } else {
                input.type = "password";
                icon?.classList.replace("fa-eye-slash", "fa-eye");
                button.setAttribute("aria-label", "Show password");
            }
        });
    });


    /* =====================================================
       5. DYNAMIC USER INFORMATION
    ===================================================== */

    function updateUserInterface(user) {
        if (!user) return;

        currentUser = user;
        API.saveUser(user);

        const fullName = user.fullName || user.name || "ParkEasy User";
        const firstName = fullName.split(" ")[0];
        const initials = fullName
            .split(" ")
            .map(part => part.charAt(0))
            .slice(0, 2)
            .join("")
            .toUpperCase();

        const welcomeHeading = $(".welcome-section h1");

        if (welcomeHeading) {
            welcomeHeading.innerHTML =
                `Good afternoon, ${escapeHTML(firstName)} <span>👋</span>`;
        }

        const userNameElements = [
            $(".sidebar-user .user-details strong"),
            $(".topbar-profile strong"),
            $(".profile-card h2")
        ];

        userNameElements.forEach(element => {
            if (element) element.textContent = fullName;
        });

        const avatarElements = [
            $(".sidebar-user .avatar"),
            $(".topbar-profile .avatar"),
            $(".profile-avatar-large")
        ];

        avatarElements.forEach(element => {
            if (element) element.textContent = initials;
        });

        const profileEmail = $(".profile-form input[type='email']");

        if (profileEmail && user.email) {
            profileEmail.value = user.email;
        }

        const profileInputs = $(".profile-form")?.querySelectorAll("input");

        if (profileInputs?.length) {
            if (user.fullName) profileInputs[0].value = user.fullName;
            if (user.email) profileInputs[1].value = user.email;
            if (user.phone) profileInputs[2].value = user.phone;
        }
    }

    updateUserInterface(currentUser);


    /* =====================================================
       6. LOAD PARKING LOTS
    ===================================================== */

    async function loadParkingLots() {
        try {
            const response = await API.getParkingLots();
            parkingLots = getList(response);

            renderParkingCards();
            renderParkingLotTable();
            populateBookingLotSelect();
            updateParkingManagementStats();

            return parkingLots;
        } catch (error) {
            console.error("Parking lot loading error:", error);
            showMessage("Unable to load parking locations: " + error.message);
            return [];
        }
    }


    /* =====================================================
       7. PARKING CARD RENDERING
    ===================================================== */

    function createParkingCard(lot, index, popular = false) {
        const id = getLotId(lot);
        const available = getAvailableCount(lot);
        const rating = getRating(lot);
        const price = getLotPrice(lot, "Car");
        const imageClass = getParkingImageClass(index);
        const address = getLotAddress(lot);
        const total = getTotalCount(lot);

        return `
            <article class="parking-card" data-lot-id="${escapeHTML(id)}">
                <div class="parking-card-image ${imageClass}">
                    <span class="image-badge">
                        <i class="fa-solid fa-star"></i>
                        ${rating ? rating.toFixed(1) : "New"}
                    </span>
                    <span class="available-badge">
                        ${available} spots available
                    </span>
                </div>

                <div class="parking-card-body">
                    <h4>${escapeHTML(getLotName(lot))}</h4>

                    <p>
                        <i class="fa-solid fa-location-dot"></i>
                        ${escapeHTML(address)}
                    </p>

                    ${popular ? "" : `
                        <div class="parking-details">
                            <span><i class="fa-solid fa-car"></i> ${total} Total Slots</span>
                            <span><i class="fa-solid fa-shield"></i> Secure</span>
                        </div>
                    `}

                    <div class="parking-card-footer">
                        <div>
                            <strong>${money(price)}</strong>
                            <span>/hour</span>
                        </div>

                        <a href="#slot-booking"
                           class="small-book-button"
                           data-book-lot="${escapeHTML(id)}">
                           Book Now
                        </a>
                    </div>
                </div>
            </article>
        `;
    }

    function renderParkingCards() {
        const popularGrid = $(".popular-panel .parking-card-grid");
        const findGrid = $("#find-parking .parking-card-grid");

        if (!parkingLots.length) {
            const empty = `<div class="pe-empty-state">No parking locations are available yet.</div>`;

            if (popularGrid) popularGrid.innerHTML = empty;
            if (findGrid) findGrid.innerHTML = empty;

            return;
        }

        if (popularGrid) {
            popularGrid.innerHTML = parkingLots
                .slice(0, 3)
                .map((lot, index) => createParkingCard(lot, index, true))
                .join("");
        }

        if (findGrid) {
            let filtered = [...parkingLots];

            if (searchText) {
                filtered = filtered.filter(lot => {
                    const text = `${getLotName(lot)} ${getLotAddress(lot)} ${lot.city || ""}`
                        .toLowerCase();

                    return text.includes(searchText);
                });
            }

            if (currentFilter === "available") {
                filtered = filtered.filter(lot => getAvailableCount(lot) > 0);
            }

            if (currentFilter === "price") {
                filtered.sort((a, b) => getLotPrice(a) - getLotPrice(b));
            }

            if (currentFilter === "rating") {
                filtered.sort((a, b) => getRating(b) - getRating(a));
            }

            findGrid.innerHTML = filtered.length
                ? filtered.map((lot, index) => createParkingCard(lot, index)).join("")
                : `<div class="pe-empty-state">No parking locations match your search.</div>`;
        }

        const resultLabel = $(".results-label");

        if (resultLabel) {
            resultLabel.textContent = `${parkingLots.length} parking locations found`;
        }
    }


    /* =====================================================
       8. PARKING SEARCH & FILTER
    ===================================================== */

    const searchInputs = $$(".parking-search-field input, .top-search input");

    searchInputs.forEach(input => {
        input.addEventListener("input", () => {
            searchText = input.value.trim().toLowerCase();

            searchInputs.forEach(other => {
                if (other !== input) other.value = input.value;
            });

            renderParkingCards();
        });
    });

    $$(".filter-button").forEach(button => {
        const text = button.textContent.trim().toLowerCase();

        if (
            text === "all" ||
            text.includes("available") ||
            text.includes("price") ||
            text.includes("rating")
        ) {
            button.addEventListener("click", () => {
                $$("#find-parking .filter-button").forEach(btn =>
                    btn.classList.remove("active")
                );

                button.classList.add("active");

                if (text.includes("available")) currentFilter = "available";
                else if (text.includes("price")) currentFilter = "price";
                else if (text.includes("rating")) currentFilter = "rating";
                else currentFilter = "all";

                renderParkingCards();
            });
        }
    });

    const searchButton = $("#find-parking .search-filter-panel .primary-button");

    if (searchButton) {
        searchButton.addEventListener("click", () => {
            const locationInput = $("#find-parking .parking-search-field input[type='text']");

            searchText = locationInput?.value.trim().toLowerCase() || "";

            renderParkingCards();

            showMessage("Parking search updated.");
        });
    }


    /* =====================================================
       9. PARKING LOT MANAGEMENT TABLE
    ===================================================== */

    function renderParkingLotTable() {
        const tbody = $("#parking-lots .data-table tbody");

        if (!tbody) return;

        if (!parkingLots.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="pe-empty-state">
                        No parking facilities found.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = parkingLots.map((lot, index) => {
            const total = getTotalCount(lot);
            const available = getAvailableCount(lot);
            const occupied = Math.max(0, total - available);
            const percentage = total ? Math.round((occupied / total) * 100) : 0;
            const price = getLotPrice(lot);
            const status = lot.isActive === false ? "Inactive" :
                available > 0 ? "Open" : "Full";

            const statusClass = status === "Open" ? "completed" :
                status === "Full" ? "cancelled" : "cancelled";

            return `
                <tr data-lot-id="${escapeHTML(getLotId(lot))}">
                    <td>PL-${String(index + 1).padStart(3, "0")}</td>

                    <td>
                        <strong>${escapeHTML(getLotName(lot))}</strong>
                        <span class="table-secondary">
                            ${escapeHTML(getLotAddress(lot))}
                        </span>
                    </td>

                    <td>${escapeHTML(lot.category || "Parking")}</td>
                    <td>${total}</td>

                    <td>
                        <div class="occupancy">
                            <div class="occupancy-bar ${percentage >= 100 ? "full-bar" : ""}">
                                <span style="width:${percentage}%"></span>
                            </div>
                            <small>${occupied} / ${total}</small>
                        </div>
                    </td>

                    <td>${money(price)}</td>
                    <td><span class="status-badge ${statusClass}">${status}</span></td>
                    <td>
                        <button class="table-action"
                            data-manage-lot="${escapeHTML(getLotId(lot))}">
                            Manage
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
    }

    function updateParkingManagementStats() {
        const totalLots = parkingLots.length;
        const totalSpaces = parkingLots.reduce((sum, lot) => sum + getTotalCount(lot), 0);
        const availableSpaces = parkingLots.reduce((sum, lot) => sum + getAvailableCount(lot), 0);
        const occupiedSpaces = totalSpaces - availableSpaces;

        const cards = $$("#parking-lots .lot-management-stats .summary-card h2");

        if (cards[0]) cards[0].textContent = totalLots;
        if (cards[1]) cards[1].textContent = totalSpaces;
        if (cards[2]) cards[2].textContent = occupiedSpaces;
        if (cards[3]) cards[3].textContent = availableSpaces;
    }


    /* =====================================================
       10. POPULATE BOOKING LOCATION SELECT
    ===================================================== */

    function populateBookingLotSelect() {
        const form = $(".booking-form");
        const lotSelect = form?.querySelectorAll("select")[0];

        if (!lotSelect) return;

        const currentId = lotSelect.value;

        lotSelect.innerHTML = parkingLots.map(lot => `
            <option value="${escapeHTML(getLotId(lot))}">
                ${escapeHTML(getLotName(lot))}
            </option>
        `).join("");

        if (currentId && parkingLots.some(lot => String(getLotId(lot)) === currentId)) {
            lotSelect.value = currentId;
        }

        selectedLot = parkingLots.find(lot =>
            String(getLotId(lot)) === String(lotSelect.value)
        ) || parkingLots[0] || null;

        if (selectedLot) {
            lotSelect.value = getLotId(selectedLot);
            updateBookingPrice();
            loadSlotAvailability();
        }
    }

    const bookingLotSelect = $(".booking-form")?.querySelectorAll("select")[0];

    bookingLotSelect?.addEventListener("change", () => {
        selectedLot = parkingLots.find(lot =>
            String(getLotId(lot)) === String(bookingLotSelect.value)
        ) || null;

        selectedSlot = null;

        updateBookingPrice();
        loadSlotAvailability();
    });


    /* =====================================================
       11. PARKING SLOT AVAILABILITY
    ===================================================== */

    async function loadSlotAvailability() {
        const parkingMap = $(".parking-map");

        if (!parkingMap || !selectedLot) return;

        const lotId = getLotId(selectedLot);
        const vehicleType = getSelectedVehicleType();
        const slotType = getVehicleSlotType(vehicleType);

        const start = getBookingDateTime();
        const end = getBookingEndDateTime();

        let slots = [];

        try {
            // If date/time is supplied, check the backend availability endpoint.
            if (start && end && start > new Date()) {
                const response = await API.request(
                    `/parking/${lotId}/availability?startTime=${encodeURIComponent(start.toISOString())}&endTime=${encodeURIComponent(end.toISOString())}&type=${encodeURIComponent(slotType)}`
                );

                const result = response?.data || response;

                slots = Array.isArray(result?.slots)
                    ? result.slots
                    : Array.isArray(result)
                        ? result
                        : [];
            }

            // Fallback: fetch static lot slots when no date/time is selected.
            if (!slots.length) {
                const response = await API.getParkingSlots(lotId, { type: slotType });
                const result = response?.data || response;

                slots = Array.isArray(result?.slots)
                    ? result.slots
                    : Array.isArray(result)
                        ? result
                        : [];
            }

            renderSlots(slots);

        } catch (error) {
            console.error("Slot availability error:", error);

            // Fallback to the slots stored in the lot object.
            const fallbackSlots = getLotSlots(selectedLot).filter(slot => {
                const type = String(slot.slotType || "").toLowerCase();

                return type === slotType.toLowerCase() ||
                    (slotType === "Car" && type === "disabled");
            });

            renderSlots(fallbackSlots);

            showMessage("Could not refresh slot availability. Showing stored slots.");
        }
    }

    function renderSlots(slots) {
        const parkingMap = $(".parking-map");

        if (!parkingMap) return;

        if (!slots.length) {
            parkingMap.innerHTML = `
                <div class="pe-empty-state">
                    No slots available for this vehicle type.
                </div>
            `;
            selectedSlot = null;
            return;
        }

        // Keep the existing parking map and driveway styling.
        const rows = [];

        for (let i = 0; i < slots.length; i += 6) {
            rows.push(slots.slice(i, i + 6));
        }

        parkingMap.innerHTML = rows.map((row, rowIndex) => `
            <div class="parking-row">
                ${row.map(slot => {
                    const status = String(slot.status || "").toLowerCase();
                    const isAvailable = slot.available === true ||
                        status === "available";

                    const slotId = slot._id || slot.id || slot.slotId;
                    const slotNumber = slot.slotNumber || slot.number || "Slot";

                    return `
                        <button
                            class="parking-slot ${isAvailable ? "" : "occupied-slot"}"
                            ${isAvailable ? "" : "disabled"}
                            data-slot-id="${escapeHTML(slotId)}"
                            data-slot-number="${escapeHTML(slotNumber)}"
                            data-price="${Number(slot.pricePerHour || 0)}"
                            type="button">
                            ${escapeHTML(slotNumber)}
                        </button>
                    `;
                }).join("")}
            </div>

            ${rowIndex === 0 && rows.length > 1 ? `
                <div class="parking-driveway">
                    <i class="fa-solid fa-arrow-up"></i>
                    DRIVEWAY
                    <i class="fa-solid fa-arrow-down"></i>
                </div>
            ` : ""}
        `).join("");

        const availableCount = slots.filter(slot =>
            slot.available === true ||
            String(slot.status).toLowerCase() === "available"
        ).length;

        const availabilityBadge = $(".slot-selection-panel .panel-header .status-badge");

        if (availabilityBadge) {
            availabilityBadge.textContent = `${availableCount} Available`;
        }

        parkingMap.querySelectorAll(".parking-slot:not(.occupied-slot)").forEach(slot => {
            slot.addEventListener("click", () => {
                parkingMap.querySelectorAll(".parking-slot").forEach(other => {
                    other.classList.remove("selected-slot");
                });

                slot.classList.add("selected-slot");

                selectedSlot = {
                    id: slot.dataset.slotId,
                    slotNumber: slot.dataset.slotNumber,
                    pricePerHour: Number(slot.dataset.price || 0)
                };

                showMessage(`Slot ${selectedSlot.slotNumber} selected.`);
                updateBookingPrice();
            });
        });
    }

    // Reload slot availability when booking date, time, duration or vehicle changes.
    const bookingForm = $(".booking-form");

    bookingForm?.querySelectorAll("input, select").forEach(input => {
        input.addEventListener("change", () => {
            selectedSlot = null;

            updateBookingPrice();

            if (
                input.type === "date" ||
                input.type === "time" ||
                input.tagName === "SELECT"
            ) {
                loadSlotAvailability();
            }
        });
    });


    /* =====================================================
       12. BOOKING PRICE CALCULATOR
    ===================================================== */

    function updateBookingPrice() {
        const form = $(".booking-form");

        if (!form) return;

        const duration = getDurationHours();
        const vehicleType = getSelectedVehicleType();

        let hourlyPrice = selectedSlot?.pricePerHour;

        if (!hourlyPrice && selectedLot) {
            hourlyPrice = getLotPrice(selectedLot, vehicleType);
        }

        hourlyPrice = Number(hourlyPrice || 0);

        const total = duration * hourlyPrice;

        const priceDetails = $(".booking-price-details");

        if (priceDetails) {
            const rows = priceDetails.querySelectorAll("div");

            if (rows[0]) {
                rows.innerHTML = `<span>Parking Fee</span><strong>${money(hourlyPrice)}/hour</strong>`;
            }

            if (rows[1]) {
                rows.innerHTML = `<span>Duration</span><strong>${duration} ${duration === 1 ? "Hour" : "Hours"}</strong>`;
            }

            if (rows[2]) {
                rows.innerHTML = `<span>Total Amount</span><strong>${money(total)}</strong>`;
            }
        }

        const bookingHeading = $(".slot-selection-panel .panel-header p");

        if (bookingHeading && selectedLot) {
            bookingHeading.textContent = `${getLotName(selectedLot)} · ${getLotAddress(selectedLot)}`;
        }
    }


    /* =====================================================
       13. CONFIRM BOOKING
    ===================================================== */

    const confirmBookingButton = $(".booking-form .full-button");

    if (confirmBookingButton) {
        confirmBookingButton.addEventListener("click", async () => {

            if (!API.getToken()) {
                showMessage("Please log in before booking.");
                window.location.href = "login.html";
                return;
            }

            if (!selectedLot) {
                showMessage("Please select a parking location.");
                return;
            }

            if (!selectedSlot?.id) {
                showMessage("Please select an available parking slot.");
                return;
            }

            const form = $(".booking-form");
            const selects = form.querySelectorAll("select");
            const inputs = form.querySelectorAll("input");

            const vehicleType = selects[1]?.value || "Car";
            const vehicleNumber = [...inputs].find(input =>
                input.type === "text"
            )?.value.trim().toUpperCase();

            const dateInput = [...inputs].find(input => input.type === "date");
            const timeInput = [...inputs].find(input => input.type === "time");

            if (!vehicleNumber) {
                showMessage("Please enter your vehicle number.");
                return;
            }

            if (!dateInput?.value || !timeInput?.value) {
                showMessage("Please select the parking date and arrival time.");
                return;
            }

            const start = getBookingDateTime();
            const end = getBookingEndDateTime();

            if (!start || !end || start <= new Date()) {
                showMessage("Please select a valid future parking time.");
                return;
            }

            if (end <= start) {
                showMessage("Please select a valid parking duration.");
                return;
            }

            const bookingPayload = {
                parkingLotId: getLotId(selectedLot),
                slotId: selectedSlot.id,
                vehicleNumber,
                vehicleType,
                startTime: start.toISOString(),
                endTime: end.toISOString(),
                paymentMethod: "Cash"
            };

            confirmBookingButton.disabled = true;

            const originalText = confirmBookingButton.innerHTML;

            confirmBookingButton.innerHTML =
                `<i class="fa-solid fa-spinner fa-spin"></i> Booking...`;

            try {
                const result = await API.createBooking(bookingPayload);

                showMessage(result.message || "Booking created successfully!");

                selectedSlot = null;

                form.reset();

                await loadMyBookings();
                await loadParkingLots();

                window.location.hash = "#bookings";

            } catch (error) {
                console.error("Booking error:", error);
                showMessage(error.message || "Booking failed. Please try again.");
                await loadSlotAvailability();

            } finally {
                confirmBookingButton.disabled = false;
                confirmBookingButton.innerHTML = originalText;
            }
        });
    }


    /* =====================================================
       14. MY BOOKINGS
    ===================================================== */

    async function loadMyBookings() {
        if (!API.getToken()) {
            myBookings = [];
            renderBookings();
            return [];
        }

        try {
            const response = await API.getMyBookings();
            myBookings = getList(response);

            renderBookings();

            return myBookings;

        } catch (error) {
            console.error("Booking load error:", error);

            showMessage("Unable to load bookings: " + error.message);

            return [];
        }
    }

    function renderBookings() {
        const tbody = $("#bookings .data-table tbody");
        const recentList = $(".recent-bookings-panel .booking-list");

        const total = myBookings.length;
        const upcoming = myBookings.filter(booking =>
            getBookingStatus(booking) === "upcoming"
        ).length;

        const completed = myBookings.filter(booking =>
            getBookingStatus(booking) === "completed"
        ).length;

        const cancelled = myBookings.filter(booking =>
            getBookingStatus(booking) === "cancelled"
        ).length;

        const summaryCards = $$("#bookings .booking-summary-grid .summary-card h2");

        if (summaryCards[0]) summaryCards[0].textContent = total;
        if (summaryCards[1]) summaryCards[1].textContent = upcoming;
        if (summaryCards[2]) summaryCards[2].textContent = completed;
        if (summaryCards[3]) summaryCards[3].textContent = cancelled;

        if (tbody) {
            if (!myBookings.length) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="7" class="pe-empty-state">
                            You haven't made any bookings yet.
                            <br><br>
                            <a href="#find-parking" class="text-link">Find parking</a>
                        </td>
                    </tr>
                `;
            } else {
                tbody.innerHTML = myBookings.map(booking => {
                    const status = getBookingStatus(booking);
                    const lot = booking.parkingLot || booking.parkingLotId || {};
                    const lotName = lot.name || booking.parkingLotName || "Parking Location";
                    const lotAddress = lot.address || lot.city || "";
                    const bookingRef = booking.bookingReference || booking._id || booking.id;
                    const start = booking.startTime;
                    const end = booking.endTime;

                    const canCancel = status === "upcoming";

                    return `
                        <tr data-booking-id="${escapeHTML(booking._id || booking.id)}">
                            <td><strong>#${escapeHTML(bookingRef)}</strong></td>

                            <td>
                                <strong>${escapeHTML(lotName)}</strong>
                                <span class="table-secondary">${escapeHTML(lotAddress)}</span>
                            </td>

                            <td>
                                ${formatDate(start)}
                                <span class="table-secondary">
                                    ${formatTime(start)} – ${formatTime(end)}
                                </span>
                            </td>

                            <td>${escapeHTML(booking.slotNumber || "—")}</td>

                            <td><strong>${money(booking.totalAmount)}</strong></td>

                            <td>${statusBadge(status)}</td>

                            <td>
                                ${canCancel
                                    ? `<button class="table-action cancel-booking"
                                        data-booking-id="${escapeHTML(booking._id || booking.id)}">
                                        Cancel
                                       </button>`
                                    : `<button class="table-action"
                                        data-booking-details="${escapeHTML(booking._id || booking.id)}">
                                        Details
                                       </button>`
                                }
                            </td>
                        </tr>
                    `;
                }).join("");
            }
        }

        if (recentList) {
            const recent = [...myBookings]
                .sort((a, b) => new Date(b.createdAt || b.startTime) -
                    new Date(a.createdAt || a.startTime))
                .slice(0, 3);

            if (!recent.length) {
                recentList.innerHTML = `
                    <div class="pe-empty-state">
                        No recent bookings yet.
                    </div>
                `;
            } else {
                recentList.innerHTML = recent.map((booking, index) => {
                    const lot = booking.parkingLot || {};
                    const name = lot.name || booking.parkingLotName || "Parking Location";
                    const address = lot.address || lot.city || "";
                    const status = getBookingStatus(booking);

                    return `
                        <div class="booking-item">
                            <div class="booking-location-icon ${index === 1 ? "sand-bg" : index === 2 ? "purple-bg" : ""}">
                                <i class="fa-solid fa-square-parking"></i>
                            </div>

                            <div class="booking-info">
                                <strong>${escapeHTML(name)}</strong>
                                <span>
                                    <i class="fa-solid fa-location-dot"></i>
                                    ${escapeHTML(address)}
                                </span>
                                <small>
                                    ${formatDate(booking.startTime)} ·
                                    ${formatTime(booking.startTime)} – ${formatTime(booking.endTime)}
                                </small>
                            </div>

                            <div class="booking-right">
                                <strong>${money(booking.totalAmount)}</strong>
                                ${statusBadge(status)}
                            </div>
                        </div>
                    `;
                }).join("");
            }
        }

        updateDashboardBookingStats();
    }

    function updateDashboardBookingStats() {
        const dashboardStats = $$("#dashboard .stats-grid .stat-card h2");

        if (!dashboardStats.length) return;

        const completed = myBookings.filter(booking =>
            getBookingStatus(booking) === "completed"
        );

        const totalSpent = myBookings
            .filter(booking => booking.paymentStatus === "paid")
            .reduce((sum, booking) => sum + Number(booking.totalAmount || 0), 0);

        const totalBookings = myBookings.length;

        if (dashboardStats[0]) {
            dashboardStats[0].textContent = totalBookings;
        }

        if (dashboardStats[1]) {
            dashboardStats[1].textContent = money(totalSpent);
        }

        const durations = completed.map(booking =>
            Number(booking.durationHours || 0)
        ).filter(value => value > 0);

        const average = durations.length
            ? durations.reduce((sum, value) => sum + value, 0) / durations.length
            : 0;

        if (dashboardStats[2]) {
            dashboardStats[2].textContent = average
                ? `${average.toFixed(1)} hrs`
                : "0 hrs";
        }

        // Rating is not currently collected by the backend.
        // Keep the existing rating display until rating functionality is implemented.
    }


    /* =====================================================
       15. CANCEL BOOKING
    ===================================================== */

    document.addEventListener("click", async event => {
        const button = event.target.closest(".cancel-booking");

        if (!button) return;

        const bookingId = button.dataset.bookingId;

        if (!bookingId) return;

        if (!confirm("Are you sure you want to cancel this booking?")) {
            return;
        }

        button.disabled = true;

        try {
            const result = await API.cancelBooking(bookingId);

            showMessage(result.message || "Booking cancelled successfully.");

            await loadMyBookings();
            await loadParkingLots();

        } catch (error) {
            console.error("Cancel booking error:", error);
            showMessage(error.message || "Unable to cancel booking.");
            button.disabled = false;
        }
    });


    /* =====================================================
       16. PROFILE UPDATE
    ===================================================== */

    const profileForm = $(".profile-form");

    if (profileForm) {
        profileForm.addEventListener("submit", async event => {
            event.preventDefault();

            const inputs = profileForm.querySelectorAll("input");

            const profileData = {
                fullName: inputs[0]?.value.trim(),
                email: inputs[1]?.value.trim(),
                phone: inputs[2]?.value.trim()
            };

            try {
                const response = await API.updateProfile(profileData);
                const user = response.user || response.data?.user || response.data;

                if (user) updateUserInterface(user);

                showMessage(response.message || "Profile updated successfully.");

            } catch (error) {
                console.error("Profile update error:", error);
                showMessage(error.message || "Unable to update profile.");
            }
        });
    }

    // Activate the profile save button because the existing HTML has a
    // type="button" save button rather than a submit button.
    const profileSaveButton = $(".profile-form .primary-button");

    profileSaveButton?.addEventListener("click", () => {
        profileForm?.requestSubmit();
    });


    /* =====================================================
       17. SETTINGS API
    ===================================================== */

    async function loadSettings() {
        if (!API.getToken()) return;

        try {
            const response = await API.request("/auth/settings");
            const settings = response.data || response.settings || {};

            const notificationToggles = $$(".settings-panel input[type='checkbox']");

            const notificationValues = [
                settings.notifications?.bookingUpdates,
                settings.notifications?.reminders,
                settings.notifications?.promotionalOffers
            ];

            notificationToggles.forEach((toggle, index) => {
                if (notificationValues[index] !== undefined) {
                    toggle.checked = notificationValues[index];
                }
            });

        } catch (error) {
            console.warn("Settings loading:", error.message);
        }
    }

    const settingsToggles = $$(".settings-panel input[type='checkbox']");

    settingsToggles.forEach((toggle, index) => {
        toggle.addEventListener("change", async () => {
            if (!API.getToken()) {
                showMessage("Please log in to save your settings.");
                return;
            }

            const payload = {
                notifications: {
                    bookingUpdates: settingsToggles[0]?.checked ?? true,
                    reminders: settingsToggles[1]?.checked ?? true,
                    promotionalOffers: settingsToggles[2]?.checked ?? false
                }
            };

            try {
                await API.request("/auth/settings", {
                    method: "PUT",
                    body: JSON.stringify(payload)
                });

                showMessage("Settings saved.");

            } catch (error) {
                showMessage(error.message || "Unable to save settings.");
            }
        });
    });


    /* =====================================================
       18. NOTIFICATION BUTTON
    ===================================================== */

    $$(".notification-button").forEach(button => {
        button.addEventListener("click", () => {
            showMessage("You are all caught up!");
        });
    });


    /* =====================================================
       19. LOGOUT
    ===================================================== */

    $$(".logout-button, [data-logout], .danger-button").forEach(button => {
        button.addEventListener("click", event => {
            const isLogout = button.textContent.toLowerCase().includes("log out") ||
                button.classList.contains("logout-button") ||
                button.hasAttribute("data-logout");

            if (!isLogout) return;

            event.preventDefault();

            if (!confirm("Are you sure you want to log out?")) {
                return;
            }

            API.logout();
        });
    });


    /* =====================================================
       20. FORGOT PASSWORD
    ===================================================== */

    $$(".forgot-password, a[href='#forgot-password']").forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();
            showMessage("Password recovery is not implemented yet.");
        });
    });


    /* =====================================================
       21. DATE INPUT VALIDATION
    ===================================================== */

    $$("input[type='date']").forEach(input => {
        input.min = getTodayString();
    });


    /* =====================================================
       22. QUICK ACTIONS & BOOK PARKING LINKS
    ===================================================== */

    document.addEventListener("click", event => {
        const bookLink = event.target.closest("[data-book-lot]");

        if (bookLink) {
            const lotId = bookLink.dataset.bookLot;

            selectedLot = parkingLots.find(lot =>
                String(getLotId(lot)) === String(lotId)
            );

            const select = $(".booking-form")?.querySelectorAll("select")[0];

            if (select && selectedLot) {
                select.value = getLotId(selectedLot);
            }

            window.location.hash = "#slot-booking";

            loadSlotAvailability();
        }

        const quickAction = event.target.closest(".quick-action");

        if (quickAction) {
            const href = quickAction.getAttribute("href");

            if (href?.startsWith("#")) {
                window.location.hash = href;
            }
        }
    });


    /* =====================================================
       23. ADMIN BUTTONS
    ===================================================== */

    const addLotButton = $("#parking-lots .page-heading .primary-button");

    if (addLotButton) {
        addLotButton.addEventListener("click", () => {
            if (currentUser.role !== "admin") {
                showMessage("Only administrators can add parking facilities.");
                return;
            }

            showMessage("Admin lot creation API is ready. Admin form UI is the next enhancement.");
        });
    }


    /* =====================================================
       24. INITIAL DATA LOAD
    ===================================================== */

    async function initializeParkEasy() {
        setPageHeadingDate();

        await loadParkingLots();
        await loadMyBookings();
        await loadSettings();

        updateNavigation();

        console.log("ParkEasy frontend and API integration initialized.");
    }

    initializeParkEasy();

});