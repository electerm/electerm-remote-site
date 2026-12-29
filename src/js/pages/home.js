import { initGuide } from '../parts/guide.js'
import { initStatus } from '../parts/status.js'
import { initLanguage } from '../parts/lang.js'
import { loadAnalytics } from '../parts/analytics.js'
import { initAds } from '../parts/ads.js'

initLanguage(initGuide(), initStatus())

// Local development must not record page views or ad impressions.
if (location.origin === 'https://remote.electerm.org') {
  loadAnalytics()
  initAds()
}
