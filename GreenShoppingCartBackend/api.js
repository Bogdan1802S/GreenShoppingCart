import express from "express";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import swagger from "swagger-ui-express";
import { z } from "zod";
import {
  categories,
  calculate,
  stages,
  issues,
  units,
  namePattern,
  phonePattern,
} from "../rules.js";
import { payment } from "./payment.js";
export const db = new PrismaClient(),
  app = express();
const secret = process.env.JWT_SECRET;
if (!secret) throw Error("JWT_SECRET не задан");
const publicUser = {
  id: true,
  name: true,
  phone: true,
  email: true,
  role: true,
};
const profile = {
  ...publicUser,
  courier: true,
  addresses: { orderBy: { id: "desc" } },
  notifications: { orderBy: { id: "desc" }, take: 10 },
  cart: { include: { items: true } },
};
const spec = {
  openapi: "3.0.3",
  info: { title: "Зелёная корзина", version: "1" },
  components: { securitySchemes: { JWT: { type: "http", scheme: "bearer" } } },
  paths: {},
};
function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(Error(message), { status });
}
app.use(express.json({ limit: "3mb" }));
const client = "client",
  operator = "operator",
  courier = "courier",
  all = "client operator courier";
function route(method, path, roles, title, shape, fn) {
  const schema = z.object(shape);
  const url = "/api/" + path;
  spec.paths[url] ??= {};
  spec.paths[url][method] = {
    summary: title,
    description: roles || "Публичный доступ",
    security: roles ? [{ JWT: [] }] : [],
    requestBody:
      method === "get"
        ? undefined
        : {
            content: {
              "application/json": {
                schema: z.toJSONSchema(schema, { target: "openapi-3.0" }),
              },
            },
          },
    responses: {
      200: { description: "Успешно" },
      400: { description: "Ошибка данных" },
      403: { description: "Нет доступа" },
    },
  };
  app[method](url, async (req, res) => {
    let user;
    if (roles) {
      let payload;
      try {
        payload = jwt.verify(req.headers.authorization?.split(" ")[1], secret);
      } catch {
        check(false, "Войдите снова", 401);
      }
      user = await db.user.findUnique({ where: { id: payload.id } });
      check(
        user && user.version === payload.version && payload.kind === "auth",
        "Войдите снова",
        401,
      );
      check(roles.split(" ").includes(user.role), "Нет доступа", 403);
    }
    res.json(await fn(schema.parse(req.body ?? {}), user));
  });
}
const get = (path, roles, title, fn) =>
  route("get", path, roles, title, {}, fn);
const post = (...args) => route("post", ...args);
const str = z.string().trim(),
  email = str.email().max(64),
  password = z.string().min(8).max(32).regex(/\d/),
  contact = { name: str.regex(namePattern), phone: str.regex(phonePattern) },
  id = z.int().positive(),
  revision = z.int().nonnegative();
function token({ id, version }, kind = "auth") {
  return jwt.sign({ id, version, kind }, secret, {
    expiresIn: kind === "auth" ? "12h" : "15m",
  });
}
post(
  "register",
  "",
  "Регистрация",
  { ...contact, email, password, consent: z.literal(true) },
  async (b) => {
    const address = b.email.toLowerCase();
    check(
      !(await db.user.findUnique({ where: { email: address } })),
      "Email уже используется",
    );
    return {
      token: token(
        await db.user.create({
          data: {
            name: b.name,
            phone: b.phone,
            email: address,
            hash: await bcrypt.hash(b.password, 10),
            role: client,
            cart: { create: {} },
          },
        }),
      ),
    };
  },
);
post(
  "login",
  "",
  "Вход",
  { email, password: z.string().max(32) },
  async (b) => {
    const u = await db.user.findUnique({
      where: { email: b.email.toLowerCase() },
    });
    check(
      u && (await bcrypt.compare(b.password, u.hash)),
      "Неверный email или пароль",
    );
    return { token: token(u) };
  },
);
post("forgot", "", "Восстановление", { email }, async (b) => {
  const u = await db.user.findUnique({
    where: { email: b.email.toLowerCase() },
  });
  if (u) console.log("Код восстановления для " + u.email, token(u, "reset"));
  return true;
});
post("reset", "", "Новый пароль", { token: str, password }, async (b) => {
  let p;
  try {
    p = jwt.verify(b.token, secret);
  } catch {}
  check(p?.kind === "reset", "Код недействителен");
  check(
    (
      await db.user.updateMany({
        where: { id: p.id, version: p.version },
        data: {
          hash: await bcrypt.hash(b.password, 10),
          version: { increment: 1 },
        },
      })
    ).count,
    "Код использован",
  );
  return true;
});
get("me", all, "Личный кабинет", (_, u) =>
  db.user.findUnique({ where: { id: u.id }, select: profile }),
);
post(
  "profile",
  client,
  "Изменить профиль",
  { ...contact, address: str.max(100) },
  async (b, u) => {
    const userId = u.id,
      text = b.address;
    await db.user.update({
      where: { id: userId },
      data: { name: b.name, phone: b.phone },
    });
    if (text)
      await db.address.upsert({
        where: { userId_text: { userId, text } },
        create: { userId, text },
        update: {},
      });
    return true;
  },
);
get("products", "", "Каталог", () =>
  db.product.findMany({ where: { visible: true }, orderBy: { id: "asc" } }),
);
post(
  "products",
  operator,
  "Добавить товар, цена в копейках",
  {
    name: str.min(3).max(30),
    category: z.enum(categories),
    price: z.int().min(100).max(9999999),
    weight: id.max(9999),
    stock: z.int().min(0).max(9999),
    unit: z.enum(units),
    description: str.max(200),
    visible: z.boolean(),
    photo: str,
  },
  (b) => {
    check(
      /^data:image\/(jpeg;base64,\/9j\/|png;base64,iVBORw0KGgo)[\w+/=]+$/.test(
        b.photo,
      ) && Buffer.from(b.photo.split(",")[1], "base64").length <= 2097152,
      "Выберите JPG или PNG до 2 МБ",
    );
    return db.product.create({ data: { ...b, key: b.name.toLowerCase() } });
  },
);
const code = str.regex(/^[a-zA-Z0-9]{1,12}$/);
async function promo(tx, value) {
  const p = await tx.promoCode.findUnique({
    where: { code: value.toUpperCase() },
  });
  check(p, "Промокод не найден");
  return p;
}
post("promo", "", "Проверить промокод", { code }, (b) => promo(db, b.code));
const txOptions = { isolationLevel: "Serializable" };
post(
  "cart",
  client,
  "Заменить корзину",
  {
    revision,
    items: z.array(z.object({ productId: id, qty: id.max(20) })).max(99),
  },
  (b, u) =>
    db.$transaction(async (tx) => {
      const userId = u.id;
      const found = await tx.product.findMany({
        where: { id: { in: b.items.map((i) => i.productId) }, visible: true },
      });
      check(
        found.length === b.items.length &&
          found.every(
            (p) => p.stock >= b.items.find((i) => i.productId === p.id).qty,
          ),
        "Проверьте наличие и количество",
      );
      return tx.cart.update({
        where: { userId, revision: b.revision },
        data: {
          revision: { increment: 1 },
          items: { deleteMany: {}, create: b.items },
        },
        include: { items: true },
      });
    }, txOptions),
);
function slots() {
  const now = Date.now() + 10800000;
  return Array.from({ length: 84 }, (_, i) =>
    new Date(
      Math.floor(now / 86400000) * 86400000 +
        Math.floor(i / 12) * 86400000 +
        (10 + (i % 12)) * 3600000,
    )
      .toISOString()
      .slice(0, 13),
  );
}
const future = (s) => Date.parse(s + ":00:00+03:00") > Date.now();
get("slots", client, "Интервалы по Москве", async () => {
  const occupied = await db.delivery.findMany({
    where: { reservation: { in: slots() } },
    select: { reservation: true },
  });
  return slots().map((slot) => ({
    slot,
    free: future(slot) && !occupied.some((d) => d.reservation === slot),
  }));
});
post(
  "orders",
  client,
  "Оформить заказ",
  {
    revision,
    ...contact,
    address: str.min(1).max(100),
    comment: str.max(200),
    slot: str,
    code: code.optional(),
    method: z.enum(["cash", "card"]),
    fail: z.boolean().optional(),
  },
  (b, u) =>
    db.$transaction(async (tx) => {
      const userId = u.id,
        where = { userId, revision: b.revision };
      const existing = await tx.order.findUnique({
        where: { userId_revision: where },
      });
      if (existing) return existing;
      const cart = await tx.cart.findUnique({
        where: { userId },
        include: { items: { include: { product: true } } },
      });
      check(
        cart.revision === b.revision,
        "Корзина изменилась, обновите страницу",
      );
      check(
        slots().includes(b.slot) && future(b.slot),
        "Выберите будущий интервал",
      );
      const items = cart.items.map(
        ({ productId, qty, product: { name, price } }) => ({
          productId,
          qty,
          name,
          price,
        }),
      );
      const p = b.code ? await promo(tx, b.code) : null;
      const { sum, ...amounts } = calculate(items, p?.percent);
      check(sum >= 50000, "Минимальная сумма заказа 500 ₽");
      for (const i of items) {
        check(
          (
            await tx.product.updateMany({
              where: { id: i.productId, stock: { gte: i.qty }, visible: true },
              data: { stock: { decrement: i.qty } },
            })
          ).count,
          "Нет в наличии: " + i.name,
        );
      }
      const status = stages[0],
        text = b.address;
      await tx.address.upsert({
        where: { userId_text: { userId, text } },
        update: {},
        create: { userId, text },
      });
      const order = await tx.order.create({
        data: {
          ...where,
          ...amounts,
          code: p?.code,
          status,
          name: b.name,
          phone: b.phone,
          items: { create: items },
          history: { create: { status, note: "Заказ создан" } },
          delivery: {
            create: {
              address: text,
              comment: b.comment,
              slot: b.slot,
              reservation: b.slot,
            },
          },
          payment: { create: { method: b.method, state: "Ожидает оплаты" } },
        },
      });
      if (b.method === "card") {
        check(
          await payment.charge(order.id, order.total, b.fail),
          "Оплата отклонена. Повторите попытку",
        );
        await tx.payment.update({
          where: { orderId: order.id },
          data: { state: "Оплачен" },
        });
      }
      await tx.cart.update({
        where,
        data: { revision: { increment: 1 }, items: { deleteMany: {} } },
      });
      return order;
    }, txOptions),
);
get("orders", all, "Доступные заказы", (_, u) =>
  db.order.findMany({
    where:
      u.role === client
        ? { userId: u.id }
        : u.role === courier
          ? { delivery: { courierId: u.id } }
          : {},
    include: {
      items: true,
      payment: true,
      history: { orderBy: { id: "asc" } },
      delivery: {
        include: {
          courier: {
            include: { user: { select: { name: true, phone: true } } },
          },
        },
      },
    },
    orderBy: { id: "desc" },
  }),
);
get("couriers", operator, "Курьеры на линии", () =>
  db.courier.findMany({
    where: { online: true },
    include: { user: { select: publicUser } },
  }),
);
post("online", courier, "На линии", { online: z.boolean() }, (b, u) =>
  db.courier.update({ where: { id: u.id }, data: b }),
);
post(
  "action",
  all,
  "Обработка заказа",
  {
    id,
    status: z.enum(stages),
    action: z.enum(["assign", "next", "cancel", "issue"]),
    courierId: id.optional(),
    reason: str.max(200).optional(),
    issue: z.enum(issues).optional(),
  },
  (b, u) =>
    db.$transaction(async (tx) => {
      const orderId = b.id,
        where = { orderId };
      const o = await tx.order.findUnique({
        where: { id: orderId },
        include: { delivery: true, items: true, payment: true },
      });
      const op = u.role === operator,
        driver = u.role === courier;
      check(
        o &&
          (op || (driver ? o.delivery.courierId === u.id : o.userId === u.id)),
        "Нет доступа",
        403,
      );
      const step = stages.indexOf(o.status);
      check(
        step < 3 && b.status === o.status,
        "Статус изменился. Обновите список",
      );
      let status = o.status,
        note = "";
      switch (b.action) {
        case "assign": {
          check(op, "Нет доступа", 403);
          const c =
            b.courierId &&
            (await tx.courier.findFirst({
              where: { id: b.courierId, online: true },
              include: { user: true },
            }));
          check(c, "Курьер недоступен");
          await tx.delivery.update({
            where,
            data: { courierId: c.id, issue: null },
          });
          note = "Курьер назначен — " + c.user.name;
          break;
        }
        case "issue":
          check(
            driver && step === 2 && b.issue,
            "Укажите причину неудачной доставки",
          );
          note = b.issue + " " + (b.reason || "");
          await tx.delivery.update({
            where,
            data: { issue: note, courierId: null },
          });
          break;
        case "cancel":
          check(op || (!driver && step < 2), "Отмена недоступна", 403);
          check(!op || b.reason, "Укажите причину отмены");
          status = stages[4];
          note = b.reason || "Отменён клиентом";
          for (const item of o.items)
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.qty } },
            });
          await tx.delivery.update({ where, data: { reservation: null } });
          if (o.payment.state === "Оплачен")
            await payment.refund(orderId, o.total);
          await tx.payment.update({
            where,
            data: {
              state: o.payment.state === "Оплачен" ? "Возвращено" : "Отменён",
            },
          });
          break;
        case "next":
          check(op || (driver && step === 2), "Нет доступа", 403);
          check(
            step === 0 || o.delivery.courierId,
            "Сначала назначьте курьера",
          );
          status = stages[step + 1];
          if (step === 2)
            await tx.payment.update({ where, data: { state: "Оплачен" } });
      }
      await tx.order.update({
        where: { id: orderId },
        data: { status, history: { create: { status, note } } },
      });
      await tx.notification.create({
        data: {
          userId: o.userId,
          message: "№" + orderId + " · " + status + " " + note,
        },
      });
      return true;
    }, txOptions),
);
app.get("/openapi.json", (_, r) => r.json(spec));
app.use("/docs", swagger.serve, swagger.setup(spec));
app.use("/api", (_, r) => r.status(404).json({ message: "Нет такого метода" }));
app.use((e, req, res, next) => {
  const conflict = ["P2002", "P2034", "P2025"].includes(e.code);
  const validation = e instanceof z.ZodError;
  const status = conflict ? 409 : validation ? 400 : e.status || 500;
  if (status === 500) console.error(e);
  res
    .status(status)
    .json({
      message: conflict
        ? req.path === "/api/products"
          ? "Такой товар уже есть"
          : "Данные изменились или интервал занят. Обновите страницу"
        : validation
          ? "Проверьте заполнение полей"
          : status === 500
            ? "Ошибка сервера"
            : status === 413
              ? "Файл слишком большой"
              : e.message,
    });
});
app.use(express.static("GreenShoppingCartFrontend/dist"));
app.get("/{*path}", (_, res) =>
  res.sendFile("GreenShoppingCartFrontend/dist/index.html", { root: process.cwd() }),
);
