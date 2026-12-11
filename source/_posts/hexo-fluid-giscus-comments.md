---
title: 告别 Valine：用 giscus 给 Hexo Fluid 博客接入 GitHub Discussions 评论
date: 2026-12-08 17:35:00
tags:
  - Hexo
  - Fluid
  - giscus
categories:
  - 建站记录
excerpt: LeanCloud 即将停服，老博客的 Valine 评论区早已打不开。这篇记录如何用 giscus 把评论搬到 GitHub Discussions 上：零服务器、零数据库、自动跟随暗色模式。
---

上一篇[翻新记录](/2026/11/30/blog-redesign-hexo-fluid/)里提到过一个遗留问题：博客原来的 Valine 评论区已经挂了，我只能先把评论关掉。这一篇就把这个坑填上——换成 **giscus**，让评论区重新开张。

## 为什么要换掉 Valine

Valine 是很多老 Hexo 博客的标配：前端一段脚本，数据存在 LeanCloud 上，不用自己搭后端。但它现在有两个绕不过去的问题：

1. **接口已经访问失败**。我的博客翻新时检查过，原来的 Valine 请求 LeanCloud 国内节点直接返回 HTTP 400，评论区一片空白。
2. **LeanCloud 即将停止对外服务**。官方公告的时间是 2027 年 1 月 12 日，就算现在修好，也撑不了多久。

既然迟早要迁移，不如一步到位。

## 为什么选 giscus

giscus 是一个基于 **GitHub Discussions** 的评论系统：每篇文章对应仓库里的一个 Discussion，访客的评论就是这个 Discussion 下的回复。

和 Valine 相比，它的优点很明显：

| 对比项 | Valine | giscus |
| :--- | :--- | :--- |
| 数据存储 | LeanCloud（第三方 BaaS） | 自己仓库的 GitHub Discussions |
| 需要服务器 / 数据库 | 需要 LeanCloud 应用 | 不需要 |
| 垃圾评论 | 匿名评论，容易被刷 | 需要 GitHub 登录，基本没有 |
| 管理评论 | LeanCloud 控制台 | 直接在 GitHub 上管理 |
| 暗色模式 | 需要自己写样式 | 内置多套主题，可动态切换 |
| 费用 | 有免费额度限制 | 免费、开源 |

缺点也要说清楚：

- **评论者需要 GitHub 账号**。对技术博客来说问题不大，但如果读者不是程序员，门槛会高一点。
- **依赖 `giscus.app` 和 GitHub 的可访问性**。在部分网络环境下加载可能偏慢。

对我这种以技术笔记为主的博客，这些缺点完全可以接受。

## 第一步：仓库准备

giscus 对仓库有三个要求：

1. **仓库必须是公开的**，否则访客看不到评论。GitHub Pages 的仓库本来就是公开的，这一条天然满足。
2. **开启 Discussions 功能**：进入仓库 `Settings` → `General` → `Features`，勾选 `Discussions`。
3. **安装 giscus GitHub App**：打开 <https://github.com/apps/giscus>，点击 `Install`，授权范围选择 `Only select repositories`，只勾选博客仓库即可，没必要给全部仓库授权。

开启 Discussions 之后，建议新建一个专门的分类来存放评论，比如叫 `Comments`，类型选 **Announcement**。Announcement 类型的分类只有维护者和 giscus 能创建新的 Discussion，可以防止别人在这个分类下乱开帖子。

## 第二步：在 giscus.app 生成参数

打开 <https://giscus.app/zh-CN>，按页面提示填写：

- **仓库**：填 `用户名/仓库名`，例如 `Kevin-sol/Kevin-sol.github.io`。如果前面三个条件都满足，下方会显示“成功！该仓库满足所有条件”。
- **页面 ↔️ Discussion 映射关系**：我选的是 `pathname`，即用文章的 URL 路径作为 Discussion 的标题。
- **Discussion 分类**：选上一步建的 `Comments`。
- **特性**：可以勾选“启用主帖子上的反应（reaction）”，以及“将评论框放在评论上方”。
- **主题**：这里随便选，后面会在 Fluid 配置里分别指定亮色 / 暗色主题。

页面最下方会生成一段 `<script>` 代码，我们只需要其中四个值：

```html
<script src="https://giscus.app/client.js"
        data-repo="Kevin-sol/Kevin-sol.github.io"
        data-repo-id="R_kgDO......"
        data-category="Comments"
        data-category-id="DIC_kwDO......"
        ...>
</script>
```

`data-repo-id` 和 `data-category-id` 是 GitHub 内部的节点 ID，每个仓库都不一样，必须从这里复制，不能手填。

> 小提示：仓库的 `repo-id` 其实也可以通过公开 API 查到：`https://api.github.com/repos/用户名/仓库名` 返回结果里的 `node_id` 字段就是它。但 `category-id` 需要登录后用 GraphQL 查询，还是直接从 giscus.app 复制最省事。

## 第三步：配置 Fluid 主题

Fluid 已经内置了 giscus 支持，不需要改任何模板，只要改主题配置文件。我的博客使用的是独立配置文件 `_config.fluid.yml`（它的优先级高于 `node_modules/hexo-theme-fluid/_config.yml`，升级主题时也不会被覆盖）。

先在文章配置里打开评论，并指定类型为 `giscus`：

```yaml
post:
  comments:
    enable: true
    type: giscus
```

然后填写 giscus 的参数：

```yaml
giscus:
  repo: Kevin-sol/Kevin-sol.github.io
  repo-id: R_kgDO......        # 从 giscus.app 复制
  category: Comments
  category-id: DIC_kwDO......  # 从 giscus.app 复制
  theme-light: light
  theme-dark: dark_dimmed
  mapping: pathname
  reactions-enabled: 1
  emit-metadata: 0
  input-position: top
  lang: zh-CN
```

改完之后重新生成并本地预览：

```bash
npx hexo clean
npx hexo generate
npx hexo server
```

注意：`hexo server` **不会热更新配置文件**，改了 `_config*.yml` 之后一定要重启服务，否则看到的还是旧效果——这个坑我在翻新博客的时候已经踩过一次了。

## Fluid 是怎么接入 giscus 的

配置能生效，是因为 Fluid 在 `layout/_partials/comments/giscus.ejs` 里帮我们做了这几件事，了解一下有助于排查问题：

**1. 只有 `repo` 和 `repo-id` 都填了才会渲染。**

```ejs
<% if (theme.giscus && theme.giscus['repo'] && theme.giscus['repo-id']) { %>
```

所以如果评论区不显示，第一件事就是检查这两项有没有填、缩进对不对。

**2. 把配置项自动转成 `data-*` 属性。**

模板会遍历 `giscus` 下的所有配置，给每个键加上 `data-` 前缀，然后动态创建 `<script src="https://giscus.app/client.js">`。唯一的例外是以 `theme-` 开头的两个键，它们不会直接传给 giscus，而是用来决定当前该用哪套主题：

```js
var light = 'light';
var dark = 'dark_dimmed';
window.GiscusThemeLight = light;
window.GiscusThemeDark = dark;
attributes['data-theme'] =
  document.documentElement.getAttribute('data-user-color-scheme') === 'dark' ? dark : light;
```

这意味着 giscus 官方支持的其他参数（比如 `strict`、`loading`）也可以直接写进 `giscus:` 配置里，Fluid 会原样透传。

**3. 懒加载。**

脚本外面包了一层 `Fluid.utils.loadComments()`，它会等评论区滚动到可视区域附近才真正加载 giscus。没有往下翻到文末的读者，根本不会请求 `giscus.app`，对首屏速度没有影响。

**4. 暗色模式实时切换。**

giscus 是用 iframe 渲染的，外部 CSS 改不到它的样式。Fluid 的做法是在 `color-schema.js` 里监听明暗切换，然后通过 `postMessage` 通知 iframe 换主题：

```js
var giscus = document.querySelector('iframe.giscus-frame');
if (giscus) {
  var giscusTheme = schema === 'dark' ? window.GiscusThemeDark : window.GiscusThemeLight;
  const message = { setConfig: { theme: giscusTheme } };
  giscus.contentWindow.postMessage({ giscus: message }, 'https://giscus.app');
}
```

所以点击导航栏的明暗切换按钮时，评论区会跟着一起变色，不需要刷新页面。我选的 `dark_dimmed` 是偏灰蓝的暗色，和博客夜间模式的星空横幅搭配起来比纯黑的 `dark` 更柔和。

## 几个需要注意的细节

### 映射方式选定后不要随便改

选择 `pathname` 后，giscus 会用文章路径（比如 `/2026/11/30/blog-redesign-hexo-fluid/`）去匹配 Discussion。如果以后修改了 `_config.yml` 里的 `permalink` 格式，或者改了文章的文件名，路径变了，原来的评论就“找不到”了。

如果担心这一点，可以：

- 改用 `mapping: specific`，并在每篇文章里指定固定的 `term`；
- 或者开启 `strict: 1`，让 giscus 用路径的 SHA-1 哈希匹配，避免标题相似的 Discussion 被误匹配。

我的文章链接格式短期内不会变，所以保持了最简单的 `pathname`。

### 中文文件名的文章

我早期有一篇文章叫《我的第一个博客》，文件名是中文，URL 里会被编码成一长串 `%E6%88%91...`。giscus 处理这种路径没有问题，只是 GitHub 上对应的 Discussion 标题会比较难看。新文章我都改用英文 slug 了，比如这篇是 `hexo-fluid-giscus-comments`。

### 单篇文章关闭评论

如果某篇文章不想开评论（比如关于页、纯公告），在 Front-matter 里加一行即可：

```yaml
comments: false
```

### 旧评论无法直接迁移

Valine 的数据存在 LeanCloud 上，虽然可以从控制台导出 JSON，但 giscus 没有官方的导入工具，评论者身份也对不上 GitHub 账号。我的旧评论数量很少，就没有折腾迁移，直接从零开始了。如果你的旧评论很多，建议**在 LeanCloud 停服之前先把数据导出备份**。

## 最终效果

部署后，文章底部会出现 giscus 评论框，访客点击“使用 GitHub 登录”即可评论；也可以不授权 giscus，直接点击评论数跳转到 GitHub 上对应的 Discussion 回复。

对于博主来说，每条新评论都会像普通 Discussion 一样触发 GitHub 通知，在手机上的 GitHub App 里就能直接回复和管理，比以前登录 LeanCloud 控制台方便多了。

## 总结

整个迁移过程可以浓缩成四步：

1. 仓库开启 Discussions，并新建一个 Announcement 类型的分类；
2. 安装 giscus GitHub App，只授权博客仓库；
3. 在 giscus.app 拿到 `repo-id` 和 `category-id`；
4. 在 `_config.fluid.yml` 里填好参数，打开 `post.comments`。

不需要服务器，不需要数据库，也不用担心哪天第三方服务又停了——评论就躺在自己的 GitHub 仓库里。欢迎在下面的评论区试试看 👇
