# 验证记录

## 0.2.0 订阅存储更新

27 项自动测试通过。六款代理的源码版与压缩版脚本模拟均验证 `hghub.sub` 的保存、读取和删除；桥接拒绝无效 token 或外部来源的请求。iPhone 真机尚未验收。

## 0.2.0 六款代理适配

18 项自动测试通过。六个代理环境的模拟覆盖首页响应、桥接状态、域名许可持久化、POST 请求体和 302 手动处理。生成的六份配置已核对目标域名、URL 匹配和脚本链接；Stash、Egern 配置实际经过 YAML 解析。用户提供的 Gitea 清单通过本地桥接返回 8 项。

iPhone 真机尚未验收。各代理对含下划线的 `hghub_lite.com` 的 DNS 匹配和本地 CA 签发、Safari 证书校验，均需在设备上验证。

## 0.2.0 订阅验收（上一构建）

2026-12-03，桌面 Chromium 使用本地代理脚本模拟，联网导入用户提供的 [HGhub-Plugin 清单](https://gitea.com/WEP-56/HGhub-Plugin/raw/branch/main/manifest.json)。识别 8 条相对路径，全部下载并保存，无下载或元信息核对失败。订阅刷新重新读取 8 条，正确标记同版本；页面重载后插件仍在。390px 插件中心无横向溢出。

| 插件 | 实测状态 |
| --- | --- |
| 创享影视、西瓜影视 | 初始化通过。分别授权 `ys.cxkjg.cn`、`www.kanmovie.com.cn` 后，两者均加载真实首页；未验收详情及播放。 |
| 看剧AI | 保存，缺 `crypto.hmac`。 |
| PPnix | 保存，缺 `html.parse`。 |
| 片库、大片网、快看影院 | 保存，未支持 `endpoints` 初始化。 |
| 黄果短剧 | 保存；插件声明 `mature`，此版未启用。 |

0.2.0 自动测试 12 项：原有桥接测试 6 项，新增清单校验、相对 URL 与重定向目标、版本比较、身份核对和批量容错测试 6 项。iPhone、Surge、Loon 真机仍未验收。

日期：2026-12-03。环境：Windows、Node.js 24.21、Playwright CLI、桌面 Chromium。没有连接 iPhone；没有声称已在真实 Surge/Loon 中执行。

## 自动测试

`npm test`：6 个测试全部通过。

- 首页与 JS/CSS/Worker 资源直接返回，不发上游请求。
- 错误 token、跨 origin 请求被拒绝。
- HTTP、IP 字面量、伪装白名单域名、userinfo、反斜杠 URL 被拒绝。
- Surge 使用秒、Loon 使用毫秒；禁止宿主自动 Cookie 与重定向。
- 过滤传输层头；响应不泄漏 Set-Cookie。
- 域名配置拒绝通配符及 `.local`，未知路由与方法不透传。

这些测试使用模拟 `$request/$done/$httpClient`，证明脚本逻辑和参数，不证明代理软件内部行为。

## 浏览器实测

- 安装内置测试源，浏览首页，读取详情，选集和收藏。
- MDN MP4 实际播放：首次观察 `currentTime=1.526862`、`duration=5.055`，无 media error。
- 搜索 `Flower` 返回对应测试条目。
- 通过文件选择器导入 HGhub 原始 `examples/plugin-hello.js`，首页出现「示例推荐」。
- 从固定提交的 GitHub raw URL 导入同一个原始示例，成功更新已有插件。
- 在原始示例设置中填写 HTTPS MP4，保存后选第一集：观察 `currentTime=2.171259`、`duration=5.055`，无 media error。
- 页面刷新后插件仍在；来源可以切换。
- 导入 `tests/hpp-network.fixture.js`：Worker 经 `hg.http.fetch`、页面 RPC、代理脚本模拟端读取真实 GitHub JSON，显示 `huangguo-client 0.0.6`；同一次调用验证 storage set/get/keys/delete 全部通过。
- 390px 页面检查无横向溢出；播放截图保存在 `output/playwright/mobile-playback.png`。
- 1440px、1024px、768px、390px 的详情页检查均无横向溢出。修复后的会话控制台没有 error/warning。

本地模拟服务最初因 Node 未读取环境代理而无法解析 raw.githubusercontent.com，错误为 `getaddrinfo ENOENT`。添加 Node 官方 `--use-env-proxy` 启动参数后，真实远程导入成功；没有关闭 TLS 校验。

Taste 检查器返回 `GATE: OFF (no build active)`，未获得 Taste 自动视觉门禁通过结论；当前为功能型播放器布局，已进行 Playwright 页面与实际截图检查。

## 仍需 iPhone 验收

- [ ] Surge 实际导入模块及脚本下载；Loon 实际导入插件及脚本下载。
- [ ] 自定义入口无固定 IP 的 DNS / Fake IP 接管与 HTTPS MITM。
- [ ] Safari 模块 Worker、Blob 模块导入、localStorage。
- [ ] 手机上的实际 API 请求与 MP4/HLS 播放。
- [ ] 锁屏、后台恢复、切换网络、重新打开 Safari。
- [ ] 关闭电脑安装服务后，已缓存模块可持续打开页面。

建议使用近期 iOS/Safari；本版没有测得最低支持版本。Surge 的自动重定向/自动 Cookie 开关需 iOS 5.9.0+ 版本的 Surge，Loon 文档标注这两个开关分别在 build 660/662 后提供；以当前安装软件实际支持为准。

尚未测试第三方影视插件。完整 HPP 兼容、媒体特殊头、DRM、解析器及分片变换均不在本次已通过结果中。


## 2026-12-03 界面与发布检查

- 正式页面接入真实 HPP 插件：首页分区、搜索、详情、选集、设置和订阅清单；未打包设计候选页。
- 新增内容源切换面板、分区横向滚动、卡片收藏及撤销、底部固定导航、面板下滑关闭；支持减少动态效果设置。
- Chrome 浏览器通过：公开测试源安装、收藏与撤销、收藏进入详情、解析 MP4 地址、搜索、拖拽关闭。
- 收藏和撤销操作不重建详情播放器；验证原 video DOM 节点仍连接。
- 使用用户提供的 Gitea 订阅读取清单、保存订阅；清空 localStorage 后刷新，订阅仍可从模拟的代理持久存储读取。
- 320、390、768、1440 像素宽度均未横向溢出；真实插件分区筛选、切换来源、收藏刷新后保留、面板内错误提示与减少动态效果检查通过。
- 六款代理运行时的 19 项自动测试通过。浏览器与 Node 模拟检查不等同于 iPhone 真机验证，实际 iOS 证书、入口域名、HLS 和客户端脚本行为仍需真机确认。
- 本次直接更新仓库，不创建 GitHub Release；应用版本保持 0.2.0。


## 2026-12-03 分发脚本与 DNS 调整

- 六款安装配置不包含固定 IP / Host / DNS 地址映射，依赖代理软件自身的 DNS / Fake IP 接管；Node 模拟不覆盖真实 DNS、TLS 和 VPN 时序，因此不能作为无固定 IP 的真机验收结论。
- 每种入口生成可读 `.js` 和 `.min.js`，所有模块引用压缩版；独立示例也成对生成。
- Terser 固定为 5.51.4，并提交 package-lock.json；压缩内嵌 app、Worker、订阅工具和示例插件，保留公开 API 属性名。
- 六款适配源码版与压缩版均验证页面返回、域名授权、请求桥接、订阅保存/读取/删除；构建产物检查验证模块引用、文件配对、压缩体积与元数据。合计 27 项自动测试通过。
- Chrome 使用实际 `hghub.min.js` 提供的内嵌资源完成测试源安装、收藏与撤销、详情地址解析、搜索、面板拖拽关闭、真实 Gitea 订阅保存及浏览器 localStorage 清空后读回，无页面脚本异常。
- Surge/Loon 压缩脚本 49,140 字节，可读版 71,091 字节；上一发布脚本 64,440 字节。
- README 首段明确上游 Minireel/HGhub 来源与非独创属性，保留上游许可证文件。
