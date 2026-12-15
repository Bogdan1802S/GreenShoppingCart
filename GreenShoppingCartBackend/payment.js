// Тестовый адаптер. При подключении провайдера использовать ID заказа для идемпотентности.
export const payment = {
  async charge(orderId, amount, fail) {
    return !fail;
  },
  async refund(orderId, amount) {
    return true;
  },
};
