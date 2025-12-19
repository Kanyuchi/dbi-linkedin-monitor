import requests
import json
import os
from dotenv import load_dotenv
from datetime import datetime

load_dotenv()

SUPABASE_URL = os.getenv('SUPABASE_URL')
SUPABASE_ANON_KEY = os.getenv('SUPABASE_ANON_KEY')

headers = {
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': f'Bearer {SUPABASE_ANON_KEY}',
    'Content-Type': 'application/json',
    'Prefer': 'return=representation,resolution=merge-duplicates'
}

# Load Week 46 complete report
with open('profile_downloads/WEEK_46_COMPLETE_REPORT.json', 'r', encoding='utf-8') as f:
    report = json.load(f)

print('Uploading Week 46 Follower Counts...')
print('=' * 60)

success_count = 0
error_count = 0

for profile in report['profiles']:
    if profile['followers'] is not None:
        try:
            # Create profile_id from name
            profile_id = profile['name'].lower().replace(' ', '-').replace('.', '')

            follower_data = {
                'profile_id': profile_id,
                'profile_name': profile['name'],
                'profile_url': f"https://www.linkedin.com/in/{profile_id}/",
                'follower_count': profile['followers'],
                'follower_change': 0,  # We don't have previous week data
                'week_number': 46,
                'extraction_date': '2025-11-17',
                'extracted_at': datetime.now().isoformat()
            }

            url = f'{SUPABASE_URL}/rest/v1/follower_tracking'
            response = requests.post(url, headers=headers, json=follower_data, timeout=10)

            if response.status_code in [200, 201]:
                print(f'SUCCESS {profile["name"]}: {profile["followers"]:,} followers')
                success_count += 1
            elif response.status_code == 409:
                print(f'WARNING {profile["name"]}: Already exists (409)')
                success_count += 1
            else:
                print(f'ERROR {profile["name"]}: {response.status_code} - {response.text[:100]}')
                error_count += 1

        except Exception as e:
            print(f'ERROR {profile["name"]}: {str(e)}')
            error_count += 1
    else:
        print(f'SKIPPED {profile["name"]}: No follower data available')

print('\n' + '=' * 60)
print(f'Upload Complete: {success_count} successful, {error_count} failed')
print('=' * 60)
