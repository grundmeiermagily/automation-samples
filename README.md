# Excel automation for orders, quotes and reconciliation

See which orders to keep, which prices need confirmation and why a supplier balance differs from your books. Each sample includes an editable Excel workbook.

可交付订单清洗表、询价报价单和供应商对账表，保留冲突记录，列明待核原因。

**[Request a quote privately · 私密询价（免登录）](https://forms.gle/CK3wnYtMh11Lqavw9)**  
Leave a reply email and describe one manual step. Use fictional examples only.  
请填写回复邮箱和希望自动化的步骤。首次只需举一个虚构例子，请勿提交客户资料。

## Three examples · 三个核对实例

These three examples use fictional data and AI-assisted code. Before a pilot, we'll agree on which lines count as duplicates, which price list to use or which month to reconcile.  
以下均使用模拟数据，程序由 AI 辅助编写。试单前按任务确认去重规则、价格来源或对账月份。

### 1. Keep legitimate order lines · 避免误删

Order `00000020` contains the same product twice. Line 2 stays because it is a separate purchase line. Line 1 has conflicting amounts, so both amounts stay for review.

| Line 明细行 | Amount 金额 | Result 处理结果 |
| --- | ---: | --- |
| 1 | ¥20.41 | Keep for review · 保留待核 |
| 2 | ¥20.58 | Keep as a separate line · 独立明细 |
| 1 | ¥20.41 | Remove the exact copy · 仅移除副本 |
| 1 | ¥20.68 | Keep for review · 保留待核 |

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

The [email-to-Excel ZIP](samples/rfq-to-excel.zip) includes a fictional email and Python script. Run it locally to reproduce the ¥812.00 quote from a fixed-format email body.  
压缩包仅演示固定格式邮件正文，附件核对结果见上方工作簿。

### 3. Explain a supplier balance · 供应商对账

The [supplier reconciliation workbook](samples/supplier-reconciliation.xlsx) traces a **USD 60** closing difference to USD 40 at opening and USD 20 in January activity. Compare invoice `INV-217` on the supplier statement and accounts payable ledger to review the repeated reference.  
期末差额 60 美元中，40 美元来自期初，20 美元来自 1 月发生额。重复发票号需逐笔核对。

## More samples · 其他样例

| Sample 样例 | What to check 核对方法 |
| --- | --- |
| [PDF to Excel · PDF 清单](samples/pdf-manifest.zip) | Compare `ridge.pdf` with its row in `result.xlsx`. Two effective dates appear, so the date stays blank and both candidates are listed. Includes eight English text PDFs, a manifest and Python source. 英文文本 PDF 出现两个生效日期时，保留两个候选值。 |
| [Sales and expenses · 收支账本](samples/cashbook.xlsx) | Open Monthly. Add a USD 125.50 expense in March of the sample year on Expenses. March net falls from USD 1,696.00 to USD 1,570.50. Uses tables and formulas tested in Microsoft Excel 16.0. 新增支出后核对月度净额。 |
| [Gumroad → Airtable · 销售同步](samples/gumroad-airtable/) | Replay a sale and simulate a lost response after the second order is written. The local test reads back both records and checks that their IDs are unchanged. 本地模拟重复推送和回执丢失，核对两条记录的编号。 |

[Public GitHub inquiry · 公开询价](https://github.com/grundmeiermagily/automation-samples/issues/new?template=project-inquiry.yml) requires GitHub sign-in. 内容公开，请勿发布客户资料或联系方式。
