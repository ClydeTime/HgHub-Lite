# HgHub Lite 发布规则

- 新版只维护当前实现。除非用户明确要求，不保留旧版接口、迁移逻辑或兼容分支。
- 代码和 README 不提供旧版兼容说明。新版本的文档以当前安装和使用方式为准。
- 发布只更新 GitHub 仓库，不创建 GitHub Release。文档分别说明 Surge、Loon、Quantumult X、Stash、Egern、Shadowrocket 的安装与使用步骤。
- 界面保持深色片库风格，优先改善实际交互；不为压缩体积牺牲有价值的按钮、滑动和动效体验。

- 发布每款入口脚本的可读 `.js` 与压缩 `.min.js`，模块仅引用压缩版；压缩版必须参与功能检查。
- README 开头明确声明由 Minireel/HGhub 演化而来，非独创。入口不绑定固定 IP，使用代理自身的 DNS / Fake IP 接管。
