# Architecture

The static React client reads a checked-in generated JSON dataset. HashRouter keeps nested routes within a GitHub Pages subpath. The import script is build-time only. Browser localStorage holds bookmarks, selected technology IDs, saved cases, and stack configurations; no server is used. The original report text is present in the JSON so structured rows can be checked against their source. The importer also generates an XLSX with source chunks. The current implementation is intentionally limited to entities with explicit IDs and reliable boundaries.
