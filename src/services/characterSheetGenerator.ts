import type { ApiConfig } from '@/types/gallery'
import type { CharacterSheetTemplateMeta } from '@/lib/characterSheetPrompt'
import { getGptInputFidelity } from '@/lib/gptImageCapabilities'
import { PROVIDER_META, smartFetch, srcToPngDataUrl, dataUrlToBlob, extractUniversalImage } from './aiGenerator'

export type CharacterSheetProviderId = 'gpt' | 'gemini' | 'qwen' | 'doubao'

export interface GenerateCharacterSheetParams extends Pick<CharacterSheetTemplateMeta, 'aspectRatio' | 'gptSize'> {
  provider: CharacterSheetProviderId
  prompt: string
  referenceUrls: string[]
  config: ApiConfig
}

/** Use the studio's endpoint and credentials, but let the sheet template determine the landscape canvas. */
export async function generateCharacterSheetImage(params: GenerateCharacterSheetParams) {
  const { provider, prompt, referenceUrls, aspectRatio, gptSize, config } = params
  if (!prompt.trim()) throw new Error('请先填写角色卡提示词')
  if (referenceUrls.length > 4) throw new Error('最多支持添加 4 张参考图')
  const pCfg = config.providers[provider]
  const apiKey = pCfg.apiKey.trim()
  if (!apiKey) throw new Error(`请先在 API 接口配置中填写 ${PROVIDER_META[provider].name} 的 API Key`)
  const model = pCfg.model === 'custom' ? pCfg.customModel.trim() : pCfg.model
  if (!model) throw new Error('请先在 API 接口配置中选择或填写有效的模型名称')

  const baseUrl = (pCfg.baseUrl.trim() || PROVIDER_META[provider].defaultBaseUrl).replace(/\/+$/, '')
  const v1 = baseUrl.endsWith('/v1') ? baseUrl : `${baseUrl}/v1`
  const g = config.gptParams
  const gm = config.geminiParams
  const nativeGemini = provider === 'gemini' && gm.endpointMode === 'native'
  const multipart = provider === 'gpt' && g.endpointMode === 'images_edits'
  const needBase64 = config.imagePassMode === 'base64' || nativeGemini || multipart
  // Gallery and uploaded references are local to the browser, so a remote model cannot fetch their paths.
  const refs = await Promise.all(referenceUrls.map((url) =>
    needBase64 || !/^https:\/\//i.test(url) ? srcToPngDataUrl(url) : url
  ))

  const post = (url: string, payload: Record<string, unknown> | FormData) => {
    const headers = new Headers()
    if (nativeGemini) headers.set('x-goog-api-key', apiKey)
    else headers.set('Authorization', `Bearer ${apiKey}`)
    const body = payload instanceof FormData ? payload : JSON.stringify(payload)
    if (typeof body === 'string') headers.set('Content-Type', 'application/json')
    return smartFetch(url, { method: 'POST', headers, body }, config.useProxy)
  }

  let res: Response
  if (nativeGemini) {
    const root = baseUrl.replace(/\/v1(?:beta)?$/, '')
    const parts = [
      ...refs.map((du) => ({
        inlineData: { mimeType: du.slice(5, du.indexOf(';')), data: du.split(',')[1] },
      })),
      { text: prompt },
    ]
    const imageConfig: Record<string, string> = { aspectRatio }
    if (model.includes('gemini-3')) imageConfig.imageSize = gm.imageSize
    res = await post(`${root}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      contents: [{ role: 'user', parts }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig },
    })
  } else if (provider === 'gemini' || (provider === 'gpt' && g.endpointMode === 'chat')) {
    const text = provider === 'gemini'
      ? `${prompt}\n(Output aspect ratio: ${aspectRatio}, resolution: ${gm.imageSize})`
      : prompt
    const content = [
      { type: 'text', text },
      ...refs.map((url) => ({ type: 'image_url', image_url: { url } })),
    ]
    res = await post(`${v1}/chat/completions`, {
      model, messages: [{ role: 'user', content }], modalities: ['text', 'image'],
    })
  } else if (provider === 'gpt') {
    const legacy = /^gpt-image-1(?:\.5)?(?:$|-)/.test(model.toLowerCase())
    const options: Record<string, string> = { size: legacy ? '1536x1024' : gptSize }
    if (g.quality !== 'auto') options.quality = g.quality
    if (g.background !== 'auto') options.background = g.background
    if (g.moderation !== 'auto') options.moderation = g.moderation
    if (g.outputFormat) options.output_format = g.outputFormat
    const fidelity = getGptInputFidelity(model, g.inputFidelity)
    if (refs.length && fidelity) options.input_fidelity = fidelity

    if (g.endpointMode === 'responses') {
      const content = [
        ...refs.map((url) => ({ type: 'input_image', image_url: url })),
        { type: 'input_text', text: prompt },
      ]
      res = await post(`${v1}/responses`, {
        model, input: [{ role: 'user', content }], tools: [{ type: 'image_generation', ...options }],
      })
    } else if (!refs.length) {
      res = await post(`${v1}/images/generations`, { model, prompt, n: 1, ...options })
    } else if (multipart) {
      const fd = new FormData()
      for (const [key, value] of Object.entries({ model, prompt, ...options })) fd.append(key, value)
      refs.forEach((du, i) => {
        const blob = dataUrlToBlob(du)
        fd.append('image[]', blob, `ref_${i + 1}.${blob.type.split('/')[1]}`)
      })
      res = await post(`${v1}/images/edits`, fd)
    } else {
      res = await post(`${v1}/images/edits`, {
        model, prompt, images: refs.map((url) => ({ image_url: url })), ...options,
      })
    }
  } else if (provider === 'qwen') {
    const qw = config.qwenParams
    const endpoint = baseUrl.includes('/services/aigc/')
      ? baseUrl
      : `${baseUrl.replace(/\/api\/v1$/, '')}/api/v1/services/aigc/multimodal-generation/generation`
    const content = [...refs.map((image) => ({ image })), { text: prompt }]
    res = await post(endpoint, {
      model,
      input: { messages: [{ role: 'user', content }] },
      parameters: {
        size: aspectRatio === '16:9' ? '1664*928' : gptSize.replace('x', '*'),
        n: 1,
        prompt_extend: qw.promptExtend,
        watermark: qw.watermark,
        ...(qw.negativePrompt.trim() ? { negative_prompt: qw.negativePrompt.trim() } : {}),
      },
    })
  } else {
    const db = config.doubaoParams
    const root = /\/(api\/v3|v1)$/.test(baseUrl) ? baseUrl : `${baseUrl}/api/v3`
    const endpoint = baseUrl.endsWith('/images/generations') ? baseUrl : `${root}/images/generations`
    res = await post(endpoint, {
      model,
      prompt,
      ...(refs.length ? { image: refs } : {}),
      size: { '16:9': '2560x1440', '3:2': '2496x1664', '4:3': '2304x1728' }[aspectRatio],
      watermark: db.watermark,
      response_format: db.responseFormat,
      sequential_image_generation: 'disabled',
    })
  }

  const json = await res.json().catch(() => null)
  if (!res.ok) {
    const message = json?.error?.message || json?.message || json?.code || `请求失败 (HTTP ${res.status})`
    throw new Error(`[${PROVIDER_META[provider].shortName}] ${message}`)
  }

  let imageUrl = extractUniversalImage(json)
  if (!imageUrl || !/^(https?:\/\/|data:image\/|\/(?!\/))/i.test(imageUrl)) {
    const reason = json?.choices?.[0]?.message?.content || json?.output?.choices?.[0]?.message?.content?.[0]?.text
    throw new Error(`接口已响应但未解析到图片输出：${String(reason || json?.message || '无图片').slice(0, 260)}`)
  }
  if (provider === 'gpt' && (json?.data?.[0]?.b64_json || json?.output?.[0]?.result)) {
    imageUrl = imageUrl.replace(/^data:image\/png;/, `data:image/${g.outputFormat};`)
  }
  return { imageUrl, modelUsed: model, providerUsed: provider }
}
