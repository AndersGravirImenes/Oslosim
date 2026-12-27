#!/bin/sh
# Run by Xcode on every build: copies the game into the app, the whole city included. Nothing here is a second copy to keep up to date
set -e
FROM="$SRCROOT/.."; TO="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/game"; mkdir -p "$TO"
rsync -a --delete --delete-excluded --include='/*.js' --include='/index.html' --include='/privacy.html' --include='/manifest.webmanifest' --include='/THIRD_PARTY.md' \
  --include='/data/***' --include='/fonts/***' --include='/icons/***' --exclude='*' "$FROM/" "$TO/"
rm -f "$TO/sw.js" # the copy for the web page; the app has all the files already
/usr/bin/python3 "$FROM/tools/files.py" "$TO/files.txt" # what is in the app, for Update.swift
