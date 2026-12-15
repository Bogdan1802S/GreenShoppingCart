import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  Snackbar,
  LinearProgress,
  Alert,
  ThemeProvider,
  createTheme,
} from "@mui/material";
import { Header } from "./Header";
import "@fontsource/roboto/cyrillic-400.css";
import "@fontsource/roboto/cyrillic-700.css";
import "@fontsource/roboto/latin-400.css";
import "@fontsource/roboto/latin-700.css";
import "./style.css";
import { calculate } from "../rules.js";
import { C, api, guest } from "./shared";
import { Home, Catalog, Detail, Basket } from "./Catalog";
import { Auth, Profile, Checkout, Success, NewProduct } from "./Forms";
import { Orders, Order } from "./Orders";
const theme = createTheme({ palette: { primary: { main: "#2E7D32" } } });
function App() {
  const nav = useNavigate(),
    path = useLocation().pathname;
  const [user, setUser] = useState(null),
    [products, setProducts] = useState([]),
    [cart, setCart] = useState({ items: guest() }),
    [busy, setBusy] = useState(false),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [toast, setToast] = useState(null),
    [promo, setPromo] = useState(JSON.parse(sessionStorage.promo || "null")),
    [orders, setOrders] = useState([]),
    [drivers, setDrivers] = useState([]),
    [q, setQ] = useState("");
  useEffect(() => {
    if (!user || user.role !== "client") return;
    const previous = JSON.parse(sessionStorage.seen || "{}");
    const recent = orders
      .flatMap((o) => o.history.map((h) => ({ ...h, order: o.id })))
      .sort((a, b) => b.id - a.id)[0];
    if (!recent) return;
    if (previous[user.id] && previous[user.id] < recent.id)
      setToast({
        message:
          "Заказ №" + recent.order + " · " + recent.status + " " + recent.note,
      });
    previous[user.id] = recent.id;
    sessionStorage.seen = JSON.stringify(previous);
  }, [orders, user]);
  const role = user?.role,
    shop = !role || role === "client",
    home = shop ? "/" : "/orders";
  const notify = (message, undo) => setToast({ message, undo });
  function logout() {
    delete localStorage.token;
    setUser(null);
    setCart({ items: guest() });
    setOrders([]);
    setDrivers([]);
    discount(null);
    setToast(null);
    nav("/login", { replace: true });
  }
  function discount(p) {
    setPromo(p);
    sessionStorage.promo = JSON.stringify(p);
  }
  async function run(fn) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      if (e.response?.status === 401) logout();
      setError(
        e.response?.data?.message || e.message || "Нет связи с сервером",
      );
    } finally {
      setBusy(false);
      setReady(true);
    }
  }
  async function refresh(u = user) {
    if (!u) return;
    const list = await api("orders");
    if (localStorage.token) {
      setOrders(list);
      if (u.role === "operator") setDrivers(await api("couriers"));
    }
  }
  async function init(login = false) {
    const list = await api("products");
    setProducts(list);
    if (localStorage.token) {
      const u = await api("me");
      let c = u.cart;
      if (u.role === "client" && guest().length) {
        const items = merge(c.items, guest(), list);
        c = await api("cart", { revision: c.revision, items });
        delete localStorage.guest;
      }
      setUser(u);
      setCart(c);
      await refresh(u);
      if (login) nav(u.role === "client" ? "/" : "/orders", { replace: true });
    }
  }
  useEffect(() => {
    run(() => init());
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
    setError("");
  }, [path]);
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(
      () => refresh().catch(() => setError("Не удалось обновить заказы")),
      30000,
    );
    return () => clearInterval(timer);
  }, [user]);
  function merge(base, extra, list = products) {
    const result = base.map((i) => ({ ...i }));
    for (const { productId, qty } of extra) {
      const p = list.find((p) => p.id === productId),
        old = result.find((i) => i.productId === productId);
      const n = Math.min(20, p?.stock || 0, qty + (old?.qty || 0));
      if (n < qty + (old?.qty || 0) || (!old && result.length >= 99))
        notify("Часть товаров недоступна. Проверьте корзину");
      if (old) old.qty = n;
      else if (n && result.length < 99) result.push({ productId, qty: n });
    }
    return result.filter((i) => i.qty);
  }
  async function save(items) {
    if (items.length > 99) throw Error("До 99 позиций");
    if (user) setCart(await api("cart", { items, revision: cart.revision }));
    else {
      localStorage.guest = JSON.stringify(items);
      setCart({ items });
    }
  }
  function change(productId, qty) {
    run(async () => {
      const items = cart.items.filter((i) => i.productId !== productId);
      if (qty) items.push({ productId, qty });
      await save(items);
      if (!qty)
        notify(
          "Из корзины удалён товар «" +
            products.find((p) => p.id === productId).name +
            "»",
          cart.items.find((i) => i.productId === productId),
        );
        else if (!cart.items.some((i) => i.productId === productId))
          notify("Добавлено");
    });
  }
  const items = products.flatMap((p) =>
    cart.items
      .filter((i) => i.productId === p.id)
      .map((i) => ({ ...p, qty: i.qty })),
  );
  const amount = calculate(items, promo?.percent);
  const authPage = ["/login", "/register", "/forgot", "/reset"].includes(path);
  const [photos, setPhotos] = useState(localStorage.photos === "true");
  const ctx = {
    photos,
    togglePhotos: () => {
      localStorage.photos = String(!photos);
      setPhotos(!photos);
    },
    error,
    setError,
    products,
    user,
    role,
    orders,
    drivers,
    cart,
    items,
    amount,
    promo,
    discount,
    change,
    save,
    merge,
    run,
    busy,
    notify,
    nav,
    init,
    refresh,
    q,
    setQ,
  };
  const guard = (ok, page) =>
    ok ? page : <Navigate replace to={user ? home : "/login"} />;
  return (
    <C.Provider value={ctx}>
      <Header {...{ shop, home, path, authPage, logout }} />
      {busy && <LinearProgress className="loading" />}
      <main>
        {error && (!authPage || !ready) && (
          <Alert severity="error" onClose={() => setError("")}>
            {error}{" "}
            <button className="plain" onClick={() => location.reload()}>
              Обновить
            </button>
          </Alert>
        )}
        {ready && (
          <Routes>
            <Route path="/home" element={guard(shop, <Home />)} />
            <Route path="/" element={guard(shop, <Catalog />)} />
            <Route path="/product/:id" element={guard(shop, <Detail />)} />
            <Route path="/cart" element={guard(shop, <Basket />)} />
            {["login", "register", "forgot", "reset"].map((mode) => (
              <Route
                key={mode}
                path={"/" + mode}
                element={guard(!user, <Auth key={mode} mode={mode} />)}
              />
            ))}
            <Route
              path="/checkout"
              element={guard(role === "client", <Checkout />)}
            />
            <Route
              path="/profile"
              element={guard(role === "client", <Profile />)}
            />
            <Route
              path="/new"
              element={guard(role === "operator", <NewProduct />)}
            />
            <Route path="/orders" element={guard(user, <Orders />)} />
            <Route path="/orders/:id" element={guard(user, <Order />)} />
            <Route
              path="/success/:id"
              element={guard(role === "client", <Success />)}
            />
            <Route path="*" element={<Navigate to={home} />} />
          </Routes>
        )}
      </main>
      <Snackbar
        key={toast?.message}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        open={!!toast}
        autoHideDuration={toast?.undo ? 8000 : 5000}
        onClose={(_, reason) => reason !== "clickaway" && setToast(null)}
        message={toast?.message}
        ContentProps={{
          sx: {
            backgroundColor: toast?.message?.includes("добавлен в каталог")
              ? "#1B5E20"
              : undefined,
          },
        }}
        action={
          toast?.undo && (
            <button
              className="undo"
              onClick={() =>
                run(async () => {
                  await save(merge(cart.items, [toast.undo]));
                  setToast(null);
                })
              }
            >
              Вернуть
            </button>
          )
        }
      />
    </C.Provider>
  );
}
createRoot(document.getElementById("root")).render(
  <ThemeProvider theme={theme}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </ThemeProvider>,
);
