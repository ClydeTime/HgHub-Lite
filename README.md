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

支持 [HGhub-Plugin 订阅](https://gitea.com/WEP-56/HGhub-Plugin/raw/branch/main/manifest.json)。本次已验证看剧AI的真实游客会话及视频播放、片库的真实首页封面。站点 HTTP 403、超时及内容权限仍取决于来源服务；不保证全部来源和视频始终可用，详见 [验证记录](docs/VALIDATION.md)。

### 成人控制

标记 `meta.mature: true` 的内容源默认隐藏。在独立的「设置」页点击「成人控制」，再点击「我已成年，同意开启」。它控制所有已安装及以后导入的成人内容源；开启本身不会请求内容页，选择来源后才加载。

关闭后立即停止所有成人内容源的 Worker，并隐藏其浏览、搜索、封面和收藏入口。收藏记录不删除，重新同意后才可显示。开关状态保存在当前 Safari 网站数据中；清除网站数据后恢复默认关闭。此开关是用户选择，不是年龄身份认证。

### 是否需要配置可用域名

不需要手填域名白名单，也不需要购买或部署网站。`hghub_lite.com` 是页面的虚拟入口；插件访问的 API 站点则必须实际可达，两者用途不同。逐个填写域名不是代理请求接口的必备条件；本项目将信任边界放在安装插件时的确认上，避免遗漏 `www` 子域名、动态线路和重定向目标导致误拦截。

桥接仍校验 token、请求来源、HTTPS、请求大小和超时，拒绝 IP 字面量、常见内网名称及本地入口。**安装的插件可以请求任意符合上述规则的公网域名**，因此只安装你信任的代码。这些检查不是完整沙箱，也不检查 DNS 最终是否解析到私有地址；不应据此运行不可信插件。

原仓库的 `examples/plugin-hello.js` 可以作为文件导入；进入插件设置填写自己的 **HTTPS MP4 地址**，保存后从首页进入「示例短片」。示例本身没有内置电影资源。HGhub 上游也不提供默认内容源。

自定义普通视频也可使用内置测试源的「自定义 HTTPS 视频地址」设置，保存后首页会出现「我的视频」。HLS 需要插件返回 `format: 'hls'`，自定义地址这个设置按 MP4 使用。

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

媒体桥只登记播放地址与请求头，不把完整 HLS 清单放进注册请求。播放列表由代理按需获取；超过 256 KiB 的清单也能处理，上限为 2 MiB 字符。媒体可来自公网 HTTP(S) 域名，浏览器始终访问本地 HTTPS 入口，避免直接嵌入 HTTP 资源。

Surge、Loon、Stash、Egern、Shadowrocket 对不带 Cookie / Authorization 的分片和 MP4 使用请求 URL / 请求头改写，由代理网络引擎转发，保留 Range 与 HEAD。Quantumult X 的 echo 返回接口不同，使用二进制响应桥接；带凭据资源也使用该通道。该通道的 progressive 请求限制为每次最多 2 MiB，要求上游正确返回 HTTP 206；单个缓冲资源检查上限 8 MiB，仍受代理脚本自身内存与执行时间限制。未做六款软件的真机连续播放验收。

媒体会话存放在代理软件的 `hghub.playback`，最多 4 组、有效期 6 小时。换集、切换页面时释放当前会话；重新选集可创建新会话。Cookie / Authorization 不转交给不同 origin、HTTP 子资源或解析器插件。这个键与订阅键 `hghub.sub` 独立。

网络桥关闭代理 App 全局自动 Cookie 和自动重定向。`hg.http.fetch` 默认使用当前插件 Worker 的独立 Cookie 罐：收到 Set-Cookie 后，按目标域名、路径等规则自动携带；`credentials: omit` 不读取或写入这个罐。显式 Cookie 头覆盖自动 Cookie。

会话 Cookie 只在当前 Worker 内存中，重新加载来源或页面后清空；插件可重新执行来源站点提供的正常游客流程。它与 Safari Cookie、代理 App 的全局 Cookie 存储及 `hghub.sub` 订阅存储不同，不会从其他插件借用会话。只有当前来源搜索，没有聚合搜索。

图片请求头按名称大小写不敏感合并。空 Referer 使用浏览器的 no-referrer；需要额外请求头或 AES-CBC 变换的封面通过二进制桥接下载，变换后以 Blob 图片显示。通用视频字节变换尚未实现。

网页线路与媒体地址分开处理。只有网页时不显示空播放器；可打开来源网页，或使用自己安装并信任的匹配解析器。解析器与来源使用独立 Worker、Cookie 罐和存储，解析器不能再次返回网页形成递归链。没有匹配解析器时，本项目不会擅自拼接公共解析服务地址，也不能把付费网页自动变成直链。

## 源码与压缩脚本

每种代理入口脚本同时提供两份文件。模块统一引用压缩版；可读版保留变量名、格式化代码和可逐行查看的内嵌脚本，方便审查。两者由同一份 `src/` 构建，功能相同。

| 软件 | 可读源码 | 模块实际引用 |
| --- | --- | --- |
| Surge / Loon | [hghub.js](dist/hghub.js) | [hghub.min.js](dist/hghub.min.js) |
| Quantumult X | [hghub-qx.js](dist/hghub-qx.js) | [hghub-qx.min.js](dist/hghub-qx.min.js) |
| Stash | [hghub-stash.js](dist/hghub-stash.js) | [hghub-stash.min.js](dist/hghub-stash.min.js) |
| Egern | [hghub-egern.js](dist/hghub-egern.js) | [hghub-egern.min.js](dist/hghub-egern.min.js) |
| Shadowrocket | [hghub-shadowrocket.js](dist/hghub-shadowrocket.js) | [hghub-shadowrocket.min.js](dist/hghub-shadowrocket.min.js) |

独立示例也提供 `demo.js` / `demo.min.js`。压缩由固定版本的 Terser 在构建时完成，内嵌的主程序、Worker、订阅工具及示例插件也会压缩；手机运行时不下载构建依赖。体积记录在 [build-info.json](dist/build-info.json)。加密、Cookie、HTML 和选择器依赖由 esbuild 打入对应页面脚本与 Worker；依赖许可证内嵌于分发脚本，并汇总于 [THIRD-PARTY-NOTICES.txt](docs/THIRD-PARTY-NOTICES.txt)。

## 长期分发与修改域名

把 `dist` 中的文件放在自己可控的静态 HTTPS 地址。发布之前构建时指定其最终目录：

```powershell
npm ci
node scripts/build.mjs --base-url https://YOUR-HOST.example/hg --host hghub_lite.com
```

`YOUR-HOST.example` 是占位符，必须替换。本仓库发布构建使用 `https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist`。

构建同时生成自定义域名对应的 MITM 域名、匹配规则和桥接校验。配置不写入固定 IP、Host 或 DNS 地址映射；命中的请求由脚本直接返回，不需要真实 Web 服务器。

各代理脚本内嵌 HTML、CSS、主程序、Worker 和示例源，无运行时 CDN 依赖。页面底部仍显示 `0.2.0`。构建生成的 token 用于限制外部网页调用桥接；它是随页面分发的请求标记，不是账户密码，也不能把可信插件环境变成安全沙箱。

## 故障定位

- 页面完全打不开：确认模块脚本下载成功、MITM 已开且证书受信任、代理的 Fake IP / DNS 接管有效，且此域名未被其他更早的重写抢先匹配。
- 页面能开但桥接失败：检查右上角状态，重新加载页面以取得与当前脚本一致的 token。
- 上游 HTTP 403 / 超时：检查代理网络和来源站点；有站点线路选项时可切换。页面不再要求手填域名。
- 成人内容源未出现在来源列表：在设置页开启成人控制并确认。
- 插件无法启用：点击该插件的「重新启用」重试，具体接口限制见支持范围。
- 仍看到「域名未授权」：当前代码没有这一报错。更新模块，使脚本链接的 `?build=` 标识一并更新；确认没有重复模块抢先处理入口，然后刷新脚本与 Safari。
- AUTH_REQUIRED：当前已支持正常 HTTP 游客 Cookie。如果来源仍要求账户登录或额度，请遵循来源要求；本项目不替代站点授权。
- 插件缺失能力：查表判断是否在本版范围；通用 HGhub 插件不保证可直接使用。
- 详情正常但播放失败：先试内置 MDN MP4；检查 Safari 编码支持、媒体来源、网络规则以及是否需要 Referer/Cookie/加密变换。
- 网页线路：使用「打开来源网页」，或导入匹配该网站的 HPP 解析器；也可选择作品的其他播放线路。
- 上游不是 HLS、媒体返回 403、请求超时：页面会保留媒体桥的具体错误。换线路或重新选集可重建会话；脚本无法修复来源关站、网络封锁或站点授权要求。
- Quantumult X 或带凭据的 MP4 提示 Range 不受支持：该来源不能通过分段缓冲播放；可选其他线路。脚本不会尝试一次下载完整影片。
- 超时后来源不可用：重新选择来源重建 Worker。

本项目为非官方移植实验。上游 HGhub 采用 PolyForm Noncommercial 1.0.0；保留原仓库许可证与来源说明，分发上游内容时遵循其许可证。本项目未附带第三方影视内容源、账号或密钥。

### PPnix HLS 修正

PPnix 的 AES-128 密钥接口返回 32 字节，而已验证的分片使用前 16 字节。本项目仅对该来源的指定密钥地址做修正，通过本地 HTTPS 入口提供播放列表和 16 字节密钥，分片使用上述媒体桥。清单不再作为一个大 JSON 提交，而是按需读取。此修正经过真实分片解密验证，iPhone 真机连续播放仍待验证。详见 [验证记录](docs/VALIDATION.md)。
