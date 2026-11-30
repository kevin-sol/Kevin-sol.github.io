/**
 * 兼容 Typora 的图片路径写法
 *
 * Typora（设置“复制图片到 ./${filename}”）插入的图片形如：
 *   ![](./文章名/xxx.png)
 * 而 Hexo 开启 post_asset_folder 后，资源文件夹里的图片应写成 ![](xxx.png)。
 * 这里在渲染前自动去掉 "./文章名/" 前缀，配合 marked.postAsset 正确生成图片地址。
 */
const path = require('path');

const escapeRegExp = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

hexo.extend.filter.register('before_post_render', function(data) {
  if (!this.config.post_asset_folder || !data.source || !data.content) return data;

  const name = escapeRegExp(path.basename(data.source, path.extname(data.source)));
  const prefix = `(?:\\.\\/)?(?:${name}|${escapeRegExp(encodeURI(path.basename(data.source, path.extname(data.source))))})\\/`;

  // Markdown 语法：![alt](./文章名/xxx.png)
  data.content = data.content.replace(new RegExp(`(!\\[[^\\]]*\\]\\()${prefix}`, 'g'), '$1');
  // HTML 语法：<img src="./文章名/xxx.png">
  data.content = data.content.replace(new RegExp(`(<img[^>]*?src=["'])${prefix}`, 'g'), '$1');

  return data;
});
