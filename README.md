# Log Viewer

A powerful log file viewer built with Tauri (Rust) and React. Supports drag-and-drop log files, filtering by log level, service name, and text search. Works as both a desktop application and a web app in Docker.

![Log Viewer](https://via.placeholder.com/800x500?text=Log+Viewer+Screenshot)

## Features

- 🖱️ **Drag & Drop** - Simply drag your log file into the app
- 🔍 **Smart Filtering** - Filter logs by level (INFO, WARN, ERROR, DEBUG, etc.)
- 🏷️ **Service Filter** - Filter by service name for multi-service logs
- 📝 **Text Search** - Search across messages, errors, functions, and files
- ⚡ **Virtualized List** - Handle large log files (50k+ lines) smoothly
- 📊 **Statistics** - See log level distribution and service breakdown
- 🎨 **Dark Theme** - Easy on the eyes during debugging sessions
- 🐳 **Docker Ready** - Run as a web app in any container environment

## Quick Start

### Option 1: Run as Web App (Docker)

```bash
# Using Docker Compose
docker-compose up -d

# Or build and run directly
docker build -t log-viewer .
docker run -d -p 3000:80 log-viewer
```

Then open `http://localhost:3000` in your browser.

### Option 2: Run as Desktop App (Tauri)

**Prerequisites:**
- [Rust](https://rustup.rs/) (1.70+)
- [Node.js](https://nodejs.org/) (18+)
- [Tauri Prerequisites](https://tauri.app/v1/guides/getting-started/prerequisites)

```bash
# Install dependencies
npm install

# Development mode
npm run tauri dev

# Build for production
npm run tauri build
```

### Option 3: Run as Web Dev Server

```bash
npm install
npm run dev
```

Open `http://localhost:5173`

## Supported Log Format

The app works best with JSON structured logs like:

```json
{"datetime":"2026-01-12T12:02:02.901Z","level":"WARN","source":{"function":"middleware.processMetaData","file":"pkg/middleware.go","line":29},"msg":"Error getting TraceID","service-name":"my-service","Error":"invalid trace-id"}
```

It also handles:
- Plain text log lines (shown as META level)
- Header/metadata lines with emojis
- Mixed JSON and plain text files

### Supported Fields

| Field | Description |
|-------|-------------|
| `datetime` | ISO 8601 timestamp |
| `level` | Log level (INFO, WARN, ERROR, DEBUG, TRACE) |
| `msg` | Log message |
| `service-name` | Service identifier |
| `source.function` | Function name |
| `source.file` | Source file path |
| `source.line` | Line number |
| `Error` | Error details |

## Usage

1. **Load a file**: Drag and drop your log file, or click "Browse Files"
2. **Filter by level**: Click checkboxes to show/hide log levels
3. **Filter by service**: Click service names to filter (multi-select supported)
4. **Search**: Type in the search box to find specific logs
5. **Expand rows**: Click any row to see full details (source, error, raw line)

## Project Structure

```
log-viewer/
├── src/                    # React frontend
│   ├── components/         # UI components
│   │   ├── DropZone.tsx
│   │   ├── FilterPanel.tsx
│   │   ├── LogTable.tsx
│   │   └── StatsPanel.tsx
│   ├── styles/
│   │   └── index.css
│   ├── utils/
│   │   └── logParser.ts    # Log parsing logic
│   ├── App.tsx
│   └── main.tsx
├── src-tauri/              # Rust backend (for desktop)
│   ├── src/
│   │   └── main.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
├── Dockerfile              # Web deployment
├── docker-compose.yml
├── nginx.conf
└── package.json
```

## Development

### Frontend Only (Web)
```bash
npm run dev
```

### Full Tauri Development
```bash
npm run tauri dev
```

### Build for Production

**Web:**
```bash
npm run build
```

**Desktop:**
```bash
npm run tauri build
```

## Performance

- Uses virtual scrolling for large files
- Parses logs on initial load, filters in-memory
- Handles 50,000+ log lines smoothly
- Efficient re-renders with React memoization

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Ctrl/Cmd + F` | Focus search box |
| `Escape` | Clear search |

## License

MIT

## Contributing

Contributions welcome! Please open an issue or PR.
