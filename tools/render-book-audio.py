"""Run at site root with Python 3.10+, edge-tts, ffmpeg, Node. One MP3 per page."""
import argparse, asyncio, hashlib, html, json, re, subprocess
from pathlib import Path

ROOT = Path('.zwork/book-voice')
ROOT.mkdir(exist_ok=True, parents=True)
VOICES = {'zh-TW':'zh-TW-HsiaoChenNeural', 'ja':'ja-JP-NanamiNeural',
          'yue':'zh-HK-HiuMaanNeural', 'en':'en-US-JennyNeural'}
BOOKS = json.loads(subprocess.check_output(['node','tools/book-script.cjs']))

def spoken(lang, text):
    if lang == 'zh-TW':
        return (text.replace('C(4, 2) = 6', '四選二等於六')
                .replace('祢', '你').replace('祂', '他'))
    # Use the same Japanese name readings as the original cast.
    if lang == 'ja':
        return (text.replace('鋒兄','フォン').replace('芷萱','ジーシュエン')
                .replace('小毛','シャオマオ').replace('江さん','ジャンさん').replace('高一','高校一年'))
    if lang == 'yue':
        return text.replace('祢','你').replace('祂','佢')
    if lang == 'en':
        return re.sub(r'\bNTU\b', 'N T U', text)
    return text

def clip(lang, text):
    text = spoken(lang, text)
    return ROOT / hashlib.sha256((VOICES[lang]+'\n'+text).encode()).hexdigest()[:24]

def words(s):
    return re.sub(r'[\W_]', '', html.unescape(s)).lower()

async def generate(lang, text, name):
    import edge_tts
    target = clip(lang, text)
    if target.with_suffix('.mp3').exists() and target.with_suffix('.json').exists():
        return
    text = spoken(lang, text)
    speech = edge_tts.Communicate(text, VOICES[lang], boundary='SentenceBoundary')
    content, events = bytearray(), []
    async for chunk in speech.stream():
        if chunk['type']=='audio':
            content.extend(chunk['data'])
        elif chunk['type']=='SentenceBoundary':
            events.append(chunk)
    transcript=''.join(e['text'] for e in events)
    if len(content)<2500 or not events:
        raise ValueError('missing audio or timings')
    if words(transcript)!=words(text):
        raise ValueError('script mismatch '+repr((words(transcript)[-38:],words(text)[-38:])))
    target.with_suffix('.json').write_text(json.dumps(events, ensure_ascii=False))
    target.with_suffix('.tmp').write_bytes(content)
    target.with_suffix('.tmp').replace(target.with_suffix('.mp3'))
    print('ok', name, len(content), flush=True)

def stem(b):
    return b['id']+'-'+b['format']+'-'+b['lang']


async def synthesize_page(book, number):
    name = stem(book)+'-'+str(number)
    for attempt in range(4):
        try:
            timeout = 210 if book['format'] == 'novel' else 60
            await asyncio.wait_for(generate(book['lang'],book['pages'][number-1],name),timeout)
            return
        except Exception as exc:
            if attempt == 3:
                raise
            print('retry',name,attempt,type(exc).__name__,flush=True)
            await asyncio.sleep(1+attempt*3)


def sentence_cues(lang, text, events):
    # One list per printed paragraph/panel. Match sequentially, including
    # repeated dialogue, while keeping the original characters and punctuation.
    cues, cursor = [], 0
    for line in text.splitlines():
        normalized = words(spoken(lang, line))
        block, start, consumed = [], 0, 0
        while consumed < len(normalized):
            event = events[cursor]
            phrase = words(event['text'])
            if not phrase or not normalized.startswith(phrase, consumed):
                raise ValueError(f'Unmatched sentence in {line[:24]!r}')
            # JavaScript indexes text by UTF-16 code units.
            block.append([len(line[:start].encode('utf-16-le')) // 2, event['offset'] / 1e7])
            cursor += 1
            consumed += len(phrase)
            if consumed == len(normalized):
                break
            # Map the spoken name readings back to their printed spelling.
            while start < len(line) and len(words(spoken(lang, line[:start]))) < consumed:
                start += 1
            while start < len(line) and line[start] in '。！？…」』”’.,!?、， \t':
                start += 1
        if not block:
            raise ValueError('Missing narration for a block')
        cues.append(block)
    if cursor != len(events):
        raise ValueError('Unmatched recording tail')
    return cues


def export_page(book, number):
    text = book['pages'][number-1]
    lang = book['lang']
    target = clip(lang, text)
    source = target.with_suffix('.mp3')
    events = json.loads(target.with_suffix('.json').read_text())
    if words(''.join(e['text'] for e in events)) != words(spoken(lang, text)):
        raise ValueError(f'{stem(book)} page {number} transcript mismatch')
    seconds = float(subprocess.check_output(['ffprobe','-v','error','-show_entries',
                    'format=duration','-of','csv=p=0',source]))
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',source,'-f','null','-'],check=True)
    end = (events[-1]['offset'] + events[-1]['duration']) / 1e7
    if abs(seconds - end) > 1:
        raise ValueError(f'{stem(book)} page {number} incomplete recording')
    folder = Path('theater') / book['id'] / 'reading' / book['format'] / lang
    folder.mkdir(parents=True, exist_ok=True)
    data = source.read_bytes()
    path = folder / f'{number:02}.mp3'
    if not path.exists() or path.read_bytes() != data:
        path.write_bytes(data)
    return {'duration':seconds,'hash':hashlib.sha256(data).hexdigest()[:16],
            'cues':sentence_cues(lang, text, events)}

async def assemble(cached):
    index = {}
    # Finish both novels and both comics on one page before proceeding.
    # The 16-page rally drops out for the last two pages of the 18-page story.
    for language in dict.fromkeys(b['lang'] for b in BOOKS):
        editions = [b for b in BOOKS if b['lang'] == language]
        for number in range(1, max(len(b['pages']) for b in editions)+1):
            count = 0
            for book in editions:
                if number > len(book['pages']):
                    continue
                languages = index.setdefault(book['format'],{}).setdefault(book['id'],{})
                entry = languages.setdefault(language, {'pages':[], 'script':book['hash']})
                if not cached:
                    await synthesize_page(book,number)
                entry['pages'].append(export_page(book,number))
                count += 1
            print(language,'page',number,count,'recordings checked',flush=True)
    manifest = '// Generated from each reading edition by tools/render-book-audio.py\n'
    manifest += 'globalThis.BookAudio = '+json.dumps(index)+'\n'
    temp = ROOT / 'book-audio.js'
    temp.write_text(manifest)
    temp.replace('theater/book-audio.js')

if __name__=='__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--cached',action='store_true',help='Only assemble verified cached pages')
    args = cli.parse_args()
    asyncio.run(assemble(args.cached))
