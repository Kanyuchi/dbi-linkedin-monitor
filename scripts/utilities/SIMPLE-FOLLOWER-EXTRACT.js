// Simple Follower Count Extractor - Paste in Chrome Console
// No complex dependencies, just pure JavaScript

(function() {
  console.clear(); // Clear existing errors

  console.log('%c=== FOLLOWER COUNT EXTRACTOR ===', 'font-size: 16px; font-weight: bold; color: #0077B5');

  // Parse numbers like "237 followers" or "1.2K followers"
  function parseFollowerCount(text) {
    const match = text.match(/([\d,.]+)\s*([KMB]?)/i);
    if (!match) return 0;
    let num = parseFloat(match[1].replace(/,/g, ''));
    const unit = match[2].toUpperCase();
    if (unit === 'K') num *= 1000;
    if (unit === 'M') num *= 1000000;
    return Math.round(num);
  }

  // Extract from current page
  function extractNow() {
    console.log('%cExtracting from current page...', 'color: blue; font-weight: bold');

    // Try all possible selectors
    const allText = document.body.innerText;
    const lines = allText.split('\n');

    for (const line of lines) {
      if (line.toLowerCase().includes('follower')) {
        const count = parseFollowerCount(line);
        if (count > 0) {
          console.log('%c✅ FOUND: ' + count.toLocaleString() + ' followers', 'color: green; font-size: 14px; font-weight: bold');
          console.log('   From text: "' + line.trim() + '"');
          return { success: true, count: count, text: line.trim() };
        }
      }
    }

    console.log('%c❌ Not found', 'color: red; font-weight: bold');
    return { success: false };
  }

  // Extract all 11 profiles
  async function extractAll() {
    const profiles = [
      'tatenda-kondo-302832275',
      'rasmus-c-beck',
      'marc-oliver-h%C3%A4nig',
      'beckerniklas',
      'joyce-juppien',
      'sabine-rottmann',
      'jan-tiemann-duisburg',
      'dominik-bartz',
      'b%C3%B6rje-wichert',
      'klaus-wulfert',
      'claudia-beckmann-duisburg'
    ];

    console.log('%c\n🚀 Starting extraction of all 11 profiles...', 'font-size: 14px; font-weight: bold');
    const results = [];

    for (let i = 0; i < profiles.length; i++) {
      const profileId = profiles[i];
      console.log(`\n[${i+1}/11] Navigating to profile...`);

      window.location.href = `https://www.linkedin.com/in/${profileId}/`;
      await new Promise(r => setTimeout(r, 5000)); // Wait 5 seconds

      const result = extractNow();
      results.push({ profile: profileId, ...result });

      if (i < profiles.length - 1) {
        console.log('Waiting 3 seconds...');
        await new Promise(r => setTimeout(r, 3000));
      }
    }

    // Show results
    console.log('\n%c=== RESULTS ===', 'font-size: 16px; font-weight: bold; color: green');
    results.forEach(r => {
      if (r.success) {
        console.log(`✅ ${r.profile}: ${r.count.toLocaleString()} followers`);
      } else {
        console.log(`❌ ${r.profile}: NOT FOUND`);
      }
    });

    // Download JSON
    const json = JSON.stringify(results, null, 2);
    const blob = new Blob([json], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = new Date().toISOString().split('T')[0] + '_FOLLOWERS.json';
    a.click();

    console.log('\n%c📁 Downloaded results!', 'font-size: 14px; font-weight: bold; color: green');
  }

  // Make functions available globally
  window.extractNow = extractNow;
  window.extractAll = extractAll;

  console.log('\n%cReady! Type one of these:', 'font-weight: bold');
  console.log('%c  extractNow()  %c- Extract current page only', 'color: blue', 'color: black');
  console.log('%c  extractAll()  %c- Extract all 11 profiles (auto)', 'color: blue', 'color: black');
})();
