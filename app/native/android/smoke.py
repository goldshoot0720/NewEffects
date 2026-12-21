"""Tap the native reader controls on the CI emulator and verify the offline story."""
import os
from pathlib import Path
import re
import subprocess
import time
import xml.etree.ElementTree as ET

def adb(*args):
    return subprocess.check_output(["adb", *args], timeout=25)

def find(text, index=0):
    for attempt in range(4):
        time.sleep(1)
        adb("shell", "uiautomator", "dump", "/sdcard/current.xml")
        tree = ET.fromstring(adb("exec-out", "cat", "/sdcard/current.xml"))
        matches = [n for n in tree.iter("node") if n.get("text") == text]
        if len(matches) > index:
            return list(map(int, re.findall(r"\d+", matches[index].get("bounds"))))
    raise AssertionError(f"No control or heading for {text}")

def tap(text, index=0):
    x, y, right, bottom = find(text, index)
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
# Both cards are visible side by side in the tablet layout. Check the foreground
# app and native controls even if the runner cannot stream the remote MP4.
for index, title in enumerate(["高考三級資訊處理榜首鋒兄小劇場", "退婚流"]):
    tap("播放影片", index)
    find("返回片庫")
    front = adb("shell", "dumpsys", "activity", "activities").decode()
    assert re.search(r"(?:topResumedActivity|mResumedActivity)[:=].* com\.goldshoot0720\.neweffects\.nativeapp/\S*MovieActivity", front)
    find(title)
    find("影片章節")
    screenshot(f"movie-{index}")
    adb("shell", "input", "keyevent", "KEYCODE_BACK")
    find("鋒兄劇場")
