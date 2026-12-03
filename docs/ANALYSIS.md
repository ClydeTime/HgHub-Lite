# 分析与实现决策

分析日期：2026-12-03。HGhub 固定提交：`9a2585edd21ed6117625d97894290d6c6558f2b5`。源码保存在 `upstream/`，没有修改上游仓库。

## HGhub 如何工作

HGhub 是通用播放器，不是站点数据集合。React/TypeScript 负责界面，Tauri IPC 把请求交给 Rust 宿主。`src/plugins/client.ts` 调用 `invoke('hpp_manage', {action, params})`；直接把 Vite 输出放进 Safari，不会自动获得这些宿主命令。

HPP 插件是一个 JS ES module，导出 `meta` 与 `default(hg)`。宿主提供 `hg.http`、设置、存储、HTML 解析、加密等功能；插件返回首页、搜索、详情、解析等能力。内容源与宿主界面分离，这使得移植可以复用插件接口，而不需要把具体影视站逻辑写死进页面。

完整 HPP 协议要求可中断、独立内存预算的引擎运行时；其运行时章节明确指出 Worker/iframe 不能满足全部要求。原生媒体层还承担请求头、Cookie、Range、HLS 清单/分片、资源变换、解析器及会话生命周期。代理软件的短时 JavaScript 回调不能直接替代这些设施。

因此，本次没有复制一个实际上不能工作的 React 页面，也没有宣称 Worker 是完整 HPP 宿主。交付的是明确限定范围的独立轻量适配器，原始插件接口在可支持的闭环内保持一致。

## Biliverse 借鉴点

检查了 `Biliverse/Enhanced` 的 `template/surge.handlebars`、`template/loon.handlebars`，以及 `Biliverse/BoxJs`。Enhanced 的配置页面通过 `/settings/` 路径提供 HTML/CSS/bridge，并用脚本拦截 `/api/get|set|delete`；这与本次需求中的自定义入口网页属于相同实现方向。

本次借鉴的是 **页面路由与脚本 API 分离**、平台分别生成配置和精准匹配域名。没有复制 Bilibili 私有接口或增强逻辑，也没有使用 Biliverse 的商标来暗示兼容关系。

## 采用的链路

```text
Safari → https://hghub.test/
       → Surge/Loon http-request 脚本
       → $done({response: {status, headers, body}}) 返回内嵌页面

页面 → 独立模块 Worker → HPP 插件方法
插件 hg.http.fetch → 主页面 RPC → 同源 /api/fetch
       → $httpClient → 内容源 API → 文本/JSON 返回

resolvePlayback → HTTPS MP4 / HLS URL → Safari <video>
```

Surge 与 Loon 都提供 `response` 形式的请求短路返回，故可共用一个业务脚本。两者 `$httpClient` 超时单位不同：本次按 Surge 秒、Loon 毫秒转换。关闭自动重定向后，由 Worker 对 GET/HEAD 逐跳处理，桥接端逐跳校验允许域名。

HTTP API 桥接解决浏览器跨域 API 访问；它不自动解决视频防盗链、加密或 DRM。CSP、同源检查、token 和明确域名授权用于约束入口，但不是敌对插件沙箱。域名允许列表也不实现完整 DNS 私网地址校验，不能把它描述成通用安全代理。

## 后续最有价值的动作

1. 在一台 iPhone 上分别验收 Surge 与 Loon 的 Host/MITM、脚本缓存和 Worker 支持。
2. 拿到用户实际使用的一个 HPP 插件后，列出它真实依赖的 API；按这个样本补适配，而不是猜测全量兼容。
3. 若该插件依赖媒体 Referer，优先给明确的媒体域名生成专属请求头重写。不要全局改写请求头；若涉及逐集不同令牌或跨域 HLS，需要单独设计会话映射。
4. 若主要插件依赖完整 crypto/html/webview 或分片变换，选择原生 HPP 宿主或独立服务端桥接路线，而不是在短时代理脚本中模拟完整 Rust 运行时。

## 一手资料

- [HGhub 仓库与说明](https://github.com/Minireel/HGhub/tree/9a2585edd21ed6117625d97894290d6c6558f2b5)
- [HPP 插件文件](https://github.com/Minireel/HGhub/blob/9a2585edd21ed6117625d97894290d6c6558f2b5/docs/plugin-protocol/01-plugin-file.md)
- [HPP 运行时约束](https://github.com/Minireel/HGhub/blob/9a2585edd21ed6117625d97894290d6c6558f2b5/docs/plugin-protocol/02-runtime.md)
- [HPP 宿主 API](https://github.com/Minireel/HGhub/blob/9a2585edd21ed6117625d97894290d6c6558f2b5/docs/plugin-protocol/04-host-api.md)
- [Surge HTTP request 脚本](https://manual.nssurge.com/scripting/http-request.html)
- [Surge JavaScript API](https://manual.nssurge.com/scripting/api.html)
- [Loon 官方脚本类型](https://github.com/Loon0x00/LoonManual/blob/master/docs/cn/script.md)
- [Loon 官方脚本 API](https://github.com/Loon0x00/LoonManual/blob/master/docs/cn/script_api.md)
- [Loon 插件与 Host 支持](https://github.com/Loon0x00/LoonManual/blob/master/docs/cn/plugin.md)
- [Biliverse Surge 模板](https://github.com/Biliverse/Enhanced/blob/27dada480261e9857cdb7b95049f5fef8dcc1595/template/surge.handlebars)
- [Biliverse Loon 模板](https://github.com/Biliverse/Enhanced/blob/27dada480261e9857cdb7b95049f5fef8dcc1595/template/loon.handlebars)
