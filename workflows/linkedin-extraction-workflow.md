# LinkedIn Data Extraction Workflow

This document describes how to use Claude Code with Chrome DevTools MCP to automatically extract LinkedIn profile data for the DBI team.

## Prerequisites

1. Chrome launched with remote debugging (see `scripts/setup-mcp.md`)
2. Chrome DevTools MCP installed and connected to Claude Code
3. Logged into LinkedIn in the debug Chrome instance

## Workflow Overview

```
1. Launch Chrome with debugging → 2. Connect MCP → 3. Login to LinkedIn
                ↓
4. Ask Claude to extract profiles → 5. Claude navigates & extracts
                ↓
6. Data saved to profile_downloads/ → 7. Existing automation processes
```

## Manual Extraction (Interactive Mode)

### Single Profile Extraction

Ask Claude Code:

```
"Navigate to https://www.linkedin.com/in/rasmus-c-beck/ and extract all post data.
Save it as a JSON file in the profile_downloads folder with the format:
LI_POSTS_rasmus-c-beck_{timestamp}.json"
```

Claude will:
1. Navigate to the profile URL
2. Execute the extraction script from `scripts/linkedin-extractor.js`
3. Save the data to `profile_downloads/`
4. Your existing `app.js` will detect and process the file automatically

### All 11 DBI Profiles Extraction

Ask Claude Code:

```
"Extract LinkedIn data for all 11 DBI team profiles listed in src/config/config.js.
For each profile:
1. Navigate to the profile URL
2. Extract post data using scripts/linkedin-extractor.js
3. Save to profile_downloads/ with format: LI_POSTS_{profile-id}_{timestamp}.json

Process profiles one by one with 10 second delays between each."
```

## Automated Weekly Extraction

### Monday 9 AM Workflow

When you receive the Monday reminder from the system:

```
"It's time for the weekly LinkedIn data extraction.
Please extract data from all 11 DBI team profiles and save to profile_downloads/."
```

Claude Code will:
1. Read the profile list from `src/config/config.js`
2. Navigate to each profile sequentially
3. Execute extraction scripts
4. Save data with proper filenames
5. Wait for your existing automation to process the files

### Scheduled Automation (Optional)

You can use Windows Task Scheduler or cron to automatically trigger Claude Code:

**Windows Task Scheduler:**
- Trigger: Monday 9:00 AM
- Action: Run a script that sends a command to Claude Code

**Linux/Mac Cron:**
```bash
0 9 * * 1 /path/to/trigger-linkedin-extraction.sh
```

## LinkedIn Profile List

The system monitors these 11 DBI team members (from `src/config/config.js`):

1. Rasmus C. Beck (CEO)
2. Marc Oliver Hänig (Strategic Communication)
3. Niklas Becker (Hydrogen & Sustainability)
4. Joyce Juppien (Hub Manager)
5. Sabine Rottmann (Head of Finance and HR)
6. Jan Tiemann (City Management)
7. Dominik Bartz (International Business Development)
8. Börje Wichert (Project Development)
9. Klaus Wulfert (Business & Investment Service)
10. Claudia Beckmann (Workforce & Regional Cooperation)
11. Tatenda Kondo (Diversity and Inclusion)

## Data Format

The extracted data follows this JSON structure:

```json
{
  "profile_name": "Rasmus C. Beck",
  "profile_url": "https://www.linkedin.com/in/rasmus-c-beck/",
  "profile_id": "rasmus-c-beck",
  "extracted_at": "2025-01-13T09:00:00.000Z",
  "total_posts": 45,
  "posts": [
    {
      "fullName": "Rasmus C. Beck",
      "profileUrl": "https://www.linkedin.com/in/rasmus-c-beck/",
      "text": "Post content here...",
      "likes": 120,
      "comments": 15,
      "shares": 5,
      "permalink": "https://www.linkedin.com/posts/...",
      "publishDate": "2025-01-10",
      "images": "image",
      "videoUrl": "",
      "documentUrl": "",
      "numLines": 5
    }
  ]
}
```

This format is automatically processed by `src/processors/file-processor.js`.

## Troubleshooting

### LinkedIn Login Required

If Claude reports that LinkedIn requires login:

1. Manually open the debug Chrome instance
2. Navigate to linkedin.com
3. Login with your credentials
4. Keep the browser open
5. Ask Claude to try again

### Rate Limiting

If LinkedIn blocks or rate-limits requests:

- Add longer delays between profile extractions (20-30 seconds)
- Extract profiles in smaller batches
- Use LinkedIn during off-peak hours

### Extraction Script Errors

If the extraction script fails:

1. LinkedIn may have updated their HTML structure
2. Check the browser console for errors
3. Update selectors in `scripts/linkedin-extractor.js`
4. Ask Claude to debug: "Check the LinkedIn page HTML and update the extraction script"

### Data Not Being Processed

If files appear in `profile_downloads/` but aren't processed:

1. Check that `app.js` is running: `npm start`
2. Verify filename format matches: `LI_POSTS_*.json`
3. Check file-processor logs for errors

## Best Practices

### 1. Respectful Automation
- Add delays between requests (10-20 seconds)
- Don't extract too frequently (once per week is ideal)
- Only extract data you have permission to view

### 2. Data Validation
- Check extracted post counts match expectations
- Review engagement metrics for accuracy
- Verify dates are parsed correctly

### 3. Backup Strategy
- Existing system backs up to `profile_downloads/processed/`
- Keep raw extraction files for re-processing if needed
- Monitor Supabase for successful uploads

### 4. LinkedIn Compliance
- Use only for authorized DBI team member profiles
- Follow LinkedIn's Terms of Service
- Don't scrape third-party profiles without permission

## Next Steps After Extraction

Once data is in `profile_downloads/`:

1. **Automatic Processing** (if `npm start` is running):
   - Files are detected and processed immediately
   - Data is uploaded to Supabase
   - Files are moved to `processed/` folder
   - Dashboard updates automatically

2. **Manual Processing** (if needed):
   ```bash
   npm run manual
   ```

3. **View Results**:
   - Dashboard: https://dbilpd.netlify.app (password: DBI2025!)
   - Supabase: Check `linkedin_posts` and `profile_metrics` tables

## Example Commands for Claude

Here are useful commands you can use:

**Check what's currently in downloads folder:**
```
"List all files in profile_downloads/ folder"
```

**Extract specific profile:**
```
"Extract LinkedIn data for Joyce Juppien and save to profile_downloads/"
```

**Batch extraction:**
```
"Extract data for profiles 1-5 from the DBI list"
```

**Debug mode:**
```
"Navigate to Rasmus C. Beck's LinkedIn profile and show me what post elements are visible"
```

**Update extraction script:**
```
"The LinkedIn post selector has changed. Check the page and update scripts/linkedin-extractor.js"
```

## Support

For issues or questions:
1. Check this workflow document
2. Review `scripts/setup-mcp.md` for setup issues
3. Check application logs: `logs/automation.log`
4. Ask Claude Code for debugging help
