import requests
import os
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv('SUPABASE_URL')
SUPABASE_ANON_KEY = os.getenv('SUPABASE_ANON_KEY')

headers = {
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': f'Bearer {SUPABASE_ANON_KEY}',
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
}

# Week 46 data - CORRECT FORMAT (11 summary rows, one per profile)
week_46_data = [
    {
        "manager_id": "boerje-wichert",
        "week": "KW 46",
        "followers": 1793,
        "post_topic": "4 posts this week",
        "post_link": "https://www.linkedin.com/in/boerje-wichert/",
        "likes": 413,
        "comments": 60,
        "shares": 19,
        "post_type": "Mixed",
        "ctr": 0,
        "complete_post": "Börje Wichert posted 4 times in Week 46 with 492 total engagement"
    },
    {
        "manager_id": "claudia-beckmann",
        "week": "KW 46",
        "followers": 363,
        "post_topic": "2 posts this week",
        "post_link": "https://www.linkedin.com/in/claudia-beckmann/",
        "likes": 28,
        "comments": 0,
        "shares": 1,
        "post_type": "Mixed",
        "ctr": 0,
        "complete_post": "Claudia Beckmann posted 2 times in Week 46 with 29 total engagement"
    },
    {
        "manager_id": "dominik-bartz",
        "week": "KW 46",
        "followers": 1123,
        "post_topic": "1 post this week",
        "post_link": "https://www.linkedin.com/in/dominik-bartz/",
        "likes": 48,
        "comments": 5,
        "shares": 3,
        "post_type": "Text",
        "ctr": 0,
        "complete_post": "Dominik Bartz posted 1 time in Week 46 with 56 total engagement"
    },
    {
        "manager_id": "joyce-juppien",
        "week": "KW 46",
        "followers": 922,
        "post_topic": "1 post this week",
        "post_link": "https://www.linkedin.com/in/joyce-juppien/",
        "likes": 35,
        "comments": 0,
        "shares": 0,
        "post_type": "Text",
        "ctr": 0,
        "complete_post": "Joyce Juppien posted 1 time in Week 46 with 35 total engagement"
    },
    {
        "manager_id": "klaus-wulfert",
        "week": "KW 46",
        "followers": 444,
        "post_topic": "1 post this week",
        "post_link": "https://www.linkedin.com/in/klaus-wulfert/",
        "likes": 12,
        "comments": 0,
        "shares": 0,
        "post_type": "Text",
        "ctr": 0,
        "complete_post": "Klaus Wulfert posted 1 time in Week 46 with 12 total engagement"
    },
    {
        "manager_id": "marc-oliver-haenig",
        "week": "KW 46",
        "followers": 3583,
        "post_topic": "1 post this week",
        "post_link": "https://www.linkedin.com/in/marc-oliver-haenig/",
        "likes": 34,
        "comments": 1,
        "shares": 0,
        "post_type": "Text",
        "ctr": 0,
        "complete_post": "Marc Oliver Hänig posted 1 time in Week 46 with 35 total engagement"
    },
    {
        "manager_id": "rasmus-c-beck",
        "week": "KW 46",
        "followers": 7680,
        "post_topic": "1 post this week",
        "post_link": "https://www.linkedin.com/in/rasmus-c-beck/",
        "likes": 204,
        "comments": 5,
        "shares": 8,
        "post_type": "Text",
        "ctr": 0,
        "complete_post": "Rasmus C. Beck posted 1 time in Week 46 with 217 total engagement"
    },
    {
        "manager_id": "sabine-rottmann",
        "week": "KW 46",
        "followers": 1101,
        "post_topic": "No activity",
        "post_link": "https://www.linkedin.com/in/sabine-rottmann/",
        "likes": 0,
        "comments": 0,
        "shares": 0,
        "post_type": "Estimated entry",
        "ctr": 0,
        "complete_post": "No activity this week"
    },
    {
        "manager_id": "niklas-becker",
        "week": "KW 46",
        "followers": 2060,
        "post_topic": "No activity",
        "post_link": "https://www.linkedin.com/in/niklas-becker/",
        "likes": 0,
        "comments": 0,
        "shares": 0,
        "post_type": "Estimated entry",
        "ctr": 0,
        "complete_post": "No activity this week"
    },
    {
        "manager_id": "jan-tiemann",
        "week": "KW 46",
        "followers": 1719,
        "post_topic": "No activity",
        "post_link": "https://www.linkedin.com/in/jan-tiemann/",
        "likes": 0,
        "comments": 0,
        "shares": 0,
        "post_type": "Estimated entry",
        "ctr": 0,
        "complete_post": "No activity this week"
    },
    {
        "manager_id": "tatenda-kondo",
        "week": "KW 46",
        "followers": 0,  # Profile was inaccessible
        "post_topic": "No activity",
        "post_link": "https://www.linkedin.com/in/tatenda-kondo/",
        "likes": 0,
        "comments": 0,
        "shares": 0,
        "post_type": "Estimated entry",
        "ctr": 0,
        "complete_post": "No activity this week"
    }
]

print('Uploading Week 46 Data - CORRECT FORMAT')
print('=' * 60)
print(f'Uploading {len(week_46_data)} profile summaries for Week 46...')
print('')

url = f'{SUPABASE_URL}/rest/v1/linkedin_data'
response = requests.post(url, headers=headers, json=week_46_data, timeout=10)

if response.status_code in [200, 201]:
    print('SUCCESS: Week 46 data uploaded!')
    print('')
    print('Summary:')
    for profile in week_46_data:
        manager = profile['manager_id']
        followers = profile['followers']
        total_eng = profile['likes'] + profile['comments'] + profile['shares']
        print(f'  {manager}: {followers:,} followers, {total_eng} engagement')

    print('')
    print('=' * 60)
    print('Dashboard should now show Week 46 at: https://dbilpd.netlify.app')
    print('Total database records: 33 (KW 43: 11, KW 45: 11, KW 46: 11)')
else:
    print(f'ERROR: {response.status_code}')
    print(response.text)
