import React, { useState, useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useShop, api } from "./shared";
import { Alert, Switch } from "@mui/material";
import { Eye, EyeOff, Check, ImagePlus, ArrowLeft } from "lucide-react";
import { categories, units, phonePattern, namePattern } from "../rules";
import { Card, Summary } from "./Catalog";
function useFields(initial) {
  const [b, setFields] = useState(initial);
  const bind = (k) => ({
    value: b[k] ?? "",
    onChange: (e) => setFields({ ...b, [k]: e.target.value }),
  });
  function input(k, label, props = {}) {
    return (
      <label>
        {label}
        <input required {...bind(k)} {...props} />
      </label>
    );
  }
  const nameInput = input("name", "Имя", {
    maxLength: 30,
    pattern: namePattern.source
      .slice(1, -1)
      .replace("а-яёa-z", "а-яёa-zА-ЯЁA-Z"),
    title: "От 2 до 30 букв",
  });
  const phoneInput = input("phone", "Телефон", {
    type: "tel",
    placeholder: "+7 900 123-45-67",
    pattern: phonePattern.source,
    title: "+7 900 123-45-67",
    onChange: (e) => {
      let d = e.target.value
        .replace(/\D/g, "")
        .replace(/^[78]/, "")
        .slice(0, 10);
      setFields({
        ...b,
        phone: d
          ? "+7 " +
            d.slice(0, 3) +
            (d.length > 3 ? " " + d.slice(3, 6) : "") +
            (d.length > 6 ? "-" + d.slice(6, 8) : "") +
            (d.length > 8 ? "-" + d.slice(8) : "")
          : "",
      });
    },
  });
  const contact = (
    <>
      {nameInput}
      {phoneInput}
    </>
  );
  return { b, setFields, input, bind, contact, nameInput, phoneInput };
}
export function Auth({ mode }) {
  const { run, init, nav, busy, notify, error, setError } = useShop(),
    { b, setFields, input, contact } = useFields({ consent: false }),
    [show, setShow] = useState(false);
  const reg = mode === "register",
    login = mode === "login",
    forgot = mode === "forgot";
  const valid =
    namePattern.test(b.name || "") &&
    phonePattern.test(b.phone) &&
    b.consent &&
    /\d/.test(b.password) &&
    b.password.length >= 8 &&
    b.password.length <= 32 &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email);
  return (
    <form
      className="auth stack"
      onInput={() => {
        if (error) setError("");
      }}
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          const r = await api(mode, b);
          if (login || reg) {
            localStorage.token = r.token;
            await init(true);
          } else {
            notify(
              forgot
                ? "Код доступен в журнале сервера в деморежиме"
                : "Пароль изменён",
            );
            nav(forgot ? "/reset" : "/login");
          }
        });
      }}
    >
      <h1>{reg || login ? "Добро пожаловать!" : "Восстановление пароля"}</h1>
      <div className="tabs">
        <Link className={login ? "green" : "outline"} to="/login">
          Вход
        </Link>
        <Link className={reg ? "green" : "outline"} to="/register">
          Регистрация
        </Link>
      </div>
      {reg && contact}
      {mode === "reset"
        ? input("token", "Код из журнала сервера")
        : input("email", "Email", {
            type: "email",
            maxLength: 64,
            placeholder: "name@domain.ru",
          })}
      {!forgot && (
        <div className={login && error ? "password has-error" : "password"}>
          {input("password", "Пароль", {
            type: show ? "text" : "password",
            maxLength: reg ? undefined : 32,
            minLength: login ? 1 : 8,
            pattern: login ? undefined : "(?=.{8,32}$).*[0-9].*",
            title: "8–32 символа, минимум одна цифра",
          })}
          <button
            type="button"
            className="plain"
            aria-label="Показать или скрыть пароль"
            onClick={() => setShow(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        </div>
      )}
      {(login || error) && (
        <div className="auth-feedback">
          <span role="alert">{error}</span>
          {login && <Link to="/forgot">Забыли пароль?</Link>}
        </div>
      )}
      {reg && (
        <>
          <small>
            Имя — 2–30 букв. Пароль — 8–32 символа, минимум одна цифра.
          </small>
          {b.password && !/^(?=.*[0-9]).{8,32}$/.test(b.password) && (
            <small className="invalid">
              Проверьте длину пароля и наличие цифры
            </small>
          )}
          <label>
            <input
              type="checkbox"
              required
              onChange={(e) => setFields({ ...b, consent: e.target.checked })}
            />{" "}
            Согласен на обработку персональных данных
          </label>
        </>
      )}
      <button disabled={busy || (reg && !valid)}>
        {reg
          ? "Создать аккаунт"
          : login
            ? "Войти"
            : forgot
              ? "Получить код"
              : "Сменить пароль"}
      </button>
      {reg ? (
        <div className="signin">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </div>
      ) : (
        <>
          <div className="divider">или</div>
          <Link className="guest" to="/">
            Продолжить как гость
          </Link>
        </>
      )}
    </form>
  );
}
export function Profile() {
  const { user, init, run, notify } = useShop(),
    { b, input, contact } = useFields({
      name: user.name,
      phone: user.phone,
      address: "",
    });
  return (
    <form
      className="auth stack"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          await api("profile", b);
          await init();
          notify("Сохранено");
        });
      }}
    >
      <h1>Личный кабинет</h1>
      {user.email}
      {contact}
      {user.addresses.map((a) => (
        <div key={a.id}>{a.text}</div>
      ))}
      {input("address", "Добавить адрес", { required: false, maxLength: 100 })}
      <button>Сохранить</button>
      <h2>Уведомления</h2>
      {user.notifications.map((n) => (
        <div key={n.id}>{n.message}</div>
      ))}
    </form>
  );
}
export const hours = (s) => s.slice(-2) + ":00–" + (+s.slice(-2) + 1) + ":00";
export const date = (s) => s.slice(0, 10).split("-").reverse().join(".");
export function Checkout() {
  const { user, cart, orders, run, amount, promo, discount, init, nav, busy } =
    useShop();
  const { b, bind, input, nameInput, phoneInput, setFields } = useFields({
    name: user.name,
    phone: user.phone,
    address: orders[0]?.delivery.address || user.addresses[0]?.text || "",
    comment: "",
    method: "cash",
    slot: "",
    fail: false,
  });
  const [slots, setSlots] = useState([]),
    [day, setDay] = useState("");
  useEffect(() => {
    api("slots")
      .then((s) => {
        setSlots(s);
        setDay(s.find((x) => x.free)?.slot.slice(0, 10) || "");
      })
      .catch(() => setSlots(null));
  }, []);
  const reason = !slots
    ? "Ошибка загрузки интервалов"
    : amount.sum < 50000
      ? "Минимальная сумма 500 ₽"
      : !namePattern.test(b.name) || !phonePattern.test(b.phone)
        ? "Проверьте имя и телефон"
        : !b.address.trim()
          ? "Укажите адрес доставки"
          : !b.slot
            ? "Выберите свободный интервал доставки"
            : "";
  return (
    <div className="layout">
      <div className="stack">
        <h1>Оформление заказа</h1>
        <form
          id="checkout"
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              const o = await api("orders", {
                ...b,
                revision: cart.revision,
                code: promo?.code,
              });
              discount(null);
              await init();
              nav("/success/" + o.id, { replace: true });
            });
          }}
        >
          <div className="fields contacts">
            {input("address", "Адрес доставки", {
              list: "addresses",
              maxLength: 100,
              placeholder: "Город, улица, дом, квартира",
            })}
            {nameInput}
          </div>
          <datalist id="addresses">
            {user.addresses.map((a) => (
              <option key={a.id}>{a.text}</option>
            ))}
          </datalist>
          <div className="fields slot-selectors">
            {phoneInput}
            <label>
              Дата
              <select
                value={day}
                onChange={(e) => {
                  setDay(e.target.value);
                  setFields({ ...b, slot: "" });
                }}
              >
                {[...new Set(slots?.map((x) => x.slot.slice(0, 10)))].map(
                  (d) => (
                    <option key={d} value={d}>
                      {slots[0]?.slot.startsWith(d)
                        ? "Сегодня, " + date(d).slice(0, 5)
                        : date(d)}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label>
              Время (МСК)
              <select {...bind("slot")}>
                <option value="">Выберите</option>
                {slots
                  ?.filter((x) => x.slot.startsWith(day))
                  .map((x) => (
                    <option key={x.slot} disabled={!x.free} value={x.slot}>
                      {hours(x.slot)}
                      {!x.free ? " · недоступно" : ""}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          <fieldset>
            <legend>Способ оплаты</legend>
            <div className="payments">
              {["card", "cash"].map((m) => (
                <label key={m}>
                  <input
                    type="radio"
                    name="payment"
                    checked={b.method === m}
                    onChange={() => setFields({ ...b, method: m, fail: false })}
                  />{" "}
                  {m === "cash" ? "Наличными курьеру" : "Картой онлайн (тест)"}
                </label>
              ))}
            </div>
          </fieldset>
          {b.method === "card" && (
            <label>
              <input
                type="checkbox"
                checked={b.fail}
                onChange={(e) => setFields({ ...b, fail: e.target.checked })}
              />{" "}
              Имитировать отказ банка
            </label>
          )}
          <label className="counted">
            Комментарий курьеру
            <textarea {...bind("comment")} maxLength={200} />
            <small>{b.comment.length} / 200</small>
          </label>
          <Link to="/cart">← Изменить корзину</Link>
          <small>
            Доставка с 10:00 до 22:00 по московскому времени. Интервал — один
            час.
          </small>
        </form>
      </div>
      <Summary checkout>
        <button
          form="checkout"
          className="primary"
          aria-describedby="reason"
          disabled={busy || !!reason}
        >
          Подтвердить заказ
        </button>
        <div id="reason" aria-live="polite">
          {reason && <Alert severity="info">{reason}</Alert>}
        </div>
        <small>
          {b.method === "cash"
            ? "Заказ создаётся сразу. Оплатите его наличными при получении."
            : "Тестовая оплата картой. Деньги не списываются."}
        </small>
      </Summary>
    </div>
  );
}
export function Success() {
  const { id } = useParams(),
    { orders } = useShop();
  if (!orders.some((o) => o.id == id)) return <Navigate to="/orders" />;
  return (
    <section className="auth stack">
      <Check />
      <h1>Заказ №{id} принят</h1>
      <Link className="green" to={"/orders/" + id}>
        Отследить заказ
      </Link>
      <Link to="/orders">Мои заказы</Link>
    </section>
  );
}
export function NewProduct() {
  const { run, notify, init, busy } = useShop(),
    initial = {
      name: "",
      category: "",
      unit: "г",
      description: "",
      visible: true,
      photo: "",
      weight: "",
      stock: "",
      price: "",
    };
  const { b, bind, input, setFields } = useFields(initial);
  const [filename, setFilename] = useState("");
  function file(f) {
    if (!f) return;
    if (!["image/jpeg", "image/png"].includes(f.type) || f.size > 2097152)
      return notify("Выберите JPG или PNG до 2 МБ");
    setFilename(f.name);
    const reader = new FileReader();
    reader.onload = () => setFields((v) => ({ ...v, photo: reader.result }));
    reader.readAsDataURL(f);
  }
  const p = {
    ...b,
    price: Math.round(b.price * 100),
    weight: +b.weight,
    stock: +b.stock,
  };
  const valid =
    b.name.trim().length >= 3 &&
    b.category &&
    b.photo &&
    b.stock !== "" &&
    p.stock >= 0 &&
    p.stock <= 9999 &&
    p.weight >= 1 &&
    p.weight <= 9999 &&
    p.price >= 100 &&
    p.price <= 9999999;
  return (
    <div className="layout">
      <div className="stack">
        <Link to="/orders">
          <ArrowLeft size={16} />
          Все заказы
        </Link>
        <h1>Новый товар</h1>
        <form
          id="new-product"
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await api("products", p);
              notify(
                "Товар «" +
                  p.name +
                  "» " +
                  (p.visible ? "добавлен в каталог" : "сохранён"),
              );
              setFields(initial);
              await init();
            });
          }}
        >
          <div className="fields product-name">
            <div className="counted">
              {input("name", "Название (3–30 символов)", {
                minLength: 3,
                maxLength: 30,
              })}
              <small>{b.name.length} / 30</small>
            </div>
            <label>
              Категория
              <select {...bind("category")} required>
                <option value="">Выберите категорию</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="fields numbers">
            {input("price", "Цена, ₽", {
              type: "number",
              min: 1,
              max: 99999.99,
              step: 0.01,
            })}
            <div className="weight">
              {input("weight", "Вес или объём", {
                type: "number",
                min: 1,
                max: 9999,
              })}
              <select aria-label="Единица" {...bind("unit")}>
                {units.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            {input("stock", "Остаток", { type: "number", min: 0, max: 9999 })}
          </div>
          <div>
            <span className="caption">Фото товара *</span>
            <label
              className="drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                file(e.dataTransfer.files[0]);
              }}
            >
              {b.photo ? <img alt="" src={b.photo} /> : <ImagePlus />}
              <span>
                <b>
                  {b.photo ? filename : "Перетащите фото или выберите файл"}
                </b>
                <small>JPG или PNG, до 2 МБ {b.photo && "· заменить"}</small>
              </span>
              <input
                className="sr"
                type="file"
                accept="image/jpeg,image/png"
                onChange={(e) => {
                  file(e.target.files[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <label className="counted">
            Описание (необязательно)
            <textarea maxLength={200} {...bind("description")} />
            <small>{b.description.length} / 200</small>
          </label>
          <label className="publish">
            <Switch
              checked={b.visible}
              onChange={(e) => setFields({ ...b, visible: e.target.checked })}
            />
            <span>
              <b>Показывать в каталоге</b>
              <small>Если выключено, покупатели не увидят товар</small>
            </span>
          </label>
        </form>
        <div className="pair">
          <button
            className="primary"
            form="new-product"
            disabled={busy || !valid}
          >
            Добавить товар
          </button>
          <Link className="outline" to="/orders">
            Отмена
          </Link>
        </div>
      </div>
      <aside>
        <div className="sidebar stack preview">
          <h2>Так товар увидят клиенты</h2>
          <Card p={p} preview />
          <small>Предпросмотр обновляется по мере ввода</small>
        </div>
      </aside>
    </div>
  );
}
