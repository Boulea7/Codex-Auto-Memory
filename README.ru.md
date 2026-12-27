# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory хранит правила проекта, предпочтения и решения в локальных тематических файлах Markdown. Записи можно искать и просматривать между сеансами.

## Установка и проверка

Для проверки используйте Node 20+ и временный репозиторий Git.

```bash
npm install --global codex-auto-memory
cam --version
cam init
cam remember "camdemo Always run pnpm test before submitting changes in this project." --scope project
cam recall search camdemo --scope project
cam memory --print-startup
```

Проверьте, что `camdemo` есть в результатах поиска и в предварительном просмотре. Команда `cam session status` показывает настройки переноса контекста.

По умолчанию `cam run` требует, чтобы Codex принимал `base_instructions`. Если CLI отклоняет этот параметр, но поддерживает прямую загрузку описаний инструментов MCP, в доверенном проекте попробуйте [`CAM_WRAPPER_INJECTION=mcp cam run`](./docs/native-migration.en.md). Начальный контекст передаётся модели и может сохраниться в истории. По умолчанию для извлечения записей данные сеанса также передаются Codex. Не включайте в них секреты.

[Документация на русском](./docs/README.ru.md) · [Навигация по коду](./CONTRIBUTING.md#repository-map) · [История изменений](./CHANGELOG.md)

<details>
<summary>Другие способы установки</summary>

Скачайте архив [GitHub Release tarball](https://github.com/Boulea7/Codex-Auto-Memory/releases). Замените `<version>` на номер версии.

`npm install --global ./codex-auto-memory-<version>.tgz`

**Сборка из исходного кода** (pnpm 10.11.0)

```bash
git clone https://github.com/Boulea7/Codex-Auto-Memory.git
cd Codex-Auto-Memory
pnpm install && pnpm build && pnpm link --global
```

</details>

[Участие в разработке](./CONTRIBUTING.md) · [Сообщить о проблеме](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md) · [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
