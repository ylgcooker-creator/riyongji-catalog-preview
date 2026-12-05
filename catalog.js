// 编辑店名、分类、联系方式和商品资料。
window.CATALOG = {
  shop: {
    name: '日用集',
    subtitle: '日用百货选品馆',
    wechatId: '',
    cover: 'assets/kitchen.jpg',
    feature: {
      title: '厨房日常',
      description: '玻璃水壶与木盖储物罐',
      action: '逛逛厨房',
      category: 'kitchen',
    },
    demoNote: '示例店铺 · 商品图片和规格仅供预览',
  },
  categories: [
    {
      id: 'kitchen',
      name: '厨房用品',
      short: '厨房',
      icon: 'kitchen',
    },
    {
      id: 'storage',
      name: '家居收纳',
      short: '收纳',
      icon: 'storage',
    },
    {
      id: 'cleaning',
      name: '清洁工具',
      short: '清洁',
      icon: 'cleaning',
    },
    {
      id: 'bath',
      name: '日常洗护',
      short: '洗护',
      icon: 'bath',
    },
  ],
  products: [
    {
      id: 'p01',
      code: 'CF-001',
      name: '竖纹玻璃水壶',
      category: 'kitchen',
      image: 'assets/pitcher.jpg',
      brief: '透明玻璃 · 1 L',
      description:
        '壶身带竖纹，配弧形把手和倾倒壶嘴。放在餐桌上，水量一眼就能看到。',
      specs: [
        ['材质', '玻璃'],
        ['容量', '1 L'],
        ['颜色', '透明色'],
        ['款式', '无盖款'],
      ],
      keywords: '水瓶 冷水壶 凉水壶 杯具 餐厨',
    },
    {
      id: 'p02',
      code: 'SN-001',
      name: '棉绳提手收纳篮',
      category: 'storage',
      image: 'assets/basket.jpg',
      brief: '本白色 · 椭圆款',
      description:
        '棉绳盘绕出柔软的篮身，两侧留有提手。可以放在开放格里，收拢毛巾、线材或随手小物。',
      specs: [
        ['材质', '棉绳'],
        ['外形', '椭圆形'],
        ['颜色', '本白色'],
        ['款式', '双提手'],
      ],
      keywords: '篮子 整理筐 收纳筐 编织',
    },
    {
      id: 'p03',
      code: 'QJ-001',
      name: '木柄圆头锅刷',
      category: 'cleaning',
      image: 'assets/brush.jpg',
      brief: '原木色 · 长柄款',
      description:
        '长木柄连着圆形刷头，便于握持。适合清洗锅具时刷洗边角，使用后可放在通风处晾干。',
      specs: [
        ['手柄', '榉木'],
        ['刷头', '圆形纤维刷头'],
        ['颜色', '原木色'],
        ['款式', '长柄款'],
      ],
      keywords: '刷子 洗碗刷 厨房刷 清洗',
    },
    {
      id: 'p04',
      code: 'XH-001',
      name: '华夫格棉质方巾',
      category: 'bath',
      image: 'assets/towel.jpg',
      brief: '鼠尾草绿 / 米白 · 两条装',
      description:
        '方巾表面织成细小的方格，四周收边。两种颜色可分开放在洗手台和浴室使用。',
      specs: [
        ['材质', '棉'],
        ['织纹', '华夫格'],
        ['颜色', '鼠尾草绿、米白'],
        ['组合', '两条装'],
      ],
      keywords: '洗脸巾 毛巾 手巾 浴室 织物',
    },
    {
      id: 'p05',
      code: 'CF-002',
      name: '木盖玻璃储物罐',
      category: 'kitchen',
      image: 'assets/jar.jpg',
      brief: '透明罐身 · 木盖款',
      description:
        '玻璃罐身搭配平顶木盖，内容物清晰可见。可摆在厨房层板上，分装燕麦、谷物等干货。',
      specs: [
        ['罐身', '玻璃'],
        ['盖子', '榉木'],
        ['外形', '圆柱形'],
        ['款式', '木盖款'],
      ],
      keywords: '收纳罐 厨房罐 杂粮罐 食品罐',
    },
    {
      id: 'p06',
      code: 'SN-002',
      name: '圆角桌面收纳托盘',
      category: 'storage',
      image: 'assets/tray.jpg',
      brief: '暖米色 · 长方款',
      description:
        '浅口托盘带一圈圆角围边。放在玄关或书桌上，可以集中摆放钥匙、耳机等小件。',
      specs: [
        ['外形', '圆角长方形'],
        ['表面', '哑光细点纹'],
        ['颜色', '暖米色'],
        ['款式', '浅口款'],
      ],
      keywords: '置物盘 整理盘 桌面盘 收纳盒',
    },
  ],
}
