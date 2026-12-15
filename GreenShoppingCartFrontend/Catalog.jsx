import React, { useState, useEffect } from "react";
import { Link, useSearchParams, useParams } from "react-router-dom";
import { useShop, api, money } from "./shared";
import {
  ShoppingCart,
  ArrowUpDown,
  Camera,
  Shapes,
  Truck,
  Apple,
  Milk,
  Wheat,
  Fish,
  Package,
} from "lucide-react";
import { ProductArt } from "./ProductArt";
import { LinearProgress } from "@mui/material";
import { categories } from "../rules";
export function match(p, q) {
  return p.name.toLowerCase().includes(q.trim().toLowerCase());
}
function Quantity({ p }) {
  const { items, change, busy } = useShop(),
    n = items.find((i) => i.id === p.id)?.qty;
  return !p.stock ? (
    <button disabled>Нет в наличии</button>
  ) : n ? (
    <div className="counter">
      <button disabled={busy} onClick={() => change(p.id, n - 1)}>
        −
      </button>
      {n}
      <button
        disabled={busy || n >= Math.min(20, p.stock)}
        onClick={() => change(p.id, n + 1)}
      >
        +
      </button>
    </div>
  ) : (
    <button disabled={busy} onClick={() => change(p.id, 1)}>
      <ShoppingCart size={16} />В корзину
    </button>
  );
}
export function Card({ p, preview }) {
  const { photos } = useShop();
  const body = (
    <>
      <ProductArt p={p} photos={photos} />
      <b>{p.name || "Название товара"}</b>
      <small>
        {p.weight || 0} {p.unit}
      </small>
      <strong>{money(p.price || 0)}</strong>
    </>
  );
  return (
    <article className={p.stock ? "" : "sold-out"}>
      {preview ? (
        <div>{body}</div>
      ) : (
        <Link to={"/product/" + p.id}>{body}</Link>
      )}
      {preview ? (
        <button type="button" inert={true} disabled={!p.stock}>
          {p.stock ? "В корзину" : "Нет в наличии"}
        </button>
      ) : (
        <Quantity p={p} />
      )}
    </article>
  );
}
export function Catalog() {
  const [params, setParams] = useSearchParams();
  const cat = params.get("category") || "Все";
  const { products, q, photos, togglePhotos } = useShop(),
    [sort, setSort] = useState("");
  useEffect(() => {
    if (q && params.has("category")) setParams({}, { replace: true });
  }, [q]);
  const list = products.filter(
    (p) => (cat === "Все" || cat === p.category) && match(p, q),
  );
  if (sort)
    list.sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name, "ru")
        : (a.price - b.price) * Number(sort),
    );
  return (
    <div className="layout">
      <div>
        <div className="catalog-tools">
          <h1 className="sr">Каталог</h1>
          <div className="tabs categories">
            {["Все", ...categories].map((c) => (
              <button
                key={c}
                className={cat === c ? "green" : "outline"}
                aria-pressed={cat === c}
                onClick={() => setParams(c === "Все" ? {} : { category: c })}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="tools">
            <button
              className="tool"
              aria-label={
                photos ? "Показать иллюстрации" : "Показать фотографии"
              }
              title={photos ? "Показать иллюстрации" : "Показать фотографии"}
              onClick={togglePhotos}
            >
              {photos ? <Shapes size={16} /> : <Camera size={16} />}
            </button>
            <label
              className={"tool " + (sort ? "sorted" : "")}
              title="Сортировка"
            >
              <ArrowUpDown size={16} />
              <select
                aria-label="Сортировка"
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="">По умолчанию</option>
                <option value="1">Сначала дешевле</option>
                <option value="-1">Сначала дороже</option>
                <option value="name">По названию</option>
              </select>
            </label>
          </div>
        </div>
        <div className="grid">
          {list.map((p) => (
            <Card p={p} key={p.id} />
          ))}
        </div>
        {!list.length && <section>Ничего не найдено</section>}
      </div>
      <Summary />
    </div>
  );
}
export function Detail() {
  const { id } = useParams(),
    p = useShop().products.find((x) => x.id == id);
  return p ? (
    <section className="detail">
      <img src={p.photo} alt={p.name} />
      <div className="stack">
        <Link to="/">← Каталог</Link>
        <h1>{p.name}</h1>
        {p.category} · {p.weight} {p.unit}
        <p>{p.description}</p>Остаток {p.stock} шт.
        <strong>{money(p.price)}</strong>
        <Quantity p={p} />
      </div>
    </section>
  ) : (
    <>Товар не найден</>
  );
}
export function Totals({
  items,
  sum,
  fee,
  discount,
  total,
  basket = false,
  mini = false,
}) {
  return (
    <div className="totals">
      {basket ? (
        <div className="row">
          Товары ({items.length} поз.)<span>{money(sum)}</span>
        </div>
      ) : (
        items.map((i) => (
          <div key={i.productId || i.id} className="row">
            <span>
              {i.name} × {i.qty}
            </span>
            <span>{money(i.price * i.qty)}</span>
          </div>
        ))
      )}
      {!!(basket || discount) && (
        <div className="row muted">
          Скидка
          <span>
            {discount ? "−" : ""}
            {money(discount)}
          </span>
        </div>
      )}
      {!mini && (
        <div className="row muted">
          Доставка<span>{money(fee)}</span>
        </div>
      )}
      <div className="row total">
        <b>{mini ? "Итого за товары" : "Итого"}</b>
        <strong>{money(mini ? sum - discount : total)}</strong>
      </div>
    </div>
  );
}
export function Summary({ checkout = false, basket = false, children }) {
  const { items, amount, user, nav } = useShop();
  const { sum } = amount;
  return (
    <aside>
      <div className="sidebar stack">
        <h2>
          {checkout ? "Состав заказа" : basket ? "Ваш заказ" : "Ваша корзина"}
        </h2>
        {basket && <Promo />}
        {items.length ? (
          <Totals
            items={items}
            {...amount}
            basket={basket}
            mini={!basket && !checkout}
          />
        ) : (
          <div className="empty-cart">
            <ShoppingCart size={26} />
            Корзина пуста
          </div>
        )}
        {checkout ? (
          children
        ) : (
          <>
            <div className="shipping">
              <span>
                <Truck size={19} />
                {sum < 100000
                  ? "До бесплатной доставки — " + money(100000 - sum)
                  : "Бесплатная доставка"}
              </span>
              <LinearProgress
                aria-label="До бесплатной доставки"
                variant="determinate"
                value={Math.min(100, sum / 1000)}
              />
            </div>
            <button
              className="primary"
              disabled={sum < 50000}
              onClick={() => nav(user ? "/checkout" : "/login")}
            >
              Оформить заказ
            </button>
            <small>
              {basket
                ? "Минимальная сумма заказа — 500 ₽"
                : "Доставка 99 ₽, бесплатно от 1 000 ₽"}
              {!basket && sum < 50000 ? " · Заказ от 500 ₽" : ""}
            </small>
            {children}
          </>
        )}
      </div>
    </aside>
  );
}
function Promo() {
  const { promo, discount, notify, run } = useShop(),
    [code, setCode] = useState(promo?.code || "");
  return (
    <div className="promo">
      <label htmlFor="promo">Промокод</label>
      <input
        id="promo"
        readOnly={!!promo}
        placeholder="Промокод"
        maxLength={12}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/[^a-z0-9]/gi, ""))}
      />
      <button
        className="green"
        onClick={() =>
          run(async () => {
            discount(promo ? null : await api("promo", { code }));
            notify(promo ? "Скидка снята" : "Промокод применён");
          })
        }
      >
        {promo ? "Убрать " + promo.code : "Применить"}
      </button>
    </div>
  );
}
export function Basket() {
  const { items, change, photos } = useShop();
  return (
    <div className="layout">
      <div className="stack basket">
        <h1>Корзина</h1>
        {!items.length ? (
          <section>Корзина пуста</section>
        ) : (
          items.map((p) => (
            <section className="line" key={p.id}>
              <ProductArt p={p} photos={photos} />
              <Link className="product-link" to={"/product/" + p.id}>
                <b>{p.name}</b>
                <small>
                  {p.weight} {p.unit} · {money(p.price)}
                </small>
              </Link>
              <Quantity p={p} />
              <strong>{money(p.price * p.qty)}</strong>
              <button
                className="plain"
                aria-label="Удалить"
                onClick={() => change(p.id, 0)}
              >
                ×
              </button>
            </section>
          ))
        )}
        <Link to="/">← Продолжить покупки</Link>
      </div>
      <Summary basket />
    </div>
  );
}
export function Home() {
  const { products, setQ, orders, user } = useShop();
  const current = orders.find(
    (o) => !["Доставлен", "Отменён"].includes(o.status),
  );
  const icons = [Apple, Milk, Wheat, Fish, Package];
  return (
    <>
      <div className="layout home">
        <div className="stack">
          <section className="hero">
            <h1>
              Свежие продукты —<br />к вашей двери
            </h1>
            <p>Бесплатная доставка от 1 000 ₽</p>
            <Link className="primary" to="/" onClick={() => setQ("")}>
              Перейти в каталог
            </Link>
            <div className="fruit">
              {[0, 1, 3].map((n) => (
                <ProductArt
                  key={n}
                  p={{
                    photo: "/" + n + ".jpg",
                    name: ["Яблоки", "Молоко", "", "Помидоры"][n],
                  }}
                />
              ))}
            </div>
          </section>
          <h2>Категории</h2>
          <div className="tiles">
            {categories.map((c, i) => {
              const Icon = icons[i];
              return (
                <Link
                  key={c}
                  to={"/?category=" + encodeURIComponent(c)}
                  onClick={() => setQ("")}
                >
                  <Icon />
                  {c}
                </Link>
              );
            })}
          </div>
          <h2>Популярное</h2>
          <div className="grid">
            {products
              .filter((p) => p.stock)
              .slice(0, 3)
              .map((p) => (
                <Card p={p} key={p.id} />
              ))}
          </div>
          <h2 id="steps">Как это работает</h2>
          <div className="how">
            {["Выберите товары", "Оформите заказ", "Получите доставку"].map(
              (x, i) => (
                <section key={x}>
                  <b>{i + 1}</b>
                  {x}
                </section>
              ),
            )}
          </div>
        </div>
        <Summary>
          {current && (
            <Link className="current-order" to={"/orders/" + current.id}>
              Заказ №{current.id} · {current.status} →
            </Link>
          )}
          <Link className="offer" to="/cart">
            Промокод SPRING10
            <small>Скидка 10% на товары. Введите код в корзине.</small>
          </Link>
        </Summary>
      </div>
      <footer>
        <b>Зелёная корзина</b>
        <Link to="/">Каталог</Link>
        <a href="#steps">Как заказать</a>
        <Link to="/cart">Корзина</Link>
        <Link to={user ? "/orders" : "/login"}>
          {user ? "Мои заказы" : "Войти"}
        </Link>
      </footer>
    </>
  );
}
