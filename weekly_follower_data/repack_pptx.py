#!/usr/bin/env python3
"""Repack the PowerPoint file from unpacked directory"""

import os
import zipfile
from pathlib import Path

def zipdir(path, ziph):
    """Zip a directory recursively"""
    for root, dirs, files in os.walk(path):
        for file in files:
            file_path = os.path.join(root, file)
            arcname = os.path.relpath(file_path, path)
            ziph.write(file_path, arcname)

# Paths
unpacked_dir = 'D:/dbi-linkedin-monitor/weekly_follower_data/week50-unpacked'
output_file = 'D:/dbi-linkedin-monitor/weekly_follower_data/LinkedIn_Follower_Report_Week50.pptx'

print("Repacking PowerPoint file...")

# Remove old file if exists
if os.path.exists(output_file):
    os.remove(output_file)

# Create new zip file
with zipfile.ZipFile(output_file, 'w', zipfile.ZIP_DEFLATED) as zipf:
    zipdir(unpacked_dir, zipf)

print(f"PowerPoint file created: {output_file}")
print("Done!")
