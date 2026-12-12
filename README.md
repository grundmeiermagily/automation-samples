# Document and spreadsheet automation samples

Try these five automation samples locally with fictional data.

| Sample | What to try |
| --- | --- |
| [PDF-to-Excel reconciliation kit](samples/pdf-manifest.zip) | Open `result.xlsx` and compare `ridge.pdf` with its row. The document contains two effective dates. The workbook leaves the date blank and records both candidates for review. The ZIP includes eight sample PDFs, a manifest and the Python source. |
| [Sales and expense cashbook](samples/cashbook.xlsx) | Open the Monthly sheet, then add a USD 125.50 expense dated in March of the sample year on the Expenses sheet. The March net should fall from USD 1,696.00 to USD 1,570.50. The workbook uses Excel tables and formulas. |
| [询价邮件生成 Excel 报价单](samples/rfq-to-excel.zip) | 打开样单，核对两项商品的演示合计 812.00 元。压缩包内含一封虚构询价邮件和 Python 脚本，可在本地重新生成报价单。样品处理固定格式的邮件正文。 |
| [Gumroad sales into Airtable](samples/gumroad-airtable/) | Replay a sale and simulate a lost response after the destination writes the second order. The local test reads the two records back and checks that their IDs stayed the same. |
| [Supplier statement reconciliation](samples/supplier-reconciliation.xlsx) | Trace a USD 60 closing difference to a USD 40 opening difference and USD 20 in January activity. Compare the supplier and AP rows for invoice `INV-217` to see why its duplicate reference needs review. |

The PDF sample handles English text-based files. The cashbook was tested in Microsoft Excel 16.0.

For a quote, [describe your workflow privately / 私密询价（免登录）](https://forms.gle/CK3wnYtMh11Lqavw9). Include a reply email and the steps you want to automate. Use fictional examples and keep customer files private.

You can also [open a public GitHub inquiry / 公开询价](https://github.com/grundmeiermagily/automation-samples/issues/new?template=project-inquiry.yml). GitHub sign-in is required.
