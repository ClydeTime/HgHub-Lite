# HGhub Proxy Lite

**本项目由 [Minireel/HGhub](https://github.com/Minireel/HGhub) 演化而来，是针对 iPhone 代理软件的非官方适配，并非独创项目。** HPP 协议、插件机制和原始项目设计归属上游；本仓库围绕代理脚本运行环境重写页面、请求桥接和存储适配，不是上游官方客户端。

把 HGhub 的 HPP 点播接口做成由 iPhone 代理软件托管的轻量网页。访问 `https://hghub_lite.com`，代理软件直接返回页面，并为插件提供 HTTPS API 请求桥接。没有运行中的电脑后端依赖。

这是 **HPP 格式兼容子集的原型**，不是 HGhub 官方客户端、完整协议实现或全部插件兼容承诺。已经用原仓库 `examples/plugin-hello.js` 验证导入、设置、详情和 MP4 播放。

## 立即安装到手机

在 iPhone 上按所用代理软件选择一个 URL 导入：

| 软件 | 导入文件 | 安装位置 |
| --- | --- | --- |
| Surge | [HGhub.sgmodule](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/HGhub.sgmodule) | 模块 |
| Loon | [HGhub.plugin](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/HGhub.plugin) | 插件 |
| Quantumult X | [HGhub.snippet](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/HGhub.snippet) | 重写资源 |
| Stash | [HGhub.stoverride](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/HGhub.stoverride) | 覆写 |
| Egern | [HGhub.egern.yaml](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/HGhub.egern.yaml) | 模块 |
| Shadowrocket | [HGhub.shadowrocket.sgmodule](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/HGhub.shadowrocket.sgmodule) | 模块 |

### Surge

1. 复制表格中的 `HGhub.sgmodule` 链接，在 Surge 的「模块」中选择添加 URL，下载后启用。
2. 开启脚本和 MITM，安装并信任 Surge 的 CA 证书。模块已包含入口规则与 MITM 域名。
3. 启动 Surge，等待远程脚本下载完成，按下方「打开片库」操作。

### Loon

1. 在 Loon 的「插件」中添加表格里的 `HGhub.plugin` URL，保存并启用。
2. 开启插件、脚本和 MITM，安装并信任 Loon 的 CA 证书。
3. 启动 Loon，确认插件与脚本下载成功，再打开片库。

### Quantumult X

1. 在「重写」的资源列表添加 `HGhub.snippet` URL，启用该资源及重写、MitM。
2. 安装并信任 Quantumult X 的 CA 证书。将以下分流条目合并到主配置对应区段，放在兜底规则前。入口域名不要加入 DNS 排除列表。

```ini
[filter_local]
host, hghub_lite.com, direct
```

3. 保存配置并启动 Quantumult X，确认脚本下载完成，再打开片库。使用支持禁用自动 Cookie 和重定向的版本（至少 build 934）。
4. 如果所用版本不加载远程脚本，将 [hghub-qx.min.js](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/hghub-qx.min.js) 保存到 Quantumult X 的 `Scripts` 目录，把重写条目中的脚本 URL 改为 `hghub-qx.min.js`，加入本地重写。

### Stash

1. 在 Stash「覆写」中通过 URL 导入 `HGhub.stoverride`，启用并应用到当前配置。
2. 在 HTTP / MITM 设置中安装并信任 Stash 的 CA 证书，启用对应功能。
3. 重新加载配置，确认脚本资源下载成功，启动 Stash 后打开片库。覆写已包含 HTTP 引擎、MITM 和请求脚本。

### Egern

1. 打开「工具 → 模块」，点击添加，填入 `HGhub.egern.yaml` URL，下载并启用。
2. 在 MITM 设置中安装并信任 Egern 的 CA 证书，启用 MITM。
3. 启动 Egern，确认模块脚本下载成功后打开片库。请使用本仓库的 Egern 专用文件。

### Shadowrocket

1. 在当前配置的「模块」中添加 `HGhub.shadowrocket.sgmodule` URL，下载并启用。
2. 在 HTTPS 解密设置中安装并信任 Shadowrocket 的 CA 证书，启用 HTTPS 解密和脚本。
3. 启用当前配置并连接，确认脚本下载成功后打开片库。请使用 Shadowrocket 专用文件。

### 打开片库

- 在 iOS「设置 → 通用 → VPN 与设备管理」安装所用代理软件生成的证书描述文件，然后到「设置 → 通用 → 关于本机 → 证书信任设置」启用该证书的完全信任。
- 保持对应代理软件连接，在 Safari 地址栏输入 **`https://hghub_lite.com/`**。右上角应显示所用代理软件及「已连接」。
- 首次进入「插件」，点「＋ 添加订阅 / 插件」。可以安装公开测试片源，也可导入自己的订阅或 HPP 插件。
- 底部导航分为首页、搜索、收藏、插件和设置。仅首页显示内容源切换；频道栏可横向滑动，下面依次显示横幅推荐与影片网格。手机两列、平板三列、桌面四列，优先使用插件提供的横版封面。
- 已安装插件以紧凑按钮显示，点击后展开线路、设置、重新启用及移除操作。订阅内的插件也使用紧凑勾选按钮；订阅说明与网址收在「订阅信息」中。
- 卡片书签支持收藏与撤销。详情页选择分集播放；播放期间收藏操作不会重建播放器。
- 更新时，先在代理软件内刷新已安装的远程模块/插件/覆写，再刷新配套脚本，最后重新加载 Safari 页面。模块中的脚本 URL 带每次构建更新的 `?build=` 标识；只刷新 Safari 不会替你更新代理缓存中的脚本。本项目直接分发仓库中的文件，无需下载 Release。

客户端版本不同，菜单名称可能略有差异。`hghub_lite.com` 是代理接管的本地入口，没有公网网站。该主机名包含下划线，部分客户端或 iOS 的 DNS、证书检查可能拒绝它；六款适配均未在 iPhone 真机验收。仅对模块指定的准确域名启用 MITM。

### 虚拟入口与 DNS

此项目不绑定任何固定服务器 IP。入口依靠代理软件接管 DNS / Fake IP 与 HTTPS 请求，脚本直接返回页面。**取消固定映射不等于可以绕过 DNS 接管**：如果入口被排除到真实 DNS、绕过代理，或脚本执行前发生解析失败，页面仍可能打不开。

- Surge：入口不能命中 `always-real-ip` 或隧道绕过配置。
- Loon：入口不能命中 `real-ip` 或隧道绕过配置。
- Quantumult X：入口不能命中 `dns_exclusion_list`。
- Stash：保留默认 Fake IP 接管，入口不能命中 `dns.fake-ip-filter`。
- Egern：入口不能命中 `real_ip_domains` 或 `bypass_tunnel_proxy`。
- Shadowrocket：入口需由当前配置的 VPN、DNS 与 HTTPS 解密接管，不要绕过该域名；具体入口行为仍需真机验证。

依据：[Surge DNS](https://manual.nssurge.com/dns/advanced.html)、[Loon 通用配置](https://nsloon.app/docs/General/)、[Quantumult X 官方配置](https://github.com/crossutility/Quantumult-X/blob/master/sample.conf)、[Stash DNS](https://stash.wiki/features/dns-server)、[Egern 配置](https://egernapp.com/docs/configuration/example/)。这些文档支持上述接管机制；不代表本项目已完成六款软件的无固定 IP 真机验收。

安装与配置参考：[Surge 模块](https://manual.nssurge.com/profile/module.html)、[Loon 插件](https://nsloon.app/docs/Plugin/)、[Quantumult X 官方示例](https://github.com/crossutility/Quantumult-X/blob/master/sample.conf)、[Stash 覆写](https://stash.wiki/configuration/override)、[Egern 模块](https://egernapp.com/zh-CN/docs/configuration/modules/)。Shadowrocket 步骤按其模块与 HTTPS 解密入口说明，未做真机菜单核验。

## 导入自己的内容源

支持单个 HPP `.js` 文件、粘贴代码及 HTTPS 网址。网址会按内容识别插件或 `manifest.json` 清单。在「插件 → ＋ 添加订阅 / 插件」中输入订阅 URL，确认信任后点击「从网址导入」，勾选条目并点击「导入所选插件」。也可以只保存订阅；点击已保存的订阅，再选「查看 / 刷新订阅」，重新读取清单并标记安装状态，不会自动安装。新增和较新版本默认勾选，同版本可手动重装。

订阅 URL、名称和上次读取时间保存在当前代理软件的脚本存储中，键名为 `hghub.sub`。清除 Safari 网站数据不会删除订阅。各代理软件的存储各自独立；换 App 需要重新导入。已安装插件、插件设置、收藏和续播记录仍存在 Safari 网站数据中。

下载相对路径以重定向后的清单 URL 为准，下载后校验插件 ID 和版本。确认信任并安装插件后，它可以通过桥接访问 HTTPS 公网域名，无需逐个填写 API、子域名或重定向域名。点击插件按钮打开管理面板，可重新启用、保存设置或移除；支持多站点的插件在面板内选择线路后保存。


## 支持范围

| 能力 | 当前情况 |
| --- | --- |
| HPP `meta` + 默认工厂 | 支持单文件 ES module，`protocol: 1` |
| URL 订阅 | 清单预览、勾选安装、保存、手动刷新及版本比较 |
| 首页、搜索、详情、选集 | `home.getSections`、`search.search`、`media.getDetail`、`media.resolvePlayback` |
| 分页 | 首页分区分页、搜索结果分页、`media.listEpisodes`；未实现分区内 `home.listSection` |
| 设置 | text/password/switch/number/select；浏览器本地存储 |
| 插件存储 | JSON 子集；get/set/delete/keys/clear、TTL；每插件约 1 MiB 字符计数限制，非 HPP 完整字节配额 |
| 网络 | 插件 API 使用 HTTPS 公网域名，支持有效的非默认端口；GET/HEAD/POST/PUT/PATCH/DELETE；文本/JSON/bytes；query、JSON/form body、显式请求头 |
| 封面 | 普通图片、空 Referer、自定义请求头；AES-CBC（PKCS7 / 无填充）图片变换。延迟加载，桥接并发 2，每张最多 2 MiB |
| 重定向 | 插件 API 的 GET/HEAD 手动跟随，最多 5 次；逐跳检查 HTTPS 与主机名；跨 origin 去掉 Cookie/Authorization |
| 收藏、续播 | 保存在当前 Safari 网站数据中；清除网站数据会丢失 |
| MP4 | progressive 流通过媒体桥播放；支持请求头与 Range。误标为视频的 HTML 响应会转为网页入口 |
| HLS | Safari 原生 HLS；播放列表按需获取并重写子列表、音轨、密钥、初始化段、分片地址；尚未真机验收 |
| 请求预算 | 代理单跳最多 15 秒；Worker 调用和初始化均最多 20 秒；超时终止 Worker |
| 视频请求头 | 合并 `defaultHeaders` / `stream.headers`，按名称大小写不敏感覆盖；媒体通过本地 HTTPS 入口交给代理转发 |
| 网页线路 / 解析器 | `kind: page` 提供打开原网页及已安装解析器选项；支持 `meta.kind: resolver`、`matches`、`resolver.resolve`。不内置第三方解析服务 |
| Rust 沙箱、QuickJS | 未移植；浏览器 Worker **不满足完整 HPP 安全隔离要求**，只运行可信插件 |
| 摘要 / HMAC / codec | 同步 MD5、SHA-1、SHA-256、SHA-512、HMAC；随机数、UUID、UTF-8、hex、base64、TextDecoder 字符集解码 |
| HTML 解析 | htmlparser2 + CSS 选择器、`:has()` 与节点查询；不执行脚本或加载子资源。不是完整 HTML5 树构建及 HPP 节点生命周期实现 |
| endpoints | 初始化线路列表，默认选择首项，保存选定线路；切换时重新创建插件 |
| 请求 retry / cache | GET/HEAD 对网络错误和 5xx 最多重试 2 次；仍受总时限约束。cache 提示不缓存，返回实时响应 |
| HTTP Cookie 会话 | 每个插件 Worker 独立 Cookie 罐；处理 Set-Cookie、域名、路径、过期和 Secure；支持 credentials: include / omit |
| Cookie 管理接口、网页登录 | `hg.cookies` 与 `hg.webview` 尚未实现；不会读取 Safari 登录 Cookie |
| DASH、DRM、通用视频字节变换、字幕、直播/图文/评论、云片库、自动更新 | 未实现 |

## 源码与压缩脚本

每种代理入口脚本同时提供两份文件。模块统一引用压缩版；可读版保留变量名、格式化代码和可逐行查看的内嵌脚本，方便审查。两者由同一份 `src/` 构建，功能相同。

| 软件 | 可读源码 | 模块实际引用 |
| --- | --- | --- |
| Surge / Loon | [hghub.js](dist/hghub.js) | [hghub.min.js](dist/hghub.min.js) |
| Quantumult X | [hghub-qx.js](dist/hghub-qx.js) | [hghub-qx.min.js](dist/hghub-qx.min.js) |
| Stash | [hghub-stash.js](dist/hghub-stash.js) | [hghub-stash.min.js](dist/hghub-stash.min.js) |
| Egern | [hghub-egern.js](dist/hghub-egern.js) | [hghub-egern.min.js](dist/hghub-egern.min.js) |
| Shadowrocket | [hghub-shadowrocket.js](dist/hghub-shadowrocket.js) | [hghub-shadowrocket.min.js](dist/hghub-shadowrocket.min.js) |

## 长期分发与修改域名

把 `dist` 中的文件放在自己可控的静态 HTTPS 地址。发布之前构建时指定其最终目录：

```powershell
npm ci
node scripts/build.mjs --base-url https://YOUR-HOST.example/hg --host hghub_lite.com
```

`YOUR-HOST.example` 是占位符，必须替换。本仓库发布构建使用 `https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist`。

构建同时生成自定义域名对应的 MITM 域名、匹配规则和桥接校验。配置不写入固定 IP、Host 或 DNS 地址映射；命中的请求由脚本直接返回，不需要真实 Web 服务器。

各代理脚本内嵌 HTML、CSS、主程序、Worker 和示例源，无运行时 CDN 依赖。页面底部仍显示 `0.2.0`。构建生成的 token 用于限制外部网页调用桥接；它是随页面分发的请求标记，不是账户密码，也不能把可信插件环境变成安全沙箱。

本项目为非官方移植实验。上游 HGhub 采用 PolyForm Noncommercial 1.0.0；保留原仓库许可证与来源说明，分发上游内容时遵循其许可证。本项目未附带第三方影视内容源、账号或密钥。
