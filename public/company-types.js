const COMPANY_TYPE_LABELS = {
  fortune500:'世界 500 强',
  industryLeader:'行业头部',
  unicorn:'独角兽',
  highGrowth:'高成长',
  specialized:'省市级专精特新',
  littleGiant:'国家级“小巨人”',
  ventureBacked:'创投机构被投'
};

const KNOWN_COMPANY_TYPES = {
  '英伟达': [{
    type:'fortune500',detail:'NVIDIA 位列 2026 年《财富》世界 500 强第 28 位。',
    sources:[{label:'2026 年《财富》分行业榜',url:'https://www.fortunechina.com/fortune500/c/2026-07/28/content_475439.htm'}]
  }],
  '阿斯麦': [{
    type:'fortune500',detail:'ASML Holding 位列 2026 年《财富》世界 500 强第 453 位。',
    sources:[{label:'2026 年《财富》分行业榜',url:'https://www.fortunechina.com/fortune500/c/2026-07/28/content_475439.htm'}]
  }],
  '上海迪士尼度假区': [{
    type:'fortune500',detail:'榜单主体为华特迪士尼集团，岗位发布主体为上海迪士尼度假区，招聘页标明所属集团与业务。',
    sources:[
      {label:'《财富》企业榜单档案',url:'https://fortune.com/company/disney/'},
      {label:'迪士尼官方岗位',url:'https://chinajobs.disneycareers.cn/zh-hans/%E5%B7%A5%E4%BD%9C/%E4%B8%8A%E6%B5%B7/%E8%AE%A1%E5%88%92%E4%B8%8E%E5%88%86%E6%9E%90%E5%AE%9E%E4%B9%A0%E7%94%9Fintern-planning-and-analysis/49384/102147425952'}
    ]
  }],
  '科磊': [{
    type:'industryLeader',detail:'半导体过程控制和良率管理供应商，产品覆盖晶圆和掩模的缺陷检测与量测。依据为 KLA 2026 财年年报。',
    sources:[{label:'KLA 2026 财年年报',url:'https://ir.kla.com/sec-filings/all-sec-filings/content/0000319201-26-000027/klac-20260630.htm'}]
  }],
  '百度': [{
    type:'industryLeader',detail:'据百度 2026 年三季度财报，百度 App 2026 年 9 月月活跃用户为 6.04 亿。',
    sources:[{label:'百度三季度财报',url:'https://ir.baidu.com/news-releases/news-release-details/baidu-announces-third-quarter-2026-results'}]
  }],
  '小红书': [{
    type:'unicorn',detail:'位列胡润研究院 2026 全球独角兽榜并列第 12 位。',
    sources:[{label:'胡润 2026 全球独角兽榜',url:'https://www.hurun.net/enUS/Rank/HsRankDetails?pagetype=unicorn'}]
  }],
  '智元机器人': [{
    type:'highGrowth',detail:'公司披露 2026 年 9 月通用具身智能机器人累计下线 2 万台，并在 11 月公布与长电科技的芯片制造部署合作。',
    sources:[
      {label:'智元量产里程碑',url:'https://www.agibot.com.cn/about/company'},
      {label:'智元公司新闻',url:'https://www.agibot.com.cn/'}
    ]
  },{
    type:'industryLeader',detail:'据智元援引 IDC 的统计，智元在 2026 年上半年全球人形机器人出货量排名第一。',
    sources:[{label:'智元发布的 IDC 统计摘要',url:'https://www.agibot.com/news/newsroom/post-125'}]
  }],
  '蔚来': [{
    type:'highGrowth',detail:'公司披露 2026 年 1 至 11 月交付同比增长 32.7%。同年三季度财报披露了与吉利相关主体在换电与充电业务上的战略协议。',
    sources:[
      {label:'蔚来 11 月交付公告',url:'https://ir.nio.com/news-releases/news-release-details/nio-inc-provides-november-2026-delivery-update/'},
      {label:'蔚来三季度财报',url:'https://ir.nio.com/news-releases/news-release-details/nio-inc-reports-unaudited-third-quarter-2026-financial-results'}
    ]
  }],
  '英仕曼集团': [{
    type:'industryLeader',detail:'全球独立主动投资管理机构。集团披露截至 2026 年 9 月底管理资产为 2709 亿美元。',
    sources:[{label:'英仕曼投资者关系',url:'https://www.man.com/shareholder-relations'}]
  }],
  'Optiver': [{
    type:'industryLeader',detail:'全球做市商，官网披露在上海等多个城市设有办公室，全球近 2000 名员工。',
    sources:[{label:'Optiver 上海招聘官网企业介绍',url:'https://www.optiver.com/join-us/jobs/technology/shanghai/production-operations-engineer-trading-systems-sre-application-support/'}]
  }]
};

function getCompanyTypes(job) {
  const defaults = Object.hasOwn(KNOWN_COMPANY_TYPES,job.company) ? KNOWN_COMPANY_TYPES[job.company] : [];
  const verified = new Map(defaults.map(item=>[item.type,item]));
  for (const item of job.companyTypes || []) verified.set(item.type,item);
  return [...verified.values()];
}
