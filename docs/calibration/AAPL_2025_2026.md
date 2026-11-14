# Threshold calibration: Apple, 2026 vs 2025

Generated from `data/processed/AAPL_2025_2026.json` (Week 1 word similarity, not embeddings).

**How to read a pair:** ~~struck text~~ = removed from 2025, **bold text** = added in 2026,
plain text = the same in both (long same parts are shortened with …).

**Your job:** for each pair, tick the boxes. You are the judge, not the code. At the end, count:
- Part A: from which score do *all* pairs feel like "minor"? That is the new `MINOR` threshold.
- Part B/C: below which score are the two texts really *different risks*? That is the new `CHANGED` threshold.

---

## Part A: pairs near MINOR = 0.95 (scores 0.90 to 0.99)

### 1. Score 0.906 · status now: `changed`

A significant majority of the … sourcing from partners and facilities ~~located~~ in the U.S. The Company … on partners primarily located in ~~Asia,~~ **Asia** for final assembly of substantially … manufactured or services provided, or ~~adversely affect~~ the Company’s flexibility to respond … liabilities from time to time. ~~While~~ **Additionally, while** the Company relies on its … supplier code of conduct, violations ~~of the supplier code of conduct~~ occur from time to ~~time and~~ **time. Changes or additions to the Company’s supply chain require considerable time and resources and involve significant risks and uncertainties, including exposure to additional regulatory and operational risks. Any of the foregoing** can materially adversely affect the … financial condition and stock price.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 2. Score 0.906 · status now: `changed`

Additionally, the Company’s new products … reasonable terms, or at all. ~~Therefore, the Company remains subject to significant risks of supply shortages and price increases that can materially adversely affect its business, results of operations, financial condition and stock price.~~

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 3. Score 0.916 · status now: `changed`

The Company’s stock has experienced … the price of its stock ~~should reflect~~ **reflects investor** expectations ~~of~~ **regarding** future growth and ~~profitability. The Company also believes the price of its stock should reflect~~ **profitability, as well as** expectations that its cash dividend … that its current share repurchase ~~program~~ **programs** will be fully consummated. ~~Future~~ **However, future** dividends are subject to declaration … and the Company’s share repurchase ~~program does~~ **programs do** not obligate it to acquire ~~any specific number~~ **a minimum amount** of shares. If the Company … investor confidence and employee retention.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 4. Score 0.916 · status now: `changed`

Much of the Company’s future … for talent in particular fields ~~can~~ **have led and are expected to continue to** lead to increased costs as … talent, workforce dynamics are constantly ~~evolving~~ **evolving,** and the Company must navigate … culture, operational flexibility, strategy and ~~costs, all of which can materially adversely affect the Company’s business, reputation, results of operations, financial condition and stock price.~~ **costs.**

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 5. Score 0.928 · status now: `changed`

Regardless of the merit of … cost of sales and operating ~~expenses, materially adversely affecting the Company’s business, results of operations, financial condition and stock price.~~ **expenses.** Additionally, such agreements may require … offer certain products and services.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 6. Score 0.930 · status now: `changed`

The Company orders components ~~for its products~~ and builds inventory in advance … Company’s forecasted component and manufacturing ~~requirements, typically for periods up to 150 days.~~ **requirements.** Because the Company’s markets are … of excess products and components.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 7. Score 0.930 · status now: `changed`

The Company’s global operations are … and e-commerce; financial services and ~~technology;~~ **technology, including gift cards;** product liability; intellectual property ownership and infringement; digital platforms; **data centers and technical infrastructure;** machine ~~learning~~ **learning, artificial intelligence** and ~~artificial~~ **super** intelligence; internet, telecommunications and mobile … product design and climate change.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 8. Score 0.938 · status now: `changed`

The Company’s ability to compete … innovative new products, services and ~~technologies to the marketplace.~~ **technologies.** The Company designs and develops … to develop and market new ~~products~~ **products, services** and ~~services~~ **technologies** successfully.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 9. Score 0.943 · status now: `changed`

The Company is subject to … investigations involving the Company, and ~~the~~ **their** alleged ~~magnitude of such claims, proceedings and government investigations,~~ **magnitude,** has generally increased over time and may continue to increase.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 10. Score 0.945 · status now: `changed`

The Company experiences malicious attacks … ability to attract and retain ~~customers for its products and services,~~ **customers,** affect its stock price, damage … expected to continue accelerating in ~~both frequency~~ **frequency, scale** and sophistication with increasing use ~~by actors~~ of tools and techniques ~~that are~~ designed to circumvent controls, avoid … of geopolitical tensions or conflict.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 11. Score 0.947 · status now: `changed`

The Company’s business, **reputation,** results of operations, financial condition … Changes to the Company’s business **policies and** practices to comply with new … privacy and security. Such changes ~~in business practices~~ can also otherwise adversely affect … advantage, poor market acceptance, reduced ~~demand for products and services,~~ **demand,** lost sales, and lower profit margins.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 12. Score 0.968 · status now: `minor`

The Company’s operations are also … manufacturers. While the Company’s suppliers **and contract manufacturers** are required to maintain safe … Major public health issues, including ~~pandemics such as the COVID-19 pandemic,~~ **pandemics,** have adversely affected, and could … and development of new services.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 13. Score 0.971 · status now: `minor`

The Company believes that third-party … platforms, such as Android for ~~smartphones~~ **smartphones, tablets** and ~~tablets,~~ **wearables,** Windows for personal computers and … developing such applications and services.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 14. Score 0.971 · status now: `minor`

Adverse macroeconomic conditions, including slow … can be materially adversely affected ~~in response to~~ **by** changes in fiscal and monetary … values, and other economic factors.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 15. Score 0.977 · status now: `minor`

The Company’s products and services are offered in highly competitive global ~~markets. These~~ markets ~~are~~ characterized by aggressive price competition, … rapid adoption of technological advancements.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 16. Score 0.978 · status now: `minor`

The Company’s ~~products~~ **products, services** and ~~services~~ **technologies** face substantial competition from companies … Company’s product features and applications ~~within their products~~ to offer more competitive solutions. … no growth or contracted overall.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 17. Score 0.979 · status now: `minor`

Following any interruption to its … for certain types of losses, ~~such insurance coverage~~ **it** may be insufficient to cover … financial condition and stock price.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 18. Score 0.984 · status now: `minor`

The Company’s investments can be … could have a material adverse ~~impact~~ **effect** on the Company’s **business,** results of operations, financial condition and stock price.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 19. Score 0.985 · status now: `minor`

Various stakeholders, including governments, regulators, … societal impact of its business, **products and services,** through various reports, information provided … state and international laws, executive **orders, court** orders, regulations and standards, or … result in adverse reactions by **regulators,** consumers and other stakeholders, including … financial condition and stock price.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 20. Score 0.987 · status now: `minor`

The Company makes statements about … regulations could result in inquiries, ~~proceedings~~ **proceedings, litigation** and penalties from governmental entities … features, further exacerbating such risks.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

---

## Part B: pairs just above CHANGED = 0.50 (scores 0.50 to 0.62)

### 1. Score 0.529 · status now: `changed`

~~Because the~~ **The** Company currently obtains certain components from single or limited sources, ~~the Company is subject~~ **which exposes it** to significant supply and pricing risks. ~~Many~~ **In addition, many** components, including those that are … shortages and significant commodity pricing ~~fluctuations that can materially adversely affect the Company’s business, results of operations, financial condition and stock price.~~ **fluctuations.** For example, the ~~global semiconductor industry has in the past experienced high demand~~ **Company is experiencing supply constraints** and ~~shortages of supply, which~~ **rising costs driven by industry-wide supply-demand imbalances for key components, including advanced semiconductors, memory and storage. These constraints** adversely ~~affected~~ **affect** the Company’s ability to obtain … reasonable terms, or at all. ~~Such disruptions could occur~~ **The Company expects these trends to intensify for memory and storage components. Actions, such as price increases, that have been and may** in the ~~future.~~ **future be taken by the Company may not effectively mitigate these negative impacts, and may also reduce demand for the Company’s products.**

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 2. Score 0.533 · status now: `changed`

From time to time, the … developers communicate with consumers within ~~apps~~ **applications** on the U.S. storefront of … App Store regarding alternative purchasing ~~mechanisms and~~ **mechanisms. The Company** is **also** currently subject to a ~~court order~~ **court-ordered injunction in the U.S.** preventing it from imposing any commission or fee on ~~certain~~ purchases **of digital goods and services completed using external links contained within third-party iOS and iPadOS applications. Following an appeal of** that ~~consumers make.~~ **order, the U.S. Court of Appeals for the Ninth Circuit (“Ninth Circuit Court”) remanded the case to the U.S. District Court for the Northern District of California (“California District Court”) for further proceedings. The Ninth Circuit Court’s decision is currently being reviewed by the U.S. Supreme Court (“Supreme Court”), with the Supreme Court reviewing the applicable legal standard for civil contempt. To the extent the Company is disallowed or restricted in its ability to charge such commissions in the U.S., or if similar restrictions are imposed or expanded in other jurisdictions, the Company’s business, revenue, gross margin, results of operations, financial condition and stock price could be materially and adversely affected.**

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 3. Score 0.541 · status now: `changed`

The Company has a large, … facilities located in the U.S. **Global supply chains can be highly concentrated, and an escalation of geopolitical tensions, conflict or instability, particularly in regions where the Company relies on single or limited sources for critical components, such as advanced semiconductors, memory and storage, or that are significant to global commodity markets such as oil, gas, rare earths, and other raw materials, could result in significant disruptions.** Restrictions on international trade, such … imports or exports of goods, ~~technology~~ **technologies, including artificial intelligence and super intelligence technologies,** or data, can materially adversely affect the Company’s business and supply ~~chain. The impact can be~~ **chain,** particularly ~~significant~~ if ~~these restrictive~~ **such** measures apply to countries and regions where the Company ~~derives a significant portion of its revenues and/or~~ **generates significant revenue or** has significant supply chain operations. ~~Restrictive~~ **These** measures can increase the cost … the Company’s products and the ~~components and~~ **components,** rare earths and other raw materials that go into ~~them. Restrictive measures can also~~ **them;** require the Company to change ~~suppliers,~~ **suppliers or** restructure business relationships and ~~operations,~~ **operations; require the Company to** refrain from ~~offering and~~ **or cease offering,** distributing or ~~cease to offer and distribute~~ **incorporating** affected products, ~~services and~~ **services,** third-party applications ~~to its customers, and~~ **or technologies, including artificial intelligence technologies; and cause the Company to** increase the prices of its … business and supply chain in ~~accordance with~~ **response to** new or changed restrictions on international trade can be expensive, time-consuming and ~~disruptive to the Company’s business and results of operations.~~ **disruptive.** Trade and ~~other~~ international disputes can also ~~have an adverse~~ **adversely** impact ~~on~~ the overall macroeconomic ~~environment and result in shifts and reductions in~~ **environment, resulting in reduced** consumer spending and negative consumer sentiment for the Company’s products and ~~services, all of which can further adversely affect the Company’s business and results of operations.~~ **services.** Such restrictions can be announced with little or no advance notice, ~~which can create~~ **creating** uncertainty, and the Company may … adverse impacts from such measures. ~~Global supply chains can be highly concentrated, and an escalation of geopolitical tensions or conflict could result in significant disruptions. Beginning in the second quarter of 2025, new tariffs were announced on imports to the U.S. (“U.S. Tariffs”), including additional tariffs on imports from China, India, Japan, South Korea, Taiwan, Vietnam and the European Union (“EU”), among others. In response, several countries have imposed, or threatened to impose, reciprocal tariffs on imports from the U.S. and other retaliatory measures. Various modifications to the U.S. Tariffs have been announced and further changes could be made in the future, which may include additional sector-based tariffs or other measures. For example, the U.S. Department of Commerce has initiated an investigation under Section 232 of the Trade Expansion Act of 1962, as amended, into, among other things, imports of semiconductors, semiconductor manufacturing equipment, and their derivative products, including downstream products that contain semiconductors. The ultimate impact remains uncertain and will depend on several factors, including whether additional or incremental U.S. Tariffs or other measures are announced or imposed, to what extent other countries implement tariffs or other retaliatory measures in response, and the overall magnitude and duration of these measures. If disputes and conflicts further escalate, actions by governments in response could be significantly more severe and restrictive.~~

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 4. Score 0.582 · status now: `changed`

~~The Company’s operations and performance depend significantly on global and regional economic conditions and adverse economic conditions~~ **Any of the foregoing** can materially adversely affect the Company’s business, **reputation, revenue, gross margin,** results of operations, financial condition and stock price.

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 5. Score 0.586 · status now: `changed`

The Company offers complex hardware and software ~~products and~~ **products,** services **and technologies, including artificial intelligence technologies and features,** that can be affected by design and manufacturing defects. ~~Sophisticated operating system software and applications, such as those offered~~ **Defects can exist in components and products designed** by the ~~Company, often have issues~~ **Company or** that ~~can unexpectedly interfere with the intended operation of hardware or software products and services. Defects can also exist in components and products~~ the Company purchases from third parties. ~~Component defects~~ **Defects** could make the Company’s products … introduced into specialized applications, including ~~health.~~ **health and financial services.** In addition, the Company’s service offerings can have quality issues and ~~from time to time experience~~ **have experienced, and may in the future experience,** outages, ~~service slowdowns or errors. As a result, from time to time the Company’s services have not performed as anticipated and may~~ **slowdowns, errors or other performance issues that do** not meet ~~customer~~ **user** expectations. ~~The introduction of new~~ **Sophisticated operating system software, applications and technologies, such as those offered by the Company, often have issues that can unexpectedly interfere with the intended operation. In addition, the Company’s products, services and technologies may also be used in unintended ways, or in a manner that its users allege is harmful. New** and complex technologies, such as artificial intelligence **technologies and** features, ~~can~~ increase these and other safety risks, including **potentially** exposing users to harmful, inaccurate or other negative content and experiences. **For example, many artificial intelligence technologies are inherently nondeterministic and may produce inconsistent, unpredictable or inaccurate outputs, making it difficult to fully anticipate, test for, or prevent unintended behaviors and harms. The use of artificial intelligence in the development and operation of operating system software, applications and services may also give rise to additional risks from errors, bugs or vulnerabilities.** The Company may not be able to detect and fix all ~~issues and~~ **issues,** defects **and failures** in the hardware, ~~software and~~ **software,** services **and technologies** it offers, which can result in widespread technical and performance ~~issues affecting the Company’s products and services.~~ **issues.** Errors, bugs and vulnerabilities can … security of a user’s device. **This risk increases as artificial intelligence technologies are used to produce highly targeted phishing campaigns, generate deepfake content designed to bypass authentication protocols, and identify and exploit vulnerabilities at significant scale and at a highly accelerated pace.** In addition, the Company can be exposed to **regulatory scrutiny,** product **and other legal** liability claims, recalls, product replacements … for users of the Company’s ~~products and services,~~ **products, services and technologies,** and result in harm to … advantage, poor market acceptance, reduced ~~demand for products and services, delay~~ **demand, delays** in new ~~product and~~ **product,** service ~~introductions~~ **and technology introductions,** and lost ~~sales.~~ **sales, all of which could materially adversely affect the Company’s business, reputation, results of operations, financial condition and stock price.**

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 6. Score 0.602 · status now: `changed`

The Company has faced and continues to face a significant number of **intellectual property claims, including** patent claims relating to its … new legal or regulatory frameworks. ~~For example,~~ **Additionally,** technology, data and other intellectual … and seek royalties and often ~~enter into~~ **initiate** litigation based on allegations of infringement or other violations of intellectual property ~~rights.~~ **rights, and other third parties may leverage such allegations to initiate additional litigation against the Company. The Company is vigorously defending against infringement actions and related lawsuits in courts in several U.S. jurisdictions, as well as internationally in various countries. Some of the plaintiffs in these actions frequently seek broad injunctive relief, substantial damages and other remedies.** These risks, and the risks … the Company’s products and services. ~~The~~ **For example, artificial intelligence models and tools that incorporate or are trained on publicly available information may carry additional licensing obligations or expose the** Company ~~is vigorously defending~~ **to the risk of additional** infringement ~~actions in courts in several U.S. jurisdictions, as well as internationally in various countries. The plaintiffs in these actions frequently seek broad injunctive relief and substantial damages.~~ **and other legal claims, and may limit the Company’s ability to protect its intellectual property.**

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 7. Score 0.605 · status now: `changed`

The Company’s business requires it … Company’s customers and employees. The **Company’s business also requires it to share confidential information with suppliers, service providers and other third parties. The Company relies on global suppliers that are also exposed to cybersecurity, ransomware and other malicious attacks that can disrupt business operations. The** Company devotes significant resources to … to protect its systems and ~~data. But~~ **data, and takes steps to secure confidential information provided to or accessible by third parties working on the Company’s behalf. However,** these measures cannot provide absolute ~~security,~~ **security and are not always effective,** and losses or unauthorized access to or releases of confidential information ~~occur and could materially adversely affect the Company’s business, reputation, results of operations, financial condition and stock price.~~ **do occur.**

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

### 8. Score 0.606 · status now: `changed`

~~Failure~~ **The Company may be unable** to obtain or create digital content that appeals to the Company’s ~~customers,~~ **customers** or to make such content available on commercially reasonable ~~terms, could have a material adverse impact on the Company’s business, results of operations and financial condition.~~ **terms.**

- Same topic? ☐ yes ☐ no   · Would a reader care about this change? ☐ yes ☐ no
- My verdict: ☐ minor (reuse labels) ☐ changed (send to LLM) ☐ new

---

## Part C: "new" paragraphs and their closest removed 2025 paragraph

These scored below 0.50 against every leftover 2025 paragraph, so the code called them **new**.
Are some of them really rewordings (same risk, new words)? Embeddings in Week 2 should catch those.

### 1. Best score 0.491 · `title` · [Business Risks]

- **2026 (new):** The Company’s products, services and technologies, including artificial intelligence technologies and features, may be affected from time to time by design and manufacturing defects.
- **Closest 2025 (removed):** The Company’s products and services may be affected from time to time by design and manufacturing defects that could materially adversely affect the Company’s business and result in harm to the Company’s reputation.
- My verdict: ☐ same risk, reworded ☐ really new

### 2. Best score 0.489 · `title` · [Business Risks]

- **2026 (new):** The Company experiences cybersecurity incidents and inadvertent losses and unauthorized access to or releases of confidential information, including personal information.
- **Closest 2025 (removed):** Losses or unauthorized access to or releases of confidential information, including personal information, could subject the Company to significant reputational, financial, legal and operational consequences.
- My verdict: ☐ same risk, reworded ☐ really new

### 3. Best score 0.478 · `title` · [Legal and Regulatory Compliance Risks]

- **2026 (new):** The Company is subject to the risks and costs of complex and changing laws and regulations worldwide.
- **Closest 2025 (removed):** The Company is subject to complex and changing laws and regulations worldwide, which exposes the Company to potential liabilities, increased costs and other adverse effects on the Company’s business.
- My verdict: ☐ same risk, reworded ☐ really new

### 4. Best score 0.351 · `title` · [Business Risks]

- **2026 (new):** Issues related to artificial intelligence may result in reputational, competitive and financial harm to the Company, regulatory action, legal liability, and other adverse effects to the Company’s business.
- **Closest 2025 (removed):** The Company is subject to complex and changing laws and regulations worldwide, which exposes the Company to potential liabilities, increased costs and other adverse effects on the Company’s business.
- My verdict: ☐ same risk, reworded ☐ really new

### 5. Best score 0.333 · `body` · [Business Risks]

- **2026 (new):** Any of the foregoing could materially adversely affect the Company’s business, reputation, results of operations, financial condition and stock price.
- **Closest 2025 (removed):** The Company’s business, results of operations and financial condition could be adversely impacted by unfavorable results of legal proceedings or government investigations.
- My verdict: ☐ same risk, reworded ☐ really new

### 6. Best score 0.333 · `body` · [Legal and Regulatory Compliance Risks]

- **2026 (new):** Any of the foregoing could materially adversely affect the Company’s business, reputation, results of operations, financial condition and stock price.
- **Closest 2025 (removed):** The Company’s business, results of operations and financial condition could be adversely impacted by unfavorable results of legal proceedings or government investigations.
- My verdict: ☐ same risk, reworded ☐ really new

### 7. Best score 0.316 · `title` · [Legal and Regulatory Compliance Risks]

- **2026 (new):** The Company is subject to the risks of adverse impacts from legal proceedings and government investigations.
- **Closest 2025 (removed):** The Company’s business, results of operations and financial condition could be adversely impacted by unfavorable results of legal proceedings or government investigations.
- My verdict: ☐ same risk, reworded ☐ really new

### 8. Best score 0.305 · `body` · [Business Risks]

- **2026 (new):** Any of the foregoing may subject the Company to litigation and could materially adversely affect its business, reputation, results of operations, financial condition and stock price.
- **Closest 2025 (removed):** The Company’s products and services may be affected from time to time by design and manufacturing defects that could materially adversely affect the Company’s business and result in harm to the Company’s reputation.
- My verdict: ☐ same risk, reworded ☐ really new
