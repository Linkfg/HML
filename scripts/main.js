/* ==========================================================================
   H+ML Coffee — Interactive jQuery + Bootstrap 5 Application Script
   ========================================================================== */
$(function () {
  const PRODUCTS = window.HML_PRODUCTS || [];
  const CART_KEY = "hml_coffee_cart_v1";
  const USERS_KEY = "hml_coffee_users_v1";
  const SESSION_KEY = "hml_coffee_session_v1";
  const THEME_KEY = "hml_dw_theme";

  const THEMES = {
    magenta: { label: "Dw Magenta", logo: "images/logo-tim.png" },
    green: { label: "Dw Classic Green", logo: "images/Logo-xanh.png" }
  };

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  function formatVND(amount) {
    return Number(amount || 0).toLocaleString("vi-VN") + "₫";
  }

  function getCart() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadge();
  }

  function updateCartBadge() {
    const cart = getCart();
    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    $("#navCartCount").text(totalQty);
  }

  function showToast(title, message) {
    const $container = $("#hmlToastContainer");
    if (!$container.length) return;
    const toastId = "toast-" + Date.now();
    const html = `
      <div id="${toastId}" class="toast hml-toast" role="alert" aria-live="assertive" aria-atomic="true">
        <div class="toast-header bg-transparent text-light border-bottom border-secondary border-opacity-25">
          <i class="bi bi-cup-hot-fill me-2" style="color: var(--accent-strong)"></i>
          <strong class="me-auto">${title}</strong>
          <small class="text-secondary">Vừa xong</small>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Đóng"></button>
        </div>
        <div class="toast-body">${message}</div>
      </div>
    `;
    $container.append(html);
    const el = document.getElementById(toastId);
    if (window.bootstrap && bootstrap.Toast) {
      const t = new bootstrap.Toast(el, { delay: 2800 });
      t.show();
      $(el).on("hidden.bs.toast", function () {
        $(this).remove();
      });
    }
  }

  function addToCart(productId, options = {}) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    const size = options.size || "M";
    const extraPrice = size === "L" ? 8000 : 0;
    const note = options.note || "Đá vừa, Đường vừa";
    const qty = Math.max(1, parseInt(options.qty || 1, 10));
    const unitPrice = product.price + extraPrice;
    const cartKey = `${product.id}__${size}__${note}`;

    const cart = getCart();
    const existing = cart.find((item) => item.key === cartKey);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({
        key: cartKey,
        id: product.id,
        name: product.name,
        image: product.image,
        size,
        note,
        unitPrice,
        qty
      });
    }
    saveCart(cart);
    showToast("Đã thêm vào giỏ hàng", `${qty} × <strong>${product.name}</strong> (Size ${size})`);
  }

  /* ------------------------------------------------------------------------
     1. Theme Switcher (Dw Magenta <-> Dw Classic Green)
     ------------------------------------------------------------------------ */
  function applyTheme(themeKey) {
    const config = THEMES[themeKey] || THEMES.magenta;
    $("body").attr("data-theme", themeKey);
    $("#themeLabel").text(config.label);
    const $favicon = $('link[rel="icon"]');
    if ($favicon.length) {
      $favicon.attr("href", config.logo);
    }
    localStorage.setItem(THEME_KEY, themeKey);
  }

  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme && THEMES[savedTheme]) {
    applyTheme(savedTheme);
  }

  $("#themeToggle").on("click", function () {
    const current = $("body").attr("data-theme") || "magenta";
    applyTheme(current === "magenta" ? "green" : "magenta");
  });

  /* ------------------------------------------------------------------------
     2. Active Nav Highlight & Logged-in User State
     ------------------------------------------------------------------------ */
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  $(".hml-navbar .nav-link").each(function () {
    if ($(this).data("page") === currentPage) {
      $(this).addClass("is-active");
    }
  });

  function refreshAuthNav() {
    let session = null;
    try {
      session = JSON.parse(localStorage.getItem(SESSION_KEY));
    } catch {
      session = null;
    }
    const $authLink = $("#navAuthLink");
    if (session && session.name) {
      $authLink.find("span").text(session.name.split(" ").slice(-1)[0]);
      $authLink.attr("title", `Tài khoản: ${session.email}`);
    } else {
      $authLink.find("span").text("Đăng nhập");
    }
  }
  refreshAuthNav();
  updateCartBadge();

  /* ------------------------------------------------------------------------
     3. Reusable Product Card HTML Builder
     ------------------------------------------------------------------------ */
  function renderProductCard(p) {
    return `
      <div class="col-sm-6 col-lg-3">
        <article class="product-card">
          <a href="product-detail.html?id=${encodeURIComponent(p.id)}" class="product-card__media">
            <img src="${p.image}" alt="${p.name}" loading="lazy" />
            <span class="product-badge">${p.badge}</span>
          </a>
          <div class="product-card__body">
            <span class="product-card__cat">${p.categoryLabel}</span>
            <h3 class="product-card__title">
              <a href="product-detail.html?id=${encodeURIComponent(p.id)}">${p.name}</a>
            </h3>
            <p class="product-card__desc">${p.shortDesc}</p>
            <div class="d-flex align-items-center justify-content-between gap-2 mt-auto">
              <span class="product-card__price">${formatVND(p.price)}</span>
              <div class="d-flex gap-1">
                <a href="product-detail.html?id=${encodeURIComponent(p.id)}" class="btn btn--ghost btn--sm" title="Xem chi tiết">
                  <i class="bi bi-eye"></i>
                </a>
                <button type="button" class="btn btn--primary btn--sm js-quick-add" data-id="${p.id}" title="Thêm vào giỏ">
                  <i class="bi bi-cart-plus"></i>
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>
    `;
  }

  // Global quick-add button handler via jQuery delegation
  $(document).on("click", ".js-quick-add", function () {
    const id = $(this).data("id");
    addToCart(id, { size: "M", qty: 1 });
  });

  /* ------------------------------------------------------------------------
     4. Home Page — Featured Products & Newsletter
     ------------------------------------------------------------------------ */
  if ($("#featuredProductsGrid").length) {
    const featured = PRODUCTS.slice(0, 4);
    $("#featuredProductsGrid").html(featured.map(renderProductCard).join(""));
  }

  $("#notifyForm").on("submit", function (e) {
    e.preventDefault();
    const email = $("#notifyEmail").val().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      $("#formFeedback").text("⚠ Vui lòng nhập địa chỉ email hợp lệ.").css("color", "#f87171");
      return;
    }
    $("#formFeedback")
      .text(`✓ Đã đăng ký ${email}. Bạn sẽ nhận ưu đãi 20% (mã HML20) từ H+ML Coffee!`)
      .css("color", "var(--accent-strong)");
    this.reset();
  });

  /* ------------------------------------------------------------------------
     5. Products Catalog Page (products.html) — Filter, Search & Sort
     ------------------------------------------------------------------------ */
  if ($("#catalogGrid").length) {
    let activeCategory = "all";

    function renderCatalog() {
      const keyword = ($("#catalogSearch").val() || "").trim().toLowerCase();
      const sortBy = $("#catalogSort").val() || "default";

      let list = PRODUCTS.filter((p) => {
        const matchCat = activeCategory === "all" || p.category === activeCategory;
        const matchKey =
          !keyword ||
          p.name.toLowerCase().includes(keyword) ||
          p.notes.toLowerCase().includes(keyword) ||
          p.shortDesc.toLowerCase().includes(keyword);
        return matchCat && matchKey;
      });

      if (sortBy === "price-asc") list.sort((a, b) => a.price - b.price);
      if (sortBy === "price-desc") list.sort((a, b) => b.price - a.price);
      if (sortBy === "name-asc") list.sort((a, b) => a.name.localeCompare(b.name));

      $("#catalogCount").text(`Hiển thị ${list.length} / ${PRODUCTS.length} sản phẩm`);

      if (!list.length) {
        $("#catalogGrid").html(`
          <div class="col-12">
            <div class="hml-card text-center py-5">
              <i class="bi bi-search fs-2 mb-2 d-block" style="color: var(--accent-strong)"></i>
              <h4 class="mb-2">Không tìm thấy sản phẩm phù hợp</h4>
              <p class="text-secondary mb-0">Thử từ khóa khác hoặc chọn lại danh mục "Tất cả".</p>
            </div>
          </div>
        `);
        return;
      }

      $("#catalogGrid").hide().html(list.map(renderProductCard).join("")).fadeIn(220);
    }

    // Check URL ?cat= parameter
    const urlCat = new URLSearchParams(window.location.search).get("cat");
    if (urlCat) {
      activeCategory = urlCat;
      $(".js-cat-filter").removeClass("is-active");
      $(`.js-cat-filter[data-cat="${urlCat}"]`).addClass("is-active");
    }

    $(".js-cat-filter").on("click", function () {
      $(".js-cat-filter").removeClass("is-active");
      $(this).addClass("is-active");
      activeCategory = $(this).data("cat");
      renderCatalog();
    });

    $("#catalogSearch").on("input", renderCatalog);
    $("#catalogSort").on("change", renderCatalog);

    renderCatalog();
  }

  /* ------------------------------------------------------------------------
     6. Product Detail Page (product-detail.html)
     ------------------------------------------------------------------------ */
  if ($("#productDetailContainer").length) {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    const product = PRODUCTS.find((p) => p.id === id) || PRODUCTS[0];

    let selectedSize = "M";
    let selectedIce = "Đá vừa";
    let selectedSugar = "Đường vừa";
    let qty = 1;

    function updateDetailPrice() {
      const unit = product.price + (selectedSize === "L" ? 8000 : 0);
      $("#detailPrice").text(formatVND(unit * qty));
    }

    document.title = `${product.name} — H+ML Coffee`;
    $("#detailBreadcrumb").text(product.name);
    $("#detailImage").attr({ src: product.image, alt: product.name });
    $("#detailBadge").text(product.badge);
    $("#detailCategory").text(product.categoryLabel);
    $("#detailTitle").text(product.name);
    $("#detailDesc").text(product.description);
    $("#detailOrigin").text(product.origin);
    $("#detailRoast").text(product.roast);
    $("#detailNotes").text(product.notes);
    updateDetailPrice();

    // Hide ice/sugar options for coffee beans
    if (product.category === "beans") {
      $("#drinkCustomization").hide();
    }

    $(".js-size-opt").on("click", function () {
      $(".js-size-opt").removeClass("is-selected");
      $(this).addClass("is-selected");
      selectedSize = $(this).data("size");
      updateDetailPrice();
    });

    $(".js-ice-opt").on("click", function () {
      $(".js-ice-opt").removeClass("is-selected");
      $(this).addClass("is-selected");
      selectedIce = $(this).data("val");
    });

    $(".js-sugar-opt").on("click", function () {
      $(".js-sugar-opt").removeClass("is-selected");
      $(this).addClass("is-selected");
      selectedSugar = $(this).data("val");
    });

    $("#qtyMinus").on("click", function () {
      if (qty > 1) {
        qty--;
        $("#detailQty").val(qty);
        updateDetailPrice();
      }
    });

    $("#qtyPlus").on("click", function () {
      if (qty < 20) {
        qty++;
        $("#detailQty").val(qty);
        updateDetailPrice();
      }
    });

    $("#detailAddToCart").on("click", function () {
      const note = product.category === "beans" ? "Nguyên hạt" : `${selectedIce}, ${selectedSugar}`;
      addToCart(product.id, { size: selectedSize, note, qty });
    });

    $("#detailBuyNow").on("click", function () {
      const note = product.category === "beans" ? "Nguyên hạt" : `${selectedIce}, ${selectedSugar}`;
      addToCart(product.id, { size: selectedSize, note, qty });
      window.location.href = "cart.html";
    });

    const related = PRODUCTS.filter((p) => p.id !== product.id).slice(0, 4);
    $("#relatedProductsGrid").html(related.map(renderProductCard).join(""));
  }

  /* ------------------------------------------------------------------------
     7. Shopping Cart Page (cart.html)
     ------------------------------------------------------------------------ */
  if ($("#cartPageBody").length) {
    let promoDiscountRate = 0;

    function renderCartPage() {
      const cart = getCart();
      if (!cart.length) {
        $("#cartContentWrap").hide();
        $("#cartEmptyState").fadeIn(200);
        return;
      }

      $("#cartEmptyState").hide();
      $("#cartContentWrap").show();

      const rows = cart
        .map(
          (item, idx) => `
        <tr>
          <td>
            <div class="d-flex align-items-center gap-3">
              <img src="${item.image}" alt="${item.name}" class="rounded" style="width:64px;height:64px;object-fit:cover;" />
              <div>
                <a href="product-detail.html?id=${encodeURIComponent(item.id)}" class="fw-semibold d-block">${item.name}</a>
                <small class="text-secondary">Size ${item.size} • ${item.note}</small>
              </div>
            </div>
          </td>
          <td class="align-middle">${formatVND(item.unitPrice)}</td>
          <td class="align-middle">
            <div class="d-inline-flex align-items-center gap-2">
              <button type="button" class="btn btn--ghost btn--sm js-cart-dec" data-idx="${idx}">-</button>
              <span class="px-2 fw-semibold">${item.qty}</span>
              <button type="button" class="btn btn--ghost btn--sm js-cart-inc" data-idx="${idx}">+</button>
            </div>
          </td>
          <td class="align-middle fw-bold" style="color: var(--accent-strong)">${formatVND(item.unitPrice * item.qty)}</td>
          <td class="align-middle text-end">
            <button type="button" class="btn btn--ghost btn--sm text-danger js-cart-remove" data-idx="${idx}" aria-label="Xóa sản phẩm">
              <i class="bi bi-trash3"></i>
            </button>
          </td>
        </tr>
      `
        )
        .join("");

      $("#cartTableBody").html(rows);

      const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
      const discount = Math.round(subtotal * promoDiscountRate);
      const shipping = subtotal >= 150000 ? 0 : 15000;
      const total = subtotal - discount + shipping;

      $("#cartSubtotal").text(formatVND(subtotal));
      $("#cartDiscount").text(discount ? `-${formatVND(discount)}` : "0₫");
      $("#cartShipping").text(shipping === 0 ? "Miễn phí" : formatVND(shipping));
      $("#cartTotal").text(formatVND(total));
    }

    $(document).on("click", ".js-cart-inc", function () {
      const idx = $(this).data("idx");
      const cart = getCart();
      if (cart[idx]) {
        cart[idx].qty++;
        saveCart(cart);
        renderCartPage();
      }
    });

    $(document).on("click", ".js-cart-dec", function () {
      const idx = $(this).data("idx");
      const cart = getCart();
      if (cart[idx]) {
        cart[idx].qty--;
        if (cart[idx].qty <= 0) cart.splice(idx, 1);
        saveCart(cart);
        renderCartPage();
      }
    });

    $(document).on("click", ".js-cart-remove", function () {
      const idx = $(this).data("idx");
      const cart = getCart();
      cart.splice(idx, 1);
      saveCart(cart);
      renderCartPage();
    });

    $("#clearCartBtn").on("click", function () {
      saveCart([]);
      renderCartPage();
      showToast("Giỏ hàng", "Đã xóa toàn bộ sản phẩm trong giỏ.");
    });

    $("#applyPromoBtn").on("click", function () {
      const code = ($("#promoCodeInput").val() || "").trim().toUpperCase();
      if (code === "HML20") {
        promoDiscountRate = 0.2;
        $("#promoFeedback").text("✓ Áp dụng thành công mã giảm giá 20% (HML20).").css("color", "#4ade80");
      } else {
        promoDiscountRate = 0;
        $("#promoFeedback").text("⚠ Mã không hợp lệ. Gợi ý: nhập HML20 để giảm 20%.").css("color", "#f87171");
      }
      renderCartPage();
    });

    $("#checkoutForm").on("submit", function (e) {
      e.preventDefault();
      const name = $("#ckName").val().trim();
      const phone = $("#ckPhone").val().trim();
      const address = $("#ckAddress").val().trim();

      if (name.length < 2 || !/^(0|\+84)\d{8,10}$/.test(phone) || address.length < 6) {
        $("#ckError").text("⚠ Vui lòng nhập đầy đủ họ tên, SĐT hợp lệ (10 số) và địa chỉ giao hàng.").show();
        return;
      }

      $("#ckError").hide();
      const orderCode = "HML-" + Math.floor(100000 + Math.random() * 900000);
      saveCart([]);
      renderCartPage();

      const modalEl = document.getElementById("checkoutModal");
      if (modalEl && window.bootstrap) {
        bootstrap.Modal.getInstance(modalEl)?.hide();
      }
      showToast("Đặt hàng thành công!", `Mã đơn <strong>${orderCode}</strong> đang được barista pha chế.`);
    });

    renderCartPage();
  }

  /* ------------------------------------------------------------------------
     8. Auth Page (auth.html) — Login & Registration with jQuery Validation
     ------------------------------------------------------------------------ */
  if ($("#authPageWrap").length) {
    function getUsers() {
      try {
        return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
      } catch {
        return [];
      }
    }

    function renderAccountStatus() {
      let session = null;
      try {
        session = JSON.parse(localStorage.getItem(SESSION_KEY));
      } catch {
        session = null;
      }
      if (session && session.email) {
        $("#loggedInCard").show();
        $("#loggedInName").text(session.name);
        $("#loggedInEmail").text(session.email);
      } else {
        $("#loggedInCard").hide();
      }
    }

    // Password strength meter
    $("#regPassword").on("input", function () {
      const val = $(this).val();
      let score = 0;
      if (val.length >= 6) score += 25;
      if (/[A-Z]/.test(val)) score += 25;
      if (/[0-9]/.test(val)) score += 25;
      if (/[^A-Za-z0-9]/.test(val)) score += 25;

      const color = score <= 25 ? "#f87171" : score <= 50 ? "#fbbf24" : score <= 75 ? "#38bdf8" : "#4ade80";
      const text = score <= 25 ? "Yếu" : score <= 50 ? "Trung bình" : score <= 75 ? "Khá mạnh" : "Rất mạnh";
      $("#pwStrengthFill").css({ width: score + "%", backgroundColor: color });
      $("#pwStrengthText").text(val ? `Độ mạnh mật khẩu: ${text}` : "");
    });

    // Register form
    $("#registerForm").on("submit", function (e) {
      e.preventDefault();
      const name = $("#regName").val().trim();
      const email = $("#regEmail").val().trim().toLowerCase();
      const phone = $("#regPhone").val().trim();
      const pw = $("#regPassword").val();
      const pw2 = $("#regConfirmPassword").val();
      const agree = $("#regAgree").is(":checked");

      if (name.length < 2) {
        $("#regFeedback").text("⚠ Họ và tên phải có ít nhất 2 ký tự.").css("color", "#f87171");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        $("#regFeedback").text("⚠ Địa chỉ email không hợp lệ.").css("color", "#f87171");
        return;
      }
      if (!/^(0|\+84)\d{8,10}$/.test(phone)) {
        $("#regFeedback").text("⚠ Số điện thoại Việt Nam không hợp lệ.").css("color", "#f87171");
        return;
      }
      if (pw.length < 6) {
        $("#regFeedback").text("⚠ Mật khẩu phải từ 6 ký tự trở lên.").css("color", "#f87171");
        return;
      }
      if (pw !== pw2) {
        $("#regFeedback").text("⚠ Mật khẩu xác nhận không khớp.").css("color", "#f87171");
        return;
      }
      if (!agree) {
        $("#regFeedback").text("⚠ Vui lòng đồng ý với điều khoản thành viên.").css("color", "#f87171");
        return;
      }

      const users = getUsers();
      if (users.some((u) => u.email === email)) {
        $("#regFeedback").text("⚠ Email này đã được đăng ký trước đó.").css("color", "#f87171");
        return;
      }

      const newUser = { name, email, phone, password: pw };
      users.push(newUser);
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      localStorage.setItem(SESSION_KEY, JSON.stringify({ name, email }));
      refreshAuthNav();
      renderAccountStatus();
      $("#regFeedback").text("✓ Đăng ký thành công! Bạn đã được đăng nhập tự động.").css("color", "#4ade80");
      showToast("Chào mừng thành viên mới!", `Xin chào <strong>${name}</strong> — tặng bạn mã giảm giá HML20.`);
      this.reset();
      $("#pwStrengthFill").css("width", "0%");
      $("#pwStrengthText").text("");
    });

    // Login form
    $("#loginForm").on("submit", function (e) {
      e.preventDefault();
      const email = $("#loginEmail").val().trim().toLowerCase();
      const pw = $("#loginPassword").val();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !pw) {
        $("#loginFeedback").text("⚠ Vui lòng nhập email và mật khẩu hợp lệ.").css("color", "#f87171");
        return;
      }

      const users = getUsers();
      const matched = users.find((u) => u.email === email && u.password === pw);

      // Demo convenience: allow demo@hmlcoffee.vn / 123456 or any registered user
      if (matched || (email === "demo@hmlcoffee.vn" && pw === "123456")) {
        const userObj = matched || { name: "Thành viên Demo", email };
        localStorage.setItem(SESSION_KEY, JSON.stringify({ name: userObj.name, email: userObj.email }));
        refreshAuthNav();
        renderAccountStatus();
        $("#loginFeedback").text(`✓ Đăng nhập thành công! Chào mừng ${userObj.name}.`).css("color", "#4ade80");
        showToast("Đăng nhập thành công", `Chào mừng trở lại, <strong>${userObj.name}</strong>!`);
      } else {
        $("#loginFeedback")
          .text("⚠ Sai email hoặc mật khẩu (thử tài khoản demo@hmlcoffee.vn / 123456 hoặc đăng ký mới).")
          .css("color", "#f87171");
      }
    });

    $("#logoutBtn").on("click", function () {
      localStorage.removeItem(SESSION_KEY);
      refreshAuthNav();
      renderAccountStatus();
      showToast("Đã đăng xuất", "Hẹn gặp lại bạn tại H+ML Coffee.");
    });

    renderAccountStatus();
  }

  /* ------------------------------------------------------------------------
     9. Contact Page Form Validation (contact.html)
     ------------------------------------------------------------------------ */
  $("#contactForm").on("submit", function (e) {
    e.preventDefault();
    const name = $("#ctName").val().trim();
    const email = $("#ctEmail").val().trim();
    const msg = $("#ctMessage").val().trim();

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || msg.length < 10) {
      $("#contactFeedback")
        .text("⚠ Vui lòng nhập tên, email hợp lệ và nội dung tối thiểu 10 ký tự.")
        .css("color", "#f87171");
      return;
    }

    $("#contactFeedback")
      .text(`✓ Cảm ơn ${name}! Tin nhắn của bạn đã được gửi tới đội ngũ H+ML Coffee.`)
      .css("color", "#4ade80");
    showToast("Đã gửi liên hệ", "Chúng tôi sẽ phản hồi qua email trong vòng 24 giờ.");
    this.reset();
  });

  /* ------------------------------------------------------------------------
     10. Scroll Reveal Animation
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }
});
