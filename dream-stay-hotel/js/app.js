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
            <label>Password<input name="password" type="password" placeholder="Enter your password" autocomplete="current-password" required minlength="6"></label>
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

const roomPhoto = type => {
  const photos = {
    standard: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=80",
    deluxe: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=80",
    suite: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80",
    family: "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1000&q=80"
  };
  return photos[String(type || "standard").toLowerCase()] || photos.standard;
};



async function loadCustomerData() {
  // Load available rooms and this customer's bookings
  const [roomsResult, bookingsResult] = await Promise.all([
    supabase
      .from("rooms")
      .select("*")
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
    content = `
      <section class="customer-welcome">
        <p class="eyebrow">YOUR NEXT STAY STARTS HERE</p>
        <h1>Find your room, ${esc(name.split(" ")[0])}.</h1>
        <p>Explore our available rooms and choose the stay that suits you.</p>
      </section>

      <div class="customer-room-grid">
        ${state.customerRooms.length
        ? state.customerRooms.map(room => `
              <article class="customer-room-card">
                <img src="${roomPhoto(room.room_type)}"
                     alt="${esc(room.room_type)} room"
                     loading="lazy">

                <div class="customer-room-body">
                  <span class="room-type-label">
                    ${esc(room.room_type)}
                  </span>

                  <h2>Room ${esc(room.room_number)}</h2>

                  <p>Comfortable accommodation at Dream Stay Hotel.</p>

                  <div class="customer-room-bottom">
                    <strong>
                      ${money(room.price_per_night)}
                      <small>/ night</small>
                    </strong>

                    <button
                      class="button button-gold book-room"
                      data-room-id="${esc(room.id)}">
                      Book this room
                    </button>
                  </div>
                </div>
              </article>
            `).join("")
        : `
              <div class="empty-state">
                <b>No available rooms right now</b>
                <p>Please check again later or contact reception.</p>
              </div>
            `
      }
      </div>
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
          <p>The hotel address, map, and directions will appear here.</p>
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
      <section class="modal">

        <div class="modal-heading">
          <div>
            <p class="eyebrow">DREAM STAY HOTEL</p>
            <h2>Book Your Stay</h2>
          </div>
          <button class="icon-button close-booking" type="button">×</button>
        </div>

        <div id="checkout-content">

          <form id="checkout-date-form" class="modal-form">

            <p class="form-hint">
              Room ${esc(room.room_number)} ·
              ${esc(room.room_type)} ·
              ${money(room.price_per_night)} per night
            </p>

            <div class="form-grid">
              <label>
                Check-in
                <input name="check_in" type="date"
                  min="${tomorrowISO}" value="${tomorrowISO}" required>
              </label>

              <label>
                Check-out
                <input name="check_out" type="date"
                  min="${tomorrowISO}" required>
              </label>
            </div>

            <div class="modal-actions">
              <button type="button"
                class="button button-light close-booking">
                Cancel
              </button>

              <button type="submit" class="button button-gold">
                Continue to Checkout →
              </button>
            </div>

          </form>

        </div>
      </section>
    </div>
  `;

  document.body.append(modalRoot);

  const closeModal = () => modalRoot.remove();

  modalRoot.querySelectorAll(".close-booking").forEach(button => {
    button.addEventListener("click", closeModal);
  });

  const checkoutContent =
    modalRoot.querySelector("#checkout-content");

  modalRoot.querySelector("#checkout-date-form")
    .addEventListener("submit", event => {

      event.preventDefault();

      const form = new FormData(event.currentTarget);
      const checkIn = String(form.get("check_in"));
      const checkOut = String(form.get("check_out"));

      const nights = Math.round(
        (new Date(`${checkOut}T00:00:00`) -
          new Date(`${checkIn}T00:00:00`)) / 86400000
      );

      if (!checkIn || !checkOut || nights < 1) {
        toast("Please select valid check-in and check-out dates.", "error");
        return;
      }

      const total = nights * Number(room.price_per_night);

      checkoutContent.innerHTML = `
        <div class="payment-demo">

          <p class="eyebrow">BOOKING SUMMARY</p>
          <h3>Review Your Reservation</h3>

          <div class="table-wrap">
            <table>
              <tbody>
                <tr>
                  <td>Room</td>
                  <td>${esc(room.room_number)}</td>
                </tr>
                <tr>
                  <td>Room type</td>
                  <td>${esc(room.room_type)}</td>
                </tr>
                <tr>
                  <td>Check-in</td>
                  <td>${esc(checkIn)}</td>
                </tr>
                <tr>
                  <td>Check-out</td>
                  <td>${esc(checkOut)}</td>
                </tr>
                <tr>
                  <td>Number of nights</td>
                  <td>${nights}</td>
                </tr>
                <tr>
                  <td>Price per night</td>
                  <td>${money(room.price_per_night)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h2>Total: ${money(total)}</h2>

          <h3>Select Payment Method</h3>

          <div class="payment-method-options">
            <button type="button"
              class="button button-gold" id="checkout-qr">
              QR Payment
            </button>

            <button type="button"
              class="button button-outline" id="checkout-visa">
              VISA Card
            </button>
          </div>

          <div id="checkout-payment-details">
            <p>Please select a payment method.</p>
          </div>

          <button type="button"
            class="button button-light close-booking">
            Cancel Booking
          </button>

        </div>
      `;

      modalRoot.querySelectorAll(".close-booking").forEach(button => {
        button.addEventListener("click", closeModal);
      });

      let selectedMethod = "";

      const paymentDetails =
        modalRoot.querySelector("#checkout-payment-details");

      modalRoot.querySelector("#checkout-qr")
        .addEventListener("click", () => {
          selectedMethod = "Demo QR";

          paymentDetails.innerHTML = `
            <h3>QR Payment</h3>
            <div class="demo-qr">
              <svg width="180" height="180" viewBox="0 0 180 180">
                <rect width="180" height="180" fill="white"/>
                <path fill="black" d="
                  M5 5h50v50H5z M15 15v30h30V15z
                  M125 5h50v50h-50z M135 15v30h30V15z
                  M5 125h50v50H5z M15 135v30h30v-30z
                  M70 5h10v10H70z M90 25h15v10H90z
                  M70 70h15v15H70z M100 70h15v15h-15z
                  M130 75h15v15h-15z M70 100h15v15H70z
                  M100 110h15v15h-15z M130 130h15v15h-15z
                  M75 145h15v15H75z M105 150h15v15h-15z
                "/>
                <text x="90" y="98" text-anchor="middle"
                  font-size="15" font-weight="bold" fill="black">
                  DEMO
                </text>
              </svg>
            </div>
            <p><strong>DEMO ONLY — NOT A REAL PAYMENT QR</strong></p>
            <p>This is a presentation simulation, not a bank payment.</p>
          `;
        });

      modalRoot.querySelector("#checkout-visa")
        .addEventListener("click", () => {
          selectedMethod = "Demo VISA";

          paymentDetails.innerHTML = `
            <h3>VISA Payment</h3>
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
            <p><strong>DEMO ONLY — NO REAL PAYMENT</strong></p>
            <p>No card information is collected.</p>
          `;
        });

      const confirmButton = document.createElement("button");

      confirmButton.type = "button";
      confirmButton.className = "button button-gold";
      confirmButton.textContent = "Confirm Demo Payment";

      paymentDetails.append(confirmButton);

      confirmButton.addEventListener("click", async () => {

        if (!selectedMethod) {
          toast("Please choose a payment method.", "error");
          return;
        }

        confirmButton.disabled = true;
        confirmButton.textContent = "Processing...";

        try {
          // Create booking
          const { data: booking, error: bookingError } =
            await supabase.from("bookings")
              .insert({
                customer_id: state.customerRecord.id,
                room_id: room.id,
                check_in: checkIn,
                check_out: checkOut,
                status: "pending",
                total_price: total
              })
              .select("id")
              .single();

          if (bookingError) throw bookingError;

          // Save demo payment record
          const { error: paymentError } =
            await supabase.from("payments").insert({
              booking_id: booking.id,
              amount: total,
              payment_method: selectedMethod,
              payment_status: "paid",
              payment_date: new Date().toISOString(),
              reference_number: "DEMO-" + Date.now(),
              notes: "Demo payment only. No real money transferred."
            });

          if (paymentError) {
            throw new Error(
              "Booking was created, but payment record failed: " +
              paymentError.message
            );
          }

          closeModal();

          state.customerTab = "bookings";

          await loadCustomerData();
          renderCustomerPortal();

          toast("Demo payment successful! Booking is awaiting hotel confirmation.");

        } catch (error) {
          console.error("Checkout error:", error);
          toast(error.message || "Checkout failed.", "error");

          confirmButton.disabled = false;
          confirmButton.textContent = "Confirm Demo Payment";
        }
      });

    });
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
  const occupied = state.rooms.filter(room => room.status === "maintenance").length;
  const activeBookings = state.bookings.filter(booking => ["confirmed", "checked_in"].includes(booking.status)).length;
  const revenue = state.payments.filter(payment => payment.payment_status === "paid").reduce((sum, payment) => sum + Number(payment.amount), 0);
  const recent = state.bookings.slice(0, 5);
  return `${pageHeader("Good day, welcome back", "Here is what is happening at your property today.", "New booking", () => openBookingForm())}
<div class="stats-grid">
  ${statCard("TOTAL ROOMS", state.rooms.length, `${occupied} marked for maintenance`, "▦")}
  ${statCard("ACTIVE BOOKINGS", activeBookings, "Confirmed or currently checked in", "▤")}
  ${statCard("REGISTERED GUESTS", state.customers.length, "Customer profiles in your system", "♙")}
  ${statCard("RECORDED REVENUE", money(revenue), "Payments marked as paid", "＄")}
</div>
<div class="dashboard-grid">
  <section class="panel"><div class="panel-heading"><div><h3>Recent reservations</h3><p>Latest guest booking activity</p></div><button class="text-button" data-page="bookings">View all →</button></div>
    ${recent.length ? `<div class="table-wrap"><table><thead><tr><th>GUEST</th><th>ROOM</th><th>CHECK-IN</th><th>STATUS</th></tr></thead><tbody>${recent.map(booking => `<tr><td><b>${esc(booking.customers?.full_name || "Guest")}</b></td><td>${esc(booking.rooms?.room_number || "—")}</td><td>${esc(booking.check_in)}</td><td>${statusPill(booking.status)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty-state"><span>▤</span><b>No reservations yet</b><p>Create your first booking to see activity here.</p></div>`}
  </section>
  <section class="panel quick-panel"><div class="panel-heading"><div><h3>Quick actions</h3><p>Common hotel tasks</p></div></div>
    <button class="quick-action" id="quick-booking"><span>＋</span><div><b>Create a booking</b><small>Reserve a room for a guest</small></div><i>→</i></button>
    <button class="quick-action" id="quick-room"><span>▦</span><div><b>Add a room</b><small>Update your room inventory</small></div><i>→</i></button>
    <button class="quick-action" id="quick-customer"><span>♙</span><div><b>Add a customer</b><small>Create a guest profile</small></div><i>→</i></button>
  </section>
</div>
<div class="notice-strip"><span>✦</span><div><b>A note on your project data</b><p>This is a learning project. Use sample guest information only, and configure database access before sharing the app publicly.</p></div></div>`;
}

function tablePage(kind) {
  const configs = {
    rooms: {
      title: "Room management", desc: "Manage room types, nightly rates and room availability.", action: "Add room",
      rows: state.rooms, empty: "No rooms added yet.",
      headers: ["ROOM", "TYPE", "PRICE / NIGHT", "STATUS", "ACTIONS"],
      render: r => [`<b>${esc(r.room_number)}</b>`, esc(r.room_type), money(r.price_per_night), statusPill(r.status)]
    },
    customers: {
      title: "Guest directory", desc: "Keep guest contact details organized in one place.", action: "Add customer",
      rows: state.customers, empty: "No customer profiles yet.",
      headers: ["GUEST", "EMAIL", "PHONE", "CREATED", "ACTIONS"],
      render: r => [`<b>${esc(r.full_name)}</b>`, esc(r.email || "—"), esc(r.phone || "—"), esc((r.created_at || "").slice(0, 10))]
    },
    bookings: {
      title: "Reservations", desc: "Create and manage guest stays and booking status.", action: "New booking",
      rows: state.bookings, empty: "No reservations yet.",
      headers: ["GUEST", "ROOM", "STAY", "TOTAL", "STATUS", "ACTIONS"],
      render: r => [`<b>${esc(r.customers?.full_name || "Guest")}</b>`, esc(r.rooms?.room_number || "—"), `${esc(r.check_in)} → ${esc(r.check_out)}`, money(r.total_price), statusPill(r.status)]
    },
    payments: {
      title: "Payments", desc: "Record payments against reservations and track payment status.", action: "Record payment",
      rows: state.payments, empty: "No payment records yet.",
      headers: ["GUEST", "AMOUNT", "METHOD", "DATE", "STATUS", "ACTIONS"],
      render: r => [`<b>${esc(r.bookings?.customers?.full_name || "Guest")}</b>`, money(r.amount), esc(r.payment_method), esc(r.payment_date), statusPill(r.payment_status)]
    }
  };
  const c = configs[kind];
  const query = state.search.toLowerCase();
  const rows = c.rows.filter(row => JSON.stringify(row).toLowerCase().includes(query));
  return `${pageHeader(c.title, c.desc, c.action)}
<section class="panel data-panel">
  <div class="toolbar"><div class="search-box"><span>⌕</span><input id="table-search" placeholder="Search ${kind}…" value="${esc(state.search)}"></div><span class="result-count">${rows.length} record(s)</span></div>
  ${rows.length ? `<div class="table-wrap"><table><thead><tr>${c.headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(row => `<tr>${c.render(row).map(cell => `<td>${cell}</td>`).join("")}<td><div class="action-group"><button class="icon-button edit-row" data-id="${row.id}" title="Edit">✎</button><button class="icon-button delete-row" data-id="${row.id}" title="Delete">×</button></div></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty-state"><span>⌕</span><b>${c.empty}</b><p>Try another search or add a new record.</p></div>`}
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
  return `
    ${pageHeader(
    "Settings",
    "Manage your Dream Stay Hotel account and preferences."
  )}

    <section class="panel">
      <div class="panel-header">
        <div>
          <h3>Account Settings</h3>
          <p>Your current account information.</p>
        </div>
      </div>

      <div class="settings-content">
        <p>
          <strong>Name:</strong>
          ${escapeHTML(state.profile?.full_name || "Not available")}
        </p>

        <p>
          <strong>Role:</strong>
          ${escapeHTML(state.profile?.role || "Not available")}
        </p>

        <p>
          <strong>Email:</strong>
          ${escapeHTML(state.session?.user?.email || "Not available")}
        </p>

        <button type="button" id="edit-my-profile" class="primary-button">
          Edit My Profile
        </button>
      </div>
    </section>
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

function bindPageEvents() {
  document.querySelector("#primary-action")?.addEventListener("click", () => {
    if (state.page === "rooms") openRoomForm();
    if (state.page === "customers") openCustomerForm();
    if (state.page === "bookings") openBookingForm();
    if (state.page === "payments") openPaymentForm();
  });
  document.querySelector("#table-search")?.addEventListener("input", event => {
    state.search = event.target.value;
    const position = event.target.selectionStart;
    renderPage();
    const input = document.querySelector("#table-search");
    input.focus(); input.setSelectionRange(position, position);
  });
  document.querySelector("#edit-my-profile")
    ?.addEventListener("click", openProfileModal);
  document.querySelectorAll(".edit-row").forEach(button => button.addEventListener("click", () => editRecord(button.dataset.id)));
  document.querySelectorAll(".delete-row").forEach(button => button.addEventListener("click", () => deleteRecord(button.dataset.id)));
  document.querySelector("#quick-booking")?.addEventListener("click", openBookingForm);
  document.querySelector("#quick-room")?.addEventListener("click", openRoomForm);
  document.querySelector("#quick-customer")?.addEventListener("click", openCustomerForm);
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
  const roomOptions = state.rooms.map(r => [r.id, `${r.room_number} · ${r.room_type} · ${money(r.price_per_night)}/night`]);
  const customerOptions = state.customers.map(c => [c.id, c.full_name]);
  if (!roomOptions.length || !customerOptions.length) { toast("Add at least one room and one customer before creating a booking.", "error"); return; }
  openModal(record ? "Edit booking" : "Create a booking", `
<div class="form-grid">
  ${selectField("Customer", "customer_id", customerOptions, record?.customer_id || customerOptions[0][0])}
  ${selectField("Room", "room_id", roomOptions, record?.room_id || roomOptions[0][0])}
  ${field("Check-in date", "check_in", record?.check_in || today(), "date", 'required')}
  ${field("Check-out date", "check_out", record?.check_out || "", "date", 'required')}
  ${selectField("Booking status", ["status"][0], [["pending", "Pending"], ["confirmed", "Confirmed"], ["checked_in", "Checked in"], ["checked_out", "Checked out"], ["cancelled", "Cancelled"]], record?.status || "confirmed")}
  ${field("Total price (USD)", "total_price", record?.total_price ?? "", "number", 'required min="0" step="0.01"')}
</div><p class="form-hint">Check-out must be after check-in. The database prevents overlapping active bookings for the same room.</p>`,
    async data => {
      const checkIn = data.get("check_in"), checkOut = data.get("check_out");
      if (checkOut <= checkIn) throw new Error("Check-out date must be after check-in date.");
      const payload = { customer_id: data.get("customer_id"), room_id: data.get("room_id"), check_in: checkIn, check_out: checkOut, status: data.get("status"), total_price: Number(data.get("total_price")) };
      const result = record ? await supabase.from("bookings").update(payload).eq("id", record.id) : await supabase.from("bookings").insert(payload);
      if (result.error) throw result.error;
    });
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

start();
