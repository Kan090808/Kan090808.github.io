export type Locale = 'en' | 'zh-Hant';

const en = {
  navigation: 'Main navigation',
  profile: 'Profile',
  works: 'Projects',
  recs: 'Recommendations',
  posts: 'Posts',
  emptyProfile: 'This is a personal website. No profile has been published yet.',
  avatar: 'Profile photo',
  emptyWorks: 'No projects have been published yet.',
  website: 'Website',
  emptyRecs: 'No recommendations yet.',
  categories: 'Categories',
  all: 'All',
  emptyCategory: 'No items in this category yet.',
  emptyPosts: 'No posts yet.',
  missingPost: 'Post not found',
  missingPostDetail: 'This post does not exist or has not been published.',
  backToPosts: 'Back to posts',
  edit: 'Edit',
  done: 'Done',
  localEdit: 'Local editing',
  downloadProfilePdf: 'Download PDF',
  preparingPdf: 'Preparing PDF…',
  pdfDownloadError: 'Could not download the profile PDF. Please try again.'
};

const zh: typeof en = {
  navigation: '主要分頁',
  profile: '個人資料',
  works: '作品',
  recs: '推薦',
  posts: '貼文',
  emptyProfile: '這是一份個人網站，目前還沒有公開的個人資料。',
  avatar: '個人頭像',
  emptyWorks: '目前還沒有公開的作品。',
  website: '網站',
  emptyRecs: '目前還沒有推薦項目。',
  categories: '分類',
  all: '全部',
  emptyCategory: '這個分類目前沒有項目。',
  emptyPosts: '目前還沒有貼文。',
  missingPost: '找不到這篇貼文',
  missingPostDetail: '這篇文章不存在，或尚未公開。',
  backToPosts: '回到列表',
  edit: '編輯',
  done: '完成',
  localEdit: '本機編輯',
  downloadProfilePdf: '下載 PDF',
  preparingPdf: '正在準備 PDF…',
  pdfDownloadError: '無法下載個人資料 PDF，請稍後再試。'
};

export function messages(locale: Locale): typeof en {
  return locale === 'zh-Hant' ? zh : en;
}
