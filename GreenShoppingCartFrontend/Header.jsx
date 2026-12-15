import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ShoppingCart,
  Search,
  UserRound,
  Plus,
  X,
} from "lucide-react";
import { useShop, count, money, titles } from "./shared";
import { match } from "./Catalog";

function SearchBox({ path }) {
  const { products, q, setQ, nav } = useShop();
  const [open, setOpen] = useState(false),
    [active, setActive] = useState(-1);
  const results = q.trim()
    ? products.filter((p) => match(p, q)).slice(0, 5)
    : [];
  function search(value) {
    setQ(value);
    setActive(-1);
    setOpen(true);
    if (path !== "/") nav("/");
  }
  function choose(p) {
    search(p.name);
    setOpen(false);
  }
  const visible = open && results.length > 0;
  return (
    <div
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <Search size={18} />
      <input
        aria-label="Поиск товаров"
        role="combobox"
        aria-expanded={visible}
        aria-controls="suggestions"
        aria-autocomplete="list"
        aria-activedescendant={
          visible && active >= 0 ? "suggest-" + active : undefined
        }
        placeholder="Поиск товаров…"
        maxLength={60}
        value={q}
        onFocus={() => setOpen(true)}
        onChange={(e) => search(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (e.key === "Enter") {
            if (visible && results[active]) choose(results[active]);
            else setOpen(false);
          }
          if (results.length && ["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            setOpen(true);
            setActive(
              (active + (e.key === "ArrowDown" ? 1 : -1) + results.length) %
                results.length,
            );
          }
        }}
      />
      {q && (
        <button
          className="plain"
          aria-label="Очистить поиск"
          onClick={() => search("")}
        >
          <X size={16} />
        </button>
      )}
      {visible && (
        <div
          className="suggestions"
          id="suggestions"
          role="listbox"
          aria-label="Подсказки поиска"
        >
          {results.map((p, i) => (
            <button
              key={p.id}
              role="option"
              aria-selected={i === active}
              id={"suggest-" + i}
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(p)}
            >
              {p.name}
              <b>{money(p.price)}</b>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function Header({ shop, home, path, authPage, logout }) {
  const { role, user, cart, setQ, run, init, refresh } = useShop();
  return (
    <header>
      <nav>
        <Link
          className="brand"
          to={path === "/" ? "/home" : home}
          title={path === "/" ? "Главная" : shop ? "Каталог" : titles[role]}
          onClick={() => setQ("")}
        >
          <i>
            <ShoppingCart size={21} strokeWidth={2.5} />
          </i>
          Зелёная корзина
        </Link>
        {authPage ? (
          <Link className="return" to="/">
            <ArrowLeft size={17} />
            Вернуться в каталог
          </Link>
        ) : (
          <>
            {shop ? (
              <SearchBox path={path} />
            ) : (
              <Link
                to="/orders"
                title={titles[role]}
                className={"role " + role}
              >
                {role === "operator" ? "Оператор" : "Курьер"}
              </Link>
            )}
            <div className="account">
              {role === "client" && (
                <Link
                  className={
                    "orders-link " +
                    (path.startsWith("/orders") ? "active" : "")
                  }
                  to="/orders"
                  onClick={() => run(() => refresh())}
                >
                  {titles[role]}
                </Link>
              )}
              {role === "operator" && path !== "/new" && (
                <Link className="outline add-product" to="/new">
                  <Plus size={16} />
                  Новый товар
                </Link>
              )}
              {shop && (
                <Link className="outline cart-link" to="/cart">
                  Корзина ({count(cart.items)})
                </Link>
              )}
              {role === "client" && (
                <Link
                  className="avatar"
                  title={"Личный кабинет · " + user.name}
                  aria-label="Личный кабинет"
                  to="/profile"
                  onClick={() => run(() => init())}
                >
                  <UserRound size={17} />
                </Link>
              )}
              {!shop && (
                <span className="employee">
                  <i className="avatar">
                    <UserRound size={17} />
                  </i>
                  {user.name}
                </span>
              )}
              {user ? (
                <button className="plain logout" onClick={logout}>
                  Выйти
                </button>
              ) : (
                <Link className="green" to="/login">
                  Войти
                </Link>
              )}
            </div>
          </>
        )}
      </nav>
    </header>
  );
}
