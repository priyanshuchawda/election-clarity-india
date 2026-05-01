# Official Source Freshness Evidence

This artifact summarizes the checked Election Commission of India source records
used by the app. It is derived from
[`apps/web/data/official-source-freshness.json`](../apps/web/data/official-source-freshness.json)
and should be read together with
[`docs/SOURCE_GROUNDING.md`](../docs/SOURCE_GROUNDING.md).

## Freshness Policy

- Default last checked date: `2026-05-01`
- Stale threshold: `30 days`
- Refresh/check commands: `pnpm sources:refresh` and `pnpm sources:check`
- Scheduled check: [`.github/workflows/source-freshness.yml`](../.github/workflows/source-freshness.yml)

This is dated source-check evidence. It does not claim real-time freshness, live
coverage of all ECI pages, or live coverage of all current 2026 election events.
When a source becomes unreachable or older than the stale threshold, runtime
source confidence must show stale or unverified status and point users back to
official services instead of inventing facts.

## Checked Sources

| Source id             | Official surface                       | Checked URL                               | Status        | HTTP  | Last checked | Last attempted | Provenance  |   Bytes | Content checksum                                                          | Error          |
| --------------------- | -------------------------------------- | ----------------------------------------- | ------------- | ----- | ------------ | -------------- | ----------- | ------: | ------------------------------------------------------------------------- | -------------- |
| `voters-portal`       | Voters' Services Portal                | <https://voters.eci.gov.in/>              | `verified`    | `200` | `2026-04-29` | `2026-04-29`   | `fetch:get` |   6,101 | `sha256:b441c3057e4d9b862564ded342d71f1d38b7cf30e208420a116262c96f1a4e66` | -              |
| `electoral-search`    | Electoral Search                       | <https://electoralsearch.eci.gov.in/>     | `verified`    | `200` | `2026-04-29` | `2026-04-29`   | `fetch:get` |   1,748 | `sha256:a1ed7c9416840b28e85cdd29efa914f5e5f9f30f8098554b6b5b8bc01ee28c37` | -              |
| `candidate-affidavit` | Candidate Affidavit Portal             | <https://affidavit.eci.gov.in/>           | `verified`    | `200` | `2026-04-29` | `2026-04-29`   | `fetch:get` |  71,007 | `sha256:189eabc0ff1561e05b72a61da15f35ff39aa60304a5d00b342188d0a507c9ab5` | -              |
| `myth-vs-reality`     | ECI Myth vs Reality                    | <https://www.eci.gov.in/mythvsreality/>   | `verified`    | `200` | `2026-04-29` | `2026-04-29`   | `fetch:get` |  16,159 | `sha256:8518c39cb8f072e3cc34c387fd10ae7d037526db05c2e2e4b496381c76924658` | -              |
| `eci-home`            | Election Commission of India           | <https://www.eci.gov.in/>                 | `verified`    | `200` | `2026-04-29` | `2026-04-29`   | `fetch:get` |   6,015 | `sha256:022fcaf772824a0dd58fe7efd1adea9a769cb6b9ce0f1e63c1900c9d51570259` | -              |
| `eci-results`         | ECI Results Portal                     | <https://results.eci.gov.in/index.html>   | `verified`    | `200` | `2026-05-01` | `2026-05-01`   | `fetch:get` |   3,620 | `sha256:6cf731de0aa1cac87f6a8fbbfc6c492436c8e7a28278721312b015ceff92d23c` | -              |
| `cvigil`              | cVIGIL                                 | <https://cvigil.eci.gov.in/>              | `verified`    | `200` | `2026-05-01` | `2026-05-01`   | `fetch:get` |  22,594 | `sha256:0d8c87109471497f788ca35aa13ed2983ae386340a1a048ccb6c973d8d4e4818` | -              |
| `ceo-delhi`           | Chief Electoral Officer, Delhi         | <https://ceodelhi.gov.in/>                | `verified`    | `200` | `2026-05-01` | `2026-05-01`   | `fetch:get` |  90,943 | `sha256:02ed0ffd9aa5df088f5ab787965499bbb69c26a66c68f8b62f69c27decd8bf1b` | -              |
| `ceo-maharashtra`     | Chief Electoral Officer, Maharashtra   | <https://ceoelection.maharashtra.gov.in/> | `unreachable` | -     | `2026-05-01` | `2026-05-01`   | `fetch:get` |       - | -                                                                         | `fetch failed` |
| `ceo-karnataka`       | Chief Electoral Officer, Karnataka     | <https://ceo.karnataka.gov.in/>           | `verified`    | `200` | `2026-05-01` | `2026-05-01`   | `fetch:get` | 154,660 | `sha256:75bacfa1f644cdd853ea58695b7ea3efbc987fda4eca40b5b81c25d3b9384341` | -              |
| `ceo-tamil-nadu`      | Chief Electoral Officer, Tamil Nadu    | <https://elections.tn.gov.in/>            | `verified`    | `200` | `2026-05-01` | `2026-05-01`   | `fetch:get` |  81,357 | `sha256:036c1087a9de593a704af27938b193aff14aeaf42449884a974ea494ebe142cc` | -              |
| `ceo-uttar-pradesh`   | Chief Electoral Officer, Uttar Pradesh | <https://ceouttarpradesh.nic.in/>         | `verified`    | `200` | `2026-05-01` | `2026-05-01`   | `fetch:get` | 137,619 | `sha256:2be8fd71c7fc439af0d183d65d6af88d82cc1124fe73dad956ee9ce7e48a0574` | -              |
| `ceo-west-bengal`     | Chief Electoral Officer, West Bengal   | <https://ceowestbengal.wb.gov.in/>        | `unreachable` | -     | `2026-05-01` | `2026-05-01`   | `fetch:get` |       - | -                                                                         | `fetch failed` |
| `ceo-kerala`          | Chief Electoral Officer, Kerala        | <https://www.ceo.kerala.gov.in/>          | `verified`    | `200` | `2026-05-01` | `2026-05-01`   | `fetch:get` |  73,773 | `sha256:c480fd8f960a980fe4d112f0793a32d6a682bc9a2f0334c06f15ac072567f593` | -              |
| `ceo-gujarat`         | Chief Electoral Officer, Gujarat       | <https://ceo.gujarat.gov.in/>             | `verified`    | `200` | `2026-05-01` | `2026-05-01`   | `fetch:get` | 205,341 | `sha256:0e0dce03e883ed05c818c9ec51282adf151984349385abf7c6af5a8f7d3f312e` | -              |
| `ceo-rajasthan`       | Chief Electoral Officer, Rajasthan     | <https://election.rajasthan.gov.in/>      | `unreachable` | -     | `2026-05-01` | `2026-05-01`   | `fetch:get` |       - | -                                                                         | `fetch failed` |
| `maharashtra-sec`     | State Election Commission, Maharashtra | <https://mahasec.maharashtra.gov.in/>     | `verified`    | `200` | `2026-05-01` | `2026-05-01`   | `fetch:get` |  43,979 | `sha256:bbe12560eb732f4935c2400a55f4caea9509ca0cb09b31e9ce586416fd55d5f2` | -              |

## Limitation Handling

- The app treats these sources as official source seeds, not as a comprehensive
  live crawler of every ECI, Chief Electoral Officer, or State Election
  Commission page.
- The loaded timeline dataset remains limited to the official Lok Sabha 2024
  national schedule plus selected Uttar Pradesh and Varanasi records.
- Candidate information is limited to linked official record examples and
  recovery links; it is not a current all-India candidate database.
- Google Places and Google Calendar are utility layers only. They do not replace
  ECI or State Election Commission records.
- Gemini output may improve wording only inside validated citation boundaries.
  It cannot introduce new official-source URLs or current election facts.

## Evidence And Tests

- Source-grounding policy: [`docs/SOURCE_GROUNDING.md`](../docs/SOURCE_GROUNDING.md)
- Source seeds: [`apps/web/lib/election/official-source-seeds.ts`](../apps/web/lib/election/official-source-seeds.ts)
- Freshness metadata: [`apps/web/data/official-source-freshness.json`](../apps/web/data/official-source-freshness.json)
- Refresh script: [`scripts/refresh-official-sources.mjs`](../scripts/refresh-official-sources.mjs)
- Freshness behavior tests: [`tests/official-sources.test.ts`](../tests/official-sources.test.ts)
- Documentation drift tests: [`tests/source-grounding-doc.test.ts`](../tests/source-grounding-doc.test.ts)
- Evidence artifact test: [`tests/source-freshness-evidence.test.ts`](../tests/source-freshness-evidence.test.ts)
