# Документация

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

## С чего начать

1. [Установка и проверка](../README.ru.md) · `cam --version` должна вывести номер версии.
2. Команда `cam init` создаёт недостающие файлы `codex-auto-memory.json` и `.codex-auto-memory.local.json`, добавляет второй в `.gitignore`, а каталог сеансов в локальный список исключений Git. Флаг `--force` перезаписывает настройки. Проверьте фактические пути к данным командой `cam memory`.
3. `cam memory --print-startup` · Команда показывает только блок долговременной памяти. Отобранные записи видны в `Highlights` раздела `Startup memory`. При просмотре существующие индексы `MEMORY.md` пересобираются в памяти без записи на диск. При ручном редактировании тематического файла сохраните формат записей и повторите просмотр.
4. В каталоге проекта выполните `CAM_WRAPPER_INJECTION=mcp cam run`, чтобы [автоматически передать память](./native-migration.en.md) при этом запуске. Тот же префикс подходит для `cam exec`, `cam resume` и `cam exec resume`. Контекст передаётся в описании пространства имён временного инструмента только для чтения. Вызывать его не нужно. При возобновлении сеанса в истории могут остаться прежние версии.

### Предупреждение о настройках

После инициализации `cam memory` может вывести `Ignored session continuity local settings`. Программа игнорирует настройки переноса контекста из общего файла проекта. По умолчанию автоматическая загрузка и сохранение сводок отключены. Долговременная память при этом работает. Чтобы включить нужную функцию, задайте значение `true` для `sessionContinuityAutoLoad` или `sessionContinuityAutoSave` в `.codex-auto-memory.local.json`. Проверьте результат командой `cam session status`.

### История синхронизации и архивация примера

Команда `cam memory --recent` показывает историю синхронизации. Следующая команда переместит в архив все подходящие активные записи проекта. Без `--archive` она удалит их. Если среди активных записей нет совпадений, поиск может показать архивные записи.

```bash
cam forget camdemo --scope project --archive
```

## Другие способы установки

### GitHub Release tarball

Выберите [выпуск на GitHub](https://github.com/Boulea7/Codex-Auto-Memory/releases) и замените все вхождения `<version>` на номер версии без начальной буквы `v`.

```bash
curl -fLO https://github.com/Boulea7/Codex-Auto-Memory/releases/download/v<version>/codex-auto-memory-<version>.tgz
```

Установка архива и сборка из исходного кода описаны в разделе [«Другие способы установки» в README](../README.ru.md).

<details>
<summary>Как поручить установку Claude Code, OpenCode или Codex</summary>

```text
Install codex-auto-memory with npm install --global codex-auto-memory.
If unavailable, follow the GitHub Release tarball instructions in the project README.
Verify with cam --version. Check whether this repository is initialized.
Run cam init only if needed. Do not overwrite existing configuration or
change unrelated files. Report the commands you ran and the results.
```

</details>

## Техническая документация

| Задача | Язык |
| --- | --- |
| Найти код, тесты и документацию | [English](../CONTRIBUTING.md#repository-map) |
| Изучить порядок запуска и размещение файлов | [中文](./architecture.md) · [English](./architecture.en.md) |
| Сравнить возможности интеграции | [中文](./host-surfaces.md) |
| Разобраться в выборе способа интеграции | [中文](./integration-strategy.md) |
| Проверить сохранение и обновление сводок | [English](./session-continuity.md) |
| Проверить результаты Dream | [中文](./dream-reviewer-contract.md) |
| Оценить переход на встроенную память Codex | [中文](./native-migration.md) · [English](./native-migration.en.md) |
| Проверить выпуск | [English](./release-checklist.md) |

[Участие в разработке](../CONTRIBUTING.md) · [История изменений](../CHANGELOG.md) · [Сообщить о проблеме](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](../SUPPORT.md) · [SECURITY.md](../SECURITY.md) · [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) · [Apache-2.0](../LICENSE)
