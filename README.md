# Product Feed Exporter

Small Node.js utility that fetches a product feed (JSON or RSS/Atom XML) and converts product items into an Excel file. The project includes:

- A CLI (`index.js`) to run the conversion from a terminal.
- A tiny web UI and server (`server.js` + `public/index.html`) where you can paste a feed URL and download the resulting Excel file.
- Flexible parsing that supports common feed shapes and Google Merchant namespaced fields (g:id, g:price, g:image_link, etc.).

Features
- Supports JSON and XML (RSS/Atom) feeds.
- Exports columns: ID, Title, Description, Price, Currency, Brand, Categories, Stock, Link, Image.
- CLI and web client available.

Requirements
- Node.js 16+ (recommended)

Installation

```bash
cd /path/to/scrap_proudects
npm install
```

CLI usage

```bash
# show help
node index.js --help

# export a feed to an Excel file
node index.js --url "https://.../meta" --out products.xlsx
```

Web UI (simple client)

1. Start the server:

```bash
node server.js
```

2. Open http://localhost:3000 in your browser, paste the feed URL, and click "Download Excel".

Or use curl to download directly:

```bash
curl -X POST -d "url=https://.../meta" http://localhost:3000/download -o products.xlsx
```

How parsing works
- The exporter reads the feed as text. If it detects XML it parses it with `fast-xml-parser` and looks for an array of product items (common locations: top-level array, `products`, `data`, `items`, or nested `rss.channel.item`).
- It then maps common fields (attempts multiple field names) and writes the first image if multiple images are present.

Field mapping (default)
- ID: `g:id`, `id`, `guid`
- Title: `title`, `name`
- Description: `description`
- Price/Currency: `g:price` (e.g. "2500.00 EGP" -> price=2500.00, currency=EGP)
- Brand: `g:brand`, `brand`
- Categories: `category`, `g:product_type` (joined with ` | ` if array)
- Stock: `g:availability`, `availability`
- Link: `link`, `url`
- Image: `g:image_link`, `g:additional_image_link`, `image`

If your feed uses different property names, edit `lib/exporter.js` -> `pickProductFields` to customize the mapping.

Troubleshooting
- "No products array found in feed JSON": the parser couldn't find an array of product items. Inspect the raw feed (curl URL) and adjust `findProductsArray` or `pickProductFields`.
- For feeds that require authentication, extend `server.js` or the CLI to accept headers or an API key and pass them to axios (see `lib/exporter.js` -> `fetchJson`).

Next suggestions
- Stream Excel output (avoid temp files) for large feeds.
- Add a mapping config file to let non-developers map feed keys to columns.
- Strip HTML from descriptions and add a plain text column.

License
MIT
