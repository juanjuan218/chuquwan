/* 出去丸 · 示例数据（上海）
 * 说明：本文件仅为演示所用，地点/地铁坐标经过简化，实际出行请以官方数据为准。
 * 用户通过「学习」页面上传自己的 Word 后，会生成新的城市数据集并自动切换。
 */
window.DEMO_DATA = {
  id: 'demo-shanghai',
  name: '上海 · 示例数据',
  city: '上海',
  center: { lat: 31.2304, lng: 121.4737 },
  updatedAt: '2026-12-27',
  source: 'demo',
  places: [
    {
      id: 'p-waitan',
      name: '外滩',
      category: '城市地标',
      lat: 31.2397, lng: 121.4900,
      address: '中山东一路，黄浦区',
      intro: '万国建筑博览群，夜景最佳，适合傍晚散步。',
      malls: [
        { name: 'BFC 外滩金融中心', lat: 31.2330, lng: 121.4960 },
        { name: '恒基名人购物中心', lat: 31.2410, lng: 121.4850 },
        { name: '益丰·外滩源', lat: 31.2430, lng: 121.4890 }
      ],
      metro: { line: '2号线', station: '南京东路', exit: '7号口', walkM: 420 }
    },
    {
      id: 'p-yuyuan',
      name: '豫园',
      category: '古典园林',
      lat: 31.2270, lng: 121.4920,
      address: '福佑路 168 号，黄浦区',
      intro: '明代园林 + 城隍庙小吃，建议避开中午高峰。',
      malls: [
        { name: '豫园商城', lat: 31.2272, lng: 121.4910 },
        { name: '新世界大丸百货', lat: 31.2360, lng: 121.4820 }
      ],
      metro: { line: '10号线', station: '豫园', exit: '1号口', walkM: 300 }
    },
    {
      id: 'p-lujiazui',
      name: '陆家嘴 · 东方明珠',
      category: '城市地标',
      lat: 31.2397, lng: 121.5010,
      address: '世纪大道 1 号，浦东新区',
      intro: '三件套观景 + 滨江步道，晚上灯光更好看。',
      malls: [
        { name: '正大广场', lat: 31.2370, lng: 121.5000 },
        { name: '国金中心 IFC', lat: 31.2380, lng: 121.5020 },
        { name: '上海中心商城', lat: 31.2330, lng: 121.5010 }
      ],
      metro: { line: '2号线', station: '陆家嘴', exit: '1号口', walkM: 260 }
    },
    {
      id: 'p-renmin',
      name: '人民广场',
      category: '城市中心',
      lat: 31.2304, lng: 121.4737,
      address: '人民大道，黄浦区',
      intro: '博物馆、南京路步行街都在旁边，换乘最方便。',
      malls: [
        { name: '上海来福士广场', lat: 31.2320, lng: 121.4720 },
        { name: '新世界城', lat: 31.2330, lng: 121.4710 },
        { name: '世茂国际广场', lat: 31.2360, lng: 121.4750 }
      ],
      metro: { line: '1号线', station: '人民广场', exit: '9号口', walkM: 180 }
    },
    {
      id: 'p-xintiandi',
      name: '新天地',
      category: '街区',
      lat: 31.2210, lng: 121.4750,
      address: '太仓路 181 弄，黄浦区',
      intro: '石库门改造街区，餐厅酒吧集中，适合晚上。',
      malls: [
        { name: '新天地时尚 I', lat: 31.2200, lng: 121.4770 },
        { name: '环贸 iapm', lat: 31.2145, lng: 121.4635 },
        { name: '新天地南里', lat: 31.2195, lng: 121.4745 }
      ],
      metro: { line: '10号线', station: '新天地', exit: '6号口', walkM: 220 }
    },
    {
      id: 'p-tianzifang',
      name: '田子坊',
      category: '文创街区',
      lat: 31.2100, lng: 121.4680,
      address: '泰康路 210 弄，黄浦区',
      intro: '弄堂小店，人多路窄，建议错峰。',
      malls: [
        { name: '日月光中心', lat: 31.2055, lng: 121.4690 },
        { name: '打浦桥商圈', lat: 31.2075, lng: 121.4700 }
      ],
      metro: { line: '9号线', station: '打浦桥', exit: '1号口', walkM: 260 }
    },
    {
      id: 'p-jingan',
      name: '静安寺',
      category: '古寺 / 商圈',
      lat: 31.2235, lng: 121.4450,
      address: '南京西路 1686 号，静安区',
      intro: '寺庙与高端商场同框，南京西路逛街方便。',
      malls: [
        { name: '静安嘉里中心', lat: 31.2240, lng: 121.4470 },
        { name: '久光百货', lat: 31.2230, lng: 121.4440 },
        { name: '兴业太古汇', lat: 31.2280, lng: 121.4550 }
      ],
      metro: { line: '2号线', station: '静安寺', exit: '5号口', walkM: 150 }
    },
    {
      id: 'p-wukang',
      name: '武康大楼',
      category: '历史建筑',
      lat: 31.2050, lng: 121.4400,
      address: '淮海中路 1850 号，徐汇区',
      intro: '网红打卡点，周边武康路梧桐街区适合慢走。',
      malls: [
        { name: '武康庭', lat: 31.2060, lng: 121.4410 },
        { name: '环贸 iapm', lat: 31.2145, lng: 121.4635 }
      ],
      metro: { line: '10号线', station: '交通大学', exit: '2号口', walkM: 950 }
    }
  ],
  metro: {
    fare: { base: 3, tiers: [[6, 3], [16, 4], [26, 5]], step: 10, stepFare: 1 },
    lines: [
      {
        name: '1号线', color: '#e4002b',
        stations: [
          { name: '上海火车站', lat: 31.2490, lng: 121.4550, exits: ['1号口', '2号口', '3号口'] },
          { name: '人民广场', lat: 31.2320, lng: 121.4750, exits: ['9号口', '10号口', '11号口'] },
          { name: '黄陂南路', lat: 31.2260, lng: 121.4720, exits: ['1号口', '2号口'] },
          { name: '陕西南路', lat: 31.2170, lng: 121.4570, exits: ['1号口', '4号口'] },
          { name: '常熟路', lat: 31.2150, lng: 121.4470, exits: ['1号口', '2号口'] },
          { name: '衡山路', lat: 31.2080, lng: 121.4450, exits: ['1号口'] },
          { name: '徐家汇', lat: 31.1950, lng: 121.4360, exits: ['10号口', '11号口', '12号口'] },
          { name: '上海南站', lat: 31.1550, lng: 121.4300, exits: ['1号口'] }
        ]
      },
      {
        name: '2号线', color: '#8cc220',
        stations: [
          { name: '虹桥火车站', lat: 31.1945, lng: 121.3195, exits: ['1号口', '2号口'] },
          { name: '中山公园', lat: 31.2180, lng: 121.4200, exits: ['1号口', '2号口'] },
          { name: '江苏路', lat: 31.2240, lng: 121.4370, exits: ['1号口', '2号口'] },
          { name: '静安寺', lat: 31.2234, lng: 121.4450, exits: ['5号口', '6号口'] },
          { name: '南京西路', lat: 31.2300, lng: 121.4600, exits: ['1号口', '3号口'] },
          { name: '人民广场', lat: 31.2320, lng: 121.4750, exits: ['9号口', '10号口', '11号口'] },
          { name: '南京东路', lat: 31.2382, lng: 121.4840, exits: ['3号口', '7号口'] },
          { name: '陆家嘴', lat: 31.2397, lng: 121.5010, exits: ['1号口', '2号口'] },
          { name: '世纪大道', lat: 31.2340, lng: 121.5220, exits: ['1号口', '6号口'] },
          { name: '龙阳路', lat: 31.2080, lng: 121.5570, exits: ['1号口'] },
          { name: '浦东国际机场', lat: 31.1990, lng: 121.7900, exits: ['1号口'] }
        ]
      },
      {
        name: '7号线', color: '#f37021',
        stations: [
          { name: '静安寺', lat: 31.2234, lng: 121.4450, exits: ['5号口', '6号口'] },
          { name: '常熟路', lat: 31.2150, lng: 121.4470, exits: ['1号口', '2号口'] },
          { name: '肇嘉浜路', lat: 31.2000, lng: 121.4470, exits: ['1号口', '2号口'] },
          { name: '东安路', lat: 31.1920, lng: 121.4560, exits: ['1号口'] }
        ]
      },
      {
        name: '8号线', color: '#009fe0',
        stations: [
          { name: '人民广场', lat: 31.2320, lng: 121.4750, exits: ['9号口', '10号口', '11号口'] },
          { name: '大世界', lat: 31.2280, lng: 121.4800, exits: ['1号口', '2号口'] },
          { name: '老西门', lat: 31.2230, lng: 121.4890, exits: ['1号口', '3号口'] },
          { name: '陆家浜路', lat: 31.2150, lng: 121.4890, exits: ['1号口', '2号口'] },
          { name: '西藏南路', lat: 31.2110, lng: 121.4830, exits: ['1号口'] }
        ]
      },
      {
        name: '9号线', color: '#71c5e8',
        stations: [
          { name: '徐家汇', lat: 31.1950, lng: 121.4360, exits: ['10号口', '11号口', '12号口'] },
          { name: '嘉善路', lat: 31.2120, lng: 121.4650, exits: ['1号口', '2号口'] },
          { name: '打浦桥', lat: 31.2080, lng: 121.4690, exits: ['1号口', '2号口'] },
          { name: '马当路', lat: 31.2150, lng: 121.4780, exits: ['1号口', '2号口'] },
          { name: '陆家浜路', lat: 31.2150, lng: 121.4890, exits: ['1号口', '2号口'] },
          { name: '小南门', lat: 31.2180, lng: 121.4960, exits: ['1号口'] }
        ]
      },
      {
        name: '10号线', color: '#c6a6cc',
        stations: [
          { name: '虹桥火车站', lat: 31.1945, lng: 121.3195, exits: ['1号口', '2号口'] },
          { name: '交通大学', lat: 31.2010, lng: 121.4310, exits: ['1号口', '2号口'] },
          { name: '上海图书馆', lat: 31.2100, lng: 121.4440, exits: ['1号口', '2号口'] },
          { name: '陕西南路', lat: 31.2170, lng: 121.4570, exits: ['1号口', '4号口'] },
          { name: '新天地', lat: 31.2220, lng: 121.4740, exits: ['6号口', '7号口'] },
          { name: '老西门', lat: 31.2230, lng: 121.4890, exits: ['1号口', '3号口'] },
          { name: '豫园', lat: 31.2275, lng: 121.4890, exits: ['1号口', '2号口'] },
          { name: '南京东路', lat: 31.2382, lng: 121.4840, exits: ['3号口', '7号口'] },
          { name: '天潼路', lat: 31.2450, lng: 121.4790, exits: ['1号口'] }
        ]
      },
      {
        name: '11号线', color: '#871f4a',
        stations: [
          { name: '交通大学', lat: 31.2010, lng: 121.4310, exits: ['1号口', '2号口'] },
          { name: '徐家汇', lat: 31.1950, lng: 121.4360, exits: ['10号口', '11号口', '12号口'] },
          { name: '东方体育中心', lat: 31.1520, lng: 121.4830, exits: ['1号口'] }
        ]
      },
      {
        name: '13号线', color: '#f5a4c8',
        stations: [
          { name: '自然博物馆', lat: 31.2350, lng: 121.4650, exits: ['1号口'] },
          { name: '南京西路', lat: 31.2300, lng: 121.4600, exits: ['1号口', '3号口'] },
          { name: '淮海中路', lat: 31.2225, lng: 121.4650, exits: ['1号口', '2号口'] },
          { name: '新天地', lat: 31.2220, lng: 121.4740, exits: ['6号口', '7号口'] },
          { name: '马当路', lat: 31.2150, lng: 121.4780, exits: ['1号口', '2号口'] }
        ]
      }
    ]
  },
  taxi: { base: 14, baseKm: 3, perKm: 2.5, nightFactor: 1.3, speedKmh: 26, nightSpeedKmh: 34 },
  walk: { speedKmh: 4.5, detour: 1.3 }
};
