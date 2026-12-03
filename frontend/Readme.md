# Фронтенд «Шесть городов»

Готовый клиент HTML Academy адаптирован к API проекта. Исходный репозиторий — [frontend-six-cities](https://github.com/htmlacademy-nodejs-api/frontend-six-cities), коммит `893d883`. Для сборки используется Vite. Для запуска нужен актуальный Node.js LTS.

1. Запустите MongoDB и бэкенд по инструкции в [Workflow.md](../Workflow.md). Для клиента из примера установите в настройках бэкенда `CORS_ORIGIN=http://localhost:3001`.
2. В директории `frontend` скопируйте `.env.example` в `.env`. В `VITE_API_URL` укажите адрес бэкенда. Значение `PORT` задаёт порт клиента.
3. Выполните `npm ci` и `npm start`. Откройте http://localhost:3001.
4. Для проверки производственной сборки выполните `npm run build`.

Клиент обращается к следующим ресурсам.

| Действие | Запрос |
| --- | --- |
| Регистрация с необязательным аватаром | `POST /users` с multipart/form-data |
| Вход, проверка сеанса, выход | `POST`, `GET`, `DELETE /users/login` |
| Список и создание предложений | `GET`, `POST /offers` |
| Карточка, правка и удаление предложения | `GET`, `PATCH`, `DELETE /offers/{offerId}` |
| Премиальная выдача | `GET /offers/premium?city=Paris` |
| Комментарии | `GET`, `POST /offers/{offerId}/comments` |
| Просмотр и переключение избранного | `GET /offers/favorites`, `PUT`, `DELETE /offers/{offerId}/favorite` |

Клиент хранит токен сеанса в браузере и отправляет его в заголовке `Authorization`. Ответы с подробностями предложения содержат координаты. В кратких списках API координаты отсутствуют, поэтому карта ставит маркер только для предложений, чьи координаты уже получены.
