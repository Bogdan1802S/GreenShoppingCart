import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import { categories } from "../rules.js";
const db = new PrismaClient();
for (const id of ["guest", "client", "operator", "courier"])
  await db.role.upsert({ where: { id }, create: { id }, update: {} });
for (const [role, name, email] of [
  ["client", "Мария", "maria@mail.ru"],
  ["operator", "Анна", "operator@example.ru"],
  ["courier", "Иван", "courier@example.ru"],
]) {
  await db.user.upsert({
    where: { email },
    update: {},
    create: {
      role,
      name,
      email,
      phone: "+7 900 123-45-67",
      hash: await bcrypt.hash("Test1234", 10),
      cart: { create: {} },
      courier: role === "courier" ? { create: {} } : undefined,
    },
  });
}
await db.promoCode.upsert({
  where: { code: "SPRING10" },
  create: { code: "SPRING10", percent: 10 },
  update: {},
});
for (const name of categories)
  await db.category.upsert({ where: { name }, create: { name }, update: {} });
for (const [photo, name, c, rub, weight, unit, description, stock = 40] of [
  [
    0,
    "Яблоки красные",
    0,
    129,
    1,
    "кг",
    "Сочные сладкие яблоки с лёгкой кислинкой.",
  ],
  [
    1,
    "Молоко 2,5%",
    1,
    89,
    1,
    "л",
    "Пастеризованное коровье молоко. Хранить в холодильнике.",
  ],
  [
    2,
    "Хлеб пшеничный",
    2,
    55,
    400,
    "г",
    "Свежая выпечка с хрустящей корочкой.",
  ],
  [3, "Помидоры", 0, 159, 1, "кг", "Спелые томаты для салатов и соусов."],
  [
    4,
    "Сыр «Российский»",
    1,
    175,
    200,
    "г",
    "Полутвёрдый сыр из коровьего молока.",
  ],
  [10, "Куриное филе", 3, 299, 500, "г", "Охлаждённое мясо без кожи.", 0],
  [6, "Бананы", 0, 119, 1, "кг", "Спелые бананы из Эквадора."],
  [7, "Лосось", 3, 689, 300, "г", "Порционный стейк лосося.", 6],
  [8, "Рис длиннозёрный", 4, 109, 900, "г", "Рассыпчатый рис для гарниров."],
  [9, "Круассан", 2, 79, 80, "г", "Слоёный круассан со сливочным маслом."],
  [11, "Спагетти", 4, 115, 450, "г", "Из пшеницы твёрдых сортов."],
  [
    5,
    "Салат овощной",
    0,
    239,
    250,
    "г",
    "Микс свежей зелени и овощей с нутом.",
  ],
]) {
  const category = categories[c],
    key = name.toLowerCase();
  await db.product.upsert({
    where: { category_key: { category, key } },
    update: {},
    create: {
      name,
      key,
      category,
      price: rub * 100,
      weight,
      unit,
      description,
      stock,
      visible: true,
      photo: "/" + photo + ".jpg",
    },
  });
}
await db.$disconnect();
