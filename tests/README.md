# Main draw verification

Run from the repository root with Node 22+ using `node --test tests/prizes.test.cjs`.
For the offline browser test install Python 3.11+, Playwright and its Chromium browser, then run `python tests/browser.py`. Set CHROMIUM_BIN for a custom executable. The test serves local files under the site's CSP, blocks external feeds and supplies recognized text directly. It tests the OCR handoff, not camera or OCR accuracy.

## Evidence for standard estimates

DLB publishes tables for Ada Kotipathi, Shanida, Lagna Wasana, Supiri Dhana Sampatha, Super Ball, Kapruka, Waasi, Sasiri and Jaya Sampatha at https://www.dlb.lk/lottery/en .

NLB examples below are independent result archives, not a guarantee by the board. Draw pages follow https://lotteryresults.lk/results/ayubo/draw-81/ with the slug and number substituted.

| Slug | Reference draw | Important distinction |
| --- | --- | --- |
| ada-sampatha | 993 | Suffix rules also cross-checked at https://lottoshow.org/lottery/ada-sampatha |
| ayubo | 81 | Letter plus prefix and suffix tiers differ |
| dhana-nidhanaya | 2430 | Special letters excluded |
| govisetha | 4657 | Combined letter tier |
| handahana | 1709 | Zodiac, not letter |
| lagna-waasi | 1 | Distinct extra and zodiac tiers |
| mahajana-sampatha | 6417 | Six ordered digits |
| mega-power | 2750, 2762 | Super number, potential non-cash award |
| nlb-jaya | 656 | Four ordered digits |
| suba-dawasak | 534 | Three numbers plus zodiac |

## Boundaries

The fixed amount is an estimate for the highest single standard main-draw tier, not a sum, a guaranteed amount or proof of eligibility. Exact NLB labels from a draw's published table may replace the estimate. A missing, duplicate or invalid tier never substitutes a smaller partial match. Rollover amounts are not inferred from another draw. The endpoint does not provide DLB jackpot amounts. Kapruka 2567 is treated as a special draw without a cash estimate. Its pre-existing promotional serial comparisons are separate and unverified. Other historical changes, promotions, shared prizes, taxes and unusual combinations require board confirmation. Ticket format validation does not establish whether the board issued a particular ticket.

The masks cover all combinations of matching positions with each letter/sign and extra-number state for the current game formats. Independent expected tables exercise standard estimates. Reversed rows, six-digit permutations, repeated digits, invalid data, tier parsing, and all included archive rows have additional checks. Archive self-matches are consistency checks only. Recheck references when a board changes rules.
