# Тест-кейсы пары 3

## A. Все четыре UTM
`/guide.html?utm_source=instagram&utm_medium=social&utm_campaign=backend_guide&utm_content=reel01`

Ожидание: после клика на «Перейти к заявке» все четыре параметра есть в URL `contacts.html`.

## B. Отсутствует кампания
`/guide.html?utm_source=instagram&utm_medium=social&utm_content=reel01`

Ожидание: `utm_campaign` не добавляется при переходе; в форме второй пары для отсутствующей кампании ожидается `not_set`.

## C. Без UTM
`/guide.html`

Ожидание: кнопка остаётся рабочей, но UTM-параметры не добавляются.

## D. Аналитика
При клике ожидается событие `cta_click` с `button_name=guide_to_form` и `page_section=backend_guide`. Фактическое поступление проверяется в GA4 DebugView/Realtime.
