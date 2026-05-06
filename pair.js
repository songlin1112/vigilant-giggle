const { API_PATHS } = require('../../utils/config')
const { request, safeStringify } = require('../../utils/request')
const { getLocalSession, getSessionHeaders } = require('../../utils/auth')

function pickNested(obj, paths = []) {
  for (let i = 0; i < paths.length; i++) {
    const keys = paths[i].split('.')
    let cur = obj
    let ok = true
    for (let j = 0; j < keys.length; j++) {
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

Page({
  data: {
    loading: false,
    saving: false,
    calculatingCompatibility: false,
    generatingPreviewReport: false,
    generatingFullReport: false,
    pairId: '',
    relationOptions: ['ambiguous', 'dating', 'married', 'ex', 'friend'],
    relationLabelMap: {
      ambiguous: '待确认/暧昧',
      dating: '恋爱中',
      married: '婚姻/长期关系',
      ex: '前任',
      friend: '朋友'
    },
    relationIndex: 0,
    aGenderOptions: ['unknown', 'male', 'female'],
    bGenderOptions: ['unknown', 'male', 'female'],
    genderLabelMap: {
      unknown: '未知',
      male: '男',
      female: '女'
    },
    aName: '',
    aGenderIndex: 0,
    aBirthDate: '2000-01-01',
    aBirthTime: '12:00',
    aBirthCity: '',
    aIsTimeKnown: true,
    bName: '',
    bGenderIndex: 0,
    bBirthDate: '2000-01-01',
    bBirthTime: '12:00',
    bBirthCity: '',
    bIsTimeKnown: true,
    latestPairRawText: '',
    compatibilityRawText: '',
    previewRawText: '',
    fullAccessRawText: '',
    fullReportRawText: '',
    loadedText: '',
    unlocked: false
  },

  onLoad() {
    this.bootstrap()
  },

  async bootstrap() {
    const session = getLocalSession()
    if (!session) {
      this.setData({ loadedText: '请先登录' })
      return
    }
    this.setData({ loading: true, loadedText: '正在初始化双人页面...' })
    try {
      await this.tryAutofillFromLatestSingleProfile()
      await this.loadLatestPairProfile()
      if (this.data.pairId) {
        await this.loadFullReportAccess()
      }
      this.setData({ loadedText: '双人资料可直接手动填写' })
    } catch (err) {
      this.setData({ loadedText: '双人页面初始化失败' })
    } finally {
      this.setData({ loading: false })
    }
  },

  async tryAutofillFromLatestSingleProfile() {
    try {
      const res = await request({
        url: '/api/v1/profile/me/latest',
        method: 'GET',
        header: getSessionHeaders()
      })
      const profile = pickNested(res, ['data.profile', 'profile']) || null
      if (!profile) {
        return
      }
      const genderIndex = this.data.aGenderOptions.indexOf(profile.gender)
      this.setData({
        aName: profile.name || this.data.aName,
        aGenderIndex: genderIndex >= 0 ? genderIndex : this.data.aGenderIndex,
        aBirthDate: profile.birth_date || this.data.aBirthDate,
        aBirthTime: profile.birth_time ? String(profile.birth_time).slice(0, 5) : this.data.aBirthTime,
        aBirthCity: profile.birth_city || this.data.aBirthCity,
        aIsTimeKnown: typeof profile.is_time_known === 'boolean' ? profile.is_time_known : this.data.aIsTimeKnown
      })
    } catch (err) {
      // optional autofill
    }
  },

  async loadLatestPairProfile() {
    const res = await request({
      url: API_PATHS.getLatestPairProfile,
      method: 'GET',
      header: getSessionHeaders()
    })
    const pair = pickNested(res, ['data.pair_profile', 'pair_profile']) || null
    if (!pair) {
      return
    }
    const aGenderIndex = this.data.aGenderOptions.indexOf(pair.self_gender)
    const bGenderIndex = this.data.bGenderOptions.indexOf(pair.target_gender)
    const relationIndex = this.data.relationOptions.indexOf(pair.relation_type)

    this.setData({
      pairId: String(pair.id || ''),
      aName: pair.self_name || this.data.aName,
      aGenderIndex: aGenderIndex >= 0 ? aGenderIndex : 0,
      aBirthDate: pair.self_birth_date || this.data.aBirthDate,
      aBirthTime: pair.self_birth_time ? String(pair.self_birth_time).slice(0, 5) : this.data.aBirthTime,
      aBirthCity: pair.self_birth_city || this.data.aBirthCity,
      aIsTimeKnown: typeof pair.self_is_time_known === 'boolean' ? pair.self_is_time_known : this.data.aIsTimeKnown,
      bName: pair.target_name || '',
      bGenderIndex: bGenderIndex >= 0 ? bGenderIndex : 0,
      bBirthDate: pair.target_birth_date || this.data.bBirthDate,
      bBirthTime: pair.target_birth_time ? String(pair.target_birth_time).slice(0, 5) : this.data.bBirthTime,
      bBirthCity: pair.target_birth_city || '',
      bIsTimeKnown: typeof pair.target_is_time_known === 'boolean' ? pair.target_is_time_known : this.data.bIsTimeKnown,
      relationIndex: relationIndex >= 0 ? relationIndex : 0,
      latestPairRawText: safeStringify(res),
      loadedText: `已载入最近的双人资料 #${pair.id}`
    })
  },

  async loadFullReportAccess() {
    if (!this.data.pairId) {
      return
    }
    try {
      const res = await request({
        url: API_PATHS.getPairFullReportAccess.replace('{id}', this.data.pairId),
        method: 'GET',
        header: getSessionHeaders()
      })
      this.setData({
        fullAccessRawText: safeStringify(res),
        unlocked: !!pickNested(res, ['data.unlocked', 'unlocked'])
      })
    } catch (err) {
      this.setData({ fullAccessRawText: safeStringify(err), unlocked: false })
    }
  },

  onANameInput(e) { this.setData({ aName: e.detail.value }) },
  onAGenderChange(e) { this.setData({ aGenderIndex: Number(e.detail.value) }) },
  onABirthDateChange(e) { this.setData({ aBirthDate: e.detail.value }) },
  onABirthTimeChange(e) { this.setData({ aBirthTime: e.detail.value }) },
  onABirthCityInput(e) { this.setData({ aBirthCity: e.detail.value }) },
  onATimeKnownChange(e) { this.setData({ aIsTimeKnown: e.detail.value }) },
  onBNameInput(e) { this.setData({ bName: e.detail.value }) },
  onBGenderChange(e) { this.setData({ bGenderIndex: Number(e.detail.value) }) },
  onBBirthDateChange(e) { this.setData({ bBirthDate: e.detail.value }) },
  onBBirthTimeChange(e) { this.setData({ bBirthTime: e.detail.value }) },
  onBBirthCityInput(e) { this.setData({ bBirthCity: e.detail.value }) },
  onBTimeKnownChange(e) { this.setData({ bIsTimeKnown: e.detail.value }) },
  onRelationChange(e) { this.setData({ relationIndex: Number(e.detail.value) }) },

  async onCreatePairProfile() {
    if (!this.data.aBirthCity || !this.data.bBirthCity) {
      wx.showToast({ title: '请先填写双方出生城市', icon: 'none' })
      return
    }
    const payload = {
      self_name: this.data.aName || 'A方',
      self_gender: this.data.aGenderOptions[this.data.aGenderIndex],
      self_birth_date: this.data.aBirthDate,
      self_birth_time: this.data.aIsTimeKnown ? `${this.data.aBirthTime}:00` : null,
      self_birth_city: this.data.aBirthCity,
      self_is_time_known: this.data.aIsTimeKnown,
      target_name: this.data.bName || 'B方',
      target_gender: this.data.bGenderOptions[this.data.bGenderIndex],
      target_birth_date: this.data.bBirthDate,
      target_birth_time: this.data.bIsTimeKnown ? `${this.data.bBirthTime}:00` : null,
      target_birth_city: this.data.bBirthCity,
      target_is_time_known: this.data.bIsTimeKnown,
      relation_type: this.data.relationOptions[this.data.relationIndex]
    }

    this.setData({ saving: true })
    try {
      const res = await request({
        url: this.data.pairId ? API_PATHS.getPairProfile.replace('{id}', this.data.pairId) : API_PATHS.createPairProfile,
        method: this.data.pairId ? 'PUT' : 'POST',
        data: payload,
        header: getSessionHeaders()
      })
      const pair = pickNested(res, ['data']) || null
      this.setData({
        pairId: String((pair && pair.id) || this.data.pairId || ''),
        latestPairRawText: safeStringify(res),
        loadedText: `双人资料已创建${pair && pair.id ? ` #${pair.id}` : ''}`
      })
      wx.showToast({ title: '双人资料已保存', icon: 'success' })
    } catch (err) {
      this.setData({ latestPairRawText: safeStringify(err) })
      wx.showToast({ title: '创建失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },

  async onCalculateCompatibility() {
    if (!this.data.pairId) {
      wx.showToast({ title: '请先创建双人资料', icon: 'none' })
      return
    }
    this.setData({ calculatingCompatibility: true })
    try {
      const res = await request({
        url: API_PATHS.calculateCompatibility.replace('{id}', this.data.pairId),
        method: 'POST',
        header: getSessionHeaders()
      })
      this.setData({
        compatibilityRawText: safeStringify(res),
        loadedText: '双人合盘已完成计算'
      })
      wx.showToast({ title: '合盘已计算', icon: 'success' })
    } catch (err) {
      this.setData({ compatibilityRawText: safeStringify(err) })
      wx.showToast({ title: '计算失败', icon: 'none' })
    } finally {
      this.setData({ calculatingCompatibility: false })
    }
  },

  async onGetPreviewReport() {
    if (!this.data.pairId) {
      wx.showToast({ title: '请先创建双人资料', icon: 'none' })
      return
    }
    this.setData({ generatingPreviewReport: true })
    try {
      await request({
        url: API_PATHS.generatePairPreviewReport.replace('{id}', this.data.pairId),
        method: 'POST',
        header: getSessionHeaders()
      })
      const res = await request({
        url: API_PATHS.getPairPreviewReport.replace('{id}', this.data.pairId),
        method: 'GET',
        header: getSessionHeaders()
      })
      this.setData({
        previewRawText: safeStringify(res),
        loadedText: '已获取双人合盘预览报告'
      })
      wx.showToast({ title: '预览已生成', icon: 'success' })
      wx.navigateTo({ url: `/pages/pair/report/index?pairProfileId=${this.data.pairId}` })
    } catch (err) {
      this.setData({ previewRawText: safeStringify(err) })
      wx.showToast({ title: '获取预览失败', icon: 'none' })
    } finally {
      this.setData({ generatingPreviewReport: false })
    }
  },

  async onGetFullReport() {
    if (!this.data.pairId) {
      wx.showToast({ title: '请先创建双人资料', icon: 'none' })
      return
    }
    this.setData({ generatingFullReport: true })
    try {
      await request({
        url: API_PATHS.generatePairFullReport.replace('{id}', this.data.pairId),
        method: 'POST',
        header: getSessionHeaders()
      })
      await this.loadFullReportAccess()
      const res = await request({
        url: API_PATHS.getPairFullReport.replace('{id}', this.data.pairId),
        method: 'GET',
        header: getSessionHeaders()
      })
      this.setData({
        fullReportRawText: safeStringify(res),
        loadedText: this.data.unlocked ? '已获取双人完整报告' : '完整报告已生成，可继续测试解锁'
      })
      wx.showToast({ title: this.data.unlocked ? '完整报告已获取' : '完整报告已生成', icon: 'success' })
      wx.navigateTo({ url: `/pages/pair/full-report/index?pairProfileId=${this.data.pairId}` })
    } catch (err) {
      this.setData({ fullReportRawText: safeStringify(err) })
      wx.showToast({ title: '获取完整报告失败', icon: 'none' })
    } finally {
      this.setData({ generatingFullReport: false })
    }
  }
})
