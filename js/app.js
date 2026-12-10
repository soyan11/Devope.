import { supabase, isConfigured } from "./supabase.js";

const app = document.querySelector("#app");
const toastRegion = document.querySelector("#toast-region");

const state = {
  session: null,
  profile: null,
  page: "dashboard",
  rooms: [],
  customers: [],
  bookings: [],
  payments: [],
  search: "",
  customerRecord: null,
  customerRooms: [],
  customerBookings: [],
  customerPayments: [],
  customerTab: "rooms"
};

const money = value => new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 2
}).format(Number(value || 0));

const today = () => new Date().toISOString().slice(0, 10);
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

function toast(message, type = "success") {
  const node = document.createElement("div");
  node.className = `toast ${type}`;
  node.textContent = message;
  toastRegion.append(node);
  setTimeout(() => node.remove(), 3500);
}

function showConfigError() {
  app.innerHTML = `
    <main class="setup-screen">
      <section class="setup-card">
        <div class="brand-mark">DS</div>
        <p class="eyebrow">DREAM STAY HOTEL</p>
        <h1>Connect your hotel workspace</h1>
        <p class="muted">Your project files are ready. Add your Supabase project details to connect the database.</p>
        <ol class="setup-list">
          <li>Open <b>js/config.js</b> in VS Code.</li>
          <li>Replace <code>YOUR-PROJECT</code> with your Supabase Project URL.</li>
          <li>Paste your Supabase Publishable key.</li>
          <li>Save the file and refresh the page.</li>
        </ol>
        <a class="button button-gold" href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Open Supabase Dashboard ↗</a>
      </section>
    </main>`;
}

function renderLogin() {
  app.innerHTML = `
    <main class="login-layout">
      <section class="login-photo">
        <div class="photo-overlay"></div>
        <div class="login-brand"><span class="brand-mark">DS</span><span>DREAM STAY <small>HOTEL & RESIDENCE</small></span></div>
        <div class="login-quote">
          <p class="eyebrow">WELCOME TO DREAM STAY</p>
          <h1>Every stay,<br><em>a beautiful story.</em></h1>
          <p>Thoughtful hospitality begins with thoughtful management.</p>
        </div>
        <p class="photo-footer">A calm, considered approach to hotel management.</p>
      </section>
      <section class="login-panel">
        <div class="login-box">
          <p class="eyebrow gold-text">EMPLOYEE WORKSPACE</p>
          <h2>Welcome back</h2>
          <p class="muted">Sign in to manage your hotel.</p>
          <form id="login-form" class="form-stack">
            <label>Email address<input name="email" type="email" placeholder="you@hotel.com" autocomplete="username" required></label>
            <label>Password
  <div class="password-input-wrapper">
    <input
      id="employee-password"
      name="password"
      type="password"
      placeholder="Enter your password"
      autocomplete="current-password"
      required
      minlength="6"
    >
    <button type="button" class="password-toggle" data-password-toggle="employee-password">
      👁
    </button>
  </div>
</label>
            <button class="button button-gold full-width" type="submit">Employee sign in <span>→</span></button>
          </form>
          <div class="login-switch"><span>Are you a guest?</span><button class="text-button" id="customer-entry" type="button">Browse rooms & customer login →</button></div>
          <p class="login-note">Employee accounts are managed by the hotel administrator.</p>
          <p class="tiny-note">School project demo. Do not enter real payment-card information.</p>
        </div>
      </section>
    </main>`;
  document.querySelector("#login-form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const button = event.currentTarget.querySelector("button");
    button.disabled = true;
    button.textContent = "Signing in…";
    const { error } = await supabase.auth.signInWithPassword({
      email: form.get("email"), password: form.get("password")
    });
    if (error) toast(error.message, "error");
    button.disabled = false;
    button.innerHTML = 'Employee sign in <span>→</span>';
  });
  document.querySelector("#customer-entry").addEventListener("click", () => renderCustomerAuth("login"));
}

function renderCustomerAuth(mode = "login") {
  const registering = mode === "signup";
  app.innerHTML = `
    <main class="customer-auth-page">
      <header class="customer-topbar"><a class="customer-brand" href="#"><span class="brand-mark">DS</span><span>DREAM STAY<small>HOTEL & RESIDENCE</small></span></a><button class="text-button" id="employee-entry">Employee login →</button></header>
      <section class="customer-auth-card">
        <p class="eyebrow gold-text">DREAM STAY HOTEL</p>
        <h1>${registering ? "Create your guest account" : "Welcome to Dream Stay"}</h1>
        <p class="muted">${registering ? "Register to book rooms and view your reservations." : "Sign in to explore rooms, make reservations and check your bookings."}</p>
        <form id="customer-auth-form" class="form-stack">
          ${registering ? '<label>Full name<input name="full_name" type="text" placeholder="Your full name" autocomplete="name" required></label>' : ""}
          <label>Email address<input name="email" type="email" placeholder="you@example.com" autocomplete="email" required></label>
          <label>Password<input name="password" type="password" placeholder="At least 6 characters" autocomplete="${registering ? "new-password" : "current-password"}" required minlength="6"></label>
          <button class="button button-gold full-width" type="submit">${registering ? "Create customer account" : "Customer sign in"} <span>→</span></button>
        </form>
        <p class="login-switch">${registering ? "Already registered?" : "New to Dream Stay?"} <button class="text-button" id="toggle-customer-auth" type="button">${registering ? "Sign in" : "Create an account"}</button></p>
        <p class="tiny-note">Demo project. Customer accounts are separate from employee accounts.</p>
      </section>
    </main>`;
  document.querySelector("#employee-entry").addEventListener("click", renderLogin);
  document.querySelector("#toggle-customer-auth").addEventListener("click", () => renderCustomerAuth(registering ? "login" : "signup"));
  document.querySelector("#customer-auth-form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const button = event.currentTarget.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = registering ? "Creating account…" : "Signing in…";
    try {
      if (registering) {
        const { data, error } = await supabase.auth.signUp({
          email: String(form.get("email")).trim(),
          password: form.get("password"),
          options: { data: { full_name: String(form.get("full_name")).trim() } }
        });
        if (error) throw error;
        if (!data.session) {
          toast("Account created. Check your email to confirm, then sign in.");
          renderCustomerAuth("login");
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: String(form.get("email")).trim(), password: form.get("password")
        });
        if (error) throw error;
      }
    } catch (error) {
      toast(error.message || "Could not complete customer sign-in.", "error");
      button.disabled = false;
      button.textContent = registering ? "Create customer account →" : "Customer sign in →";
    }
  });
}


const roomPhoto = (type, index = 0) => {
  const photos = {
    standard: [
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=85",
      "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1000&q=85",
      "https://images.unsplash.com/photo-1617104678098-de229db51175?auto=format&fit=crop&w=1000&q=85"
    ],
    deluxe: [
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=85",
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=85"
    ],
    suite: [
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=85",
      "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1000&q=85"
    ],
    family: [
      "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1000&q=85",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=85"
    ]
  };

  const key = String(type || "standard").toLowerCase();
  const list = photos[key] || photos.standard;

  return list[index % list.length];
};




async function loadCustomerData() {
  // Load available rooms and this customer's bookings
  const [roomsResult, bookingsResult] = await Promise.all([
    supabase
      .from("rooms")
      .select("*, room_reviews(rating)")
      .eq("status", "available")
      .order("room_number"),

    supabase
      .from("bookings")
      .select("*, rooms(room_number, room_type, price_per_night)")
      .eq("customer_id", state.customerRecord.id)
      .order("created_at", { ascending: false })
  ]);

  if (roomsResult.error) throw roomsResult.error;
  if (bookingsResult.error) throw bookingsResult.error;

  state.customerRooms = roomsResult.data || [];
  state.customerBookings = bookingsResult.data || [];

  // Find payments using the customer's booking IDs
  const bookingIds = state.customerBookings.map(
    booking => booking.id
  );

  if (bookingIds.length > 0) {
    const paymentsResult = await supabase
      .from("payments")
      .select("*")
      .in("booking_id", bookingIds)
      .order("created_at", { ascending: false });

    if (paymentsResult.error) throw paymentsResult.error;

    state.customerPayments = paymentsResult.data || [];
  } else {
    state.customerPayments = [];
  }
}





function renderCustomerPortal() {

  const name =
    state.customerRecord?.full_name ||
    state.session?.user?.email ||
    "Guest";

  let content = "";

  // 1. EXPLORE ROOMS


  if (state.customerTab === "rooms") {
    const roomTypes = [
      ...new Set(
        state.customerRooms.map(room =>
          String(room.room_type || "Other")
        )
      )
    ];

    const lowestPrice = state.customerRooms.length
      ? Math.min(
        ...state.customerRooms.map(room =>
          Number(room.price_per_night || 0)
        )
      )
      : 0;

    content = `
    <section class="customer-hero">
      <div class="customer-hero-content">
        <p class="eyebrow">YOUR NEXT STAY STARTS HERE</p>
        <h1>Find your perfect stay, ${esc(name.split(" ")[0])}.</h1>
        <p>
          Discover comfortable rooms and enjoy a relaxing experience
          at Dream Stay Hotel.
        </p>
        <a href="#room-list" class="button button-gold">
          Explore our rooms <span>↓</span>
        </a>
      </div>

      <div class="customer-hero-decoration">
        <span>DS</span>
        <small>YOUR COMFORT, OUR PRIORITY</small>
      </div>
    </section>

    <section class="customer-room-overview">
      <div>
        <span>ROOMS LISTED</span>
        <strong>${state.customerRooms.length}</strong>
      </div>
      <div>
        <span>STARTING FROM</span>
        <strong>${money(lowestPrice)} <small>/ night</small></strong>
      </div>
      <div>
        <span>YOUR DESTINATION</span>
        <strong>Dream Stay Hotel</strong>
      </div>
    </section>

    <section class="room-list-section" id="room-list">
      <div class="room-section-heading">
        <div>
          <p class="eyebrow">DISCOVER YOUR ROOM</p>
          <h2>Our available rooms</h2>
          <p>Choose the room that matches your stay.</p>
        </div>
        <span class="room-result-count" id="room-result-count">
          ${state.customerRooms.length} rooms found
        </span>
      </div>

      <div class="customer-room-toolbar">
        <label class="room-search">
          <span>⌕</span>
          <input
            id="room-search-input"
            type="search"
            placeholder="Search room number or type..."
          >
        </label>

        <select id="room-type-filter">
          <option value="all">All room types</option>
          ${roomTypes.map(type => `
            <option value="${esc(type.toLowerCase())}">
              ${esc(type)}
            </option>
          `).join("")}
        </select>

        <select id="room-price-sort">
          <option value="default">Sort: Recommended</option>
          <option value="low">Price: Low to high</option>
          <option value="high">Price: High to low</option>
        </select>
      </div>

      <div class="customer-room-grid" id="customer-room-grid">
        ${state.customerRooms.length
        ? state.customerRooms.map((room, index) => {
          const reviews = room.room_reviews || [];
          const reviewCount = reviews.length;

          const averageRating = reviewCount
            ? reviews.reduce(
              (sum, review) =>
                sum + Number(review.rating || 0),
              0
            ) / reviewCount
            : 0;

          const roundedRating = Math.round(averageRating);

          const amenities = Array.isArray(room.amenities)
            ? room.amenities
            : [];

          return `
                  <article
                    class="customer-room-card"
                    data-room-name="room ${esc(room.room_number)} ${esc(room.room_type)}"
                    data-room-type="${esc(String(room.room_type || "other").toLowerCase())}"
                    data-price="${Number(room.price_per_night || 0)}"
                  >
                    <div class="room-image-wrap">
                      <img
                        src="${roomPhoto(room.room_type, index)}"
                        alt="${esc(room.room_type)} hotel room"
                        loading="lazy"
                      >
                      <span class="room-image-badge">Dream Stay</span>
                    </div>

                    <div class="customer-room-body">
                      <div class="room-card-topline">
                        <span class="room-type-label">
                          ${esc(room.room_type)}
                        </span>
                        <span class="room-available-label">
                          <i></i> Available
                        </span>
                      </div>

                      <h2>Room ${esc(room.room_number)}</h2>

                      <p>
                        Enjoy a comfortable and welcoming stay
                        at Dream Stay Hotel.
                      </p>

                      <div class="room-rating">
                        <span class="room-stars">
                          ${reviewCount
              ? "★".repeat(roundedRating) +
              "☆".repeat(5 - roundedRating)
              : "☆☆☆☆☆"
            }
                        </span>
                        <b>
                          ${reviewCount ? averageRating.toFixed(1) : "No rating"}
                        </b>
                        <small>(${reviewCount} reviews)</small>
                      </div>

                      <div class="room-detail-meta">
                        <span>👥 ${esc(room.max_guests || 2)} Guests</span>
                        <span>🛏️ ${esc(room.bed_type || "Standard bed")}</span>
                        <span>📐 ${esc(room.room_size_sqm || "—")} m²</span>
                      </div>

                      <div class="room-amenities">
                        ${amenities.length
              ? amenities.map(item =>
                `<span>${esc(item)}</span>`
              ).join("")
              : "<span>Comfortable accommodation</span>"
            }
                      </div>

                      <div class="customer-room-bottom">
                        <div>
                          <strong>${money(room.price_per_night)}</strong>
                          <small>/ night</small>
                        </div>

                        <button
                          class="button button-gold book-room"
                          data-room-id="${esc(room.id)}"
                        >
                          View & book <span>→</span>
                        </button>
                      </div>
                    </div>
                  </article>
                `;
        }).join("")
        : `
              <div class="empty-state">
                <b>No available rooms right now</b>
                <p>Please check again later or contact reception.</p>
              </div>
            `
      }
      </div>

      <div class="room-no-results" id="room-no-results" hidden>
        <span>⌕</span>
        <b>No matching rooms found</b>
        <p>Try another room number or change your filters.</p>
      </div>
    </section>
  `;
  }



  // 2. MY BOOKINGS
  else if (state.customerTab === "bookings") {
    content = `
      <section class="customer-welcome">
        <p class="eyebrow">YOUR ACCOUNT</p>
        <h1>My reservations</h1>
        <p>Review the bookings you have made with Dream Stay Hotel.</p>
      </section>

      <section class="panel customer-bookings-panel">
        ${state.customerBookings.length
        ? `
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ROOM</th>
                      <th>CHECK-IN</th>
                      <th>CHECK-OUT</th>
                      <th>TOTAL</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>

                  <tbody>
                    ${state.customerBookings.map(b => `
                      <tr>
                        <td>
                          ${esc(b.rooms?.room_number || "—")}
                          · ${esc(b.rooms?.room_type || "Room")}
                        </td>
                        <td>${esc(b.check_in)}</td>
                        <td>${esc(b.check_out)}</td>
                        <td>${money(b.total_price)}</td>
                        <td>${statusPill(b.status)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            `
        : `
              <div class="empty-state">
                <b>You have no bookings yet</b>
                <p>Browse available rooms to make your first reservation.</p>
              </div>
            `
      }
      </section>
    `;
  }

  // 3. PAYMENT HISTORY


  else if (state.customerTab === "payments") {
    content = `
    <section class="customer-welcome">
      <p class="eyebrow">SECURE CHECKOUT</p>
      <h1>Payment & Checkout</h1>
      <p>Choose your preferred payment method.</p>
    </section>

    <section class="panel customer-bookings-panel">
      <h2>Choose Payment Method</h2>

      <div class="payment-method-options">
        <button class="button button-gold" id="show-qr">
          QR Payment
        </button>
        <button class="button button-outline" id="show-visa">
          VISA Card
        </button>
      </div>

      <div id="payment-demo-content">
        <div class="payment-demo">
          <h3>Scan QR Code</h3>
          <p>Demo payment for Dream Stay Hotel</p>

          <div class="demo-qr">
            <svg width="210" height="210" viewBox="0 0 210 210">
              <rect width="210" height="210" fill="white"/>
              <path fill="black" d="
                M10 10h60v60H10z M20 20v40h40V20z M30 30h20v20H30z
                M140 10h60v60h-60z M150 20v40h40V20z M160 30h20v20h-20z
                M10 140h60v60H10z M20 150v40h40v-40z M30 160h20v20H30z
                M85 10h10v10H85z M105 10h15v10h-15z
                M85 35h15v10H85z M110 35h10v20h-10z
                M80 85h15v15H80z M105 85h10v20h-10z
                M135 85h15v15h-15z M165 85h15v15h-15z
                M85 115h15v15H85z M115 115h15v15h-15z
                M145 115h15v15h-15z M175 115h15v15h-15z
                M85 145h15v15H85z M115 145h15v15h-15z
                M145 155h15v15h-15z M175 175h15v15h-15z
              "/>
              <text x="105" y="108" text-anchor="middle"
                    font-size="15" font-weight="bold" fill="#222">
                DEMO
              </text>
            </svg>
          </div>

          <strong>DEMO ONLY — NOT FOR REAL PAYMENT</strong>
          <p>This decorative QR code cannot process payments.</p>
        </div>
      </div>
    </section>
  `;
  }



  // 4. HOTEL MAP
  else if (state.customerTab === "map") {
    content = `
      <section class="customer-welcome">
        <p class="eyebrow">FIND OUR HOTEL</p>
        <h1>Hotel Location</h1>
        <p>Find Dream Stay Hotel and plan your visit.</p>
      </section>

      <section class="panel customer-bookings-panel">
        <div class="empty-state">
          <b>Dream Stay Hotel Map</b>
          
<div class="customer-location-card">
  <div class="customer-location-info">
    <span class="location-kicker">FIND YOUR WAY</span>
    <h2>Visit Dream Stay Hotel</h2>
    <p>
      Find our location and plan your journey before arriving.
    </p>

    <div class="customer-address">
      <span class="location-icon">⌖</span>
      <div>
        <strong>Passerelles numériques Cambodia (PNC)</strong>
        <small>Phnom Penh, Cambodia</small>
      </div>
    </div>

    <a
      class="customer-map-button"
      href="https://www.google.com/maps/place/Passerelles+num%C3%A9riques+Cambodia+(PNC)/@11.5522713,104.8798573,2876m/data=!3m1!1e3!4m6!3m5!1s0x310951add5e2cd81:0x171e0b69c7c6f7ba!8m2!3d11.5508551!4d104.8830826"
      target="_blank"
      rel="noopener noreferrer">
      Get directions ↗
    </a>
  </div>

  <div class="customer-map-frame">
    <iframe
      src="https://www.google.com/maps?q=11.5508551,104.8830826&output=embed"
      title="Dream Stay Hotel location"
      loading="lazy"
      allowfullscreen>
    </iframe>
  </div>
</div>

        </div>
      </section>
    `;
  }

  // CUSTOMER WEBSITE
  app.innerHTML = `
    <div class="customer-site">

      <header class="customer-site-header">

        <a class="customer-brand" href="#">
          <span class="brand-mark">DS</span>
          <span>
            DREAM STAY
            <small>HOTEL & RESIDENCE</small>
          </span>
        </a>

        <nav>
          <button class="customer-nav ${state.customerTab === "rooms" ? "active" : ""}"
                  data-customer-tab="rooms">
            Explore rooms
          </button>

          <button class="customer-nav ${state.customerTab === "bookings" ? "active" : ""}"
                  data-customer-tab="bookings">
            My bookings
          </button>

          <button class="customer-nav ${state.customerTab === "payments" ? "active" : ""}"
                  data-customer-tab="payments">
            Payments
          </button>

          <button class="customer-nav ${state.customerTab === "map" ? "active" : ""}"
                  data-customer-tab="map">
            Hotel Map
          </button>
        </nav>

        <div class="customer-account">
          <span>${esc(name)}</span>
          <button class="text-button" id="customer-signout">
            Sign out
          </button>
        </div>

      </header>

      <main class="customer-main">
        ${content}

        <section class="customer-contact">
          <div>
            <b>Need help with your stay?</b>
            <p>
              Our hotel team can help with your reservation.
              Please contact reception directly.
            </p>
          </div>

          <span>Dream Stay Hotel · Guest Services</span>
        </section>
      </main>

    </div>
  `;

  // NAVIGATION
  document.querySelectorAll("[data-customer-tab]").forEach(button => {
    button.addEventListener("click", async () => {
      state.customerTab = button.dataset.customerTab;

      await loadCustomerData();

      renderCustomerPortal();
    });
  });

  // SIGN OUT
  document.querySelector("#customer-signout")
    .addEventListener("click", async () => {
      await supabase.auth.signOut();
    });

  // BOOK ROOM

  // CUSTOMER ROOM SEARCH, FILTER AND SORT
  const roomSearch = document.querySelector("#room-search-input");
  const roomTypeFilter = document.querySelector("#room-type-filter");
  const roomPriceSort = document.querySelector("#room-price-sort");
  const roomGrid = document.querySelector("#customer-room-grid");
  const roomCount = document.querySelector("#room-result-count");
  const noRoomResults = document.querySelector("#room-no-results");

  if (roomSearch && roomTypeFilter && roomPriceSort && roomGrid) {
    const updateRoomDisplay = () => {
      const search = roomSearch.value.trim().toLowerCase();
      const selectedType = roomTypeFilter.value;

      const cards = [
        ...roomGrid.querySelectorAll(".customer-room-card")
      ];

      cards.forEach(card => {
        const matchesSearch =
          card.dataset.roomName.toLowerCase().includes(search);

        const matchesType =
          selectedType === "all" ||
          card.dataset.roomType === selectedType;

        card.hidden = !(matchesSearch && matchesType);
      });

      const visibleCards = cards.filter(card => !card.hidden);

      if (roomPriceSort.value === "low") {
        visibleCards.sort(
          (a, b) => Number(a.dataset.price) - Number(b.dataset.price)
        );
      } else if (roomPriceSort.value === "high") {
        visibleCards.sort(
          (a, b) => Number(b.dataset.price) - Number(a.dataset.price)
        );
      }

      visibleCards.forEach(card => roomGrid.appendChild(card));

      if (roomCount) {
        roomCount.textContent =
          `${visibleCards.length} rooms found`;
      }

      if (noRoomResults) {
        noRoomResults.hidden = visibleCards.length !== 0;
      }
    };

    roomSearch.addEventListener("input", updateRoomDisplay);
    roomTypeFilter.addEventListener("change", updateRoomDisplay);
    roomPriceSort.addEventListener("change", updateRoomDisplay);
  }

  document.querySelectorAll(".book-room").forEach(button => {
    button.addEventListener("click", () => {
      const room = state.customerRooms.find(
        item => item.id === button.dataset.roomId
      );

      if (room) {
        openCustomerBookingForm(room);
      }
    });
  });
  // PAYMENT BUTTONS

  // PAYMENT BUTTONS
  const qrButton = document.querySelector("#show-qr");
  const visaButton = document.querySelector("#show-visa");
  const paymentContent = document.querySelector("#payment-demo-content");

  if (qrButton && visaButton && paymentContent) {

    qrButton.addEventListener("click", () => {
      paymentContent.innerHTML = `
      <div class="payment-demo">
        <h3>Scan QR Code</h3>
        <p>Demo payment for Dream Stay Hotel</p>
        <div class="demo-qr">
          <svg width="210" height="210" viewBox="0 0 210 210">
            <rect width="210" height="210" fill="white"/>
            <path fill="black" d="
              M10 10h60v60H10z M20 20v40h40V20z M30 30h20v20H30z
              M140 10h60v60h-60z M150 20v40h40V20z M160 30h20v20h-20z
              M10 140h60v60H10z M20 150v40h40v-40z M30 160h20v20H30z
              M85 10h10v10H85z M105 10h15v10h-15z
              M85 35h15v10H85z M110 35h10v20h-10z
              M80 85h15v15H80z M105 85h10v20h-10z
              M135 85h15v15h-15z M165 85h15v15h-15z
              M85 115h15v15H85z M115 115h15v15h-15z
              M145 115h15v15h-15z M175 115h15v15h-15z
              M85 145h15v15H85z M115 145h15v15h-15z
              M145 155h15v15h-15z M175 175h15v15h-15z
            "/>
          </svg>
        </div>
        <strong>DEMO ONLY — NOT FOR REAL PAYMENT</strong>
        <p>This decorative QR code cannot process payments.</p>
      </div>
    `;
    });

    visaButton.addEventListener("click", () => {
      paymentContent.innerHTML = `
      <div class="payment-demo">
        <h3>VISA Card Payment</h3>
        <p>Demo payment option for Dream Stay Hotel</p>

        <div class="visa-demo-card">
          <div class="visa-card-top">
            <span>DREAM STAY HOTEL</span>
            <strong>VISA</strong>
          </div>

          <div class="visa-card-chip"></div>

          <h2>DEMO PAYMENT</h2>
          <div class="visa-card-bottom">
            <span>DEMO CARD</span>
            <span>NOT REAL</span>
          </div>
        </div>

        <strong>DEMO ONLY — NOT FOR REAL PAYMENT</strong>
        <p>No card details are collected and no payment is processed.</p>
      </div>
    `;
    });
  }
}



function openCustomerBookingForm(room) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const iso = date => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const tomorrowISO = iso(tomorrow);

  const modalRoot = document.createElement("div");
  modalRoot.id = "customer-booking-modal";

  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <section class="modal customer-booking-modal">
        <div class="modal-heading">
          <div>
            <p class="eyebrow">DREAM STAY HOTEL</p>
            <h2>Reserve Your Stay</h2>
          </div>
          <button class="icon-button close-booking" type="button">×</button>
        </div>

        <div class="customer-booking-room">
          <span>SELECTED ROOM</span>
          <h3>Room ${esc(room.room_number)}</h3>
          <p>${esc(room.room_type)} accommodation</p>
          <strong>${money(room.price_per_night)} <small>/ night</small></strong>
        </div>

        <form id="checkout-date-form" class="modal-form">
          <div class="form-grid">
            <label>
              Check-in date
              <input name="check_in" type="date"
                min="${tomorrowISO}" value="${tomorrowISO}" required>
            </label>

            <label>
              Check-out date
              <input name="check_out" type="date"
                min="${tomorrowISO}" required>
            </label>
          </div>

          <div id="booking-summary" class="booking-summary">
            <span>Select your dates to calculate your stay.</span>
          </div>

          <div class="customer-booking-notice">
            <strong>How booking works</strong>
            <p>Send your reservation request first. The hotel team will review and confirm your booking.</p>
            <p>Payment is not collected in this demo booking step.</p>
          </div>

          <div class="modal-actions">
            <button type="button" class="button button-light close-booking">
              Cancel
            </button>
            <button type="submit" class="button button-gold">
              Submit booking request →
            </button>
          </div>
        </form>
      </section>
    </div>
  `;

  document.body.append(modalRoot);

  const closeModal = () => modalRoot.remove();

  modalRoot.querySelectorAll(".close-booking").forEach(button => {
    button.addEventListener("click", closeModal);
  });

  const form = modalRoot.querySelector("#checkout-date-form");
  const checkInInput = form.elements.check_in;
  const checkOutInput = form.elements.check_out;
  const summary = modalRoot.querySelector("#booking-summary");
  const submitButton = form.querySelector('[type="submit"]');

  function updateSummary() {
    const checkIn = checkInInput.value;
    const checkOut = checkOutInput.value;

    checkOutInput.min = checkIn || tomorrowISO;

    if (!checkIn || !checkOut) {
      summary.innerHTML = "<span>Select your dates to calculate your stay.</span>";
      return;
    }

    const nights = Math.round(
      (new Date(`${checkOut}T00:00:00`) -
        new Date(`${checkIn}T00:00:00`)) / 86400000
    );

    if (nights < 1) {
      summary.innerHTML = `
        <strong class="booking-error">
          Please select a valid check-out date.
        </strong>
      `;
      return;
    }

    const total = nights * Number(room.price_per_night);

    summary.innerHTML = `
      <div class="booking-summary-row">
        <span>Check-in</span><strong>${esc(checkIn)}</strong>
      </div>
      <div class="booking-summary-row">
        <span>Check-out</span><strong>${esc(checkOut)}</strong>
      </div>
      <div class="booking-summary-row">
        <span>Number of nights</span><strong>${nights}</strong>
      </div>
      <div class="booking-summary-total">
        <span>Estimated total</span>
        <strong>${money(total)}</strong>
      </div>
    `;
  }

  checkInInput.addEventListener("change", () => {
    checkOutInput.value = "";
    updateSummary();
  });

  checkOutInput.addEventListener("change", updateSummary);

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const checkIn = checkInInput.value;
    const checkOut = checkOutInput.value;

    const nights = Math.round(
      (new Date(`${checkOut}T00:00:00`) -
        new Date(`${checkIn}T00:00:00`)) / 86400000
    );

    if (!checkIn || !checkOut || nights < 1) {
      toast("Please select valid booking dates.", "error");
      return;
    }

    const total = nights * Number(room.price_per_night);

    submitButton.disabled = true;
    submitButton.textContent = "Checking availability...";

    try {
      // Check whether this room already has an overlapping booking.
      const { data: conflicts, error: conflictError } = await supabase
        .from("bookings")
        .select("id")
        .eq("room_id", room.id)
        .lt("check_in", checkOut)
        .gt("check_out", checkIn)
        .neq("status", "cancelled");

      if (conflictError) throw conflictError;

      if (conflicts && conflicts.length > 0) {
        toast("Sorry, this room is already booked for those dates. Please choose different dates.", "error");
        submitButton.disabled = false;
        submitButton.textContent = "Submit booking request →";
        return;
      }

      submitButton.textContent = "Submitting request...";

      const { error: bookingError } = await supabase
        .from("bookings")
        .insert({
          customer_id: state.customerRecord.id,
          room_id: room.id,
          check_in: checkIn,
          check_out: checkOut,
          status: "pending",
          total_price: total
        });

      if (bookingError) throw bookingError;

      closeModal();

      state.customerTab = "bookings";

      await loadCustomerData();
      renderCustomerPortal();

      toast("Your booking request has been submitted! Waiting for hotel confirmation.");

    } catch (error) {
      console.error("Booking request error:", error);
      toast(error.message || "Could not submit your booking request.", "error");

      submitButton.disabled = false;
      submitButton.textContent = "Submit booking request →";
    }
  });

  updateSummary();
}




const roleNavItems = {
  admin: [
    ["dashboard", "Overview", "◫"],
    ["rooms", "Rooms", "▦"],
    ["bookings", "Bookings", "▤"],
    ["customers", "Customers", "♙"],
    ["payments", "Payments", "＄"],
    ["reports", "Reports", "▥"],
    ["employees", "Employee Management", "♟"],
    ["settings", "Settings", "⚙"]
  ],

  manager: [
    ["dashboard", "Overview", "◫"],
    ["rooms", "Rooms", "▦"],
    ["bookings", "Bookings", "▤"],
    ["customers", "Customers", "♙"],
    ["payments", "Payments", "＄"],
    ["reports", "Reports", "▥"]
  ],

  receptionist: [
    ["dashboard", "Overview", "◫"],
    ["rooms", "Rooms", "▦"],
    ["bookings", "Bookings", "▤"],
    ["customers", "Customers", "♙"]
  ],

  accountant: [
    ["dashboard", "Overview", "◫"],
    ["payments", "Payments", "＄"],
    ["reports", "Reports", "▥"]
  ]
};


function getNavItems() {
  const role = state.profile?.role || "staff";
  return roleNavItems[role] || roleNavItems.receptionist;
}


function shell(content) {
  const name = state.profile?.full_name || state.session?.user?.email || "Hotel Staff";
  const initial = name.trim().charAt(0).toUpperCase();
  const avatar = state.profile?.avatar_url;

  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar" id="sidebar">
        <a class="side-brand" href="#" data-page="dashboard"><span class="brand-mark">DS</span><span>DREAM STAY<small>HOTEL MANAGEMENT</small></span></a>
        <div class="side-label">WORKSPACE</div>
        <nav class="side-nav">
          ${getNavItems().map(([id, label, icon]) => `<button class="nav-link ${state.page === id ? "active" : ""}" data-page="${id}"><span class="nav-icon">${icon}</span>${label}</button>`).join("")}
        </nav>
        <div class="sidebar-bottom">
          <div class="help-card"><span class="help-star">✦</span><b>Hospitality, simplified.</b><p>Keep every detail of your hotel in one place.</p></div>
          <button class="nav-link signout" id="signout"><span class="nav-icon">↪</span>Sign out</button>
          <div class="side-version">DREAM STAY · PROJECT EDITION</div>
        </div>
      </aside>

      <main class="main-area">
        <header class="topbar">
          <button class="mobile-menu" id="mobile-menu" aria-label="Open menu">☰</button>
          <div>
            <p class="top-eyebrow">HOTEL OPERATIONS</p>
            <h2>${getNavItems().find(item => item[0] === state.page)?.[1] || "Overview"}</h2>
          </div>

          <button class="top-user profile-trigger" id="profile-trigger" type="button">
            <div class="avatar">
              ${avatar ? `<img src="${esc(avatar)}" alt="Profile photo">` : esc(initial)}
            </div>
            <div class="profile-user-text">
              <b>${esc(name)}</b>
              <small>${esc(state.profile?.role || "staff")} · Edit profile</small>
            </div>
            <span class="profile-arrow">⌄</span>
          </button>
        </header>

        <section class="page-content">${content}</section>
        <footer class="app-footer">© ${new Date().getFullYear()} Dream Stay Hotel <span>Made for thoughtful hospitality</span></footer>
      </main>
    </div>
    <div id="modal-root"></div>`;

  document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();
      state.page = button.dataset.page;
      state.search = "";
      renderPage();
      document.querySelector("#sidebar")?.classList.remove("open");
    });
  });

  document.querySelector("#signout")?.addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();
    if (error) toast(error.message, "error");
  });

  document.querySelector("#profile-trigger")?.addEventListener("click", openProfileModal);

  document.querySelector("#mobile-menu")?.addEventListener("click", () => {
    document.querySelector("#sidebar")?.classList.toggle("open");
  });
}


async function loadData() {
  const results = await Promise.all([
    supabase.from("rooms").select("*").order("room_number"),
    supabase.from("customers").select("*").order("created_at", { ascending: false }),
    supabase.from("bookings").select("*, rooms(room_number, room_type), customers(full_name, phone)").order("created_at", { ascending: false }),
    supabase.from("payments").select("*, bookings(customers(full_name))").order("created_at", { ascending: false })
  ]);
  const [rooms, customers, bookings, payments] = results;
  const firstError = results.find(result => result.error)?.error;
  if (firstError) throw firstError;
  state.rooms = rooms.data || [];
  state.customers = customers.data || [];
  state.bookings = bookings.data || [];
  state.payments = payments.data || [];
}

function pageHeader(title, description, actionLabel, action) {
  return `<div class="page-heading"><div><p class="eyebrow">DREAM STAY HOTEL</p><h1>${title}</h1><p class="muted">${description}</p></div>${actionLabel ? `<button class="button button-gold" id="primary-action">＋ ${actionLabel}</button>` : ""}</div>`;
}

function statCard(label, value, note, icon) {
  return `<article class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><strong>${value}</strong><small>${note}</small></article>`;
}

function statusPill(status) {
  const value = String(status || "pending").toLowerCase();
  return `<span class="status status-${esc(value.replaceAll("_", "-"))}">${esc(value.replaceAll("_", " "))}</span>`;
}

function renderDashboard() {
  const todayKey = today();
  const totalRooms = state.rooms.length;
  const maintenance = state.rooms.filter(room => room.status === "maintenance").length;
  const checkedInBookings = state.bookings.filter(booking => booking.status === "checked_in");
  const occupiedRoomIds = new Set(checkedInBookings.map(booking => booking.room_id).filter(Boolean));
  const occupiedRooms = occupiedRoomIds.size;
  const availableRooms = Math.max(0, state.rooms.filter(room => room.status === "available").length - occupiedRooms);
  const activeBookings = state.bookings.filter(booking => ["confirmed", "checked_in"].includes(booking.status)).length;
  const paidPayments = state.payments.filter(payment => payment.payment_status === "paid");
  const revenue = paidPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const arrivals = state.bookings.filter(booking => booking.check_in === todayKey && !["cancelled", "checked_out"].includes(booking.status));
  const departures = state.bookings.filter(booking => booking.check_out === todayKey && ["checked_in", "confirmed"].includes(booking.status));
  const recent = state.bookings.slice(0, 6);
  const occupancy = totalRooms ? Math.min(100, Math.round(occupiedRooms / totalRooms * 100)) : 0;

  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    return {
      key,
      label: date.toLocaleDateString("en-US", { weekday: "short" }),
      amount: paidPayments.filter(payment => String(payment.payment_date || "").slice(0, 10) === key)
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
    };
  });
  const maxRevenue = Math.max(1, ...lastSevenDays.map(day => day.amount));
  const chartBars = lastSevenDays.map(day => `
    <div class="ds-chart-column" title="${esc(day.key)} · ${money(day.amount)}">
      <div class="ds-chart-value">${day.amount ? money(day.amount) : "—"}</div>
      <div class="ds-chart-track"><span style="--bar-height:${Math.max(day.amount ? 8 : 3, day.amount / maxRevenue * 100)}%"></span></div>
      <small>${day.label}</small>
    </div>`).join("");

  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 18 ? "Good afternoon" : "Good evening";
  const dateLabel = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  return `
    <section class="ds-welcome">
      <div class="ds-welcome-copy">
        <p class="ds-kicker"><span class="ds-live-dot"></span> PROPERTY OVERVIEW <span class="ds-kicker-line"></span> ${esc(dateLabel)}</p>
        <h1>${greeting}, <em>${esc((state.profile?.full_name || "there").split(" ")[0])}.</em></h1>
        <p>Your hotel at a glance. Here's the latest activity across your property.</p>
        <div class="ds-welcome-actions">
          <button class="ds-primary-action" id="quick-booking"><span>＋</span> Create booking</button>
          <button class="ds-quiet-action" data-page="rooms">Explore rooms <span>↗</span></button>
        </div>
      </div>
      <div class="ds-welcome-art" aria-hidden="true">
        <div class="ds-art-orbit ds-orbit-one"></div><div class="ds-art-orbit ds-orbit-two"></div>
        <div class="ds-art-monogram">DS</div><span class="ds-art-spark ds-spark-one">✦</span><span class="ds-art-spark ds-spark-two">✧</span>
      </div>
    </section>

    <section class="ds-metric-grid" aria-label="Hotel key performance indicators">
      <article class="ds-metric-card ds-metric-primary" style="--card-order:0">
        <div class="ds-metric-top"><span>TOTAL ROOMS</span><span class="ds-metric-icon">▦</span></div>
        <div class="ds-metric-number">${totalRooms}</div><div class="ds-metric-foot"><span class="ds-metric-dot"></span>${availableRooms} available <span class="ds-metric-separator">·</span> ${maintenance} maintenance</div>
        <div class="ds-metric-decoration">01</div>
      </article>
      <article class="ds-metric-card" style="--card-order:1">
        <div class="ds-metric-top"><span>ACTIVE BOOKINGS</span><span class="ds-metric-icon">▤</span></div>
        <div class="ds-metric-number">${activeBookings}</div><div class="ds-metric-foot"><span class="ds-metric-positive">●</span> Confirmed and checked-in</div>
        <div class="ds-metric-decoration">02</div>
      </article>
      <article class="ds-metric-card" style="--card-order:2">
        <div class="ds-metric-top"><span>REGISTERED GUESTS</span><span class="ds-metric-icon">♙</span></div>
        <div class="ds-metric-number">${state.customers.length}</div><div class="ds-metric-foot">Guest profiles in your directory</div>
        <div class="ds-metric-decoration">03</div>
      </article>
      <article class="ds-metric-card" style="--card-order:3">
        <div class="ds-metric-top"><span>RECORDED REVENUE</span><span class="ds-metric-icon">＄</span></div>
        <div class="ds-metric-number ds-revenue-number">${money(revenue)}</div><div class="ds-metric-foot">Payments marked as paid</div>
        <div class="ds-metric-decoration">04</div>
      </article>
    </section>

    <section class="ds-dashboard-main-grid">
      <article class="ds-surface ds-revenue-panel">
        <div class="ds-section-heading"><div><p class="ds-section-kicker">FINANCIAL SNAPSHOT</p><h2>Revenue overview</h2><p>Paid payment records over the last seven days</p></div><span class="ds-period-chip">LAST 7 DAYS <span>⌄</span></span></div>
        <div class="ds-revenue-total"><strong>${money(revenue)}</strong><span>total recorded</span></div>
        <div class="ds-chart" role="img" aria-label="Daily recorded paid revenue for the last seven days">${chartBars}</div>
      </article>

      <article class="ds-surface ds-occupancy-panel">
        <div class="ds-section-heading"><div><p class="ds-section-kicker">ROOM PERFORMANCE</p><h2>Occupancy</h2><p>Based on checked-in bookings</p></div><span class="ds-round-icon">⌂</span></div>
        <div class="ds-occupancy-visual">
          <div class="ds-donut" style="--occupancy:${occupancy}%"><div><strong>${occupancy}%</strong><small>OCCUPIED</small></div></div>
          <div class="ds-occupancy-legend">
            <div><i class="ds-legend-occupied"></i><span>Occupied</span><b>${occupiedRooms}</b></div>
            <div><i class="ds-legend-available"></i><span>Available</span><b>${availableRooms}</b></div>
            <div><i class="ds-legend-maintenance"></i><span>Maintenance</span><b>${maintenance}</b></div>
          </div>
        </div>
        <div class="ds-occupancy-caption">${totalRooms ? `${occupiedRooms} of ${totalRooms} rooms currently occupied` : "Add rooms to start tracking occupancy"}</div>
      </article>
    </section>

    <section class="ds-dashboard-bottom-grid">
      <article class="ds-surface ds-reservations-panel">
        <div class="ds-section-heading"><div><p class="ds-section-kicker">GUEST ACTIVITY</p><h2>Recent reservations</h2><p>Your latest booking records</p></div><button class="ds-link-action" data-page="bookings">View all bookings <span>→</span></button></div>
        ${recent.length ? `<div class="ds-reservation-list">${recent.map((booking, index) => `
          <div class="ds-reservation-row" style="--row-order:${index}">
            <div class="ds-reservation-avatar">${esc((booking.customers?.full_name || "G").trim().charAt(0).toUpperCase())}</div>
            <div class="ds-reservation-guest"><b>${esc(booking.customers?.full_name || "Guest")}</b><small>Room ${esc(booking.rooms?.room_number || "—")} <span>·</span> ${esc(booking.check_in || "—")}</small></div>
            <div class="ds-reservation-price">${money(booking.total_price)}</div>
            <div>${statusPill(booking.status)}</div>
          </div>`).join("")}</div>` : `<div class="ds-empty"><span>✧</span><b>No reservations yet</b><p>Your latest guest bookings will appear here.</p><button class="ds-link-action" id="quick-booking">Create the first booking →</button></div>`}
      </article>

      <div class="ds-right-stack">
        <article class="ds-surface ds-today-panel">
          <div class="ds-section-heading"><div><p class="ds-section-kicker">DAILY OPERATIONS</p><h2>Today's activity</h2></div><span class="ds-today-date">${esc(new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }))}</span></div>
          <div class="ds-today-stats">
            <button class="ds-today-stat" data-page="bookings"><span class="ds-today-icon ds-arrival-icon">↘</span><span><b>${arrivals.length}</b><small>Arrivals</small></span><i>→</i></button>
            <button class="ds-today-stat" data-page="bookings"><span class="ds-today-icon ds-departure-icon">↗</span><span><b>${departures.length}</b><small>Departures</small></span><i>→</i></button>
          </div>
        </article>
        <article class="ds-surface ds-quick-panel">
          <div class="ds-section-heading"><div><p class="ds-section-kicker">SHORTCUTS</p><h2>Quick actions</h2></div></div>
          <button class="ds-quick-action" id="quick-room"><span>▦</span><b>Add a room</b><i>↗</i></button>
          <button class="ds-quick-action" id="quick-customer"><span>♙</span><b>Add a guest</b><i>↗</i></button>
          <button class="ds-quick-action" data-page="payments"><span>＄</span><b>View payments</b><i>↗</i></button>
        </article>
      </div>
    </section>
    
    <section class="ds-location-section">
      <article class="ds-surface ds-location-card">
        <div class="ds-location-info">
          <p class="ds-section-kicker">FIND OUR LOCATION</p>
          <h2>Visit Dream Stay</h2>
          <p class="ds-location-description">
            Our location at Passerelles numériques Cambodia (PNC),
            Phnom Penh, Cambodia.
          </p>

          <div class="ds-location-address">
            <span class="ds-location-pin">⌖</span>
            <div>
              <b>Passerelles numériques Cambodia</b>
              <small>Phnom Penh, Cambodia</small>
            </div>
          </div>

          <a
            class="ds-location-button"
            href="https://www.google.com/maps/place/Passerelles+num%C3%A9riques+Cambodia+(PNC)/@11.5522713,104.8798573,2876m/data=!3m1!1e3!4m6!3m5!1s0x310951add5e2cd81:0x171e0b69c7c6f7ba!8m2!3d11.5508551!4d104.8830826!16s%2Fg%2F1tdbt6hf"
            target="_blank"
            rel="noopener noreferrer">
            Open in Google Maps ↗
          </a>
        </div>

        <div class="ds-location-map">
          <iframe
            src="https://www.google.com/maps?q=11.5508551,104.8830826&output=embed"
            title="Passerelles numériques Cambodia location map"
            loading="lazy"
            allowfullscreen
            referrerpolicy="no-referrer-when-downgrade">
          </iframe>
        </div>
      </article>
    </section>

  `;
}


function tablePage(kind) {
  const configs = {
    rooms: {
      title: "Room management",
      desc: "Manage room types, nightly rates and room availability.",
      action: "Add room",
      rows: state.rooms,
      empty: "No rooms added yet.",
      headers: ["ROOM", "TYPE", "PRICE / NIGHT", "STATUS", "ACTIONS"],
      render: r => [
        `<b>${esc(r.room_number)}</b>`,
        esc(r.room_type),
        money(r.price_per_night),
        statusPill(r.status)
      ]
    },
    customers: {
      title: "Guest directory",
      desc: "Keep guest contact details organized in one place.",
      action: "Add customer",
      rows: state.customers,
      empty: "No customer profiles yet.",
      headers: ["GUEST", "EMAIL", "PHONE", "CREATED", "ACTIONS"],
      render: r => [
        `<b>${esc(r.full_name)}</b>`,
        esc(r.email || "—"),
        esc(r.phone || "—"),
        esc((r.created_at || "").slice(0, 10))
      ]
    },
    bookings: {
      title: "Reservations",
      desc: "Create and manage guest stays and booking status.",
      action: "New booking",
      rows: state.bookings,
      empty: "No reservations yet.",
      headers: ["GUEST", "ROOM", "STAY", "TOTAL", "STATUS", "ACTIONS"],
      render: r => [
        `<b>${esc(r.customers?.full_name || "Guest")}</b>`,
        esc(r.rooms?.room_number || "—"),
        `${esc(r.check_in)} → ${esc(r.check_out)}`,
        money(r.total_price),
        statusPill(r.status)
      ]
    },
    payments: {
      title: "Payments",
      desc: "Record payments against reservations and track payment status.",
      action: "Record payment",
      rows: state.payments,
      empty: "No payment records yet.",
      headers: ["GUEST", "AMOUNT", "METHOD", "DATE", "STATUS", "ACTIONS"],
      render: r => [
        `<b>${esc(r.bookings?.customers?.full_name || "Guest")}</b>`,
        money(r.amount),
        esc(r.payment_method),
        esc(r.payment_date),
        statusPill(r.payment_status)
      ]
    }
  };

  const c = configs[kind];

  if (!c) {
    return `<section class="panel">Invalid page.</section>`;
  }

  const query = state.search.toLowerCase();

  const rows = c.rows.filter(row =>
    JSON.stringify(row).toLowerCase().includes(query)
  );

  return `${pageHeader(c.title, c.desc, c.action)}
<section class="panel data-panel">
  <div class="toolbar">
    <div class="search-box">
      <span>⌕</span>
      <input id="table-search" placeholder="Search ${kind}…" value="${esc(state.search)}">
    </div>
    <span class="result-count">${rows.length} record(s)</span>
  </div>

  ${rows.length
      ? `<div class="table-wrap">
        <table>
          <thead>
            <tr>${c.headers.map(h => `<th>${h}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${rows.map(row => {
        const validId = row.id && row.id !== "undefined";

        return `<tr>
                ${c.render(row).map(cell => `<td>${cell}</td>`).join("")}
                <td>
                  <div class="action-group">
                    <button
                      class="icon-button edit-row"
                      data-id="${validId ? esc(row.id) : ""}"
                      title="Edit"
                      ${validId ? "" : "disabled"}>
                      ✎
                    </button>
                    <button
                      class="icon-button delete-row"
                      data-id="${validId ? esc(row.id) : ""}"
                      title="Delete"
                      ${validId ? "" : "disabled"}>
                      ×
                    </button>
                  </div>
                </td>
              </tr>`;
      }).join("")}
          </tbody>
        </table>
      </div>`
      : `<div class="empty-state">
        <span>⌕</span>
        <b>${c.empty}</b>
        <p>Try another search or add a new record.</p>
      </div>`
    }
</section>`;
}


function renderReports() {
  const paid = state.payments.filter(p => p.payment_status === "paid");
  const total = paid.reduce((sum, p) => sum + Number(p.amount), 0);
  const pending = state.payments.filter(p => p.payment_status === "pending").reduce((sum, p) => sum + Number(p.amount), 0);
  const counts = ["pending", "confirmed", "checked_in", "checked_out", "cancelled"].map(status => ({ status, count: state.bookings.filter(b => b.status === status).length }));
  return `${pageHeader("Reports & insights", "A simple view of recorded hotel activity.")}
<div class="stats-grid">${statCard("PAID REVENUE", money(total), "All records marked paid", "＄")}${statCard("PENDING PAYMENTS", money(pending), "Awaiting payment", "◷")}${statCard("TOTAL BOOKINGS", state.bookings.length, "All reservation records", "▤")}${statCard("TOTAL CUSTOMERS", state.customers.length, "Guest profiles", "♙")}</div>
<section class="panel report-panel"><div class="panel-heading"><div><h3>Booking status summary</h3><p>Current status across all reservations</p></div></div>
${counts.map(item => `<div class="report-row"><span>${esc(item.status.replaceAll("_", " "))}</span><div class="bar-track"><div class="bar-fill" style="width:${state.bookings.length ? item.count / state.bookings.length * 100 : 0}%"></div></div><b>${item.count}</b></div>`).join("")}
</section><p class="tiny-note">Reports are calculated from records in this project. They are not audited financial statements.</p>`;
}



function renderEmployeesPage() {
  return `
    ${pageHeader(
    "Employee Management",
    "View the employee roles in Dream Stay Hotel."
  )}

    <section class="panel">
      <div class="panel-header">
        <div>
          <h3>Employee Management</h3>
          <p>Manage your hotel team and employee access.</p>
        </div>
      </div>

      <div class="empty-state">
        <h3>Employee Management</h3>
        <p>
          This page is now connected to the Admin navigation.
          Employee account management needs a secure
          administrator backend.
        </p>
      </div>
    </section>
  `;
}




function renderSettingsPage() {
  const isAdmin = state.profile?.role === "admin";
  const name = state.profile?.full_name || "Hotel User";
  const email = state.session?.user?.email || "Not available";
  const role = state.profile?.role || "staff";
  const userId = state.session?.user?.id || "Not available";
  const created = state.session?.user?.created_at
    ? new Date(state.session.user.created_at).toLocaleDateString()
    : "Not available";

  return `
    <style>
      .settings-pro {
        display: grid;
        gap: 24px;
        color: var(--text, #17283d);
      }

      .settings-pro .settings-hero {
        background: linear-gradient(120deg, #101c2c, #243b55);
        color: white;
        border-radius: 18px;
        padding: 28px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 20px;
        box-shadow: 0 12px 30px rgba(16,28,44,.12);
      }

      .settings-pro .settings-hero h2 {
        color: white;
        margin: 0 0 8px;
        font-size: 25px;
      }

      .settings-pro .settings-hero p {
        color: #cbd5e1;
        margin: 0;
      }

      .settings-pro .settings-label {
        color: #c6a15b;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 2px;
        margin-bottom: 10px;
      }

      .settings-pro .settings-card {
        background: white;
        border: 1px solid #e8edf3;
        border-radius: 18px;
        padding: 25px;
        box-shadow: 0 8px 25px rgba(16,28,44,.05);
        min-width: 0;
      }

      .settings-pro .settings-card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 15px;
        margin-bottom: 22px;
      }

      .settings-pro .settings-card-header h3 {
        margin: 0 0 6px;
        color: #17283d;
        font-size: 18px;
      }

      .settings-pro .settings-card-header p {
        margin: 0;
        color: #8491a3;
        font-size: 13px;
      }

      .settings-pro .profile-top {
        display: flex;
        align-items: center;
        gap: 17px;
        padding: 20px;
        border-radius: 14px;
        background: #f7f8fa;
        margin-bottom: 22px;
      }

      .settings-pro .profile-avatar {
  width: 72px;
  height: 72px;
  border-radius: 18px;
  background: linear-gradient(135deg, #c6a15b, #ead8ad);
  display: grid;
  place-items: center;
  color: #101c2c;
  font-size: 24px;
  font-weight: 800;
  flex-shrink: 0;
  overflow: hidden;
}

.settings-pro .profile-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

      .settings-pro .profile-top h3 {
        margin: 0 0 5px;
        color: #17283d;
      }

      .settings-pro .profile-top p {
        margin: 0;
        color: #8491a3;
        font-size: 13px;
      }

      .settings-pro .role-chip {
        display: inline-block;
        margin-top: 8px;
        padding: 5px 10px;
        border-radius: 20px;
        background: #f5eddb;
        color: #92703b;
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
      }

      .settings-pro .profile-details {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 13px;
      }

      .settings-pro .detail-item {
        padding: 15px;
        border: 1px solid #edf0f4;
        border-radius: 12px;
        min-width: 0;
      }

      .settings-pro .detail-item span {
        display: block;
        color: #8995a5;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        margin-bottom: 8px;
      }

      .settings-pro .detail-item strong {
        display: block;
        color: #24364b;
        font-size: 13px;
        overflow-wrap: anywhere;
      }

      .settings-pro .profile-edit {
        margin-top: 20px;
        width: 100%;
        min-height: 45px;
      }

      .settings-pro #admin-account-list {
        overflow-x: auto;
      }

      .settings-pro #admin-account-list table {
        width: 100%;
        border-collapse: collapse;
        min-width: 650px;
      }

      .settings-pro #admin-account-list th {
        background: #f6f8fb;
        color: #78869a;
        font-size: 11px;
        letter-spacing: .6px;
        text-align: left;
        padding: 14px;
      }

      .settings-pro #admin-account-list td {
        padding: 15px 14px;
        border-bottom: 1px solid #edf0f4;
        color: #34445a;
        font-size: 13px;
      }

      .settings-pro #admin-account-list tr:hover td {
        background: #fafbfd;
      }

      .settings-pro .settings-security-note {
        margin-top: 18px;
        padding: 14px 16px;
        border-radius: 12px;
        background: #f7f8fa;
        color: #758296;
        font-size: 12px;
        line-height: 1.6;
      }

      @media (max-width: 650px) {
        .settings-pro .settings-hero {
          align-items: flex-start;
          flex-direction: column;
        }

        .settings-pro .settings-card {
          padding: 18px;
        }

        .settings-pro .profile-details {
          grid-template-columns: 1fr;
        }

        .settings-pro .settings-card-header {
          align-items: flex-start;
          flex-direction: column;
        }
      }
    </style>

    ${pageHeader(
      "Settings",
      "Manage your Dream Stay Hotel account and preferences."
    )}

    <div class="settings-pro">

      <section class="settings-hero">
        <div>
          <div class="settings-label">DREAM STAY HOTEL</div>
          <h2>Workspace Settings</h2>
          <p>Manage your profile and account information.</p>
        </div>
        <div style="font-size:42px">✦</div>
      </section>

      <section class="settings-card">
        <div class="settings-card-header">
          <div>
            <h3>My Profile</h3>
            <p>Your personal account information.</p>
          </div>
        </div>

        <div class="profile-top">
          <div class="profile-avatar">
  ${state.profile?.avatar_url
    ? `<img src="${escapeHTML(state.profile.avatar_url)}" alt="Profile photo">`
    : escapeHTML(name.charAt(0).toUpperCase())
  }
</div>
          <div>
            <h3>${escapeHTML(name)}</h3>
            <p>${escapeHTML(email)}</p>
            <span class="role-chip">${escapeHTML(role)}</span>
          </div>
        </div>

        <div class="profile-details">
          <div class="detail-item">
            <span>Full name</span>
            <strong>${escapeHTML(name)}</strong>
          </div>
          <div class="detail-item">
            <span>Email address</span>
            <strong>${escapeHTML(email)}</strong>
          </div>
          <div class="detail-item">
            <span>Account role</span>
            <strong>${escapeHTML(role)}</strong>
          </div>
          <div class="detail-item">
            <span>Account created</span>
            <strong>${escapeHTML(created)}</strong>
          </div>
          <div class="detail-item" style="grid-column:1/-1">
            <span>User ID</span>
            <strong>${escapeHTML(userId)}</strong>
          </div>
        </div>

        <button type="button" id="edit-my-profile"
          class="primary-button profile-edit">
          ✎ &nbsp; Edit My Profile
        </button>
      </section>

      ${isAdmin ? `
        <section class="settings-card">
          <div class="settings-card-header">
            <div>
              <h3>User Account Management</h3>
              <p>Create, view, edit and manage hotel accounts.</p>
            </div>

            <button type="button" id="create-user-account"
              class="button button-gold">
              + Create Account
            </button>
          </div>

          <div id="admin-account-list">
            <div class="empty-state">Loading user accounts...</div>
          </div>

          <div class="settings-security-note">
            <strong>Administrator access</strong><br>
            Only administrators can manage user accounts and change account roles.
          </div>
        </section>
      ` : ""}

    </div>
  `;
}





function openProfileModal() {
  const root = document.querySelector("#modal-root");
  const currentName = state.profile?.full_name || "";
  const currentAvatar = state.profile?.avatar_url || "";

  root.innerHTML = `
    <div class="modal-backdrop">
      <section class="modal">
        <div class="modal-heading">
          <div>
            <p class="eyebrow">ACCOUNT SETTINGS</p>
            <h2>Edit admin profile</h2>
          </div>
          <button class="icon-button close-profile" type="button">×</button>
        </div>

        <form id="profile-form" class="modal-form">
          <div class="profile-preview">
            <div class="avatar profile-large-avatar" id="profile-preview">
              ${currentAvatar
      ? `<img src="${esc(currentAvatar)}" alt="Profile photo">`
      : esc(currentName.trim().charAt(0).toUpperCase() || "A")}
            </div>
            <label class="button button-light profile-upload-label">
              Upload photo
              <input id="profile-photo" type="file" accept="image/png,image/jpeg,image/webp" hidden>
            </label>
            <p class="form-hint">PNG, JPG or WEBP. Maximum size: 3 MB.</p>
          </div>

          <label>
            Admin name
            <input id="profile-name" name="full_name" type="text"
              value="${esc(currentName)}" required maxlength="80">
          </label>

          <div class="modal-actions">
            <button type="button" class="button button-light close-profile">Cancel</button>
            <button type="submit" class="button button-gold">Save changes</button>
          </div>

          <div class="profile-menu-signout">
            <button type="button" class="text-button" id="profile-signout">↪ Sign out</button>
          </div>
        </form>
      </section>
    </div>`;

  const closeModal = () => {
    root.innerHTML = "";
  };

  root.querySelectorAll(".close-profile").forEach(button => {
    button.addEventListener("click", closeModal);
  });

  root.querySelector(".modal-backdrop").addEventListener("click", event => {
    if (event.target.classList.contains("modal-backdrop")) closeModal();
  });

  const photoInput = root.querySelector("#profile-photo");
  const preview = root.querySelector("#profile-preview");

  photoInput.addEventListener("change", () => {
    const file = photoInput.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast("Please choose a PNG, JPG or WEBP image.", "error");
      photoInput.value = "";
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      toast("Your photo must be smaller than 3 MB.", "error");
      photoInput.value = "";
      return;
    }

    const imageURL = URL.createObjectURL(file);
    preview.innerHTML = `<img src="${imageURL}" alt="New profile photo preview">`;
  });

  root.querySelector("#profile-signout").addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();
    if (error) toast(error.message, "error");
  });

  root.querySelector("#profile-form").addEventListener("submit", async event => {
    event.preventDefault();

    const button = event.currentTarget.querySelector('[type="submit"]');
    const newName = root.querySelector("#profile-name").value.trim();
    const file = photoInput.files?.[0];

    if (!newName) {
      toast("Please enter your name.", "error");
      return;
    }

    button.disabled = true;
    button.textContent = "Saving…";

    try {
      const userId = state.session.user.id;
      let avatarURL = currentAvatar;

      if (file) {
        const extension = file.type === "image/png" ? "png"
          : file.type === "image/webp" ? "webp" : "jpg";

        const filePath = `${userId}/avatar-${Date.now()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("profile-photos")
          .upload(filePath, file, {
            contentType: file.type,
            upsert: false
          });

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from("profile-photos")
          .getPublicUrl(filePath);

        avatarURL = data.publicUrl;
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: newName,
          avatar_url: avatarURL || null
        })
        .eq("id", userId);

      if (updateError) throw updateError;

      state.profile.full_name = newName;
      state.profile.avatar_url = avatarURL;

      closeModal();
      renderPage();
      toast("Profile updated successfully!");

    } catch (error) {
      toast(error.message || "Could not update profile.", "error");
      button.disabled = false;
      button.textContent = "Save changes";
    }
  });
}



async function callAdminUsers(body) {
  // Get the current logged-in user's session
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) throw sessionError;

  const session = sessionData.session;

  if (!session) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  // Send the request with the user's access token
  const { data, error } = await supabase.functions.invoke(
    "rapid-action",
    {
      body,
      headers: {
        Authorization: `Bearer ${session.access_token}`
      }
    }
  );

  if (error) throw error;
  if (data?.error) throw new Error(data.error);

  return data;
}



async function loadAdminAccounts() {
  const container = document.querySelector("#admin-account-list");
  if (!container) return;

  container.innerHTML = `
    <div class="empty-state">Loading user accounts...</div>
  `;

  try {
    const result = await callAdminUsers({ action: "list" });
    renderAdminAccounts(result.accounts || []);
  } catch (error) {
    container.innerHTML = `
      <div class="empty-state">
        <b>Could not load user accounts</b>
        <p>${esc(error.message || "Please try again.")}</p>
        <button class="button button-light" id="retry-admin-accounts">
          Try again
        </button>
      </div>
    `;

    container.querySelector("#retry-admin-accounts")
      ?.addEventListener("click", loadAdminAccounts);
  }
}


function renderAdminAccounts(accounts) {
  const container = document.querySelector("#admin-account-list");
  if (!container) return;

  if (!accounts.length) {
    container.innerHTML = `
      <div class="empty-state">
        <b>No user accounts found</b>
        <p>Create your first account using the button above.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>USER</th>
            <th>EMAIL</th>
            <th>ROLE</th>
            <th>STATUS</th>
            <th>CREATED</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          ${accounts.map(account => {
            const active = account.is_active !== false;

            return `
              <tr>
                <td><b>${esc(account.full_name || "Unnamed user")}</b></td>
                <td>${esc(account.email || "—")}</td>
                <td>${esc(account.role || "—")}</td>
                <td>
                  <span class="status status-${active ? "paid" : "cancelled"}">
                    ${active ? "Active" : "Disabled"}
                  </span>
                </td>
                <td>${esc(
                  account.created_at
                    ? new Date(account.created_at).toLocaleDateString()
                    : "—"
                )}</td>
                <td>
                  <div class="action-group">
                    <button
                      type="button"
                      class="icon-button"
                      title="Edit account"
                      data-admin-edit
                      data-id="${esc(account.id)}"
                      data-name="${esc(account.full_name || "")}"
                      data-email="${esc(account.email || "")}"
                      data-role="${esc(account.role || "staff")}">
                      ✎
                    </button>

                    <button
                      type="button"
                      class="button button-light"
                      data-admin-status
                      data-id="${esc(account.id)}"
                      data-active="${active}">
                      ${active ? "Disable" : "Enable"}
                    </button>
                  </div>
                </td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    </div>
  `;
}


function openAdminAccountForm(account = null) {
  const editing = Boolean(account?.id);

  const roles = [
    ["admin", "Administrator"],
    ["manager", "Manager"],
    ["receptionist", "Receptionist"],
    ["accountant", "Accountant"],
    ["staff", "Staff"],
    ["customer", "Customer"]
  ];

  const formContent = editing
    ? `
      ${field("Full name", "full_name", account.full_name || "", "text", "required maxlength='80'")}
      ${selectField("Account role", "role", roles, account.role || "staff")}
      <p class="form-hint">
        Email address: ${esc(account.email || "Not available")}
      </p>
    `
    : `
      ${field("Full name", "full_name", "", "text", "required maxlength='80'")}
      ${field("Email address", "email", "", "email", "required")}
      ${field("Temporary password", "password", "", "password", "required minlength='8' autocomplete='new-password'")}
      ${selectField("Account role", "role", roles, "staff")}
      <p class="form-hint">
        The password must contain at least 8 characters.
      </p>
    `;

  openModal(
    editing ? "Edit user account" : "Create user account",
    `<div class="form-grid">${formContent}</div>`,
    async data => {
      if (editing) {
        await callAdminUsers({
          action: "update",
          id: account.id,
          full_name: data.get("full_name").trim(),
          role: data.get("role")
        });
      } else {
        await callAdminUsers({
          action: "create",
          full_name: data.get("full_name").trim(),
          email: data.get("email").trim(),
          password: data.get("password"),
          role: data.get("role")
        });
      }
    }
  );
}


function openModal(title, body, onSubmit) {
  const root = document.querySelector("#modal-root");
  root.innerHTML = `<div class="modal-backdrop"><section class="modal"><div class="modal-heading"><div><p class="eyebrow">DREAM STAY HOTEL</p><h2>${title}</h2></div><button class="icon-button close-modal" type="button">×</button></div><form id="record-form" class="modal-form">${body}<div class="modal-actions"><button type="button" class="button button-light close-modal">Cancel</button><button class="button button-gold" type="submit">Save record</button></div></form></section></div>`;
  root.querySelectorAll(".close-modal").forEach(button => button.addEventListener("click", () => root.innerHTML = ""));
  root.querySelector(".modal-backdrop").addEventListener("click", event => { if (event.target.classList.contains("modal-backdrop")) root.innerHTML = ""; });
  root.querySelector("#record-form").addEventListener("submit", async event => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('[type="submit"]');
    button.disabled = true; button.textContent = "Saving…";
    try { await onSubmit(new FormData(event.currentTarget)); root.innerHTML = ""; await refreshAndRender(); toast("Saved successfully."); }
    catch (error) { toast(error.message || "Could not save this record.", "error"); button.disabled = false; button.textContent = "Save record"; }
  });
}

function field(label, name, value = "", type = "text", extra = "") {
  return `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
}
function selectField(label, name, options, value) {
  return `<label>${label}<select name="${name}" required>${options.map(option => `<option value="${option[0]}" ${option[0] === value ? "selected" : ""}>${option[1]}</option>`).join("")}</select></label>`;
}

function openRoomForm(record = null) {
  openModal(record ? "Edit room" : "Add a room", `
<div class="form-grid">${field("Room number", "room_number", record?.room_number || "", "text", 'required placeholder="e.g. 101"')}
${selectField("Room type", "room_type", ["Standard", "Deluxe", "Suite", "Family", "Presidential"].map(v => [v, v]), record?.room_type || "Standard")}
${field("Price per night (USD)", "price_per_night", record?.price_per_night ?? "", "number", 'required min="0" step="0.01"')}
${selectField("Room status", "status", [["available", "Available"], ["maintenance", "Maintenance"]], record?.status || "available")}</div>`,
    async data => {
      const payload = { room_number: data.get("room_number").trim(), room_type: data.get("room_type"), price_per_night: Number(data.get("price_per_night")), status: data.get("status") };
      const result = record ? await supabase.from("rooms").update(payload).eq("id", record.id) : await supabase.from("rooms").insert(payload);
      if (result.error) throw result.error;
    });
}

function openCustomerForm(record = null) {
  openModal(record ? "Edit customer" : "Add a customer", `
<div class="form-grid">${field("Full name", "full_name", record?.full_name || "", "text", 'required')}
${field("Email address", "email", record?.email || "", "email")}
${field("Phone number", "phone", record?.phone || "", "tel")}
${field("Notes", "notes", record?.notes || "", "text")}</div>`,
    async data => {
      const payload = { full_name: data.get("full_name").trim(), email: data.get("email").trim() || null, phone: data.get("phone").trim() || null, notes: data.get("notes").trim() || null };
      const result = record ? await supabase.from("customers").update(payload).eq("id", record.id) : await supabase.from("customers").insert(payload);
      if (result.error) throw result.error;
    });
}


function openBookingForm(record = null) {
  const roomOptions = state.rooms.map(r => [
    r.id,
    `${r.room_number} · ${r.room_type} · ${money(r.price_per_night)}/night`
  ]);

  const customerOptions = state.customers.map(c => [
    c.id,
    c.full_name
  ]);

  if (!roomOptions.length || !customerOptions.length) {
    toast("Add at least one room and one customer before creating a booking.", "error");
    return;
  }

  openModal(record ? "Edit booking" : "Create a booking", `
    <div class="form-grid">
      ${selectField("Customer", "customer_id", customerOptions, record?.customer_id || customerOptions[0][0])}

      ${selectField("Room", "room_id", roomOptions, record?.room_id || roomOptions[0][0])}

      ${field("Check-in date", "check_in", record?.check_in || today(), "date", 'required')}

      ${field("Check-out date", "check_out", record?.check_out || "", "date", 'required')}

      ${selectField(
    "Booking status",
    "status",
    [
      ["pending", "Pending"],
      ["confirmed", "Confirmed"],
      ["checked_in", "Checked in"],
      ["checked_out", "Checked out"],
      ["cancelled", "Cancelled"]
    ],
    record?.status || "confirmed"
  )}

      ${field("Total price (USD)", "total_price", record?.total_price ?? "", "number", 'required min="0" step="0.01"')}
    </div>

    <p class="form-hint">
      Payment is not required when booking. Customers pay after checkout.
      Check-out must be after check-in.
    </p>
  `,
    async data => {
      const checkIn = data.get("check_in");
      const checkOut = data.get("check_out");
      const totalPrice = Number(data.get("total_price"));

      if (checkOut <= checkIn) {
        throw new Error("Check-out date must be after check-in date.");
      }

      if (!Number.isFinite(totalPrice) || totalPrice < 0) {
        throw new Error("Please enter a valid total price.");
      }

      const payload = {
        customer_id: data.get("customer_id"),
        room_id: data.get("room_id"),
        check_in: checkIn,
        check_out: checkOut,
        status: data.get("status"),
        total_price: totalPrice
      };

      const result = record
        ? await supabase.from("bookings").update(payload).eq("id", record.id)
        : await supabase.from("bookings").insert(payload);

      if (result.error) throw result.error;
    }
  );
}

function openPaymentForm(record = null) {
  const bookingOptions = state.bookings.map(b => [b.id, `${b.customers?.full_name || "Guest"} · Room ${b.rooms?.room_number || "?"} · ${b.check_in}`]);
  if (!bookingOptions.length) { toast("Create a booking before recording a payment.", "error"); return; }
  openModal(record ? "Edit payment" : "Record a payment", `
<div class="form-grid">
  ${selectField("Booking", "booking_id", bookingOptions, record?.booking_id || bookingOptions[0][0])}
  ${field("Amount (USD)", "amount", record?.amount ?? "", "number", 'required min="0.01" step="0.01"')}
  ${selectField("Payment method", "payment_method", [["cash", "Cash"], ["bank_transfer", "Bank transfer"], ["card", "Card (record only)"], ["other", "Other"]], record?.payment_method || "cash")}
  ${field("Payment date", "payment_date", record?.payment_date || today(), "date", 'required')}
  ${selectField("Payment status", "payment_status", [["pending", "Pending"], ["paid", "Paid"], ["refunded", "Refunded"]], record?.payment_status || "paid")}
</div><p class="form-hint">This records a payment only. It does not charge a bank card or process a real transaction.</p>`,
    async data => {
      const payload = { booking_id: data.get("booking_id"), amount: Number(data.get("amount")), payment_method: data.get("payment_method"), payment_date: data.get("payment_date"), payment_status: data.get("payment_status") };
      const result = record ? await supabase.from("payments").update(payload).eq("id", record.id) : await supabase.from("payments").insert(payload);
      if (result.error) throw result.error;
    });
}

function editRecord(id) {
  const collection = { rooms: state.rooms, customers: state.customers, bookings: state.bookings, payments: state.payments }[state.page];
  const record = collection.find(item => item.id === id);
  if (!record) return;
  if (state.page === "rooms") openRoomForm(record);
  if (state.page === "customers") openCustomerForm(record);
  if (state.page === "bookings") openBookingForm(record);
  if (state.page === "payments") openPaymentForm(record);
}

async function deleteRecord(id) {
  if (!confirm("Delete this record? This action cannot be undone.")) return;
  const table = { rooms: "rooms", customers: "customers", bookings: "bookings", payments: "payments" }[state.page];
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) { toast(error.message, "error"); return; }
  await refreshAndRender(); toast("Record deleted.");
}

function renderPage() {
  const allowedPages = getNavItems().map(item => item[0]);

  if (!allowedPages.includes(state.page)) {
    state.page = "dashboard";
  }

  let content;

  switch (state.page) {
    case "dashboard":
      content = renderDashboard();
      break;

    case "rooms":
    case "bookings":
    case "customers":
    case "payments":
      content = tablePage(state.page);
      break;

    case "reports":
      content = renderReports();
      break;

    case "employees":
      content = renderEmployeesPage();
      break;

    case "settings":
      content = renderSettingsPage();
      break;

    default:
      content = renderDashboard();
  }

  shell(content);
  bindPageEvents();
}

function bindPageEvents() {
  // Edit my profile
  document.querySelector("#edit-my-profile")
    ?.addEventListener("click", openProfileModal);

  // Create user account (admin only)
  document.querySelector("#create-user-account")
    ?.addEventListener("click", () => openAdminAccountForm());

  // Load user accounts when admin opens Settings
  if (
    state.page === "settings" &&
    state.profile?.role === "admin"
  ) {
    loadAdminAccounts();
  }

  // Edit or enable/disable user accounts
  document.querySelector("#admin-account-list")
    ?.addEventListener("click", async event => {
      const editButton = event.target.closest("[data-admin-edit]");
      const statusButton = event.target.closest("[data-admin-status]");

      if (editButton) {
        openAdminAccountForm({
          id: editButton.dataset.id,
          full_name: editButton.dataset.name,
          email: editButton.dataset.email,
          role: editButton.dataset.role
        });
        return;
      }

      if (statusButton) {
        const userId = statusButton.dataset.id;
        const currentlyActive = statusButton.dataset.active === "true";

        if (!confirm(
          currentlyActive
            ? "Disable this account?"
            : "Enable this account?"
        )) return;

        try {
          await callAdminUsers({
            action: "status",
            id: userId,
            active: !currentlyActive
          });

          toast("Account status updated.");
          await loadAdminAccounts();
        } catch (error) {
          toast(error.message || "Could not update account.", "error");
        }
      }
    });

  // Main page action
  document.querySelector("#primary-action")
    ?.addEventListener("click", () => {
      if (state.page === "rooms") openRoomForm();
      if (state.page === "customers") openCustomerForm();
      if (state.page === "bookings") openBookingForm();
      if (state.page === "payments") openPaymentForm();
    });

  // Dashboard shortcuts
  document.querySelector("#quick-booking")
    ?.addEventListener("click", openBookingForm);

  document.querySelector("#quick-room")
    ?.addEventListener("click", openRoomForm);

  document.querySelector("#quick-customer")
    ?.addEventListener("click", openCustomerForm);

  // Search table records
  document.querySelector("#table-search")
    ?.addEventListener("input", event => {
      state.search = event.target.value;
      renderPage();

      const input = document.querySelector("#table-search");
      if (input) {
        input.focus();
        input.setSelectionRange(
          input.value.length,
          input.value.length
        );
      }
    });

  // Edit existing table records
  document.querySelectorAll(".edit-row").forEach(button => {
    button.addEventListener("click", () => {
      editRecord(button.dataset.id);
    });
  });

  // Delete existing table records
  document.querySelectorAll(".delete-row").forEach(button => {
    button.addEventListener("click", () => {
      deleteRecord(button.dataset.id);
    });
  });
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[character];
  });
}

async function refreshAndRender() {
  await loadData();
  renderPage();
}

async function start() {
  if (!isConfigured || !supabase) { showConfigError(); return; }
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) toast(error.message, "error");
  state.session = session;
  supabase.auth.onAuthStateChange((_event, session) => {
    state.session = session;
    if (session) setTimeout(initializeWorkspace, 0);
    else {
      state.profile = null;
      state.customerRecord = null;
      renderLogin();
    }
  });
  if (session) await initializeWorkspace();
  else renderLogin();
}

async function initializeWorkspace() {
  if (!state.session?.user) return;

  try {
    const { data: profile, error: profileError } = await supabase.from("profiles").select("*").eq("id", state.session.user.id).maybeSingle();
    if (profileError) throw profileError;
    state.profile = profile || { full_name: state.session.user.email, role: "staff" };

    if (state.profile.role === "customer") {
      const { data: customer, error: customerError } = await supabase.from("customers").select("*").eq("user_id", state.session.user.id).maybeSingle();
      if (customerError) throw customerError;
      if (customer) state.customerRecord = customer;
      else {
        const fullName = state.profile.full_name || state.session.user.user_metadata?.full_name || state.session.user.email;
        const { data: created, error: createError } = await supabase.from("customers").insert({
          user_id: state.session.user.id, full_name: fullName, email: state.session.user.email
        }).select("*").single();
        if (createError) throw createError;
        state.customerRecord = created;
      }
      await loadCustomerData();
      renderCustomerPortal();
      return;
    }

    await loadData();
    renderPage();
  } catch (error) {
    app.innerHTML = `<main class="setup-screen"><section class="setup-card"><div class="brand-mark">DS</div><h1>Workspace setup needed</h1><p class="muted">${esc(error.message)}</p><p>Run the customer access update SQL file included with this project, then try again.</p><button class="button button-gold" id="retry">Try again</button><button class="button button-light" id="logout-error">Sign out</button></section></main>`;
    document.querySelector("#retry").addEventListener("click", initializeWorkspace);
    document.querySelector("#logout-error").addEventListener("click", () => supabase.auth.signOut());
  }
}
document.addEventListener("click", function (event) {
  const button = event.target.closest("[data-password-toggle]");

  if (!button) return;

  const input = document.getElementById(button.dataset.passwordToggle);

  if (!input) return;

  input.type = input.type === "password" ? "text" : "password";

  button.textContent = input.type === "password" ? "👁" : "🙈";
});
start();