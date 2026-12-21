# Защита ПР14

Габараев Ринат Зурабович, ЭФБО-06-25. Версия 1.0.0, вариант 7. План на 9 минут.

Заранее выполните npm ci, подготовьте .env и соберите образ. Откройте проект в PowerShell. Команды для локального запуска приведены в [отчёте](../README.md).

| Время   | Действие                                                                                                          | Что показать                                                                                                         |
| ------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 0-1 мин | `git status --short`, `git log -1 --oneline`, `git tag -n`                                                        | Состояние дерева и версия. React ПР8 обращается к Express, данные находятся в PostgreSQL.                            |
| 1-2 мин | `docker compose up -d`, `docker compose ps`, `npm run smoke`                                                      | Сервисы работают, ready возвращает версию.                                                                           |
| 2-4 мин | Создать задачу, получить по id, изменить статус, выбрать завершённые                                              | При создании 201, далее 200, задача присутствует в выборке.                                                          |
| 4-5 мин | Передать категорию 999                                                                                            | 400, VALIDATION_ERROR, предыдущая запись сохранена.                                                                  |
| 5-6 мин | `docker compose restart api`, дождаться ready и повторить GET                                                     | Тот же id, completed равен true.                                                                                     |
| 6-7 мин | Сравнить X-Request-Id из заголовка с `docker compose logs --tail=20 api`                                          | Одна запись с тем же id, без строки поиска.                                                                          |
| 7-8 мин | `npm run quality`, открыть [Actions](https://github.com/Larfio123/tip-js-practices/actions/workflows/quality.yml) | 57 проверок. В Actions проверить статус конкретного коммита.                                                         |
| 8-9 мин | `node --test tests/integration/cors.test.js`                                                                      | Разрешённый источник получает заголовок. Чужой источник его не получает. Серверный клиент может обходиться без CORS. |

## Запросы для показа

```powershell
$api = 'http://127.0.0.1:5505/api/tasks'
$t = Invoke-RestMethod $api -Method Post -ContentType application/json -Body '{"title":"Demo 14","priority":"high","categoryId":2}'
$url = "$api/$($t.data.id)"
Invoke-RestMethod $url
Invoke-RestMethod $url -Method Patch -ContentType application/json -Body '{"completed":true}'
(Invoke-RestMethod "${api}?completed=true").data
curl.exe -i -X PATCH $url -H "Content-Type: application/json" --data-raw '{"categoryId":999}'
```

После перезапуска выполните `curl.exe -i $url`. Для удаления только демонстрационной записи используйте `Invoke-RestMethod $url -Method Delete`.

## Запасной сценарий

[Подтверждённый запуск CI](https://github.com/Larfio123/tip-js-practices/actions/runs/50897425513) зафиксировал 57 успешных тестов, один тест PostgreSQL, статус healthy у обоих контейнеров и две успешные проверки smoke.

При недоступности реестра используйте уже собранный образ или локальную PostgreSQL и npm start. При недоступности сети откройте результаты в [README](../README.md), затем выполните `npm test` и `node --test tests/integration/health.test.js` из установленной копии. Ожидаются 57 успешных тестов и три отдельных проверки состояния. Локальный запуск не подтверждает сборку контейнера.
