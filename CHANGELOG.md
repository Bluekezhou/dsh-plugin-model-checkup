# 更新记录

## v0.1.0 · 2026-11-27

首个正式版本。无需 Desktop，在 DSH Web 侧栏打开「模型体检」。

- 用八道固定题检查模型的推理、指令遵循、信息提取和代码理解能力。
- 手动保存基线，同条件逐题复测；支持回退题确认和未完成题补测。
- 保存并导出历史，对取消、限流及截断单独计数。

兼容环境：DSH 0.2.2-rc.5，Node.js 22.13 或更高。下载 Release 中的 `.tgz` 后执行 `dsh plugin --profile web add ./dsh-plugin-model-checkup-0.1.0.tgz`。
