# Quick Start: Chrome DevTools MCP Integration

This guide gets you up and running with automated LinkedIn data extraction using Claude Code and Chrome DevTools in under 5 minutes.

## What You're Setting Up

Claude Code (this AI assistant) will be able to control Chrome browser through conversation, enabling **fully automated LinkedIn profile data extraction** for all 11 DBI team members.

## Prerequisites

- ✅ Google Chrome installed
- ✅ Claude Code CLI installed (you're using it now!)
- ✅ Node.js installed
- ✅ This project setup complete (`npm install` run)

## Setup Steps (5 minutes)

### Step 1: Launch Chrome with Debugging (1 min)

**Windows:**
```bash
scripts\launch-chrome-debug.bat
```

**Linux/Mac:**
```bash
chmod +x scripts/launch-chrome-debug.sh
./scripts/launch-chrome-debug.sh
```

A new Chrome window will open. **Keep it open!**

### Step 2: Install Chrome DevTools MCP (2 min)

In a **new terminal window**, run:

```bash
claude mcp add chrome-devtools --npx -y chrome-devtools-mcp@latest -u http://localhost:9222
```

You should see confirmation that the MCP server is installed.

### Step 3: Login to LinkedIn (1 min)

In the Chrome window that opened:
1. Navigate to linkedin.com
2. Login with your LinkedIn credentials
3. Keep the browser window open

### Step 4: Test the Connection (1 min)

Ask Claude Code (me!):

```
"Can you check what tabs are open in Chrome?"
```

I should be able to list the tabs. If this works, you're ready!

## Usage

### Extract Data for All Profiles

Simply ask:

```
"Extract LinkedIn data for all 11 DBI profiles and save to profile_downloads/"
```

I will:
1. Navigate to each profile automatically
2. Extract post data and engagement metrics
3. Save JSON files to `profile_downloads/`
4. Your existing automation picks it up from there

### Extract Single Profile

```
"Extract data for Rasmus C. Beck's LinkedIn profile"
```

### Check Status

```
"List files in profile_downloads folder"
```

## Weekly Workflow

Every Monday at 9 AM when you get the reminder:

1. **Launch debug Chrome** (if not already running):
   ```bash
   scripts\launch-chrome-debug.bat
   ```

2. **Start file monitor** (if not already running):
   ```bash
   npm start
   ```

3. **Ask me to extract data**:
   ```
   "It's Monday! Extract LinkedIn data for all 11 DBI profiles"
   ```

4. **Verify completion**:
   - Check `profile_downloads/` for JSON files
   - Files automatically processed to Supabase
   - Dashboard updates at https://dbilpd.netlify.app

That's it! Fully automated.

## Troubleshooting

### "Chrome DevTools MCP not found"

Make sure you ran the MCP install command:
```bash
claude mcp add chrome-devtools --npx -y chrome-devtools-mcp@latest -u http://localhost:9222
```

### "Cannot connect to Chrome"

1. Make sure Chrome debug instance is running
2. Check if port 9222 is in use: `netstat -an | findstr 9222` (Windows)
3. Close all Chrome windows and restart with the debug script

### "LinkedIn requires login"

1. Open the debug Chrome window
2. Manually navigate to linkedin.com and login
3. Keep the browser open
4. Ask me to try extraction again

### "Files not being processed"

Make sure the file monitor is running:
```bash
npm start
```

## What Happens Behind the Scenes

1. **Chrome launches** with remote debugging port 9222 exposed
2. **MCP server connects** Claude Code to Chrome via DevTools Protocol
3. **Claude navigates** to LinkedIn profiles programmatically
4. **JavaScript executes** (`scripts/linkedin-extractor.js`) in browser context
5. **Data extracts** from visible page elements
6. **JSON saves** to `profile_downloads/` folder
7. **File monitor detects** new files (via `chokidar`)
8. **Processor transforms** data to standard format
9. **Supabase uploads** data to database
10. **Dashboard updates** automatically

## Benefits Over Chrome Extension

| Chrome Extension (Old) | Chrome DevTools MCP (New) |
|----------------------|-------------------------|
| ❌ Manual clicking for each profile | ✅ Automated via conversation |
| ❌ 11 separate downloads | ✅ One command for all |
| ❌ Dependent on extension updates | ✅ Direct browser control |
| ❌ Manual error handling | ✅ AI-powered debugging |
| ⏰ ~20 minutes weekly | ⏰ ~2 minutes weekly |

## Next Steps

- Read full documentation: `workflows/linkedin-extraction-workflow.md`
- Customize extraction: Edit `scripts/linkedin-extractor.js`
- Setup automation: See MCP setup guide in `scripts/setup-mcp.md`

## Need Help?

Just ask me! Examples:

```
"Debug the Chrome DevTools connection"
"Show me what's in profile_downloads folder"
"Update the LinkedIn extraction script"
"Check if the MCP server is running"
```

I'm here to help automate your workflow!
