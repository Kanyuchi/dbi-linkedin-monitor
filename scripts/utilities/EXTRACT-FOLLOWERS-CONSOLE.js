// ==============================================================================
// MANUAL FOLLOWER COUNT EXTRACTION - USE IN CHROME DEVTOOLS CONSOLE
// ==============================================================================
//
// INSTRUCTIONS:
// 1. Open Chrome and login to LinkedIn
// 2. Navigate to a profile page (e.g., https://www.linkedin.com/in/tatenda-kondo-302832275/)
// 3. Open DevTools (F12)
// 4. Go to Console tab
// 5. Copy and paste this ENTIRE script
// 6. Press Enter
// 7. The script will extract follower count and show results
// 8. For all 11 profiles, use the automated version below
//
// ==============================================================================

// All 11 DBI profiles
const PROFILES = [
  { id: 'tatenda-kondo-302832275', name: 'Tatenda Kondo' },
  { id: 'rasmus-c-beck', name: 'Rasmus C. Beck' },
  { id: 'marc-oliver-h%C3%A4nig', name: 'Marc Oliver Hänig' },
  { id: 'beckerniklas', name: 'Niklas Becker' },
  { id: 'joyce-juppien', name: 'Joyce Juppien' },
  { id: 'sabine-rottmann', name: 'Sabine Rottmann' },
  { id: 'jan-tiemann-duisburg', name: 'Jan Tiemann' },
  { id: 'dominik-bartz', name: 'Dominik Bartz' },
  { id: 'b%C3%B6rje-wichert', name: 'Börje Wichert' },
  { id: 'klaus-wulfert', name: 'Klaus Wulfert' },
  { id: 'claudia-beckmann-duisburg', name: 'Claudia Beckmann' }
];

// Helper: Parse follower numbers like "237", "1.2K", "1.5M"
function parseFollowerNumber(text) {
  if (!text) return 0;
  const cleanText = text.trim().replace(/,/g, '');
  const match = cleanText.match(/([\d.]+)\s*([KMB]?)/i);
  if (!match) return 0;
  const num = parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  const multipliers = { K: 1000, M: 1000000, B: 1000000000 };
  return Math.round(num * (multipliers[unit] || 1));
}

// Extract follower count from current page
function extractFollowerCount() {
  console.log('%c🔍 Extracting follower count from current page...', 'font-size: 14px; font-weight: bold; color: #0077B5');

  const selectors = [
    '.pv-top-card--list-bullet li',
    '.pvs-header__subtitle',
    '.t-black--light span',
    'span.t-bold',
    '.text-body-small'
  ];

  for (const selector of selectors) {
    const elements = document.querySelectorAll(selector);
    for (const el of elements) {
      const text = el.innerText || '';
      if (text.toLowerCase().includes('follower')) {
        const followerCount = parseFollowerNumber(text);
        if (followerCount > 0) {
          console.log(`%c✅ Found: ${followerCount.toLocaleString()} followers`, 'font-size: 14px; color: green; font-weight: bold');
          console.log(`   Raw text: "${text}"`);
          console.log(`   Selector: ${selector}`);
          return {
            success: true,
            followerCount: followerCount,
            rawText: text,
            selector: selector
          };
        }
      }
    }
  }

  console.log('%c❌ Follower count not found', 'font-size: 14px; color: red; font-weight: bold');
  return { success: false, error: 'Follower count not found' };
}

// Extract all 11 profiles automatically
async function extractAllProfiles() {
  console.log('%c🚀 EXTRACTING FOLLOWER COUNTS FOR ALL 11 PROFILES', 'font-size: 16px; font-weight: bold; color: #0077B5');
  console.log('This will take about 1 minute...\n');

  const results = [];

  for (let i = 0; i < PROFILES.length; i++) {
    const profile = PROFILES[i];
    console.log(`\n[${i + 1}/11] %c${profile.name}`, 'font-weight: bold; color: #0077B5');

    // Navigate to profile
    const url = `https://www.linkedin.com/in/${profile.id}/`;
    window.location.href = url;

    // Wait for page to load
    await new Promise(resolve => setTimeout(resolve, 4000));

    // Extract follower count
    const result = extractFollowerCount();
    results.push({
      profile_id: profile.id,
      profile_name: profile.name,
      ...result
    });

    // Wait before next profile
    if (i < PROFILES.length - 1) {
      console.log('⏳ Waiting 3 seconds before next profile...');
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }

  // Display results
  console.log('\n\n' + '='.repeat(70));
  console.log('%c📊 EXTRACTION COMPLETE!', 'font-size: 18px; font-weight: bold; color: green');
  console.log('='.repeat(70));

  const successful = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);

  console.log(`\n✅ Successful: ${successful.length}/${PROFILES.length}`);
  console.log(`❌ Failed: ${failed.length}/${PROFILES.length}\n`);

  if (successful.length > 0) {
    console.log('%cSuccessfully extracted:', 'font-weight: bold; font-size: 14px');
    successful.forEach(r => {
      console.log(`   ${r.profile_name}: ${r.followerCount.toLocaleString()} followers`);
    });
  }

  if (failed.length > 0) {
    console.log('\n%cFailed extractions:', 'font-weight: bold; font-size: 14px; color: red');
    failed.forEach(r => {
      console.log(`   ${r.profile_name}: ${r.error}`);
    });
  }

  // Prepare download
  const output = {
    extracted_at: new Date().toISOString(),
    extraction_date: new Date().toISOString().split('T')[0],
    total_profiles: PROFILES.length,
    successful: successful.length,
    failed: failed.length,
    profiles: results
  };

  // Download JSON file
  const blob = new Blob([JSON.stringify(output, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const timestamp = new Date().toISOString().split('T')[0];
  a.download = `${timestamp}_FOLLOWER_COUNTS_ALL_PROFILES.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  console.log('\n%c📁 File downloaded!', 'font-size: 16px; font-weight: bold; color: green');
  console.log(`Save it to: D:\\dbi-linkedin-monitor\\profile_downloads\\`);

  return output;
}

// ==============================================================================
// USAGE:
// ==============================================================================

console.log('%c📋 FOLLOWER COUNT EXTRACTOR LOADED', 'font-size: 16px; font-weight: bold; color: #0077B5');
console.log('\nChoose one:\n');
console.log('%c1. Extract current page:', 'font-weight: bold');
console.log('   extractFollowerCount()\n');
console.log('%c2. Extract all 11 profiles (takes ~1 minute):', 'font-weight: bold');
console.log('   extractAllProfiles()\n');

// For single page extraction, just call:
// extractFollowerCount();

// For all 11 profiles, call:
// extractAllProfiles();
