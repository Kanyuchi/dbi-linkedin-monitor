# Chrome DevTools MCP Setup Guide

This guide explains how to connect Claude Code to Chrome browser using the Chrome DevTools Protocol (CDP) MCP server, enabling automated LinkedIn data extraction.

## What is Chrome DevTools MCP?

The Chrome DevTools MCP (Model Context Protocol) server allows Claude Code to control Chrome programmatically through the Chrome DevTools Protocol. This enables:

- **Browser automation** - Navigate, click, fill forms
- **JavaScript execution** - Run scripts in the browser context
- **Data extraction** - Pull data from web pages
- **Full control** - Through natural language conversation with Claude

## Prerequisites

1. Google Chrome browser installed
2. Claude Code CLI installed
3. Node.js and npm installed

## Setup Instructions

### Step 1: Launch Chrome with Remote Debugging

**On Windows:**
```bash
# Run the provided script
scripts\launch-chrome-debug.bat
```

**On Linux/Mac:**
```bash
# Make script executable
chmod +x scripts/launch-chrome-debug.sh

# Run the script
./scripts/launch-chrome-debug.sh
```

**Manual Launch (Any OS):**
```bash
# Windows
"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="%USERPROFILE%\.chrome-debug-profile"

# Linux
google-chrome --remote-debugging-port=9222 --user-data-dir="$HOME/.chrome-debug-profile"

# Mac
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --remote-debugging-port=9222 --user-data-dir="$HOME/.chrome-debug-profile"
```

### Step 2: Install Chrome DevTools MCP Server

In a **new terminal window** (keep Chrome running), execute:

```bash
claude mcp add chrome-devtools --npx -y chrome-devtools-mcp@latest -u http://localhost:9222
```

**What this does:**
- Installs the Chrome DevTools MCP server
- Connects it to Chrome on port 9222
- Makes Chrome controllable by Claude Code

### Step 3: Verify Connection

You should see output confirming the MCP server is connected. Claude Code will now have access to Chrome.

## Testing the Connection

Ask Claude Code to test the connection:

```
You: "Claude, can you check what tabs are open in Chrome?"
```

Claude should be able to list the currently open tabs.

## Usage for LinkedIn Data Extraction

Once connected, you can use natural language commands:

```
You: "Navigate to https://www.linkedin.com/in/rasmus-c-beck/ and extract post data"
```

Claude Code will:
1. Open the LinkedIn profile
2. Execute JavaScript to extract posts
3. Save data to the `profile_downloads/` folder
4. Your existing automation processes it

## Troubleshooting

### Chrome won't launch with debugging
- Check if another Chrome instance is already running
- Close all Chrome windows and try again
- Verify the Chrome path in the launch script

### MCP connection fails
- Ensure Chrome is running with `--remote-debugging-port=9222`
- Check if port 9222 is available: `netstat -an | findstr 9222` (Windows) or `lsof -i :9222` (Linux/Mac)
- Verify firewall isn't blocking port 9222

### Claude can't access browser
- Restart Claude Code CLI
- Re-run the MCP add command
- Check that Chrome is still running

## Security Notes

- The debug Chrome profile is separate from your regular profile
- Only accessible on localhost (127.0.0.1)
- Close the debug Chrome when not in use
- Data extracted follows LinkedIn's export data policy

## Next Steps

See `workflows/linkedin-extraction-workflow.md` for detailed instructions on extracting LinkedIn profile data.
