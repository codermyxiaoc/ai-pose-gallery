import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  FlameIcon,
  HelpCircleIcon,
  IdCardIcon,
  PencilRulerIcon,
  LayersIcon,
  PanelsTopLeftIcon,
  PersonStandingIcon,
  PlusIcon,
  ShirtIcon,
  SparklesIcon,
  UserRoundIcon,
} from 'lucide-react'
import { charactersQuery, costumesQuery, portraitsQuery, posesQuery } from '@/api/gallery'
import { otherMaterialsQuery } from '@/api/otherMaterials'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { Skeleton } from '@/components/ui/skeleton'
import { useStudio } from '@/store/studioStore'
import { referenceImageUrl } from '@/lib/recipeImages'
import { characterName, costumeName, formatNumber, portraitStyle, portraitTitle, t } from '@/i18n'

export const Route = createFileRoute('/')({
  staticData: { title: '图库总览' },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(posesQuery),
      context.queryClient.ensureQueryData(costumesQuery),
      context.queryClient.ensureQueryData(portraitsQuery),
      context.queryClient.ensureQueryData(otherMaterialsQuery),
      context.queryClient.ensureQueryData(charactersQuery),
    ]),
  pendingComponent: () => <Skeleton className="h-[520px] rounded-2xl" />,
  component: DashboardPage,
})

function DashboardPage() {
  const { data: posesData } = useSuspenseQuery(posesQuery)
  const { data: costumes } = useSuspenseQuery(costumesQuery)
  const { data: portraits } = useSuspenseQuery(portraitsQuery)
  const { data: otherMaterials } = useSuspenseQuery(otherMaterialsQuery)
  const { data: characters } = useSuspenseQuery(charactersQuery)
  const featuredCards = [
    ...characters.filter((item) => item.画风 === '写实').slice(0, 2),
    ...characters.filter((item) => item.画风 === '二次元').slice(0, 1),
  ]
  const { recipe, togglePortrait } = useStudio()

  const topPortraits = portraits.filter((p) => p.热门).slice(0, 10)
  const animeCostumes = costumes.filter((item) => item.一级分类 === '二次元').length
  const totalImages = posesData.items.length + costumes.length + portraits.length + otherMaterials.length + characters.length

  return (
    <>
      <PageHeader
        title={t('AI 角色参考库')}
        actions={
          <Link
            to="/studio"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs transition hover:opacity-90"
          >
            <SparklesIcon className="size-3.5" />
            <span>{t('AI 角色合成台')}</span>
            <ArrowRightIcon className="size-3.5" />
          </Link>
        }
      />

      {/* 核心数据指标卡片 */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title={t('总参考图')}
          value={formatNumber(totalImages)}
          icon={<LayersIcon />}
        />
        <StatCard
          title={t('动作姿势 (Pose)')}
          value={t('{n} 组', { n: posesData.groups.length })}
          icon={<PersonStandingIcon />}
          desc={t('{n} 张 · 白模/深度', { n: posesData.items.length })}
        />
        <StatCard
          title={t('服装穿搭 (Costume)')}
          value={t('{n} 套', { n: formatNumber(costumes.length) })}
          icon={<ShirtIcon />}
          desc={t('现实 {real} · 二次元 {anime}', {
            real: formatNumber(costumes.length - animeCostumes),
            anime: formatNumber(animeCostumes),
          })}
        />
        <StatCard
          title={t('人像颜值 (Portrait)')}
          value={t('{n} 张', { n: formatNumber(portraits.length) })}
          icon={<UserRoundIcon />}
          desc={t('CC0 协议 · 51 款发型')}
        />
      </div>

      <section aria-labelledby="character-feature" className="flex flex-col gap-4 rounded-[18px] border border-border/80 bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="shrink-0 space-y-3 sm:max-w-[42%]">
          <h2 id="character-feature" className="flex flex-wrap items-center gap-2 text-base font-bold tracking-tight sm:text-lg">
            <IdCardIcon className="size-5" />{t('原创角色卡')}
            <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">{formatNumber(characters.length)}</span>
          </h2>
          <p className="text-sm text-muted-foreground">{t('从一张角色卡开始，保留人物设定，自由切换姿势和场景。')}</p>
          <div className="flex flex-wrap gap-2">
            <Link to="/characters" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition hover:opacity-90">
              {t('浏览角色卡库')}<ArrowRightIcon className="size-3.5" />
            </Link>
            <Link to="/character-studio" className="inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition hover:bg-muted">
              <PencilRulerIcon className="size-3.5" />{t('制作角色卡')}
            </Link>
          </div>
        </div>
        <Link to="/characters" aria-label={t('原创角色卡')} className="group grid min-w-0 grid-cols-2 gap-2 sm:max-w-[55%] lg:grid-cols-3 lg:gap-3">
          {featuredCards.map((item) => (
            <div key={item.id} className="overflow-hidden rounded-xl border border-border/60 bg-white transition group-hover:border-foreground/25 [&:nth-child(2)]:hidden lg:[&:nth-child(2)]:block">
              <img src={referenceImageUrl(item.缩略图)} alt={characterName(item)} className="aspect-3/2 w-full object-contain transition duration-300 group-hover:scale-[1.03]" />
            </div>
          ))}
        </Link>
      </section>

      {/* 参考图库入口 */}
      <section aria-labelledby="character-galleries" className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 id="character-galleries" className="text-base font-bold tracking-tight sm:text-lg">
            {t('角色参考图库')}
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Link
            to="/poses"
            className="group flex flex-col justify-between rounded-[18px] border border-border/80 bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-[0_10px_28px_rgba(0,0,0,0.06)] dark:hover:shadow-[0_10px_28px_rgba(0,0,0,0.35)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-[#849dbb]" />
                <PersonStandingIcon className="size-4 text-muted-foreground transition-colors group-hover:text-foreground" />
                <h3 className="text-[15px] font-semibold tracking-tight">{t('动作姿势库')}</h3>
              </div>
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                {formatNumber(posesData.items.length)}
              </span>
            </div>
            <div className="mt-3.5 grid grid-cols-4 gap-1.5">
              {posesData.groups.slice(0, 4).map((g) => (
                <div key={g.key} className="overflow-hidden rounded-xl bg-media-pose">
                  <img
                    src={`/${g.order[0].缩略图}`}
                    alt={g.name}
                    loading="lazy"
                    className="aspect-3/4 w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
              ))}
            </div>
          </Link>

          <Link
            to="/costumes"
            className="group flex flex-col justify-between rounded-[18px] border border-border/80 bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-[0_10px_28px_rgba(0,0,0,0.06)] dark:hover:shadow-[0_10px_28px_rgba(0,0,0,0.35)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-[#be929a]" />
                <ShirtIcon className="size-4 text-muted-foreground transition-colors group-hover:text-foreground" />
                <h3 className="text-[15px] font-semibold tracking-tight">{t('服装穿搭库')}</h3>
              </div>
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                {formatNumber(costumes.length)}
              </span>
            </div>
            <div className="mt-3.5 grid grid-cols-4 gap-1.5">
              {costumes.slice(0, 4).map((c) => (
                <div key={c.id} className="overflow-hidden rounded-xl bg-media">
                  <img
                    src={referenceImageUrl(c.缩略图)}
                    alt={costumeName(c)}
                    loading="lazy"
                    className="aspect-3/4 w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
              ))}
            </div>
          </Link>

          <Link
            to="/portraits"
            className="group flex flex-col justify-between rounded-[18px] border border-border/80 bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-[0_10px_28px_rgba(0,0,0,0.06)] dark:hover:shadow-[0_10px_28px_rgba(0,0,0,0.35)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-[#c49a82]" />
                <UserRoundIcon className="size-4 text-muted-foreground transition-colors group-hover:text-foreground" />
                <h3 className="text-[15px] font-semibold tracking-tight">{t('人像颜值库')}</h3>
              </div>
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                {formatNumber(portraits.length)}
              </span>
            </div>
            <div className="mt-3.5 grid grid-cols-4 gap-1.5">
              {portraits.slice(0, 4).map((p) => (
                <div key={p.id} className="overflow-hidden rounded-xl bg-media">
                  <img
                    src={`/${p.缩略图}`}
                    alt={portraitTitle(p)}
                    loading="lazy"
                    className="aspect-3/4 w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
              ))}
            </div>
          </Link>

          <Link
            to="/backgrounds"
            className="group flex flex-col justify-between rounded-[18px] border border-border/80 bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-[0_10px_28px_rgba(0,0,0,0.06)] dark:hover:shadow-[0_10px_28px_rgba(0,0,0,0.35)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-[#88a48a]" />
                <PanelsTopLeftIcon className="size-4 text-muted-foreground transition-colors group-hover:text-foreground" />
                <h3 className="text-[15px] font-semibold tracking-tight">{t('其他素材图库')}</h3>
              </div>
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                {formatNumber(otherMaterials.length)}
              </span>
            </div>
            <div className="mt-3.5 grid grid-cols-4 gap-1.5">
              {['expr', 'hair', 'scene', 'prop']
                .flatMap((type) => otherMaterials.find((item) => item.type === type) ?? [])
                .map((item) => (
                  <div
                    key={item.id}
                    className={`overflow-hidden rounded-xl ${item.type === 'expr' || item.type === 'hair' ? 'bg-media-pose' : 'bg-media'}`}
                  >
                    <img
                      src={item.thumbnail}
                      alt={t(item.name)}
                      loading="lazy"
                      className="aspect-3/4 w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                ))}
            </div>
          </Link>
        </div>
      </section>

      {/* 热门人像 Top10 速选区（无外框画廊卡片风格） */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold tracking-tight sm:text-lg">
            <FlameIcon className="size-4.5 text-brand" />
            {t('热门人像 Top 10')}
          </h2>
          <Link
            to="/portraits"
            className="inline-flex items-center gap-1 rounded-full bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-hover"
          >
            <span>{t('全部')}</span>
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 sm:grid-cols-5 lg:grid-cols-10">
          {topPortraits.map((item, idx) => {
            const picked = recipe.mode !== 'character' && recipe.portrait?.id === item.id
            return (
              <div
                key={item.id}
                onClick={() => togglePortrait(item)}
                className="group cursor-pointer"
              >
                <div
                  className={`relative aspect-4/5 overflow-hidden rounded-2xl bg-media transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[0_10px_28px_rgba(0,0,0,0.12)] ${
                    picked ? 'ring-2 ring-brand ring-offset-2 ring-offset-background' : ''
                  }`}
                >
                  <img
                    src={`/${item.缩略图}`}
                    alt={portraitTitle(item)}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span className="absolute top-2 left-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                    #{idx + 1}
                  </span>
                  <span
                    className={`absolute right-2 bottom-2 flex size-7 items-center justify-center rounded-full text-white shadow-md transition ${
                      picked
                        ? 'bg-emerald-600'
                        : 'bg-black/65 backdrop-blur-xs group-hover:bg-brand'
                    }`}
                  >
                    {picked ? <CheckIcon className="size-3.5" /> : <PlusIcon className="size-3.5" />}
                  </span>
                </div>
                <div className="px-1 pt-2">
                  <div className="truncate text-xs font-semibold">{portraitStyle(item)}</div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 核心能力与常见问题（高可读性 GEO 问答模块） */}
      <section aria-labelledby="home-faq" className="rounded-[20px] border border-border/80 bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="home-faq" className="flex items-center gap-2 text-base font-bold tracking-tight sm:text-lg">
              <HelpCircleIcon className="size-4.5 text-brand" />
              {t('关于本图库与常见问题')}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {t(
                'Role 收录 {total} 项本地高清参考素材，支持设置角色图的脸和发型，上传角色图或输入描述，一键生成人物三视图、表情表、姿势表和完整角色设定。',
                { total: formatNumber(totalImages) }
              )}
            </p>
          </div>
          <Link
            to="/guide"
            className="inline-flex h-8 shrink-0 items-center gap-1 self-start rounded-full bg-surface px-3.5 text-xs font-medium text-foreground transition hover:bg-surface-hover sm:self-center"
          >
            <span>{t('查看完整使用说明')}</span>
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid gap-2.5 md:grid-cols-2">
          {[
            {
              q: '如何设置角色图的脸和发型，生成人物三视图、表情表与姿势表？',
              a: '在 Role 中可先从 1,499 张 CC0 人像与 51 款发型里锁定角色五官与发型，或在 AI 角色三视图生成器中上传角色图、输入描述并搭配服装、5 视角姿势与 95 组表情参考，一键切换「角色三视图」等风格即可生成人物三视图、表情表、姿势表和完整角色设定。',
            },
            {
              q: '不会写 AI 生图提示词可以直接用吗？',
              a: '可以。三栏 AI 角色合成台自带默认生图提示词引擎，选好人像、服装、姿势或场景素材后会自动生成完整提示词，切换 12 种视觉风格、画幅与镜头时实时同步，并支持一键复制。',
            },
            {
              q: '支持哪些 AI 生图接口？API Key 安全吗？',
              a: '兼容 Google Gemini (Nano Banana)、OpenAI GPT Image、阿里云百炼 Qwen、火山方舟 Doubao、PixAI 与本地 ComfyUI 共六大协议。API Key 仅保存在当前浏览器本地，不上传服务端数据库。',
            },
            {
              q: '人像与服装参考素材可以商用吗？',
              a: '人像颜值库的 1,499 张人像（51 款日系发型）基于 CC0 1.0 公共领域协议发布，可合法用于商业与个人创作。服装穿搭库明确标注各来源许可条款，使用时请遵循对应原作者说明。',
            },
          ].map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl border border-border/70 bg-surface/40 px-4 py-3 transition-colors open:bg-surface/75"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13.5px] font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                <span>{t(item.q)}</span>
                <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {t(item.a)}
              </p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
