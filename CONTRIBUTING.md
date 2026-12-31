# Contributing

Start with an issue describing a real developer problem and a small reproduction. Discuss protocol changes before implementation. Use a separate branch, keep the patch focused and add regression tests.

```sh
npm ci --ignore-scripts
npm test
npm run fuzz
npm audit
```

For client changes build the affected engine and, on Windows with both players built, run npm run qa:interop. Do not submit generated editor caches, engine binaries, credentials, personal information or code you cannot license. By submitting a contribution, you confirm that you have the right to provide it under this repository's MIT terms and that third-party material is identified with its license. Keep protocol backwards compatibility or explicitly version breaking changes. Review security-sensitive changes before merging.

Be constructive and respectful; no harassment, discrimination, spam or artificial engagement. Public issue workflow begins only after the owner authorizes publication.
