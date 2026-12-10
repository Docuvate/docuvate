# API extensions

Commercial or private features plug into the API as extra Nest modules. The core never
imports them, so one codebase serves every edition.

| Variable                     | Meaning                                                        |
| ---------------------------- | -------------------------------------------------------------- |
| `DOCUVATE_EXTENSION_PATH`    | Absolute path to a CommonJS entry file or package directory    |
| `DOCUVATE_EXTENSION_MODULES` | Optional comma-separated export names; default is every export |

```js
// index.js of the extension build
module.exports = { TeamsModule, QuotaModule };
```

Startup fails on a missing path, an unknown module name or an entry without exports.

Place the extension inside the API directory of the image (for example
`/app/apps/api/extensions/<name>`) so it resolves the same `@nestjs/*` packages as the
core. Extensions run with full API privileges: load only code you trust.

Not covered yet: extension database migrations and web UI extension points.
