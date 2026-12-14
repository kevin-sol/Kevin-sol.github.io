---
title: 一块移动硬盘装下启动盘和第二个系统：Ventoy + Omarchy + rEFInd 双系统记录
date: 2026-12-14 13:40:00
tags:
  - Linux
  - Omarchy
  - Ventoy
  - rEFInd
  - 双系统
categories:
  - 折腾记录 # TODO: 分类名按你的习惯改，比如「Linux」
excerpt: 不想动电脑内置硬盘上的 Windows，又想日常用上 Omarchy。这篇记录我如何把一块移动硬盘一分为二：前半块用 Ventoy 当万能启动盘，后半块装 Omarchy，再用 rEFInd 在开机时选择系统。
---

前面几篇都在折腾博客本身，这次换个方向，记录一次装系统的过程。

起因很简单：最近对 DHH 做的 [Omarchy](https://omarchy.org/) 很感兴趣，它是一个基于 Arch Linux + Hyprland 的发行版，开箱就是一套配好的平铺窗口桌面。但我的电脑内置硬盘上是日常要用的 Windows，不想冒险分区。正好手边有一块移动硬盘（TODO：型号 / 容量 / 接口，比如「500GB NVMe 硬盘盒，USB 3.2」），就有了这个方案：

- **移动硬盘前半部分**：装 Ventoy，当作能放一堆 ISO 的万能启动盘；
- **移动硬盘后半部分**：装 Omarchy，当第二个系统；
- **内置硬盘的 EFI 分区**：装 rEFInd，开机时图形化地选择进 Windows、Omarchy 还是 Ventoy。

## 最终效果

<!-- TODO: 放一张 rEFInd 开机界面的照片 -->

开机后先进入 rEFInd，屏幕上并排显示几个图标：

- **Windows**：内置硬盘上的 Windows Boot Manager；
- **Omarchy**：移动硬盘上 Omarchy 自己的引导程序；
- **Ventoy**：移动硬盘上的 Ventoy，需要装系统、救援时直接从这里进。

拔掉移动硬盘时，rEFInd 找不到后两项，就只剩 Windows，照常使用不受影响。

## 整体结构

先放一张磁盘布局，后面每一步都是在搭这张图：

```text
内置硬盘（Windows 所在，不动分区）
├── EFI 系统分区（ESP）
│   ├── EFI/Microsoft/   ← Windows Boot Manager
│   └── EFI/refind/      ← 新装的 rEFInd（开机默认启动它）
└── Windows 分区 …

移动硬盘（GPT）
├── 分区 1：Ventoy 数据分区（exFAT，放 ISO）
├── 分区 2：VTOYEFI（Ventoy 的引导分区，约 32MB，不要动）
├── 分区 3：Omarchy 的 boot 分区（安装器自动创建）
└── 分区 4：Omarchy 根分区（LUKS 加密 + btrfs，安装器自动创建）
```

TODO：用 `lsblk -f` 的真实输出替换或补充上面这张图。

这里有一个关键点：**rEFInd 并不需要知道 Omarchy 装在哪**。它开机时会扫描所有磁盘上的 EFI 分区，找到哪些 `.efi` 引导程序就显示哪些图标。所以 Omarchy 的引导文件放在移动硬盘上，rEFInd 放在内置硬盘上，两者互不干扰。

## 准备工作

- 一块移动硬盘，**上面的数据会被全部清空**，提前备份；
- Ventoy：<https://www.ventoy.net/>（TODO：写上你用的版本号）；
- Omarchy ISO：<https://omarchy.org/>，普通 Intel / AMD 电脑选 x86 版本（中国大陆可以从 omarchy.cn 下载 China 版）；
- rEFInd：<https://www.rodsbooks.com/refind/>；
- **一把有线或 2.4G 无线键盘**。Omarchy 默认全盘加密，开机输入解密密码时蓝牙键盘还没连上，这一点官方手册专门强调过。笔记本自带键盘没问题。

### BIOS 设置

进 BIOS / UEFI 设置（TODO：你电脑进 BIOS 的按键，比如 F2 / Del）：

1. **关闭 Secure Boot**。Omarchy 的安装 U 盘目前无法在 Secure Boot 开启时启动，rEFInd 默认也没有签名。TPM 2.0 保持开启即可。
2. 确认是 **UEFI 模式**启动，而不是 Legacy / CSM。

> 如果 Windows 开了 BitLocker，改 BIOS 设置或启动顺序后，Windows 可能会要求输入 BitLocker 恢复密钥。动手之前先到 <https://account.microsoft.com/devices/recoverykey> 确认能查到恢复密钥。

## 第一步：用 Ventoy 制作启动盘，并预留空间

这一步决定了后面 Omarchy 有没有地方装。Ventoy 默认会占满整块硬盘，所以**安装 Ventoy 时就要预留空间**，装完之后分区布局是改不了的。

在 Windows 上运行 `Ventoy2Disk.exe`：

1. `配置选项` → `显示所有设备`：移动硬盘默认可能不显示，需要勾选这一项，然后在设备列表里**仔细确认选中的是移动硬盘**；
2. `配置选项` → `分区类型` → 选 **GPT**；
3. `配置选项` → `分区设置` → 勾选 **在磁盘最后保留一部分空间**，填入要留给 Omarchy 的大小（TODO：你留了多少 GB）；
4. `配置选项` → `安全启动支持`：前面已经关了 Secure Boot，这里可以不勾；
5. 点击「安装」。

<!-- TODO: Ventoy2Disk 配置界面截图 -->

选 GPT 而不是默认的 MBR，是因为 MBR 最多只能有 4 个主分区，Ventoy 自己就占了 2 个，后面 Omarchy 还要再建 2 个，用 GPT 更省心。

装好之后，把 Omarchy 的 ISO 直接复制到 Ventoy 分区里就行，不需要再用 Rufus 之类的工具烧录。

## 第二步：从 Ventoy 启动 Omarchy 安装器

重启电脑，按启动菜单键（TODO：你电脑的按键，比如 F12）选择移动硬盘启动，进入 Ventoy 菜单后选中 Omarchy 的 ISO。

TODO：这里有没有遇到启动失败？如果默认模式卡住，可以在 Ventoy 菜单里选中 ISO 后按 `Ctrl+r` 切换到 GRUB2 模式再试，或者按 `Ctrl+d` 用 memdisk 模式把整个 ISO 读进内存启动。按你实际情况写，没遇到就删掉这段。

进入安装器后，如果只是想先看看，可以在欢迎界面按空格试用完整桌面，不会动任何磁盘。

## 第三步：把 Omarchy 装进预留空间

安装器会依次问键盘布局、用户名、密码、时区等问题，照常填写。

到了**选择磁盘**这一步，是全文最需要小心的地方：

1. **选择移动硬盘**，不要选内置硬盘。可以根据容量和型号区分（TODO：你的两块盘在安装器里分别显示成什么）；
2. 选完磁盘后，安装器会给出两种方式：**全盘安装**（Full disk install）和**剩余空间安装**（Free space install）。**一定要选 Free space install**，否则会把 Ventoy 一起清空；
3. 确认摘要信息无误后开始安装。

<!-- TODO: 选择 Free space install 的截图 -->

Free space install 会在剩余空间里自动创建 Omarchy 的 boot 分区和一个 LUKS 加密的根分区，不会碰前面的 Ventoy 分区。官方说快的机器一分钟就能装完，我这边用移动硬盘大概花了 TODO 分钟。

装完重启。这时电脑的启动顺序很可能已经被改成优先启动 Omarchy。可以先进一次 Omarchy，确认系统正常，再继续下一步。

## 第四步：在内置硬盘的 EFI 分区安装 rEFInd

为什么不直接用 Omarchy 自带的引导程序选系统？

- Omarchy 的引导程序装在**移动硬盘**上。移动硬盘一拔，如果电脑默认从它启动，就会直接跳回 Windows，但每次插上又要按启动菜单键去选，不够方便；
- 用 Omarchy 自带的引导菜单启动 Windows 时，如果 Windows 开了 BitLocker，官方手册提到会要求输入恢复密钥；
- rEFInd 装在**内置硬盘**上，永远在。它会自动发现插着的移动硬盘上的 Omarchy 和 Ventoy，不插就只显示 Windows，正好符合「移动硬盘即插即用」的需求。

> TODO：确认你装 rEFInd 时用的是下面哪种方法，删掉另一种。

### 方法 A：在 Omarchy 里手动安装（推荐）

注意不能直接运行 `refind-install`：它默认会装到当前系统挂载在 `/boot` 的 EFI 分区，也就是**移动硬盘**上的那个，而我们要装到内置硬盘上。所以按 [ArchWiki](https://wiki.archlinux.org/title/REFInd) 的方法手动安装。

先找到内置硬盘的 EFI 分区：

```bash
lsblk -f
```

找到内置硬盘上一个几百 MB、`vfat` 格式的分区，比如 `/dev/nvme0n1p1`（TODO：换成你的实际设备名）。下面的命令都以它为例：

```bash
sudo pacman -S refind

# 挂载内置硬盘的 EFI 分区
sudo mkdir -p /mnt/winefi
sudo mount /dev/nvme0n1p1 /mnt/winefi

# 复制 rEFInd 文件
sudo mkdir -p /mnt/winefi/EFI/refind
sudo cp /usr/share/refind/refind_x64.efi /mnt/winefi/EFI/refind/
sudo cp -r /usr/share/refind/drivers_x64 /usr/share/refind/icons /mnt/winefi/EFI/refind/
sudo cp /usr/share/refind/refind.conf-sample /mnt/winefi/EFI/refind/refind.conf

# 在 UEFI 里注册启动项（--disk 和 --part 指向内置硬盘的 EFI 分区）
sudo efibootmgr --create --disk /dev/nvme0n1 --part 1 \
  --loader '\EFI\refind\refind_x64.efi' --label 'rEFInd Boot Manager' --unicode
```

`efibootmgr` 新建的启动项一般会被放到启动顺序的第一位。可以用 `efibootmgr` 不带参数查看，确认 `BootOrder` 第一项是 rEFInd。

### 方法 B：在 Windows 里手动安装

1. 下载 rEFInd 的 binary zip 并解压；
2. 以管理员身份打开终端，挂载 EFI 分区：`mountvol S: /S`；
3. 把解压后的 `refind` 文件夹复制到 `S:\EFI\refind`，并把其中的 `refind.conf-sample` 改名为 `refind.conf`；
4. 让 rEFInd 成为默认启动项：`bcdedit /set "{bootmgr}" path \EFI\refind\refind_x64.efi`。

## 第五步：调整 rEFInd 配置

rEFInd 默认会扫描出所有能找到的 `.efi` 文件，第一次开机时图标可能有一大排，有重复的、有用不上的。编辑 EFI 分区里的 `EFI/refind/refind.conf`，常用的几项：

```conf
# 等待时间（秒），超时后启动默认项
timeout 10

# 默认选中上一次启动的系统
default_selection +

# 只扫描 EFI 引导程序，不显示其他杂项
scanfor internal,external,manual

# 隐藏重复或用不上的入口（按 rEFInd 界面里显示的路径填写）
# TODO: 按实际情况填写，比如隐藏 Omarchy 的 EFI fallback 入口
# dont_scan_files EFI/BOOT/BOOTX64.EFI
```

其中 `external` 表示扫描外接设备，**一定要保留**，否则移动硬盘上的 Omarchy 和 Ventoy 不会显示。

rEFInd 能看到 Omarchy，靠的是移动硬盘上 boot 分区里 Omarchy 自己的引导程序（可以在 Omarchy 里运行 `omarchy-boot-backend` 查看是 Limine 还是 systemd-boot，TODO：写上你的结果）。rEFInd 只负责把控制权交给它，Omarchy 的 LUKS 解密和快照菜单照常工作。

如果觉得默认界面不好看，可以装一个主题，比如 [refind-theme-regular](https://github.com/bobafetthotmail/refind-theme-regular)。（TODO：如果装了主题就写上，没装就删掉。）

## 踩坑记录

> TODO：下面是这种方案常见的坑，把你实际遇到的留下，没遇到的删掉，也可以补充新的。

### 1. 移动硬盘在 Ventoy 里不显示

Ventoy2Disk 默认只列出 U 盘，硬盘盒会被识别成普通硬盘而被隐藏。需要在 `配置选项` 里勾选 `显示所有设备`。勾上之后内置硬盘也会出现在列表里，**一定看清楚再点安装**。

### 2. 开机直接进了 Windows，没有出现 rEFInd

常见原因：

- Windows 大版本更新后，有时会把 Windows Boot Manager 重新放回启动顺序第一位；
- 用了方法 A，但 BIOS 里的启动顺序没有保存。

解决办法：进 BIOS 把 rEFInd 调到第一位，或者在 Omarchy 里用 `efibootmgr -o` 重新设置启动顺序。

### 3. rEFInd 里看不到 Omarchy

- 检查 `refind.conf` 里的 `scanfor` 是否包含 `external`；
- 有些电脑的 USB 控制器在开机早期初始化得比较慢，可以把 `timeout` 调大一点，或者在 rEFInd 界面按 `Esc` 重新扫描。

### 4. 启动 Windows 时要求输入 BitLocker 恢复密钥

改了启动链之后，Windows 的 BitLocker 可能检测到变化。输入一次恢复密钥后一般就不会再提示了。所以动手前一定要先备份好恢复密钥。

### 5. 开机输入 LUKS 密码时键盘没反应

Omarchy 默认全盘加密，开机时要输入解密密码，这时蓝牙键盘还没连接。用笔记本键盘、有线键盘或 2.4G 接收器的键盘都可以。

### 6. 移动硬盘的速度

系统装在移动硬盘上，速度取决于硬盘本身和 USB 接口。建议用 NVMe 硬盘盒插在 USB 3.2 或雷电接口上，日常使用基本感觉不到区别。用机械移动硬盘或插在 USB 2.0 口上会明显卡顿。（TODO：可以写写你的实际体验，比如开机时间。）

## 小结

| 部分 | 位置 | 作用 |
| :--- | :--- | :--- |
| Ventoy | 移动硬盘前半部分 | 万能启动盘，放 ISO 装系统、救援 |
| Omarchy | 移动硬盘后半部分 | 第二个系统，LUKS 全盘加密 |
| rEFInd | 内置硬盘 EFI 分区 | 开机选择系统，自动识别移动硬盘 |
| Windows | 内置硬盘 | 原有系统，分区完全没动 |

这套方案最大的好处是：**内置硬盘的分区一点没动**，只是在 EFI 分区里多放了一个 rEFInd。移动硬盘插上就是双系统加启动盘，拔下来电脑还是原来的样子。

TODO：最后可以写几句 Omarchy 的使用感受，或者预告下一篇（比如 Omarchy 的日常配置）。
