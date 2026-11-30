# Nebula UI

The shared React interface for [Nebula Desktop](https://github.com/Nubols/nebula-desktop) and Nebula Cloud. It includes chat, sessions, file review, agent settings and usage views.

## Run the preview

Install [Bun 1.3.10](https://bun.sh), then run:

```sh
bun install --frozen-lockfile
bun run dev
```

Open the address printed by Vite. The preview uses mock data, so you don't need a running Agent or provider keys. Open `/dev/components` to browse screens, primitives and theme colors.

## Documentation

- [Use the UI in your app](docs/integration.md)
- [Build and share a package](docs/packaging.md)
- [Contributing and checks](CONTRIBUTING.md)
- [Visual reference screenshots](docs/ui-baseline/README.md)

## License

[MIT](LICENSE). Fonts and other third-party assets retain their own licenses; see [third-party notices](THIRD_PARTY_NOTICES.md).
