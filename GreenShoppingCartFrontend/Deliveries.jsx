import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Clock, MapPin, UserRound, Phone, Wallet } from "lucide-react";
import { date, hours } from "./Forms";
import { count, money } from "./shared";
import { Totals } from "./Catalog";

export const today = () =>
  new Date(Date.now() + 10800000).toISOString().slice(0, 10);
const call = (o) => "tel:" + o.phone.replace(/[^+0-9]/g, "");
const payment = (o) =>
  o.payment.state === "Ожидает оплаты"
    ? "Наличными " + money(o.total)
    : o.payment.state === "Оплачен" && o.payment.method === "card"
      ? "Оплачено онлайн"
      : o.payment.state;
const route = (orders) =>
  "https://yandex.ru/maps/?rtt=auto&rtext=~" +
  orders.map((o) => encodeURIComponent(o.delivery.address)).join("~");
function windowText(slot) {
  return (
    (slot.startsWith(today()) ? "Сегодня" : date(slot)) + ", " + hours(slot)
  );
}

export function DeliveryListItem({ o, children }) {
  const { slot, address } = o.delivery;
  return (
    <section className="delivery-card stack">
      <div className="row">
        <h3>Заказ №{o.id}</h3>
        {children}
      </div>
      <div className="info stack">
        <div>
          <Clock />
          <b>{slot.startsWith(today()) ? hours(slot) : windowText(slot)}</b>
        </div>
        <div>
          <MapPin />
          <a
            href={route([o])}
            title="Построить маршрут до адреса"
            target="_blank"
            rel="noreferrer"
          >
            {address}
          </a>
        </div>
        <div>
          <UserRound />
          {o.name}
          <a href={call(o)}>{o.phone}</a>
        </div>
      </div>
      <div className="row">
        <b
          className={"payment " + (o.payment.state === "Оплачен" ? "paid" : "")}
        >
          {payment(o)}
        </b>
        <Link className="green" to={"/orders/" + o.id}>
          Открыть
        </Link>
      </div>
    </section>
  );
}

export function DeliveryDetails({ o }) {
  const { slot, address, comment } = o.delivery;
  return (
    <>
      <section className="delivery-detail">
        <div>
          <MapPin />
          <span>
            <small>Адрес</small>
            <b>{address}</b>
          </span>
        </div>
        <div>
          <Clock />
          <span>
            <small>Окно доставки</small>
            <b>{windowText(slot)}</b>
          </span>
        </div>
        <div>
          <UserRound />
          <span>
            <small>Клиент</small>
            <b>{o.name}</b>
          </span>
          <a className="outline" href={call(o)}>
            <Phone size={15} />
            {o.phone}
          </a>
        </div>
        <div>
          <span>
            <small>Комментарий клиента</small>
            {comment || "Без комментария"}
          </span>
        </div>
        <div>
          <Wallet />
          <span>
            <small>
              {o.payment.state === "Ожидает оплаты"
                ? "Получить от клиента"
                : "Оплата"}
            </small>
            <b>{payment(o)}</b>
          </span>
        </div>
      </section>
      <details>
        <summary>
          Состав заказа · {o.items.length} поз., {count(o.items)} шт.
        </summary>
        <small>{o.items.map((i) => i.name).join(", ")}</small>
        <Totals {...o} />
      </details>
    </>
  );
}

function Diagram({ items, detail }) {
  // Keep the mockup's three-stop layout. Longer routes use up to four rows.
  const points =
    items.length > 3
      ? Array.from({ length: items.length + 1 }, (_, i) => {
          const row = Math.floor(i / 4);
          const column = row % 2 === 0 ? i % 4 : 3 - (i % 4);
          return [38 + 78 * column, 182 - 48 * row - 9 * (column % 2)];
        })
      : [
          [44, 176],
          [124, 118],
          [185, 138],
          [254, 50],
        ].slice(0, items.length + 1);
  if (detail) points[1] = [235, 46];
  return (
    <svg
      className="diagram"
      viewBox="0 0 310 218"
      role="img"
      aria-label="Схема последовательности остановок"
    >
      <path
        fill="none"
        stroke="#2e7d32"
        strokeWidth="3"
        strokeDasharray="8 6"
        d={
          detail
            ? "M44 176 L115 125 L190 101 L235 46"
            : "M" + points.map((p) => p.join(" ")).join(" L")
        }
      />
      {points.map(([x, y], i) =>
        detail && i === 1 ? (
          <g key={i}>
            <MapPin
              x={x - 14}
              y={y - 26}
              size={28}
              color="#f57c00"
              fill="#f57c00"
            />
            <circle cx={x} cy={y - 15} r={4} fill="white" />
          </g>
        ) : (
          <g key={i}>
            <circle
              cx={x}
              cy={y}
              r={13}
              fill={i ? "#f57c00" : "#1b5e20"}
              stroke="white"
              strokeWidth="3"
            />
            {!detail && (
              <text
                x={x}
                y={y + 5}
                fontWeight="bold"
                textAnchor="middle"
                fill={i ? "#301900" : "white"}
              >
                {i}
              </text>
            )}
          </g>
        ),
      )}
    </svg>
  );
}
export function RoutePanel({ orders, detail = false }) {
  const days = [...new Set(orders.map((o) => o.delivery.slot.slice(0, 10)))];
  const [selected, setSelected] = useState("");
  const day = days.includes(selected) ? selected : days[0];
  const items = orders.filter((o) => o.delivery.slot.startsWith(day));
  return (
    <aside>
      <div className="sidebar stack">
        <h2>
          {detail
            ? "Точка доставки"
            : day === today()
              ? "Маршрут на сегодня"
              : "Маршрут доставки"}
        </h2>
        {!items.length ? (
          <p>После назначения здесь появятся адреса доставок.</p>
        ) : (
          <>
            {days.length > 1 && (
              <select
                aria-label="День маршрута"
                value={day}
                onChange={(e) => setSelected(e.target.value)}
              >
                {days.map((d) => (
                  <option key={d} value={d}>
                    {date(d)}
                  </option>
                ))}
              </select>
            )}
            <Diagram items={items} detail={detail} />
            <small>
              {detail ? "Схема пути" : "Схема остановок"} · точный маршрут в
              Яндекс Картах
            </small>
            {!detail && (
              <ol start="0" className="stops">
                <li>Склад «Зелёной корзины»</li>
                {items.map((o) => (
                  <li key={o.id}>
                    <Link to={"/orders/" + o.id}>
                      {o.delivery.address} — {hours(o.delivery.slot)}
                    </Link>
                  </li>
                ))}
              </ol>
            )}
            <a
              className="primary"
              href={route(items)}
              target="_blank"
              rel="noreferrer"
            >
              Построить маршрут
            </a>
            {detail && <small>Статус «Доставлен» увидит клиент</small>}
          </>
        )}
      </div>
    </aside>
  );
}
