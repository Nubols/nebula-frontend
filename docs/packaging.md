# Build and share a package

The package stays local; no npm account or registry publication is required.

## Build

```sh
bun run build
```

This creates ESM, TypeScript declarations, styles and assets in `dist/`. These generated files are not committed.

To check that another app can consume the compiled package:

```sh
bun scripts/test-consumer.ts
```

Run it after building. It packs the UI and checks JavaScript and TypeScript consumers, including every code entry point. The temporary app and its dependencies are removed on success or failure. It does not start a server.

## Update a consumer

From this repository, pass the paths of the apps you want to update:

```sh
bun run package:local /path/to/consumer-app
```

For a coordinated release candidate, select its version explicitly:

```sh
bun run package:local --version 0.2.0 /path/to/nebula-cloud /path/to/nubols-desktop
```

Package versions omit the `v` used in Git tags. An existing archive version is
never overwritten. Without `--version`, the command selects the next patch.

The command changes files in this repository and each selected consumer. It:

1. Selects the requested version (or increments the patch version) and builds it.
2. Writes a versioned archive to `artifacts/`.
3. Copies that archive into each consumer's `vendor/` directory and records its SHA-256 checksum.
4. Updates dependency pins and lockfiles. Desktop's release manifest is updated when present.

Consumers must have a `package.json`; Cloud uses `apps/web/package.json`. To update several hosts, pass all their paths in one invocation so they receive identical bytes.

Commit the source and version changes here. Commit the archive, checksum and dependency changes in each consumer. Never overwrite an archive version already shared with a consumer.

Validate affected consumers before using the new package. The command installs dependencies, but it does not test those apps or restart their services.

## Verify a consumer's archive

```sh
bun scripts/verify-package.ts /path/to/consumer-app
```

For a consumer whose manifest is nested, supply its relative path as the second argument. The check verifies the archive checksum, exported files and separation from host-specific dependencies.
