<script setup lang="ts">
import type { Comment } from '#shared/api/community'
import { COMMENT_BODY_MAX } from '#shared/api/community'

interface CommentPage {
  items: Comment[]
  page: number
  pageSize: number
  total: number
}

/**
 * Comments on a card or deck: a paged list (oldest first) with safe Markdown, a form for
 * signed-in users, editing for authors, and deletion for authors, deck owners and moderators.
 */
const props = withDefaults(
  defineProps<{
    kind: 'card' | 'deck'
    targetKey: string
    /** The signed-in user owns the deck (may delete any comment on it). */
    ownerCanModerate?: boolean
    title?: string
  }>(),
  { ownerCanModerate: false, title: undefined },
)

const PAGE_SIZE = 20
const { user, loggedIn } = useUser()
const toast = useToast()
const page = ref(1)
const base = computed(
  () =>
    `/api/v1/${props.kind === 'card' ? 'cards' : 'decks'}/${encodeURIComponent(props.targetKey)}/comments`,
)

const { data, status, error, refresh } = useFetch<CommentPage>(base, {
  key: `comments-${props.kind}-${props.targetKey}`,
  query: computed(() => ({ page: page.value, pageSize: PAGE_SIZE })),
  server: false,
})
const total = computed(() => data.value?.total ?? 0)
const heading = computed(
  () => props.title ?? (props.kind === 'card' ? 'Reviews and comments' : 'Comments'),
)

const isModerator = computed(() => user.value?.role === 'moderator' || user.value?.role === 'admin')
function isAuthor(c: Comment) {
  return !!user.value && c.author?.username.toLowerCase() === user.value.username.toLowerCase()
}
function canDelete(c: Comment) {
  return !c.deleted && (isAuthor(c) || props.ownerCanModerate || isModerator.value)
}

const timeFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
const when = (iso: string) => timeFormat.format(new Date(iso))

function commentError(e: unknown): string {
  const problem = toProblem(e)
  if (problem.status === 429) {
    return problem.retryAfter !== null
      ? `You are commenting too quickly. Please wait ${formatWait(problem.retryAfter)} and try again.`
      : 'You are commenting too quickly. Please wait a little and try again.'
  }
  if (problem.status === 401) return 'Your session has ended. Sign in again to comment.'
  return problem.errors[0]?.message ?? problem.detail
}

// --- new comment ----------------------------------------------------------------------------
const body = ref('')
const posting = ref(false)
const postError = ref<string | null>(null)
const preview = ref(false)

async function post() {
  postError.value = null
  if (!body.value.trim()) {
    postError.value = 'Write something first.'
    return
  }
  posting.value = true
  try {
    await $fetch<Comment>(base.value, { method: 'POST', body: { body: body.value } })
    body.value = ''
    preview.value = false
    // Jump to the last page, where the new comment is.
    const last = Math.max(1, Math.ceil((total.value + 1) / PAGE_SIZE))
    if (page.value !== last) page.value = last
    else await refresh()
  } catch (e) {
    postError.value = commentError(e)
  } finally {
    posting.value = false
  }
}

// --- editing --------------------------------------------------------------------------------
const editing = ref<string | null>(null)
const editBody = ref('')
const editError = ref<string | null>(null)
const saving = ref(false)
function startEdit(c: Comment) {
  editing.value = c.id
  editBody.value = c.body ?? ''
  editError.value = null
}
async function saveEdit(c: Comment) {
  saving.value = true
  editError.value = null
  try {
    await $fetch(`/api/v1/comments/${c.id}`, { method: 'PATCH', body: { body: editBody.value } })
    editing.value = null
    await refresh()
  } catch (e) {
    editError.value = commentError(e)
  } finally {
    saving.value = false
  }
}

// --- deleting -------------------------------------------------------------------------------
const confirming = ref<Comment | null>(null)
const deleting = ref(false)
const confirmOpen = computed({
  get: () => confirming.value !== null,
  set: (open: boolean) => {
    if (!open) confirming.value = null
  },
})
async function confirmDelete() {
  if (!confirming.value) return
  deleting.value = true
  try {
    await $fetch(`/api/v1/comments/${confirming.value.id}`, { method: 'DELETE' })
    confirming.value = null
    await refresh()
  } catch (e) {
    toast.add({
      title: 'The comment could not be deleted',
      description: commentError(e),
      color: 'error',
    })
  } finally {
    deleting.value = false
  }
}

const route = useRoute()
const signInTo = computed(() => ({ path: '/sign-in', query: { redirect: route.fullPath } }))
</script>

<template>
  <section
    :aria-labelledby="`comments-${props.kind}`"
    class="space-y-4"
    data-testid="comment-thread"
  >
    <div class="flex items-baseline justify-between gap-3">
      <h2 :id="`comments-${props.kind}`" class="stencil text-xl">{{ heading }}</h2>
      <p class="font-mono text-sm text-muted">{{ total }}</p>
    </div>

    <div v-if="error" class="text-sm text-muted">
      Comments could not be loaded.
      <UButton
        size="xs"
        color="neutral"
        variant="link"
        label="Try again"
        @click="() => refresh()"
      />
    </div>
    <div v-else-if="!data && status === 'pending'" class="space-y-3">
      <USkeleton v-for="n in 2" :key="n" class="h-16 w-full" />
    </div>
    <p v-else-if="total === 0" class="text-sm text-muted">
      No comments yet.
      <template v-if="loggedIn">Be the first to share your thoughts.</template>
    </p>

    <ol v-else class="space-y-3" data-testid="comment-list">
      <li
        v-for="c in data?.items ?? []"
        :key="c.id"
        class="comment plate px-4 py-3"
        :class="c.deleted ? 'is-deleted' : ''"
        :data-id="c.id"
      >
        <template v-if="c.deleted">
          <p
            class="flex items-center gap-2 text-sm text-dimmed italic"
            data-testid="comment-deleted"
          >
            <UIcon name="i-fas-ban" class="size-3.5" aria-hidden="true" />
            This comment was deleted.
          </p>
        </template>
        <template v-else>
          <header class="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <UAvatar
              :src="c.author?.avatar ?? undefined"
              :alt="c.author?.displayName || c.author?.username"
              size="xs"
            />
            <NuxtLink
              v-if="c.author"
              :to="`/users/${encodeURIComponent(c.author.username)}`"
              class="font-semibold text-highlighted hover:text-primary"
              >{{ c.author.displayName || c.author.username }}</NuxtLink
            >
            <time :datetime="c.createdAt" class="text-muted">{{ when(c.createdAt) }}</time>
            <span
              v-if="c.editedAt"
              class="text-xs text-dimmed"
              :title="`Edited ${when(c.editedAt)}`"
              >(edited)</span
            >
            <span class="ms-auto flex gap-1">
              <UButton
                v-if="isAuthor(c) && editing !== c.id"
                size="xs"
                color="neutral"
                variant="ghost"
                icon="i-fas-pencil"
                label="Edit"
                @click="startEdit(c)"
              />
              <UButton
                v-if="canDelete(c)"
                size="xs"
                color="neutral"
                variant="ghost"
                icon="i-fas-trash"
                label="Delete"
                @click="confirming = c"
              />
            </span>
          </header>
          <form v-if="editing === c.id" class="space-y-2" @submit.prevent="saveEdit(c)">
            <UTextarea
              v-model="editBody"
              :rows="4"
              autoresize
              :maxlength="COMMENT_BODY_MAX"
              class="w-full"
              aria-label="Edit comment"
            />
            <p v-if="editError" class="text-sm text-error" role="alert">{{ editError }}</p>
            <div class="flex justify-end gap-2">
              <UButton
                size="sm"
                color="neutral"
                variant="outline"
                label="Cancel"
                @click="editing = null"
              />
              <UButton size="sm" type="submit" label="Save" :loading="saving" />
            </div>
          </form>
          <CommentsSafeMarkdown v-else :text="c.body ?? ''" class="text-sm text-toned" />
        </template>
      </li>
    </ol>

    <div v-if="total > PAGE_SIZE" class="flex justify-center">
      <UPagination v-model:page="page" :items-per-page="PAGE_SIZE" :total="total" size="sm" />
    </div>

    <form v-if="loggedIn" class="space-y-2" data-testid="comment-form" @submit.prevent="post">
      <div class="flex items-center justify-between">
        <label :for="`new-comment-${props.kind}`" class="text-sm font-semibold text-highlighted">
          {{ props.kind === 'card' ? 'Add a review or comment' : 'Add a comment' }}
        </label>
        <UButton
          size="xs"
          color="neutral"
          variant="ghost"
          :label="preview ? 'Write' : 'Preview'"
          @click="preview = !preview"
        />
      </div>
      <UTextarea
        v-if="!preview"
        :id="`new-comment-${props.kind}`"
        v-model="body"
        :rows="3"
        autoresize
        :maxrows="12"
        :maxlength="COMMENT_BODY_MAX"
        class="w-full"
        placeholder="Markdown works: **bold**, *italic*, lists and [[Card Name]] links."
      />
      <div v-else class="min-h-20 rounded-(--ui-radius) bg-muted/50 p-3 text-sm">
        <CommentsSafeMarkdown v-if="body.trim()" :text="body" />
        <p v-else class="text-dimmed">Nothing to preview.</p>
      </div>
      <p v-if="postError" class="text-sm text-error" role="alert" data-testid="comment-error">
        {{ postError }}
      </p>
      <div class="flex items-center justify-between gap-3">
        <p class="text-xs text-dimmed">{{ body.length }}/{{ COMMENT_BODY_MAX }}</p>
        <UButton type="submit" icon="i-fas-paper-plane" label="Post" :loading="posting" />
      </div>
    </form>
    <p v-else class="text-sm text-muted">
      <NuxtLink :to="signInTo" class="text-primary underline underline-offset-2">Sign in</NuxtLink>
      to join the discussion.
    </p>

    <UModal
      v-model:open="confirmOpen"
      title="Delete this comment?"
      description="Its text will be removed for good; a placeholder keeps its place in the thread."
    >
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Keep it" @click="confirming = null" />
          <UButton
            color="error"
            icon="i-fas-trash"
            label="Delete"
            :loading="deleting"
            @click="confirmDelete"
          />
        </div>
      </template>
    </UModal>
  </section>
</template>

<style scoped>
.comment.is-deleted {
  background: transparent;
  box-shadow: none;
  border-style: dashed;
}
</style>
