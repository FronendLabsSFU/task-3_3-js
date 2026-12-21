import { getAvailableCategories, selectProducts } from "./catalog.js";
import {
  addItem,
  applyPromoCode,
  changeQuantity,
  getCartSummary,
  removeItem,
} from "./cart.js";
import { products } from "./products.js";

const CATEGORY_META = {
  keyboards: { label: "Клавиатуры", icon: "⌨" },
  mice: { label: "Мыши и трекпады", icon: "◉" },
  monitors: { label: "Мониторы", icon: "▣" },
  audio: { label: "Аудио", icon: "◖" },
  cameras: { label: "Камеры", icon: "◎" },
};

const DEFAULT_FILTERS = {
  query: "",
  category: "all",
  onlyInStock: false,
  sort: "default",
};

const moneyFormatter = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

const filtersForm = document.querySelector("#catalog-filters");
const promoForm = document.querySelector("#promo-form");
const productTemplate = document.querySelector("#product-card-template");
const cartItemTemplate = document.querySelector("#cart-item-template");

const ui = {
  search: document.querySelector("#catalog-query"),
  category: document.querySelector("#catalog-category"),
  onlyInStock: document.querySelector("#only-in-stock"),
  sort: document.querySelector("#catalog-sort"),
  resetFilters: document.querySelector("#reset-filters"),
  grid: document.querySelector("#catalog-grid"),
  catalogEmpty: document.querySelector("#empty-state"),
  catalogCount: document.querySelector("#summary-count"),
  catalogInStock: document.querySelector("#summary-in-stock"),
  catalogRating: document.querySelector("#summary-rating"),
  headerCartCount: document.querySelector("#header-cart-count"),
  cartItemsCount: document.querySelector("#cart-items-count"),
  cartList: document.querySelector("#cart-list"),
  cartEmpty: document.querySelector("#cart-empty"),
  cartSubtotal: document.querySelector("#cart-subtotal"),
  cartDiscountRow: document.querySelector("#cart-discount-row"),
  cartDiscount: document.querySelector("#cart-discount"),
  cartTotal: document.querySelector("#cart-total"),
  promoCurrent: document.querySelector("#promo-current"),
  promoMessage: document.querySelector("#promo-message"),
  clearCart: document.querySelector("#clear-cart"),
  liveStatus: document.querySelector("#cart-live-status"),
};

let state = {
  filters: { ...DEFAULT_FILTERS },
  cart: {
    items: [
      {
        productId: 1,
        title: "Механическая клавиатура KeyPro 75",
        price: 8990,
        quantity: 1,
      },
      {
        productId: 4,
        title: "Мышь QuietClick",
        price: 2290,
        quantity: 2,
      },
    ],
    promoCode: null,
  },
};

function formatMoney(value) {
  return moneyFormatter.format(value);
}

function renderCategoryOptions(categories) {
  const options = categories.map((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = CATEGORY_META[category]?.label ?? category;
    return option;
  });

  ui.category.append(...options);
}

function createTag(tag) {
  const item = document.createElement("li");
  item.className = "product-card__tag";
  item.textContent = tag;
  return item;
}

// ПЕРЕНОС из 3.2: readCatalogOptions() — без изменений.
function readCatalogOptions() {
  throw new Error("Перенесите readCatalogOptions() из задания 3.2");
}

// ПЕРЕНОС из 3.2: createProductCard() — с доработкой.
// Новый параметр cart и кнопка «В корзину» описаны в TASK.md, шаг 0.
function createProductCard(product, cart) {
  throw new Error("Перенесите createProductCard() из задания 3.2");
}

// ПЕРЕНОС из 3.2: renderSummary() → новое имя renderCatalogSummary().
// Поля ui переименованы: catalogCount, catalogInStock, catalogRating.
function renderCatalogSummary(summary) {
  throw new Error("Перенесите renderSummary() из задания 3.2");
}

// ПЕРЕНОС из 3.2: renderCatalog() — с доработкой.
// Новый параметр cart передаётся в createProductCard(); ui.empty → ui.catalogEmpty.
function renderCatalog(items, cart) {
  throw new Error("Перенесите renderCatalog() из задания 3.2");
}

function createCartItem(cartItem) {
  const element = cartItemTemplate.content.firstElementChild.cloneNode(true);

  // TODO: заполните data-product-id и поля позиции корзины.
  // Подсказка: стоимость строки равна cartItem.price * cartItem.quantity.

  return element;
}

function renderCart(cart) {
  // TODO: получите getCartSummary(cart), создайте элементы списка,
  // переключите empty state и заполните суммы.
}

function announce(message) {
  ui.liveStatus.textContent = "";
  requestAnimationFrame(() => {
    ui.liveStatus.textContent = message;
  });
}

function commitCart(nextCart, message) {
  state = {
    ...state,
    cart: nextCart,
  };

  render();
  announce(message);
}

function render() {
  const result = selectProducts(products, state.filters);

  renderCatalogSummary(result.summary);
  renderCatalog(result.items, state.cart);
  renderCart(state.cart);
}

function handleFiltersChange() {
  state = {
    ...state,
    filters: readCatalogOptions(),
  };

  render();
}

function handleResetFilters() {
  filtersForm.reset();
  state = {
    ...state,
    filters: { ...DEFAULT_FILTERS },
  };
  render();
}

function handleCatalogClick(event) {
  // TODO: найдите кнопку add-to-cart, productId и товар.
  // Затем получите nextCart через addItem() и вызовите commitCart().
}

function handleCartClick(event) {
  // TODO: определите increase, decrease или remove.
  // Состояние quantity берите из state.cart, а не из DOM.
}

function handlePromoSubmit(event) {
  event.preventDefault();

  // TODO: FormData → Object.fromEntries() → applyPromoCode().
  // После commitCart() заполните ui.promoMessage и data-state.
}

function handleClearCart() {
  // TODO: создайте пустую cart, сбросьте promoForm и сообщение.
}

renderCategoryOptions(getAvailableCategories(products));

filtersForm.addEventListener("submit", (event) => {
  event.preventDefault();
});

// ПЕРЕНОС из 3.2: пять listeners фильтров.
// Вместо updateCatalog() используйте готовую handleFiltersChange(),
// кнопка сброса теперь называется ui.resetFilters.

// TODO: подключите четыре listener для каталога, корзины, промокода и очистки.

render();
