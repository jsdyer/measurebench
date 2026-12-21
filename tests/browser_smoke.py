"""Exercise the built starter at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch()
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                page.wait_for_selector("#result h2")
                assert "2 hours" in page.locator("#result").inner_text()
                assert "13 minutes" in page.locator("#result").inner_text()
                page.click("#open-picker")
                page.select_option("#dimension", "length")
                page.select_option("#from-unit", "km")
                page.select_option("#to-unit", "m")
                page.fill("#amount", "2")
                page.click("#reverse")
                page.click("#unit-picker button:not(#reverse)")
                assert page.input_value("#query") == "2 m to km"
                assert "0.002 km" in page.inner_text("#result")
                page.locator("#query").fill("1 TB to GiB")
                page.get_by_role("button", name="Calculate locally").click()
                assert "931.3225746 GiB" in page.locator("#result").inner_text()
                page.locator("#query").fill("2 cups to mL")
                page.get_by_role("button", name="Calculate locally").click()
                assert "ambiguous" in page.locator("#result").inner_text()
                page.locator("#query").fill('<img src=x onerror="alert(1)">')
                page.get_by_role("button", name="Calculate locally").click()
                assert page.locator("img").count() == 0
                page.route("**/api/measurebench/answer", lambda route: route.fulfill(status=200, content_type="application/json", body='{"answer":"A safe test answer","source":"Wolfram Alpha","cached":false}'))
                page.locator("#query").fill("a complicated question")
                page.get_by_role("button", name="Ask Wolfram").click()
                page.wait_for_function("document.getElementById('remote-answer').textContent === 'A safe test answer'")
                assert "Live answer" in page.locator("#remote-status").inner_text()
                href = page.locator("#remote-credit a").get_attribute("href")
                assert href == "https://www.wolframalpha.com/input?i=a+complicated+question"
                assert "noreferrer" in page.locator("#remote-credit a").get_attribute("rel")
                page.click('#pin-result')
                page.get_by_role("button", name="Heater energy", exact=True).click()
                assert "12 kWh" in page.locator("#result").inner_text()
                page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
                page.get_by_text('Wi-Fi wavelength',exact=True).click()
                assert '2.4 GHz' in page.input_value('#external-query')
                assert page.inner_text('#remote-answer') == ''
                assert 'A safe test answer' in page.inner_text('#saved-answer')
                assert page.locator('#remote-credit').is_hidden()
                assert page.locator('#saved-answer a').get_attribute('href') == href
                page.click('#clear-pin')
                assert page.locator('#saved-answer a').count() == 0
                page.fill('#external-query', '1+2 & 2#3')
                page.click('#wolfram')
                page.locator('#remote-credit a').wait_for()
                assert page.locator('#remote-credit a').get_attribute('href').endswith('?i=1%2B2+%26+2%233')
                page.evaluate("window.dispatchEvent(new Event('pagehide'))")
                assert page.inner_text('#remote-answer') == ''
                page.fill('#minutes','0')
                assert page.is_disabled('#check-race')
                page.fill('#minutes','5')
                page.click('#check-race')
                assert '5 minutes' in page.input_value('#external-query')
                assert page.locator('#race-rows progress').count()==6
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
                page.goto(f'http://127.0.0.1:{server.server_port}/example-tool/#download-mbps=100')
                page.wait_for_function("location.hash === '#race'")
                assert '1 minute, 20 seconds' in page.inner_text('#finish')
                assert '20 seconds late' in page.inner_text('#finish')
                assert page.input_value('#speed') == '100'
                assert page.input_value('#useful') == '100'
                assert page.input_value('#query') == '1 GB at 100 Mbps'
                assert page.input_value('#external-query') == ''
                assert page.get_attribute('#slow-link', 'href').endswith('/slowweb/#download-mbps=100')
                assert '133.333 Mbps' in page.inner_text('#minimum')
                page.click('#limit-mode')
                assert '750 MB' in page.inner_text('#finish') and 'MiB' in page.inner_text('#finish')
                assert page.locator('#size').is_hidden()
                page.fill('#useful', '0')
                assert not page.inner_text('#finish') and page.is_disabled('#check-race')
                page.fill('#useful', '80')
                assert '600 MB' in page.inner_text('#finish')
                assert '80 Mbps useful' in page.inner_text('#minimum')
                page.click('#limit-mode')
                assert page.input_value('#size') == '1'
                page.fill('#useful', '100')
                page.fill('#minutes', '2')
                assert '40 seconds early' in page.inner_text('#finish')
                page.fill('#useful', '50')
                assert '40 seconds late' in page.inner_text('#finish')
                page.goto(f'http://127.0.0.1:{server.server_port}/example-tool/#upload-mbps=27.25')
                page.wait_for_function("location.hash === '#race'")
                assert 'upload' in page.inner_text('#finish')
                assert page.input_value('#speed') == '27.25'
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.goto(f'http://127.0.0.1:{server.server_port}/example-tool/#upload-mbps=-1')
                page.wait_for_function("location.hash === '#race'")
                assert 'invalid' in page.inner_text('#speed-note')
                assert not page.inner_text('#finish')
                assert page.is_disabled('#check-race')
                assert not errors, errors
                # Exercise the direct search landing page in a fresh browser context.
                case_page = browser.new_page(viewport={'width': 390, 'height': 844})
                case_page.route('https://**/*', lambda route: route.abort())
                case_page.goto(f'http://127.0.0.1:{server.server_port}/example-tool/upload-time.html')
                case_page.wait_for_function("() => {const q=s=>document.querySelector(s);return q('#query').value==='10 GB at 20 Mbps' && q('#result code') !== null;}")
                assert case_page.locator('link[rel="canonical"]').get_attribute('href') == 'https://coolcode.ca/measurebench/upload-time.html'
                assert case_page.locator('h1').inner_text() in case_page.title()
                assert case_page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                browser.close()
            print("Browser checks passed: conversions, errors, explicit external answers, safe text and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
