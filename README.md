# HGhub Proxy Lite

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

启用导入项、脚本和 MITM，在 iOS 中信任所用代理软件的证书，等待脚本下载完成，然后在 Safari 地址栏输入 **`https://hghub_lite.com/`**。页面右上角会显示接管请求的代理软件。使用 GitHub 安装不需要启动电脑服务。

`hghub_lite.com` 是代理接管的本地入口，没有公网网站。主机名包含下划线，部分客户端或 iOS 的 DNS、证书检查可能拒绝它；目前六款适配均未在 iPhone 真机验收。遇到证书或解析报错时，自建版本可用 `--host hghub-lite.test` 生成标准主机名的全套配置。只对配置中的准确域名启用 MITM。

Quantumult X 的重写资源不带主配置的 DNS/分流段。把以下条目合并到已有区段；在 `[filter_local]` 中放在兜底规则之前。使用支持关闭重定向和自动 Cookie 的版本（至少 build 934）。如果客户端不加载远程脚本，保存 [hghub-qx.js](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/hghub-qx.js) 到 Quantumult X 的 `Scripts` 目录，把重写里的脚本地址改成 `hghub-qx.js`，作为本地重写使用。

```ini
[dns]
address=/hghub_lite.com/198.18.0.19

[filter_local]
host, hghub_lite.com, direct
```

升级时刷新模块和脚本；旧入口 `hghub.test` 的浏览器数据留在原域名。需要查看旧数据时，可以临时使用旧构建的 [Surge 模块](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/3abc629e8fa2b2f987c793bc37ae7ccd848a759a/dist/HGhub.sgmodule) 或 [Loon 插件](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/3abc629e8fa2b2f987c793bc37ae7ccd848a759a/dist/HGhub.plugin)，并将其 `script-path` 也指向旧提交的 [hghub.js](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/3abc629e8fa2b2f987c793bc37ae7ccd848a759a/dist/hghub.js)。

### 局域网安装与测试

电脑需要 Node.js 24+。在 PowerShell 运行：

```powershell
# 先在 PowerShell 中进入项目目录
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

1. iPhone 与电脑连接同一个局域网。窗口会列出各网卡的安装地址，选实际 Wi-Fi 网卡地址，不选 VMware、VPN 或虚拟网卡。
2. 在 **Surge 的模块管理中添加 URL**，使用 `http://电脑局域网IP:8787/download/HGhub.sgmodule`；或在 **Loon 的插件管理中添加 URL**，使用 `http://电脑局域网IP:8787/download/HGhub.plugin`。只安装当前使用的软件对应文件。
3. 启用模块/插件、脚本及 MITM。按该代理软件的流程安装证书，并在 iOS「设置 → 通用 → 关于本机 → 证书信任设置」信任对应证书。只为 `hghub_lite.com` 增加 MITM，不需要全站解密。
4. 等待 `hghub.js` 下载成功。在 Safari 输入完整地址 **`https://hghub_lite.com/`**。代理须正在接管 Safari 流量。
5. 页面右上角显示 `Surge · 已连接` 或 `Loon · 已连接` 后，打开插件页，点击 **安装公开测试片源**。测试源包含 MDN MP4 和 Apple HLS；前者先验证基础闭环。
6. 安装下载完成后可关闭电脑安装服务。重新下载安装或更新时，再运行 `start.ps1`。如果代理软件清除了远程脚本缓存，需重新提供下载服务。

Windows 防火墙若拦截，需允许 Node 在你信任的专用网络接受 8787 端口连接。本项目没有修改防火墙。局域网分发没有 TLS，仅用于你信任的网络；长期分发使用下面的 HTTPS 方式。

`npm run build` 默认生成 `script-path=hghub.js` 的本地版本。直接导入该版本时，需要同时把 `dist/hghub.js` 导入代理软件的本地脚本目录。上述 `/download/` 地址会自动写入当前局域网脚本 URL。

## 导入自己的内容源

支持单个 HPP `.js` 文件、粘贴代码及 HTTPS 网址。网址会按内容识别插件或 `manifest.json` 清单。输入订阅 URL，点击「从网址导入」，勾选条目并点击「导入所选插件」。也可以只保存订阅；「刷新订阅」重新读取清单并标记新插件、更新和旧版本，不会自动安装。新增和较新版本默认勾选，同版本可手动重装。

订阅 URL、名称和上次读取时间保存在 Safari 网站数据的 `localStorage`（`hg.subscriptions`）。刷新时重新请求清单。已安装插件及其设置另存于 `hg.plugins`。清除该网站数据或更换域名会让原记录不可见。代理软件的脚本存储只用于允许请求的域名；不存订阅。

下载相对路径以重定向后的清单 URL 为准，下载后校验插件 ID 和版本。导入时会授权你输入的下载域名，以及你确认的所选插件下载域名；跨域重定向目标和内容 API 域名仍需在「允许请求的域名」中添加。

已验证 [HGhub-Plugin 订阅](https://gitea.com/WEP-56/HGhub-Plugin/raw/branch/main/manifest.json)。导入后可在「允许请求的域名」中追加 `ys.cxkjg.cn`（创享影视）和 `www.kanmovie.com.cn`（西瓜影视）；两者的真实首页在桌面模拟环境中均已加载。其它六项的状态见 [验证记录](docs/VALIDATION.md)。

原仓库示例可以从本地 `upstream/examples/plugin-hello.js` 导入；进入插件设置填写自己的 **HTTPS MP4 地址**，保存后从浏览页进入「示例短片」。示例本身没有内置电影资源。HGhub 上游也不提供默认内容源。

自定义普通视频也可使用内置测试源的「自定义 HTTPS 视频地址」设置，保存后浏览页会出现「我的视频」。HLS 需要插件返回 `format: 'hls'`，自定义地址这个设置按 MP4 使用。

## 支持范围

| 能力 | 当前情况 |
| --- | --- |
| HPP `meta` + 默认工厂 | 支持单文件 ES module，`protocol: 1` |
| URL 订阅 | 清单预览、勾选安装、保存、手动刷新及版本比较 |
| 首页、搜索、详情、选集 | `home.getSections`、`search.search`、`media.getDetail`、`media.resolvePlayback` |
| 分页 | 首页分区分页、搜索结果分页、`media.listEpisodes`；未实现分区内 `home.listSection` |
| 设置 | text/password/switch/number/select；浏览器本地存储 |
| 插件存储 | JSON 子集；get/set/delete/keys/clear、TTL；每插件约 1 MiB 字符计数限制，非 HPP 完整字节配额 |
| 网络 | HTTPS；GET/HEAD/POST/PUT/PATCH/DELETE；文本/JSON；query、JSON/form body、显式请求头 |
| 重定向 | 插件 API 的 GET/HEAD 手动跟随，最多 5 次；逐跳检查允许域名；跨 origin 去掉 Cookie/Authorization |
| 收藏、续播 | 保存在当前 Safari 网站数据中；清除网站数据会丢失 |
| MP4 | 无特殊请求头的 HTTPS progressive 流，浏览器原生播放 |
| HLS | Safari 原生 HLS；只支持不需要额外媒体请求头/变换的流；尚未真机验收 |
| 请求预算 | 代理单跳最多 15 秒；Worker 调用最多 20 秒，初始化 5 秒；超时终止 Worker |
| 媒体防盗链头 | 暂不支持。带 `defaultHeaders` / `stream.headers` 的流会明确拒绝，不会假装设置成功 |
| Rust 沙箱、QuickJS | 未移植；浏览器 Worker **不满足完整 HPP 安全隔离要求**，只运行可信插件 |
| HTML 解析、同步加密/codec、Cookie 罐、网页登录、endpoints | 未移植；声明为 `requires` 时拒绝启用，调用缺失 API 时明确报错 |
| 解析器、DASH、DRM、资源变换、字幕、直播/图文/评论、云片库、自动更新 | 未实现 |

不会把视频字节装进 `$httpClient` 再逐片转发。视频仍由 Safari 经正常代理规则直接拉取，这避免了把大文件塞进短时脚本内存，但也意味着本版无法处理特殊媒体请求头。

网络桥关闭宿主自动 Cookie 和自动重定向；插件只能显式发送自己提供的 Cookie/Authorization。不支持自动登录会话。只有当前来源搜索，没有聚合搜索。

## 长期分发与修改域名

把 `dist` 中的文件放在自己可控的静态 HTTPS 地址。发布之前构建时指定其最终目录：

```powershell
node scripts/build.mjs --base-url https://YOUR-HOST.example/hg --host hghub_lite.com
```

`YOUR-HOST.example` 是占位符，必须替换。本仓库发布构建使用 `https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist`。

构建同时生成自定义域名对应的 Host 映射、MITM 域名、匹配规则和桥接校验。DNS 映射到 `198.18.0.19`，命中的请求由脚本直接返回，不依赖该地址有真实 Web 服务。

各代理脚本内嵌 HTML、CSS、主程序、Worker 和示例源，无运行时 CDN 依赖。页面底部仍显示 `0.2.0`。构建生成的 token 用于限制外部网页调用桥接；它是随页面分发的请求标记，不是账户密码，也不能把可信插件环境变成安全沙箱。

## 开发与检查

```powershell
npm run build
npm test
npm run dev
```

无 npm 依赖，无需 `npm install`。浏览器预览地址为 `http://localhost:8787`；预览服务器在 Node VM 中运行与手机相同的生成脚本，并模拟代理 API。Node 网络请求使用 `--use-env-proxy`，以支持当前机器配置的环境代理。

- `src/bridge.js`：共享桥接与域名授权；`src/proxy-runtime.js` 和 `src/egern-runtime.js` 适配代理 API。
- `src/worker.js`：HPP 子集运行时。
- `src/app.js`：移动端页面与本地数据。
- `scripts/build.mjs`：六款代理配置和配套脚本生成器。
- `scripts/serve.mjs`：本地模拟与安装下载服务，生产运行不需要。
- `tests/bridge.test.mjs`：桥接边界和双平台调用参数检查。
- `docs/ANALYSIS.md`：原项目分析、Biliverse 借鉴点、后续工作边界。
- `docs/VALIDATION.md`：已观察到的测试结果和真机验收清单。

## 故障定位

- 页面完全打不开：确认模块脚本下载成功、MITM 已开且证书受信任、Host 映射生效，且此域名未被其他更早的重写抢先匹配。
- 页面能开但桥接失败：检查右上角状态，重新加载页面以取得与当前脚本一致的 token。
- 域名未授权：在插件页加入准确的 API/重定向域名，不使用 `*`。
- 插件缺失能力：查表判断是否在本版范围；通用 HGhub 插件不保证可直接使用。
- 详情正常但播放失败：先试内置 MDN MP4；检查 Safari 编码支持、媒体来源、网络规则以及是否需要 Referer/Cookie/加密变换。
- 超时后来源不可用：重新选择来源重建 Worker。

本项目为非官方移植实验。上游 HGhub 采用 PolyForm Noncommercial 1.0.0；保留原仓库许可证与来源说明，分发上游内容时遵循其许可证。本安装包未附带第三方影视内容源、账号或密钥。
