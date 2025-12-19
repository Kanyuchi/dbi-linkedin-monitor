// ==============================================================================
// MANUAL EXTRACTION SCRIPT FOR LINKEDIN PROFILES
// ==============================================================================
//
// INSTRUCTIONS:
// 1. Open Chrome and go to: https://www.linkedin.com/in/[profile-id]/recent-activity/all/
// 2. Open DevTools (F12)
// 3. Go to Console tab
// 4. Copy and paste this ENTIRE script
// 5. Press Enter
// 6. The script will extract posts and download a JSON file
// 7. Save the file to: D:\dbi-linkedin-monitor\profile_downloads\
// 8. Repeat for all 11 profiles
//
// ==============================================================================

${fs.readFileSync('D:/dbi-linkedin-monitor/scripts/linkedin-extractor-improved.js', 'utf8')}

// Auto-run the extraction
(async () => {
  console.log('%c🚀 Starting LinkedIn Data Extraction...', 'font-size: 16px; font-weight: bold; color: #0077B5');

  try {
    const extractor = eval('(' + \`${fs.readFileSync('D:/dbi-linkedin-monitor/scripts/linkedin-extractor-improved.js', 'utf8')}\` + ')');
    const result = await extractor({ maxScrolls: 5 });

    // Download as JSON file
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const timestamp = new Date().toISOString().split('T')[0];
    a.download = \`\${timestamp}_LI_POSTS_\${result.profile_name.replace(/\\s+/g, '_')}_KW-46.json\`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    console.log('%c✅ EXTRACTION COMPLETE!', 'font-size: 16px; font-weight: bold; color: green');
    console.log('File downloaded. Save it to: D:\\\\dbi-linkedin-monitor\\\\profile_downloads\\\\');
  } catch (error) {
    console.error('%c❌ EXTRACTION FAILED', 'font-size: 16px; font-weight: bold; color: red', error);
  }
})();
