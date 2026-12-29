const $ = (selector) => document.querySelector(selector)
const modes = [...document.querySelectorAll('.switch button')]
const steps = [...document.querySelectorAll('li')]
const guideLink = $('#deploy-nav').href
const zh = {
  title: document.title,
  heading: $('h1').innerHTML,
  lead: $('.lead').textContent,
  download: '下载 Electerm',
  guide: '如何连接',
  section: '连接两台电脑',
  deploy: '自建服务 ↗',
  source: '服务端源码 ↗',
  status: '查看服务状态 ↗',
  modes: ['官方服务', '局域网', '自建服务器'],
  guides: [
    [
      ...steps.map((li) => [li.querySelector('h3').textContent, li.querySelector('p').textContent]),
      $('#hint').textContent,
    ],
    [
      ['选择局域网地址', '在主机上打开「设置 → Electerm Remote」，选择 LAN 和另一台电脑能访问的内网地址。'],
      ['分享临时链接', '使用临时密码，点击「启动共享」。在「快速连接」旁复制链接，私发给对方。'],
      ['在另一台电脑上连接', '在「快速连接」中粘贴链接并回车。共享结束后，在主机上点击「停止共享」。'],
      '局域网临时链接含密码，连接时主机不会再次确认。只在可信网络中发给信任的人。',
    ],
    [
      ['部署服务器', '用 Docker Compose 启动服务，通过支持 WebSocket 的 HTTPS 反向代理开放 /v1。'],
      [
        '在主机上启动共享',
        '在「设置 → Electerm Remote」中选择 Custom server，填入服务器域名和端口，启动共享。',
      ],
      ['邀请并确认', '将链接和密码分开发给对方。对方通过「快速连接」加入后，在主机上确认请求。'],
      '使用支持互联网连接的桌面版。服务器可自行设置会话时长和并发上限。',
    ],
  ],
  setup: '部署指南 ↗',
  states: {
    unknown: '服务状态',
    operational: '服务正常',
    sessions_full: '会话已满',
    invitations_full: '邀请已满',
    quota_exhausted: '流量已用完',
    meter_unavailable: '计量异常',
    degraded: '中继异常',
    checking: '检测中',
    unavailable: '状态未知',
  },
}
const en = {
  title: 'Electerm Remote · Remote desktop',
  heading: 'Remote desktop,<br>right in <strong>Electerm.</strong>',
  lead: 'Share your screen and control a second computer with your mouse and keyboard. Connect over a LAN or the internet without an account.',
  download: 'Get Electerm',
  guide: 'How to connect',
  section: 'Connect two computers',
  deploy: 'Self-host ↗',
  source: 'Server source ↗',
  status: 'Service status ↗',
  modes: ['Official service', 'LAN', 'Self-hosted'],
  guides: [
    [
      [
        'Start sharing',
        'On the host, open Settings → Electerm Remote. Select Official and click Start sharing.',
      ],
      [
        'Join as the viewer',
        'Send the invitation and password separately. The viewer pastes the link into Quick Connect and enters the password.',
      ],
      [
        'Approve on the host',
        'Only accept requests from people you trust. Click Stop sharing when you’re done.',
      ],
      'The official preview allows five minutes per session. Both desktops need a version of Electerm with internet support.',
    ],
    [
      [
        'Choose a LAN address',
        'On the host, open Settings → Electerm Remote. Select LAN and a local IP address the other computer can reach.',
      ],
      [
        'Share a temporary link',
        'Use a temporary password and click Start sharing. Copy the link next to Quick Connect and send it privately.',
      ],
      [
        'Connect from the viewer',
        'Paste the link into Quick Connect and press Enter. Click Stop sharing on the host when done.',
      ],
      'The temporary LAN link includes the password. Anyone who can reach the host with it can take control without further approval. Only share on a trusted network.',
    ],
    [
      [
        'Deploy the server',
        'Start the server with Docker Compose. Forward /v1 through an HTTPS reverse proxy with WebSocket support.',
      ],
      [
        'Start sharing',
        'Open Settings → Electerm Remote on the host. Select Custom server, enter the hostname and port, then click Start sharing.',
      ],
      [
        'Invite and approve',
        'Send the invitation and password separately. Once the viewer joins via Quick Connect, approve the request on the host.',
      ],
      'Use desktop apps with internet support. Your server sets the session duration and capacity.',
    ],
  ],
  setup: 'Deployment guide ↗',
  states: {
    unknown: 'Service status',
    operational: 'Operational',
    sessions_full: 'Sessions full',
    invitations_full: 'Invites full',
    quota_exhausted: 'Quota reached',
    meter_unavailable: 'Meter offline',
    degraded: 'Degraded',
    checking: 'Checking',
    unavailable: 'Status unknown',
  },
}
let copy = zh
let mode = 0
let state = 'unknown'
function showGuide() {
  const guide = copy.guides[mode]
  modes.forEach((b, i) => {
    b.textContent = copy.modes[i]
    b.setAttribute('aria-pressed', String(i === mode))
    const li = steps[i]
    li.querySelector('h3').textContent = guide[i][0]
    li.querySelector('p').textContent = guide[i][1]
  })
  $('#hint').textContent = guide[3]
  if (mode === 2) {
    const link = document.createElement('a')
    link.href = guideLink
    link.textContent = copy.setup
    $('#hint').append(' ', link)
  }
}
modes.forEach(
  (b, i) =>
    (b.onclick = () => {
      mode = i
      showGuide()
    }),
)
function showStatus() {
  $('#health').textContent = copy.states[state]
  $('#health').style.setProperty(
    '--state',
    state === 'operational'
      ? '#00966c'
      : ['unknown', 'unavailable', 'checking'].includes(state)
        ? '#82918b'
        : '#c57612',
  )
}
$('#lang').onclick = () => {
  const english = copy === zh
  copy = english ? en : zh
  document.documentElement.lang = english ? 'en' : 'zh-CN'
  document.title = copy.title
  $('h1').innerHTML = copy.heading
  $('.lead').textContent = copy.lead
  $('.primary').href = english ? 'https://electerm.org/#downloads' : 'https://electerm.org/zh-cn/#downloads'
  $('.primary span').textContent = copy.download
  $('.secondary span').textContent = copy.guide
  $('#lang span').textContent = english ? '中文' : 'EN'
  $('#lang').lang = english ? 'zh-CN' : 'en'
  $('#guide-title').textContent = copy.section
  $('#deploy-nav').textContent = copy.deploy
  $('#source').textContent = copy.source
  $('#dashboard').textContent = copy.status
  showGuide()
  showStatus()
}
let pending = false
async function refresh() {
  if (document.hidden || pending) return
  pending = true
  try {
    const response = await fetch('https://remote-status.electerm.org/api/status', {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(5000),
    })
    const report = await response.json()
    const fresh = Math.abs(Date.now() - Date.parse(report.checkedAt)) <= 60000
    state = response.ok && fresh && Object.hasOwn(copy.states, report.status) ? report.status : 'unavailable'
  } catch {
    state = 'unavailable'
  } finally {
    pending = false
    showStatus()
  }
}
refresh()
document.addEventListener('visibilitychange', refresh)
setInterval(refresh, 30000)
