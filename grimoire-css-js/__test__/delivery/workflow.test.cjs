'use strict'
const fs = require('node:fs'),
  path = require('node:path')
const test = require('node:test'),
  assert = require('node:assert/strict')
const yaml = require('js-yaml')
const root = path.resolve(__dirname, '../..')
const load = (name) => yaml.load(fs.readFileSync(path.join(root, '../.github/workflows', name), 'utf8'))
const workflow = load('grimoire_css_js_ci.yml')
function verify(w) {
  assert('pull_request' in w.on && 'workflow_call' in w.on)
  assert.equal(w.env.RUSTUP_TOOLCHAIN, '1.100.1')
  assert.equal(w.jobs.verify.strategy.matrix.include.length, 5)
  const steps = w.jobs.verify.steps
  assert(
    steps.some(
      (s) =>
        s.with?.repository === 'persevie/grimoire-css' &&
        s.with.ref === '${{ steps.engine.outputs.tag }}' &&
        s.with.path === 'grimoire-css',
    ),
  )
  for (const s of steps) if (s.uses?.startsWith('actions/setup-node@')) assert.equal(s.with['node-version'], '24.22.2')
  const commands = steps.map((s) => s.run || '').join('\n')
  for (const command of [
    'npm ci',
    'npm run lint',
    '--check',
    '--controls',
    'npm run test:engine',
    'npm test',
    'npm run assemble',
    'npm run test:package',
    'memory-churn.cjs',
  ])
    assert(commands.includes(command), command)
  assert.equal(w.jobs.publish.needs, 'verify')
  assert.equal(
    w.jobs.publish.if,
    "github.event_name == 'workflow_dispatch' && inputs.publish && github.ref == 'refs/heads/main'",
  )
  assert(w.jobs.publish.steps.some((s) => s.run?.includes('assemble.cjs artifacts --all')))
  assert.equal(w.permissions.contents, 'read')
  assert.equal(w.jobs.verify.permissions?.contents ?? w.permissions.contents, 'read')
  assert.equal(w.jobs.publish.permissions.contents, 'write')
  const publishing = w.jobs.publish.steps
  const assembled = publishing.findIndex((s) => s.run?.includes('assemble.cjs artifacts --all'))
  const packed = publishing.findIndex((s) => s.name === 'Pack GitHub Release assets')
  const published = publishing.findIndex((s) => s.name === 'Publish native packages then SDK')
  const released = publishing.findIndex((s) => s.name === 'Create SDK GitHub Release')
  assert(assembled < packed && packed < published && published < released)
  assert.equal(released, publishing.length - 1)
  for (const step of publishing) {
    assert(!step['continue-on-error'])
    assert.equal(step.if, undefined)
  }
  for (const platform of ['darwin-arm64', 'darwin-x64', 'linux-arm64-gnu', 'linux-x64-gnu', 'win32-x64-msvc'])
    assert(publishing[packed].run.includes(platform))
  assert(!commands.includes('npm install'))
  assert(
    publishing[packed].run.includes('(cd dist && npm pack --ignore-scripts --pack-destination ../release-packages)'),
  )
  assert(publishing[published].run.includes('(cd dist && npm publish --access public --provenance)'))
  assert(!/^\s*npm (pack|publish)/m.test(publishing[packed].run + publishing[published].run))
  assert(publishing[packed].run.includes('--pack-destination ../../release-packages'))
  const release = publishing[released]
  assert.equal(release.env.GH_TOKEN, '${{ github.token }}')
  assert(release.run.includes('gh release create "v$VERSION" release-packages/*.tgz'))
  assert(release.run.includes('--repo "$GITHUB_REPOSITORY" --target "$GITHUB_SHA"'))
  assert(release.run.includes("require('./package.json').version"))
}
test('workflow validates source, complete normal packages and explicit publication', () => {
  verify(workflow)
})
for (const [name, change] of [
  [
    'Node22',
    (w) => {
      w.jobs.verify.steps.find((s) => s.with?.['node-version']).with['node-version'] = '22'
    },
  ],
  [
    'floating engine',
    (w) => {
      w.jobs.verify.steps.find((s) => s.with?.repository).with.ref = 'main'
    },
  ],
  [
    'unlocked install',
    (w) => {
      const s = w.jobs.verify.steps.find((s) => s.run === 'npm ci')
      s.run = 'npm install'
    },
  ],
  [
    'no controls',
    (w) => {
      w.jobs.verify.steps = w.jobs.verify.steps.filter((s) => !s.run?.includes('--controls'))
    },
  ],
  [
    'bypassed verification',
    (w) => {
      w.jobs.publish.needs = []
    },
  ],
  [
    'automatic publish',
    (w) => {
      w.jobs.publish.if = "github.ref == 'refs/heads/main'"
    },
  ],
])
  test('reject CI regression: ' + name, () => {
    const changed = structuredClone(workflow)
    change(changed)
    assert.throws(() => verify(changed))
  })

for (const [name, change] of [
  [
    'release before npm',
    (w) => {
      const s = w.jobs.publish.steps
      const release = s.pop()
      s.splice(
        s.findIndex((x) => x.name === 'Publish native packages then SDK'),
        0,
        release,
      )
    },
  ],
  [
    'ignored npm failure',
    (w) => {
      w.jobs.publish.steps.find((s) => s.name === 'Publish native packages then SDK')['continue-on-error'] = true
    },
  ],
  [
    'moving tag target',
    (w) => {
      const s = w.jobs.publish.steps.at(-1)
      s.run = s.run.replace('--target "$GITHUB_SHA"', '--target main')
    },
  ],
  [
    'root package published from the source manifest',
    (w) => {
      const s = w.jobs.publish.steps.find((s) => s.name === 'Publish native packages then SDK')
      s.run = s.run.replace(
        '(cd dist && npm publish --access public --provenance)',
        'npm publish --access public --provenance',
      )
    },
  ],
  [
    'root package packed from the source manifest',
    (w) => {
      const s = w.jobs.publish.steps.find((s) => s.name === 'Pack GitHub Release assets')
      s.run = s.run.replace(
        '(cd dist && npm pack --ignore-scripts --pack-destination ../release-packages)',
        'npm pack --ignore-scripts --pack-destination release-packages',
      )
    },
  ],
  [
    'missing native assets',
    (w) => {
      const s = w.jobs.publish.steps.find((s) => s.name === 'Pack GitHub Release assets')
      s.run = s.run.replace('win32-x64-msvc', '')
    },
  ],
  [
    'missing release assets',
    (w) => {
      const s = w.jobs.publish.steps.at(-1)
      s.run = s.run.replace('release-packages/*.tgz', '')
    },
  ],
  [
    'global write permission',
    (w) => {
      w.permissions.contents = 'write'
    },
  ],
  [
    'missing release permission',
    (w) => {
      w.jobs.publish.permissions.contents = 'read'
    },
  ],
])
  test('reject GitHub Release regression: ' + name, () => {
    const changed = structuredClone(workflow)
    change(changed)
    assert.throws(() => verify(changed))
  })
