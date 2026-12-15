# Зелёная корзина

Учебный интернет-магазин продуктов с доставкой. Интерфейс, API и Swagger доступны через один порт. База хранится в PostgreSQL.

Клиент находится в GreenShoppingCartFrontend, сервер и миграции в GreenShoppingCartBackend. Все команды запускаются из корня GreenShoppingCart.

## Запуск в VS Code без Docker

1. В VS Code выберите **File → Open Folder…** и откройте папку `GreenShoppingCart` целиком. В корне должны быть видны `package.json`, `GreenShoppingCartFrontend` и `GreenShoppingCartBackend`.
2. Откройте **Terminal → New Terminal**. Все команды выполняйте из корня проекта.
3. Если зависимости установлены, файл `.env` настроен и PostgreSQL запущен, переходите сразу к [запуску в двух терминалах](#запуск-в-двух-терминалах).

### Подготовка при первом запуске

Понадобятся Node.js 24 с npm и PostgreSQL. Выберите вариант для своей системы.

**macOS.** Если Homebrew ещё не установлен, следуйте [инструкции Homebrew](https://brew.sh/). В терминале VS Code выполните

```zsh
brew install node@24 postgresql@16
echo 'export PATH="$(brew --prefix node@24)/bin:$(brew --prefix postgresql@16)/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
brew services start postgresql@16
pg_isready -h 127.0.0.1 -p 5432
```

Когда появится `accepting connections`, создайте пользователя и базу, если их ещё нет. Команда `createuser` попросит дважды ввести новый пароль. Затем создайте `.env` и сгенерируйте ключ JWT.

```zsh
createuser --pwprompt basket
createdb --owner=basket basket
cp -n .env.example .env
openssl rand -hex 32
```

**Windows.** Если в этой копии проекта уже есть `GreenShoppingCartBackend\.local\data` и настроенный `.env`, [запустите встроенный PostgreSQL](#1-запустите-локальный-postgresql) в PowerShell внутри VS Code. Сохраните существующие настройки с портом `55439`.

Для свежей копии установите [Node.js 24](https://nodejs.org/) и [PostgreSQL](https://www.postgresql.org/download/windows/). В pgAdmin создайте роль `basket` с правом входа и паролем, затем базу `basket` с владельцем `basket`. Перезапустите VS Code и выполните в PowerShell

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

**Настройка новой базы на обеих системах.** Откройте корневой `.env`. Вставьте пароль пользователя `basket` вместо `YOUR_PASSWORD` и сгенерированный ключ вместо `YOUR_JWT_SECRET`. Пример рассчитан на стандартный порт PostgreSQL.

```dotenv
DATABASE_URL=postgresql://basket:YOUR_PASSWORD@127.0.0.1:5432/basket
JWT_SECRET=YOUR_JWT_SECRET
```

Сохраните файл. Установите зависимости, примените миграции и загрузите демонстрационные данные. Если PowerShell блокирует `npm.ps1`, используйте `npm.cmd` вместо `npm` во всех командах.

```sh
npm ci
npm run setup
```

### Запуск в двух терминалах

В первом терминале запустите **бэкенд** и дождитесь сообщения «Зелёная корзина готова».

```sh
npm start
```

Оставьте процесс запущенным. Нажмите **+** на панели Terminal и во втором терминале запустите **фронтенд**.

```sh
npm run dev
```

Откройте адрес из строки `Local` в выводе Vite, обычно [http://localhost:5173](http://localhost:5173). Для входа клиентом используйте `maria@mail.ru` и пароль `Test1234`. Проверить бэкенд можно по [списку товаров](http://127.0.0.1:3000/api/products) и в [Swagger](http://127.0.0.1:3000/docs/).

**Остановка и повторный запуск.** Нажмите `Ctrl+C` в каждом терминале. В следующий раз убедитесь, что PostgreSQL работает, и повторите только `npm start` и `npm run dev` в разных терминалах.

## Запуск в WebStorm на Windows

Откройте **File → Open** и выберите корневую папку `D:\PetProjects\GreenShoppingCart`. В ней находится общий `package.json` для фронтенда и бэкенда. Откройте **Terminal** (`Alt + F12`) и выберите PowerShell.

Если проект уже настроен на этом компьютере, начните с шага 1. Для свежего клона без папки `GreenShoppingCartBackend\.local` сначала выполните [подготовку без Docker](#без-docker) со своим PostgreSQL или используйте [Docker Compose](#запуск-с-docker-compose). Локальная база из `.local` в Git не входит.

### 1. Запустите локальный PostgreSQL

В первой вкладке терминала выполните

```powershell
Set-Location D:\PetProjects\GreenShoppingCart
$pg = '.\GreenShoppingCartBackend\.local\node_modules\@embedded-postgres\windows-x64\native\bin\pg_ctl.exe'
$data = '.\GreenShoppingCartBackend\.local\data'
& $pg -D $data status
```

Если видите `server is running`, переходите к шагу 2. Если видите `no server running`, запустите базу в той же вкладке

```powershell
& $pg -D $data -l postgres.log -o "-p 55439 -h 127.0.0.1" start
```

Дождитесь `server started`. Для этой базы в корневом `.env` указан порт `55439`. Сохраните существующий `.env` — в `.env.example` указан другой порт.

### 2. Запустите бэкенд

В первой вкладке выполните

```powershell
npm.cmd start
```

Дождитесь сообщения «Зелёная корзина готова». Проверьте [список товаров](http://127.0.0.1:3000/api/products) или откройте [Swagger](http://127.0.0.1:3000/docs/). Оставьте процесс запущенным.

### 3. Запустите фронтенд

Нажмите **+** в окне Terminal, чтобы открыть вторую вкладку PowerShell. Выполните

```powershell
Set-Location D:\PetProjects\GreenShoppingCart
npm.cmd run dev -- --host
```

Откройте адрес из строки `Local` в терминале Vite, обычно [http://localhost:5173](http://localhost:5173). Изменения интерфейса появятся автоматически. Для проверки с телефона в доверенной сети используйте `npm.cmd run dev -- --host` и откройте на телефоне адрес из строки `Network`.

**Запуск кнопками WebStorm.** После запуска базы откройте корневой `package.json`. В разделе `scripts` нажмите ▶ слева от `start`, затем ▶ слева от `dev`. Это заменяет команды шагов 2 и 3.

### Остановка

Нажмите `Ctrl + C` в каждой вкладке терминала или **Stop** для процессов, запущенных кнопками WebStorm. Если вы запускали локальную базу на шаге 1, остановите её в первой вкладке

```powershell
& $pg -D $data stop -m fast
```

## Запуск в WebStorm на macOS без Docker

В WebStorm выберите **File → Open…** и откройте папку `GreenShoppingCart` целиком. В окне **Project** должны быть видны `package.json`, `GreenShoppingCartFrontend` и `GreenShoppingCartBackend`. При переносе проекта на Mac сохраните скрытую папку `.run` с настройками запуска. Папки `node_modules` и `GreenShoppingCartBackend/.local` с Windows не нужны.

**Если проект уже настроен**, убедитесь, что PostgreSQL запущен, и переходите к шагу 4. При первой установке откройте **View → Tool Windows → Terminal**. Все команды ниже выполняйте в zsh из корня проекта.

### 1. Установите Node.js и PostgreSQL

Если команда `brew` недоступна, установите [Homebrew](https://brew.sh/), выполните указания установщика из раздела Next steps и откройте новую вкладку терминала.

Для установки [Node.js 24](https://formulae.brew.sh/formula/node@24) и [PostgreSQL 16](https://formulae.brew.sh/formula/postgresql@16) выполните один раз

```zsh
brew install node@24 postgresql@16
echo 'export PATH="$(brew --prefix node@24)/bin:$(brew --prefix postgresql@16)/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
node -v
npm -v
psql --version
```

**Настройте Node.js в WebStorm.** Откройте **WebStorm → Settings…** (`⌘ ,`), в поиске настроек введите `JavaScript Runtime`. Выберите **Node.js** в поле **Preferred runtime**, версию **24** в **Node runtime** и **npm** в **Package manager**. Если WebStorm не нашёл Node.js, выполните в терминале

```zsh
command -v node
command -v npm
```

Укажите полученные пути в настройках. В окне выбора файла на Mac нажмите `⌘ ⇧ G`, чтобы вставить путь. Сохраните настройки кнопкой **OK**.

### 2. Создайте локальную базу

Запустите PostgreSQL и дождитесь сообщения `accepting connections` на порту 5432. Если служба ещё запускается, повторите последнюю команду.

```zsh
brew services start postgresql@16
pg_isready -h 127.0.0.1 -p 5432
```

Для новой установки PostgreSQL один раз создайте роль и базу. При запросе пароля введите его дважды. Для удобства подстановки в URL используйте длинный случайный пароль из латинских букв и цифр.

```zsh
createuser --pwprompt basket
createdb --owner=basket basket
```

Если роль и база уже созданы, пропустите эти команды и используйте существующие данные подключения.

### 3. Настройте проект

В корне проекта создайте `.env` из шаблона и сгенерируйте ключ для JWT. Команда `cp -n` сохраняет существующий файл.

```zsh
cp -n .env.example .env
openssl rand -hex 32
```

Откройте `.env` в WebStorm. Вставьте пароль роли `basket` вместо `YOUR_PASSWORD`, а результат команды `openssl` вместо `YOUR_JWT_SECRET`. Если вы перенесли проект с Windows, замените в этом файле старую строку подключения с портом 55439.

```dotenv
DATABASE_URL=postgresql://basket:YOUR_PASSWORD@127.0.0.1:5432/basket
JWT_SECRET=YOUR_JWT_SECRET
```

Установите зависимости для macOS, примените миграции, загрузите демонстрационные данные и соберите интерфейс.

```zsh
npm ci
npm run setup
npm run build
```

### 4. Запустите магазин кнопкой ▶ в WebStorm

1. В списке конфигураций на верхней панели выберите **GreenShoppingCart** и нажмите **▶ Run**. Эта конфигурация запускает **Backend** и **Frontend** вместе. PostgreSQL должен работать отдельно.
2. Откройте **View → Tool Windows → Run**. Дождитесь сообщения «Зелёная корзина готова» у Backend и строки `Local` у Frontend.
3. Перейдите по ссылке `Local`, обычно [http://localhost:5173](http://localhost:5173). Для проверки сервера откройте [список товаров](http://127.0.0.1:3000/api/products). В браузере должен появиться JSON с товарами.
4. Для входа клиентом используйте `maria@mail.ru` и пароль `Test1234`. Для завершения работы остановите оба процесса кнопкой **■ Stop** в окне **Run**.

**Если конфигураций нет в списке**, откройте **Run → Edit Configurations…**. Нажмите **+ → npm** и создайте две конфигурации по таблице. Для обеих выберите **Node runtime → Project** и **Package manager → npm**.

| Name | package.json | Command | Scripts |
|---|---|---|---|
| Backend | Корневой package.json | run | start |
| Frontend | Корневой package.json | run | dev |

Затем выберите **+ → Compound**, задайте имя `GreenShoppingCart`, добавьте **Backend** и **Frontend** кнопкой **+** внутри конфигурации и нажмите **OK**. Подробнее в документации JetBrains по [npm](https://www.jetbrains.com/help/webstorm/run-debug-configuration-npm.html) и [Compound](https://www.jetbrains.com/help/webstorm/run-debug-configuration-compound-run-configuration.html).

### Альтернативный запуск через терминал WebStorm

Используйте этот способ, если не запускали конфигурацию **GreenShoppingCart**. При повторном запуске сервера порт 3000 будет занят.

В первой вкладке терминала выполните

```zsh
npm start
```

После сообщения «Зелёная корзина готова» откройте [магазин](http://127.0.0.1:3000) или [Swagger](http://127.0.0.1:3000/docs/).

Для разработки интерфейса оставьте сервер запущенным. Нажмите **+** в Terminal и во второй вкладке выполните

```zsh
npm run dev
```

Откройте адрес из строки `Local` в выводе Vite, обычно [http://localhost:5173](http://localhost:5173).

**Повторный запуск.** При работающем PostgreSQL достаточно шага 4. Если вы остановили базу, сначала выполните `brew services start postgresql@16`.

**Остановка.** Нажмите `Control + C` в каждой вкладке с запущенным процессом. Если PostgreSQL больше не нужен другим проектам, остановите службу командой `brew services stop postgresql@16`.

## Запуск с Docker Compose

Из каталога GreenShoppingCart с установленным Docker и Compose v2 выполните

```sh
docker compose up --build
```

Дождитесь сообщения «Зелёная корзина готова». Откройте [магазин](http://127.0.0.1:3000), [Swagger UI](http://127.0.0.1:3000/docs/) или [OpenAPI JSON](http://127.0.0.1:3000/openapi.json). Если порт занят, задайте WEB_PORT в .env. Для запуска с настройками по умолчанию файл не нужен.

| Роль | Email | Пароль |
|---|---|---|
| Клиент | maria@mail.ru | Test1234 |
| Оператор | operator@example.ru | Test1234 |
| Курьер | courier@example.ru | Test1234 |

Остановка через `docker compose down` сохраняет том basket_data. При следующем запуске применяются недостающие миграции. Существующие товары и аккаунты не перезаписываются. Команда с флагом -v удаляет том вместе с данными.

## Демонстрация

Магазин открывается на каталоге. Нажмите логотип в каталоге, чтобы перейти на [главную страницу по рисунку 28 ЛР3](http://127.0.0.1:3000/home). Кнопка с камерой рядом с категориями переключает иллюстрации и фотографии. В карточке товара всегда доступна фотография.

1. Добавьте по две упаковки яблок, молока и хлеба, одну упаковку сыра. Товары стоят 721 ₽, с доставкой выйдет 820 ₽. Код SPRING10 даёт 10% скидки на товары.
2. Войдите как клиент. Выберите адрес и свободный интервал по московскому времени. Для проверки отказа выберите карту и отметьте «Имитировать отказ банка». Снимите отметку для успешной оплаты. Банковские данные не нужны.
3. Откройте отдельные профили браузера для сотрудников. Оператор назначает курьера на линии и последовательно сохраняет статусы «Собирается» и «В пути». Курьер открывает заказ и подтверждает доставку либо указывает причину проблемы. Страница отслеживания обновляется каждые 30 секунд.
4. Для возврата отмените второй оплаченный заказ до передачи в доставку. Оператор может отменить и заказ в пути с обязательной причиной. Результат виден в карточке. После доставки и отмены доступен повтор заказа.
5. Для восстановления пароля запросите код через «Забыли пароль?». В локальном режиме он выводится в `docker compose logs app` или терминал Node.js. Срок действия 15 минут. После использования старые сеансы становятся недействительны.

## Без Docker

Понадобятся Node.js 24, npm, запущенный PostgreSQL и созданная пустая база. Скопируйте .env.example в .env, задайте DATABASE_URL и JWT_SECRET. Из корня проекта выполните

```sh
npm ci
npm run setup
npm run build
npm start
```

После правок интерфейса повторите сборку. После правок сервера перезапустите npm start.

## Разработка интерфейса

При работающих PostgreSQL и `npm start` запустите во втором терминале `npm run dev`. Vite обновляет интерфейс без ручной сборки и направляет запросы /api на 127.0.0.1:3000. Для доступа с других устройств в доверенной локальной сети используйте `npm run dev -- --host`. Адрес показан в строке Network.

## Проверки

- `npm test` выполняет расчёты и интеграционные проверки API. В Compose можно вызвать `docker compose exec app npm test`.
- `npm run browser` проверяет собранный интерфейс через Playwright в установленном Chrome. Запускайте на хосте после сборки с доступной через DATABASE_URL базой. Для Edge укажите BROWSER_CHANNEL=msedge.
- Оба сценария создают и удаляют собственную временную схему. Для них нужны права CREATE в тестовой базе. Используйте отдельную учебную базу.

## Границы демонстрации

Проект предназначен для локальной защиты. Перед публикацией замените демонстрационные секреты и аккаунты, настройте HTTPS, ограничение попыток входа, почтовую отправку вместо вывода кода и платёжного провайдера. Ссылки на Яндекс Карты передают адреса при открытии и требуют интернета. Фотографии доступны локально.

См. [архитектуру и API](docs/architecture.md), [план проверки ЛР4](docs/testing.md) и [источники фотографий](docs/photos.md).
