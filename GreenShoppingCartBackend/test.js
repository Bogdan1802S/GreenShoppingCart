import { execFileSync } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.js";
import { calculate, stages } from "../rules.js";
import { readFileSync } from "node:fs";
test("Границы доставки и пример из ЛР4", () => {
  assert.equal(calculate([{ price: 99999, qty: 1 }]).fee, 9900);
  assert.equal(calculate([{ price: 100000, qty: 1 }]).fee, 0);
  assert.equal(
    calculate(
      [12900, 8900, 5500, 17500].map((price, i) => ({
        price,
        qty: i === 3 ? 1 : 2,
      })),
    ).total,
    82000,
  );
});
test("API и PostgreSQL", async (t) => {
  const { server, db, cleanup } = await fixture();
  t.after(cleanup);
  const request =
    (token) =>
    async (path, data, status = 200) => {
      const r = await fetch(
        "http://127.0.0.1:" + server.address().port + "/api/" + path,
        {
          method: data ? "POST" : "GET",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        },
      );
      const body = await r.json();
      assert.equal(r.status, status, path + " " + body.message);
      return body;
    };
  const anon = request(),
    password = "Test1234",
    contact = { phone: "+7 900 123-45-67", name: "Олег" };
  await anon("orders", undefined, 401);
  await anon("login", { email: "maria@mail.ru", password: "Wrong999" }, 400);
  const reg = {
    ...contact,
    email: "test@example.ru",
    password,
    consent: true,
    role: "operator",
  };
  const client = request((await anon("register", reg)).token);
  await anon("register", reg, 400);
  assert.equal((await client("me")).role, "client");
  await client("couriers", undefined, 403);
  const login = async (email) =>
    request((await anon("login", { email, password })).token);
  const op = await login("operator@example.ru"),
    driver = await login("courier@example.ru"),
    other = await login("maria@mail.ru");
  const products = await anon("products"),
    a = products[0];
  const product = {
    ...a,
    name: "Яблоки тест",
    stock: 0,
    photo:
      "data:image/jpeg;base64," +
      readFileSync("GreenShoppingCartFrontend/public/0.jpg", "base64"),
  };
  await client("products", product, 403);
  await op("products", product);
  await op("products", { ...product, name: product.name.toUpperCase() }, 409);
  await op("products", { ...product, name: "Скрытый", visible: false });
  assert.equal((await anon("products")).length, products.length + 1);
  await client("promo", { code: "BAD" }, 400);
  const slot = (await client("slots")).find((s) => s.free).slot;
  const cart = (revision, qty, status) =>
    client("cart", { revision, items: [{ productId: a.id, qty }] }, status);
  await cart(0, 21, 400);
  await cart(0, 1);
  const order = {
    ...contact,
    revision: 1,
    address: "Дом 1",
    comment: "",
    method: "card",
    slot,
    code: "SPRING10",
  };
  await client("orders", order, 400);
  await cart(1, 5);
  order.revision = 2;
  await client("orders", { ...order, fail: true }, 400);
  assert.equal((await anon("products"))[0].stock, a.stock);
  const first = await client("orders", order);
  assert.equal(first.total, 67950);
  assert.equal((await client("orders", order)).id, first.id);
  assert.equal(
    (await client("slots")).find((s) => s.slot === slot).free,
    false,
  );
  const action = (who, id, step, action, extra = {}, status = 200) =>
    who("action", { id, status: stages[step], action, ...extra }, status);
  await action(other, first.id, 0, "cancel", {}, 403);
  await action(client, first.id, 0, "next", {}, 403);
  await action(op, first.id, 0, "cancel", {}, 400);
  await action(client, first.id, 0, "cancel");
  assert.equal((await client("orders"))[0].payment.state, "Возвращено");
  assert.equal((await anon("products"))[0].stock, a.stock);
  await cart(3, 5);
  const { id } = await client("orders", {
    ...order,
    revision: 4,
    method: "cash",
  });
  await action(op, id, 0, "next");
  await action(op, id, 1, "next", {}, 400);
  const courierId = (await driver("me")).id;
  await driver("online", { online: false });
  await action(op, id, 1, "assign", { courierId }, 400);
  await driver("online", { online: true });
  await action(op, id, 1, "assign", { courierId });
  assert.equal((await driver("orders"))[0].id, id);
  await action(op, id, 1, "next");
  await action(client, id, 2, "cancel", {}, 403);
  await action(driver, id, 2, "issue", { issue: "Отказ" });
  assert.equal((await driver("orders")).length, 0);
  await action(op, id, 2, "assign", { courierId });
  await action(driver, id, 2, "next");
  await action(op, id, 3, "cancel", { reason: "отказ" }, 400);
  await db.$disconnect();
  const delivered = (await client("orders"))[0];
  assert.equal(delivered.status, "Доставлен");
  assert.equal(delivered.history.length, 7);
  assert.equal(delivered.payment.state, "Оплачен");

  // Two customers can see the final unit before either starts checkout.
  const last = await op("products", {
    ...product,
    name: "Последний товар",
    price: 50000,
    stock: 1,
  });
  const buy = [{ productId: last.id, qty: 1 }];
  await client("cart", { revision: 5, items: buy });
  await other("cart", { revision: 0, items: buy });
  const slots = (await client("slots")).filter((s) => s.free);
  const race = await Promise.allSettled([
    client("orders", { ...order, revision: 6, slot: slots[0].slot }),
    other("orders", { ...order, revision: 1, slot: slots[1].slot }),
  ]);
  assert.equal(race.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal((await anon("products")).find((p) => p.id === last.id).stock, 0);
  // Restart the HTTP service with the same database in a new Node process.
  await new Promise((resolve) => server.close(resolve));
  await db.$disconnect();
  execFileSync(process.execPath, [
    "--input-type=module",
    "-e",
    `
import {app,db} from './GreenShoppingCartBackend/api.js'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const server=app.listen(0,'127.0.0.1')
await once(server,'listening')
const products=await (await fetch('http://127.0.0.1:'+server.address().port+'/api/products')).json()
assert.equal(products.find(p=>p.id===${last.id}).stock,0)
assert.equal((await db.order.findUnique({where:{id:${id}}})).status,'Доставлен')
server.close()
await db.$disconnect()
`,
  ]);
});
