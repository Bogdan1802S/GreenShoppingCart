import { app } from "./api.js";
app.listen(process.env.PORT || 3000, process.env.HOST || "127.0.0.1", () =>
  console.log("Зелёная корзина готова"),
);
