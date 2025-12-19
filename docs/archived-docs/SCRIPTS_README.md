# Scripts Directory

This directory contains scripts for Chrome DevTools MCP integration, enabling automated LinkedIn data extraction through Claude Code.

## Files

### `launch-chrome-debug.bat` (Windows)
Launches Chrome with remote debugging enabled on port 9222.

**Usage:**
```bash
scripts\launch-chrome-debug.bat
```

**What it does:**
- Creates a separate Chrome profile at `%USERPROFILE%\.chrome-debug-profile`
- Launches Chrome with `--remote-debugging-port=9222`
- Keeps Chrome instance isolated from your regular browsing

### `launch-chrome-debug.sh` (Linux/Mac)
Same functionality as the .bat file but for Unix-based systems.

**Usage:**
```bash
chmod +x scripts/launch-chrome-debug.sh
./scripts/launch-chrome-debug.sh
```

### `setup-mcp.md`
Complete setup guide for installing and configuring the Chrome DevTools MCP server.

**Contents:**
- Prerequisites and requirements
- Step-by-step installation instructions
- Connection verification steps
- Troubleshooting guide
- Security notes

### `linkedin-extractor.js`
JavaScript extraction script that runs in the browser context to extract LinkedIn profile data.

**Features:**
- Extracts post content, engagement metrics, dates
- Handles multiple LinkedIn UI selectors
- Parses engagement numbers (1.2K → 1200)
- Converts relative dates (2w → actual date)
- Scrolls to load more posts
- Outputs JSON matching file-processor.js format

**Usage:**
This script is executed by Claude Code automatically when you request LinkedIn data extraction. You can also run it manually in Chrome DevTools Console.

## Quick Start

1. **Launch Chrome with debugging:**
   ```bash
   scripts\launch-chrome-debug.bat  # Windows
   ./scripts/launch-chrome-debug.sh  # Linux/Mac
   ```

2. **Install MCP server:**
   ```bash
   claude mcp add chrome-devtools --npx -y chrome-devtools-mcp@latest -u http://localhost:9222
   ```

3. **Use conversationally with Claude:**
   ```
   "Extract LinkedIn data for all DBI profiles"
   ```

## Architecture

```
┌─────────────────┐
│  Claude Code    │  ← You interact via natural language
└────────┬────────┘
         │
         ↓ MCP Protocol
┌─────────────────┐
│ Chrome DevTools │  ← MCP Server
│   MCP Server    │
└────────┬────────┘
         │
         ↓ Chrome DevTools Protocol (CDP)
┌─────────────────┐
│     Chrome      │  ← Debug instance on port 9222
│  (Debug Mode)   │
└────────┬────────┘
         │
         ↓ Executes JavaScript
┌─────────────────┐
│    LinkedIn     │  ← Extraction script runs here
│   Profile Page  │
└─────────────────┘
         │
         ↓ Saves Data
┌─────────────────┐
│ profile_downloads/ │ ← JSON files saved here
└─────────────────┘
         │
         ↓ Auto-detected
┌─────────────────┐
│ file-processor.js │ ← Existing automation
└─────────────────┘
```

## Customization

### Updating LinkedIn Selectors

If LinkedIn changes their HTML structure, update selectors in `linkedin-extractor.js`:

```javascript
// Example: Update post selector
const postElements = document.querySelectorAll('.feed-shared-update-v2');
// Change to new selector:
const postElements = document.querySelectorAll('.new-post-class');
```

### Adjusting Scroll Behavior

Modify the scroll parameters in `linkedin-extractor.js`:

```javascript
// Default: 5 scrolls with 2 second delays
await scrollToLoadPosts(5);

// More aggressive loading (10 scrolls, 1 second delay):
await scrollToLoadPosts(10, 1000);
```

### Custom Data Fields

Add new fields to extract in the `extractPosts()` function:

```javascript
const post = {
  text: text,
  likes: likes,
  // Add custom field:
  author_title: postElement.querySelector('.author-title')?.innerText || '',
  // ...
};
```

## Troubleshooting

### Chrome won't launch
- Close all Chrome instances first
- Check if port 9222 is already in use
- Verify Chrome installation path in script

### MCP connection fails
- Ensure Chrome debug instance is running
- Check port 9222 is accessible: `netstat -an | findstr 9222`
- Restart Claude Code CLI

### Extraction script errors
- LinkedIn may have updated their UI
- Check browser console for JavaScript errors
- Update selectors in `linkedin-extractor.js`

### Data format issues
- Verify output matches expected format in `file-processor.js`
- Check file naming: Must start with `LI_POSTS_`
- Ensure JSON is valid

## Security

- Debug Chrome instance uses separate profile
- Port 9222 only accessible on localhost (127.0.0.1)
- No credentials stored in scripts
- Browser session isolated from regular browsing
- Data extraction respects LinkedIn's visible content only

## Further Reading

- **Quick Start**: See `../QUICKSTART-CHROME-DEVTOOLS.md`
- **Full Workflow**: See `../workflows/linkedin-extraction-workflow.md`
- **Project Setup**: See `../CLAUDE.md`

## Support

For issues or questions, ask Claude Code:
```
"Debug the Chrome DevTools MCP connection"
"Update the LinkedIn extraction script"
"Explain how the extraction workflow works"
```
