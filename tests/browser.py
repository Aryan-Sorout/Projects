from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path="/usr/bin/chromium", args=["--no-sandbox"]
    )
    page = browser.new_page(viewport={"width": 1440, "height": 960})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(5000)
    page.goto("http://127.0.0.1:8172")
    page.wait_for_selector(".metrics", timeout=5000)
    page.screenshot(path="preview.png", full_page=True)
    for width in (1440, 390):
        page.set_viewport_size({"width": width, "height": 900})
        for item in [
            "fraud",
            "churn",
            "retail",
            "jobs",
            "blink",
            "risk",
            "ipl",
            "ask",
            "match",
            "coach",
        ]:
            page.locator('a[href="#' + item + '"]').click()
            page.wait_for_selector('nav a.on[href="#' + item + '"]', timeout=4000)
            page.wait_for_selector(".metrics,form", timeout=3500)
            print(
                width,
                item,
                page.locator("h1").inner_text(),
                page.evaluate("document.documentElement.scrollWidth"),
            )
            for select in page.locator(".controls select").all():
                select.select_option(index=1)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    from pathlib import Path

    page = browser.new_page()
    page.set_content(Path("Fieldwork.html").read_text())
    page.locator('a[href="#risk"]').click()
    page.wait_for_selector("svg")
    assert not errors, errors
    browser.close()
