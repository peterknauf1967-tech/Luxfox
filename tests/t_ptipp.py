import asyncio, pathlib
from playwright.async_api import async_playwright
BASE = pathlib.Path(__file__).resolve().parent.parent / "apps" / "apps"
apps = ["auswanderer-checkliste", "visum-tracker", "esim-finder", "grab-taxi-schaetzer",
        "gebuehren-vergleich", "krankenversicherung-vergleich", "thai-zahlen"]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 400, "height": 900})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        for a in apps:
            await pg.goto((BASE / f"{a}.html").as_uri())
            await pg.wait_for_timeout(600)
            t = await pg.eval_on_selector_all(".ptipp a", "els=>els.map(e=>e.textContent+' | '+e.href)")
            bl = await pg.eval_on_selector_all(".blend", "els=>els.map(e=>e.innerText.replace(/\\n/g,' '))")
            print(a, t, bl[:1])
        for a, f in [("auswanderer-checkliste", "/tmp/ptipp.png"), ("esim-finder", "/tmp/esim.png")]:
            await pg.goto((BASE / f"{a}.html").as_uri())
            await pg.wait_for_timeout(500)
            await pg.screenshot(path=f, full_page=True)
        print("ERR", errs)
        await b.close()

asyncio.run(main())
