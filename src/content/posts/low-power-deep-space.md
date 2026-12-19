---
title: 给个人主页画一片低功耗深空
titleEn: Drawing a low-power deep space for my homepage
date: 2026-12-20
tags: [WebGL, Rust, 建站]
summary: 把实时星云从 60% 核显占用压下来，顺便在背景里藏了一座太阳系。
summaryEn: Bringing a live WebGL nebula down from 60% iGPU load, and hiding a miniature Solar System in the background.
---

做 `madoromi.dev` 的时候，我只想要一片偏樱花色的深空当背景，能慢慢动，别干扰前面读字就行。

前面试过好几版都不太满意。2D Canvas 撒星星和花瓣显得太模板，带连线的 3D 星座图线条又太锐利，会和正文抢视线；再后来调程序化星云，一度跑出过像极光和星际尘埃一样的画面。好不容易调出一条斜切过画面的樱花色银河和暗尘带，打开系统监控一看，全屏 GLSL 片元着色器实时算多层 FBM 噪声，直接把核显拉到了 60%，个人主页跑得跟烤机一样。

## 把不怎么动的部分交给编译期

银河主带和暗尘带本来就几乎静止，每帧顶多跟着光标微移一点，再带点轻微的亮度起伏，放浏览器里每帧重算纯属浪费。

于是用 Rust 写了个很小的离线烘焙脚本，构建前把星云和暗尘带提前算完，压成一张 `2048×1280` 的 WebP，成品只有 23 KB。页面跑起来之后，底层只做一次纹理采样，会慢慢漂移的 520 颗三维星点单独交给 `gl.POINTS` 画。改完之后，片元着色器的计算量直接掉了两个数量级，核显负载一下子轻了下来。

## 右半边放了一座太阳系

底图干净以后，页面右半边空出很大一块。之前在那里放过一个毛玻璃卡片显示当前月相和月龄，盯着看了半天，觉得在主页摆这么个小组件还是太突兀，直接删掉了。

删完之后还是想留个和真实时间有关的细节，干脆画进了背景。右上方远处放了一颗泛淡金和樱白色的恒星，外围绕着六层倾斜轨道、共 1,150 颗开普勒光帆组成的微型戴森云。更外侧按当前 UTC 时间和 J2000 轨道根数推算水星、金星、地球、月球和火星的位置，没画轨道线也没标名字，不然看着太像天文课件。

这里卡得最久的是月球。地球靠蓝色海面、云层和大气边缘很快就能认出来，月球却只有十来个像素大，转到背光面时几乎只剩一圈暗灰边，根本看不出是什么。后来给正面补了月海的明暗分布，背光侧又加了一点微弱的地照反光，才算勉强对上眼。调相位和视角的时候来回改代码太麻烦，顺手做了个轨道调试面板，上线前也没删，就留在页面里当隐藏彩蛋了。

## 不降画质的几处收尾

后来给卡片换了烟熏毛玻璃（`backdrop-filter`），高刷屏的开销跟着露了出来。在 120Hz 或 144Hz 屏幕上，只要背景 WebGL 每帧都在动，浏览器就得按同样频率反复重算前景所有毛玻璃区域的模糊。

后面又改了几处不太显眼的地方。原本合在一起的着色器拆成了两套，1,150 颗光帆走无分支的简单片元，地形、云层、大气和夜景灯光只算在那 5 颗行星上。渲染循环去掉了每帧的临时数组和字符串分配，标签页切到后台或者系统开启减少动态效果时直接停掉 `requestAnimationFrame`。高刷屏把背景重绘限在 60fps 附近，这种慢速漂移在肉眼下看不出差别，能省掉一半以上的重绘开销。

Markdown 解析器、代码高亮库和次级页面也拆成了按需加载，首页不会提前拉这些依赖，等点进具体随笔时再加载。

差不多就是这些，以后写了什么东西再慢慢往这里放。

<!-- lang:en -->

When I started building `madoromi.dev`, I wanted a sakura-tinted deep space behind the page that moved slowly without distracting from the text.

Several early versions went nowhere. A 2D canvas with drifting dots and petals felt too generic, and a 3D constellation map with lines and hover labels looked too sharp against the copy. Later shader experiments drifted into something closer to an aurora or loose dust. When I finally got a diagonal sakura-and-indigo Milky Way with a dark dust lane to look right, I opened the system monitor and saw my integrated GPU sitting at 60%. Running a full-screen multi-octave FBM shader on every frame turned a static homepage into a stress test.

## Moving the static parts to build time

The Milky Way band and its dark rift barely move at all. On each frame they only need a slight cursor parallax and a slow brightness shift, so re-evaluating procedural noise across every pixel 60 times a second was pure waste.

I wrote a small standalone Rust baker to precompute the nebula and dust lane before build time into a `2048×1280` WebP file, which came out to 23 KB. At runtime, the base pass does a single texture lookup per pixel, and 520 drifting 3D stars draw separately through `gl.POINTS`. That cut fragment shader work by roughly two orders of magnitude and took the load right off the iGPU.

## Putting a Solar System on the right

With the backdrop cleaned up, the right half of the viewport sat mostly empty. For a while I kept a frosted glass widget there showing the current lunar phase and age, but after staring at it for a bit it looked like a random dashboard card stuck onto a personal page, so I deleted it.

I still wanted a real-time detail somewhere, so I drew it into the background instead. Up in the right corner is a distant pale-gold star surrounded by 1,150 Keplerian solar sails across six tilted shells. Outside the swarm, Mercury, Venus, Earth, the Moon, and Mars move according to J2000 orbital elements and the current UTC clock. I left out orbit lines and labels so it would not look like a textbook diagram.

The Moon took the longest to get right. Earth is easy to spot from its blue oceans, clouds, and thin atmosphere even when tiny, while the Moon is only a dozen pixels across and turned into an unrecognizable dark ring on its night side. Adding near-side maria shading and a faint bounce of Earthshine on the unlit hemisphere finally made it readable. Reloading code to tweak phases and viewing angles got tedious fast, so I built a small orbit debug panel and ended up leaving it in as a hidden easter egg.

## Trimming the invisible overhead

Once I switched the cards to smoked glass with `backdrop-filter`, high-refresh displays brought a new problem. On a 120Hz or 144Hz laptop panel, every moving WebGL frame forces the compositor to re-blur all the glass surfaces above it at the same rate.

I split the combined shader so the 1,150 solar sails take a simpler branchless path, leaving surface terrain, clouds, atmosphere, and night city lights strictly to the five planets. The render loop skips per-frame array and string allocations, and stops `requestAnimationFrame` when the tab is hidden or `prefers-reduced-motion` is on. On high-refresh monitors, capping background redraws near 60fps looks the same for slow motion while cutting roughly half the GPU work.

I also split the Markdown parser, syntax highlighter, and secondary routes into lazy chunks so the homepage never downloads them until someone actually opens a post.

That is most of it. I will put more notes here as I build things.
