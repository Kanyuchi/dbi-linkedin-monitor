#!/usr/bin/env python3
"""Update the Week 50 table with correct values"""

import re

# Week 50 data (sorted by current followers descending)
week50_data = {
    'Rasmus C. Beck': {'week50': '7,744', 'week49': '7,733', 'change': '+11'},
    'Marc Oliver Hänig': {'week50': '3,635', 'week49': '3,619', 'change': '+16'},
    'Niklas Becker': {'week50': '2,089', 'week49': '2,085', 'change': '+4'},
    'Börje Wichert': {'week50': '1,837', 'week49': '1,845', 'change': '-8'},
    'Jan Tiemann': {'week50': '1,742', 'week49': '1,738', 'change': '+4'},
    'Dominik Bartz': {'week50': '1,147', 'week49': '1,143', 'change': '+4'},
    'Sabine Rottmann': {'week50': '1,102', 'week49': '1,102', 'change': '0'},
    'Joyce Juppien': {'week50': '944', 'week49': '938', 'change': '+6'},
    'Klaus Wulfert': {'week50': '448', 'week49': '447', 'change': '+1'},
    'Claudia Beckmann': {'week50': '376', 'week49': '371', 'change': '+5'},
    'Tatenda Kondo': {'week50': '244', 'week49': '241', 'change': '+3'},
}

def update_table_row(content, name, data):
    """Update a single row in the table"""
    # Find the row for this person
    # Pattern: name followed by three cells (week50, week49, change)
    pattern = rf'(<a:t>{re.escape(name)}</a:t>.*?)<a:t>([^<]+)</a:t>(.*?)<a:t>([^<]+)</a:t>(.*?)<a:t>([^<]+)</a:t>'
    match = re.search(pattern, content, re.DOTALL)

    if not match:
        print(f"Warning: Could not find row for {name}")
        return content

    # Replace the values
    before = match.group(1)
    week50_text = data['week50']
    between1 = match.group(3)
    week49_text = data['week49']
    between2 = match.group(5)
    change_text = data['change']

    replacement = f"{before}<a:t>{week50_text}</a:t>{between1}<a:t>{week49_text}</a:t>{between2}<a:t>{change_text}</a:t>"
    content = content[:match.start()] + replacement + content[match.end():]

    print(f"Updated {name}: {week50_text} | {week49_text} | {change_text}")
    return content

# Read the file
with open('D:/dbi-linkedin-monitor/weekly_follower_data/week50-unpacked/ppt/slides/slide3.xml', 'r', encoding='utf-8') as f:
    content = f.read()

print("Updating table rows...")
# Update each row
for name, data in week50_data.items():
    content = update_table_row(content, name, data)

# Write back
with open('D:/dbi-linkedin-monitor/weekly_follower_data/week50-unpacked/ppt/slides/slide3.xml', 'w', encoding='utf-8') as f:
    f.write(content)

print("\nTable updated successfully!")
