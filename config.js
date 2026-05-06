const CLOUDBASE_ENV_ID = 'cloudbase-6gbzqrgsa4c2925f'
const CLOUDBASE_SERVICE_NAME = 'astro-api'
const API_RUNTIME = 'cloud'
const LOCAL_API_BASE_URL = 'http://127.0.0.1:8000'

const API_PATHS = {
  health: '/health',
  login: '/api/v1/auth/login',
  chatMessage: '/api/v1/chat/message',
  createSingleProfile: '/api/v1/profile',
  resolveBirthplace: '/api/v1/astro/resolve-birthplace',
  resolveProfileLocation: '/api/v1/profile/{id}/resolve-location',
  calculateNatalChart: '/api/v1/profile/{id}/calculate-chart',
  generatePreviewReport: '/api/v1/profile/{id}/generate-preview-report',
  getPreviewReport: '/api/v1/profile/{id}/preview-report',
  generateFullReport: '/api/v1/profile/{id}/generate-full-report',
  resetFullReport: '/api/v1/profile/{id}/reset-full-report',
  getFullReport: '/api/v1/profile/{id}/full-report-access',
  getFullReportDetail: '/api/v1/profile/{id}/full-report',
  createNatalReportOrder: '/api/v1/orders/natal-full',
  mockPayOrder: '/api/v1/orders/{id}/mock-pay',
  createPairProfile: '/api/v1/pair-profile',
  getLatestPairProfile: '/api/v1/pair-profile/me/latest',
  getPairProfile: '/api/v1/pair-profile/{id}',
  resolvePairTargetLocation: '/api/v1/pair-profile/{id}/resolve-target-location',
  calculateCompatibility: '/api/v1/pair-profile/{id}/calculate-compatibility',
  generatePairPreviewReport: '/api/v1/pair-profile/{id}/generate-preview-report',
  getPairPreviewReport: '/api/v1/pair-profile/{id}/preview-report',
  generatePairFullReport: '/api/v1/pair-profile/{id}/generate-full-report',
  getPairFullReport: '/api/v1/pair-profile/{id}/full-report',
  getPairFullReportAccess: '/api/v1/pair-profile/{id}/full-report-access',
  createCompatibilityOrder: '/api/v1/orders/compatibility-full'
}

function getContainerConfig() {
  return {
    env: CLOUDBASE_ENV_ID
  }
}

function getContainerHeader(extraHeader = {}) {
  return {
    'X-WX-SERVICE': CLOUDBASE_SERVICE_NAME,
    ...extraHeader
  }
}

module.exports = {
  API_RUNTIME,
  LOCAL_API_BASE_URL,
  CLOUDBASE_ENV_ID,
  CLOUDBASE_SERVICE_NAME,
  API_PATHS,
  getContainerConfig,
  getContainerHeader
}
