# Портфолио — Руслан Зайнуллин

Сайт-портфолио специалиста по ИИ-автоматизации и CRM-интеграциям: **https://ruslanzaynullin.ru/**

*Static portfolio website showcasing commercial CRM integrations, internal operator/analytics web tools, and interactive AI assistant demos.*

## Что внутри

- `index.html` — главная страница: ключевой сценарий интеграции с CRM, избранные коммерческие кейсы, интерактивные демо-проекты, стек и процесс работы.
- `cases.html` — развёрнутое описание обезличенных коммерческих проектов (задача, выполненная инженерная работа, проверенный результат и методика контроля).
- `project-dashboard.html` — интерактивный браузерный макет дашборда руководителя сети студий на демонстрационных данных (`amoCRM` + `YCLIENTS`).
- `project-knowledge.html` — демо поиска ответов по документам с проверкой источника (`Telegram Mini App`, `Python`, `Qdrant`).
- `project-consultant.html` — демо консультанта со свободным диалогом, голосом и пересчётом параметров.
- `project-questionnaire.html` — демо пошаговой анкеты на `n8n` и `Telegram Bot API`.
- `project-voice.html` — демо голосового администратора с разбором записи.
- `resume.html` и `media/ruslan-zaynullin-resume.pdf` — веб-версия резюме и синхронизированный PDF для скачивания.

## Стек сайта

Чистый HTML5, CSS3 (локальный шрифт `Onest`, адаптивная вёрстка от `320px` до `1920px`, учёт `prefers-reduced-motion` и `Save-Data`) и нативный JavaScript без внешних фронтенд-зависимостей и сборщиков.

## Локальный запуск

```bash
python -m http.server 8930
```

После запуска сайт доступен по адресу `http://127.0.0.1:8930/`.
