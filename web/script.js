// Ganti nomor WhatsApp kedai dengan nomor asli.
// Gunakan format 62 tanpa tanda +, spasi, atau strip.
const STORE_WHATSAPP = "082154145264";

const CART_KEY = "kkn_single_cart";
const HISTORY_KEY = "kkn_single_history";

const money = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
};

const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

// Tahun footer
const year = document.getElementById("year");

if (year) {
  year.textContent = new Date().getFullYear();
}

// Keranjang
let cart = read(CART_KEY);

function updateCart() {
  const countNode = document.getElementById("cart-count");

  if (countNode) {
    countNode.textContent = cart.reduce((sum, item) => sum + item.qty, 0);
  }

  const totalNode = document.getElementById("cart-total");

  if (totalNode) {
    totalNode.textContent = money(
      cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    );
  }

  const root = document.getElementById("cart-items");

  if (!root) {
    write(CART_KEY, cart);
    return;
  }

  root.replaceChildren();

  if (!cart.length) {
    const empty = document.createElement("div");
    empty.className = "cart-empty";
    empty.textContent =
      "Keranjang masih kosong. Silakan pilih menu terlebih dahulu.";

    root.append(empty);
  } else {
    cart.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "cart-row";

      const info = document.createElement("div");

      const title = document.createElement("strong");
      title.textContent = item.name;

      const detail = document.createElement("small");
      detail.textContent = money(item.price) + " / item";

      info.append(title, detail);

      const qty = document.createElement("div");
      qty.className = "qty";

      const minus = document.createElement("button");
      minus.type = "button";
      minus.textContent = "−";
      minus.setAttribute("aria-label", "Kurangi " + item.name);

      const number = document.createElement("span");
      number.textContent = item.qty;

      const plus = document.createElement("button");
      plus.type = "button";
      plus.textContent = "+";
      plus.setAttribute("aria-label", "Tambah " + item.name);

      minus.addEventListener("click", () => changeQty(index, -1));

      plus.addEventListener("click", () => changeQty(index, 1));

      qty.append(minus, number, plus);
      row.append(info, qty);
      root.append(row);
    });
  }

  write(CART_KEY, cart);
}

// Mengubah jumlah produk
function changeQty(index, delta) {
  cart[index].qty += delta;

  if (cart[index].qty <= 0) {
    cart.splice(index, 1);
  }

  updateCart();
}

// Tambah produk ke keranjang
document.querySelectorAll(".add").forEach((button) => {
  button.addEventListener("click", () => {
    const name = button.dataset.name;
    const price = Number(button.dataset.price);

    const found = cart.find((item) => item.name === name);

    if (found) {
      found.qty++;
    } else {
      cart.push({
        name,
        price,
        qty: 1,
      });
    }

    updateCart();

    button.textContent = "Ditambahkan ✓";

    setTimeout(() => {
      button.textContent = "+ Keranjang";
    }, 900);
  });
});

// Kosongkan keranjang
const clearButton = document.getElementById("clear-cart");

if (clearButton) {
  clearButton.addEventListener("click", () => {
    if (cart.length && confirm("Kosongkan semua isi keranjang?")) {
      cart = [];
      updateCart();
    }
  });
}

// Tanggal pengambilan
const dateInput = document.getElementById("tanggal");

if (dateInput) {
  const now = new Date();

  dateInput.min = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

// Riwayat pesanan
function showHistory() {
  const root = document.getElementById("saved-orders-list");

  if (!root) return;

  root.replaceChildren();

  const history = read(HISTORY_KEY);

  if (!history.length) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Belum ada riwayat pesanan.";

    root.append(p);
    return;
  }

  history.forEach((order) => {
    const item = document.createElement("div");
    item.className = "history-item";

    item.textContent =
      order.created +
      " — " +
      order.items.map((i) => i.name + " x" + i.qty).join(", ") +
      " — " +
      money(order.total);

    root.append(item);
  });
}

// Form pemesanan
const orderForm = document.getElementById("order-form");

if (orderForm) {
  orderForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const result = document.getElementById("order-result");

    if (!cart.length) {
      result.textContent =
        "Keranjang masih kosong. Pilih produk terlebih dahulu.";
      return;
    }

    if (!form.reportValidity()) return;

    const order = {
      nama: document.getElementById("nama").value.trim(),

      telp: document.getElementById("telp").value.trim(),

      tanggal: dateInput.value,

      waktu: document.getElementById("waktu").value,

      catatan: document.getElementById("catatan").value.trim(),

      items: cart.map((item) => ({ ...item })),

      total: cart.reduce((sum, item) => sum + item.price * item.qty, 0),

      created: new Date().toLocaleString("id-ID"),
    };

    const lines = [
      "Halo Kedai Kopi Nusantara, saya ingin memesan:",
      "",
      "Nama: " + order.nama,
      "WhatsApp pelanggan: " + order.telp,
      "Pengambilan: " + order.tanggal + " pukul " + order.waktu,
      "",
      "Detail pesanan:",

      ...order.items.map(
        (item) =>
          "- " +
          item.name +
          " x" +
          item.qty +
          " = " +
          money(item.price * item.qty),
      ),

      "",
      "TOTAL: " + money(order.total),
      "Catatan: " + (order.catatan || "-"),
      "",
      "Mohon konfirmasi pesanan saya. Terima kasih.",
    ];

    const history = read(HISTORY_KEY);

    history.unshift(order);

    write(HISTORY_KEY, history.slice(0, 20));

    showHistory();

    if (STORE_WHATSAPP === "6281234567890") {
      result.textContent =
        "Nomor WhatsApp toko masih contoh. Ganti STORE_WHATSAPP pada script.js sebelum digunakan.";

      return;
    }

    const url =
      "https://wa.me/" +
      STORE_WHATSAPP +
      "?text=" +
      encodeURIComponent(lines.join("\n"));

    window.open(url, "_blank", "noopener");

    result.textContent =
      "Rincian pesanan disiapkan di WhatsApp. Tekan Kirim di WhatsApp untuk mengirim pesanan.";

    cart = [];

    updateCart();
  });
}

// Kontak WhatsApp
const contact = document.getElementById("contact-wa");

if (contact && STORE_WHATSAPP !== "6281234567890") {
  contact.href = "https://wa.me/" + STORE_WHATSAPP;

  contact.textContent = "Chat melalui WhatsApp ↗";

  contact.target = "_blank";

  contact.rel = "noopener noreferrer";
}

// Jalankan fungsi
updateCart();
showHistory();
