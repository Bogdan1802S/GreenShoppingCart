import { createContext, useContext } from "react";
import axios from "axios";
export const C = createContext(),
  useShop = () => useContext(C);
export const money = (n) => (n / 100).toLocaleString("ru-RU") + " ₽";
export const api = async (path, data) =>
  (
    await axios({
      url: "/api/" + path,
      data,
      method: data ? "POST" : "GET",
      headers: { Authorization: "Bearer " + localStorage.token },
    })
  ).data;
export const guest = () => JSON.parse(localStorage.guest || "[]");
export const count = (list) => list.reduce((a, b) => a + b.qty, 0);
export const titles = {
  client: "Мои заказы",
  operator: "Все заказы",
  courier: "Мои доставки",
};
