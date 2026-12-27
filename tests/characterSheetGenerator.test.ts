import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { DEFAULT_API_CONFIG } from '../src/store/studioConfig'
import { type CharacterSheetProviderId, generateCharacterSheetImage } from '../src/services/characterSheetGenerator'
import { getTemplateMeta, type CharacterSheetTemplateId } from '../src/lib/characterSheetPrompt'

const local = 'data:image/webp;base64,QQ=='
const remote = 'https://example.org/character.png'
const prompt = 'Create a landscape sheet'
const png = 'data:image/png;base64,QQ=='

function params(provider: CharacterSheetProviderId, referenceUrls: string[] = [], template: CharacterSheetTemplateId = 'outfit') {
  const config = structuredClone(DEFAULT_API_CONFIG)
  config.providers[provider].apiKey = 'test-key'
  config.providers[provider].baseUrl = 'https://example.org/'
  const { aspectRatio, gptSize } = getTemplateMeta(template)
  return { provider, config, referenceUrls, prompt, aspectRatio, gptSize }
}

function intercept(t: TestContext, response: unknown = { data: [{ b64_json: 'QQ==' }] }, status = 200) {
  return t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(init.method, 'POST')
    assert.match(url, /^(https:\/\/example\.org\/|\/api\/proxy$)/)
    return Response.json(response, { status })
  })
}

test('GPT uses a landscape generation with no references and ordered edits for one through four references', async (t) => {
  const fetch = intercept(t)
  for (let count = 0; count <= 4; count++) {
    const refs = [remote, local, png, remote].slice(0, count)
    const request = params('gpt', refs, 'lineup')
    const result = await generateCharacterSheetImage(request)
    const [url, init] = fetch.mock.calls[count].arguments
    assert.equal(url, 'https://example.org/v1/images/' + (count ? 'edits' : 'generations'))
    assert.equal(new Headers(init.headers).get('authorization'), 'Bearer test-key')
    const body = JSON.parse(String(init.body))
    assert.equal(body.prompt, prompt)
    assert.equal(body.size, '1536x864')
    assert.deepEqual(body.images, count ? refs.map((image_url) => ({ image_url })) : undefined)
    assert.equal(result.imageUrl, png)
  }
})

test('GPT multipart respects file type, model limits and output format', async (t) => {
  const fetch = intercept(t)
  const request = params('gpt', [local, png], 'classic')
  request.config.gptParams.endpointMode = 'images_edits'
  request.config.gptParams.outputFormat = 'webp'
  request.config.providers.gpt.model = 'gpt-image-1.5'
  const result = await generateCharacterSheetImage(request)
  const [, init] = fetch.mock.calls[0].arguments
  const fd = init.body as FormData
  assert.equal(fd.get('size'), '1536x1024')
  assert.equal(fd.get('input_fidelity'), 'high')
  assert.deepEqual(fd.getAll('image[]').map((f) => (f as File).type), ['image/webp', 'image/png'])
  assert.equal(result.imageUrl, local)
})

test('GPT Responses and compatible chat routes support text and image input', async (t) => {
  const fetch = intercept(t, { output: [{ type: 'image_generation_call', result: 'QQ==' }] })
  const request = params('gpt', [], 'classic')
  request.config.gptParams.endpointMode = 'responses'
  assert.equal((await generateCharacterSheetImage(request)).imageUrl, png)
  const [url, init] = fetch.mock.calls[0].arguments
  assert.match(url, /\/v1\/responses$/)
  assert.equal(JSON.parse(String(init.body)).tools[0].size, '1536x1152')
  request.config.gptParams.endpointMode = 'chat'
  request.referenceUrls = [remote]
  await generateCharacterSheetImage(request)
  const [chatUrl, chat] = fetch.mock.calls[1].arguments
  assert.match(chatUrl, /\/v1\/chat\/completions$/)
  assert.equal(JSON.parse(String(chat.body)).messages[0].content[1].image_url.url, remote)
})

test('Gemini native submits the original MIME type and target aspect with the key only in a header', async (t) => {
  const inlineData = { mimeType: 'image/webp', data: 'QQ==' }
  const fetch = intercept(t, { candidates: [{ content: { parts: [{ inlineData }] } }] })
  const request = params('gemini', [local], 'lineup')
  const result = await generateCharacterSheetImage(request)
  const [url, init] = fetch.mock.calls[0].arguments
  assert.match(url, /:generateContent$/)
  assert.equal(new Headers(init.headers).get('x-goog-api-key'), 'test-key')
  const body = JSON.parse(String(init.body))
  assert.deepEqual(body.contents[0].parts, [{ inlineData }, { text: prompt }])
  assert.equal(body.generationConfig.imageConfig.aspectRatio, '16:9')
  assert.equal(result.imageUrl, local)
})

test('Qwen and Doubao retain settings, proxy routing, and expected image references', async (t) => {
  const fetch = intercept(t, { output: { choices: [{ message: { content: [{ image: remote }] } }] } })
  const qwen = params('qwen', [local], 'classic')
  qwen.config.useProxy = true
  qwen.config.qwenParams.negativePrompt = 'watermark'
  assert.equal((await generateCharacterSheetImage(qwen)).imageUrl, remote)
  const [url, init] = fetch.mock.calls[0].arguments
  assert.equal(url, '/api/proxy')
  assert.match(new Headers(init.headers).get('x-target-url')!, /\/multimodal-generation\/generation$/)
  const body = JSON.parse(String(init.body))
  assert.deepEqual(body.input.messages[0].content, [{ image: local }, { text: prompt }])
  assert.equal(body.parameters.negative_prompt, 'watermark')
  assert.equal(body.parameters.size, '1536*1152')
  await generateCharacterSheetImage(params('doubao', [], 'lineup'))
  const [dbUrl, db] = fetch.mock.calls[1].arguments
  assert.match(dbUrl, /\/api\/v3\/images\/generations$/)
  const dbBody = JSON.parse(String(db.body))
  assert.equal(dbBody.size, '2560x1440')
  assert.equal(dbBody.image, undefined)
})

test('rejects invalid inputs without charging and surfaces provider errors', async (t) => {
  const fetch = intercept(t, { error: { message: 'invalid endpoint' } }, 400)
  const request = params('gpt')
  await assert.rejects(generateCharacterSheetImage({ ...request, prompt: ' ' }), /提示词/)
  await assert.rejects(generateCharacterSheetImage({ ...request, referenceUrls: Array(5).fill(local) }), /4 张/)
  await assert.rejects(generateCharacterSheetImage({ ...request, config: DEFAULT_API_CONFIG }), /API Key/)
  assert.equal(fetch.mock.callCount(), 0)
  await assert.rejects(generateCharacterSheetImage(request), /invalid endpoint/)
  assert.equal(fetch.mock.callCount(), 1)
})
