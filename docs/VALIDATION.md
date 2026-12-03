# 验证记录

## 2026-12-04：PPnix 与统一内容开关

- 版本保持 0.2.0；`npm test` 41 项通过。六款代理的源码及压缩版均验证播放列表注册、密钥二进制响应和不存在的密钥路径。
- PPnix：公开电影 `/movie/8458.html` 的 HLS 声明 AES-128，密钥接口返回 32 字节。使用前 16 字节解密真实首个分片：输入 921,216 字节，解密后 921,200 字节，4,900 个 MPEG-TS 包的同步字节全部正确，PKCS#7 填充有效。修正只针对 `local.ppnix` 的指定密钥接口。
- 临时播放列表通过本地 HTTPS 入口返回，相对资源路径转换为原来源的绝对路径；视频分片不经过脚本搬运。记录限 4 组、6 小时，到期需重新选择分集。
- Playwright 使用两个中性测试插件验证统一开关：默认关闭、取消确认、确认后统一可选、刷新保持、关闭后同时隐藏。390px 视口下只有一个开关，点击区域 84 × 48px。
- 播放错误拆分为实际不支持的请求头、字节变换、格式、网络及解码原因；空请求头不再导致误拒绝。
- 未测试或恢复截图中涉及高中生主题的成人内容播放。特殊媒体请求头和通用视频字节变换仍未实现。
- 尚无 iPhone 真机连续播放验收；分片解密与代理 API 模拟通过不代表所有设备、线路都已通过。

日期：2026-12-03。版本：0.2.0。环境：Windows、Node.js 24.21、桌面 Chromium、Playwright CLI。

## 本次结果

- `npm test`：38 项全部通过。六款代理的可读与压缩脚本均参加测试。
- 看剧AI：真实详情与分集正常，正常游客会话重试后实际播放，播放器 `currentTime=1.004255`、`readyState=4`、`duration=2743.061333`，未见媒体错误。
- 片库：真实首页 40 个条目，进入视口的封面恢复。首次观察 4 张图片已解码、没有封面错误；未请求视口外的全部图片。
- 西瓜影视：真实首页 40 个条目，错误栏为空。当前代码不包含域名白名单报错。
- 成人开关：使用中性测试插件验收默认关闭、取消同意、明确同意、刷新后保持、关闭后隐藏收藏与来源列表、关闭状态刷新后保持。
- 通用 AES-CBC 封面：使用合成 PNG 验证自定义请求头、二进制桥接响应、无填充解密及 Blob 显示，浏览器 `naturalWidth=1`。没有下载或展示真实成人封面，不将其具体图床的可达性标为通过。

## 会话验证

看剧AI真实请求链路记录仅保留状态和 Cookie 是否存在，没有记录 Cookie 值或播放凭据：

| 步骤 | HTTP 状态 | Cookie 行为 |
| --- | --- | --- |
| 读取分集播放选项 | 200 | 无 Cookie |
| 解析默认线路 | 401 | 无 Cookie |
| 来源提供的游客接口 | 201 | 收到 5 条 Set-Cookie |
| 再次解析线路 | 201 | 携带同一插件会话的 Cookie |

当前实现不使用代理 App 的全局 Cookie。每个插件 Worker 独立管理域名、路径、过期和 Secure 匹配；Worker 重建后清空，插件可重新创建正常游客会话。显式 Cookie 覆盖自动 Cookie；`credentials: omit` 不自动发送或写入 Cookie。没有实现网页登录或 `hg.cookies` 管理接口。

## 自动测试覆盖

- 六款代理源码/压缩入口：页面、状态、订阅 `hghub.sub`、POST 与重定向参数。
- 六款代理二进制响应：包含 0 和非 UTF-8 字节，TypedArray 偏移及 ArrayBuffer 转换；Base64 输出一致，避免把图片误作字符串。
- Set-Cookie 数组/合并头拆分，保留 Expires 内的逗号；credentials: omit 隐藏响应 Cookie。
- Cookie 罐隔离、域名与路径匹配、Secure、过期、公共后缀拒绝、显式头覆盖和游客重试。
- 普通封面与空 Referer 可直接加载；自定义头按大小写不敏感覆盖；跨域重定向剥离 Cookie/Authorization。
- 合成图片 AES-CBC 的 PKCS7 和无填充结果与 Node crypto 独立加密向量一致；拒绝超限、非法图片和不支持的变换。
- 成人内容默认隐藏、严格布尔确认、逐来源控制和撤销权限。
- HMAC/摘要、编码、HTML 节点选择、线路初始化、重试、订阅清单和身份检查。
- 六个模块均引用带 `?build=` 的 `.min.js`；分发源码/压缩文件成对、体积元数据一致、不含固定 IP 映射。

## 手机尺寸操作检查

- 320、390 像素宽度没有横向溢出。
- 成人内容开关点击区域高度 48 像素，使用 `role=switch` 和 `aria-checked`；确认和取消按钮可操作。
- 未确认时，测试内容源不调用首页接口；确认后才显示内容、请求封面。撤销后清理已显示的 Blob 图片并隐藏对应收藏。
- 片库真实图片截图与开关截图已逐张检查；沿用现有深色片库布局。

## 范围与限制

- 本次未在 iPhone 真机执行。六款代理的二进制 API 采用各自接口，模拟测试不等于所有客户端版本均已真机验收。
- 本次验证的看剧AI单个分集可播放，不保证全部线路、站点权限、额度或后续可用性。
- 原生视频仍由 Safari 直接读取。特殊视频请求头、视频分片变换、DRM、解析器、字幕和网页登录未实现。
- 加密封面流程已通过合成图片检查；具体来源图床的网络状况、返回格式变化及图片大小仍可能导致占位图。
- 开关依赖插件 `meta.mature` 标记，不自动识别未标记来源的内容，也不构成年龄身份认证。
- 订阅仍保存在代理存储的 `hghub.sub`；成人开关与收藏保存在 Safari 网站数据中；Cookie 只在插件 Worker 内存中。
- Worker 不是完整 HPP 安全沙箱，只运行可信插件。地址检查不验证 DNS 最终解析是否为私有 IP。

## Taste 自动视觉扫描

`GATE: OPEN 25 (rounds used up)`。没有取得视觉门禁通过结论，无豁免项。本次保留用户已定稿的片库应用结构；完整着陆页检查仍报告首屏高度、营销 CTA、视觉段落、容器、文案、链接与对比度等问题。它们不作为上述功能测试通过的依据；相关界面已另行进行手机尺寸操作与截图检查。

当前扫描的未关闭项如下：

- `hero-fill`：button#source-switch "正在浏览 选择内容源 切换 ⌄"；the next section shows on the first screen: it starts at 236px on a 900px screen (the hero ends at 198px)
- `flush`：div.heading > div > h1 > span "。"；its last line sits -4px above the rule on top of button#source-switch
- `text-only`：section#content "插件与订阅"；the closing section is only text: no picture, icon, mock or effect in it
- `cta`：main#main > div.heading；the hero has no button (the nav's does not count)
- `copy-headline`：main#main > div.heading > div > h1 "随身片库。"；"随身片库。" does not name what is sold (iphone hpp, iphone, hpp, from flags)
- `contrast`：header.mast > a.brand > span "HGhub Lite"；body text over a effect reads at 1.0:1 at its worst tenth (needs 4.5:1), on a busy ground (and 7 more like it: "Surge · 已连接", "YOUR PRIVATE SCREEN", "正在浏览", "选择内容源", ...)
- `links`：header.mast > a.brand "HG HGhub Lite"；"HG HGhub Lite" goes to #home, which is not on this page
- `moment-none`：(the page)；a software page (--type) deals no moment: every kind carries one, two on a long page (moments.md)
- `hero-screen`：main#main > div.heading "YOUR PRIVATE SCREEN随身片库。"；the hero ends at 198px on a 900px screen, 702px above the fold: it ends at the fold, 1px either way (SR-1)
- `hero-screen`：button#source-switch "正在浏览选择内容源切换 ⌄"；678px of the next section shows on the first screen (from 222px on a 900px screen): nothing below the hero shows at load (SR-1)
- `hero-screen`：div.heading > div > h1 > span "。"；"。" lies outside the hero's box (133-202px, the hero 112-198px) (SR-1)
- `section-height`：footer "HGhub Lite · 0.2.0内容由你导入的插件提供"；the section is 17px tall (0 screens), 884px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2)
- `section-height`：button#source-switch "正在浏览选择内容源切换 ⌄"；the section is 71px tall (0.1 screens), 830px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2)
- `section-height`：section#content "插件与订阅＋ 添加订阅 / 插件已保存的订阅从网址导入 manifest.jso"；the section is 237px tall (0.3 screens), 663px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2)
- `section-air`：button#source-switch / section#content；39px of air between the content of these two sections: 128-480px (64-600px WARN) (SR-3)
- `one-section`：main#main > div.heading > div > h1 "随身片库。"；the screen at scroll 0px (stride 0) shows 90px of section 1 and the heading of section 1 whole and the content of 3 sections, over 24px each beside section 3: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
- `one-section`：button#source-switch "正在浏览选择内容源切换 ⌄"；a <button> sits directly in <main>: every part of <main> is a <section> (SR-4)
- `one-section`：section#content > div.panel "已保存的订阅从网址导入 manifest.json 后，可保存订阅并手动刷新。"；a band: a box 100% of the section wide on a ground of its own that holds the heading or the intro: the section's own ground is the band (SR-4)
- `one-heading`：section#content > div.panel > h2 "已保存的订阅"；the section holds 2 h2 headings: one per section, first in its .wrap (SR-5)
- `container-edges`：header.mast "跳到内容HGHGhub LiteSurge · 已连接"；the nav's content runs 22px from the left and 240px from the right (read from its outermost blocks: no .wrap): the page's container starts at 340px; 22 and 240px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
- `container-edges`：section#content "插件与订阅＋ 添加订阅 / 插件已保存的订阅从网址导入 manifest.jso"；the content of section 3 runs 340px from the left and 340px from the right (read from its outermost blocks: no .wrap): the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (and 1 more like it: "HGhub Lite · 0.2.0内容由你导入") (SR-6)
- `container-edges`：nav "浏览搜索收藏插件"；a <nav> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (and 5 more like it: "HGhub Lite · 0.2.0内容由你导入", "YOUR PRIVATE SCREEN随身片库。", "正在浏览选择内容源切换 ⌄") (SR-6)
- `container-edges`：header.mast > a.skip-link "跳到内容"；a box runs 22-106px, outside the container lines of the nav at 340-1100px: full width is for background layers and grounds only (SR-6)
- `container-edges`：section#content > div.panel > h2 "已保存的订阅"；2 text blocks start on a left line at x 365, 25px from the container's left: text starts on the container's left, or on one split line (x 667, 732, 797) (also "从网址导入 manifest.json 后，可保存订阅并手动刷新") (SR-6)
- `container`：page；no .wrap
