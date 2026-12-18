# 8 份 PDF 对 8 行清单，为什么只通过了 1 行？

[English walkthrough](#english-walkthrough)

在这组虚构保单中，**2 个文件名没有匹配、1 个文件名匹配了两份 PDF**。另外 5 行能唯一匹配，其中两行对应相同内容，一行缺少日期，一行有两个日期。最终 **1 行通过、7 行待复核**。另有 1 份清单之外的来件。

[样包与 Python 源码](pdf-manifest.zip) · 包内含 8 份虚构 PDF、CSV 清单和 Excel 结果，可先直接打开工作簿查看。

打开包内的 `result.xlsx`，在 `Manifest` 查看清单核对结果，在 `Unlisted PDFs` 查看清单外来件。

| 打开或查找 | 怎样复核 |
| --- | --- |
| `ridge.pdf` | 第 1 页同时写了 2026-04-04 和 2026-04-14。脚本无法确定哪天生效，日期格留空，备注列出两个值和页码，供人工确认。对照 `cove.pdf`，它的日期格也为空，但原因是原件未写生效日。 |
| `fern.pdf`、`fern-copy.pdf` | 两份文件字节相同，两行均标记重复，提取值保留。核对备注中的两条路径，由业务人员确认应留哪份。 |
| `moss.pdf`、`sprig.pdf`、`birch.pdf` | 前两个清单文件名都未匹配。清单外实际收到 `sprigs.pdf`，可查是命名有误还是漏交。`north/birch.pdf` 和 `south/birch.pdf` 名称相同，先核对目录与原件，再确定对应文件。 |

## 在虚构样包内复验

解压后，在含 `run_sample.py` 的目录使用 Python 3.12 执行以下两条命令。

```sh
python -m pip install -r requirements.txt
python run_sample.py
```

脚本读取包内清单和 PDF，生成 `reconciled.xlsx`。依赖为 pypdf 6.21.4、openpyxl 3.1.5 和用于重造样件的 ReportLab 4.4.9。可在解压副本的 `sample/pdfs/` 中把 `sprigs.pdf` 改名为 `sprig.pdf`，再运行 `python run_sample.py --output renamed.xlsx`。应看到 **2 行通过、6 行待复核、0 份清单外来件**，而 `ridge.pdf` 的日期仍为空。

本样例的提取范围是有文本层的 PDF。英文标签 `Document Title:`、`Policy Number:`、`Effective Date:` 与对应值须在同一行，日期采用 `YYYY-MM-DD`。Codex 参与编写和验证，运行时由本地 Python 按规则处理。扫描件需要另行 OCR 和人工核验。上述数字仅来自合成样包。


## English walkthrough

Two empty date cells need different follow-up. In R04 (`ridge.pdf`), page 1 contains both `2026-04-04` and `2026-04-14`. The workbook leaves the date blank and records both candidates and the page number so a reviewer can confirm the effective date. In R03 (`cove.pdf`), the source gives no effective date, so the reviewer needs to ask for it.

**Result preview from `result.xlsx`** · Synthetic PDFs and the `Manifest` sheet.

| Sample row | Effective date in Excel | PDF evidence and follow-up |
| --- | --- | --- |
| R03 `cove.pdf` · Review | Blank | Page 1 gives no effective date. Ask for the missing date. |
| R04 `ridge.pdf` · Review | Blank | Page 1 lists `2026-04-04` and `2026-04-14`. Confirm which date applies. |
| R02 `dune.pdf` · OK | `2026-02-18` | Page 1 gives that date. No date follow-up flagged. |

[Download the sample ZIP and Python source](pdf-manifest.zip). It contains eight synthetic PDFs, a CSV manifest and a prebuilt workbook, `result.xlsx`. Open that workbook for a quick look at the `Manifest` and `Unlisted PDFs` sheets. To generate a fresh workbook, extract the ZIP, open a terminal in the folder containing `run_sample.py`, and run with Python 3.12.

```sh
python -m pip install -r requirements.txt
python run_sample.py
```

The script writes `reconciled.xlsx` with 1 row OK, 7 rows to review and 1 unlisted PDF. In the extracted copy, rename `sample/pdfs/sprigs.pdf` to `sample/pdfs/sprig.pdf`, then run the script again with a different output name.

```sh
python run_sample.py --output renamed.xlsx
```

The new workbook should show 2 rows OK, 6 rows to review and 0 unlisted PDFs. Only R07 moves from Review to OK. The date cells for R03 and R04 stay blank.

The script reads the existing text layer and expects the English labels `Document Title:`, `Policy Number:` and `Effective Date:` on the same line as their values, with dates in `YYYY-MM-DD` format. Scans need separate OCR and review. OpenAI Codex created the synthetic samples, wrote the scripts and ran the validation. The local script processes files with fixed rules and makes no AI calls.

[Paid pilot scope and estimate · 试单范围与参考价](../README.md#pdf-manifest-review)
