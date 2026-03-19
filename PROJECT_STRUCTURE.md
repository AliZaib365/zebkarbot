# zebkar Project Structure (Production-Ready)

Recommended structure for maintainability, scalability, and clarity:

```
/ (root)
│   package.json
│   package-lock.json
│   README.md
│   .gitignore
│
├── src/
│   ├── app.js           # Main entry point
│   ├── bot.js           # Bot logic
│   ├── compressor.js    # Compression logic
│   ├── input.js         # Input handling
│   └── utils/           # Utility/helper functions (optional)
│
├── config/              # Configuration files (optional)
│   └── ...
│
├── public/              # Static files (if serving via express)
│   └── ...
│
├── image/               # Original images
│
├── compressed/          # Processed/compressed images
│
└── logs/                # Log files (optional)
```

**Key Points:**
- All JS logic in `src/` for clarity.
- Use `config/` for environment/config files if needed.
- Use `public/` for static assets if serving via Express.
- Keep only config/docs in root.
- Add `.gitignore` to exclude `node_modules/`, `logs/`, etc.
- Add `README.md` for documentation.

**Next Steps:**
- Move `bot.js`, `compressor.js`, `input.js` to `src/`.
- Create `README.md` and `.gitignore` if missing.
- (Optional) Add `config/`, `logs/`, `public/` as needed.
