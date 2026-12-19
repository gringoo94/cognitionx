# Roadmap

- [x] Reduce remaining homepage LCP competition: optional GTM/Yandex downloads now wait four seconds after window load or first interaction, instead of an idle callback that ran before first paint. Desktop/mobile browser checks confirm no early requests, first-click photo enlargement, delayed automatic loading and no duplicate downloads or page errors; five loading/security/Meta tests pass. Baseline Dec 6–13: homepage LCP p75 3340ms/53 readings, FCP p75 2944ms/89 readings. Wording unchanged; publication and fresh visitor readings needed to quantify impact.

- [x] Improve homepage LCP: removed first-screen text entrance delay (local heading delay ~0.6s → none on desktop/mobile). Both viewports pass immediate visibility, photo enlargement and booking navigation, with no page errors; build OK. Real-visitor baseline: homepage LCP p75 3306ms/51 readings, FCP p75 2936ms/86 readings (Dec 6–13). Publication and new field measurements needed to confirm LCP impact. Photo wording unchanged pending owner choice.

- [x] Check other forms: preview Contact submit, /start with Telegram and email, both article subscription placements saved five rows and received successful Telegram responses; test rows removed. Admin login rejects invalid credentials and remains usable; successful admin sign-in not tested. Published HTML still lacks the Cloud CSP permission and awaits publication of the existing fix.

- [x] Restore consultation form delivery: CSP allows the configured Lovable Cloud origin without disabling other restrictions. Published-site failure reproduced; corrected preview browser submission saved and Telegram returned success; only the test row removed. Publish needed for the live fix.

- [x] Search titles: 39 blog posts got a shorter `seoTitle` (visible H1 unchanged), /tools and /tools/tests titles and 13 descriptions shortened. All 204 indexable pages now have titles ≤ 65 and descriptions ≤ 165 characters; prerender check, title-length test and browser check pass. /blog/5-kpt-uprazhnenij content and in-person mentions untouched by user decision (2026-12-06). Not published.

- [x] IndexNow: key file, build manifest (204 pages, 31 redirects, identical across two builds), `indexnow-sync` function with dry-run/full modes, retries, logging, mass-removal guard, daily 04:30 UTC schedule. Nine unit tests pass; unauthenticated calls return 401. Not published.
- [ ] After publishing: confirm key file and manifest are live, then check the first run in `indexnow_submissions` (expected: all 235 URLs accepted, 200/202). Live submission is unverified until then.
- [ ] Hosting limitation found in audit: unknown URLs and legacy redirects answer HTTP 200 (homepage fallback / meta-refresh page), not 404/301/410; `public/_redirects` is ignored by hosting and does not override prerendered pages.

- [x] Connect ABC analysis back to the cognitive-distortions overview and four relevant worked articles; exercise and safety boundaries preserved. All five reciprocal reading paths and a completed five-step ABC record pass on desktop/mobile, no page errors or overflow; four blog SEO tests pass, build OK. Not published.

- [x] Add nine contextual sibling links in five cognitive-distortions articles without duplicate publications; seven reciprocal reading paths pass on desktop/mobile, new paragraphs visually checked, no page errors or page-wide overflow. Four blog SEO tests pass; catalogues refreshed (111 posts), build OK. Not published.

- [x] Complete the cognitive-distortions overview as the series hub: all 11 table entries link to detailed articles; four scenario-based reading choices distinguish related conclusions. All 11 article roundtrips pass on desktop and mobile, no page errors or page-wide overflow; screenshots checked (mobile table retains its existing horizontal scroll). Four blog SEO tests pass; catalogues refreshed, 111 posts, build OK. Not published.

- [x] Expand the existing labelling article without a duplicate: four everyday situations, a worked CBT record, cluster/ABC/ATQ/paid-booking links and verified CCI reference; retain safety caveats and make the continuum about behaviour rather than human worth. Four blog SEO tests pass; desktop/mobile reading, six FAQ answers and schema, canonical, no overflow or page errors, overview roundtrip and four other destination flows verified. Catalogues refreshed: 204 URLs, 111 posts; build OK. Not published.

- [x] Expand the existing should-statements article without a duplicate publication: four worked everyday situations, five FAQ answers, cluster/ABC/FMPS/paid-booking links and verified CCI source. Four blog SEO tests pass; desktop/mobile reading, overview roundtrip and four destination flows, canonical, FAQ schema, no overflow or page errors verified. Catalogues refreshed: 204 URLs, 111 posts; build OK. Not published.

- [x] Add a dedicated emotional-reasoning article with four everyday examples, a feelings-versus-conclusions CBT exercise and verified CCI references; reciprocal links with the overview and emotional-learning article. Four blog SEO tests pass; desktop/mobile two roundtrips and six destination flows, one H1, canonical, five FAQ answers, no overflow or page errors verified. Catalogues refreshed: 204 unique URLs, 111 posts. Build OK; not published.

- [x] Add a negative-filter article with four everyday examples, a balanced-evidence CBT exercise, verified CCI sources and reciprocal overview links. Four blog SEO tests pass; desktop/mobile reading, overview roundtrip and eight destination clicks verified, one H1, canonical, five FAQ answers, no overflow or page errors. Catalogues refreshed: 203 unique URLs, 110 posts. Build OK; not published.

- [x] Add a personalisation article with four everyday examples, a proportionate-responsibility CBT exercise, verified CCI sources and reciprocal overview links. Four blog SEO tests pass; desktop/mobile overview roundtrip and seven destination links checked across split browser runs, one H1, canonical, five FAQ answers and no page errors verified. Search catalogues: 202 unique URLs, 109 posts. Build OK; not published.

- [x] Add an overgeneralisation article with four everyday examples, a bounded CBT evidence-checking exercise, verified CCI sources and reciprocal overview links. Four blog SEO tests pass; desktop eight destination links, overview roundtrip, canonical, five FAQ answers and no page errors verified. Mobile reading, overview roundtrip, ABC and paid booking checked; full repeated mobile destination run interrupted by browser-driver timeout. Catalogues refreshed: 201 URLs, 108 posts. Build OK; not published.

- [x] Add a fortune-telling article with four everyday examples, a safe CBT prediction-checking exercise, verified CCI references and reciprocal overview links. Four blog SEO tests and desktop/mobile overview round trip, ABC, GAD-7, catastrophising, mind-reading, emotional-learning and paid booking links pass; one H1, canonical, five FAQ answers, no horizontal overflow and no page errors verified. Search catalogues refreshed: 200 URLs, 107 posts. Build OK; not published.

- [x] Add an article on discounting the positive with four everyday examples, a balanced CBT exercise, verified CCI references and reciprocal overview links. Four blog SEO tests and desktop/mobile overview round trip, ABC, CIPS, mind-reading, black-and-white thinking and paid booking links pass; one H1, canonical, five FAQ answers and no page errors verified. Search catalogues refreshed: 199 URLs, 106 posts. Build OK; not published. Existing preview ref/CSP warnings remain outside this content task.

- [x] Add a mind-reading article with four everyday examples, a safe CBT hypothesis-checking exercise, verified CCI references and reciprocal overview links. Four blog SEO tests and desktop/mobile reading, overview round trip, ABC, labels, emotional-learning and booking navigation checks pass; five FAQ answers and canonical verified, no page errors, build OK. Search catalogues refreshed: 198 URLs, 105 posts. Not published.

- [x] Add a black-and-white thinking article with four everyday examples, a safe CBT continuum exercise, CCI references and reciprocal overview links. Four blog SEO tests and desktop/mobile reading, overview, ABC, FMPS, catastrophising and booking navigation checks pass; build OK. Search catalogues refreshed: 197 URLs, 104 posts. Not published. Existing preview console warnings about refs and blocked Cloud requests remain outside this content task; no page errors in the completed browser flow.

- [x] Add catastrophising article with everyday examples, a worked CBT exercise, CCI references and reciprocal overview links. Semrush Moldova: 40 searches/month, difficulty 15/100 (not a ranking guarantee). Four blog SEO tests and desktop/mobile overview, ABC, GAD-7 and booking navigation checks pass; build OK. Search catalogues: 196 URLs and 103 blog posts. Not published.

- [x] Complete reciprocal links between the cognitive-distortions overview and the three existing related articles; two existing links preserved, four added. Distinguish emotional reasoning from emotional learning. All three browser round trips and four blog SEO tests pass; build OK. Not published.

- [x] Add cognitive-distortions article with 11 worked examples, cautious FAQ, professional references and verified internal links. Desktop/mobile reading, canonical and four destination flows checked; 4 existing blog SEO tests pass, build OK; sitemap has 195 unique URLs and LLM catalogues include the article. Publication not requested.

- [x] Synchronize public UK/Moldovan contacts with the live Google profile; correct contact/homepage online-only schema. Three contact tests and desktop/mobile UI/schema checks pass; changes not published.
- [ ] Google Maps entity links, storefront address and review CTA: held because the Google listing still advertises in-person services and a storefront, while the practice is online-only and ineligible for Business Profile. Do not reinforce this mismatch on the site.

- [x] Request publication of all 29 updated questionnaire titles/descriptions; fresh security check completed before request. Expected origin: https://cognitionx.cloud. Deployment completion and search-engine recrawl not yet verified.

- [x] Optimize 27 remaining questionnaire titles/descriptions for distinct search intents; retain optimized GAD-7/PHQ-9. Questions/scoring/safety unchanged. 29 metadata tests and all 29 preview pages pass: unique titles/descriptions, one H1 each, no runtime errors; BAI/Y-BOCS screenshots verified, build OK. Changes not published.

- [x] Request publication of corrected questionnaire/search metadata; record GAD-7/PHQ-9 Google baseline (Oct 1–28: 1/0 clicks, 22/48 impressions) and native AI baseline (Oct 27–30: 0 recognized AI visits sitewide). Existing tracking continues; no scheduled reports configured. Baseline and comparison protocol: .lovable/gad7-phq9-search-baseline.md.
- [ ] Confirm deployment completion: one post-request live fetch still served previous GAD-7/PHQ-9 metadata; wait for the requested deployment, do not republish just for timing.

- [x] Optimize existing GAD-7 and PHQ-9 titles, descriptions, opening copy and practical FAQ for individual online-test queries; add GAD-7 primary-source DOI, retain scoring/safety and existing related-test links; 29 metadata tests and both browser result flows pass. Changes await publication.

- [x] Review Google/AI visibility using current GSC snapshot, foundations checks and Semrush RU demand/SERP; synchronize crawler metadata for 29 questionnaires and tool hubs, remove unsupported test review dates, correct AI catalogue claims and duplicate runtime metadata; 39 tests and four browser checks pass. Changes await publication; AI citation visibility and the stale metadata scanner remain unverified.

- [x] Publish latest questionnaire corrections and verify all five flows on cognitionx.cloud in desktop Chromium: ATQ 90/150, FMPS 29/145 (Organization 30/30 excluded), CIPS 60/100, procrastination 54/100, ECR means 1/7 and 7/7 without total; all PDF answers, raw/reverse-scored points, interpretations and notes match; downloads remain on results pages with no browser errors (physical phone not tested)

- [x] Repeat primary-source verification of ATQ, FMPS, CIPS, procrastination and ECR; correct CIPS item 20/category explanations and stale names, report ECR-S means without a combined total; 17 assertions and all five result/PDF flows verified (translation validation and reuse permissions remain unconfirmed)

- [x] Verify ATQ, FMPS, CIPS, Lay procrastination and ECR against primary sources; correct confirmed discrepancies and verify results/PDF (Lay retained as an explicitly unvalidated self-observation exercise; Russian translation validation and reuse permissions not established)

- [x] Verify PCL-5, Y-BOCS-SR, MDQ, AUDIT and ISI against primary instructions; correct scoring/descriptions and test results/PDF flow

- [x] Audit and soften problem, method and IT landing copy; preserve clinical safeguards and verify booking navigation

- [x] Rewrite all city landing copy in short, warm paragraphs; verify mobile reading and booking links

- [x] Simplify all GEO copy: remove time zones and duplicate blocks, soften evidence wording, align first-meeting FAQ without duplicating preparation guide

- [x] Show multiple About carousel cards with a visible preview of the next card

- [x] Unify booking buttons on /booking and replace homepage form with a consultation offer
- [x] Disable Meta Pixel loading and sensitive event forwarding; verify navigation and network behavior

- [x] /free-consultation → /booking (301), all links updated
- [x] Contacts description, Projects volunteer wording
- [x] Dehumanization + burnout test titles/descriptions
- [x] DAS/ATQ links from CBT articles
- [x] Consultation CTA on all tool pages
- [x] Kishinev + in-person FAQ expanded (no photos)
- [x] Backlink profile list + texts (user acts)
- [ ] Every 2–3 weeks: check Google CTR for changed titles
- [ ] Monthly: price/mention audit, sitemap check
- [ ] November: re-enable regular therapy + team booking (teamBookingEnabled)
- Not now: new content (DBT workbook), Kishinev photos/reviews

- [x] December 19 LCP: removed eager Framer Motion imports from Navbar and TelegramCTA; header menus use lightweight CSS fades and first-consultation content is immediately visible. Production initial preloads omit motion-vendor (127,033 bytes / 41,782 gzip); later sections retain animations. Desktop/mobile preview and production-asset browser checks pass for menus and photo enlargement; five analytics/Meta tests pass. Latest 7-day homepage LCP p75: 4,000ms / 30 collapsed series. Earlier analytics delay remains absent from published HTML; publish and fresh field readings are required to quantify combined impact.
