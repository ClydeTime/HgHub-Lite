# HGhub Lite

在 iPhone 浏览器中浏览自己的片库、跨插件搜索、收藏影片和续播。页面由本机代理软件提供，内容来自你导入的 HPP 插件。

本项目由 [Minireel/HGhub](https://github.com/Minireel/HGhub) 演化而来，是其 HPP 插件机制在移动浏览器上的非官方适配，非独创。

## 安装

在下表找到正在使用的代理软件，复制对应的配置链接，按右栏导入并启用。六份配置共用同一份[压缩脚本](dist/hghub.min.js)，亦可查看[可读源码](dist/hghub.js)。

| 代理软件 | 配置链接 | 安装位置 |
| --- | --- | --- |
| Surge | [模块](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/HGhub.sgmodule) | 模块 → 从 URL 添加 |
| Loon | [插件](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/HGhub.plugin) | 插件 → 从 URL 添加 |
| Quantumult X | [重写资源](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/HGhub.snippet) | 重写 → 添加远程资源 |
| Stash | [覆写](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/HGhub.stoverride) | 覆写 → 通过 URL 导入，应用到当前配置 |
| Egern | [模块](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/HGhub.egern.yaml) | 工具 → 模块 → 添加 |
| Shadowrocket | [模块](https://raw.githubusercontent.com/ClydeTime/HgHub-Lite/main/dist/HGhub.shadowrocket.sgmodule) | 当前配置 → 模块 → 从 URL 添加 |

1. 开启所用代理软件的脚本或重写功能，以及 HTTPS 解密（MITM）。安装该软件生成的 CA 证书，并在 iOS「设置 → 通用 → 关于本机 → 证书信任设置」中信任。
2. Quantumult X 用户还需在 `[filter_local]` 的兜底规则前添加 `host, hghub_lite.com, direct`，并保留入口域名的 Fake IP 处理。
3. 连接代理后，在 Safari 或 Chrome 打开 `https://hghub_lite.com`。进入「插件 → 添加订阅 / 插件」，输入自己的订阅地址，勾选并安装信任的内容源。

## 使用

- **首页**可切换内容源和频道。打开影片后选择播放源与分集，同一列表支持手动切到下一集和播完自动切集。部分线路需要在来源网页播放。
- **搜索**默认查询全部可用插件，也可限定当前插件或多选来源。结果按来源分组。
- **我的**集中管理收藏、观看历史和成人控制。标记为成人内容的插件默认隐藏，确认开启后可见。

## 数据保存在哪里

订阅列表存于代理软件，键名为 `hghub.sub`。观看历史、分集进度、收藏、已安装插件及页面设置存于当前浏览器的本站数据中。

视频实际开始播放后，片库按插件和影片更新历史，保留最近 100 部。Safari 和 Chrome 各自保存记录。想接着看，请用上次观看时的浏览器和同一配置文件。清除该浏览器的本站数据会删除其中的历史和进度，代理里的订阅列表仍会保留。
