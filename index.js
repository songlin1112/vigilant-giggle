const { API_PATHS } = require('../../../utils/config')
const { request } = require('../../../utils/request')

const LATEST_NATAL_PROFILE_ID_KEY = 'LATEST_NATAL_PROFILE_ID'

const SIGN_ZH = {
  Aries: '白羊座',
  Taurus: '金牛座',
  Gemini: '双子座',
  Cancer: '巨蟹座',
  Leo: '狮子座',
  Virgo: '处女座',
  Libra: '天秤座',
  Scorpio: '天蝎座',
  Sagittarius: '射手座',
  Capricorn: '摩羯座',
  Aquarius: '水瓶座',
  Pisces: '双鱼座'
}

function pickNested(obj, paths = []) {
  for (let i = 0; i < paths.length; i += 1) {
    const keys = paths[i].split('.')
    let cur = obj
    let ok = true
    for (let j = 0; j < keys.length; j += 1) {
      if (cur && Object.prototype.hasOwnProperty.call(cur, keys[j])) {
        cur = cur[keys[j]]
      } else {
        ok = false
        break
      }
    }
    if (ok && cur !== undefined && cur !== null) {
      return cur
    }
  }
  return ''
}

function normalizeProfileId(value) {
  const text = String(value || '').trim()
  return text && text !== 'undefined' && text !== 'null' ? text : ''
}

function readLatestNatalProfileId() {
  return normalizeProfileId(wx.getStorageSync(LATEST_NATAL_PROFILE_ID_KEY))
}

function writeLatestNatalProfileId(profileId) {
  const normalized = normalizeProfileId(profileId)
  if (normalized) {
    wx.setStorageSync(LATEST_NATAL_PROFILE_ID_KEY, normalized)
    return
  }
  wx.removeStorageSync(LATEST_NATAL_PROFILE_ID_KEY)
}

function toSignZh(sign) {
  return SIGN_ZH[sign] || sign || '暂无'
}

function splitSentences(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[。！？；])/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function firstSentence(text, fallback = '') {
  return splitSentences(text)[0] || fallback
}

function uniq(list = []) {
  const rows = []
  list.forEach((item) => {
    const value = String(item || '').trim()
    if (value && rows.indexOf(value) === -1) {
      rows.push(value)
    }
  })
  return rows
}

function normalizeMediaUrl(url) {
  const value = String(url || '').trim()
  if (!value) {
    return ''
  }
  if (value.indexOf('http://') === 0 || value.indexOf('https://') === 0 || value.indexOf('cloud://') === 0) {
    return value
  }
  return ''
}

function normalizeAspectRows(rawAspects) {
  if (!Array.isArray(rawAspects)) {
    return []
  }

  return rawAspects.slice(0, 3).map((item) => ({
    title: `${item.planet1 || item.planet_a || '某个星体'} · ${item.aspect || item.type || '形成互动'} · ${item.planet2 || item.planet_b || '另一颗星体'}`,
    description: item.interpretation || '这是盘面里值得优先留意的一条互动线索。'
  }))
}

function buildOverviewModel(res) {
  const preview = pickNested(res, [
    'data.report.preview_json',
    'data.data.report.preview_json',
    'report.preview_json',
    'data.preview_json',
    'preview_json'
  ]) || {}

  const sun = preview.sun_sign || ''
  const moon = preview.moon_sign || ''
  const asc = preview.ascendant || ''
  const personalitySummary = preview.personality_summary || ''
  const loveSummary = preview.love_style_summary || ''
  const workSummary = preview.work_style_summary || ''

  return {
    reportTitle: preview.preview_title || '你的星盘画像',
    sunSign: toSignZh(sun),
    moonSign: toSignZh(moon),
    ascendant: toSignZh(asc),
    identityLine: `${toSignZh(sun)} · ${toSignZh(moon)} · ${toSignZh(asc)}`,
    identitySubtitle: firstSentence(personalitySummary || loveSummary, '先看清你的核心气质，再进入更深的解读。'),
    personaTitle: '你的整体气质',
    personaSummary: firstSentence(personalitySummary, '你有自己清晰的内在节奏，也有很鲜明的外在感受方式。'),
    personaMeta: firstSentence(workSummary, '先看整体氛围，再继续拆解感情、行动和成长课题。'),
    summaryTags: uniq(Array.isArray(preview.summary_tags) ? preview.summary_tags : []),
    trendCards: [
      {
        key: 'love',
        title: '感情',
        level: firstSentence(loveSummary, '重视情绪回应'),
        score: 76,
        tone: 'rose',
        description: '亲密关系里更看是否被理解与被接住。'
      },
      {
        key: 'career',
        title: '行动',
        level: firstSentence(workSummary, '看状态推进'),
        score: 72,
        tone: 'violet',
        description: '你的行动节奏会直接影响外界如何理解你。'
      },
      {
        key: 'wealth',
        title: '安全感',
        level: '需要稳定支点',
        score: 68,
        tone: 'amber',
        description: '先建立可控感，再谈更大范围的投入。'
      },
      {
        key: 'social',
        title: '人际',
        level: '看相处氛围',
        score: 70,
        tone: 'blue',
        description: '你更容易在舒服的氛围里逐步打开自己。'
      }
    ],
    traitCards: uniq([
      toSignZh(sun),
      toSignZh(moon),
      toSignZh(asc),
      ...(Array.isArray(preview.summary_tags) ? preview.summary_tags : [])
    ]).slice(0, 8).map((item, index) => ({
      title: item,
      source: index < 3 ? '盘面核心信息' : '预览标签',
      description: index < 3 ? '这是你盘面里最先被感受到的部分。' : '这是预览报告里提炼出的关键标签。',
      tone: index % 4 === 0 ? 'violet' : index % 4 === 1 ? 'rose' : index % 4 === 2 ? 'amber' : 'blue'
    })),
    chartImageUrl: normalizeMediaUrl(preview.chart_image_url || ''),
    aspectRows: normalizeAspectRows(preview.aspects || []),
    personalitySummary,
    loveStyleSummary: loveSummary,
    workStyleSummary: workSummary
  }
}

function buildDeepLinks(natalProfileId, unlocked, personaSummary, loveSummary, workSummary) {
  return [
    {
      id: 'core_personality',
      title: '我的优势有哪些',
      description: firstSentence(personaSummary, '先看你最鲜明的人格优势。'),
      section: 'core_personality'
    },
    {
      id: 'emotional_pattern',
      title: '我的情绪模式',
      description: firstSentence(loveSummary, '看你在安全感和情绪反应上的底层模式。'),
      section: 'emotional_pattern'
    },
    {
      id: 'relationship_needs',
      title: '我的感情表达',
      description: '看你在亲密关系里会如何靠近、确认和防御。',
      section: 'relationship_needs'
    },
    {
      id: 'growth_advice',
      title: '我的长期课题',
      description: firstSentence(workSummary, '看你在行动、推进和成长上的长期课题。'),
      section: 'growth_advice'
    },
    {
      id: 'full_report',
      title: '查看完整本命盘报告',
      description: unlocked ? '完整报告已可查看，适合继续看更深的结构解读。' : '继续进入完整长文解读，查看更深层次的自己。',
      section: ''
    }
  ].map((item) => Object.assign({}, item, { natalProfileId }))
}

Page({
  data: {
    natalProfileId: '',
    latestVerifiedProfileId: '',
    chatNavigationProfileId: '',
    loading: false,
    unlocked: false,
    reportTitle: '你的星盘画像',
    sunSign: '',
    moonSign: '',
    ascendant: '',
    identityLine: '',
    identitySubtitle: '',
    personaTitle: '',
    personaSummary: '',
    personaMeta: '',
    chartImageUrl: '',
    summaryTags: [],
    trendCards: [],
    traitCards: [],
    deepLinks: [],
    aspectRows: [],
    personalitySummary: '',
    loveStyleSummary: '',
    workStyleSummary: ''
  },

  onLoad(options) {
    const natalProfileId = normalizeProfileId(options && options.natalProfileId)
    this.setData({
      natalProfileId,
      latestVerifiedProfileId: readLatestNatalProfileId()
    })
    if (natalProfileId) {
      this.refreshAll()
    }
  },

  getTrustedProfileId() {
    return normalizeProfileId(this.data.latestVerifiedProfileId || this.data.natalProfileId)
  },

  rememberVerifiedProfileId(profileId) {
    const normalized = normalizeProfileId(profileId)
    if (!normalized) {
      return
    }
    writeLatestNatalProfileId(normalized)
    this.setData({
      natalProfileId: normalized,
      latestVerifiedProfileId: normalized
    })
  },

  async refreshAll() {
    await this.handleGetPreviewReport()
    await this.handleGetFullReportAccess()
  },

  async handleGetPreviewReport() {
    const natalProfileId = this.getTrustedProfileId()
    if (!natalProfileId) {
      wx.showToast({ title: '缺少档案 ID', icon: 'none' })
      return
    }

    this.setData({ loading: true })
    try {
      const res = await request({
        url: API_PATHS.getPreviewReport.replace('{id}', natalProfileId),
        method: 'GET'
      })
      const overview = buildOverviewModel(res)

      this.setData({
        reportTitle: overview.reportTitle,
        sunSign: overview.sunSign,
        moonSign: overview.moonSign,
        ascendant: overview.ascendant,
        identityLine: overview.identityLine,
        identitySubtitle: overview.identitySubtitle,
        personaTitle: overview.personaTitle,
        personaSummary: overview.personaSummary,
        personaMeta: overview.personaMeta,
        chartImageUrl: overview.chartImageUrl,
        summaryTags: overview.summaryTags,
        trendCards: overview.trendCards,
        traitCards: overview.traitCards,
        aspectRows: overview.aspectRows,
        personalitySummary: overview.personalitySummary,
        loveStyleSummary: overview.loveStyleSummary,
        workStyleSummary: overview.workStyleSummary,
        deepLinks: buildDeepLinks(
          natalProfileId,
          this.data.unlocked,
          overview.personaSummary,
          overview.loveStyleSummary,
          overview.workStyleSummary
        )
      })
      this.rememberVerifiedProfileId(natalProfileId)
    } catch (err) {
      wx.showToast({ title: '结果加载失败', icon: 'none' })
      console.error('[single-report] preview load failed', err)
    } finally {
      this.setData({ loading: false })
    }
  },

  async handleGetFullReportAccess() {
    const natalProfileId = this.data.natalProfileId
    if (!natalProfileId) {
      return
    }

    try {
      const res = await request({
        url: API_PATHS.getFullReport.replace('{id}', natalProfileId),
        method: 'GET'
      })

      const unlocked = !!pickNested(res, ['data.data.unlocked', 'data.unlocked', 'unlocked'])
      this.setData({
        unlocked,
        deepLinks: buildDeepLinks(
          natalProfileId,
          unlocked,
          this.data.personaSummary,
          this.data.loveStyleSummary,
          this.data.workStyleSummary
        )
      })
      this.rememberVerifiedProfileId(natalProfileId)
    } catch (err) {
      console.error('[single-report] access load failed', err)
    }
  },

  handleOpenDeepLink(e) {
    const id = e.currentTarget.dataset.id || ''
    const natalProfileId = this.data.natalProfileId
    const item = (this.data.deepLinks || []).find((row) => row.id === id)

    if (!natalProfileId || !item) {
      wx.showToast({ title: '入口暂不可用', icon: 'none' })
      return
    }

    const section = item.section ? `&section=${item.section}` : ''
    this.setData({ chatNavigationProfileId: natalProfileId })
    wx.navigateTo({
      url: `/pages/single/full-report/index?natalProfileId=${natalProfileId}${section}`
    })
  },

  goToFullReport() {
    const natalProfileId = this.data.natalProfileId
    if (!natalProfileId) {
      wx.showToast({ title: '入口暂不可用', icon: 'none' })
      return
    }

    wx.navigateTo({
      url: `/pages/single/full-report/index?natalProfileId=${natalProfileId}`
    })
  },

  goToAiChat() {
    const natalProfileId = this.getTrustedProfileId()
    if (!natalProfileId) {
      wx.showToast({ title: '缺少资料 ID', icon: 'none' })
      return
    }

    wx.navigateTo({
      url: `/pages/chat/index?contextType=natal&profileId=${natalProfileId}`
    })
  }
})
