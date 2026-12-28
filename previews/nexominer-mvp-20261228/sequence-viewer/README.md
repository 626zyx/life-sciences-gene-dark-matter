# 原序列查看器

双击本目录的 `index.html`，可更换序列、清空评分或输入已有的单条评分记录。整页离线运行。开发时可以把这个文件夹单独复制到其他工程。

## 页面接入

保留 `d3.min.js`、`D3-LICENSE.txt`、`sequence-viewer.js` 和 `sequence-viewer.css`。样式必须与查看器脚本同目录。使用普通的浏览器脚本加载，页面已有兼容的 D3 v7 时可以复用。

```html
<dna-sequence-viewer id="viewer"></dna-sequence-viewer>
<script src="./sequence-viewer/d3.min.js"></script>
<script src="./sequence-viewer/sequence-viewer.js"></script>
```

```js
const viewer = document.getElementById('viewer')
viewer.setData(原序列)
viewer.setData(原序列, 单条评分记录)
```

1. 文件解析完成后传入一条序列正文，去除 FASTA 标题。界面按完整序列编号。只显示原序列时用第一行调用。
2. 评分请求返回后，由业务代码找到同一输入的评分记录，再做第二次调用。传入的是这条记录，不能传整个响应或记录数组。页面读取平均分 `score` 和实际参与评分的位置数 `scored_bases`。若记录带有 `sequence_length`，会核对它与序列长度是否一致。
3. 分数晚于序列返回，保持已选位置不变。切换输入要重新调用第一行并丢弃旧请求的响应，同样长度的输入也要核对所属请求。失败时保留原序列，不填零分。
4. 可选调用 `viewer.goTo(10)` 定位第 10 位。监听 `positionchange` 时，`event.detail` 包含位置号 `position`、对应字母 `base`、显示范围 `start` 与 `end`。编号从 1 开始，两端都计入。

## 范围与边界

默认显示 20 位，短序列显示全长。可用宽度等于内容宽度减去左侧标签和 3 像素留白。每位至少能分到 10 像素时，将所选范围铺满一行。超过这一数量后启用横向滚动，选区末位编号小于 100 时使用 16 像素，否则使用 22 像素。可见位数按字母中心是否落入可视区实时统计。

## 交付边界

`example.js` 只服务于本地示例。组件本身不带示例分数、不发网络请求、不保管密钥。文件解析、接口调用、请求和记录的匹配由业务端负责。单独封装的内容是原序列、总分和位置导航。逐位图、变异比较、续写和三维结构联动仍在完整 Demo 中。
