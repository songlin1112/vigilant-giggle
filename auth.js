const { request } = require('./request')

const SESSION_KEY = 'APP_SESSION'

function wxLoginCode() {
  return new Promise((resolve, reject) => {
    wx.login({
      success: (res) => {
        resolve(res.code || '')
      },
      fail: (err) => reject(err)
    })
  })
}

async function loginWithBackend(profile = {}) {
  let code = ''
  try {
    code = await wxLoginCode()
  } catch (e) {
    code = ''
  }

  const payload = {
    code: code || 'mock_code',
    nickname: profile.nickname || '',
    avatar_url: profile.avatar_url || ''
  }

  const resp = await request({
    url: '/api/v1/auth/login',
    method: 'POST',
    data: payload
  })

  if (!resp || resp.code !== 0 || !resp.data) {
    throw resp
  }

  wx.setStorageSync(SESSION_KEY, resp.data)
  return resp.data
}

function clearLocalSession() {
  wx.removeStorageSync(SESSION_KEY)
}

function getLocalSession() {
  return wx.getStorageSync(SESSION_KEY) || null
}

function getSessionHeaders() {
  const session = getLocalSession()
  if (!session) {
    return {}
  }

  return {
    'X-User-Id': String(session.user_id || ''),
    'X-Session-Token': session.session_token || ''
  }
}

module.exports = {
  SESSION_KEY,
  loginWithBackend,
  clearLocalSession,
  getLocalSession,
  getSessionHeaders
}
