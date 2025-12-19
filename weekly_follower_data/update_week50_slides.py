#!/usr/bin/env python3
"""Update Week 50 PowerPoint slides with new data"""

import json
import re
import os

# Load replacement data
with open('D:/dbi-linkedin-monitor/weekly_follower_data/week50-replacement.json', 'r', encoding='utf-8') as f:
    replacements = json.load(f)

def update_text_in_xml(xml_content, old_text, new_text):
    """Replace text in XML, handling it properly within <a:t> tags"""
    pattern = f'<a:t>{re.escape(old_text)}</a:t>'
    replacement = f'<a:t>{new_text}</a:t>'
    return xml_content.replace(pattern, replacement)

# Update slide 1 (title slide)
print("Updating Slide 1 (title slide)...")
slide1_path = 'D:/dbi-linkedin-monitor/weekly_follower_data/week50-unpacked/ppt/slides/slide1.xml'
with open(slide1_path, 'r', encoding='utf-8') as f:
    slide1_content = f.read()

slide1_content = update_text_in_xml(slide1_content,
    'Week 49 Team Performance Overview',
    'Week 50 Team Performance Overview')

with open(slide1_path, 'w', encoding='utf-8') as f:
    f.write(slide1_content)
print("Slide 1 updated")

# Update slide 2 (highlights slide)
print("\nUpdating Slide 2 (highlights slide)...")
slide2_path = 'D:/dbi-linkedin-monitor/weekly_follower_data/week50-unpacked/ppt/slides/slide2.xml'
with open(slide2_path, 'r', encoding='utf-8') as f:
    slide2_content = f.read()

# Update all the text replacements for slide 2
slide2_content = update_text_in_xml(slide2_content, 'Week 49 Highlights', 'Week 50 Highlights')
slide2_content = update_text_in_xml(slide2_content, '📊 Total Team Growth: +97 Followers', '📊 Total Team Growth: +46 Followers')
slide2_content = update_text_in_xml(slide2_content, '1. Börje Wichert: +30 followers', '1. Marc Oliver Hänig: +16 followers')
slide2_content = update_text_in_xml(slide2_content, '2. Rasmus C. Beck: +24 followers', '2. Rasmus C. Beck: +11 followers')
slide2_content = update_text_in_xml(slide2_content, '3. Marc Oliver Hänig: +9 followers', '3. Joyce Juppien: +6 followers')
slide2_content = update_text_in_xml(slide2_content, '✅ 11 out of 11 team members showed growth', '✅ 10 out of 11 team members showed growth')

with open(slide2_path, 'w', encoding='utf-8') as f:
    f.write(slide2_content)
print("Slide 2 updated")

print("\nAll slides updated successfully!")
print("\nNext: Run update_table_week50.py to update the table data")
