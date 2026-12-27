# 更新记录

## 0.2.1 — 2026-12-27

- 适配 DSH `0.4.0-rc.1`，不再支持 0.3 系列。

## v0.2.0 · 2026-12-03

新增「人工评审」模式，与八题自动体检并列；人工评审不参与自动评分，也不改变已有基线。

- 从七道人工题中选择一项或多项逐题请求模型，原回答完整保留；每题单独保存人工结论（确认通过 / 标记问题 / 待评审）与备注，可导出评审报告。
- 题面逐字引自 [dsh-intelligence-check](https://github.com/Lanjunyee/dsh-intelligence-check)（MIT，随包附 `UPSTREAM-LICENSE.txt`）：牛奶推理、逐字复述、日本首相、人物知识、HTML 动画、SVG 创作、世界海陆地图。每题附评审说明；牛奶题另给数值自动提示，不代替人工结论。
- 创作题就地查看：SVG 直接渲染，90×180 海陆矩阵绘制成图，HTML 动画在沙箱 iframe 中点击播放；宿主不执行模型输出的代码。
- 升级后需重启 DSH Web 宿主；旧宿主下「人工评审」按钮不可用并提示重启。

兼容环境：DSH 0.2.2-rc.5，Node.js 22.13 或更高。下载 Release 中的 `.tgz` 后执行 `dsh plugin --profile web add ./dsh-plugin-model-checkup-0.2.0.tgz`。

## v0.1.0 · 2026-11-27

首个正式版本。无需 Desktop，在 DSH Web 侧栏打开「模型体检」。

- 用八道固定题检查模型的推理、指令遵循、信息提取和代码理解能力。
- 手动保存基线，同条件逐题复测；支持回退题确认和未完成题补测。
- 保存并导出历史，对取消、限流及截断单独计数。

兼容环境：DSH 0.2.2-rc.5，Node.js 22.13 或更高。下载 Release 中的 `.tgz` 后执行 `dsh plugin --profile web add ./dsh-plugin-model-checkup-0.1.0.tgz`。
