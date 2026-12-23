"""Local preview with HTTP byte ranges so the promo videos can seek before loading fully."""
import os
import re
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Preview(SimpleHTTPRequestHandler):
    def send_head(self):
        self.remaining = None
        path = Path(self.translate_path(self.path))
        if not path.is_file() or path.suffix.lower() not in ('.webm', '.mp4', '.mp3', '.m4a'):
            return super().send_head()
        match = re.fullmatch(r'bytes=(\d+)-(\d*)', self.headers.get('Range', ''))
        if not match:
            return super().send_head()
        size = path.stat().st_size
        first = int(match[1])
        last = min(int(match[2]), size - 1) if match[2] else size - 1
        if first > last:
            self.send_response(416)
            self.send_header('Content-Range', 'bytes */%d' % size)
            self.end_headers()
            return None
        data = path.open('rb')
        data.seek(first)
        self.remaining = last - first + 1
        self.send_response(206)
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Type', self.guess_type(str(path)))
        self.send_header('Content-Range', 'bytes %d-%d/%d' % (first, last, size))
        self.send_header('Content-Length', str(self.remaining))
        self.end_headers()
        return data

    def copyfile(self, source, outputfile):
        try:
            if self.remaining is None:
                return super().copyfile(source, outputfile)
            while self.remaining:
                block = source.read(min(65536, self.remaining))
                if not block:
                    break
                outputfile.write(block)
                self.remaining -= len(block)
        except (BrokenPipeError, ConnectionResetError):
            pass  # The browser switched clips or requested a new position.


if __name__ == '__main__':
    os.chdir(Path(__file__).resolve().parents[1])
    with ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), Preview) as server:
        server.serve_forever()
