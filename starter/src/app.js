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
  const formData = new FormData(filtersForm);
  const values = Object.fromEntries(formData);

  return {
    query: values.query ?? "",
    category: values.category ?? "all",
    onlyInStock: formData.has("onlyInStock"),
    sort: values.sort ?? "default",
  };
}

// ПЕРЕНОС из 3.2: createProductCard() — с доработкой.
// Новый параметр cart и кнопка «В корзину» описаны в TASK.md, шаг 0.
function createProductCard(product, cart) {
  const card = productTemplate.content.firstElementChild.cloneNode(true);

  const fields = {
    icon: card.querySelector('[data-field="icon"]'),
    category: card.querySelector('[data-field="category"]'),
    brand: card.querySelector('[data-field="brand"]'),
    title: card.querySelector('[data-field="title"]'),
    tags: card.querySelector('[data-field="tags"]'),
    rating: card.querySelector('[data-field="rating"]'),
    stock: card.querySelector('[data-field="stock"]'),
    price: card.querySelector('[data-field="price"]'),
    addButton: card.querySelector('[data-action="add-to-cart"]'),
    cartLabel: card.querySelector('[data-field="cart-label"]'),
  };

  const categoryMeta = CATEGORY_META[product.category];

  card.dataset.productId = product.id;
  card.dataset.category = product.category;
  fields.icon.textContent = categoryMeta?.icon ?? "";
  fields.category.textContent = categoryMeta?.label ?? product.category;
  fields.brand.textContent = product.brand;
  fields.title.textContent = product.title;
  fields.rating.textContent = product.rating.toFixed(1);
  fields.price.textContent = formatMoney(product.price);

  if (product.stock > 0) {
    fields.stock.textContent = `В наличии: ${product.stock}`;
    fields.stock.dataset.state = "available";
  } else {
    fields.stock.textContent = "Нет в наличии";
    fields.stock.dataset.state = "empty";
  }

  fields.tags.replaceChildren(...product.tags.map(createTag));

  const cartItem = cart.items.find((item) => item.productId === product.id);

  fields.addButton.disabled = product.stock === 0;
  fields.addButton.dataset.state = cartItem ? "added" : "default";
  fields.cartLabel.textContent = cartItem
    ? `В корзине: ${cartItem.quantity}`
    : "В корзину";
  fields.addButton.setAttribute(
    "aria-label",
    cartItem
      ? `${product.title}: в корзине ${cartItem.quantity}`
      : `Добавить ${product.title} в корзину`,
  );

  return card;
}

// ПЕРЕНОС из 3.2: renderSummary() → новое имя renderCatalogSummary().
// Поля ui переименованы: catalogCount, catalogInStock, catalogRating.
function renderCatalogSummary(summary) {
  ui.catalogCount.textContent = summary.count;
  ui.catalogInStock.textContent = summary.inStockCount;
  ui.catalogRating.textContent =
    summary.averageRating === 0 ? "—" : summary.averageRating;
}

// ПЕРЕНОС из 3.2: renderCatalog() — с доработкой.
// Новый параметр cart передаётся в createProductCard(); ui.empty → ui.catalogEmpty.
function renderCatalog(items, cart) {
  if (items.length === 0) {
    ui.grid.replaceChildren();
    ui.grid.hidden = true;
    ui.catalogEmpty.hidden = false;
    return;
  }

  ui.grid.replaceChildren(
    ...items.map((product) => createProductCard(product, cart)),
  );
  ui.grid.hidden = false;
  ui.catalogEmpty.hidden = true;
}

function createCartItem(cartItem) {
  const element = cartItemTemplate.content.firstElementChild.cloneNode(true);

  // TODO: заполните data-product-id и поля позиции корзины.
  // Подсказка: стоимость строки равна cartItem.price * cartItem.quantity.
  const fields = {
    title: element.querySelector('[data-field="title"]'),
    unitPrice: element.querySelector('[data-field="unit-price"]'),
    quantity: element.querySelector('[data-field="quantity"]'),
    lineTotal: element.querySelector('[data-field="line-total"]'),
    removeLabel: element.querySelector('[data-field="remove-label"]'),
    decreaseButton: element.querySelector('[data-field="decrease-button"]'),
    increaseButton: element.querySelector('[data-field="increase-button"]'),
    removeButton: element.querySelector('[data-action="remove-item"]'),
  };

  element.dataset.productId = cartItem.productId;
  fields.title.textContent = cartItem.title;
  fields.unitPrice.textContent = formatMoney(cartItem.price);
  fields.quantity.textContent = cartItem.quantity;
  fields.lineTotal.textContent = formatMoney(cartItem.price * cartItem.quantity);
  fields.removeLabel.textContent = `Удалить ${cartItem.title}`;
  fields.decreaseButton.setAttribute(
    "aria-label",
    `Уменьшить количество ${cartItem.title}`,
  );
  fields.increaseButton.setAttribute(
    "aria-label",
    `Увеличить количество ${cartItem.title}`,
  );
  fields.removeButton.setAttribute("aria-label", `Удалить ${cartItem.title}`);

  return element;
}

function renderCart(cart) {
  // TODO: получите getCartSummary(cart), создайте элементы списка,
  // переключите empty state и заполните суммы.
  const summary = getCartSummary(cart);
  const isEmpty = cart.items.length === 0;

  ui.cartList.replaceChildren(...cart.items.map(createCartItem));
  ui.cartList.hidden = isEmpty;
  ui.cartEmpty.hidden = !isEmpty;
  ui.headerCartCount.textContent = summary.itemsCount;
  ui.cartItemsCount.textContent = summary.itemsCount;
  ui.cartSubtotal.textContent = formatMoney(summary.subtotal);
  ui.cartDiscount.textContent = formatMoney(summary.discount);
  ui.cartTotal.textContent = formatMoney(summary.total);
  ui.cartDiscountRow.hidden = summary.discount === 0;
  ui.clearCart.disabled = isEmpty;
  ui.promoCurrent.textContent = cart.promoCode
    ? `Применён промокод ${cart.promoCode}`
    : "Доступны STUDENT10 и SALE20";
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
  if (!(event.target instanceof Element)) {
    return;
  }

  const actionButton = event.target.closest('[data-action="add-to-cart"]');

  if (!actionButton) {
    return;
  }

  const productCard = actionButton.closest("[data-product-id]");

  if (!productCard) {
    return;
  }

  const productId = Number(productCard.dataset.productId);
  const product = products.find((item) => item.id === productId);

  if (!product || product.stock === 0) {
    return;
  }

  const nextCart = addItem(state.cart, product);
  commitCart(nextCart, `${product.title} добавлен в корзину`);
}

function handleCartClick(event) {
  // TODO: определите increase, decrease или remove.
  // Состояние quantity берите из state.cart, а не из DOM.
  if (!(event.target instanceof Element)) {
    return;
  }

  const actionButton = event.target.closest("[data-action]");

  if (!actionButton) {
    return;
  }

  const cartElement = actionButton.closest("[data-product-id]");

  if (!cartElement) {
    return;
  }

  const productId = Number(cartElement.dataset.productId);
  const cartItem = state.cart.items.find((item) => item.productId === productId);

  if (!cartItem) {
    return;
  }

  const action = actionButton.dataset.action;
  let nextCart = state.cart;
  let message = "";

  if (action === "increase-quantity") {
    nextCart = changeQuantity(state.cart, productId, cartItem.quantity + 1);
    message = `Количество ${cartItem.title} увеличено`;
  } else if (action === "decrease-quantity") {
    nextCart = changeQuantity(state.cart, productId, cartItem.quantity - 1);
    message =
      cartItem.quantity === 1
        ? `${cartItem.title} удалён из корзины`
        : `Количество ${cartItem.title} уменьшено`;
  } else if (action === "remove-item") {
    nextCart = removeItem(state.cart, productId);
    message = `${cartItem.title} удалён из корзины`;
  } else {
    return;
  }

  commitCart(nextCart, message);
}

function handlePromoSubmit(event) {
  event.preventDefault();

  // TODO: FormData → Object.fromEntries() → applyPromoCode().
  // После commitCart() заполните ui.promoMessage и data-state.
  const formData = new FormData(promoForm);
  const values = Object.fromEntries(formData);
  const nextCart = applyPromoCode(state.cart, values.promoCode);

  if (nextCart.promoCode) {
    commitCart(nextCart, `Промокод ${nextCart.promoCode} применён`);
    ui.promoMessage.textContent = `Промокод ${nextCart.promoCode} применён.`;
    ui.promoMessage.dataset.state = "success";
    return;
  }

  commitCart(nextCart, "Промокод не найден");
  ui.promoMessage.textContent = "Промокод не найден.";
  ui.promoMessage.dataset.state = "error";
}

function handleClearCart() {
  // TODO: создайте пустую cart, сбросьте promoForm и сообщение.
  const nextCart = {
    items: [],
    promoCode: null,
  };

  promoForm.reset();
  ui.promoMessage.textContent = "";
  delete ui.promoMessage.dataset.state;
  commitCart(nextCart, "Корзина очищена");
}

renderCategoryOptions(getAvailableCategories(products));

filtersForm.addEventListener("submit", (event) => {
  event.preventDefault();
});

// ПЕРЕНОС из 3.2: пять listeners фильтров.
// Вместо updateCatalog() используйте готовую handleFiltersChange(),
// кнопка сброса теперь называется ui.resetFilters.
ui.search.addEventListener("input", handleFiltersChange);
ui.category.addEventListener("change", handleFiltersChange);
ui.onlyInStock.addEventListener("change", handleFiltersChange);
ui.sort.addEventListener("change", handleFiltersChange);
ui.resetFilters.addEventListener("click", handleResetFilters);

// TODO: подключите четыре listener для каталога, корзины, промокода и очистки.
ui.grid.addEventListener("click", handleCatalogClick);
ui.cartList.addEventListener("click", handleCartClick);
promoForm.addEventListener("submit", handlePromoSubmit);
ui.clearCart.addEventListener("click", handleClearCart);

render();
