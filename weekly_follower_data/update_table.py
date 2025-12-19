#!/usr/bin/env python3
"""Update the Week 49 table with correct values"""

import re

# Week 49 data (sorted by current followers descending)
week49_data = {
    'Rasmus C. Beck': {'week49': '7,733', 'week48': '7,709', 'change': '+24'},
    'Marc Oliver Hänig': {'week49': '3,619', 'week48': '3,610', 'change': '+9'},
    'Niklas Becker': {'week49': '2,085', 'week48': '2,079', 'change': '+6'},
    'Börje Wichert': {'week49': '1,845', 'week48': '1,815', 'change': '+30'},
    'Jan Tiemann': {'week49': '1,738', 'week48': '1,732', 'change': '+6'},
    'Dominik Bartz': {'week49': '1,143', 'week48': '1,134', 'change': '+9'},
    'Sabine Rottmann': {'week49': '1,102', 'week48': '1,101', 'change': '+1'},
    'Joyce Juppien': {'week49': '938', 'week48': '933', 'change': '+5'},
    'Klaus Wulfert': {'week49': '447', 'week48': '446', 'change': '+1'},
    'Claudia Beckmann': {'week49': '371', 'week48': '366', 'change': '+5'},
    'Tatenda Kondo': {'week49': '241', 'week48': '240', 'change': '+1'},
}

def update_table_row(content, name, data):
    """Update a single row in the table"""
    # Find the row for this person
    # Pattern: name followed by three cells (week49, week48, change)
    pattern = rf'(<a:t>{re.escape(name)}</a:t>.*?)<a:t>([^<]+)</a:t>(.*?)<a:t>([^<]+)</a:t>(.*?)<a:t>([^<]+)</a:t>'
    match = re.search(pattern, content, re.DOTALL)

    if not match:
        print(f"Warning: Could not find row for {name}")
        return content

    # Replace the values
    before = match.group(1)
    week49_text = data['week49']
    between1 = match.group(3)
    week48_text = data['week48']
    between2 = match.group(5)
    change_text = data['change']

    replacement = f"{before}<a:t>{week49_text}</a:t>{between1}<a:t>{week48_text}</a:t>{between2}<a:t>{change_text}</a:t>"
    content = content[:match.start()] + replacement + content[match.end():]

    print(f"Updated {name}: {week49_text} | {week48_text} | {change_text}")
    return content

# Read the file
with open('D:/dbi-linkedin-monitor/weekly_follower_data/week49-unpacked/ppt/slides/slide3.xml', 'r', encoding='utf-8') as f:
    content = f.read()

print("Updating table rows...")
# Update each row
for name, data in week49_data.items():
    content = update_table_row(content, name, data)

# Write back
with open('D:/dbi-linkedin-monitor/weekly_follower_data/week49-unpacked/ppt/slides/slide3.xml', 'w', encoding='utf-8') as f:
    f.write(content)

print("\nTable updated successfully!")
