/**
 * 用 views/header.ejs 覆盖 Fluid 默认的页头注入点，
 * 实现首页横幅中的头像名片（头像、名字、slogan、社交图标）。
 */
const path = require('path');

hexo.extend.filter.register('theme_inject', function(injects) {
  injects.header.file('default', path.join(hexo.base_dir, 'views/header.ejs'));
}, 100);
