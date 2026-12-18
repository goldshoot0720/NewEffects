#!/usr/bin/env python3
"""把「暗殺教室」的六人卡司（3年E組うた担五人＋殺せんせー）合併成一個群組。

cast.json 裡已有兩個群組：
  ansatsu      3年E組うた担五人（tools/register-ansatsu-cast.py）
  ansatsuKoro  殺せんせー（tools/register-ansatsu-koro-cast.py）

歌詞 PV 的角色清單是一個群組一個索引，這裡把六人合併成 ansatsuOp，
人物 PV 與播放器的舞者也能整組取用。切圖與頭像沿用原來那幾張，不重複產生。

用法：/usr/bin/python3 tools/register-ansatsu-op-cast.py
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = os.path.join(ROOT, 'assets/ref/cast/cast.json')
GROUP = 'ansatsuOp'
ORDER = ['ansatsu', 'ansatsuKoro']


def main():
    with open(MANIFEST, encoding='utf-8') as f:
        cast = json.load(f)
    if GROUP in cast:
        print(f'cast.json 已有 {GROUP} 群，略過。')
        return
    members = []
    for key in ORDER:
        group = cast.get(key)
        if not group:
            raise SystemExit(f'cast.json 沒有 {key} 群，請先執行 tools/register-ansatsu-cast.py')
        members.extend(group)
    cast[GROUP] = members
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(cast, f, ensure_ascii=False, indent=1)
        f.write('\n')
    for i, m in enumerate(members):
        print(f'  {GROUP}[{i}] {m["name"]}  {m["file"]}')
    print(f'→ cast.json：登錄 {GROUP} {len(members)} 人')


if __name__ == '__main__':
    main()
