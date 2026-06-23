#!/usr/bin/env python3
import os
import shutil
import glob

# Destination folders
FOLDERS = {
    'Images': ['*.jpg', '*.jpeg', '*.gif'],
    'Documents': ['*.txt'],
    'Videos': ['*.mp4']
}

def organize_files():
    workspace = os.path.dirname(os.path.abspath(__file__))
    moved_count = 0

    print("Scanning for files to organize...")
    
    for folder, patterns in FOLDERS.items():
        dest_dir = os.path.join(workspace, folder)
        
        # Ensure the destination folder exists
        os.makedirs(dest_dir, exist_ok=True)
        
        for pattern in patterns:
            # Match files in the current folder only (non-recursive)
            search_path = os.path.join(workspace, pattern)
            matching_files = glob.glob(search_path)
            
            for file_path in matching_files:
                if os.path.isfile(file_path):
                    filename = os.path.basename(file_path)
                    dest_path = os.path.join(dest_dir, filename)
                    try:
                        shutil.move(file_path, dest_path)
                        print(f"Moved: {filename} -> {folder}/")
                        moved_count += 1
                    except Exception as e:
                        print(f"Error moving {filename}: {e}")
                        
    if moved_count == 0:
        print("No files matching the specified extensions (.jpg, .jpeg, .gif, .txt, .mp4) were found to organize.")
    else:
        print(f"Successfully organized {moved_count} file(s).")

if __name__ == "__main__":
    organize_files()
