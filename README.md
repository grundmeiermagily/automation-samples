# Excel automation for orders, quotes and reconciliation

See which orders to keep, which prices need confirmation and why a supplier balance differs from your books. Each sample includes an editable Excel workbook.

可交付订单清洗表、询价报价单和供应商对账表，保留冲突记录，列明待核原因。

**[Request a quote privately · 私密询价（免登录）](https://forms.gle/CK3wnYtMh11Lqavw9)**  
Include a reply email, the task and the approximate row or file count. Use fictional examples only.  
请填写回复邮箱、希望自动化的步骤和大致行数或文件数。请用虚构示例，勿发客户资料。

## 订单查重 · 49 元试单

同一订单里两行商品的型号相同，能删掉一行吗？明细行号不同，两行都保留。  
[看 7 行模拟订单](samples/order-audit/raw.csv) → [保留的 5 行](samples/order-audit/clean.csv) · [查看异常清单](samples/order-audit/exceptions.csv)

**一份 UTF-8 CSV，限 1–500 条人民币订单明细，按上方样例的列名和顺序提供。** 交付两份 CSV，清洗表保留原始行号，异常清单标出移除的副本和待核原因。按渠道、订单号、明细行号匹配，其他字段相同且金额换算到分后完全一致才去重。缺少匹配字段、金额冲突或有不足一分的尾数时，保留记录待核。

[公开询价，只需补行数（需登录 GitHub）](https://github.com/grundmeiermagily/automation-samples/issues/new?template=project-inquiry.yml&title=%E8%AE%A2%E5%8D%95%E6%9F%A5%E9%87%8D%E8%AF%A2%E4%BB%B7%EF%BC%88500%20%E8%A1%8C%E4%BB%A5%E5%86%85%EF%BC%89&task=%E6%A0%B8%E5%AF%B9%E4%B8%80%E4%BB%BD%E4%BA%BA%E6%B0%91%E5%B8%81%E8%AE%A2%E5%8D%95%20CSV%EF%BC%8C%E6%89%BE%E5%87%BA%E9%87%8D%E5%A4%8D%E8%A1%8C%E5%92%8C%E5%90%8C%E4%B8%80%E6%98%8E%E7%BB%86%E7%9A%84%E9%87%91%E9%A2%9D%E5%86%B2%E7%AA%81%E3%80%82&output=%E4%B8%A4%E4%BB%BD%20CSV%EF%BC%8C%E6%B8%85%E6%B4%97%E7%BB%93%E6%9E%9C%E5%92%8C%E5%BC%82%E5%B8%B8%E6%B8%85%E5%8D%95%E3%80%82%E8%AF%B7%E5%85%88%E7%A1%AE%E8%AE%A4%E6%98%AF%E5%90%A6%E9%80%82%E7%94%A8%2049%20%E5%85%83%E8%AF%95%E5%8D%95%E3%80%82) · [私密询价（免登录，已填查重范围）](https://docs.google.com/forms/d/e/1FAIpQLSfK-Nvmoy2nEWTbrg8WwssN9u4y6TGSiT0ow5KSJ6Dr5_sBNQ/viewform?usp=pp_url&entry.1151935546=%E5%92%A8%E8%AF%A2%2049%20%E5%85%83%E8%AE%A2%E5%8D%95%E6%9F%A5%E9%87%8D%E8%AF%95%E5%8D%95%E6%98%AF%E5%90%A6%E9%80%82%E7%94%A8%E3%80%82%E8%AF%95%E5%8D%95%E8%8C%83%E5%9B%B4%E4%B8%BA%E4%B8%80%E4%BB%BD%E4%BA%BA%E6%B0%91%E5%B8%81%E8%AE%A2%E5%8D%95%20CSV%EF%BC%8C%E6%9C%80%E5%A4%9A%20500%20%E8%A1%8C%EF%BC%8C%E6%A0%B8%E5%AF%B9%E9%87%8D%E5%A4%8D%E6%98%8E%E7%BB%86%E5%92%8C%E9%87%91%E9%A2%9D%E5%86%B2%E7%AA%81%E3%80%82)  
私密询价可写“订单查重，约 300 行，有明细行号”。先确认表头和规则再接单。询价时请勿上传文件或填写客户信息。正式处理前，姓名、电话和地址请用一致的代号替换。

## Three examples · 三个核对实例

These three examples use fictional data and AI-assisted code. Before a pilot, we'll agree on which lines count as duplicates, which price list to use or which month to reconcile.  
以下均使用模拟数据，程序由 AI 辅助编写。试单前按任务确认去重规则、价格来源或对账月份。

### 1. Keep legitimate order lines · 避免误删

**Order cleanup pilot · 订单清洗（1 万行以内） · US$75 estimate / 参考价 75 美元**  
One UTF-8 CSV with up to 10,000 CNY order lines. You receive a cleaned CSV and an exception log. We confirm the column layout, matching rules and final price before work begins.  
一份 UTF-8 CSV，最多 1 万条人民币订单明细。交付清洗表和异常清单，均为 CSV。开工前确认表头、去重规则及最终报价。

We match by channel, order ID and line ID. We remove a copy only when the other fields and the amount in fen also match.  
按渠道、订单号和明细行号匹配。其他字段和换算到分的金额均一致时，才移除副本。

| Source row 源行 | Order 订单号 | Line 明细行 | Amount 原金额 | Result 处理结果 |
| ---: | --- | ---: | ---: | --- |
| 1 | `00000020` | 1 | 2,041 分 | Review with row 4 · 金额冲突 |
| 2 | `00000020` | 2 | ¥20.58 | Keep · 同一商品的另一条明细 |
| 3 | `00000020` | 1 | 2,041 分 | Remove copy of 1 · 完全重复 |
| 4 | `00000020` | 1 | 2,068 分 | Review with row 1 · 金额冲突 |
| 5 | `00000000` | 2 | ¥0.18 | Keep · 保留 |
| 6 | `00000000` | 2 | 18 分 | Remove copy of 5 · 元分等值 |
| 7 | `00000165` | 3 | ¥12.345 | Review without rounding · 保留原值待核 |

[7 sample rows · 原始数据](samples/order-audit/raw.csv) → [5 retained · 清洗结果](samples/order-audit/clean.csv) · [Exception log · 异常清单](samples/order-audit/exceptions.csv)

Only rows 2 and 5 count toward the confirmed total of **¥20.76**. The exception log links removed copies to the source rows kept.  
按数据行计，只有第 2 行和第 5 行计入已确认金额，共 **20.76 元**。第 1、4、7 行仍在清洗表中，待人工核对。

The [Excel summary](samples/order-check.xlsx) covers a 500,000-row test. It shows 17,000 copies removed and 483,000 rows retained, including 8,400 flagged for review. The workbook contains the totals and four example rows.  
同款商品按明细行区分。50 万行模拟测试仅覆盖去重、元分换算和异常标记。下载表内含汇总和四条示例明细。

<details>
<summary>View order checks · 查看订单核对表</summary>

![Order lines and totals · 订单明细与行数核对](samples/preview/order-check.png)

</details>

### 2. Hold uncertain quotes · 避免错价

The [editable quote](samples/quote-review.xlsx) totals **¥812.00** for 24 folders at ¥18.50 and 10 archive boxes at ¥36.80. In a separate PDF, the quantity reads `2 or 7`. The quantity cell stays blank. Image recognition results require a manual check before the total is confirmed.

邮件正文中的两项商品合计 812 元。另两封附件样例中，数量有歧义时留空，图片识别结果保留原文，合计显示“待复核”。

<details>
<summary>View the quote and attachment checks · 查看报价单与附件核对表</summary>

![Two-item quote · 两项商品报价](samples/preview/quote.png)

![PDF and PNG review · 附件待核原因](samples/preview/attachment-review.png)

</details>

The [email-to-Excel ZIP](samples/rfq-to-excel.zip) handles fixed-format text only. If you downloaded it before the Dec 15 fix, replace it. Indent the second product line and the total stays **¥812.00**. Repeat the line and the script stops for review before writing a quote.  
请重新下载 12 月 15 日修订的纯文本样包。把第二项缩进，合计仍为 **812 元**。复制一行同型号商品，程序会提示复核并停止出单。附件核对结果见上方工作簿。

### 3. Explain a supplier balance · 供应商对账

**US$50 pilot estimate · 试单参考价 50 美元**  
One supplier, one month, one currency. Up to 100 transaction rows across the supplier statement and the accounts payable (AP) export combined. You get a supplier reconciliation workbook in Excel, a list of differences and suggested follow-up checks for manual review.  
一家供应商、一个月、一个币种，两张表合计最多 100 条明细。交付 Excel 对账表、差异清单和核查建议。

[Ask about the US$50 pilot · 询问 50 美元试单](https://docs.google.com/forms/d/e/1FAIpQLSfK-Nvmoy2nEWTbrg8WwssN9u4y6TGSiT0ow5KSJ6Dr5_sBNQ/viewform?usp=pp_url&entry.1151935546=Quote%20inquiry%3A%20would%20the%20US%2450%20supplier%20reconciliation%20pilot%20fit%3F%20Pilot%20scope%3A%20one%20supplier%2C%20one%20month%2C%20one%20currency%2C%20up%20to%20100%20rows%20across%20both%20files%20combined.) · Include the month, currency and approximate row count for each file. No records needed.  
请说明月份、币种和两张表各有多少行，无需提供原始账目。

**Why is the supplier balance US$60 higher? · 为什么供应商余额多了 60 美元？**

| January example · 模拟数据 (USD) | Supplier 供应商 | AP 应付账款 | Supplier − AP 差额 |
| --- | ---: | ---: | ---: |
| Opening 期初 | 2,040 | 2,000 | +40 |
| January activity 1 月净发生额 | +1,100 | +1,080 | +20 |
| **Closing 期末** | **3,140** | **3,080** | **+60** |

The supplier lists `INV-217` twice at US$230 each. AP lists it once. Keep all three entries until the original invoices confirm whether both charges are valid.  
同一发票号在供应商账上出现两次，应付账上出现一次，每笔 230 美元。先保留三笔记录，调取发票原件核实。

<details>
<summary>How five differences net to US$20 · 查看 5 项差异如何合计为 20 美元</summary>

| Reference 参考号 | Supplier − AP (USD) | Next check 核查建议 |
| --- | ---: | --- |
| `PAY-022` | −20 | Compare payment allocations · 核对付款分配 |
| `CR-004` | −60 | Check for an unposted credit · 查应付账是否有待入账的贷项 |
| `INV-410` | −140 | Confirm statement cut-off · 核实对账单截止日 |
| `INV-217` | +230 | Compare invoice originals · 核对两笔发票原件 |
| `CR-011` | +10 | Ask when the supplier recorded the credit · 确认供应商贷项入账时间 |

</details>

[Open the January example · 查看 1 月对账示例](samples/supplier-reconciliation.xlsx)

This example checks rows 9–13 on each source sheet. Appended rows fall outside the formulas. “Matched” means one entry per side with the same reference, document type and signed amount. Dates are not compared. For a pilot, we agree on the cutoff and how to handle reused references before matching.  
示例只核对两张来源表各自的第 9–13 行，追加行不会自动计入。两边参考号各出现一次、单据类型和带符号金额一致时，示例显示“Matched”，不比较日期。试单前先约定截账日和参考号重复时的处理方式。

**[Both balances agree. What still needs review? · 期末余额相同，为什么还要查单据？](samples/zero-gap/)**  
In a separate example, both sides close at US$1,130. An extra US$230 invoice line offsets a US$230 credit missing from AP. Check the invoice and the credit memo separately.  
另一组模拟账目中，双方期末均为 1,130 美元。供应商多列一条 230 美元的发票明细，应付账上却找不到同额贷项。两项正好抵消，仍要分别核查。

[Ask about your reconciliation · 询问对账报价](https://forms.gle/CK3wnYtMh11Lqavw9)  
Example · 询价示例  
“January, USD, 42 supplier rows and 38 AP rows. Please flag repeated invoice numbers and unmatched credits.”  
“1 月，美元，供应商账单 42 行、应付明细 38 行。请标出重复发票号和未匹配的贷项。”

## More samples · 其他样例

| Sample 样例 | What to check 核对方法 |
| --- | --- |
| [PDF to Excel · PDF 清单](samples/pdf-manifest.zip) · [中文复验步骤](samples/pdf-manifest.md) | Compare `ridge.pdf` with its row in `result.xlsx`. Two effective dates appear, so the date stays blank and both candidates are listed. Includes eight English text PDFs, a manifest and Python source. 英文文本 PDF 出现两个生效日期时，保留两个候选值。 |
| [Sales and expenses · 收支账本](samples/cashbook.xlsx) | Open Monthly. Add a USD 125.50 expense in March of the sample year on Expenses. March net falls from USD 1,696.00 to USD 1,570.50. Uses tables and formulas tested in Microsoft Excel 16.0. 新增支出后核对月度净额。 |
| [Gumroad → Airtable · 销售同步](samples/gumroad-airtable/) | Replay a sale and simulate a lost response after the second order is written. The local test reads back both records and checks that their IDs are unchanged. 本地模拟重复推送和回执丢失，核对两条记录的编号。 |

[Public GitHub inquiry · 公开询价](https://github.com/grundmeiermagily/automation-samples/issues/new?template=project-inquiry.yml) requires GitHub sign-in. 内容公开，请勿发布客户资料或联系方式。

### PDF manifest review

**CNY 180 pilot.** Confirm layout and price first. Match up to 8 English PDFs with selectable text and identical layouts against a filename manifest. Excel lists title, policy number, effective date and exceptions. Values share a line with `Document Title:`, `Policy Number:` or `Effective Date:`. Dates use `YYYY-MM-DD`. Excludes scans, OCR and manual follow-up. OpenAI Codex wrote and tested the script. It runs locally without model calls.

**试单参考价 ¥180，先确认版式和价格。** 按文件名清单核对最多 8 份版式相同、英文文字可复制的 PDF，交付 Excel，列出标题、保单号、生效日和异常备注。仅识别上述三个固定英文标签，标签须与字段值同一行，日期格式为 `YYYY-MM-DD`。不含扫描件、OCR 或人工追索。OpenAI Codex 编写并测试了脚本，脚本在本地运行，不调用模型。

[View the synthetic sample / 查看合成样例](samples/pdf-manifest.md#english-walkthrough) · [Request a quote privately / 私密询价](https://docs.google.com/forms/d/e/1FAIpQLSfK-Nvmoy2nEWTbrg8WwssN9u4y6TGSiT0ow5KSJ6Dr5_sBNQ/viewform?usp=pp_url&entry.1151935546=PDF%20manifest%20review%20%2F%20PDF%20%E6%B8%85%E5%8D%95%E6%A0%B8%E5%AF%B9)

Reply email required. Count and desired outcome optional. No files or customer data. 需求已预填，只需填写回复邮箱。PDF 数量和期望结果选填。请勿附文件或填写客户资料。
