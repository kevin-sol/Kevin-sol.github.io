---
title: 告别 hexo d：用 GitHub Actions 自动部署 Hexo 博客
date: 2026-12-11 21:40:00
tags:
  - Hexo
  - GitHub Actions
  - GitHub Pages
categories:
  - 建站记录
excerpt: 每次发文都要在本地 hexo clean && hexo g && hexo d，换台电脑还得重新装环境。这篇记录如何用 GitHub Actions 实现「推送源码即发布」，本地只需要写 Markdown。
---

前两篇分别记录了[博客翻新](/2026/11/30/blog-redesign-hexo-fluid/)和[接入 giscus 评论](/2026/12/08/hexo-fluid-giscus-comments/)。博客能用了，但发布流程还停留在三年前：写完文章，本地跑一遍 `hexo clean && hexo g && hexo d`，再把源码单独推一次。这一篇把这套流程交给 GitHub Actions。

## 原来的发布方式有什么问题

我的仓库有两个分支：

- `hexo`：博客源码（文章、配置、主题配置）；
- `master`：`hexo generate` 生成的静态文件，GitHub Pages 直接从这里提供服务。

以前靠 `hexo-deployer-git` 把 `public/` 推到 `master`，问题主要有三个：

1. **两步操作容易漏**。经常 `hexo d` 完忘了推源码，或者推了源码忘了部署，两个分支对不上。
2. **强依赖本地环境**。换电脑要重新装 Node、`npm install`，版本不一致时还可能构建出不一样的结果。
3. **凭据放在本地**。`hexo d` 需要本机有仓库的推送权限，在临时环境里写文章就很麻烦。

## 思路：推送源码，云端构建

目标很简单：**只推 `hexo` 分支，剩下的交给 CI**。

```text
本地写文章 → git push (hexo) → GitHub Actions：npm ci → hexo generate → 推送 public/ 到 master → GitHub Pages 更新
```

这样 GitHub Pages 的设置完全不用动，它仍然从 `master` 分支的根目录发布，只是往 `master` 推送的人从「我」变成了「Actions 机器人」。

## 工作流配置

在源码分支新建 `.github/workflows/deploy.yml`：

{% raw %}
```yaml
name: Deploy Hexo to GitHub Pages

on:
  push:
    branches:
      - hexo
  workflow_dispatch:

permissions:
  contents: write

concurrency:
  group: pages-deploy
  cancel-in-progress: true

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout source
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Build site
        run: npx hexo clean && npx hexo generate

      - name: Deploy to master
        uses: peaceiris/actions-gh-pages@v4
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_branch: master
          publish_dir: ./public
          user_name: github-actions[bot]
          user_email: 41898282+github-actions[bot]@users.noreply.github.com
          commit_message: "Site updated from ${{ github.sha }}"
```
{% endraw %}

几个值得说明的点：

- **`on.push.branches: [hexo]`**：只有源码分支的推送才触发，`master` 上的提交不会再触发自己，避免死循环。`workflow_dispatch` 则允许在 Actions 页面手动重跑。
- **`permissions: contents: write`**：新仓库的 `GITHUB_TOKEN` 默认只读，必须显式给写权限，否则最后一步推送 `master` 会报 403。
- **`concurrency`**：连续推送几次时，只保留最新的一次部署，旧的直接取消。
- **`npm ci` + `cache: npm`**：严格按 `package-lock.json` 安装，保证云端和本地依赖一致，同时缓存依赖加快构建。所以 **`package-lock.json` 一定要提交**。
- **`peaceiris/actions-gh-pages`**：负责把 `public/` 推到 `master`。用的是 Actions 自动注入的 `GITHUB_TOKEN`，不需要自己创建 Personal Access Token，也不用配置 SSH 部署密钥。

## 主题怎么办

翻新的时候我已经把 Fluid 改成通过 npm 安装（`hexo-theme-fluid` 写在 `package.json` 里），主题配置放在根目录的 `_config.fluid.yml`。这样 `npm ci` 之后主题就齐了，不需要 git submodule，也不用把整个主题目录提交进仓库。

如果你的主题还是 `git clone` 到 `themes/` 下的，记得要么改成 npm 安装，要么在 checkout 时加上 `submodules: true`，否则云端构建出来的会是一片空白。

## `_config.yml` 里的 deploy 还要不要

我保留了原来的配置，只加了一段注释说明：

```yaml
## 日常发布已改为 GitHub Actions 自动部署（.github/workflows/deploy.yml）：
## 推送 hexo 分支即可。以下配置仅作为本地 `hexo deploy` 的手动备用方案。
deploy:
  type: git
  repo: https://github.com/kevin-sol/Kevin-sol.github.io.git
  branch: master
```

万一哪天 Actions 出问题，本地 `hexo d` 依然能救急。

## 现在的发布流程

```bash
hexo new "新文章标题"   # 或者直接在 source/_posts 下新建 Markdown
hexo s                  # 本地预览（可选）
git add . && git commit -m "发布新文章：xxx"
git push origin hexo    # 推送后一两分钟，网站自动更新
```

推送之后可以在仓库的 **Actions** 页面看到构建进度，出错时日志也一目了然。这篇文章本身，就是第一篇通过 Actions 自动发布的文章。

## 顺手整理：统一分类

整理的时候发现，giscus 那篇文章的分类写成了「建站」，而翻新记录用的是「建站记录」，结果分类页里出现了两个几乎一样的分类。现在统一成了「建站记录」，以后建站相关的折腾都放在这里。

## 小结

| 对比项 | 本地 `hexo d` | GitHub Actions |
| :--- | :--- | :--- |
| 发布步骤 | 构建 + 部署 + 推源码 | 只推源码 |
| 本地环境 | 必须有 Node 和依赖 | 只写 Markdown 也行 |
| 构建一致性 | 取决于本机 | 按 lock 文件，每次一致 |
| 推送凭据 | 本机需要 | 用内置 `GITHUB_TOKEN` |

改动不大，但从此写博客的心理负担小了很多：写完、提交、推送，就结束了。
