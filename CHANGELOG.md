# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-09

### Added

- First version of the MeshCore integration, created from the Gladys JavaScript template.
- Local connection to a MeshCore companion radio over TCP (WiFi firmware): one device with battery level and voltage, known nodes, SNR and text of the last message.
- Scene triggers `message_received`, `battery_low` and `node_discovered`, scene actions `send_message` and `refresh_radio`, and the `mesh_status` dashboard widget.
- Manifest texts and documentation in English, French, German and Spanish; new cover image.

### Removed

- The template's demo devices, weather driver, scenes and widget.

### Notes

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

[Unreleased]: https://github.com/gboulvin/gladys-meshcore/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-meshcore/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-meshcore/releases/tag/v1.1.0
