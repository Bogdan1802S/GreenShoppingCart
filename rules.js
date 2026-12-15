export const categories = [
  "Овощи и фрукты",
  "Молочное",
  "Хлеб",
  "Мясо и рыба",
  "Бакалея",
];
export const stages = [
  "Принят",
  "Собирается",
  "В пути",
  "Доставлен",
  "Отменён",
];
export const issues = [
  "Клиента нет на месте",
  "Не отвечает",
  "Неверный адрес",
  "Отказ",
];
export function calculate(items, percent = 0) {
  const sum = items.reduce((a, p) => a + p.price * p.qty, 0);
  const fee = sum && sum < 100000 ? 9900 : 0;
  const discount = Math.round((sum * percent) / 100);
  return { sum, fee, discount, total: sum + fee - discount };
}
export const units = ["г", "кг", "мл", "л", "шт"];
export const phonePattern = /^\+7 \d{3} \d{3}-\d{2}-\d{2}$/;
export const namePattern = /^[а-яёa-z]{2,30}$/i;
