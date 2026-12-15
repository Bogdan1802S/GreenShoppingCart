import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fixture } from "./fixture.js";
const { server, cleanup } = await fixture();
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.setDefaultTimeout(5000);
  const go = (p) => page.goto("http://127.0.0.1:" + server.address().port + p);
  const text = (t) => page.getByText(t, { exact: true }).first();
  const click = (t) => text(t).click();
  const fill = (t, v) => page.getByLabel(t, { exact: true }).fill(v);
  const submit = () => page.locator("form button:not([type])").click();
  async function widths() {
    for (const width of [320, 360, 768, 900, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: width === 1920 ? 1080 : 820 });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
        page.url(),
      );
    }
  }
  await go("/");
  await page.waitForSelector("article");
  await widths();
  assert.equal((await page.locator("main").boundingBox()).width, 1440);
  assert.equal((await page.locator(".layout > div").boundingBox()).width, 888);
  assert.equal((await page.locator("aside").boundingBox()).width, 552);
  await click("Зелёная корзина");
  await text("Перейти в каталог").waitFor();
  await widths();
  await click("Перейти в каталог");
  await page.getByLabel("Показать фотографии").click();
  await page.waitForSelector("article img");
  await page.getByLabel("Показать иллюстрации").click();
  await page.locator("article a").first().click();
  await page.waitForSelector(".detail img");
  await widths();
  await click("← Каталог");
  await click("Молочное");
  await click("Все");
  await page.getByPlaceholder("Поиск товаров…").fill("молоко");
  await page.getByRole("option", {name:/Молоко/}).click();
  await page.waitForSelector("article:only-child");
  await page.getByPlaceholder("Поиск товаров…").fill("");
  assert.ok(await text("Нет в наличии").isDisabled());
  await click("В корзину");
  await click("−");
  await text("Корзина (0)").waitFor();
  await click("Вернуть");
  await text("Корзина (1)").waitFor();
  await click("Войти");
  await fill("Email", "maria@mail.ru");
  await fill("Пароль", "Wrong999");
  await page.getByLabel("Показать или скрыть пароль").click();
  assert.equal(
    await page.getByLabel("Пароль", { exact: true }).getAttribute("type"),
    "text",
  );
  await submit();
  await page.getByText(/Неверный email/).waitFor();
  await click("Забыли пароль?");
  await click("Регистрация");
  await fill("Имя", "Мария");
  await fill("Телефон", "+7 928 123-45-67");
  await fill("Email", "new@example.ru");
  await fill("Пароль", "Test1234");
  assert.ok(await text("Создать аккаунт").isDisabled());
  await page.getByRole("checkbox").check();
  await submit();
  await page.waitForSelector("article");
  await click("Корзина (1)");
  await click("−");
  await text("Корзина (0)").waitFor();
  await click("Вернуть");
  await text("Корзина (1)").waitFor();
  await click("+");
  await text("Корзина (2)").waitFor();
  await click("×");
  await click("Вернуть");
  await text("Корзина (2)").waitFor();
  for (const n of [3, 4, 5]) {
    await click("+");
    await text("Корзина (" + n + ")").waitFor();
  }
  await page.getByPlaceholder("Промокод").fill("SPRING10");
  await click("Применить");
  await text("679,5 ₽").waitFor();
  await widths();
  await click("Оформить заказ");
  await widths();
  await text("Укажите адрес доставки").waitFor();
  assert.ok(await text("Подтвердить заказ").isDisabled());
  await fill("Адрес доставки", "Москва, Тверская, 1");
  await page
    .locator("select")
    .last()
    .locator("option:enabled")
    .nth(1)
    .waitFor({ state: "attached" });
  await page
    .locator("select")
    .last()
    .selectOption(
      await page
        .locator("select")
        .last()
        .locator("option:enabled")
        .nth(1)
        .getAttribute("value"),
    );
  await click("Подтвердить заказ");
  await click("Отследить заказ");
  await widths();
  await page.locator(".steps [aria-current=step]").waitFor();
  await page.locator("nav").getByText("Мои заказы").click();
  await click("Активные");
  await text("Подробнее").waitFor();
  await widths();
  await click("Выйти");
  await fill("Email", "operator@example.ru");
  await fill("Пароль", "Test1234");
  await submit();
  await click("Новый товар");
  await fill("Название (3–30 символов)", "Тестовый сыр");
  await page.locator("select").first().selectOption("Молочное");
  await fill("Цена, ₽", "100");
  await fill("Вес или объём", "200");
  await fill("Остаток", "7");
  await page.locator("input[type=file]").setInputFiles("GreenShoppingCartFrontend/public/4.jpg");
  await widths();
  await click("Добавить товар");
  await page.getByText(/добавлен в каталог/).waitFor();
  await click("Все заказы");
  await page.getByLabel("Фильтр по статусу").selectOption("Доставлен");
  await text("Заказов нет").waitFor();
  await page.getByLabel("Фильтр по статусу").selectOption("Все");
  await widths();
  await click("Открыть");
  await page
    .getByLabel("Курьер", { exact: true })
    .selectOption({ label: "Иван" });
  await click("Назначить");
  await page.getByText(/Курьер назначен/).waitFor();
  for (const status of ["Собирается", "В пути"]) {
    await page.getByLabel("Статус", { exact: true }).selectOption(status);
    await click("Сохранить статус");
    await click("Подтвердить");
    await page.locator(".badge").getByText(status).waitFor();
  }
  await click("Выйти");
  await fill("Email", "courier@example.ru");
  await fill("Пароль", "Test1234");
  await submit();
  await page.waitForSelector(".diagram");
  await widths();
  await click("Открыть");
  await page.locator("summary").click();
  await page.locator("details .totals").waitFor();
  await page.getByText(/Наличными 679,5/).waitFor();
  await widths();
  await click("Доставлено");
  await click("Подтвердить");
  await page.locator(".badge").getByText("Доставлен").waitFor();
  assert.deepEqual(errors, []);
  console.log("Браузерные проверки пройдены");
} catch (e) {
  console.error(
    await browser?.contexts()[0]?.pages()[0]?.locator("body").innerText(),
  );
  throw e;
} finally {
  await browser?.close();
  await cleanup();
}
