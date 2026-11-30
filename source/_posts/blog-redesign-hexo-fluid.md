---
title: 时隔三年重启个人博客：从 Hexo NexT 7 到 Fluid 的翻新与踩坑记录
date: 2026-11-30 21:55:00
updated: 2026-11-30 21:55:00
tags:
  - Hexo
  - Fluid
  - 博客折腾
categories:
  - 建站记录
---

翻了翻仓库的提交记录，上一篇博客还停留在 2023 年 5 月——那天我只敲了一行大标题 `# I AM BACK！`，然后这一“回来”，就又是三年半没动静。

最近重新打开这个从大三（2022 年）建起来的博客，发现页面早已有点不堪入目：正文莫名其妙发灰、满屏飘雪加烟花、唯一一篇认真写的操作系统实验笔记里几十张图全都裂了。与其干看着，不如趁周末彻底翻新一遍。这篇记录一下从 **Hexo + NexT 7** 迁移到 **Fluid**、重做日夜双版背景图，以及顺手填平当年遗留老坑的全过程。

<!-- more -->

## 一、回头看旧站：当年埋下的几个“奇葩”坑

把仓库拉到本地仔细翻了一圈源码，才发现旧站的问题远不止“审美过时”这么简单：

1. **正文文字发灰**：当年为了做半透明背景，我在 `source/_data/styles.styl` 里写了一句 `.content-wrap { opacity: 0.5; }`。CSS 的 `opacity` 会继承给所有子元素，结果不仅背景半透明，连带着文章正文和图片也全都只剩 50% 不透明度。
2. **特效堆得太满**：雪花、点击烟花、点击小红心、动态线条背景一应俱全。刚建站那会儿觉得挺酷，现在看只觉得眼花缭乱，阅读体验很差。
3. **老文章图片全军覆没**：2022 年写的那篇《OSTest》里辛辛苦苦截了四十多张终端运行图，结果线上全部 HTTP 404——原因下文细说。
4. **背景图又暗又大**：旧横幅是一张将近 1.9 MB 的未压缩 PNG，深紫偏暗，加载慢，跟清爽风格也不搭。
5. **配置与外链失效**：`_config.yml` 里的站点地址还留着默认的 `http://example.com`，RSS 的 `feed` 缩进写错了没生效；更要命的是 Valine 评论后端接口已经返回 HTTP 400，查了一下才知道 LeanCloud 将于 **2027 年 1 月 12 日** 正式停服。

既然问题这么多，零敲碎打不如干脆换套现代主题，从底层把历史包袱清干净。

## 二、主题升级：从 NexT 7 迁移到 Fluid

我的诉求很明确：**简洁清爽、浅色为主、卡片留白舒服、原生支持深色模式**，并且把以前的杂乱特效全部去掉。对比了几个主流 Hexo 主题之后，最终选定了 [hexo-theme-fluid](https://github.com/fluid-dev/hexo-theme-fluid)（v1.9.9）。

Fluid 有两点特别戳中我：
- **npm 包管理 + 独立覆盖配置**：不用像以前那样把几百个主题源文件塞进 `themes/` 提交到 Git，只需 `npm install hexo-theme-fluid`，在根目录建一个 `_config.fluid.yml`，里面只写需要覆盖的项即可，以后升级主题几乎零成本。
- **开箱即用的基础能力**：深色模式、代码高亮与一键复制、文章目录（TOC）、图片灯箱、本地搜索、404 / 分类 / 标签页全部内置。

切换主题时顺手做了一次“大扫除”：
- 删除了 `themes/next/`、旧的 `source/_data/` 样式与侧边栏补丁，以及 NexT 遗留的空白 `categories` / `search` / `404` 页面；
- 卸载了不再使用的 `hexo-theme-landscape` 和 `hexo-generator-searchdb`（Fluid 自带搜索索引生成）；
- 修正了 `_config.yml` 中的 `url` 和 `feed` 缩进。

## 三、视觉重构：日夜双版「晨雾山峦」与磨砂玻璃名片

光套默认主题还是会撞脸，而且几年前选的背景图怎么看都不顺眼，所以这次把视觉和交互也一并定制了。先看改完后的浅色和深色首页效果：

![浅色模式首页：晨雾山峦 + 磨砂名片卡与微信二维码弹窗](home-light.jpg)

![深色模式首页：同构图星空弯月夜景 + 深蓝磨砂名片卡](home-dark.jpg)

### 1. 同构图日夜切换与“挪月亮”插曲

新的横幅选了一张扁平极简插画风格的「晨雾山峦」——浅天蓝、薰衣草紫配一点点日出蜜桃色，底部带平静的湖面倒影。为了不让深色模式下白天背景太刺眼，又照着**完全一致的山脊、松树和地平线构图**做了一张星空弯月夜景版。两张图统一导出为 2560×1429 的渐进式 JPEG，体积分别压到了 **146 KB** 和 **202 KB**（比以前那张 1.9 MB 的 PNG 轻了近十倍）。

实现深浅切换淡入淡出其实不用写一行 JS，在 `source/css/custom.css` 里给 `#banner` 叠一个伪元素即可：

```css
/* 深色模式：叠一层同构图夜景，平滑淡入切换 */
#banner::before {
  content: "";
  position: absolute;
  inset: 0;
  background: url("/img/banner-dark.jpg") no-repeat center center / cover;
  opacity: 0;
  transition: opacity 0.6s ease;
  z-index: 0;
}

html[data-user-color-scheme="dark"] #banner::before {
  opacity: 1;
}
```

中间还有个挺有意思的小插曲：第一版夜景图我把弯月放在了天空正中央，结果放到网页上一看，月牙正好被名字 `kevin` 挡了个严严实实。后来把弯月挪到了右上方空旷的夜空里，不仅彻底避开所有文字，还成了整张首屏的视觉焦点。

### 2. 不改主题源码，给首页横幅注入个人名片

Fluid 默认的首页横幅只有一行居中文字，总觉得少了点个人主页的味道。为了不直接改 `node_modules` 里的模板文件，可以利用 Fluid 暴露的 `theme_inject` 过滤器，在项目里写一个自定义 `views/header.ejs`，再通过 `scripts/hero-header.js` 把默认页头替换掉：

```javascript
const path = require('path');

hexo.extend.filter.register('theme_inject', function(injects) {
  injects.header.file('default', path.join(hexo.base_dir, 'views/header.ejs'));
}, 100);
```

在 `views/header.ejs` 里判断 `is_home()`：首页渲染头像、名字、打字机标语和 GitHub / Email / 微信三个社交按钮；文章页和其他子页则原样走 Fluid 内置的 `banner` 模板，互不干扰。

### 3. 调样式时踩到的四个真实细节坑

本以为换图配完色就大功告成了，结果本地起服务按桌面（1440×900）和手机（390×844）逐页截图验收时，一连抓出了四个藏得很隐蔽的视觉问题：

- **坑 1：浅色日出高光区导致白字隐身**  
  晨雾山峦地平线附近是极浅的米白色，原来的白色标语、半透明白色社交按钮和文章页元信息压在上面几乎看不清。与其加一层灰蒙蒙的黑色蒙版毁掉插画通透感，不如干脆把全站 `banner_mask_alpha` 设为 `0`，给首页名片和子页标题统一包一层**磨砂玻璃面板**（浅色用半透白 + 深海蓝文字，深色用半透夜蓝 + 亮白文字），既保留画面通透，对比度也稳稳达标。
- **坑 2：磨砂卡片在桌面端拉成 80% 宽的“白带子”**  
  Fluid 默认样式里有 `.banner-text { width: 80%; }`，没覆盖 `width` 之前，哪怕关于页只有“关于”两个字，磨砂条也被拉到了 1100 多像素宽。把首页名片固定为 `width: min(400px, 86vw)`、子页标题卡设为 `width: fit-content; min-width: 220px` 后，比例一下子就顺眼了。
- **坑 3：手机竖屏下头像撞进顶部导航栏**  
  开启 `banner.width_height_ratio: 1.0` 后，390px 宽的手机竖屏会把横幅 `max-height` 压缩成 `100vw`（即 390px），再加上顶部固定导航栏占掉约 56px，中间的名片被硬生生顶进了导航栏里。最后在 `@media (max-width: 767px)` 里给首页 `.header-inner` 单独留了 `min-height: 450px` 和 `padding-top: 64px` 安全区，彻底解决裁切问题。
- **坑 4：首屏头像闪烁占位图 & 深色切换不同步**  
  Fluid 开启全局懒加载后会给所有 `<img>` 塞上 `srcset="/img/loading.gif"`，连首屏头像和隐藏的微信二维码都不例外——把 `lazyload.onlypost` 改成 `true` 后，只有文章正文里的大量图片会懒加载，首屏秒出。另外，部分同时使用 CSS 变量和 `transition` 的元素在切换深色模式时偶发底色滞后，改成显式的 `html[data-user-color-scheme="dark"]` 选择器直接过渡 `background-color` 后，切换就丝滑多了。

顺便看看调整后的文章页效果，标题卡自适应宽度，正文与右侧目录层次清晰：

![文章页效果：自适应磨砂标题卡、正文排版与右侧目录](post-view.jpg)

## 四、修好尘封四年的老坑：Typora 图片路径 404

这次翻新里最有成就感的，其实是把 2022 年《OSTest》里那四十多张裂掉的实验截图救活了。

当年写文章时，我在 Typora 里配置的是「复制图片到 `./${filename}`」，因此 Markdown 里生成的图片语法都是这样的：

```markdown
![](./OSTest-0/e5f76bef6bfda0f8e5e588f07747591f.png)
```

而在 Hexo 开启 `post_asset_folder: true` 之后，图片确实会被拷贝到文章同名目录下，但 `hexo-renderer-marked` 解析 `PostAsset` 时期望的相对路径是不带 `./文章名/` 前缀的（直接写文件名 `e5f76bef...png`），且需要显式开启 `marked.postAsset: true`。否则渲染出来的 HTML 就是 `<img src="/./OSTest-0/xxx.png">`，到了线上必然 404。

不想为了 Hexo 破坏本地 Typora 的预览体验，最好的办法是写一个小脚本在渲染前自动把前缀剥掉。在 `_config.yml` 里开启：

```yaml
marked:
  prependRoot: true
  postAsset: true
```

然后新建 `scripts/typora-asset-path.js`：

```javascript
const path = require('path');

const escapeRegExp = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

hexo.extend.filter.register('before_post_render', function(data) {
  if (!this.config.post_asset_folder || !data.source || !data.content) return data;

  const rawName = path.basename(data.source, path.extname(data.source));
  const prefix = `(?:\\.\\/)?(?:${escapeRegExp(rawName)}|${escapeRegExp(encodeURI(rawName))})\\/`;

  data.content = data.content.replace(new RegExp(`(!\\[[^\\]]*\\]\\()${prefix}`, 'g'), '$1');
  data.content = data.content.replace(new RegExp(`(<img[^>]*?src=["'])${prefix}`, 'g'), '$1');
  return data;
});
```

重新 `hexo generate` 之后，旧文章的所有截图路径自动修正为 `/2022/10/30/OSTest-0/xxx.png`，零 404，而且以后继续用 Typora 写博客也能本地预览和线上发布两不误。

## 五、评论与部署：两件顺手收尾的事

- **评论系统**：鉴于 Valine / LeanCloud 接口已不可用且即将停服，先暂时关闭了评论区，并在 `_config.fluid.yml` 中预留了 **giscus**（基于 GitHub Discussions，免服务器且支持深浅色自动联动）的配置位，后面有空配好就能直接启用。
- **部署保留历史**：把 `_config.yml` 里的 `deploy.repo` 换成了 HTTPS 地址以适配本机的 Git Credential Manager；首次更新静态产物分支 `master` 时，没有用 `hexo deploy` 默认的 `--force` 强推抹掉旧记录，而是借助 `git worktree` 基于远端 `master` 做了增量提交，完整保留了从 2022 年第一条提交至今的站点变更轨迹。

## 写在最后

折腾完这一通，最大的感受是：**让博客保持干净和顺手，比堆一堆花哨功能重要得多。**

2023 年那篇只写了一行字的《back》算是草率立了个 Flag，这次把院子重新打扫干净，也算真正重启了。接下来不给自己定死更新频率，但遇到值得记录的踩坑、读到的好书或是折腾出来的小工具，都会慢慢往这里放。

> 失败总是贯穿人生始终——但把踩过的坑记下来，下次至少能少摔一跤。
