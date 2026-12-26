# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory переносит правила проекта, предпочтения и решения в новые сеансы Codex. Записи хранятся локально в тематических файлах Markdown. Перед запуском можно просмотреть блок долговременной памяти.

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

Убедитесь, что `camdemo` есть и в результатах поиска, и в предварительном просмотре. Настройте Codex CLI и запустите сеанс командой `cam run`. По умолчанию при выходе программа вызывает Codex для извлечения записей из журнала сеанса. Не записывайте конфиденциальные данные. Проверьте настройки переноса контекста командой `cam session status`.

[Документация на русском](./docs/README.ru.md) · [Навигация по коду](./CONTRIBUTING.md#repository-map) · [История изменений](./CHANGELOG.md)

<details>
<summary>Другие способы установки</summary>

Скачайте архив [GitHub Release tarball](https://github.com/Boulea7/Codex-Auto-Memory/releases). Замените `<version>` на номер версии.

`npm install --global ./codex-auto-memory-<version>.tgz`

**Сборка из исходного кода** (pnpm 10.11.0) · `pnpm install && pnpm build && pnpm link --global`

</details>

[Участие в разработке](./CONTRIBUTING.md) · [Сообщить о проблеме](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md) · [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
