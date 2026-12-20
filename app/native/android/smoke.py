"""Tap the native reader controls on the CI emulator and verify the offline story."""
import os
from pathlib import Path
import re
import subprocess
import time
import xml.etree.ElementTree as ET

def adb(*args):
    return subprocess.check_output(["adb", *args], timeout=25)

def find(text):
    for attempt in range(4):
        time.sleep(1)
        adb("shell", "uiautomator", "dump", "/sdcard/current.xml")
        tree = ET.fromstring(adb("exec-out", "cat", "/sdcard/current.xml"))
        for element in tree.iter("node"):
            if element.get("text") == text:
                return list(map(int, re.findall(r"\d+", element.get("bounds"))))
    raise AssertionError(f"No control or heading for {text}")

def tap(text):
    x, y, right, bottom = find(text)
    adb("shell", "input", "tap", str((x + right) // 2), str((y + bottom) // 2))

def screenshot(name):
    target = Path(os.environ["RUNNER_TEMP"]) / "screens" / (name + ".png")
    target.write_bytes(adb("exec-out", "screencap", "-p"))

tap("小說")
find("一百面旗")
tap("下一章")
find("三支熱門車隊")
screenshot("novel")
tap("看漫畫")
find("2 / 16")
find("三支熱門車隊")
screenshot("comic")
tap("書架")
tap("漫畫")
find("2 / 16")
tap("上一頁")
find("一百面旗")

# Returning from the in-app player must leave the same book open.
tap("線上朗讀")
find("返回閱讀")
tap("返回閱讀")
find("一百面旗")
tap("書架")
tap("播放影片")
find("返回片庫")
adb("shell", "input", "keyevent", "KEYCODE_BACK")
find("鋒兄劇場")
