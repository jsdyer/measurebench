# Measure Bench

[Use Measure Bench](https://coolcode.ca/measurebench/) for transfer-time estimates, storage quantities, energy use and compatible unit conversions. The normal calculator runs entirely in the browser and works without any API key.

<!-- coolcode:guide -->
Bring a speed from Last-Mile Percentile and race a file against a deadline. At 100 Mbps, a 1 GB file takes 80 seconds and misses a one-minute deadline by 20 seconds. The minimum line speed is about 133.33 Mbps at 100% efficiency. Choose “Find the largest file that fits” for the inverse calculation. At 100 Mbps the limit is 750 MB in one minute. Lower the efficiency to model a slowdown. Compare two live answers with links to Wolfram|Alpha. B means bytes and b means bits.
<!-- /coolcode:guide -->

Choose **Convert units** to build a local calculation. Select a category,
enter an amount and choose the two units. **Swap units** reverses the
direction while keeping the amount. **Convert** fills the calculator
and shows the working. The optional external lookup remains a separate action.

## Try your speed

[Simulate a 100 Mbps download](https://coolcode.ca/measurebench/#download-mbps=100) or [test a connection](https://coolcode.ca/lastmilepercentile/). The race and local calculator start with 1 decimal GB at the imported rate. Each then has its own controls. The race starts at 100% useful throughput because the visitor supplied a speed, which may already account for overhead. The time difference uses file size in megabits divided by the effective Mbps, less the available seconds. Actual conditions can vary.

Last-Mile passes a single field in a URL fragment, such as `#upload-mbps=20`. The browser replaces the fragment with `#race`. Rates from 0.0001 to 100,000 Mbps with up to six decimal places can be handed to Slow Web. Copied links can reveal the rate to recipients. No measurement, download or third-party request starts from a speed link.

## What it understands

- `100 GB at 100 Mbps`, `transfer 1 TiB at 110 MB/s`
- `1 TB to GiB`, `72 F to C`, `120 square feet to m2`
- `1500 W for 8 hours at 0.15 CAD/kWh`
- Length, area, mass, volume, time, power, energy, speed and temperature. Unusual units include smoots, hands and nautical miles.

This is a deliberately explicit grammar, not an AI interpreter. It never evaluates JavaScript or general mathematical expressions. Unknown units and incompatible dimensions produce explanations. A plain cup or gallon is ambiguous; use `US cup`, `metric cup`, `US gallon` or `imperial gallon`. Decimal points are supported; commas mean thousands separators. Units are based on exact SI/international definitions and displayed answers are rounded to ten significant digits.

## Optional Wolfram answers

Click **Ask Wolfram** to send only the current question to the shared CoolCode Worker at `POST /api/measurebench/answer`. This never happens automatically after a local-parser failure. The proxy uses the existing Cloudflare secret `WOLFRAM_APP_ID`. It enforces 50 attempts per UTC day and 1,000 per calendar month in D1. Repeated and unsuccessful attempts count. It bypasses caches and stores no question, query hash or answer. Each live result includes a direct result link, including the comparison on this page. The local calculator remains available at the limit. Never put the key in this repository or browser code.

The Worker is maintained centrally; the public endpoint is in `web/config.json`. Query limit: 300 characters. The interface cancels obsolete requests and prevents an older answer from appearing under a changed question. Do not include private information in external queries.

## Privacy

Local inputs stay in tab memory, with no localStorage, history or query-string persistence. The optional external button sends the query to CoolCode and Wolfram. Opening a result link passes the question directly to the Wolfram website. CoolCode's standard page-open counter receives the tool ID, not calculator text. Copy uses the browser clipboard on request.

## Expand or customize

Edit `web/config.json` to add or reorder example buttons; each has `label` and `query`. Examples do not constrain valid inputs. Add an extra example such as `327.5 nautical miles to km`, run the checks below, then push to `main` to publish. Add unit definitions/aliases in `web/model.mjs`; keep dimensions explicit and add numerical tests for conversion factors and offsets. No data refresh is required and no scheduled collector/watchdog freshness probe is needed.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
```

GitHub Actions also exercises Chromium at a project subpath and a 390px viewport. The main branch deploys `dist/` to GitHub Pages after checks; PRs never publish. `dist/` is generated and untracked. API availability is independently observable from the optional answer button; local tests mock that service.

## References

- [NIST SI units](https://www.nist.gov/pml/owm/metric-si/si-units)
- [NIST binary prefixes](https://physics.nist.gov/cuu/Units/binary.html)
- [Wolfram Short Answers API](https://products.wolframalpha.com/short-answers-api/documentation)

This calculator provides practical estimates. It does not model changing network throughput, appliance duty cycles, tiered electricity tariffs or engineering tolerances.

## Ready-to-use example

[How Long Will a 10 GB Upload Take at 20 Mbps?](https://coolcode.ca/measurebench/upload-time.html) opens this scenario in the same tool. A 10 GB file contains 80 billion bits in decimal units. At 20 Mbps it takes about 1 hour, 6 minutes and 40 seconds before overhead. Change the file size, upload speed or useful throughput percentage to estimate your transfer.

## Try a deadline or compare two Wolfram answers

The transfer race runs locally. It compares decimal file sizes, useful throughput and a deadline from dial-up to fibre. Preparing a check only fills the editable Wolfram question. The 12 starting questions in web/config.json cover space, engineering, maths and everyday measurements. Change a number and choose Ask Wolfram to send it. Keep one answer in page memory for comparison. Each request uses the shared quota. The on-screen comparison clears when you leave the page. Never enter private information.
