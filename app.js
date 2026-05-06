const { CLOUDBASE_ENV_ID } = require('./utils/config')

App({
  onLaunch() {
    if (!wx.cloud) {
      console.error('当前基础库不支持 wx.cloud，请升级微信基础库后再试。')
      return
    }

    wx.cloud.init({
      env: CLOUDBASE_ENV_ID,
      traceUser: true
    })
  }
})
