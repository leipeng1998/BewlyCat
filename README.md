# BewlyCat for Safari · 个人自用版

> [!IMPORTANT]
> **个人自用，由 AI（Codex）在本机编译。**
>
> 我用 Codex 在上游 Safari 适配版的基础上修改了代码，并在自己的 Mac 上完成编译和测试。本仓库仅分享源码、测试、构建脚本和文档，不提供编译好的扩展或安装包。

<p align="center"><img src="./assets/icon-512.png" alt="BewlyCat" width="128"></p>

面向 macOS Safari 的哔哩哔哩网页扩展。它在 B 站网页内提供自定义首页、播放器增强、评论过滤和收藏夹整理。默认使用 Web 推荐，浏览和播放不需要额外扫码。

这个个人 Fork 以 [keleus/BewlyCat 1.8.10](https://github.com/keleus/BewlyCat/releases/tag/v1.8.10) 为基础，沿用 [shiinayane 的 Safari 适配](https://github.com/shiinayane/BewlyCat-Safari/tree/3b1c1ac9477f7578c8bcd3446ff16d2d24b5a515)。这里提供**源码、测试和本地构建脚本**。没有预编译安装包，也没有发布到 App Store。

[本次修复](#本次修复) · [功能](#功能) · [构建与安装](#构建与安装) · [权限与隐私](#权限与隐私) · [验证与更新](#验证与更新) · [许可与致谢](#许可与致谢)

### 代码来源

| 项目                                                                                                                                | 提供的内容                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [keleus/BewlyCat](https://github.com/keleus/BewlyCat/blob/v1.8.10/README.md)                                                        | 首页、播放器、评论与收藏夹等网页功能。原项目说明中保留完整功能列表和其他浏览器的安装方式。                |
| [shiinayane/BewlyCat-Safari](https://github.com/shiinayane/BewlyCat-Safari/blob/3b1c1ac9477f7578c8bcd3446ff16d2d24b5a515/README.md) | Safari 构建配置、网页请求转发、语言和剪贴板等兼容处理。本分支从该项目的 `3b1c1ac` 继续开发。              |
| 本分支                                                                                                                              | 下列三项修复、回归测试和[本地宿主源码](local-macos)。宿主显示扩展启用状态，并提供进入 Safari 设置的按钮。 |

## 本次修复

| 功能           | 使用方式和边界                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App 推荐授权   | Safari 只在浏览器会话内存中保存访问令牌和刷新令牌。点「取消授权」会清除本地令牌，并向 B 站请求撤销。只有服务端确认成功才会提示已撤销。                  |
| 批量整理收藏夹 | 设置页将复制请求交给同一账号的 B 站首页或视频页。只在主页面执行，逐批检查账号。目标收藏夹已经有的视频会跳过。关闭标签页导致结果不明时，不自动重复提交。 |
| 更新检查       | 「关于」页比对 Safari 适配仓库的 `safari` 分支与本地构建所用的提交。即使版本号没变，也能看到分支变化。检查失败时会显示手动查看入口。                    |

**退出 Safari 会清掉会话内令牌。** 若还希望 B 站撤销这次 App 授权，请在退出前点「取消授权」。网络异常或服务端未确认时，可以前往 [B 站登录设备管理](https://www.bilibili.com/h5/validate/device) 核对相应会话。App 推荐下次启动需重新扫码。Web 推荐不受影响。

## 功能

- **首页与搜索**　切换网页推荐、App 推荐和去个性化搜索，按关键词、UP 主、点赞与播放比例筛选视频。可切换原版首页、调整顶栏和 Dock。
- **播放器**　提供宽屏布局、画中画、快捷键、倍速记忆、合集播放、沉浸式浏览和视频环境光。局部音量均衡的处理方式见[算法与资源管理](docs/local-loudness.md)。
- **动态与评论**　支持动态互动、树状回复、分页选项和暗色主题。AI 评论过滤默认关闭。
- **收藏与稍后再看**　在「设置 → 站内增强 → 收藏与稍后再看」中设置 UP 主、分区或标题规则。手动整理只会复制命中的视频，原收藏保留。整理期间请保留一个已登录相同账号的 [B 站首页](https://www.bilibili.com/) 标签页。
- **外观与设置**　安装后点工具栏图标打开独立设置页。在「通用」里可分别开关页面、评论、播放器等模块。Safari 版适配了中文语言识别、复制和深色模式，不提供浏览器跨设备设置同步。

使用其他浏览器可以直接查看上游的 [Chrome](https://chromewebstore.google.com/detail/bewlycat/oopkfefbgecikmfbbapnlpjidoomhjpl)、[Edge](https://microsoftedge.microsoft.com/addons/detail/bewlycat/aaammfjdfifgnfnbflolojihjfhdploj) 和 [Firefox](https://addons.mozilla.org/firefox/addon/bewlycat/) 商店版本。这些商店版本由原项目维护。

## 构建与安装

扩展声明最低 Safari 18。本仓库的本地打包脚本面向 macOS 15 或更高版本。准备 Git、Node.js 24、pnpm 11 和 Apple 命令行工具。使用 Xcode 签名时需安装完整 Xcode。

### 1. 从源码构建

使用 Git 时执行以下命令。如果手头已有源码压缩包，解压后进入含有 `package.json` 的目录，从第三行开始执行。

```sh
git clone --branch safari https://github.com/leipeng1998/BewlyCat.git
cd BewlyCat
pnpm install --frozen-lockfile --ignore-scripts
pnpm build-safari
```

产物位于 `extension-safari/`。构建时可能联网下载贡献者图片。下面任选一种加载方式即可。

### 2. 选择加载方式

**本机个人使用**　运行以下脚本，终端最后一行会输出生成的扩展宿主应用路径。

```sh
bash local-macos/package.sh
```

将生成的 `BewlyCat Safari.app` 移到「应用程序」。这个宿主只负责在 Safari 中注册扩展、打开扩展设置和查询状态，所有网页功能都在 Safari 中运行。它使用本机临时签名，未经 Apple 开发者签名或公证。

1. 打开 Safari「设置 → 高级」，勾选「显示网页开发者功能」。
2. 在「设置 → 开发者」中允许未签名扩展，并按 macOS 提示完成验证。该选项会影响本次会话的所有未签名扩展，退出 Safari 后自动重置。请先检查本机其他扩展。
3. 打开宿主应用，在 Safari「设置 → 扩展」勾选 BewlyCat。仅授权下方列出的站点，刷新 B 站页面。
4. 如果退出 Safari 后扩展不可用，重新检查开发者选项和扩展状态。无需重复编译。

**只做临时测试**　在 Safari「设置 → 开发者」点「添加临时扩展」，选择上一步的 `extension-safari/`。临时扩展会在退出 Safari 或经过 24 小时后移除。详见 [Apple 的 Safari 扩展运行说明](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension)。

**使用自己的开发者签名**　安装完整 Xcode 后运行以下命令，再为宿主和扩展两个目标配置同一开发团队以及匹配的唯一 Bundle ID，构建并运行 macOS 目标。

```sh
pnpm convert-safari
open extension-safari-macos/BewlyCat/BewlyCat.xcodeproj
```

### 3. 检查安装

在 B 站首页点扩展图标，确认设置能打开。使用本机打包脚本并按上面的路径安装时，还可以查询 Safari 返回的启用状态。

```sh
"/Applications/BewlyCat Safari.app/Contents/MacOS/BewlyCat Safari" --status
```

`enabled` 代表已启用，`disabled` 代表尚未启用，`unavailable` 代表 Safari 暂时无法返回状态。站点访问仍需在 Safari 里单独确认。

### 常见问题

- **打开应用后只看到状态窗口**　这是宿主的正常界面。选择「打开 Safari 扩展设置」，启用后访问 [B 站首页](https://www.bilibili.com/)。要调整插件功能，请点 Safari 工具栏中的 BewlyCat 图标。
- **扩展列表里找不到 BewlyCat**　确认宿主已移到「应用程序」并打开过。使用本机临时签名时，请检查这次 Safari 会话是否仍允许未签名的扩展。
- **已经启用，但网页没有变化**　检查当前 Safari 浏览器个人资料是否启用了 BewlyCat，允许访问下表中的站点，然后重新载入原有标签页。若只剩个别功能不可用，请检查「通用」中的模块开关。
- **从其他 Safari 版本迁移**　旧版可能在本地保存过 App 令牌。建议先在旧版取消授权并核对 B 站登录设备，再停用旧版。不同扩展标识的存储互相隔离，本分支无法清理其他扩展的数据。

## 权限与隐私

| 权限或网络请求                        | 用途                                                                                                                                                                              |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `*.bilibili.com`、`*.hdslb.com`       | 在匹配的 B 站页面加载功能，访问 B 站接口与静态资源。具体页面见[脚本注入范围](src/constants/contentScript.ts)。                                                                    |
| `cookies`                             | 识别登录状态、账号与站内请求所需的信息。扩展能按操作修改收藏、关注、动态和历史等账号数据。                                                                                        |
| `storage`                             | 保存设置、缓存及标签页之间的变更标记。Safari 的 App 授权令牌保存在会话存储。                                                                                                      |
| `declarativeNetRequestWithHostAccess` | 对已授权域名的特定请求调整请求头，兼容站内接口。详见[权限清单](src/manifest.ts)和[网络规则](assets/rules.json)。                                                                  |
| GitHub、图片来源和可选服务            | 「关于」页访问 GitHub 公开接口查看更新，贡献者图片、在线壁纸可能访问第三方。开启 AI 评论过滤后，会将待判断的评论等文本发送至 B 站的 Index-Translate 接口，请求不携带登录 Cookie。 |

不需要 App 推荐时可直接使用默认 Web 模式。若已安装其他会重写 B 站首页或播放器的扩展，建议先单独启用一个，以便定位冲突。

## 验证与更新

```sh
pnpm exec vitest run --maxWorkers=2
pnpm lint
pnpm typecheck
pnpm build-safari
```

测试覆盖 Safari 接口路由、收藏夹复制、会话令牌、撤销响应和更新检测。账号相关测试使用模拟响应，真实撤销结果以 B 站返回为准。自动化检查无法替代 Safari 实机验证。

- 更新本 Fork 时，在工作区干净的情况下执行 `git pull --ff-only`，重新安装锁定依赖并构建。更新前可先在扩展设置里导出配置。
- 「关于」页跟踪 [Safari 适配来源](https://github.com/shiinayane/BewlyCat-Safari/commits/safari)，不会自动安装新代码。维护者合入新的适配提交后，应同步更新 [package.json](package.json) 的 `safariBaseCommit`，再运行上面的检查。
- 提交问题时请提供 Safari 版本、复现步骤和相关设置。请勿附带 Cookie、二维码、访问令牌或含有个人资料的完整日志。

## 许可与致谢

这是浏览器扩展的个人维护分支。保留了原项目版权声明和[完整许可条款](LICENSE)。请遵守上游关于独立客户端、封装及分发的限制。仅在本地构建供个人使用，不分发编译产物。

感谢 [BewlyBewly](https://github.com/BewlyBewly/BewlyBewly)、[keleus/BewlyCat](https://github.com/keleus/BewlyCat)、[shiinayane/BewlyCat-Safari](https://github.com/shiinayane/BewlyCat-Safari) 和[历代贡献者](https://github.com/keleus/BewlyCat/graphs/contributors)。

项目也参考了 [vitesse-webext](https://github.com/antfu/vitesse-webext)、[bilibiliHome](https://github.com/indefined/UserScripts/tree/master/bilibiliHome)、[bilibili-app-recommend](https://github.com/magicdawn/bilibili-app-recommend)、[Bilibili-Evolved](https://github.com/the1812/Bilibili-Evolved)、[bilibili-API-collect](https://github.com/SocialSisterYi/bilibili-API-collect) 和 [PiliPlus](https://github.com/bggRGjQaUbCoE/PiliPlus)。更多开发信息见[上游贡献指南](docs/CONTRIBUTING-cmn_CN.md)。
