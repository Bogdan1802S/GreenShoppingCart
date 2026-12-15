import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useShop, api, money, titles } from "./shared";
import { Alert, Switch, Dialog } from "@mui/material";
import {
  Truck,
  Clock,
  Phone,
  MapPin,
  UserRound,
  Wallet,
  Check,
  ShoppingBasket,
  PackageCheck,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { stages, issues } from "../rules";
import { date, hours } from "./Forms";
import { Totals } from "./Catalog";
import {
  RoutePanel,
  DeliveryDetails,
  DeliveryListItem,
  today,
} from "./Deliveries";

function orderDate(o) {
  return new Date(o.created).toLocaleDateString("ru-RU", {
    timeZone: "Europe/Moscow",
  });
}
function Badge({ o }) {
  return (
    <span className={"badge s" + stages.indexOf(o.status)}>{o.status}</span>
  );
}
function useAction(o) {
  const { run, init, notify } = useShop();
  return (action, extra = {}) =>
    run(async () => {
      await api("action", { action, id: o.id, status: o.status, ...extra });
      await init();
      notify(
        action === "next"
          ? "Статус изменён"
          : action === "issue"
            ? "Заказ передан оператору"
            : "Заказ обновлён",
      );
    });
}
function Assign({ o, instant }) {
  const { drivers } = useShop(),
    act = useAction(o),
    [id, setId] = useState("");
  const selected = o.delivery.courier;
  const select = (
    <select
      aria-label="Курьер"
      value={instant ? o.delivery.courierId || "" : id}
      onChange={(e) =>
        instant
          ? act("assign", { courierId: +e.target.value })
          : setId(e.target.value)
      }
    >
      <option value="" disabled>
        {selected?.user.name ||
          (drivers.length
            ? instant
              ? "не назначен"
              : "Выберите курьера"
            : "Нет курьеров на линии")}
      </option>
      {instant && selected && !drivers.some((c) => c.id === selected.id) && (
        <option disabled value={selected.id}>
          {selected.user.name}
        </option>
      )}
      {drivers.map((c) => (
        <option key={c.id} value={c.id}>
          {c.user.name}
        </option>
      ))}
    </select>
  );
  return instant ? (
    select
  ) : (
    <div className="pair">
      <label>Курьер{select}</label>
      <button disabled={!id} onClick={() => act("assign", { courierId: +id })}>
        Назначить
      </button>
    </div>
  );
}
function OperatorTable({ rows }) {
  return (
    <section className="order-table">
      <table>
        <thead>
          <tr>
            {[
              "№",
              "Клиент",
              "Адрес",
              "Сумма",
              "Статус",
              "Курьер",
              "Действие",
            ].map((v) => (
              <th key={v}>{v}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.id}>
              <td>
                <b>{o.id}</b>
              </td>
              <td>{o.name}</td>
              <td>
                {o.delivery.address}
                {o.delivery.issue && (
                  <Alert severity="warning">{o.delivery.issue}</Alert>
                )}
              </td>
              <td>
                <strong>{money(o.total)}</strong>
              </td>
              <td>
                <Badge o={o} />
              </td>
              <td>
                {stages.indexOf(o.status) < 3 ? (
                  <Assign o={o} instant />
                ) : (
                  o.delivery.courier?.user.name || "—"
                )}
              </td>
              <td>
                <Link className="outline" to={"/orders/" + o.id}>
                  Открыть
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
function CustomerCard({ o }) {
  return (
    <section className="stack customer-card">
      <div className="row">
        <h3>
          Заказ №{o.id} от {orderDate(o)}
        </h3>
        <Badge o={o} />
      </div>
      <div className="muted">
        {o.items.map((i) => i.name + " × " + i.qty).join(", ")}
      </div>
      <div className="row card-bottom">
        <span>
          Сумма: <strong>{money(o.total)}</strong>
        </span>
        {o.status !== stages[2] && <Actions o={o} />}
        <Link className="outline" to={"/orders/" + o.id}>
          Подробнее
        </Link>
      </div>
    </section>
  );
}
export function Orders() {
  const { role, user, orders, run, init } = useShop();
  const [filter, setFilter] = useState("Все"),
    [q, setQ] = useState(""),
    [page, setPage] = useState(0);
  const op = role === "operator",
    driver = role === "courier";
  const list = orders.filter((o) => {
    const active = stages.indexOf(o.status) < 3;
    return (
      (!driver || active) &&
      (filter === "Все" ||
        filter === o.status ||
        filter === (active ? "Активные" : "Завершённые")) &&
      [o.id, o.name, o.phone, o.delivery.address]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase())
    );
  });
  if (driver)
    list.sort((a, b) => a.delivery.slot.localeCompare(b.delivery.slot));
  const perPage = op ? 20 : 10,
    pages = Math.ceil(list.length / perPage),
    index = Math.max(0, Math.min(page, pages - 1));
  const rows = list.slice(index * perPage, (index + 1) * perPage);
  const content = (
    <div className="stack orders">
      <div className="row order-tools">
        <h1>
          {titles[role]}
          {driver &&
            " (" +
              list.filter((o) => o.delivery.slot.startsWith(today())).length +
              ")"}
        </h1>
        {driver ? (
          <label className="online">
            На линии
            <Switch
              checked={user.courier.online}
              onChange={(e) => {
                const online = e.target.checked;
                run(async () => {
                  await api("online", { online });
                  await init();
                });
              }}
            />
          </label>
        ) : op ? (
          <>
            <select
              aria-label="Фильтр по статусу"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="Все">Все статусы</option>
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <div className="search">
              <Search size={18} />
              <input
                aria-label="Поиск по номеру, клиенту, телефону или адресу"
                placeholder="Номер или телефон"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          </>
        ) : (
          <div className="tabs">
            {["Все", "Активные", "Завершённые"].map((s) => (
              <button
                key={s}
                onClick={() => {
                  setFilter(s);
                  setPage(0);
                }}
                className={s === filter ? "green" : "outline"}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
      {!list.length ? (
        <section>
          {q
            ? "Ничего не найдено"
            : driver
              ? "Нет назначенных доставок"
              : "Заказов нет"}
        </section>
      ) : op ? (
        <OperatorTable rows={rows} />
      ) : (
        rows.map((o) =>
          driver ? (
            <DeliveryListItem o={o} key={o.id}>
              <Badge o={o} />
            </DeliveryListItem>
          ) : (
            <CustomerCard key={o.id} o={o} />
          ),
        )
      )}
      {((op && list.length > 0) || pages > 1) && (
        <div className="row pagination">
          <small>
            Показано {rows.length} из {list.length} · {perPage} на страницу
            {op ? " · новые сверху" : ""}
          </small>
          <div className="tabs">
            <button
              className="outline"
              disabled={!index}
              aria-label="Предыдущая страница"
              onClick={() => setPage(index - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            {Array.from(
              { length: pages },
              (_, i) =>
                Math.abs(i - index) < 3 && (
                  <button
                    key={i}
                    className={index === i ? "green" : "outline"}
                    onClick={() => setPage(i)}
                  >
                    {i + 1}
                  </button>
                ),
            )}
            <button
              className="outline"
              disabled={index >= pages - 1}
              aria-label="Следующая страница"
              onClick={() => setPage(index + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
  return driver ? (
    <div className="layout">
      {content}
      <RoutePanel orders={list} />
    </div>
  ) : (
    content
  );
}
function Actions({ o }) {
  const [target, setTarget] = useState("");
  const { role, merge, save, cart, nav, run, busy } = useShop(),
    act = useAction(o),
    [modal, setModal] = useState(""),
    [reason, setReason] = useState(""),
    [issue, setIssue] = useState(issues[0]);
  const step = stages.indexOf(o.status),
    op = role === "operator",
    driver = role === "courier";
  if (step >= 3)
    return role === "client" ? (
      <button
        className="green"
        onClick={() =>
          run(async () => {
            await save(merge(cart.items, o.items));
            nav("/cart");
          })
        }
      >
        Повторить заказ
      </button>
    ) : null;
  return (
    <div
      className={
        op ? "management stack" : driver ? "pair delivery-actions" : "tabs"
      }
    >
      {op && (
        <>
          <h3>Управление заказом</h3>
          <div className="pair">
            <label>
              Статус
              <select
                aria-label="Статус"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              >
                <option value="">{o.status}</option>
                <option>{stages[step + 1]}</option>
              </select>
            </label>
            <button
              className="green"
              disabled={
                busy ||
                target !== stages[step + 1] ||
                (step > 0 && !o.delivery.courierId)
              }
              onClick={() => setModal("next")}
            >
              Сохранить статус
            </button>
          </div>
          <Assign o={o} />
          {step > 0 && !o.delivery.courierId && (
            <small>Для смены статуса назначьте курьера</small>
          )}
        </>
      )}
      {driver ? (
        step === 2 ? (
          <>
            <button
              className="primary"
              disabled={busy}
              onClick={() => setModal("next")}
            >
              <Check size={18} />
              Доставлено
            </button>
            <button className="danger" onClick={() => setModal("issue")}>
              Не удалось вручить
            </button>
          </>
        ) : (
          <small>
            Подтверждение станет доступно, когда заказ будет в пути.
          </small>
        )
      ) : (
        <div className="tabs">
          <button
            className="danger"
            disabled={!op && step === 2}
            onClick={() => setModal("cancel")}
          >
            Отменить заказ
          </button>
          {op ? (
            <small>Нужно указать причину отмены</small>
          ) : (
            step === 2 && <small>Недоступно, заказ уже в пути</small>
          )}
        </div>
      )}
      <Dialog open={!!modal} onClose={() => setModal("")}>
        <section className="stack">
          <h2>
            {modal === "cancel"
              ? "Отменить заказ?"
              : modal === "issue"
                ? "Вернуть оператору?"
                : "Подтвердить статус «" + stages[step + 1] + "»?"}
          </h2>
          {modal === "issue" && (
            <select value={issue} onChange={(e) => setIssue(e.target.value)}>
              {issues.map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          )}
          {(modal === "issue" || (op && modal === "cancel")) && (
            <textarea
              placeholder={op ? "Причина отмены (обязательно)" : "Комментарий"}
              value={reason}
              maxLength={200}
              onChange={(e) => setReason(e.target.value)}
            />
          )}
          <button
            disabled={busy || (modal === "cancel" && op && !reason.trim())}
            onClick={() => {
              act(modal, { reason, issue });
              setModal("");
            }}
          >
            Подтвердить
          </button>
          <button className="outline" onClick={() => setModal("")}>
            Назад
          </button>
        </section>
      </Dialog>
    </div>
  );
}

function Progress({ o }) {
  const step = stages.indexOf(o.status);
  if (step === 4) return null;
  const icons = [Check, ShoppingBasket, Truck, PackageCheck];
  return (
    <section className="tracking">
      <div className="steps">
        {stages.slice(0, 4).map((s, i) => {
          const Icon = i < step ? Check : icons[i];
          return (
            <div
              key={s}
              aria-current={i === step ? "step" : undefined}
              className={
                i === step && step !== 3 ? "current" : i <= step ? "done" : ""
              }
            >
              <i>{i <= step && <Icon size={16} />}</i>
              {s}
            </div>
          );
        })}
      </div>
      {step === 2 && (
        <small>
          {o.delivery.issue
            ? "Оператор уточняет доставку"
            : "Курьер в пути, ожидаемое время — " + hours(o.delivery.slot)}
        </small>
      )}
    </section>
  );
}
function OrderInfo({ o, op }) {
  const d = o.delivery,
    c = d.courier?.user;
  return (
    <>
      <section className="stack info">
        <h3>{op ? "Клиент и доставка" : "Доставка"}</h3>
        <div className={op ? "stack" : "facts"}>
          <div className="stack">
            {op && (
              <div>
                <UserRound />
                {o.name}, <a href={"tel:" + o.phone}>{o.phone}</a>
              </div>
            )}
            <div>
              <MapPin />
              {d.address}
            </div>
            <div>
              <Clock />
              {d.slot.startsWith(today()) ? "Сегодня" : date(d.slot)},{" "}
              {hours(d.slot)}
            </div>
          </div>
          <div className="stack">
            <div>
              <Wallet />
              {o.payment.method === "cash"
                ? "Наличными курьеру"
                : "Картой онлайн"}
            </div>
            <b>
              {o.payment.state} · {money(o.total)}
            </b>
          </div>
        </div>
        {!op && (
          <small>
            {o.name} · {o.phone}
          </small>
        )}
        {d.comment && <div>Комментарий — {d.comment}</div>}
        {d.issue && <Alert severity="warning">{d.issue}</Alert>}
        {op && c && (
          <a href={"tel:" + c.phone}>
            Курьер {c.name} · {c.phone}
          </a>
        )}
      </section>
      {!op && (
        <section className="stack">
          <h3>Курьер</h3>
          {c ? (
            <div className="row driver-contact">
              <i className="avatar">
                <UserRound />
              </i>
              <span>
                <b>{c.name}</b>
                <small>{c.phone}</small>
              </span>
              <a className="green" href={"tel:" + c.phone}>
                <Phone size={15} />
                Позвонить
              </a>
            </div>
          ) : (
            <span className="muted">Курьер ещё не назначен</span>
          )}
        </section>
      )}
    </>
  );
}
export function Order() {
  const { orders, role } = useShop(),
    { id } = useParams(),
    o = orders.find((x) => x.id == id);
  if (!o) return <Link to="/orders">Заказ недоступен. К списку заказов</Link>;
  const op = role === "operator",
    driver = role === "courier";
  return (
    <div className="layout">
      <div className="stack">
        <Link to="/orders">← {titles[role]}</Link>
        <div className="row">
          <h1>
            {driver
              ? "Доставка №" + id
              : "Заказ №" + id + " от " + orderDate(o)}
          </h1>
          <Badge o={o} />
        </div>
        {driver ? (
          <DeliveryDetails o={o} />
        ) : (
          <>
            {!op && <Progress o={o} />}
            <OrderInfo o={o} op={op} />
          </>
        )}
        <Actions key={o.id + o.status} o={o} />
        <section className="stack history">
          <h3>История заказа</h3>
          {o.history.map((h) => (
            <div key={h.id}>
              {new Date(h.at).toLocaleString("ru-RU", {
                timeZone: "Europe/Moscow",
                dateStyle: "short",
                timeStyle: "short",
              })}{" "}
              · {h.status} {h.note}
            </div>
          ))}
        </section>
      </div>
      {driver ? (
        <RoutePanel orders={[o]} detail />
      ) : (
        <aside>
          <div className="sidebar stack">
            <h2>Состав заказа</h2>
            <Totals {...o} />
          </div>
        </aside>
      )}
    </div>
  );
}
