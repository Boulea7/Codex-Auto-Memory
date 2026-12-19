# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory хранит правила проекта, предпочтения и принятые решения локально в указателе `MEMORY.md` и тематических файлах Markdown. Перед новым сеансом можно отредактировать файлы и проверить, какие записи получит Codex.

## Установка и проверка

Требуется Node 20+. Перед запуском `cam run` настройте Codex CLI. После установки перейдите в тестовый репозиторий Git.

```bash
npm install --global codex-auto-memory
cam --version
cam init
cam memory
```

Команда `cam --version` должна вывести номер версии. Команда `cam init` показывает пути к данным, создаёт недостающие файлы `codex-auto-memory.json` и `.codex-auto-memory.local.json` и добавляет второй в `.gitignore`. Флаг `--force` перезаписывает существующие настройки.

## Как сохранить правило проекта

```bash
cam remember "camdemo Use pnpm for tests" --scope project
cam recall search camdemo --scope project
cam memory --print-startup
```

Убедитесь, что в результатах поиска есть `camdemo`. Последняя команда показывает записи для начала сеанса. Если их можно передать Codex, запустите `cam run`. По завершении сеанса программа попытается извлечь из журнала сведения для долговременной памяти. По умолчанию для этого используется Codex. Не записывайте конфиденциальные данные.

| cam | Codex Auto Memory |
| --- | --- |
| `cam memory --recent` | Проверить пути к данным и историю синхронизации |
| `cam session status` | Проверить состояние переноса контекста между сеансами. По умолчанию его автоматическая загрузка и сохранение отключены. Долговременная память при этом работает |
| `cam forget camdemo --scope project --archive` | Переместить в архив все совпадения в проекте. Без `--archive` команда удалит их |

## Другие способы установки

### GitHub Release tarball

Выберите [выпуск на GitHub](https://github.com/Boulea7/Codex-Auto-Memory/releases) и замените все вхождения `<version>` на номер версии без начальной буквы `v`.

```bash
curl -fLO https://github.com/Boulea7/Codex-Auto-Memory/releases/download/v<version>/codex-auto-memory-<version>.tgz
npm install --global ./codex-auto-memory-<version>.tgz
```

### Сборка из исходного кода

Выполните команды в корне репозитория с помощью pnpm 10.11.0.

```bash
pnpm install
pnpm build
pnpm link --global
```

<details>
<summary>Как поручить установку Claude Code, OpenCode или Codex</summary>

```text
Install codex-auto-memory with npm install --global codex-auto-memory.
If unavailable, use the GitHub Release tarball instructions in this README.
Verify with cam --version. Check whether this repository is initialized.
Run cam init only if needed. Do not overwrite existing configuration or
change unrelated files. Report the commands you ran and the results.
```

</details>

## [Документация на русском](./docs/README.ru.md)

- [Архитектура на английском](./docs/architecture.en.md) · [Перенос контекста на английском](./docs/session-continuity.md) · [Проверка выпуска на английском](./docs/release-checklist.md)
- [Участие в разработке](./CONTRIBUTING.md) · [Сообщить о проблеме](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md)
- [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
