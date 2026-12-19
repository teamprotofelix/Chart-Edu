"""Install a synthetic older app shell, update and verify the new shell offline."""
import threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright,expect

class Server(SimpleHTTPRequestHandler):
    old=True
    def log_message(self,*args):
        pass
    def do_GET(self):
        if self.path=='/sw.js' and self.old:
            raw=Path('sw.js').read_bytes().replace(b'CACHE=PREFIX+',b'CACHE=PREFIX+"prior-"+')
            self.send_response(200)
            self.send_header('Content-Type','application/javascript')
            self.send_header('Content-Length',str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
        else:
            super().do_GET()

with ThreadingHTTPServer(('127.0.0.1',0),Server) as http, sync_playwright() as pw:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    base='http://127.0.0.1:'+str(http.server_port)+'/#/replay'
    browser=pw.chromium.launch()
    context=browser.new_context()
    p=context.new_page()
    p.goto(base)
    p.wait_for_function('!!navigator.serviceWorker.controller')
    assert 'prior-' in p.evaluate('caches.keys()')[0]
    p.locator('#replay').get_by_text('훈련 시작',exact=True).first.click()
    expect(p.locator('#replay aside')).to_be_visible()
    key=p.evaluate("Object.keys(localStorage).find(k=>k.startsWith('chart-atlas.replay.1.'))")
    assert p.eval_on_selector("#home-update","n=>n.hidden")
    Server.old=False
    p.evaluate('async()=>{const r=await navigator.serviceWorker.ready;await r.update()}')
    p.wait_for_function('async()=>!!(await navigator.serviceWorker.getRegistration()).waiting')
    p.wait_for_function("!document.getElementById('home-update').hidden")
    p.close()
    p=context.new_page()
    p.goto(base)
    p.wait_for_function('async()=>{const list=await caches.keys();return list.length===1&&!list[0].includes("prior-")}')
    context.set_offline(True)
    p.reload()
    assert p.evaluate('key=>!!localStorage.getItem(key)',key)
    p.locator('#replay').get_by_text('이어서 하기',exact=False).click()
    expect(p.locator('#replay aside')).to_be_visible()
    browser.close()
    http.shutdown()
    print('PASS Chromium service worker install, waiting, activation, offline resume')
